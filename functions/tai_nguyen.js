// Dem luot doc va ghi Firestore cua chinh may chu, de biet con nam trong muc mien phi (50.000 doc, 20.000 ghi moi ngay) khong.
// Dem trong RAM, cong don vao 1 doc duy nhat tai_nguyen/chung { D: { "YYYY-MM-DD": { d, g } } }. Ngay tinh theo gio My (Thai Binh Duong) nhu Google, tuc 15:00 gio VN mua dong, 14:00 mua he.
// Phai nap truoc moi lenh doc ghi: gan vao lop cua thu vien Firestore nen khong sot lenh nao. Hong thi chi mat so dem, khong anh huong app.
'use strict';
const fs = require('firebase-admin/firestore');

const GIU = 14, DOC = 50000, GHI = 20000, ngayMy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });
const nay = t => ngayMy.format(new Date(t == null ? Date.now() : t)), ref = () => fs.getFirestore().collection('tai_nguyen').doc('chung');
let kho = {}, luc = Date.now();
function cong(k, n) { const d = nay(), o = kho[d] = kho[d] || { d: 0, g: 0 }; o[k] += n; }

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
  try { await ref().set({ D: Object.fromEntries(Object.keys(x).map(d => [d, { d: I(x[d].d), g: I(x[d].g) }])) }, { merge: true }); }
  catch (e) { Object.keys(x).forEach(d => { const o = kho[d] = kho[d] || { d: 0, g: 0 }; o.d += x[d].d; o.g += x[d].g; }); console.error('[tai_nguyen] khong ghi duoc', e && e.message); }
}
/** Chi tai khoan chu */
async function xemTaiNguyen(u) {
  if (!u.chu) throw new Error('Chỉ tài khoản chủ xem được tài nguyên');
  await xa(0); const s = await ref().get(), D = (s.exists && s.data().D) || {}, h = nay(), cu = nay(Date.now() - (GIU - 1) * 864e5);
  const doi = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', hourCycle: 'h23' }).format(new Date())), vn = new Date(Date.now() + 7 * 36e5).getUTCHours();
  return { ok: true, nay: h, gio: (vn - doi + 24) % 24, doc: DOC, ghi: GHI, giu: GIU, homNay: D[h] || { d: 0, g: 0 }, list: Object.keys(D).filter(d => d >= cu).sort().reverse().map(d => ({ ngay: d, d: D[d].d || 0, g: D[d].g || 0 })) };
}
/** Bo cac ngay qua han, moi ngay 1 lan */
async function donCu() {
  const s = await ref().get(), D = (s.exists && s.data().D) || {}, cu = nay(Date.now() - (GIU - 1) * 864e5), bo = Object.keys(D).filter(d => d < cu);
  if (bo.length) await ref().set({ D: Object.fromEntries(bo.map(d => [d, fs.FieldValue.delete()])) }, { merge: true });
}
/** May chu sap tat thi ghi not so con trong RAM */
process.once('SIGTERM', () => { const t = setTimeout(() => process.exit(0), 5000); xa(0).finally(() => { clearTimeout(t); process.exit(0); }); });

module.exports = { xa, xemTaiNguyen, donCu, _kho: () => kho };
