// Port cua he thong phan quyen + tai khoan trong Code.gs (section 7), dung lai nguyen y tuong:
// mat khau khong luu goc, chi luu hash SHA-256(muoi|mat_khau). Doi tu PropertiesService sang Firestore.
'use strict';
const crypto = require('crypto');
const dbio = require('./db');

// Quyen gan rieng cho tung bang: {GUILD_A:'CHAM_CONG', GUILD_B:'XEM'}. CHU co moi bang.
const CAP = { XEM: 1, CHAM_CONG: 2, TINH_LUONG: 3, ADMIN_BANG: 4, CHU: 5 };
const QUYEN = { xem: 1, xemThang: 2, anh: 2, duyet: 2, chamTay: 2, chamBangTay: 2, xoaCongHD: 2, chuyenAnh: 2, hocAlias: 2, deXuatAlias: 4, themLich: 4, doiChieu: 4, chotLuong: 3, capMa: 4, guiLaiLoi: 4, caiLuong: 5, xemTongKet: 3, guiTinGiu: 4, themKim: 3, themThuong: 3, tatKim: 3, dsThanhVien: 1, themTV: 4, napDanhSach: 4, xoaDanhSach: 5, suaTV: 4, tickPhat: 3, xemKhaoSat: 4, ghiKhaoSat: 4, caiKhaoSat: 5, suaLich: 4, luuMoc: 5, xemCachTinh: 5, kiemTen: 2, congTen: 2, suaCong: 2, themVaiTro: 4, suaVaiTro: 4, xoaVaiTro: 4, xemMau: 2, xemThuMau: 4, luuMau: 4, dsMauTin: 2, luuMauTin: 4, xoaMauTin: 4, dsLichGui: 4, luuLichGui: 4, tatLichGui: 4, xoaLichGui: 4, guiNgay: 4, guiThongBao: 1, dsThongBao: 1, xemCongThuc: 1, doiCongThuc: 3, xemThuTuAnh: 1, doiThuTuAnh: 4 };

function sha256Hex(s) { return crypto.createHash('sha256').update(String(s), 'utf8').digest('hex'); }
function bam(muoi, khoaDN) { return sha256Hex(muoi + '|' + khoaDN); }

function matKhauHopLe(mk) {
  const s = String(mk == null ? '' : mk);
  if (s.length < 6 || s.length > 40) throw new Error('Mật khẩu từ 6 đến 40 ký tự');
  return s;
}
/** Dat mat khau do nguoi dung tu chon: he thong chi luu hash, khong luu mat khau goc */
function datMatKhau(u, mk) { const s = matKhauHopLe(mk); u.muoi = crypto.randomUUID(); u.hash = bam(u.muoi, s); }
/** Cap khoa dang nhap ngau nhien 16 ky tu (dung cho tai khoan chu khoi tao) */
function khoaMoi(u) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', h = sha256Hex(crypto.randomUUID() + crypto.randomUUID());
  let k = ''; for (let i = 0; i < 16; i++) k += (i && i % 4 === 0 ? '-' : '') + A[parseInt(h.substr(i * 2, 2), 16) % 32];
  u.muoi = crypto.randomUUID(); u.hash = bam(u.muoi, k); return k;
}
/** q: { user, key } -> tra ve user neu dung, null neu sai */
async function xacThuc(q) {
  const u = await dbio.layUser(String(q.user || '').toLowerCase());
  if (!u || !u.active) return null;
  return bam(u.muoi, String(q.key || '').trim()) === u.hash ? u : null;
}
/** Cap cua user u voi bang g (CAP.XEM..CAP.CHU, hoac 0 neu khong co quyen / bang khong active) */
async function capCua(u, g) {
  const ds = await dbio.dsBangActive();
  if (ds.indexOf(g) < 0) return 0;
  return u.chu ? CAP.CHU : (CAP[(u.quyen || {})[g]] || 0);
}
async function locQuyen(x) {
  const ds = await dbio.moiBang(), o = {};
  Object.keys(x || {}).forEach(g => {
    if (!ds.some(b => b.id === g)) throw new Error('Bang không hợp lệ: ' + g);
    if (!x[g]) return;
    if (['XEM', 'CHAM_CONG', 'TINH_LUONG', 'ADMIN_BANG'].indexOf(x[g]) < 0) throw new Error('Quyền không hợp lệ: ' + x[g]);
    o[g] = x[g];
  });
  return o;
}
function tenHienThi(t) {
  const n = String(t).replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!n) throw new Error('Thiếu tên hiển thị');
  return n;
}
function lo(u) { return { id: u.id, ten: u.ten, chu: !!u.chu, quyen: u.quyen, active: u.active, taoLuc: u.taoLuc }; } // khong bao gio tra hash

/** Tao tai khoan CHU dau tien cua he thong. Chi chay duoc 1 lan duy nhat (khi chua co ai la chu). */
async function khoiTaoChu(q) {
  const daCo = await dbio.coChuNaoChua();
  if (daCo) throw new Error('Hệ thống đã có tài khoản chủ, không khởi tạo lại được');
  const id = String(q.user || '').toLowerCase().trim();
  if (!/^[a-z0-9]{3,20}$/.test(id)) throw new Error('Tên đăng nhập 3-20 ký tự, chỉ chữ thường và số');
  const u = { id, ten: tenHienThi(q.ten || q.user), chu: true, active: true, quyen: {}, taoLuc: new Date().toISOString() };
  datMatKhau(u, q.matKhau);
  await dbio.ghiUser(u);
  return { ok: true, user: lo(u) };
}

/** Tao tai khoan moi (chi CHU duoc tao). q.quyen: {guildId: 'XEM'|'CHAM_CONG'|'TINH_LUONG'|'ADMIN_BANG'} */
async function taoTK(nguoiGoi, q) {
  if (!nguoiGoi.chu) throw new Error('Chỉ tài khoản chủ mới tạo được tài khoản mới');
  const id = String(q.user || '').toLowerCase().trim();
  if (!/^[a-z0-9]{3,20}$/.test(id)) throw new Error('Tên đăng nhập 3-20 ký tự, chỉ chữ thường và số');
  if (await dbio.layUser(id)) throw new Error('Tên đăng nhập đã có');
  const quyen = await locQuyen(q.quyen);
  if (!Object.keys(quyen).length) throw new Error('Chọn ít nhất 1 bang');
  const u = { id, ten: tenHienThi(q.ten || q.user), quyen, active: true, taoLuc: new Date().toISOString() };
  datMatKhau(u, q.matKhau);
  await dbio.ghiUser(u);
  return { ok: true, user: lo(u) };
}

module.exports = { CAP, QUYEN, bam, matKhauHopLe, datMatKhau, khoaMoi, xacThuc, capCua, locQuyen, tenHienThi, lo, khoiTaoChu, taoTK };
