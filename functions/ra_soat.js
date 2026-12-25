// Ra soat truoc khi chot luong: tim cho lech giua so nen phat va so thuc phat, khoan con thieu, khoan nghi nhap nham; kem huong xu li.
// muc: 'chan' = chua chot duoc, 'do' = bang mat/bu kim hoac nguoi choi thieu, 'vang' = nen xem lai, 'xanh' = binh thuong
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');
const { xemLuongTuan } = require('./luong');
const { choChia } = require('./dau_gia');

const so = n => logic.so(logic.tron(n, 2));
const ke = (ds, n) => ds.slice(0, n).join(', ') + (ds.length > n ? ' và ' + (ds.length - n) + ' mục khác' : '');

/** q: { guild, week } */
async function raSoat(q) {
  const [L, cho, trong, roster] = await Promise.all([xemLuongTuan(q.guild, q.week), dbio.demChoDuyet(q.guild, q.week), payroll.cotTrong(q.guild, q.week), dbio.layRoster(q.guild)]);
  const ds = [], them = (muc, tieu, noi, huong, toi, nut) => ds.push({ muc, tieu, noi, huong, toi: toi || '', nut: nut || '' });
  if (cho) them('chan', cho + ' tên chờ duyệt', 'Người này chưa được tính công.', 'Duyệt hết rồi mới chốt được.', 'duyet', 'Duyệt tên');
  if (trong.length) them('do', trong.length + ' buổi chưa có công', ke(trong, 4) + '.', 'Chấm bù. Buổi nào không diễn ra thì bỏ qua hoặc tắt trong Lịch hoạt động.', 'cham', 'Chấm công');
  if (!L.on) return { ok: true, on: false, ds };

  const T = L.tong, ten = ma => (L.dsLoai.find(l => l.ma === ma) || {}).ten || (ma === 'CHUNG' ? 'Thưởng riêng' : ma), kim = L.kim.filter(k => logic.bat(k.Active));
  const thu = kim.filter(k => k.Loai === 'THU'), chi = kim.filter(k => k.Loai === 'CHI'), dg = thu.filter(k => k.Nguon === 'DAU_GIA');
  const nenPhat = logic.tron(T.conLai + T.tongThuong, 2), lech = logic.tron(T.canPhat - nenPhat, 2), nguoi = L.rows.filter(r => r.tongKim > 0).length;

  // 1) Dau gia: kim chua nhan, phan danh giai chua chia hoac chia lo
  const no = dg.filter(k => k.Da_Nhan === false);
  if (no.length) them('vang', 'Còn ' + so(no.reduce((a, k) => a + Number(k.Tong_Goc), 0)) + ' kim đấu giá chưa nhận', ke(no.map(k => (k.Nguoi_Mua || '?') + ' ' + so(k.Tong_Goc)), 5) + '. Số này đã tính vào lương.', 'Đòi trước khi phát, hoặc chốt rồi nhận sau. Người mua không trả thì bang chịu.', 'daugia', 'Xem đấu giá');
  choChia(kim).forEach(c => {
    if (c.cho > 0) them('do', c.ten + ' còn ' + so(c.cho) + ' kim chưa chia', 'Chốt rồi thì không chia vào tuần này được nữa.', 'Chia cho người đánh giải ở tab Thưởng.', 'thuong', 'Chia ngay');
    if (c.cho < 0) them('do', c.ten + ' chia lố ' + so(-c.cho) + ' kim', 'Đã chia ' + so(c.da) + ' nhưng phần người chơi chỉ có ' + so(c.tong) + '.', 'Gỡ lần chia cũ ở tab Thưởng rồi chia lại.', 'thuong', 'Sửa lần chia');
  });

  // 2) Cong thuc Chi tiet: nhom am, nhom co kim ma khong ai co cong
  if (L.theoLoai) {
    L.loai.forEach((ma, i) => {
      const con = logic.tron(L.quy[i] - (L.buNhom[i] || 0), 2);
      if (con > 0 && !(L.congLoai[i] > 0)) them('do', 'Nhóm ' + ten(ma) + ' có ' + so(con) + ' kim nhưng không ai có công', 'Số kim này không chia cho ai, bang giữ lại.', 'Chấm công cho nhóm này, hoặc sửa khoản thu sang nhóm khác.', 'thuchi', 'Xem Thu Chi');
      if (L.quy[i] < 0 && !(L.thieu > 0)) them('vang', 'Nhóm ' + ten(ma) + ' chi nhiều hơn thu ' + so(-L.quy[i]) + ' kim', 'App đã trừ phần âm này vào các nhóm còn lại theo tỷ lệ, bang không phải bù.', 'Kiểm tra khoản chi có chọn đúng nhóm không.', 'thuchi', 'Xem Thu Chi');
    });
    if (L.quyChung < 0 && !(L.thieu > 0)) them('vang', 'Mục Thưởng riêng âm ' + so(-L.quyChung) + ' kim', 'App đã trừ phần âm này vào các nhóm theo tỷ lệ.', 'Kiểm tra khoản chi, thưởng có chọn đúng nhóm không.', 'thuchi', 'Xem Thu Chi');
    if (L.quyChung > 0) them('vang', 'Mục Thưởng riêng còn ' + so(L.quyChung) + ' kim', 'Mục này không chia theo công nên bang đang giữ.', 'Muốn chia vào lương thì sửa khoản thu sang một nhóm hoạt động.', 'thuchi', 'Xem Thu Chi');
  }
  if (T.conLai < 0) them('do', 'Chi nhiều hơn thu ' + so(-T.conLai) + ' kim', 'Không ai có lương từ quỹ tuần này, bang phải bù phần âm.', 'Kiểm tra lại các khoản chi.', 'thuchi', 'Xem Thu Chi');
  else if (T.conLai > 0 && !(L.sumCong > 0)) them('do', 'Có ' + so(T.conLai) + ' kim nhưng chưa ai có công', 'Không chia được cho ai.', 'Chấm công trước khi chốt.', 'cham', 'Chấm công');

  // 3) Nghi nhap nham
  const tay = thu.concat(chi).filter(k => !k.Nguon), nho = tay.filter(k => Number(k.So_Kim) > 0 && Number(k.So_Kim) < 10);
  if (nho.length) them('vang', 'Khoản quá nhỏ: ' + ke(nho.map(k => (k.Loai === 'CHI' ? 'Chi ' : 'Thu ') + ten(k.Quy) + ' ' + so(k.So_Kim)), 4), 'Có thể trước đây gõ 1.000 mà app ghi thành 1.', 'Sửa lại số kim nếu nhầm.', 'thuchi', 'Sửa');
  const tongDG = {}; dg.forEach(k => { const m = 'x' + k.Nguon_Ma; (tongDG[m] = tongDG[m] || { ten: k.Nguon_Ten, bang: 0, goc: 0 }).bang += Number(k.So_Kim); tongDG[m].goc += Number(k.Tong_Goc); });
  const trung = []; tay.forEach((k, i) => {
    const d = k.Loai === 'THU' && Object.values(tongDG).find(t => [t.bang, t.goc].some(v => Math.abs(v - Number(k.So_Kim)) < .01)), m = k.Loai === 'THU' && dg.find(y => y.Quy === k.Quy && Number(y.Tong_Goc) === Number(k.So_Kim) && Number(k.So_Kim) >= 100);
    if (d) trung.push('Thu ' + ten(k.Quy) + ' ' + so(k.So_Kim) + ' bằng tổng đấu giá ' + d.ten);
    else if (m) trung.push('Thu ' + ten(k.Quy) + ' ' + so(k.So_Kim) + ' giống món ' + m.Vat_Pham);
    else if (tay.findIndex(y => y.Loai === k.Loai && y.Quy === k.Quy && Number(y.So_Kim) === Number(k.So_Kim) && (y.Ghi_Chu || '') === (k.Ghi_Chu || '')) < i) trung.push((k.Loai === 'CHI' ? 'Chi ' : 'Thu ') + ten(k.Quy) + ' ' + so(k.So_Kim) + ' nhập 2 lần');
  });
  if (trung.length) them('vang', 'Có thể tính hai lần', ke(trung, 3) + '.', 'Nếu trùng thì xoá khoản nhập tay ở Thu Chi.', 'thuchi', 'Xem Thu Chi');
  const roi = {}; roster.forEach(r => { if (r.Status === 'LEFT') roi[r.STT] = r.Ingame_Canonical; });
  const nhanRoi = L.rows.filter(r => roi[r.stt] && r.tongKim > 0);
  if (nhanRoi.length) them('vang', 'Người đã rời bang còn ' + so(nhanRoi.reduce((a, r) => a + r.tongKim, 0)) + ' kim', ke(nhanRoi.map(r => roi[r.stt] + ' ' + so(r.tongKim)), 4) + '. Có trong Lương phát nhưng không hiện ở tab Phát.', 'Phát riêng cho họ, hoặc gỡ công nếu không trả.', 'luong', 'Xem Lương');

  // 4) Doi so cuoi cung: tru di phan da biet ly do, con lai phai nam trong muc lam tron
  const giu = L.theoLoai ? L.loai.reduce((a, _, i) => a + (L.quy[i] > 0 && !(L.congLoai[i] > 0) ? L.quy[i] - (L.buNhom[i] || 0) : 0), 0) + Math.max(0, L.quyChung) : 0;
  const bu = logic.tron(L.theoLoai ? L.thieu : Math.max(0, -T.conLai), 2), khongCong = !L.theoLoai && !(L.sumCong > 0) ? Math.max(0, T.conLai) : 0, lamTron = logic.tron(lech + giu + khongCong - bu, 2);
  if (Math.abs(lamTron) > Math.max(1, nguoi) * .5 + 1) them('do', 'Lương phát lệch ' + so(Math.abs(lamTron)) + ' kim chưa rõ lý do', 'Nên phát ' + so(nenPhat) + ', app tính ' + so(T.canPhat) + '.', 'Khoan chốt, chụp màn hình này gửi người phát triển app.');
  else if (lamTron) them('xanh', 'Làm tròn từng người lệch ' + (lamTron > 0 ? '+' : '−') + so(Math.abs(lamTron)) + ' kim', lamTron > 0 ? 'Bang phát thêm ' + so(lamTron) + ' kim.' : 'Quỹ dư ' + so(-lamTron) + ' kim.', 'Bình thường, không cần làm gì.');
  const bac = { chan: 0, do: 1, vang: 2, xanh: 3 }; ds.sort((a, b) => bac[a.muc] - bac[b.muc]);
  return { ok: true, on: true, ds, tong: { thu: T.thu, chi: T.chi, thuong: T.tongThuong, conLai: T.conLai, nenPhat, canPhat: T.canPhat, lech, nguoi } };
}

module.exports = { raSoat };
