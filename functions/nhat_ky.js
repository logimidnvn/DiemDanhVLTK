// Nhat ky thao tac: ai lam gi, luc nao, o bang nao. Moi ngay (gio VN) gom vao 1 doc nhat_ky/{YYYY-MM-DD}: ghi 1 thao tac = 1 luot ghi, xem 1 tuan = 7 luot doc.
// Giu 14 ngay, qua thi don (donCu, goi tu ham hen gio). Khong bao gio ghi mat khau, khoa, noi dung tin nhan. Khong co lenh sua hay xoa tung dong.
'use strict';
const crypto = require('crypto');
const dbio = require('./db');

const GIU = 14, NGAY = 864e5, ngayVN = t => new Date((t == null ? Date.now() : t) + 7 * 36e5).toISOString().slice(0, 10), lui = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') - n * NGAY).toISOString().slice(0, 10);
const col = () => dbio.db().collection('nhat_ky');
const so = n => { const v = Number(typeof n === 'string' ? n.replace(',', '.') : n); return Number.isFinite(v) ? v.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : String(n); };
const ngan = d => (/^\d{4}-\d\d-\d\d$/.test(d || '') ? d.slice(8) + '/' + d.slice(5, 7) : ''), tuan = w => (/^\d{6}/.test(w || '') ? 'tuần đến ' + w.slice(0, 2) + '/' + w.slice(2, 4) : 'tuần này');
const ds = (l, n = 5) => { const a = (l || []).map(Number); return 'STT ' + a.slice(0, n).join(', ') + (a.length > n ? ' và ' + (a.length - n) + ' người' : ''); };
const ghiChu = s => (s && String(s).trim() ? ', ' + String(s).trim().slice(0, 60) : ''), LT = { LUONG: 'phiếu lương', CONG4: 'công thứ 2-3-4', CONG7: 'công cả tuần' }, lt = k => LT[k] || 'tin';
const CC = { TONG: 'tính gộp', THEO_LOAI: 'chi tiết' }, XEM = { TAT: 'tắt', TONG: 'tổng', CHI_TIET: 'chi tiết' };

// loai: CONG cham cong | LUONG luong, thu chi | TV thanh vien | CAI cai dat. Lenh ghi khong co o day thi ghi chung bang ten lenh.
const V = {
  chamBangTay: ['CONG', (q, r) => 'Chấm công ' + (r.ten || '') + ' ' + ngan(q.date) + ': ' + r.granted + ' người' + (r.review ? ', ' + r.review + ' cần chọn' : '')],
  congTen: ['CONG', (q, r) => 'Thêm công ' + (r.ten || '') + ' ' + ngan(q.date) + ' cho ' + r.granted + ' người'],
  suaCong: ['CONG', (q, r) => 'Sửa công ' + ds(Array.from(new Set((q.doi || []).map(d => d.stt == null ? q.stt : d.stt)))) + ': thêm ' + r.them + ', gỡ ' + r.go],
  xoaCongHD: ['CONG', (q, r) => 'Xoá công ' + r.ten + ' ' + ngan(q.date) + ', ' + r.count + ' người'],
  chonTen: ['CONG', () => 'Trả lời 1 dòng ở Kiểm tra tên'],
  duyet: ['CONG', (q, r) => (r.status === 'OK' ? 'Duyệt công chờ cho STT ' + r.stt : 'Bỏ 1 dòng công chờ duyệt')],
  duyetThem: ['TV', (q, r) => 'Thêm STT ' + r.stt + ' ' + r.ingame + ' từ dòng công chờ duyệt'],
  chotLuong: ['LUONG', (q, r) => (r.already ? '' : 'Chốt lương ' + tuan(q.week))],
  gopChot: ['LUONG', (q, r) => 'Góp thêm ' + so(r.kim) + ' kim vào ' + tuan(q.week) + ' đã chốt, lương phát ' + so(r.cu) + ' thành ' + so(r.canPhat) + ghiChu(q.ghiChu)],
  tickPhat: ['LUONG', q => (q.daPhat === false ? 'Bỏ đánh dấu đã phát ' : 'Đánh dấu đã phát lương ') + ds(q.stts)],
  themKim: ['LUONG', q => 'Thêm khoản ' + (q.loai === 'CHI' ? 'chi ' : 'thu ') + so(q.soKim) + ' kim' + ghiChu(q.ghiChu)],
  suaKim: ['LUONG', q => 'Sửa khoản thu chi thành ' + so(q.soKim) + ' kim' + ghiChu(q.ghiChu)],
  tatKim: ['LUONG', () => 'Xoá 1 khoản thu chi'],
  goThuong: ['LUONG', (q, r) => 'Gỡ thưởng ' + so(r.tong) + ' kim' + (r.chia ? '' : ' của ' + r.so + ' người')], thuongBangChu: ['LUONG', (q, r) => (r.bat ? 'Ghi' : 'Bỏ ghi') + ' Bang chủ tài trợ cho thưởng' + (r.chia ? '' : ' của ' + r.so + ' người')],
  luuHoan: ['CAI', (q, r) => (r.bat ? 'Hoàn ' + r.ten + ' ' + so(r.kim) + ' kim mỗi người' : 'Tắt hoàn kim ' + r.ten)], luuHoanTuan: ['LUONG', (q, r) => (r.bo ? 'Bỏ hoàn ' + r.ten + ' ' : 'Hoàn ' + r.ten + ' ' + so(r.kim) + ' kim mỗi người ') + tuan(q.week)],
  datBangChu: ['CAI', (q, r) => (r.ten ? 'Đặt Bang chủ là ' + r.ten : 'Bỏ vai trò Bang chủ')],
  themThuong: ['LUONG', (q, r) => 'Thưởng ' + so(r.tong) + ' kim cho ' + (r.list || []).length + ' người' + ghiChu(q.ghiChu)],
  luuDauGia: ['LUONG', q => ((q.ds || []).length === 1 ? ((q.ds[0] || {}).id ? 'Sửa' : 'Thêm') + ' món đấu giá ' + String(q.ds[0].vp || 'Kim nguyên bảo').slice(0, 40) : 'Thêm ' + (q.ds || []).length + ' món đấu giá')],
  banTon: ['LUONG', q => 'Bán hàng tồn ' + so(q.kim) + ' kim cho ' + String(q.ai || '').slice(0, 40)],
  nhanKim: ['LUONG', q => (q.nhan === false ? 'Bỏ đánh dấu đã nhận kim đấu giá' : 'Đánh dấu đã nhận kim đấu giá')],
  xoaDauGia: ['LUONG', () => 'Xoá 1 món đấu giá'], chiaGiai: ['LUONG', (q, r) => 'Chia kim đánh giải cho ' + r.so + ' người'], goChiaGiai: ['LUONG', () => 'Gỡ 1 lần chia kim đánh giải'],
  luuGiai: ['CAI', q => (q.ma ? 'Sửa' : 'Thêm') + ' hoạt động đánh giải ' + q.ten + ', bang nhận ' + so(q.tl) + '%'], xoaGiai: ['CAI', () => 'Xoá 1 hoạt động đánh giải'],
  luuVatPham: ['LUONG', () => 'Sửa danh sách vật phẩm đấu giá'], moSan: ['LUONG', q => 'Mở đấu giá ' + ((q.ds || []).length === 1 ? 'món ' + String((q.ds[0] || {}).ten || '').slice(0, 40) : (q.ds || []).length + ' món') + ' trên sàn'], suaSan: ['LUONG', () => 'Sửa 1 món trên sàn đấu'], xoaLuot: ['LUONG', () => 'Xoá 1 lượt trả giá'], xoaSan: ['LUONG', () => 'Gỡ 1 món khỏi sàn đấu'],
  xacNhanSan: ['LUONG', () => 'Đã nhận kim sàn đấu'], hoanSan: ['LUONG', () => 'Bỏ xác nhận nhận kim sàn đấu'], khongLay: ['LUONG', () => 'Người thắng không lấy món'],
  boQuaRaSoat: ['LUONG', () => 'Bỏ qua 1 mục rà soát lương'], guiPhieuCho: ['LUONG', q => 'Gửi phiếu lương đang giữ, ' + tuan(q.week)],
  themTV: ['TV', (q, r) => ((r.list || []).length === 1 ? 'Thêm STT ' + r.list[0].stt + ' ' + r.list[0].ingame : 'Thêm ' + (r.list || []).length + ' thành viên')],
  napDanhSach: ['TV', (q, r) => 'Nhập danh sách từ file: thêm ' + r.them + ', cập nhật ' + r.capNhat + ', đổi STT ' + r.doiStt + (r.thay ? ', thay người ' + r.thay : '') + (r.quayLai ? ', người cũ quay lại ' + r.quayLai : '')],
  xoaDanhSach: ['TV', (q, r) => 'Xoá toàn bộ danh sách, ' + r.soLuong + ' người'],
  suaTV: ['TV', q => 'Sửa STT ' + q.stt], capMa: ['TV', q => (q.stt ? (q.restore ? 'Dùng lại mã cũ' : 'Cấp mã định danh mới') + ' cho STT ' + q.stt : 'Cấp mã cho người còn thiếu')], goNoi: ['TV', q => 'Gỡ nối Zalo của STT ' + q.stt], goHetNoi: ['TV', (q, r) => 'Gỡ nối Zalo cả bang, ' + r.so + ' người'],
  capMK: ['TV', q => 'Cấp mật khẩu tạm cho STT ' + q.stt],
  duyetDon: ['TV', (q, r) => 'Duyệt người mới ' + r.ingame + ', STT ' + r.stt], tuChoiDon: ['TV', (q, r) => 'Từ chối người mới ' + r.ingame],
  xinNghi: ['TV', (q, r) => 'Ghi ' + r.ingame + ' xin nghỉ tới ' + ngan(r.den)], nhacItDi: ['TV', (q, r) => 'Nhắc người ít hoạt động, Bot gửi ' + r.gui],
  themVaiTro: ['TV', q => 'Thêm vai trò ' + q.ten], suaVaiTro: ['TV', q => 'Sửa vai trò ' + q.cu + (q.moi !== q.cu ? ' thành ' + q.moi : '')], xoaVaiTro: ['TV', q => 'Xoá vai trò ' + q.ten],
  luuLichTuan: ['CAI', q => (q.ma ? 'Sửa' : 'Thêm') + ' lịch hoạt động ' + q.ten], themLich: ['CAI', q => 'Thêm giờ hoạt động ' + (((q.event || {}).Ten_Hoat_Dong) || '')], suaLich: ['CAI', () => 'Sửa 1 giờ hoạt động'], xoaLich: ['CAI', () => 'Xoá 1 giờ hoạt động'],
  themNhomPL: ['CAI', q => 'Thêm loại hoạt động ' + q.ten], suaNhomPL: ['CAI', q => 'Đổi tên loại hoạt động thành ' + q.ten], xoaNhomPL: ['CAI', q => 'Xoá loại hoạt động ' + q.ma],
  doiCongThuc: ['CAI', q => 'Đổi công thức lương sang ' + (CC[q.Cach_Chia] || q.Cach_Chia)], caiLuong: ['CAI', () => 'Đổi cài đặt cách tính lương'], luuMoc: ['CAI', () => 'Lưu mốc thưởng công'],
  doiThuTuAnh: ['CAI', () => 'Đổi thứ tự tên chấm công'], doiCheDoCTNguoiChoi: ['CAI', q => 'Đổi công thức cho người xem: ' + (XEM[q.che_do] || q.che_do)],
  luuMauTin: ['CAI', q => (q.id ? 'Sửa' : 'Thêm') + ' mẫu tin ' + lt(q.kind)], luuMau: ['CAI', q => 'Sửa mẫu tin ' + lt(q.kind)], xoaMauTin: ['CAI', () => 'Xoá 1 mẫu tin'],
  guiThongBao: ['CAI', (q, r) => 'Gửi thông báo Zalo cho ' + r.gui + ' người'], guiNgay: ['CAI', (q, r) => 'Gửi tin ' + lt(q.kind) + ' qua Zalo, ' + r.gui + ' người'], guiTinGiu: ['CAI', () => 'Gửi các tin đang giữ'], guiLaiLoi: ['CAI', () => 'Gửi lại tin lỗi'],
  luuLichGui: ['CAI', q => (q.id ? 'Sửa' : 'Thêm') + ' lịch gửi ' + lt(q.loai) + ' lúc ' + q.gio], tatLichGui: ['CAI', q => (q.active ? 'Bật' : 'Tắt') + ' 1 lịch gửi tin'], xoaLichGui: ['CAI', () => 'Xoá 1 lịch gửi tin'],
  luuCanhBao: ['CAI', q => (q.stt != null ? (q.nhan ? 'Thêm' : 'Bỏ') + ' STT ' + q.stt + ' nhận cảnh báo chốt lương' : 'Đổi cảnh báo chốt lương')], guiThuCanhBao: ['CAI', () => 'Gửi thử cảnh báo chốt lương'], luuItDi: ['CAI', () => 'Đổi cảnh báo ít hoạt động'], luuForm: ['CAI', q => (typeof q.mo === 'boolean' ? (q.mo ? 'Mở' : 'Tắt') + ' nhận form người mới' : 'Sửa nội dung form người mới')],
  themBang: ['CAI', q => 'Tạo bang ' + q.ten], suaBang: ['CAI', q => (q.active === false ? 'Ẩn bang ' : 'Sửa bang ') + (q.ten || '')], xoaBang: ['CAI', q => 'Xoá bang ' + q.id], xoaLichVaCong: ['CAI', () => 'Xoá lịch, chấm công, thu chi thưởng của mọi bang'],
  taoUser: ['CAI', q => 'Tạo tài khoản ' + q.id], suaUser: ['CAI', q => (q.active === false ? 'Khoá' : 'Sửa') + ' tài khoản ' + q.id + (q.matKhauMoi ? ', đặt lại mật khẩu' : '')], doiTen: ['CAI', q => 'Đổi tên hiển thị thành ' + q.ten], doiMatKhau: ['CAI', () => 'Đổi mật khẩu đăng nhập của mình'], datLaiTatCaMK: ['CAI', () => 'Đặt lại mật khẩu mọi tài khoản'],
  luuThuongMai: ['CAI', () => 'Đổi cài đặt bán hệ thống'], taoDonTT: ['CAI', () => 'Tạo mã gia hạn'],
  luuGemini: ['CAI', q => (q.khoa ? 'Bật' : 'Tắt') + ' đọc ảnh chấm công']
};

async function them(loai, viec, ten, bang) {
  if (!viec) return; const t = Date.now(), v = JSON.stringify({ t, l: loai, v: String(viec).replace(/\s+/g, ' ').trim().slice(0, 200), u: String(ten || '').slice(0, 40), g: bang || '' });
  await col().doc(ngayVN(t)).set({ D: { [t + '_' + crypto.randomBytes(3).toString('hex')]: v } }, { merge: true });
}
/** Ghi 1 lenh quan tri vua chay xong. Hong thi chi bao ra log may chu, khong lam hong viec nguoi dung vua lam. */
async function ghi(u, q, kq) {
  try {
    const rieng = kq && kq._nk; if (kq) delete kq._nk;
    if (!kq || kq.ok === false || kq.xemTruoc || kq.daCo === true && q.action !== 'duyet' || q.xacNhan === false || q.xemTruoc) return;
    const m = V[q.action] || ['CAI', () => 'Thao tác ' + q.action];
    const he = ['taoUser', 'suaUser', 'doiTen', 'doiMatKhau', 'datLaiTatCaMK', 'luuGemini', 'luuThuongMai', 'taoKhoaSePay', 'duyetDK', 'tuChoiDK', 'giaHanTay', 'xuLyGD', 'capMKTam', 'themBang', 'xoaLichVaCong'].indexOf(q.action) >= 0, ma = q.action === 'suaBang' || q.action === 'xoaBang' ? q.id : q.guild;
    await them(m[0], rieng || m[1](q, kq), u.ten || u.id, he || !/^\w{1,40}$/.test(String(ma || '')) ? '' : ma);
  } catch (e) { console.error('[nhat_ky] khong ghi duoc', q.action, e && e.message); }
}
/** Viec may tu lam trong dem */
async function tuDong(viec) { try { await them('CAI', viec, 'Tự động', ''); } catch (e) { console.error('[nhat_ky]', e && e.message); } }
/** Nguoi choi tu lam (tao, doi mat khau) */
async function nguoiChoi(kq, viec) { const a = kq._ai; delete kq._ai; if (kq.ok && a) try { await them('TV', 'STT ' + a.stt + ' ' + a.ten + ' ' + viec, 'Người chơi', a.g); } catch (e) { console.error('[nhat_ky]', e && e.message); } return kq; }

/** Chi tai khoan chu. Moi lan 7 ngay, q.den: ngay cuoi muon xem (bo trong = hom nay) */
async function xemNhatKy(u, q) {
  if (!u.chu) throw new Error('Chỉ tài khoản chủ xem được nhật ký');
  const nay = ngayVN(), cu = lui(nay, GIU - 1), den = /^\d{4}-\d\d-\d\d$/.test(q.den || '') && q.den <= nay ? q.den : nay, ngay = Array.from({ length: 7 }, (_, i) => lui(den, i)).filter(d => d >= cu);
  const s = await Promise.all(ngay.map(d => col().doc(d).get())), list = [];
  s.forEach(x => { if (x.exists) Object.values(x.data().D || {}).forEach(v => { try { list.push(JSON.parse(v)); } catch (e) { /* dong hong */ } }); });
  const tiep = lui(den, 7); return { ok: true, list: list.sort((a, b) => b.t - a.t), tu: ngay[ngay.length - 1] || den, tiep: tiep >= cu ? tiep : '', giu: GIU };
}
/** Xoa cac ngay qua han, goi moi ngay 1 lan. Xoa theo ten ngay nen khong ton luot doc. */
async function donCu() { const nay = ngayVN(); await Promise.all([0, 1, 2, 3, 4].map(i => col().doc(lui(nay, GIU + i)).delete())); }

module.exports = { ghi, tuDong, nguoiChoi, xemNhatKy, donCu, V };
