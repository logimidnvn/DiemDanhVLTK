// Dispatcher duy nhat cho frontend cu (index.html): nhan {action, user, key, guild, ...}
// qua 1 URL, dinh tuyen toi dung ham backend da port, tra ve dung dang JSON ma
// frontend (ham gui()/soat() trong index.html) dang mong doi.
'use strict';
const auth = require('./auth');
const dbio = require('./db');
const bang = require('./bang');
const members = require('./members');
const mauTin = require('./mau_tin');
const payroll = require('./payroll');
const { xemLuongTuan } = require('./luong');
const { chamBangTay, xoaCongHD, suaCong, duyet, duyetThem, congTen } = require('./cham_cong');
const trangchu = require('./trangchu');
const caidat = require('./caidat');
const { xoaLichVaCong } = require('./xoa_du_lieu');
const zalo = require('./zalo');
const { themLich, suaLich, gopLichCu, xoaLich, xemLichTuan, demCongLich, luuLichTuan } = require('./lich');
const dauGia = require('./dau_gia');
const { raSoat, boQuaRaSoat } = require('./ra_soat');
const canhBao = require('./canh_bao');
const { nhacViec } = require('./viec');
const { themKim, tatKim, suaKim, themThuong } = require('./thu_chi');
const thongbao = require('./thongbao');
const lichGui = require('./lichgui');
const players = require('./players');
const nho = require('./nho_dem');
const hoanKim = require('./hoan_kim');
const formMoi = require('./form_moi');
const formCu = require('./form_cu');
const itDi = require('./it_di');
const docAnh = require('./doc_anh');
const matKhau = require('./mat_khau');
const nhatKy = require('./nhat_ky');
const luotXem = require('./luot_xem');
const kiemTen = require('./kiem_ten');
const taiNguyen = require('./tai_nguyen');
const san = require('./san_dau');
const saoLuu = require('./sao_luu_dem');
const tm = require('./thuong_mai');
const tkTam = require('./tk_tam');

/** Nhung action da port xong. moi muc: { quyen?: ten quyen trong auth.QUYEN (bo qua = khong kiem tra theo bang),
 * can: 'q'|'guild'|'guildWeek'|'none', goi: async (nguoiGoi, q) => ket qua } */
const HANH_DONG = {
  toi: { goi: async (u) => ({ ok: true, user: Object.assign(auth.lo(u), { docAnh: await docAnh.dangBat() }), bang: await bang.dsBang(u) }) },
  nhacViec: { goi: (u, q) => nhacViec(u, q.guild) }, // tu loc theo quyen tung bang
  dsBang: { goi: async (u) => ({ ok: true, list: await bang.dsBang(u) }) },
  themBang: { goi: (u, q) => bang.taoBangHoi(u, q) },
  suaBang: { goi: (u, q) => bang.suaBangHoi(u, q) },
  xoaBang: { goi: (u, q) => bang.xoaBangHoi(u, q) },

  dsUser: { goi: async (u) => Object.assign(await auth.dsUser(u), { bangChu: await hoanKim.dsBangChu() }) },
  datBangChu: { goi: (u, q) => hoanKim.datBangChu(u, q) }, // tu chan: chi tai khoan chu
  taoUser: { goi: (u, q) => auth.taoUser(u, q) },
  suaUser: { goi: (u, q) => auth.suaUser(u, q) },
  doiTen: { goi: (u, q) => auth.doiTenCuaToi(u, q) },
  doiMatKhau: { goi: (u, q) => auth.doiMatKhauCuaToi(u, q) },
  datLaiTatCaMK: { goi: (u) => auth.datLaiTatCaMK(u) },

  xem: { quyen: 'xem', goi: (u, q) => trangchu.xem(q.guild, q.date, u) },
  xemThang: { quyen: 'xemThang', goi: (u, q) => trangchu.xemThang(q.guild, q.thang) },

  dsThanhVien: { quyen: 'dsThanhVien', goi: async (u, q) => members.dsThanhVien(q.guild, q.week, !q.week && (await auth.capCua(u, q.guild)).indexOf('CHAM_CONG') >= 0) },
  themTV: { quyen: 'themTV', goi: (u, q) => members.themTV(q) },
  boSungHoSo: { quyen: 'boSungHoSo', goi: (u, q) => require('./bo_sung').boSung(q) },
  napDanhSach: { quyen: 'napDanhSach', goi: (u, q) => members.napDanhSach(q) },
  xoaLichVaCong: { goi: (u, q) => xoaLichVaCong(u, q) },
  xoaDanhSach: { quyen: 'xoaDanhSach', goi: (u, q) => members.xoaDanhSach(q) },
  suaTV: { quyen: 'suaTV', goi: (u, q) => members.suaTV(q) },
  themVaiTro: { quyen: 'themVaiTro', goi: (u, q) => members.themVaiTro(q) },
  suaVaiTro: { quyen: 'suaVaiTro', goi: (u, q) => members.suaVaiTro(q) },
  xoaVaiTro: { quyen: 'xoaVaiTro', goi: (u, q) => members.xoaVaiTro(q) },

  chamBangTay: { quyen: 'chamBangTay', goi: (u, q) => chamBangTay(q, u.ten || u.id) },
  docAnh: { quyen: 'docAnh', goi: (u, q) => docAnh.docAnh(q) },
  xemGemini: { goi: (u) => docAnh.xemGemini(u) },
  luuGemini: { goi: (u, q) => docAnh.luuGemini(u, q) },
  xoaCongHD: { quyen: 'xoaCongHD', goi: (u, q) => xoaCongHD(q, u.ten || u.id) },
  suaCong: { quyen: 'suaCong', goi: (u, q) => suaCong(q, u.ten || u.id) },
  duyet: { quyen: 'duyet', goi: (u, q) => duyet(q, u.ten || u.id) },
  chonTen: { quyen: 'chonTen', goi: (u, q) => kiemTen.chonTen(q, u.ten || u.id) },
  duyetThem: { quyen: 'duyetThem', goi: (u, q) => duyetThem(q, u.ten || u.id) },
  congTen: { quyen: 'congTen', goi: (u, q) => congTen(q, u.ten || u.id) },

  chotLuong: { quyen: 'chotLuong', goi: (u, q) => payroll.chotLuong(q, u.ten || u.id) },
  xemGopChot: { quyen: 'xemTongKet', goi: (u, q) => payroll.xemGopChot(q, u) },
  gopChot: { quyen: 'chotLuong', goi: (u, q) => payroll.gopChot(q, u) },
  tickPhat: { quyen: 'tickPhat', goi: (u, q) => payroll.tickPhat(q) },
  xemTongKet: {
    quyen: 'xemTongKet',
    goi: async (u, q) => {
      const khoa = await payroll.daKhoaTuan(q.guild, q.week);
      if (khoa) return Object.assign({ ok: true }, await payroll.xemDaChot(q.guild, q.week));
      return Object.assign({ ok: true }, await xemLuongTuan(q.guild, q.week));
    }
  },

  xemCongThuc: { quyen: 'xemCongThuc', goi: (u, q) => caidat.xemCongThuc(q) },
  doiCongThuc: { quyen: 'doiCongThuc', goi: (u, q) => caidat.doiCongThuc(q) },
  caiLuong: { quyen: 'caiLuong', goi: (u, q) => caidat.caiLuong(q) },
  xemThuTuAnh: { quyen: 'xemThuTuAnh', goi: (u, q) => caidat.xemThuTuAnh(q) },
  doiThuTuAnh: { quyen: 'doiThuTuAnh', goi: (u, q) => caidat.doiThuTuAnh(q) },
  xemCheDoCTNguoiChoi: { quyen: 'xemCheDoCTNguoiChoi', goi: (u, q) => caidat.xemCheDoCTNguoiChoi(q) },
  doiCheDoCTNguoiChoi: { quyen: 'doiCheDoCTNguoiChoi', goi: (u, q) => caidat.doiCheDoCTNguoiChoi(q) },
  xemNhomPL: { quyen: 'xemNhomPL', goi: (u, q) => caidat.xemNhomPL(q) },
  themNhomPL: { quyen: 'themNhomPL', goi: (u, q) => caidat.themNhomPL(q) },
  suaNhomPL: { quyen: 'suaNhomPL', goi: (u, q) => caidat.suaNhomPL(q) },
  xoaNhomPL: { quyen: 'xoaNhomPL', goi: (u, q) => caidat.xoaNhomPL(q) },


  xemMau: { quyen: 'xemMau', goi: (u, q) => mauTin.xemMau(q.guild) },
  dsMauTin: { quyen: 'dsMauTin', goi: (u, q) => mauTin.dsMauTin(q.guild) },
  luuMauTin: { quyen: 'luuMauTin', goi: (u, q) => mauTin.luuMauTin(q) },
  xoaMauTin: { quyen: 'xoaMauTin', goi: (u, q) => mauTin.xoaMauTin(q) },
  luuMau: { quyen: 'luuMau', goi: (u, q) => mauTin.luuMau(q) },

  guiThongBao: { quyen: 'guiThongBao', goi: (u, q) => zalo.guiThongBao(q, u.ten || u.id) },
  dsThongBao: { quyen: 'dsThongBao', goi: (u, q) => zalo.dsThongBao(q) },

  themLich: { quyen: 'themLich', goi: (u, q) => themLich(q) },
  suaLich: { quyen: 'suaLich', goi: (u, q) => suaLich(q) },
  gopLichCu: { quyen: 'gopLichCu', goi: (u, q) => gopLichCu(q) },
  xemLichTuan: { quyen: 'xemLichTuan', goi: (u, q) => xemLichTuan(q) },
  demCongLich: { quyen: 'demCongLich', goi: (u, q) => demCongLich(q) },
  luuLichTuan: { quyen: 'luuLichTuan', goi: (u, q) => luuLichTuan(q) },
  xoaLich: { quyen: 'xoaLich', goi: (u, q) => xoaLich(q) },

  xemDauGia: { quyen: 'xemDauGia', goi: (u, q) => dauGia.xemDauGia(q, u.ten || u.id) },
  luuDauGia: { quyen: 'luuDauGia', goi: (u, q) => dauGia.luuDauGia(q, u.ten || u.id) },
  banTon: { quyen: 'banTon', goi: (u, q) => dauGia.banTon(q, u.ten || u.id) },
  nhanKim: { quyen: 'nhanKim', goi: (u, q) => dauGia.nhanKim(q, u.ten || u.id) },
  xoaDauGia: { quyen: 'xoaDauGia', goi: (u, q) => dauGia.xoaDauGia(q, u.ten || u.id) },
  luuGiai: { quyen: 'luuGiai', goi: (u, q) => dauGia.luuGiai(q, u.ten || u.id) },
  xoaGiai: { quyen: 'xoaGiai', goi: (u, q) => dauGia.xoaGiai(q, u.ten || u.id) },
  chiaGiai: { quyen: 'chiaGiai', goi: (u, q) => dauGia.chiaGiai(q, u.ten || u.id) },
  goChiaGiai: { quyen: 'goChiaGiai', goi: (u, q) => dauGia.goChiaGiai(q, u.ten || u.id) },
  xemSan: { quyen: 'xemSan', goi: (u, q) => san.xemSan(q) },
  luuVatPham: { quyen: 'luuVatPham', goi: (u, q) => san.luuVatPham(q) },
  moSan: { quyen: 'moSan', goi: (u, q) => san.moSan(q, u.ten || u.id) },
  suaSan: { quyen: 'suaSan', goi: (u, q) => san.suaSan(q) },
  xoaLuot: { quyen: 'xoaLuot', goi: (u, q) => san.xoaLuot(q) },
  xoaSan: { quyen: 'xoaSan', goi: (u, q) => san.xoaSan(q) },
  xacNhanSan: { quyen: 'xacNhanSan', goi: (u, q) => san.xacNhanSan(q, u.ten || u.id) },
  hoanSan: { quyen: 'hoanSan', goi: (u, q) => san.hoanSan(q) },
  khongLay: { quyen: 'khongLay', goi: (u, q) => san.khongLay(q) },
  docTinSan: { quyen: 'docTinSan', goi: (u, q) => docAnh.docTinSan(q) },
  raSoat: { quyen: 'raSoat', goi: (u, q) => raSoat(q) },
  xemViecChot: { quyen: 'xemViecChot', goi: (u, q) => raSoat(q) }, // the nhac o trang Luong, cung so lieu voi raSoat
  boQuaRaSoat: { quyen: 'boQuaRaSoat', goi: (u, q) => boQuaRaSoat(q, u.ten || u.id) },
  guiPhieuCho: { quyen: 'guiPhieuCho', goi: (u, q) => thongbao.guiPhieuCho(q, u.ten || u.id) },
  xemCanhBao: { quyen: 'xemCanhBao', goi: (u, q) => canhBao.xemCanhBao(q) },
  luuCanhBao: { quyen: 'luuCanhBao', goi: (u, q) => canhBao.luuCanhBao(q) },
  guiThuCanhBao: { quyen: 'guiThuCanhBao', goi: (u, q) => canhBao.guiThuCanhBao(q) },
  themKim: { quyen: 'themKim', goi: (u, q) => themKim(q, u.ten || u.id) },
  tatKim: { quyen: 'tatKim', goi: (u, q) => tatKim(q) },
  suaKim: { quyen: 'suaKim', goi: (u, q) => suaKim(q) },
  themThuong: { quyen: 'themThuong', goi: (u, q) => themThuong(q, u.ten || u.id) },
  goThuong: { quyen: 'goThuong', goi: (u, q) => hoanKim.goThuong(q) },
  thuongBangChu: { quyen: 'thuongBangChu', goi: (u, q) => hoanKim.thuongBangChu(q) },
  luuHoan: { quyen: 'luuHoan', goi: (u, q) => hoanKim.luuHoan(q) },
  luuHoanTuan: { quyen: 'luuHoanTuan', goi: (u, q) => hoanKim.luuHoanTuan(q) },
  luuMoc: { quyen: 'luuMoc', goi: (u, q) => caidat.luuMoc(q) },
  xemCachTinh: { quyen: 'xemCachTinh', goi: (u, q) => caidat.xemCachTinh(q) },

  xemMK: { quyen: 'xemMK', goi: (u, q) => matKhau.xemMK(q) },
  capMK: { quyen: 'capMK', goi: (u, q) => matKhau.capMK(q, u.ten || u.id) },
  xemNhatKy: { goi: (u, q) => nhatKy.xemNhatKy(u, q) }, // tu chan: chi tai khoan chu
  xemLuotXem: { quyen: 'xemLuotXem', goi: (u, q) => luotXem.xemLuotXem(q) },
  xemSaoLuu: { goi: (u) => saoLuu.xemSaoLuu(u) }, // tu chan: chi tai khoan chu
  khoiPhuc: { goi: (u, q) => saoLuu.khoiPhuc(u, q) }, // tu chan: chi tai khoan chu, tu bao bo nho dem
  xemTaiNguyen: { goi: (u) => taiNguyen.xemTaiNguyen(u) }, // tu chan: chi tai khoan chu
  capMa: { quyen: 'capMa', goi: (u, q) => members.capMa(q) },
  dsBangTT: { goi: (u) => formMoi.dsBangTT(u) }, // tu loc theo quyen tung bang
  xemBangCT: { quyen: 'xemBangCT', goi: (u, q) => formMoi.xemBangCT(q) },
  xemLoc: { quyen: 'xemLoc', goi: (u, q) => formMoi.xemLoc(q) },
  xemForm: { quyen: 'xemForm', goi: (u, q) => formMoi.xemForm(q) },
  luuForm: { quyen: 'luuForm', goi: (u, q) => formMoi.luuForm(u, q) },
  xemDonMoi: { quyen: 'xemDonMoi', goi: (u, q) => formMoi.xemDonMoi(q) },
  duyetNhieu: { quyen: 'duyetDon', goi: (u, q) => formCu.duyetNhieu(q, u.ten || u.id) },
  duyetDon: { quyen: 'duyetDon', goi: (u, q) => formMoi.duyetDon(q, u.ten || u.id) },
  tuChoiDon: { quyen: 'tuChoiDon', goi: (u, q) => formMoi.tuChoiDon(q, u.ten || u.id) },
  xemItDi: { quyen: 'xemItDi', goi: (u, q) => itDi.xemItDi(q) },
  luuItDi: { quyen: 'luuItDi', goi: (u, q) => itDi.luuItDi(q) },
  nhacItDi: { quyen: 'nhacItDi', goi: (u, q) => itDi.nhacItDi(q) },
  xinNghi: { quyen: 'xinNghi', goi: (u, q) => itDi.xinNghi(q) },
  goNoi: { quyen: 'guiNgay', goi: (u, q) => members.goNoi(q) },
  goHetNoi: { quyen: 'guiNgay', goi: (u, q) => members.goHetNoi(q) },

  xemGiaHan: { quyen: 'xemGiaHan', goi: (u, q) => tm.xemGiaHan(q) },
  taoDonTT: { quyen: 'taoDonTT', goi: (u, q) => tm.taoDonTT(q, u.id) },
  xemThuKy: { quyen: 'xemThuKy', goi: (u, q) => tkTam.xemThuKy(q) },
  themThuKy: { quyen: 'themThuKy', goi: (u, q) => tkTam.themThuKy(q) },
  xoaThuKy: { quyen: 'xoaThuKy', goi: (u, q) => tkTam.xoaThuKy(q) },
  capMKTam: { goi: (u, q) => tkTam.capMKTam(u, q) }, // tu kiem: tai khoan chu, hoac bang truong cap cho thu ky cua minh
  xemThuongMai: { goi: u => tm.xemThuongMai(u) }, // tu day tro xuong tu chan: chi tai khoan chu
  luuThuongMai: { goi: (u, q) => tm.luuThuongMai(u, q) },
  taoKhoaSePay: { goi: u => tm.taoKhoaSePay(u) },
  duyetDK: { goi: (u, q) => tm.duyetDK(u, q) },
  tuChoiDK: { goi: (u, q) => tm.tuChoiDK(u, q) },
  giaHanTay: { goi: (u, q) => tm.giaHanTay(u, q) },
  xuLyGD: { goi: (u, q) => tm.xuLyGD(u, q) },

  xemThuMau: { quyen: 'xemThuMau', goi: (u, q) => thongbao.xemThuMau(q) },
  guiNgay: { quyen: 'guiNgay', goi: (u, q) => thongbao.guiNgay(q, u.ten || u.id) },
  guiTinGiu: { quyen: 'guiTinGiu', goi: (u, q) => thongbao.guiTinGiu(q, u.ten || u.id) },
  guiLaiLoi: { quyen: 'guiLaiLoi', goi: (u, q) => thongbao.guiLaiLoi(q, u.ten || u.id) },

  dsLichGui: { quyen: 'dsLichGui', goi: (u, q) => lichGui.dsLichGui(q) },
  luuLichGui: { quyen: 'luuLichGui', goi: (u, q) => lichGui.luuLichGui(q) },
  tatLichGui: { quyen: 'tatLichGui', goi: (u, q) => lichGui.tatLichGui(q) },
  xoaLichGui: { quyen: 'xoaLichGui', goi: (u, q) => lichGui.xoaLichGui(q) }
};

// Lenh chi doc, duoc dung bo nho dem (nho_dem.js). Chot luong va cac lenh ghi khong co o day nen luon doc du lieu goc.
const DOC_NHO = new Set(['nhacViec', 'xem', 'xemThang', 'dsThanhVien', 'xemTongKet', 'xemDauGia', 'xemLichTuan', 'xemViecChot', 'raSoat', 'xemCanhBao', 'dsBangTT', 'xemBangCT', 'xemDonMoi', 'xemItDi', 'xemLuotXem', 'docAnh', 'xemSan', 'docTinSan']);
// Lenh ghi chi dung toi 1 nhom du lieu. Lenh la khong khai bao o day thi coi nhu doi TAT CA, nen them lenh moi khong so quen.
const KIM_TUAN = ['themKim', 'themThuong', 'goThuong', 'thuongBangChu', 'luuDauGia', 'banTon', 'chiaGiai', 'goChiaGiai']; // chi ghi vao tuan q.week (luuDauGia co id: co the la tuan khac)
const CHI_KIM = KIM_TUAN.concat('tatKim', 'suaKim', 'nhanKim', 'xoaDauGia');
const NHOM_GHI = Object.assign({ boSungHoSo: ['khac'], duyetNhieu: ['khac', 'don'], themThuKy: [], xoaThuKy: [], capMKTam: [], taoDonTT: [], luuThuongMai: [], taoKhoaSePay: [], duyetDK: [], tuChoiDK: [], giaHanTay: [], xuLyGD: [], khoiPhuc: [], luuGemini: [], luuHoan: [], luuHoanTuan: [], datBangChu: [], chotLuong: ['chot'], gopChot: ['kim', 'kimall', 'chot'], tickPhat: [], boQuaRaSoat: [], guiThuCanhBao: [], guiPhieuCho: [], luuCanhBao: ['khac'], luuItDi: [], nhacItDi: ['khac'], xinNghi: ['khac'], luuForm: ['don'], capMK: [], tuChoiDon: ['don'], goNoi: ['khac'], goHetNoi: ['khac', 'don'], guiNgay: ['khac'], guiTinGiu: ['khac'], guiLaiLoi: ['khac'] },
  Object.fromEntries(CHI_KIM.map(a => [a, ['kim', 'kimall']])), Object.fromEntries(['luuLichGui', 'tatLichGui', 'xoaLichGui', 'themLich', 'suaLich', 'gopLichCu', 'luuLichTuan', 'xoaLich', 'luuMauTin', 'xoaMauTin', 'luuMau', 'guiThongBao', 'capMa', 'themVaiTro', 'suaVaiTro', 'xoaVaiTro', 'caiLuong', 'doiCongThuc', 'doiThuTuAnh', 'doiCheDoCTNguoiChoi', 'luuMoc', 'themNhomPL', 'suaNhomPL', 'xoaNhomPL', 'luuGiai', 'xoaGiai'].map(a => [a, ['khac']])), // chi dung toi lich, cai dat, danh sach nguoi: cong va kim giu nguyen
  Object.fromEntries(['luuVatPham', 'moSan', 'suaSan', 'xoaLuot', 'xoaSan', 'xacNhanSan', 'hoanSan', 'khongLay', 'taoUser', 'suaUser', 'doiTen', 'doiMatKhau', 'datLaiTatCaMK'].map(a => [a, []])));
// Lenh ghi duoc xem danh sach nguoi, lich, cong, kim qua bo nho (luon dung ban moi nhat, thay ca nhung gi chinh no vua ghi). Chot luong, nap danh sach, duyet don, doi STT hang loat: khong nam o day, luon doc du lieu goc.
const GHI_NHO = new Set(['chamBangTay', 'xoaCongHD', 'suaCong', 'duyet', 'duyetThem', 'congTen', 'chonTen', 'capMa', 'suaTV', 'themTV', 'goNoi', 'xinNghi', 'themKim', 'themThuong', 'thuongBangChu', 'suaKim', 'tatKim', 'nhanKim', 'luuDauGia', 'banTon', 'xoaDauGia', 'suaVaiTro', 'xoaVaiTro', 'themVaiTro']);
const CHAM_NGAY = ['chamBangTay', 'xoaCongHD', 'suaCong', 'congTen'];
const CA_HE_THONG = ['themBang', 'suaBang', 'xoaBang', 'xoaLichVaCong'];
const chiDoc = a => /^(xem|ds)/.test(a) || ['toi', 'nhacViec', 'raSoat', 'demCongLich'].indexOf(a) >= 0;

const NGAY_DUNG = /^\d{4}-\d\d-\d\d$/, DOI_CHO = ['DOI_STT', 'QUAY_LAI']; // 2 viec nay doi STT nen dung toi moi tuan
/** Lenh chi mang ma dong: doc dong do de biet dung ngay, tuan nao se doi, khoi phai bo nho ca bang. Khong ro thi tra undefined = coi nhu doi tat ca */
async function nhomTheoDong(q) {
  const G = t => dbio.db().collection('guilds').doc(String(q.guild)).collection(t), ma = v => (v != null && v !== '' && /^[\w-]{1,60}$/.test(String(v)) ? String(v) : null), a = q.action;
  if (a === 'duyet' || a === 'duyetThem' || (a === 'chonTen' && !DOI_CHO.includes(q.viec))) {
    const ids = Array.from(new Set((a === 'chonTen' ? (Array.isArray(q.logs) ? q.logs : []) : [q.logId]).map(ma))).filter(Boolean).slice(0, 60); if (!ids.length) return undefined;
    const D = (await Promise.all(ids.map(i => G('cham_cong').doc(i).get()))).filter(s => s.exists).map(s => s.data()), ngay = new Set(D.map(d => String(d.Date)));
    if (a === 'chonTen') for (const w of new Set(D.map(d => d.Week_Sheet))) (await G('cham_cong').where('Week_Sheet', '==', w).where('Status', '==', 'NEED_REVIEW').get()).docs.forEach(s => ngay.add(String(s.data().Date))); // cac dong khac co the duoc nhan theo
    return ngay.size && Array.from(ngay).every(d => NGAY_DUNG.test(d)) ? ['cham', 'khac'].concat(Array.from(ngay, d => 'cham_' + d)) : undefined;
  }
  const mot = a === 'luuDauGia' ? (Array.isArray(q.ds) && q.ds.length === 1 && q.ds[0] ? q.ds[0].id : null) : ['nhanKim', 'suaKim', 'tatKim', 'xoaDauGia'].includes(a) ? q.id : null; if (!ma(mot)) return undefined;
  const s = await G('kim').doc(ma(mot)).get(), w = [s.exists ? s.data().Week_Sheet : null, a === 'luuDauGia' ? q.week : null].filter(Boolean).map(String); if (s.exists && !s.data().Week_Sheet) return undefined;
  return w.every(x => /^\d{6}_/.test(x)) ? ['kim'].concat(Array.from(new Set(w), x => 'kim_' + x)) : undefined;
}
function nhomGhi(q) {
  const suaMon = Array.isArray(q.ds) && q.ds.some(x => x && x.id);
  if (KIM_TUAN.indexOf(q.action) >= 0 && /^\d{6}_/.test(String(q.week || '')) && !suaMon) return ['kim', 'kim_' + q.week];
  if (CHAM_NGAY.indexOf(q.action) >= 0) { // chi doi cong cua dung cac ngay nay
    const ngay = Array.from(new Set(q.action === 'suaCong' ? (Array.isArray(q.doi) ? q.doi : []).map(d => String((d || {}).date)) : [String(q.date)]));
    return ngay.length && ngay.length <= 14 && ngay.every(d => /^\d{4}-\d\d-\d\d$/.test(d)) ? ['cham'].concat(ngay.map(d => 'cham_' + d)) : ['cham', 'chamall'];
  }
  if (q.action === 'suaTV' && q.roiBang !== false && (q.sttMoi == null || String(q.sttMoi).trim() === '' || Number(q.sttMoi) === Number(q.stt))) return ['khac']; // khong doi STT thi cong va kim giu nguyen
  return NHOM_GHI[q.action];
}

async function chay(dn, u, q) { const kq = await chayLenh(dn, u, q); if (!chiDoc(q.action) && !DOC_NHO.has(q.action)) await nhatKy.ghi(u, q, kq); return kq; }
async function chayLenh(dn, u, q) {
  const a = q.action;
  if (DOC_NHO.has(a)) return nho.trong(() => dn.goi(u, q));
  if (chiDoc(a)) return dn.goi(u, q);
  const bangs = CA_HE_THONG.indexOf(a) >= 0 || !q.guild ? (await dbio.moiBang()).map(b => b.id).concat(CA_HE_THONG.indexOf(a) >= 0 && /^\w{1,40}$/.test(String(q.id || '')) ? String(q.id) : []) : [q.guild];
  const rieng = q.guild ? await nhomTheoDong(q).catch(() => undefined) : undefined;
  return nho.ghi(Array.from(new Set(bangs)), rieng || nhomGhi(q), () => dn.goi(u, q), GHI_NHO.has(a));
}

/** Doc body JSON cho du frontend khong gui dung header Content-Type: application/json
 * (frontend cu goi fetch() khong khai bao header nay, trinh duyet se tu dat la text/plain,
 * khien req.body cua Express/Firebase Functions KHONG duoc tu dong parse thanh object ma la
 * chuoi/raw buffer -> phai tu JSON.parse lai o day). */
function docBody(req) {
  let b = req.body;
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  try {
    const raw = Buffer.isBuffer(b) ? b.toString('utf8') : (typeof b === 'string' ? b : (req.rawBody ? req.rawBody.toString('utf8') : ''));
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

// Chong do mat khau: sai 10 lan trong 10 phut (theo tai khoan + dia chi mang) thi phai doi. Nho trong RAM, khong ton luot doc ghi.
const SAI_TOI_DA = 10, SAI_CHO = 10 * 60e3, saiMK = new Map();
const khoaSai = (q, ip) => String(q.user || '').toLowerCase().slice(0, 40) + '|' + (ip || '');
function dangKhoa(k) { const x = saiMK.get(k); if (!x) return false; if (Date.now() - x.luc > SAI_CHO) { saiMK.delete(k); return false; } return x.n >= SAI_TOI_DA; }
function ghiSai(k) { const x = saiMK.get(k); if (x) x.n++; else { if (saiMK.size >= 2000) saiMK.delete(saiMK.keys().next().value); saiMK.set(k, { n: 1, luc: Date.now() }); } }
/** Chan 1 dia chi mang thu qua nhieu lan trong 10 phut (nhieu nguoi co the chung 1 mang di dong nen de rong tay) */
const demIP = new Map();
function nhieuQua(k, toiDa) { let x = demIP.get(k); if (!x || Date.now() - x.luc > SAI_CHO) { if (demIP.size >= 2000) demIP.delete(demIP.keys().next().value); demIP.set(k, x = { n: 0, luc: Date.now() }); } if (++x.n > toiDa) throw new Error('Thử quá nhiều lần, đợi 10 phút rồi thử lại'); }
/** Dang nhap 1 lan cho ca goi: nhieu lenh cung goi chi doc tai khoan 1 lan */
async function dangNhap(q, ip) {
  const k = khoaSai(q, ip); if (!q.user || !q.key) return null;
  if (dangKhoa(k)) throw new Error('Nhập sai mật khẩu nhiều lần, đợi 10 phút rồi thử lại');
  const u = await auth.xacThuc({ user: q.user, key: q.key }); if (u) saiMK.delete(k); else ghiSai(k);
  return u;
}

/** Chay 1 lenh don: xac thuc -> kiem tra quyen (neu co khai bao) -> goi ham tuong ung. Tra ve object JSON, khong bao gio throw. */
async function thucThi(q, ip, chung) { return taiNguyen.theo(q && q.user === '_giu_nong_' ? '_nen' : Object.prototype.hasOwnProperty.call(HANH_DONG, q && q.action) || NGUOI_CHOI.has(q && q.action) ? q.action : '_khac', () => lamLenh(q, ip, chung)); }
// Man hinh khong can dang nhap: chan 1 dia chi mang goi qua nhieu trong 10 phut, de khong ai pha cho ton luot doc. Nguoi dung that cach muc nay rat xa, ke ca ca bang chung 1 mang.
const MUC_GOI = { xemMa: 600, timNguoi: 200, moForm: 200, kiemTenMoi: 200, xemDon: 400, guiForm: 40, timCu: 200, guiCu: 40, dangKy: 15, moDangKy: 300, vaoTam: 60, doiMKTam: 60, doiMK: 60, dsBangCongKhai: 400, timLink: 400 }, SAI_MA = 120;
async function goiCongKhai(q, ip, fn) {
  const m = MUC_GOI[q.action], k = 'sai|' + ip, x = demIP.get(k); if (m) nhieuQua(q.action + '|' + ip, m);
  if (x && x.n > SAI_MA && Date.now() - x.luc < SAI_CHO) throw new Error('Thử quá nhiều lần, đợi 10 phút rồi thử lại');
  const r = await fn(); if (r && r.ok === false && ['MA_SAI', 'KHONG_KHOP', 'KHONG_CO_BANG', 'KHONG_CO_DON'].indexOf(r.code) >= 0) nhieuQua(k, 1e9); return r; // do ma, do ten
}
const NGUOI_CHOI = new Set(['xemMa', 'taoMK', 'doiMK', 'vaoMK', 'sanNC', 'traGia', 'ghiXem', 'timLink', 'dsBangCongKhai', 'timNguoi', 'moForm', 'xemDon', 'kiemTenMoi', 'guiForm', 'timCu', 'guiCu', 'moDangKy', 'dangKy', 'vaoTam', 'doiMKTam']);
async function lamLenh(q, ip, chung) {
  if (!NGUOI_CHOI.has(q && q.action)) return lamLenh1(q, ip, chung);
  try { return await goiCongKhai(q, ip, () => lamLenh1(q, ip, chung)); } catch (e) { return { ok: false, code: 'LOI', message: e.message }; }
}
async function lamLenh1(q, ip, chung) {
  try {
    // 'xemMa': man hinh nguoi choi tu nhap Ma kich hoat rieng, khong co tai khoan quan tri (user/key) nen
    // khong qua auth.xacThuc nhu cac lenh khac - ham players.xemCaNhan tu xac thuc bang chinh ma do.
    if (q.action === 'xemMa') return await nho.trong(() => players.xemCaNhan(q, q.user && q.key && (async g => { // thu ky da dang nhap mo phieu cua nguoi choi: khong hoi mat khau
      try { const u = await (chung ? (chung.u = chung.u || dangNhap(q, ip)) : dangNhap(q, ip)); return !!u && (await auth.capCua(u, g)).some(k => k === 'ADMIN_BANG' || k === 'THANH_VIEN'); } catch (e) { return false; } })));
    if (q.action === 'taoMK') { nhieuQua('tao|' + ip, 30); return await nhatKy.nguoiChoi(await matKhau.taoMK(q), 'tự tạo mật khẩu xem lương'); }
    if (q.action === 'doiMK') return await nhatKy.nguoiChoi(await matKhau.doiMK(q), 'đổi mật khẩu tạm sang mật khẩu mới');
    if (q.action === 'vaoMK') { nhieuQua('vao|' + ip, 60); const r = await matKhau.vaoMK(q); delete r._ai; return r; }
    if (q.action === 'sanNC') return await san.sanNC(q); // san dau: nguoi choi xem, tra gia (tu xac thuc bang khoa may)
    if (q.action === 'traGia') { nhieuQua('gia|' + ip, 600); const r = await san.traGia(q); return r; }
    if (q.action === 'ghiXem') { nhieuQua('lx|' + ip, 300); return await luotXem.ghiXem(q); } // trang luong bao da mo, da bam gi
    // 'dsBangCongKhai': man hinh nguoi choi, khong co tai khoan, chi tra ve id/ten bang.
    if (q.action === 'dsBangCongKhai') return await players.dsBangCongKhai();
    if (q.action === 'timLink') return await bang.timLink(q);
    if (q.action === 'timNguoi') return await nho.trong(() => players.timNguoi(q));

    // Form nguoi moi (#moi=<bang>): nguoi dien khong co tai khoan. guiForm tu bao bo nho dem khi ghi.
    if (q.action === 'moForm') return await nho.trong(() => formMoi.moForm(q));
    if (q.action === 'xemDon') return await formMoi.xemDon(q);
    if (q.action === 'kiemTenMoi') return await nho.trong(() => formMoi.kiemTenMoi(q));
    if (q.action === 'guiForm') return await formMoi.guiForm(q);
    if (q.action === 'timCu') return await nho.trong(() => formCu.timCu(q));
    if (q.action === 'guiCu') return await formCu.guiCu(q);
    if (q.action === 'moDangKy') return await tm.moDangKy();
    if (q.action === 'dangKy') return await tm.dangKy(q);
    if (q.action === 'vaoTam' || q.action === 'doiMKTam') { const k = khoaSai(q, ip); if (dangKhoa(k)) throw new Error('Nhập sai mật khẩu nhiều lần, đợi 10 phút rồi thử lại'); const r = await tkTam[q.action](q); if (r.code === 'SAI_DANG_NHAP') ghiSai(k); return r; }

    const u = await (chung ? (chung.u = chung.u || dangNhap(q, ip)) : dangNhap(q, ip));
    if (!u) { // dang ky roi nhung chua duoc duyet: bao tinh trang don thay vi bao sai mat khau
      if (/^tam\./.test(q.key || '')) return { ok: false, code: 'SAI_DANG_NHAP', tam: true };
      const d = q.action === 'toi' ? await tkTam.xemTam(q).catch(() => null) || await tm.xemDon(q).catch(() => null) : null; if (d) { saiMK.delete(khoaSai(q, ip)); return d; }
      return { ok: false, code: 'SAI_DANG_NHAP' };
    }

    const dinhNghia = HANH_DONG[q.action];
    if (!dinhNghia) return { ok: false, code: 'KHONG_CO_LENH' };

    if (dinhNghia.quyen) {
      const can = auth.QUYEN[dinhNghia.quyen] || 'XEM';
      const cap = await auth.capCua(u, q.guild);
      if (cap.indexOf(can) < 0 && !(cap.indexOf('THANH_VIEN') >= 0 && auth.VIEC_TV.has(q.action)) || u.ThuKy && auth.CAM_THU_KY.has(q.action)) return { ok: false, code: 'KHONG_CO_QUYEN' };
      if (!u.chu && q.action !== 'taoDonTT' && !chiDoc(q.action) && await tm.daKhoa(q.guild)) return { ok: false, code: 'LOI', hetHan: true, message: 'Bang đã hết hạn dùng. Gia hạn để làm tiếp, dữ liệu vẫn còn nguyên.' };
    }

    return await chay(dinhNghia, u, q);
  } catch (e) {
    // DEBUG: ghi log day du (stack) ra Cloud Logging de tim dong code gay loi that.
    // THU: tieu (cat fix debug sau khi tim ra nguyen nhan).
    console.error('[thucThi loi] action=' + q.action + ' user=' + q.user + ' guild=' + JSON.stringify(q.guild) + ' : ' + (e && e.stack || e));
    return { ok: false, code: 'LOI', message: e.message };
  }
}

const NHIEU_TOI_DA = 20;
/** Dung cho exports.api trong index.js: xu ly 1 request HTTP, bao gom ca batch {action:'nhieu', ds:[...]} */
async function xuLy(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Chỉ nhận POST' });
  if (req.query && req.query.nguon === 'sepay') return tm.nhanSePay(req, res, docBody(req)); // ngan hang bao tien vao
  const body = docBody(req) || {}, ip = String((req.headers && req.headers['x-forwarded-for']) || req.ip || '').split(',').pop().trim();
  if (body.action === 'nhieu') {
    const ds = Array.isArray(body.ds) ? body.ds : [], chung = {};
    if (ds.length > NHIEU_TOI_DA) return res.json({ ok: false, code: 'LOI', message: 'Quá nhiều lệnh cùng lúc' }); // 1 lan goi khong the keo theo hang nghin luot doc
    const list = await Promise.all(ds.map(q => thucThi(Object.assign({}, q, { user: body.user, key: body.key }), ip, chung))); await taiNguyen.xa(20);
    return res.json({ ok: true, list });
  }
  const kq = await thucThi(body, ip); await taiNguyen.xa(body.user === '_giu_nong_' ? 10 : 20); // lan goi giu am 5 phut 1 lan gop ghi so dem, nguoi dung it phai doi
  res.json(kq);
}

module.exports = { HANH_DONG, thucThi, xuLy };
