// Port cua he thong phan quyen + tai khoan trong Code.gs (section 7), dung lai nguyen y tuong:
// mat khau khong luu goc, chi luu hash SHA-256(muoi|mat_khau). Doi tu PropertiesService sang Firestore.
'use strict';
const crypto = require('crypto');
const dbio = require('./db');

// Quyen gan rieng cho tung bang: moi bang la 1 MANG cac quyen DOC LAP, khong con xep chong len nhau
// (vd {GUILD_A: ['CHAM_CONG','TINH_LUONG'], GUILD_B: ['XEM']} - GUILD_A duoc 2 quyen rieng, khong tu
// dong co quyen con lai nao khac). CHU luon co du moi quyen o moi bang, khong luu trong quyen{}.
// Tuong thich nguoc: du lieu cu luu 1 CHUOI don (vd 'TINH_LUONG') cho 1 bang van doc duoc, duoc
// hieu la "co du quyen tu muc do cu tro xuong" (giu dung hanh vi cu cho tai khoan chua duoc sua lai) -
// nhung tu nay ve sau moi lan luu deu luu dang MANG (doc lap that su).
const CAP = { XEM: 1, CHAM_CONG: 2, TINH_LUONG: 3, ADMIN_BANG: 4, CHU: 5 };
const DS_QUYEN_HOP_LE = ['XEM', 'CHAM_CONG', 'TINH_LUONG', 'ADMIN_BANG'];
// Moi hanh dong doi hoi DUNG 1 quyen rieng (khong con la 1 "muc do", nen ADMIN_BANG khong con tu
// dong di kem CHAM_CONG/TINH_LUONG nua - phai duoc tick rieng neu muon).
// Thu ky cua bang thue: lo thanh vien thi duoc lam cac viec nay du khong phai admin bang; cai dat cach tinh va cong thuc thi khong duoc dung toi
const VIEC_TV = new Set(['themTV', 'napDanhSach', 'suaTV', 'capMa', 'xemMK', 'capMK', 'boSungHoSo']), CAM_THU_KY = new Set(['doiCongThuc', 'doiCheDoCTNguoiChoi', 'luuHoan']);
const QUYEN = { xem: 'XEM', xemThuKy: 'CHU', themThuKy: 'CHU', xoaThuKy: 'CHU', xemGiaHan: 'XEM', taoDonTT: 'ADMIN_BANG', xemLuotXem: 'ADMIN_BANG', chonTen: 'CHAM_CONG', xemItDi: 'CHAM_CONG', nhacItDi: 'CHAM_CONG', xinNghi: 'CHAM_CONG', luuItDi: 'ADMIN_BANG', boSungHoSo: 'ADMIN_BANG', xemForm: 'CHAM_CONG', xemLoc: 'CHAM_CONG', luuForm: 'ADMIN_BANG', xemDonMoi: 'CHAM_CONG', duyetDon: 'CHAM_CONG', tuChoiDon: 'CHAM_CONG', xemBangCT: 'XEM', xemThang: 'CHAM_CONG', anh: 'CHAM_CONG', duyet: 'CHAM_CONG', chamTay: 'CHAM_CONG', chamBangTay: 'CHAM_CONG', docAnh: 'CHAM_CONG', xoaCongHD: 'CHAM_CONG', chuyenAnh: 'CHAM_CONG', hocAlias: 'CHAM_CONG', deXuatAlias: 'ADMIN_BANG', themLich: 'ADMIN_BANG', doiChieu: 'ADMIN_BANG', chotLuong: 'TINH_LUONG', capMa: 'ADMIN_BANG', xemMK: 'ADMIN_BANG', capMK: 'ADMIN_BANG', guiLaiLoi: 'ADMIN_BANG', caiLuong: 'CHU', xemTongKet: 'TINH_LUONG', guiTinGiu: 'ADMIN_BANG', themKim: 'TINH_LUONG', xemDauGia: 'TINH_LUONG', xemSan: 'TINH_LUONG', luuVatPham: 'TINH_LUONG', moSan: 'TINH_LUONG', suaSan: 'TINH_LUONG', xoaLuot: 'TINH_LUONG', xoaSan: 'TINH_LUONG', xacNhanSan: 'TINH_LUONG', hoanSan: 'TINH_LUONG', khongLay: 'TINH_LUONG', docTinSan: 'TINH_LUONG', luuDauGia: 'TINH_LUONG', banTon: 'TINH_LUONG', nhanKim: 'TINH_LUONG', xoaDauGia: 'TINH_LUONG', luuGiai: 'TINH_LUONG', xoaGiai: 'TINH_LUONG', chiaGiai: 'TINH_LUONG', goChiaGiai: 'TINH_LUONG', raSoat: 'TINH_LUONG', xemViecChot: 'TINH_LUONG', boQuaRaSoat: 'TINH_LUONG', guiPhieuCho: 'TINH_LUONG', xemCanhBao: 'ADMIN_BANG', luuCanhBao: 'ADMIN_BANG', guiThuCanhBao: 'ADMIN_BANG', themThuong: 'TINH_LUONG', goThuong: 'TINH_LUONG', thuongBangChu: 'TINH_LUONG', luuHoanTuan: 'TINH_LUONG', luuHoan: 'TINH_LUONG', tatKim: 'TINH_LUONG', suaKim: 'TINH_LUONG', dsThanhVien: 'XEM', themTV: 'ADMIN_BANG', napDanhSach: 'ADMIN_BANG', xoaDanhSach: 'CHU', suaTV: 'ADMIN_BANG', tickPhat: 'TINH_LUONG', xemKhaoSat: 'ADMIN_BANG', ghiKhaoSat: 'ADMIN_BANG', caiKhaoSat: 'CHU', duyetThem: 'CHAM_CONG', suaLich: 'ADMIN_BANG', gopLichCu: 'ADMIN_BANG', xoaLich: 'ADMIN_BANG', xemLichTuan: 'XEM', demCongLich: 'ADMIN_BANG', luuLichTuan: 'ADMIN_BANG', luuMoc: 'CHU', xemCachTinh: 'CHU', kiemTen: 'CHAM_CONG', congTen: 'CHAM_CONG', suaCong: 'CHAM_CONG', themVaiTro: 'ADMIN_BANG', suaVaiTro: 'ADMIN_BANG', xoaVaiTro: 'ADMIN_BANG', xemMau: 'CHAM_CONG', xemThuMau: 'ADMIN_BANG', luuMau: 'ADMIN_BANG', dsMauTin: 'CHAM_CONG', luuMauTin: 'ADMIN_BANG', xoaMauTin: 'ADMIN_BANG', dsLichGui: 'ADMIN_BANG', luuLichGui: 'ADMIN_BANG', tatLichGui: 'ADMIN_BANG', xoaLichGui: 'ADMIN_BANG', guiNgay: 'ADMIN_BANG', guiThongBao: 'XEM', dsThongBao: 'XEM', xemCongThuc: 'XEM', doiCongThuc: 'TINH_LUONG', xemThuTuAnh: 'XEM', doiThuTuAnh: 'ADMIN_BANG', xemCheDoCTNguoiChoi: 'XEM', doiCheDoCTNguoiChoi: 'TINH_LUONG', xemNhomPL: 'XEM', themNhomPL: 'ADMIN_BANG', suaNhomPL: 'ADMIN_BANG', xoaNhomPL: 'ADMIN_BANG' };
// Du lieu cu (1 chuoi) -> mang quyen tuong duong, de tai khoan chua duoc sua lai khong bi mat quyen dang co.
const KE_THUA_CU = { XEM: ['XEM'], CHAM_CONG: ['XEM', 'CHAM_CONG'], TINH_LUONG: ['XEM', 'CHAM_CONG', 'TINH_LUONG'], ADMIN_BANG: ['XEM', 'CHAM_CONG', 'TINH_LUONG', 'ADMIN_BANG'] };
/** Chuan hoa 1 gia tri quyen (string cu hoac mang moi) thanh mang quyen doc lap. */
function chuanHoaQuyen(v) {
  if (Array.isArray(v)) return v.filter(x => DS_QUYEN_HOP_LE.indexOf(x) >= 0);
  return KE_THUA_CU[v] || [];
}

function sha256Hex(s) { return crypto.createHash('sha256').update(String(s), 'utf8').digest('hex'); }
function bam(muoi, khoaDN) { return sha256Hex(muoi + '|' + khoaDN); }

function matKhauHopLe(mk) {
  const s = String(mk == null ? '' : mk);
  if (s.length < 6 || s.length > 40) throw new Error('Mật khẩu từ 6 đến 40 ký tự');
  return s;
}
/** Dat mat khau do nguoi dung tu chon: he thong chi luu hash, khong luu mat khau goc */
function datMatKhau(u, mk) { const s = matKhauHopLe(mk); delete u.Tam; u.muoi = crypto.randomUUID(); u.hash = bam(u.muoi, s); }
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
  if (u.Tam) return u.Tam.P && Date.now() < u.Tam.PH && bam(u.muoi, String(q.key || '').trim()) === u.Tam.P ? u : null; // dang dung mat khau tam: chi nhan phien do vaoTam cap (tk_tam.js)
  return bam(u.muoi, String(q.key || '').trim()) === u.hash ? u : null;
}
/** Quyen cua u o bang g; thu ky lo cham cong thi kem THANH_VIEN (chi may chu tu them, khong luu) */
function quyenThat(u, g) { const c = chuanHoaQuyen((u.quyen || {})[g]); return u.ThuKy === g && c.indexOf('CHAM_CONG') >= 0 ? c.concat('THANH_VIEN') : c; }
/** Mang cac quyen DOC LAP cua user u o bang g (vd ['CHAM_CONG','TINH_LUONG']), rong neu khong co quyen /
 * bang khong active. CHU luon co du moi quyen (ke ca 'CHU', chi minh CHU moi co). */
async function capCua(u, g) {
  const b = (await dbio.bangGan()).find(x => x.active !== false && x.id === g);
  if (!b) return [];
  if (u.chu) return DS_QUYEN_HOP_LE.concat(['CHU']);
  const cap = quyenThat(u, g);
  return cap.length && b.Tm && b.Tm.Chu === u.id ? cap.concat('CHU') : cap; // khach thue: them quyen cai luong o dung bang cua ho, khong phai tai khoan chu (u.chu)
}
/** q.quyen: { guildId: ['XEM','CHAM_CONG',...] } - moi bang 1 mang quyen doc lap (khong nhan 'CHU', chi CHU
 * moi co, khong gan duoc qua day). Van chap nhan 1 chuoi don (dang cu) cho tuong thich nguoc khi goi tu noi khac. */
async function locQuyen(x) {
  const ds = await dbio.moiBang(), o = {};
  Object.keys(x || {}).forEach(g => {
    if (!ds.some(b => b.id === g)) throw new Error('Bang không hợp lệ: ' + g);
    const mang = Array.isArray(x[g]) ? x[g] : (x[g] ? [x[g]] : []);
    const sach = mang.filter(v => DS_QUYEN_HOP_LE.indexOf(v) >= 0);
    if (mang.some(v => DS_QUYEN_HOP_LE.indexOf(v) < 0)) throw new Error('Quyền không hợp lệ: ' + mang.find(v => DS_QUYEN_HOP_LE.indexOf(v) < 0));
    if (!sach.length) return;
    o[g] = sach;
  });
  return o;
}
function tenHienThi(t) {
  const n = String(t).replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!n) throw new Error('Thiếu tên hiển thị');
  return n;
}
function lo(u) { return { id: u.id, ten: u.ten, chu: !!u.chu, quyen: u.quyen, active: u.active, taoLuc: u.taoLuc, thuKy: !!u.ThuKy, tam: !!u.Tam }; } // khong bao gio tra hash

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

/** Tao tai khoan moi (chi CHU duoc tao). q.quyen: {guildId: ['XEM'|'CHAM_CONG'|'TINH_LUONG'|'ADMIN_BANG', ...]} (mang doc lap; cung nhan 1 chuoi don cho tuong thich nguoc) */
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

/** Danh sach toan bo tai khoan (man hinh Quan ly tai khoan). Chi CHU goi duoc. */
async function dsUser(nguoiGoi) {
  if (!nguoiGoi.chu) throw new Error('Chỉ tài khoản chủ mới xem được danh sách tài khoản');
  const ds = await dbio.layTatCaUser();
  return { ok: true, list: ds.map(lo) };
}

/** Tao tai khoan moi - alias cua taoTK nhung nhan dung ten tham so nhu frontend dang goi (id thay vi user).
 * q: { id, ten, matKhau, quyen } */
async function taoUser(nguoiGoi, q) {
  return taoTK(nguoiGoi, Object.assign({}, q, { user: q.id }));
}

/** Sua 1 tai khoan da co (khong phai CHU). Chi CHU goi duoc.
 * q: { id, ten, quyen?, active?, matKhauMoi? } */
async function suaUser(nguoiGoi, q) {
  if (!nguoiGoi.chu) throw new Error('Chỉ tài khoản chủ mới sửa được tài khoản');
  const id = String(q.id || '').toLowerCase().trim();
  const u = await dbio.layUser(id);
  if (!u) throw new Error('Không tìm thấy tài khoản: ' + id);
  if (u.chu) {
    if (q.ten !== undefined) u.ten = tenHienThi(q.ten);
  } else {
    if (q.ten !== undefined) u.ten = tenHienThi(q.ten);
    if (q.quyen !== undefined) u.quyen = await locQuyen(q.quyen);
    if (q.active !== undefined) u.active = !!q.active;
    if (q.matKhauMoi) datMatKhau(u, q.matKhauMoi);
  }
  await dbio.ghiUser(u);
  return { ok: true };
}

/** Nguoi dang nhap tu doi ten hien thi cua chinh minh. q: { ten } */
async function doiTenCuaToi(nguoiGoi, q) {
  const u = await dbio.layUser(nguoiGoi.id);
  u.ten = tenHienThi(q.ten);
  await dbio.ghiUser(u);
  return { ok: true, user: lo(u) };
}

/** Nguoi dang nhap tu doi mat khau cua chinh minh. q: { matKhauMoi } */
async function doiMatKhauCuaToi(nguoiGoi, q) {
  const u = await dbio.layUser(nguoiGoi.id);
  datMatKhau(u, q.matKhauMoi);
  await dbio.ghiUser(u);
  return { ok: true };
}

/** Dat lai mat khau "123456" cho TOAN BO tai khoan (ke ca CHU). Chi CHU goi duoc. */
async function datLaiTatCaMK(nguoiGoi) {
  if (!nguoiGoi.chu) throw new Error('Chỉ tài khoản chủ mới đặt lại mật khẩu hàng loạt');
  const ds = (await dbio.layTatCaUser()).filter(u => !u.Thue); // khong dung toi tai khoan cua khach thue
  for (const u of ds) { datMatKhau(u, '123456'); await dbio.ghiUser(u); }
  return { ok: true, soLuong: ds.length };
}

module.exports = { CAP, QUYEN, VIEC_TV, CAM_THU_KY, quyenThat, DS_QUYEN_HOP_LE, chuanHoaQuyen, bam, matKhauHopLe, datMatKhau, khoaMoi, xacThuc, capCua, locQuyen, tenHienThi, lo, khoiTaoChu, taoTK, dsUser, taoUser, suaUser, doiTenCuaToi, doiMatKhauCuaToi, datLaiTatCaMK };
