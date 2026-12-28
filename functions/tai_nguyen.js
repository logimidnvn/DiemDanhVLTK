// Dem luot doc va ghi Firestore cua chinh may chu, de biet con nam trong muc mien phi (50.000 doc, 20.000 ghi moi ngay) khong.
// Dem trong RAM, cong don vao 1 doc duy nhat tai_nguyen/chung { D: { "YYYY-MM-DD": { d, g, F: { ten lenh: { d: luot doc, n: so lan goi } } } } }. Ngay tinh theo gio My (Thai Binh Duong) nhu Google, tuc 15:00 gio VN mua dong, 14:00 mua he.
// Phai nap truoc moi lenh doc ghi: gan vao lop cua thu vien Firestore nen khong sot lenh nao. Hong thi chi mat so dem, khong anh huong app.
'use strict';
const { AsyncLocalStorage } = require('node:async_hooks');
const fs = require('firebase-admin/firestore');

const GIU = 14, DOC = 50000, GHI = 20000, ngayMy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });
const nay = t => ngayMy.format(new Date(t == null ? Date.now() : t)), ref = () => fs.getFirestore().collection('tai_nguyen').doc('chung');
let kho = {}, luc = Date.now();
const als = new AsyncLocalStorage(), ngayKho = () => { const d = nay(); return (kho[d] = kho[d] || { d: 0, g: 0, F: {} }); }, motF = (o, t) => ((o.F = o.F || {})[t] = o.F[t] || { d: 0, n: 0 });
function cong(k, n) { const o = ngayKho(); o[k] += n; if (k === 'd') motF(o, als.getStore() || '_khac').d += n; }
/** Chay fn, moi luot doc ben trong tinh cho chuc nang ten */
function theo(ten, fn) { try { motF(ngayKho(), ten).n++; } catch (e) { /* dem hong khong duoc lam hong lenh */ } return als.run(ten, fn); }

function boc(lop, ten, khi) {
  const P = lop && lop.prototype, goc = P && P[ten]; if (typeof goc !== 'function' || goc._dem) return;
  P[ten] = function (...a) { const kq = goc.apply(this, a); try { khi(kq, a); } catch (e) { /* bo qua */ } return kq; }; P[ten]._dem = true;
}
const soDong = s => (s && Array.isArray(s.docs) ? Math.max(1, s.docs.length) : 1), xong = (kq, fn) => { if (kq && kq.then) kq.then(s => cong('d', fn(s)), () => {}); };
boc(fs.Firestore, 'getAll', kq => xong(kq, s => s.length)); // DocumentReference.get cung di qua day
boc(fs.Query, 'get', kq => xong(kq, soDong));
boc(fs.AggregateQuery, 'get', kq => xong(kq, () => 1));
boc(fs.Transaction, 'get', kq => xong(kq, soDong));
['set', 'update', 'create'].forEach(t => boc(fs.WriteBatch, t, () => cong('g', 1))); // moi lenh ghi, ca trong giao dich, deu qua WriteBatch

/** Ghi so dang dem xuong Firestore neu da lau hoac da nhieu. phut: khoang cach toi thieu, 0 = ghi ngay */
async function xa(phut) {
  const n = Object.values(kho).reduce((a, x) => a + x.d + x.g, 0); if (!n || (Date.now() - luc < phut * 6e4 && n < 1500)) return;
  const x = kho; kho = {}; luc = Date.now(); const I = fs.FieldValue.increment;
  try { await ref().set({ D: Object.fromEntries(Object.keys(x).map(d => [d, Object.assign({ d: I(x[d].d), g: I(x[d].g) }, Object.keys(x[d].F || {}).length && { F: Object.fromEntries(Object.keys(x[d].F).map(t => [t, { d: I(x[d].F[t].d), n: I(x[d].F[t].n) }])) })])) }, { merge: true }); }
  catch (e) { Object.keys(x).forEach(d => { const o = kho[d] = kho[d] || { d: 0, g: 0, F: {} }; o.d += x[d].d; o.g += x[d].g; Object.keys(x[d].F || {}).forEach(t => { const f = motF(o, t); f.d += x[d].F[t].d; f.n += x[d].F[t].n; }); }); console.error('[tai_nguyen] khong ghi duoc', e && e.message); }
}
/** Gio VN Google tinh lai muc mien phi: 15 gio mua dong, 14 gio mua he */
function gioTinhLai() { const d = new Date(), my = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', hourCycle: 'h23' }).format(d)); return (new Date(d.getTime() + 7 * 36e5).getUTCHours() - my + 24) % 24; }
/** Chi tai khoan chu */
async function xemTaiNguyen(u) {
  if (!u.chu) throw new Error('Chỉ tài khoản chủ xem được tài nguyên');
  await xa(0); mucCu = null; const s = await ref().get(), D = (s.exists && s.data().D) || {}, h = nay(), cu = nay(Date.now() - (GIU - 1) * 864e5);
  return { ok: true, nay: h, gio: gioTinhLai(), doc: DOC, ghi: GHI, giu: GIU, homNay: { d: (D[h] || {}).d || 0, g: (D[h] || {}).g || 0 }, theo: Object.entries((D[h] || {}).F || {}).map(([t, f]) => ({ t, d: f.d || 0, n: f.n || 0 })).sort((a, b) => b.d - a.d).slice(0, 12), list: Object.keys(D).filter(d => d >= cu).sort().reverse().map(d => ({ ngay: d, d: D[d].d || 0, g: D[d].g || 0 })) };
}
/** Hom nay da dung bao nhieu (chi tai khoan chu can). Nho 5 phut trong RAM: nut chuong goi thuong xuyen */
let mucCu = null;
async function mucHomNay() {
  const h = nay(); if (!mucCu || mucCu.h !== h || Date.now() - mucCu.luc > 3e5) { const s = await ref().get(), x = ((s.exists && s.data().D) || {})[h] || {}; mucCu = { h, luc: Date.now(), d: x.d || 0, g: x.g || 0 }; }
  const r = kho[h] || { d: 0, g: 0 }; return { d: mucCu.d + r.d, g: mucCu.g + r.g, doc: DOC, ghi: GHI };
}
/** Bo cac ngay qua han, moi ngay 1 lan */
async function donCu() {
  const s = await ref().get(), D = (s.exists && s.data().D) || {}, cu = nay(Date.now() - (GIU - 1) * 864e5), bo = Object.keys(D).filter(d => d < cu);
  if (bo.length) await ref().set({ D: Object.fromEntries(bo.map(d => [d, fs.FieldValue.delete()])) }, { merge: true });
}
/** May chu sap tat thi ghi not so con trong RAM */
process.once('SIGTERM', () => { const t = setTimeout(() => process.exit(0), 5000); xa(0).finally(() => { clearTimeout(t); process.exit(0); }); });

module.exports = { theo, xa, xemTaiNguyen, mucHomNay, gioTinhLai, donCu, _kho: () => kho };
