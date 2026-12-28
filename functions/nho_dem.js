// Bo nho dem: khong doc lai Firestore khi du lieu chua doi, va khi doi thi chi doc lai DUNG CAC DOC vua doi.
//  - Moi bang co 1 doc nho "_phien_ban/{guild}": cac so dem theo nhom du lieu, va so ghi viec L.
//    Nhom: cham, chamall, cham_{ngay} (cong); kim, kimall, kim_{tuan} (thu chi); khac (thanh vien, lich, cai dat, tin); don (nguoi moi); chot (tuan da chot).
//    L[ma lenh] = JSON { n: cac nhom, a: nhom them luc xong, s: 1 dang ghi | 2 xong, t: luc, i: { collection: [ma doc da ghi] } | null (khong ro) }
//  - Lenh CO GHI chay trong ghi(): mo so (+1 moi nhom) truoc khi ghi, dong so (+1) sau khi ghi, kem danh sach doc da ghi do chinh thu vien Firestore bao ra (khong khai tay nen khong so sot).
//  - Lenh DOC: lay so dem; trung thi dung ban trong RAM. Khac thi cong cac viec trong so: neu cong lai DUNG bang so dem hien tai thi chi doc cac doc trong so roi va vao ban dang nho,
//    con lech du chi 1 don vi (so bi cat, may chu ban cu, hong giua chung) thi bo, doc lai tu dau. Khong bao gio doan.
//  - Ban gop nen "_gop/{guild|khoa}": 1 truy van lon gop thanh 1 doc, kem so dem luc doc, de may chu moi bat khong phai doc nghin dong. Du lieu goc khong doi; xoa het _gop va _phien_ban khong mat gi.
//  - Chi nho du lieu goc, moi phep tinh luong van chay lai moi lan. Khoa tuan, tai khoan, chot luong: luon doc truc tiep.
'use strict';
const zlib = require('node:zlib'), crypto = require('node:crypto');
const { AsyncLocalStorage } = require('node:async_hooks');
const fs = require('firebase-admin/firestore'), { getFirestore, FieldValue } = fs;

const NHOM = ['cham', 'chamall', 'kim', 'khac', 'kimall', 'don', 'chot'], TOI_DA = 16000; // giu toi da 16.000 dong trong RAM
const NHOM_CUA = { thanh_vien: 'khac', lich_hoat_dong: 'khac', he_so_cong: 'khac', muc_thuong: 'khac', lich_gui: 'khac', tin_log: 'khac', cham_cong: 'cham', kim: 'kim', hang_ton: 'kim', don_moi: 'don', giu_stt: 'don', tuan_chot: 'chot' };
const GIU_SO = 120, GIU_MA = 2000, MA_TOI_DA = 300, DANG_GHI = 6e4; // so ghi viec giu 120 lenh gan nhat; 1 lenh ghi qua 300 doc thi khong ke ten
const HAN = 864e5, HAN_LAU = 7 * 864e5; // du song lau cung doc lai du lieu goc: danh sach 1 ngay, cong va kim 7 ngay
const als = new AsyncLocalStorage(), alsGhi = new AsyncLocalStorage(), kho = new Map();
const refPB = g => getFirestore().collection('_phien_ban').doc(String(g));

/* ----- nghe thu vien Firestore bao doc nao vua duoc ghi ----- */
const NGHE = ['set', 'update', 'create', 'delete'].every(t => {
  const P = fs.WriteBatch && fs.WriteBatch.prototype, goc = P && P[t]; if (typeof goc !== 'function') return false;
  P[t] = function (r, ...a) { for (let c = alsGhi.getStore(); c; c = c.cha) if (r && r.path) c.viet.add(String(r.path)); return goc.call(this, r, ...a); }; return true;
});
const cat = p => { const x = p.split('/'); return x[0] === 'guilds' && x.length === 4 ? { g: x[1], c: x[2], id: x[3] } : x[0] === 'guilds' && x.length === 2 ? { g: x[1], c: '_bang', id: x[1] } : null; };

/* ----- ban gop nen ----- */
const refGop = (g, khoa) => getFirestore().collection('_gop').doc(encodeURIComponent(g + '|' + khoa)), IT_NHAT = 15, NANG = 9e5;
const chup = (id, o) => ({ id, data: () => Object.assign({}, o) }), snapTu = docs => ({ docs, size: docs.length, empty: !docs.length });
const thuong = v => v === null || typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (Array.isArray(v) ? v.every(thuong) : typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && Object.values(v).every(thuong));
const sach = o => { if (o && o.MK !== undefined) { o = Object.assign({}, o); delete o.MK; } return o; }; // mat khau nguoi choi khong bao gio nam trong ban nho
const nhe = s => snapTu(s.docs.map(d => chup(d.id, sach(d.data()))));
async function docGop(g, khoa) {
  try { const s = await refGop(g, khoa).get(), x = s.exists ? s.data() : null, m = x && x.m ? JSON.parse(x.m) : null; if (!m) return null; return { v: m.v, da: m.da, goc: m.goc, s: snapTu(JSON.parse(zlib.gunzipSync(Buffer.from(x.d, 'base64')).toString()).map(([i, o]) => chup(i, o))) }; }
  catch (e) { console.error('[nho_dem] khong doc duoc ban gop', g, khoa, e && e.message); return null; }
}
async function luuGop(g, khoa, x, s) {
  if (s.size < IT_NHAT) return;
  try {
    const ds = s.docs.map(d => [d.id, d.data()]); if (!ds.every(d => thuong(d[1]))) return;
    const d = zlib.gzipSync(JSON.stringify(ds)).toString('base64'); if (d.length < NANG) await refGop(g, khoa).set({ m: JSON.stringify({ v: x.v, da: x.da, goc: x.goc }), d, luc: Date.now() });
  } catch (e) { console.error('[nho_dem] khong luu duoc ban gop', g, khoa, e && e.message); }
}

/** Chay fn voi bo nho dung chung giua cac lan goi (chi cho lenh doc) */
const trong = fn => als.run({ pb: new Map(), mot: new Map() }, fn);
/** Chay fn voi bo nho chi song trong lan nay: moi thu doc tu Firestore dung 1 lan (ra soat, gui tin ca bang) */
const rieng = fn => als.run({ rieng: new Map() }, fn);
/** Chay fn khong qua bo nho */
const ngoai = fn => als.run(null, fn);
/** 1 doc le (cai dat, tuan chot) can nhieu lan trong cung 1 lenh doc: chi doc 1 lan */
async function motLan(khoa, chay) { const o = als.getStore(); if (!o || !o.mot) return chay(); if (!o.mot.has(khoa)) o.mot.set(khoa, chay()); const x = await o.mot.get(khoa); return x && typeof x === 'object' ? Object.assign({}, x) : x; }

function phienBan(o, g) {
  if (!o.pb.has(g)) o.pb.set(g, refPB(g).get().then(s => {
    const d = s.exists ? s.data() : {}, L = {}; Object.keys(d.L || {}).forEach(k => { try { const x = JSON.parse(d.L[k]); if (x && x.s) L[k] = x; } catch (e) { /* bo: cong se lech, tu doc lai */ } }); return { so: d, L };
  }, e => { console.error('[nho_dem] khong doc duoc phien ban', g, e && e.message); return null; }));
  return o.pb.get(g);
}
function don() {
  let n = 0; kho.forEach(x => { n += x.n; });
  for (const [k, x] of kho) { if (n <= TOI_DA) break; n -= x.n; kho.delete(k); } // cu nhat bo truoc
}

const nang = (x, N) => { const d = L => (L || []).reduce((a, n) => a + (N.indexOf(n) >= 0 ? 1 : 0), 0); return x.s === 2 ? 2 * d(x.n) + d(x.a) : d(x.n); };
/** Tu ban cu { v, da } den so dem hien tai can doc lai doc nao. Tra null neu khong chac. rieng: ma lenh dang chay (chinh minh) */
function buoc(cu, pb, N, V, rieng, luc) {
  const da = Object.assign({}, cu.da), can = []; let cong = 0, v = cu.v, cho = false;
  for (const k of Object.keys(pb.L)) {
    const x = pb.L[k], w = nang(x, N), truoc = Number(da[k]) || 0; if (w === truoc) continue; if (w < truoc) return null; cong += w - truoc;
    if (x.s !== 2 && k !== rieng) { if (luc - x.t < DANG_GHI) { cho = true; continue; } return null; } // lenh khac dang ghi do: van dung ban truoc khi ghi, chua coi la da biet. Do qua lau thi doc lai tu dau
    if (x.s === 2) { if (!x.i) return null; can.push(x.i); } da[k] = w; v += w - truoc;
  }
  if (cu.v + cong !== V) return null;
  Object.keys(da).forEach(k => { if (!pb.L[k]) delete da[k]; });
  return { v, da, can, cho };
}
const daHet = (pb, N) => { const o = {}; Object.keys(pb.L).forEach(k => { const w = nang(pb.L[k], N); if (w) o[k] = w; }); return o; };

async function layDoc(g, c, ids) {
  const col = getFirestore().collection('guilds').doc(String(g)).collection(c), db = getFirestore(), refs = ids.map(i => col.doc(i)); if (!refs.length) return [];
  return typeof db.getAll === 'function' ? db.getAll(...refs) : Promise.all(refs.map(r => r.get()));
}
/** Va cac doc vua doi vao ban dang nho */
async function va(g, s, o, ids) {
  const bo = new Set(ids), moi = (await layDoc(g, o.col, ids)).filter(d => d.exists && o.loc(d.data())).map(d => chup(d.id, sach(d.data())));
  return snapTu(s.docs.filter(d => !bo.has(d.id)).concat(moi).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));
}
const idTrong = (can, o) => { const s = new Set(); can.forEach(i => (i[o.col] || []).forEach(x => { if (!o.id || o.id === x) s.add(x); })); return Array.from(s); };

/** Doc 1 truy van. nhom: 1 so dem hoac mang; khoa: ten rieng cua truy van; chay: () => query.get()
 * o: { col: collection cua truy van; loc: (du lieu) => co thuoc truy van khong (bo trong: doi thi chay lai truy van); id: truy van chi la 1 doc nay; gop: co ban gop nen; lau: giu 7 ngay } */
async function doc(g, nhom, khoa, chay, o) {
  const c = als.getStore(); if (!c) return chay();
  const k = g + '|' + khoa;
  if (c.rieng) { if (!c.rieng.has(k)) c.rieng.set(k, chay()); return c.rieng.get(k); }
  if (!o || !o.col) return chay();
  const s = await docChung(c, g, [].concat(nhom), khoa, chay, o); if (!c.ghi) return s;
  // Lenh ghi dang chay: phai thay ngay nhung gi chinh no vua ghi
  const ban = idTrong(Array.from(c.ghi.viet, cat).filter(x => x && x.g === String(g)).map(x => ({ [x.c]: [x.id] })), o); if (!ban.length) return s;
  return o.loc && s.docs && ban.length <= 30 ? va(g, s, o, ban) : chay();
}
async function docChung(c, g, N, khoa, chay, o) {
  const pb = await phienBan(c, g); if (!pb) return chay();
  const k = g + '|' + khoa, V = N.reduce((a, n) => a + (Number(pb.so[n]) || 0), 0), luc = Date.now(), han = o.lau ? HAN_LAU : HAN, cu = kho.get(k), rieng = c.ghi && c.ghi.ma;
  const tuDau = async () => { const s = await chay(); return o.loc && s.docs ? nhe(s) : s; };
  if (cu && luc - cu.goc < han) {
    if (cu.v >= V) { kho.delete(k); kho.set(k, cu); return cu.p; } // ban dang nho moi bang hoac moi hon so dem lenh nay cam
    const b = buoc(cu, pb, N, V, rieng, luc); if (b) return tiep(cu, b, cu.p);
  }
  const x = { v: V, da: daHet(pb, N), goc: luc, n: 1, du: 0 }; let moi = true;
  if (o.gop) x.p = docGop(g, khoa).then(async m => {
    const b = m && luc - m.goc < han && m.v <= V ? buoc(m, pb, N, V, rieng, luc) : null, ids = b && idTrong(b.can, o); if (!b || ids.length > m.s.size + 5) return tuDau();
    moi = ids.length >= 25; Object.assign(x, { v: b.v, da: b.da, goc: m.goc, du: ids.length + 1 }); return ids.length ? va(g, m.s, o, ids) : m.s;
  }); else x.p = tuDau();
  return giu(x, () => o.gop && moi);

  async function giu(x, luu) {
    kho.delete(k); kho.set(k, x);
    try { const s = await x.p; x.n = Math.max(1, s.size || 0); don(); if (luu()) { x.du = 0; await luuGop(g, khoa, x, s); } return s; } catch (e) { if (kho.get(k) === x) kho.delete(k); throw e; }
  }
  function tiep(cu, b, goc) {
    const ids = idTrong(b.can, o); if (b.v === cu.v) return cu.p;
    if (ids.length && (!o.loc || ids.length > cu.n + 5)) return giu({ v: b.cho ? b.v : V, da: b.cho ? b.da : daHet(pb, N), goc: luc, n: 1, du: 0, p: tuDau() }, () => o.gop && !b.cho);
    const x = { v: b.v, da: b.da, goc: cu.goc, n: cu.n, du: cu.du + ids.length + .5, p: ids.length ? Promise.resolve(goc).then(s => va(g, s, o, ids)) : goc };
    return giu(x, () => o.gop && x.du >= 25); // dong do da nam trong so, khong can ghi lai ban gop moi lan
  }
}

/* ----- lenh ghi ----- */
const dongSo = (n, a, s, i) => JSON.stringify(Object.assign({ n, s, t: Date.now(), i }, a && a.length ? { a } : {}));
const tangSo = ds => { const p = {}; ds.forEach(n => { p[n] = FieldValue.increment(1); }); return p; };
/** Bao du lieu cua bang da doi ma khong ro doc nao (ban cu): moi ban nho cua nhom nay se doc lai tu dau */
async function tang(g, nhom) { const ds = nhom || NHOM; if (g && ds.length) await refPB(g).set(tangSo(ds), { merge: true }); }
/** Trong 1 lenh ghi: bao them nhom vua dung toi ma luc dau chua biet */
async function them(g, nhom) { const c = alsGhi.getStore(); if (c && c.bang.indexOf(g) >= 0) nhom.forEach(n => c.them.add(n)); else await tang(g, nhom); }
/** So dai qua thi cat bot viec cu da xong */
function catSo(L) {
  const ds = Object.keys(L).filter(k => L[k].s === 2 || Date.now() - L[k].t > HAN).sort((a, b) => L[b].t - L[a].t), bo = []; let n = 0;
  ds.forEach((k, i) => { n += L[k].i ? Object.values(L[k].i).reduce((a, x) => a + x.length, 0) : 0; if (i >= GIU_SO || n > GIU_MA) bo.push(k); }); return bo;
}
/** Chay lenh ghi: mo so truoc (hong thi khong ghi gi), dong so sau ke ca khi loi giua chung vi co the da ghi 1 phan. nho: cho lenh nay doc danh sach tu bo nho */
async function ghi(dsBang, nhom, fn, nho) {
  if (!dsBang.length || (nhom && !nhom.length)) return fn();
  const n = Array.from(new Set(nhom || NHOM)), ma = Date.now().toString(36) + crypto.randomBytes(4).toString('hex'), c = { ma, bang: dsBang.map(String), viet: new Set(), them: new Set(), cha: alsGhi.getStore() };
  await Promise.all(dsBang.map(g => refPB(g).set(Object.assign(tangSo(n), { L: { [ma]: dongSo(n, null, 1, null) } }), { merge: true })));
  const o = nho ? { pb: new Map(), ghi: c } : als.getStore();
  try { return await alsGhi.run(c, () => (nho ? als.run(o, fn) : fn())); } finally {
    const V = Array.from(c.viet, cat);
    const dong = async g => {
      const cua = V.filter(x => x && x.g === String(g)), i = {}; cua.forEach(x => { (i[x.c] = i[x.c] || []).push(x.id); });
      const a = new Set(c.them); Object.keys(i).forEach(t => { const m = NHOM_CUA[t]; if (m && n.indexOf(m) < 0 && !n.some(y => y.indexOf(m + '_') === 0)) { a.add(m); if (m !== 'khac' && m !== 'don' && m !== 'chot') a.add(m + 'all'); } }); n.forEach(y => a.delete(y));
      const p = Object.assign(tangSo(n.concat(Array.from(a))), { L: { [ma]: dongSo(n, Array.from(a), 2, NGHE && cua.length <= MA_TOI_DA ? i : null) } });
      const pb = nho && o.pb.has(g) ? await o.pb.get(g) : Math.random() < .1 ? await phienBan({ pb: new Map() }, g) : null; if (pb) catSo(pb.L).forEach(k => { p.L[k] = FieldValue.delete(); });
      await refPB(g).set(p, { merge: true });
    };
    const tatCa = () => Promise.all(dsBang.map(dong));
    try { await tatCa(); } catch (e) { try { await tatCa(); } catch (e2) { console.error('[nho_dem] khong tang duoc phien ban', dsBang, e2 && e2.message); kho.clear(); } }
  }
}

/** So dem cho cac khoan kim cua 1 tuan */
const kimTuan = week => ['kimall', 'kim_' + week];

module.exports = { kimTuan, trong, rieng, ngoai, motLan, doc, tang, them, ghi, _kho: kho, _nghe: NGHE };
