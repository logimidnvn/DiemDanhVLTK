// Bo nho dem trong RAM cua may chu, de khong doc lai Firestore khi du lieu chua doi. Rieng cong va khoan kim cua tung tuan con co ban gop nen san (_gop, xem duoi).
//  - Moi bang co 1 doc nho "_phien_ban/{guild}" gom cac so dem: cham (cham_cong), kim (moi khoan kim, hang_ton), khac (thanh_vien, lich, he so, moc, tin_log),
//    don (don nguoi moi, STT dang giu), kim_{tuan} va kimall (khoan kim theo tung tuan: sua tuan nay thi khong phai doc lai cac tuan truoc).
//    cham_{ngay} va chamall (cong theo tung ngay: sua cong 1 ngay thi chi doc lai ngay do), chot (chot luong).
//  - Lenh CO GHI: tang so dem truoc va sau khi ghi. Lenh DOC: doc so dem truoc, trung thi dung lai ban trong RAM, khac thi doc Firestore.
//  - Chi nho du lieu goc (snapshot), moi phep tinh luong van chay lai moi lan. Khoa tuan, cau hinh, tai khoan, quyen: luon doc truc tiep.
//  - Ngoai trong() / rieng() (tuc la moi lenh ghi, ke ca chot luong): doc thang Firestore nhu cu.
'use strict';
//  - _gop/{guild|khoa}: { v, d }: moi dong cua 1 tuan gop thanh 1 doc nen, kem so dem luc doc. May chu moi bat, may thu 2, hay RAM day thi doc 1 doc nay
//    thay vi hang nghin dong. So dem khac thi bo, doc du lieu goc roi gop lai. Du lieu goc luon la cham_cong va kim; xoa het _gop khong mat gi.
const zlib = require('node:zlib');
const { AsyncLocalStorage } = require('node:async_hooks');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const NHOM = ['cham', 'chamall', 'kim', 'khac', 'kimall', 'don', 'chot'], SONG = 12 * 36e5, TOI_DA = 12000; // giu toi da 12 gio va 12.000 dong; co ai sua thi so dem doi nen van doc ban moi ngay
const als = new AsyncLocalStorage(), kho = new Map();
const refPB = g => getFirestore().collection('_phien_ban').doc(String(g));

/* ----- ban gop nen cua 1 truy van ----- */
const refGop = (g, khoa) => getFirestore().collection('_gop').doc(encodeURIComponent(g + '|' + khoa)), IT_NHAT = 20, NANG = 9e5;
const snapTu = ds => ({ docs: ds.map(([id, o]) => ({ id, data: () => Object.assign({}, o) })), size: ds.length, empty: !ds.length });
const thuong = v => v == null || typeof v !== 'object'; // chi gop khi moi o deu la chu, so, dung sai: khong lam bien dang du lieu
/** Bo doi tuong Firestore, chi giu id va noi dung cho nhe RAM */
const nhe = s => snapTu(s.docs.map(d => [d.id, d.data()]));
async function docGop(g, khoa) {
  try { const s = await refGop(g, khoa).get(); if (!s.exists) return null; const x = s.data(); return { v: JSON.parse(x.v), s: snapTu(JSON.parse(zlib.gunzipSync(Buffer.from(x.d, 'base64')).toString())) }; }
  catch (e) { console.error('[nho_dem] khong doc duoc ban gop', g, khoa, e && e.message); return null; }
}
async function luuGop(g, khoa, v, s) {
  if (s.size < IT_NHAT) return;
  try {
    const ds = s.docs.map(d => [d.id, d.data()]); if (!ds.every(x => Object.values(x[1]).every(thuong))) return;
    const d = zlib.gzipSync(JSON.stringify(ds)).toString('base64'); if (d.length < NANG) await refGop(g, khoa).set({ v: JSON.stringify(v), d, luc: Date.now() });
  } catch (e) { console.error('[nho_dem] khong luu duoc ban gop', g, khoa, e && e.message); }
}

/** Chay fn voi bo nho dung chung giua cac lan goi (chi cho lenh doc) */
const trong = fn => als.run({ pb: new Map() }, fn);
/** Chay fn voi bo nho chi song trong lan nay: moi thu doc tu Firestore dung 1 lan (ra soat, gui tin ca bang) */
const rieng = fn => als.run({ rieng: new Map() }, fn);
/** Chay fn khong qua bo nho */
const ngoai = fn => als.run(null, fn);

function phienBan(o, g) {
  if (!o.pb.has(g)) o.pb.set(g, refPB(g).get().then(s => (s.exists ? s.data() : {}), e => { console.error('[nho_dem] khong doc duoc phien ban', g, e && e.message); return null; }));
  return o.pb.get(g);
}
function don() {
  let n = 0; kho.forEach(x => { n += x.n; });
  for (const [k, x] of kho) { if (n <= TOI_DA) break; n -= x.n; kho.delete(k); } // cu nhat bo truoc
}

/** Doc 1 truy van. nhom: 1 so dem, hoac mang nhieu so dem; khoa: ten rieng cua truy van; chay: () => query.get(); gop: co dung ban gop nen */
async function doc(g, nhom, khoa, chay, gop) {
  const o = als.getStore(); if (!o) return chay();
  const k = g + '|' + khoa;
  if (o.rieng) { if (!o.rieng.has(k)) o.rieng.set(k, chay()); return o.rieng.get(k); }
  const pb = await phienBan(o, g); if (!pb) return chay();
  const v = [].concat(nhom).reduce((a, n) => a + (Number(pb[n]) || 0), 0), cu = kho.get(k);
  if (cu && cu.v === v && Date.now() - cu.luc < SONG) { kho.delete(k); kho.set(k, cu); return cu.p; }
  if (cu && cu.v > v) return chay(); // lenh nay cam so dem cu hon ban dang nho: doc thang, khong ghi de ban moi
  let moi = false; const goc = async () => { const s = nhe(await chay()); moi = true; return s; };
  const x = { v, luc: Date.now(), n: 1, p: gop ? docGop(g, khoa).then(c => (c && c.v === v ? c.s : goc())) : chay() }; kho.set(k, x);
  try { const s = await x.p; x.n = Math.max(1, s.size || 0); don(); if (moi) await luuGop(g, khoa, v, s); return s; } catch (e) { if (kho.get(k) === x) kho.delete(k); throw e; }
}

/** Doc cong cua 1 tuan. ngay: cac ngay trong tuan; het(): doc ca tuan; mot(d): doc rieng ngay d. Ngay nao doi thi chi doc lai ngay do roi ghep vao ban dang nho.
 * Ban goc luon la 1 lan doc ca tuan, nen dong nao co Date la (khong nam trong tuan) van con du. */
async function docTuan(g, khoa, ngay, het, mot) {
  const o = als.getStore(); if (!o || o.rieng) return doc(g, 'cham', khoa, het);
  const pb = await phienBan(o, g); if (!pb) return het();
  const k = g + '|' + khoa, va = Number(pb.chamall) || 0, vd = ngay.map(d => Number(pb['cham_' + d]) || 0), cu = kho.get(k), song = cu && Date.now() - cu.luc < SONG;
  if (cu && (cu.va > va || vd.some((v, i) => v < cu.vd[i]))) return het(); // lenh nay cam so dem cu hon
  const lech = c => (c.va === va && !vd.some((v, i) => v < c.vd[i]) ? ngay.filter((d, i) => vd[i] !== c.vd[i]) : null), doi = song ? lech(cu) : null; let moi = true;
  if (doi && !doi.length) { kho.delete(k); kho.set(k, cu); return cu.p; }
  const tuGop = async () => { // RAM khong co: thu ban gop, chi doc them nhung ngay da doi
    const c = await docGop(g, khoa), L = c && Array.isArray((c.v || {}).vd) ? lech(c.v) : null; if (!L || L.length > 3) return nhe(await het());
    if (!L.length) { moi = false; return c.s; } return ghep(c.s, L, mot);
  };
  const x = { va, vd, v: 0, luc: doi ? cu.luc : Date.now(), n: 1, p: doi && doi.length < 4 ? ghep(cu.p, doi, mot) : tuGop() }; kho.set(k, x);
  try { const s = await x.p; x.n = Math.max(1, s.size || 0); don(); if (moi) await luuGop(g, khoa, { va, vd }, s); return s; } catch (e) { if (kho.get(k) === x) kho.delete(k); throw e; }
}
async function ghep(goc, doi, mot) {
  const [a, ...b] = await Promise.all([goc].concat(doi.map(mot))), bo = new Set(doi), docs = [].concat(a.docs.filter(d => !bo.has(d.data().Date)), ...b.map(s => nhe(s).docs)).sort((m, n) => (m.id < n.id ? -1 : 1));
  return { docs, size: docs.length, empty: !docs.length };
}

/** Bao du lieu cua bang da doi */
async function tang(g, nhom) {
  const ds = nhom || NHOM; if (!g || !ds.length) return;
  const p = {}; ds.forEach(n => { p[n] = FieldValue.increment(1); });
  await refPB(g).set(p, { merge: true });
}
/** Chay lenh ghi: tang truoc (hong thi khong ghi gi), tang sau ke ca khi loi giua chung vi co the da ghi 1 phan */
async function ghi(dsBang, nhom, fn) {
  const tatCa = () => Promise.all(dsBang.map(g => tang(g, nhom)));
  if (!dsBang.length || (nhom && !nhom.length)) return fn();
  await tatCa();
  try { return await fn(); } finally {
    try { await tatCa(); } catch (e) { try { await tatCa(); } catch (e2) { console.error('[nho_dem] khong tang duoc phien ban', dsBang, e2 && e2.message); kho.clear(); } }
  }
}

/** So dem cho cac khoan kim cua 1 tuan */
const kimTuan = week => ['kimall', 'kim_' + week];

module.exports = { kimTuan, trong, rieng, ngoai, doc, docTuan, tang, ghi, _kho: kho };
