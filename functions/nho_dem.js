// Bo nho dem trong RAM cua may chu, de khong doc lai Firestore khi du lieu chua doi. KHONG luu them ban sao du lieu nao xuong Firestore.
//  - Moi bang co 1 doc nho "_phien_ban/{guild}" gom cac so dem: cham (cham_cong), kim (moi khoan kim, hang_ton), khac (thanh_vien, lich, he so, moc, tin_log),
//    don (don nguoi moi, STT dang giu), kim_{tuan} va kimall (khoan kim theo tung tuan: sua tuan nay thi khong phai doc lai cac tuan truoc).
//    cham_{ngay} va chamall (cong theo tung ngay: sua cong 1 ngay thi chi doc lai ngay do), chot (chot luong).
//  - Lenh CO GHI: tang so dem truoc va sau khi ghi. Lenh DOC: doc so dem truoc, trung thi dung lai ban trong RAM, khac thi doc Firestore.
//  - Chi nho du lieu goc (snapshot), moi phep tinh luong van chay lai moi lan. Khoa tuan, cau hinh, tai khoan, quyen: luon doc truc tiep.
//  - Ngoai trong() / rieng() (tuc la moi lenh ghi, ke ca chot luong): doc thang Firestore nhu cu.
'use strict';
const { AsyncLocalStorage } = require('node:async_hooks');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const NHOM = ['cham', 'chamall', 'kim', 'khac', 'kimall', 'don', 'chot'], SONG = 12 * 36e5, TOI_DA = 8000; // giu toi da 12 gio va 8.000 dong; co ai sua thi so dem doi nen van doc ban moi ngay
const als = new AsyncLocalStorage(), kho = new Map();
const refPB = g => getFirestore().collection('_phien_ban').doc(String(g));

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

/** Doc 1 truy van. nhom: 1 so dem, hoac mang nhieu so dem; khoa: ten rieng cua truy van; chay: () => query.get() */
async function doc(g, nhom, khoa, chay) {
  const o = als.getStore(); if (!o) return chay();
  const k = g + '|' + khoa;
  if (o.rieng) { if (!o.rieng.has(k)) o.rieng.set(k, chay()); return o.rieng.get(k); }
  const pb = await phienBan(o, g); if (!pb) return chay();
  const v = [].concat(nhom).reduce((a, n) => a + (Number(pb[n]) || 0), 0), cu = kho.get(k);
  if (cu && cu.v === v && Date.now() - cu.luc < SONG) { kho.delete(k); kho.set(k, cu); return cu.p; }
  if (cu && cu.v > v) return chay(); // lenh nay cam so dem cu hon ban dang nho: doc thang, khong ghi de ban moi
  const x = { v, luc: Date.now(), n: 1, p: chay() }; kho.set(k, x);
  try { const s = await x.p; x.n = Math.max(1, s.size || 0); don(); return s; } catch (e) { if (kho.get(k) === x) kho.delete(k); throw e; }
}

/** Doc cong cua 1 tuan. ngay: cac ngay trong tuan; het(): doc ca tuan; mot(d): doc rieng ngay d. Ngay nao doi thi chi doc lai ngay do roi ghep vao ban dang nho.
 * Ban goc luon la 1 lan doc ca tuan, nen dong nao co Date la (khong nam trong tuan) van con du. */
async function docTuan(g, khoa, ngay, het, mot) {
  const o = als.getStore(); if (!o || o.rieng) return doc(g, 'cham', khoa, het);
  const pb = await phienBan(o, g); if (!pb) return het();
  const k = g + '|' + khoa, va = Number(pb.chamall) || 0, vd = ngay.map(d => Number(pb['cham_' + d]) || 0), cu = kho.get(k), song = cu && Date.now() - cu.luc < SONG;
  if (cu && (cu.va > va || vd.some((v, i) => v < cu.vd[i]))) return het(); // lenh nay cam so dem cu hon
  const doi = song && cu.va === va ? ngay.filter((d, i) => vd[i] !== cu.vd[i]) : null;
  if (doi && !doi.length) { kho.delete(k); kho.set(k, cu); return cu.p; }
  const x = { va, vd, v: 0, luc: doi ? cu.luc : Date.now(), n: 1, p: doi && doi.length < 4 ? ghep(cu.p, doi, mot) : het() }; kho.set(k, x);
  try { const s = await x.p; x.n = Math.max(1, s.size || 0); don(); return s; } catch (e) { if (kho.get(k) === x) kho.delete(k); throw e; }
}
async function ghep(goc, doi, mot) {
  const [a, ...b] = await Promise.all([goc].concat(doi.map(mot))), bo = new Set(doi), docs = [].concat(a.docs.filter(d => !bo.has(d.data().Date)), ...b.map(s => s.docs)).sort((m, n) => (m.id < n.id ? -1 : 1));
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
