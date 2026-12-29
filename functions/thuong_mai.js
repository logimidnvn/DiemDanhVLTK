// Ban he thong cho bang khac: khach tu tao tai khoan, tai khoan chu duyet, dung thu, dem han, chuyen khoan QR thi tu gia han.
//   _he_thong/thuong_mai      : cai dat { Bat, Gia, Ngay_Thu, Nhac, Bank, Zalo, Khoa }. Bat = false: khong nhan dang ky, khong khoa bang nao, moi thu nhu truoc khi co tinh nang nay
//   guilds/{g}.Tm             : { Loai: THU | TRA, Het: 'YYYY-MM-DD' (dung het ngay nay), Chu: ten dang nhap cua khach }. Bang KHONG co Tm = mien phi, khong bao gio het han
//   tm_dang_ky/{ten dang nhap}: don dang ky, TT: CHO | DUYET | TU_CHOI. Mat khau chi luu ban bam, duyet xong thi chuyen sang users
//   tm_don/{ma}               : 1 lan bam gia han { Guild, Thang, Tien, TT: CHO | XONG }. Noi dung chuyen khoan = JX1 + ma
//   tm_giao_dich/{so SePay}   : tien da vao co ma JX1. Can_Xem = true: may khong tu gia han duoc, cho tai khoan chu quyet. Giao dich khong co ma JX1 thi khong luu
// Gia han chi lam trong 1 giao dich Firestore, theo so giao dich cua SePay, nen SePay bao lai nhieu lan van chi cong 1 lan.
'use strict';
const crypto = require('crypto');
const dbio = require('./db');
const auth = require('./auth');
const bang = require('./bang');
const logic = require('./logic_thuan');
const nhatKy = require('./nhat_ky');

const MAC_DINH = { Bat: false, Gia: 500000, Ngay_Thu: 14, Nhac: 3, Bank: null, Zalo: '', Khoa: '' };
const GOI = [1, 3, 6], CHO_TOI_DA = 60, DAU = 'JX1', CHU_MA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', NHO = 6e4;
// Ma BIN theo danh sach ngan hang SePay ho tro
const NGAN_HANG = [['970436', 'Vietcombank'], ['970422', 'MB Bank'], ['970407', 'Techcombank'], ['970418', 'BIDV'], ['970415', 'VietinBank'], ['970405', 'Agribank'], ['970416', 'ACB'], ['970432', 'VPBank'], ['970423', 'TPBank'], ['970403', 'Sacombank'], ['970441', 'VIB'], ['970437', 'HDBank'], ['970448', 'OCB'], ['970426', 'MSB'], ['970449', 'LPBank'], ['970440', 'SeABank'], ['970431', 'Eximbank'], ['970454', 'BVBank'], ['970425', 'ABBank'], ['970409', 'Bac A Bank'], ['970424', 'Shinhan Bank'], ['970439', 'Public Bank'], ['970452', 'KienlongBank']];

const col = t => dbio.db().collection(t), refCai = () => col('_he_thong').doc('thuong_mai');
const chiChu = u => { if (!u || !u.chu) throw new Error('Chỉ tài khoản chủ làm được việc này'); };
const homNay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), luc = () => new Date().toISOString();
const chu = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const tien = n => Number(n).toLocaleString('vi-VN') + 'đ';

let nhoCai = null, nhoViec = null;
async function cai(moi) {
  if (!moi && nhoCai && Date.now() - nhoCai.luc < NHO) return nhoCai.c;
  const s = await refCai().get(), c = Object.assign({}, MAC_DINH, s.exists ? s.data() : {}); nhoCai = { luc: Date.now(), c }; return c;
}

/* ----- ngay thang ----- */
/** Cong thang, giu ngay trong thang; thang ngan hon thi lay ngay cuoi thang */
function congThang(d, n) {
  const [y, m, ng] = d.split('-').map(Number), dau = new Date(Date.UTC(y, m - 1 + n, 1)), cuoi = new Date(Date.UTC(dau.getUTCFullYear(), dau.getUTCMonth() + 1, 0)).getUTCDate();
  dau.setUTCDate(Math.min(ng, cuoi)); return dau.toISOString().slice(0, 10);
}
/** Con han thi noi tiep sau ngay het han, qua han roi thi tinh tu hom nay */
const goc = het => (het && het > homNay() ? het : homNay());
const conNgay = het => Math.round((Date.parse(het) - Date.parse(homNay())) / 864e5);
/** Tinh trang cua 1 bang. null = bang mien phi, hoac dang tat ban */
function han(b, c) {
  const t = b && b.Tm; if (!t || !t.Het || !c.Bat) return null; const con = conNgay(t.Het);
  return { loai: t.Loai, het: t.Het, con, khoa: con < 0, nhac: con <= c.Nhac };
}
/** Bang da het han chua. Doc lai doc goc truoc khi khoa, de vua tra tien xong la dung duoc ngay */
async function daKhoa(g) {
  const c = await cai(); if (!c.Bat) return false;
  const b = (await dbio.bangGan()).find(x => x.id === g), h = han(b, c); if (!h || !h.khoa) return false;
  const s = await col('guilds').doc(String(g)).get(), h2 = han(s.exists && s.data(), c); if (h2 && h2.khoa) return true;
  dbio.quenBang(); return false;
}
/** Cac bang dang chay, bo bang het han: dung cho Bot gui tin theo gio */
async function bangChay() { const c = await cai(true); return (await dbio.moiBang()).filter(b => b.active !== false && !(han(b, c) || {}).khoa).map(b => b.id); }
/** Kem han dung vao danh sach bang tra ve web, giau truong noi bo */
async function kemHan(ds) {
  if (!ds.some(b => b.Tm)) return ds; const c = await cai();
  return ds.map(b => { if (!b.Tm) return b; const x = Object.assign({}, b), h = han(b, c); delete x.Tm; if (h) x.han = h; return x; });
}

/* ----- khach tu dang ky ----- */
async function moDangKy() { const c = await cai(); return c.Bat ? { ok: true, mo: true, ngay: c.Ngay_Thu, gia: c.Gia } : { ok: true, mo: false }; }
/** q: { bang, server, soNguoi, zalo, id, matKhau } */
async function dangKy(q) {
  const c = await cai(true); if (!c.Bat) throw new Error('Hiện chưa mở đăng ký');
  const ten = bang.tenHopLe(chu(q.bang, 41)), id = String(q.id || '').toLowerCase().trim(), zalo = String(q.zalo || '').replace(/[\s.]/g, ''), so = Number(q.soNguoi), mk = String(q.matKhau == null ? '' : q.matKhau).trim();
  if (ten.length > 40) throw new Error('Tên bang tối đa 40 ký tự');
  if (!/^0\d{9}$/.test(zalo)) throw new Error('Số Zalo gồm 10 số, bắt đầu bằng 0');
  if (!Number.isInteger(so) || so < 1 || so > 500) throw new Error('Số người từ 1 đến 500');
  if (!/^[a-z0-9]{3,20}$/.test(id)) throw new Error('Tên đăng nhập 3-20 ký tự, chỉ chữ thường và số');
  if (mk.length < 8 || mk.length > 40) throw new Error('Mật khẩu từ 8 đến 40 ký tự');
  if ((await col('tm_dang_ky').where('TT', '==', 'CHO').limit(CHO_TOI_DA).get()).size >= CHO_TOI_DA) throw new Error('Đang có quá nhiều đơn chờ duyệt, bạn quay lại sau nhé');
  const don = { TT: 'CHO', Bang: ten, Server: chu(q.server, 20), So_Nguoi: so, Zalo: zalo, Luc: luc() }, u = {}; auth.datMatKhau(u, mk); Object.assign(don, u);
  await dbio.db().runTransaction(async t => {
    const r = col('tm_dang_ky').doc(id), [s, s2] = [await t.get(r), await t.get(col('users').doc(id))];
    if (s2.exists || (s.exists && s.data().TT !== 'TU_CHOI')) throw new Error('Tên đăng nhập này đã có người dùng, chọn tên khác');
    t.set(r, don);
  });
  nhoViec = null; await nhatKy.tuDong('Bang ' + ten + ' đăng ký dùng thử, chờ duyệt');
  return { ok: true };
}
/** Dang nhap khong duoc: co phai don dang cho duyet khong (phai dung mat khau). null = khong phai */
async function xemDon(q) {
  const id = String(q.user || '').toLowerCase().trim(); if (!/^[a-z0-9]{3,20}$/.test(id) || !q.key) return null;
  const s = await col('tm_dang_ky').doc(id).get(), d = s.exists ? s.data() : null; if (!d || d.TT === 'DUYET' || !d.hash || auth.bam(d.muoi, String(q.key).trim()) !== d.hash) return null;
  const c = await cai(); return { ok: false, code: d.TT === 'CHO' ? 'CHO_DUYET' : 'TU_CHOI', don: { id, bang: d.Bang, server: d.Server, zalo: d.Zalo, luc: d.Luc, lyDo: d.Ly_Do || '' }, lienHe: c.Zalo || '', ngay: c.Ngay_Thu };
}

/* ----- khach gia han ----- */
const maMoi = () => Array.from(crypto.randomBytes(6), b => CHU_MA[b % 32]).join('');
const donRa = (ma, d, c) => ({ ma, nd: DAU + ma, thang: d.Thang, tien: d.Tien, xong: d.TT === 'XONG', den: d.Den || '', bank: d.TT === 'XONG' || !c.Bank ? null : { bin: c.Bank.bin, so: c.Bank.so, chu: c.Bank.chu, ten: (NGAN_HANG.find(n => n[0] === c.Bank.bin) || [])[1] || '' } });
/** q: { guild, ma? }. ma: hoi don da co tien chua (trang goi lai vai giay 1 lan, chi doc 1 doc) */
async function xemGiaHan(q) {
  const c = await cai();
  if (q.ma) {
    const s = /^[A-Z0-9]{6}$/.test(q.ma) && await col('tm_don').doc(q.ma).get(); if (!s || !s.exists || s.data().Guild !== q.guild) throw new Error('Không tìm thấy lần gia hạn này');
    if (s.data().TT === 'XONG') dbio.quenBang(); return { ok: true, don: donRa(q.ma, s.data(), c) };
  }
  const s = await col('guilds').doc(q.guild).get(), h = han(s.exists && s.data(), c);
  return { ok: true, han: h, goi: h ? GOI.map(n => ({ thang: n, tien: n * c.Gia, den: congThang(goc(h.het), n) })) : [], coBank: !!c.Bank, lienHe: c.Zalo || '' };
}
/** Tao ma chuyen khoan. Con ma cu chua dung, cung goi cung gia thi dung lai. q: { guild, thang } */
async function taoDonTT(q, by) {
  const c = await cai(true), n = Number(q.thang); if (!c.Bat) throw new Error('Hệ thống đang không thu phí'); if (GOI.indexOf(n) < 0) throw new Error('Chọn gói 1, 3 hoặc 6 tháng');
  if (!c.Bank) throw new Error('Chưa có tài khoản nhận tiền, nhắn admin để gia hạn');
  const g = await col('guilds').doc(q.guild).get(); if (!g.exists || !g.data().Tm) throw new Error('Bang này dùng miễn phí, không cần gia hạn');
  const cu = (await col('tm_don').where('Guild', '==', q.guild).where('TT', '==', 'CHO').limit(20).get()).docs.find(d => d.data().Thang === n && d.data().Tien === n * c.Gia); if (cu) return { ok: true, daCo: true, don: donRa(cu.id, cu.data(), c) };
  const d = { Guild: q.guild, Thang: n, Tien: n * c.Gia, TT: 'CHO', Luc: luc(), By: by }; let ma;
  for (let i = 0; i < 5; i++) { ma = maMoi(); if (!(await col('tm_don').doc(ma).get()).exists) break; }
  await col('tm_don').doc(ma).set(d); return { ok: true, don: donRa(ma, d, c), _nk: 'Tạo mã gia hạn ' + n + ' tháng, ' + tien(d.Tien) };
}

/* ----- SePay bao tien vao ----- */
/** Cong han trong giao dich t. b: du lieu bang, r: doc bang */
function congHan(t, r, b, den) { t.set(r, { Tm: Object.assign({}, b.Tm, { Loai: 'TRA', Het: den }) }, { merge: true }); }
/** p: noi dung SePay gui. Tra ve ma ket qua de kiem tra */
async function tienVao(p) {
  const so = String(p.id == null ? '' : p.id), n = Math.round(Number(p.transferAmount)); if (!/^[\w-]{1,60}$/.test(so)) throw new Error('Thiếu số giao dịch');
  if (p.transferType !== 'in' || !(n > 0)) return 'BO_QUA';
  const chuoi = [p.code, p.content, p.description].map(v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '')).join('|'), ds = Array.from(new Set(Array.from(chuoi.matchAll(/JX1([A-Z0-9]{6})/g), m => m[1]))).slice(0, 4);
  let ma = ''; for (const m of ds) if ((await col('tm_don').doc(m).get()).exists) { ma = m; break; }
  if (!ma) return 'KHONG_MA'; // tien rieng cua chu tai khoan, khong luu gi
  const kq = await dbio.db().runTransaction(async t => {
    const rG = col('tm_giao_dich').doc(so), rD = col('tm_don').doc(ma), g0 = await t.get(rG); if (g0.exists) return { kq: 'DA_CO' };
    const d = (await t.get(rD)).data(), rB = col('guilds').doc(d.Guild), sB = await t.get(rB), b = sB.exists ? sB.data() : null, nay = luc();
    const loi = !b || !b.Tm ? 'KHONG_BANG' : d.TT === 'XONG' ? 'TRUNG' : n < d.Tien ? 'THIEU' : '', gd = { Luc: nay, M: homNay().slice(0, 7), Tien: n, Can: d.Tien, Ma: ma, Guild: d.Guild, Ten: b ? b.ten : d.Guild, Thang: d.Thang, KQ: loi || 'XONG', Can_Xem: !!loi };
    if (!loi) { gd.Den = congThang(goc(b.Tm.Het), d.Thang); congHan(t, rB, b, gd.Den); t.set(rD, { TT: 'XONG', Xong_Luc: nay, Den: gd.Den, Giao_Dich: so }, { merge: true }); }
    t.set(rG, gd); return { kq: gd.KQ, gd };
  });
  if (kq.gd) { dbio.quenBang(); nhoViec = null; await nhatKy.tuDong('Bang ' + kq.gd.Ten + ' chuyển ' + tien(n) + (kq.kq === 'XONG' ? ', tự gia hạn tới ' + ngayVN(kq.gd.Den) : ', chưa tự gia hạn, cần xem')); }
  return kq.kq;
}
const ngayVN = d => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const trungKhoa = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
/** Dia chi SePay goi toi: /api?nguon=sepay, kem "Authorization: Apikey <khoa>" */
async function nhanSePay(req, res, body) {
  try {
    let k = String((req.headers && req.headers.authorization) || '').replace(/^apikey\s+/i, '').trim(), c = await cai();
    if (c.Khoa && k && !trungKhoa(k, c.Khoa)) c = await cai(true); // vua doi khoa o may chu khac
    if (!c.Khoa || !k || !trungKhoa(k, c.Khoa)) return res.status(401).json({ success: false, message: 'Sai khoá' });
    const kq = await tienVao(body || {}); return res.status(200).json({ success: true, kq });
  } catch (e) { console.error('[sepay]', e && e.stack || e); return res.status(500).json({ success: false }); } // SePay se goi lai
}

/* ----- tai khoan chu ----- */
async function xemThuongMai(u) {
  chiChu(u); const c = await cai(true), nay = homNay(), M = nay.slice(0, 7);
  const [dk, ds, thang, xem] = await Promise.all([col('tm_dang_ky').where('TT', '==', 'CHO').get(), dbio.moiBang(), col('tm_giao_dich').where('M', '==', M).get(), col('tm_giao_dich').where('Can_Xem', '==', true).get()]);
  const gd = d => { const x = d.data(); return { id: d.id, luc: x.Luc, tien: x.Tien, can: x.Can, ma: DAU + x.Ma, bang: x.Ten, thang: x.Thang, kq: x.KQ, den: x.Den || '' }; }, moi = (a, b) => (a.luc < b.luc ? 1 : -1);
  return { ok: true, cai: { bat: c.Bat, gia: c.Gia, ngay: c.Ngay_Thu, nhac: c.Nhac, bank: c.Bank, zalo: c.Zalo, coKhoa: !!c.Khoa }, nganHang: NGAN_HANG,
    cho: dk.docs.map(d => { const x = d.data(); return { id: d.id, bang: x.Bang, server: x.Server, so: x.So_Nguoi, zalo: x.Zalo, luc: x.Luc }; }).sort((a, b) => (a.luc < b.luc ? -1 : 1)),
    bang: ds.filter(b => b.active !== false).map(b => (b.Tm ? { id: b.id, ten: b.ten, loai: b.Tm.Loai, het: b.Tm.Het, con: conNgay(b.Tm.Het), zalo: b.Tm.Zalo || '', chu: b.Tm.Chu || '', thuKy: (b.Tm.TK || []).length } : { id: b.id, ten: b.ten, loai: 'FREE' })),
    thu: thang.docs.filter(d => d.data().KQ !== 'BO').reduce((a, d) => a + d.data().Tien, 0), vao: thang.docs.filter(d => !d.data().Can_Xem).map(gd).sort(moi).slice(0, 30), xem: xem.docs.map(gd).sort(moi) };
}
/** Sua tung phan. q: { bat?, gia?, ngay?, nhac?, zalo?, bank?: { bin, so, chu } } */
async function luuThuongMai(u, q) {
  chiChu(u); const p = {}, so = (v, a, b, t) => { const n = Number(v); if (!Number.isInteger(n) || n < a || n > b) throw new Error(t); return n; };
  if (q.bat !== undefined) p.Bat = q.bat === true;
  if (q.gia !== undefined) p.Gia = so(q.gia, 2000, 5e7, 'Giá từ 2.000đ đến 50.000.000đ');
  if (q.ngay !== undefined) p.Ngay_Thu = so(q.ngay, 1, 90, 'Dùng thử từ 1 đến 90 ngày');
  if (q.nhac !== undefined) p.Nhac = so(q.nhac, 1, 14, 'Nhắc trước từ 1 đến 14 ngày');
  if (q.zalo !== undefined) { p.Zalo = String(q.zalo || '').replace(/[\s.]/g, ''); if (p.Zalo && !/^0\d{9}$/.test(p.Zalo)) throw new Error('Số Zalo gồm 10 số, bắt đầu bằng 0'); }
  if (q.bank !== undefined) {
    const b = q.bank || {}, tk = String(b.so || '').replace(/\s/g, '').toUpperCase(), ten = logic.boDau(chu(b.chu, 50)).toUpperCase();
    if (!NGAN_HANG.some(n => n[0] === b.bin)) throw new Error('Chọn ngân hàng'); if (!/^[A-Z0-9]{5,19}$/.test(tk)) throw new Error('Số tài khoản không đúng'); if (!ten) throw new Error('Thiếu tên chủ tài khoản');
    p.Bank = { bin: b.bin, so: tk, chu: ten };
  }
  if (!Object.keys(p).length) throw new Error('Không có gì để sửa');
  await refCai().set(p, { merge: true }); nhoCai = null; await cai(true);
  return { ok: true, _nk: p.Bat !== undefined ? (p.Bat ? 'Mở' : 'Tắt') + ' bán hệ thống cho bang khác' : p.Bank ? 'Đổi tài khoản nhận tiền gia hạn' : 'Đổi cài đặt bán hệ thống' };
}
/** Tao khoa cho SePay goi vao. Chi hien 1 lan, tao lai thi khoa cu het dung */
async function taoKhoaSePay(u) {
  chiChu(u); const k = 'jx1_' + crypto.randomBytes(24).toString('hex'); await refCai().set({ Khoa: k }, { merge: true }); nhoCai = null; return { ok: true, khoa: k, _nk: 'Tạo khoá nhận tiền SePay mới' };
}
/** Duyet 1 don: tao bang, tao tai khoan, bat dau dung thu tu hom nay, tat ca trong 1 lan ghi. q: { id } */
async function duyetDK(u, q) {
  chiChu(u); const c = await cai(true), id = String(q.id || ''), r = col('tm_dang_ky').doc(/^[a-z0-9]{3,20}$/.test(id) ? id : '_'), ds = await dbio.moiBang();
  const kq = await dbio.db().runTransaction(async t => {
    const s = await t.get(r); if (!s.exists || s.data().TT !== 'CHO') throw new Error('Đơn này đã xử lý rồi');
    const d = s.data(), rU = col('users').doc(id); if ((await t.get(rU)).exists) throw new Error('Tên đăng nhập này đã có, từ chối đơn để khách chọn tên khác');
    const ten = bang.tenHopLe(d.Bang + (d.Server ? ' - ' + d.Server : '')), g = bang.sinhIdTuTen(ten, ds.map(b => b.id)), rB = col('guilds').doc(g); if ((await t.get(rB)).exists) throw new Error('Trùng mã bang, bấm duyệt lại');
    const dau = logic.boDau(d.Bang).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'bang', da = new Set(ds.flatMap(b => [String(b.id).toLowerCase(), b.link])); let link = dau.length > 1 ? dau : 'bang' + dau, n = 2; while (da.has(link)) link = dau + n++;
    const Het = logic.congNgay(homNay(), c.Ngay_Thu);
    t.set(rB, { ten, active: true, taoLuc: luc(), taoBoi: u.id, link, Tm: { Loai: 'THU', Het, Chu: id, Zalo: d.Zalo, Tu: homNay() } });
    t.set(rB.collection('cau_hinh').doc('config'), { Tinh_Luong: true, Cach_Chia: 'TONG' });
    t.set(rU, { ten: d.Bang.slice(0, 40), quyen: { [g]: auth.DS_QUYEN_HOP_LE.slice() }, active: true, taoLuc: luc(), muoi: d.muoi, hash: d.hash, Thue: true });
    const x = Object.assign({}, d, { TT: 'DUYET', Guild: g, Xu_Ly_Luc: luc() }); delete x.muoi; delete x.hash; t.set(r, x); return { ten, het: Het, zalo: d.Zalo };
  });
  dbio.quenBang(); nhoViec = null; return Object.assign({ ok: true, _nk: 'Duyệt bang ' + kq.ten + ', dùng thử tới ' + ngayVN(kq.het) }, kq);
}
async function tuChoiDK(u, q) {
  chiChu(u); const r = col('tm_dang_ky').doc(String(q.id || '_')); let ten;
  await dbio.db().runTransaction(async t => { const s = await t.get(r); if (!s.exists || s.data().TT !== 'CHO') throw new Error('Đơn này đã xử lý rồi'); ten = s.data().Bang; t.set(r, { TT: 'TU_CHOI', Ly_Do: chu(q.lyDo, 120), Xu_Ly_Luc: luc() }, { merge: true }); });
  nhoViec = null; return { ok: true, _nk: 'Từ chối đăng ký của bang ' + ten };
}
/** Tang ngay hoac khach tra tien mat. q: { id: bang, ngay } */
async function giaHanTay(u, q) {
  chiChu(u); const n = Number(q.ngay); if (!Number.isInteger(n) || n < 1 || n > 400) throw new Error('Số ngày từ 1 đến 400');
  const r = col('guilds').doc(/^\w{1,40}$/.test(q.id || '') ? q.id : '_'); let ten, den;
  await dbio.db().runTransaction(async t => { const s = await t.get(r), b = s.exists && s.data(); if (!b || !b.Tm) throw new Error('Bang này không có hạn dùng'); ten = b.ten; den = logic.congNgay(goc(b.Tm.Het), n); t.set(r, { Tm: Object.assign({}, b.Tm, { Het: den }) }, { merge: true }); });
  dbio.quenBang(); return { ok: true, den, _nk: 'Gia hạn tay bang ' + ten + ' thêm ' + n + ' ngày, tới ' + ngayVN(den) };
}
/** Tien vao ma may khong tu gia han. q: { id, viec: GIA_HAN | BO_QUA } */
async function xuLyGD(u, q) {
  chiChu(u); const r = col('tm_giao_dich').doc(/^[\w-]{1,60}$/.test(q.id || '') ? q.id : '_'), gh = q.viec === 'GIA_HAN'; let ten, den = '';
  await dbio.db().runTransaction(async t => {
    const s = await t.get(r), x = s.exists && s.data(); if (!x || !x.Can_Xem) throw new Error('Khoản này đã xử lý rồi'); ten = x.Ten;
    if (!gh) return t.set(r, { Can_Xem: false, KQ: 'BO' }, { merge: true });
    const rB = col('guilds').doc(x.Guild), sB = await t.get(rB), b = sB.exists && sB.data(); if (!b || !b.Tm) throw new Error('Bang này không còn trong hệ thống');
    den = congThang(goc(b.Tm.Het), x.Thang); congHan(t, rB, b, den); t.set(r, { Can_Xem: false, KQ: 'TAY', Den: den }, { merge: true }); t.set(col('tm_don').doc(x.Ma), { TT: 'XONG', Den: den, Xong_Luc: luc() }, { merge: true });
  });
  dbio.quenBang(); nhoViec = null; return { ok: true, den, _nk: gh ? 'Duyệt gia hạn bang ' + ten + ' tới ' + ngayVN(den) : 'Bỏ qua 1 khoản chuyển của bang ' + ten };
}

/** Viec cho nut chuong. Tai khoan chu: don cho duyet, tien can xem. Khach: sap het han */
async function viec(u, ds) {
  const c = await cai(); if (!c.Bat) return []; const L = [], them = (b, loai, noiDung, phu, nut, toi, n) => L.push({ guild: b.id, bang: b.ten || b.id, gap: true, loai, noiDung, phu, nut, toi, soLuong: n || 1 });
  if (u.chu) {
    if (!nhoViec || Date.now() - nhoViec.luc > NHO) { const [a, b] = await Promise.all([col('tm_dang_ky').where('TT', '==', 'CHO').limit(CHO_TOI_DA).get(), col('tm_giao_dich').where('Can_Xem', '==', true).limit(20).get()]); nhoViec = { luc: Date.now(), dk: a.size, gd: b.size }; }
    ds.forEach(b => { if (nhoViec.dk) them(b, 'DANG_KY', nhoViec.dk + ' bang chờ duyệt dùng thử', 'Duyệt xong khách mới vào được', 'Duyệt', 'ThuongMai', nhoViec.dk); if (nhoViec.gd) them(b, 'TIEN_XEM', nhoViec.gd + ' khoản tiền cần xem', 'Chưa tự gia hạn được', 'Xem', 'ThuongMai', nhoViec.gd); });
  } else for (const b of ds) { const h = han(b, c); if (h && h.nhac && (await auth.capCua(u, b.id)).indexOf('ADMIN_BANG') >= 0) them(b, 'HET_HAN', h.khoa ? 'Bang đã hết hạn dùng' : h.con ? 'Còn ' + h.con + ' ngày là hết hạn' : 'Hôm nay là ngày cuối', 'Gia hạn để không gián đoạn', 'Gia hạn', 'GiaHan'); }
  return L;
}
const _quen = () => { nhoCai = null; nhoViec = null; };

module.exports = { moDangKy, dangKy, xemDon, xemGiaHan, taoDonTT, tienVao, nhanSePay, xemThuongMai, luuThuongMai, taoKhoaSePay, duyetDK, tuChoiDK, giaHanTay, xuLyGD, daKhoa, bangChay, kemHan, viec, congThang, NGAN_HANG, _quen };
