// Ra soat truoc khi chot luong: tim cho lech giua so nen phat va so thuc phat, khoan con thieu, khoan nghi nhap nham; kem huong xu li.
// muc: 'chan' = chua chot duoc, 'do' = bang mat/bu kim hoac nguoi choi thieu, 'vang' = nen xem lai, 'xanh' = binh thuong
// Muc co xem = true: bam "Da xem, dung roi" thi an di (tuan_chot.Da_Xem[id] = noi dung luc bam), so lieu doi thi hien lai.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');
const { xemLuongTuan } = require('./luong');
const { choChia, tienPhat } = require('./dau_gia');
const { dsThu } = require('./lichgui');
const { hienTuan } = require('./lich_tuan');
const nho = require('./nho_dem');

const so = n => logic.so(logic.tron(n, 2));
const ke = (ds, n) => ds.slice(0, n).join(', ') + (ds.length > n ? ' và ' + (ds.length - n) + ' mục khác' : '');

const tb = a => a.reduce((x, y) => x + y, 0) / a.length;
const giua = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
const congNgayTen = (ten, n) => logic.tuanCua(logic.congNgay(logic.tuanTuTen(ten, 'END').start, n), 'END').sheet;

/** Bam "Da xem, dung roi". q: { guild, week, id, ky } */
async function boQuaRaSoat(q) {
  const id = String(q.id || ''); if (!/^[a-z0-9_]{2,60}$/i.test(id)) throw new Error('Thiếu mục cần bỏ qua');
  await dbio.ghiTuanChot(q.guild, q.week, { Da_Xem: { [id]: String(q.ky || '').slice(0, 200) } });
  return { ok: true };
}

/** q: { guild, week } */
async function raSoat(q) {
  const g = q.guild, w = logic.tuanTuTen(q.week, 'END'), G = dbio.db().collection('guilds').doc(g), dsTruoc = [1, 2, 3, 4].map(n => congNgayTen(q.week, -7 * n));
  const [L, cho, cham, roster, lich, cfg, chot, lichGui, truoc, noCu, coTruoc] = await Promise.all([
    xemLuongTuan(g, q.week), dbio.demChoDuyet(g, q.week), dbio.layChamCongTuan(g, q.week), dbio.layRoster(g), dbio.layLichHoatDong(g), dbio.cauHinh(g), dbio.layTuanChot(g, q.week),
    nho.doc(g, 'khac', 'lich_gui', () => G.collection('lich_gui').get(), { col: 'lich_gui', loc: () => true }), Promise.all(dsTruoc.map(t => dbio.layTuanChot(g, t))),
    nho.doc(g, 'kim', 'chua nhan', () => G.collection('kim').where('Da_Nhan', '==', false).get(), { col: 'kim', loc: k => k.Da_Nhan === false, gop: true }),
    dbio.layTuanChot(g, dsTruoc[0]).then(async t => ({ empty: t && t.Status === 'LOCKED' ? true : !(await dbio.layChamCongTuan(g, dsTruoc[0])).length })) // chi can khi tuan truoc chua chot
  ]);
  const trong = await payroll.cotTrong(g, q.week, cham), daXem = (chot && chot.Da_Xem) || {}, daChot = !!(chot && chot.Status === 'LOCKED');
  const ds = []; let boQua = 0;
  const them = (id, muc, tieu, noi, huong, toi, nut, xem) => { const ky = (tieu + '|' + noi).slice(0, 200); if (xem && daXem[id] === ky) { boQua++; return; } ds.push({ id, ky, muc, tieu, noi, huong, toi: toi || '', nut: nut || '', xem: xem || '' }); };
  const DUNG = 'Đã xem, đúng rồi', ok = cham.filter(r => r.Status === 'OK'), hd = {}; lich.forEach(e => { hd[e.Event_ID] = e; });
  const phieu = lichGui.docs.map(d => d.data()).filter(l => l.Active !== false && l.Loai === 'LUONG' && dsThu(l).indexOf(8) >= 0).map(l => String(l.Gio).padStart(5, '0')).sort()[0] || '';
  const congStt = {}; ok.forEach(r => { congStt[r.STT] = (congStt[r.STT] || 0) + 1; });
  const chung = { ok: true, daChot, gioGui: phieu, giuPhieu: !!(chot && chot.Phieu_Cho), soPhieu: roster.filter(r => r.Status !== 'LEFT' && r.Zalo_Chat_ID).length, coCong: ok.length > 0 };

  if (cho) them('duyet', 'chan', cho + ' tên cần chọn', 'Người này chưa được tính công.', 'Chọn hết rồi mới chốt được.', 'duyet', 'Kiểm tra tên');
  if (trong.length) them('trong', 'do', trong.length + ' buổi chưa có công', ke(trong, 4) + '.', 'Chấm bù. Buổi nào không diễn ra thì bỏ qua hoặc tắt trong Lịch hoạt động.', 'cham', 'Chấm công', 'Không diễn ra');
  const conBuoi = lich.filter(e => logic.bat(e.Active) && hienTuan(e, w.start)).map(e => ({ e, d: logic.congNgay(w.start, Number(e.Thu) - 2) })).filter(x => logic.giay(x.d, x.e.Gio) > Date.now()).sort((a, b) => (a.d + a.e.Gio < b.d + b.e.Gio ? -1 : 1));
  if (conBuoi.length) them('con_buoi', 'do', 'Còn ' + conBuoi.length + ' buổi chưa diễn ra', ke(conBuoi.map(x => x.e.Ten_Hoat_Dong + ' ' + x.e.Gio + ' ' + logic.ngayNgan(x.d)), 3) + '. Chốt bây giờ thì không chấm thêm được.', 'Chờ hết buổi cuối rồi chốt.', '', '', 'Không diễn ra');
  const khongLoai = Array.from(new Set(ok.filter(r => !(hd[r.Event_ID] || {}).Loai_Cong).map(r => (hd[r.Event_ID] || {}).Ten_Hoat_Dong || 'Hoạt động đã xoá'))), dongKL = ok.filter(r => !(hd[r.Event_ID] || {}).Loai_Cong).length;
  if (dongKL) them('khong_loai', 'do', dongKL + ' lượt chấm không được tính công', ke(khongLoai, 3) + ' chưa chọn loại hoạt động.', 'Chọn loại trong Lịch hoạt động.', 'lich', 'Mở lịch', DUNG);
  const dem = {}; ok.forEach(r => { const k = r.Event_ID + '@' + r.Date; dem[k] = (dem[k] || 0) + 1; });
  const mid = giua(Object.values(dem)), it = Object.keys(dem).filter(k => mid >= 10 && dem[k] < mid * .5);
  if (it.length) them('it_nguoi', 'vang', it.length + ' buổi ít người bất thường', ke(it.map(k => { const [e, d] = k.split('@'); return ((hd[e] || {}).Ten_Hoat_Dong || '') + ' ' + logic.ngayNgan(d) + ' có ' + dem[k] + ' người'; }), 3) + '. Các buổi khác khoảng ' + mid + ' người.', 'Kiểm tra có dán thiếu danh sách không.', 'cham', 'Chấm công', DUNG);
  const tuLuc = logic.giay(w.start, '00:00'), doiTen = roster.filter(r => r.Doi_Ten_Luc && Date.parse(r.Doi_Ten_Luc) >= tuLuc && congStt[r.STT] && logic.khoaDau(r.Ten_Cu) !== logic.khoaDau(r.Ingame_Canonical));
  if (doiTen.length) them('doi_ten', 'vang', doiTen.length + ' STT đổi tên giữa tuần', ke(doiTen.map(r => r.STT + ': ' + r.Ten_Cu + ' thành ' + r.Ingame_Canonical), 3) + '. Công đã chấm vẫn tính cho STT đó.', 'Nếu là hai người khác nhau thì sửa lại công.', 'luong', 'Xem Lương', DUNG);
  if (!coTruoc.empty && !(truoc[0] && truoc[0].Status === 'LOCKED')) them('tuan_truoc', 'do', 'Tuần trước chưa chốt', 'Tuần ' + logic.ngayNgan(logic.tuanTuTen(dsTruoc[0], 'END').start) + ' có công nhưng chưa chốt lương.', 'Chốt tuần đó xong rồi hãy chốt tuần này.', '', '', DUNG);
  const bac = { chan: 0, do: 1, vang: 2, xanh: 3 }, xong = o => { ds.sort((a, b) => bac[a.muc] - bac[b.muc]); return Object.assign(chung, { ds, boQua }, o); };
  if (!L.on) return xong({ on: false });

  const T = L.tong, ten = ma => (L.dsLoai.find(l => l.ma === ma) || {}).ten || (ma === 'CHUNG' ? 'Thưởng riêng' : ma), tenK = k => k.Muc_Ten || ten(k.Quy), kim = L.kim.filter(k => logic.bat(k.Active));
  const thu = kim.filter(k => k.Loai === 'THU'), chi = kim.filter(k => k.Loai === 'CHI'), dg = thu.filter(k => k.Nguon === 'DAU_GIA');
  const nenPhat = logic.tron(T.conLai + T.tongThuong, 2), lech = logic.tron(T.canPhat - nenPhat, 2), nguoi = L.rows.filter(r => r.tongKim > 0).length;

  // 1) Dau gia: kim chua nhan, phan danh giai chua chia hoac chia lo
  const no = dg.filter(k => k.Da_Nhan === false);
  const tien = tienPhat(kim, T.canPhat, L), aiNo = ke(no.map(k => (k.Nguoi_Mua || '?') + ' ' + so(k.Tong_Goc)), 5);
  if (no.length && tien.co < tien.can) them('kim', 'do', 'Thiếu ' + so(tien.can - tien.co) + ' kim để phát đủ', 'Cần phát ' + so(tien.can) + ', đang có ' + so(tien.co) + '. Còn chờ ' + aiNo + '.', 'Đòi kim trước khi phát, hoặc phát trước cho một phần.', 'no', 'Xem ai chưa trả');
  else if (no.length) them('kim', 'vang', 'Còn ' + so(tien.cho) + ' kim đấu giá chưa nhận', aiNo + '. Số này đã tính vào lương.', 'Đòi trước khi phát. Người mua không trả thì bang chịu.', 'no', 'Xem ai chưa trả');
  // 1b) San dau: mon chua xac nhan thi chua vao quy, mon con dang dau, dieu nghi ngo, mon nhap tay trung voi san
  const sd = await require('./san_dau').tomTat(g, roster).catch(() => null);
  if (sd) {
    const c = sd.cho.filter(m => m.w === q.week || logic.tuanTuTen(m.w, 'END').start < w.start), han = logic.giay(logic.congNgay(w.end, 1), '00:00'), mo = sd.mo.filter(m => m.het < han);
    if (c.length) them('san_cho', 'do', 'Sàn đấu còn ' + c.length + ' món chưa xác nhận, ' + so(c.reduce((a, m) => a + m.kim, 0)) + ' kim', ke(c.map(m => m.ai + ' ' + so(m.kim) + ' (' + m.ten + ')'), 4) + '. Số này chưa tính vào quỹ và lương.', 'Nhận kim rồi xác nhận trước khi chốt. Chốt rồi thì kim vào tuần sau.', 'san', 'Xác nhận');
    if (mo.length) them('san_mo', 'do', 'Còn ' + mo.length + ' món đang đấu trong tuần này', ke(mo.map(m => m.ten), 4) + '.', 'Đợi hết giờ rồi hãy chốt lương.', 'san', 'Xem sàn đấu', 'Chốt luôn, kim vào tuần sau');
    if (sd.rui.length) them('san_rui', 'vang', sd.rui.length + ' điều cần kiểm tra ở Sàn đấu', ke(sd.rui.map(r => r.ten + ': ' + r.t), 3) + '.', 'Hỏi lại người thắng trước khi nhận kim.', 'san', 'Kiểm tra', DUNG);
  }
  const tuSan = dg.filter(k => String(k._id || k.Kim_ID || '').indexOf('san_') === 0), trungSan = tuSan.filter(s => dg.some(k => tuSan.indexOf(k) < 0 && logic.khoa(k.Vat_Pham) === logic.khoa(s.Vat_Pham) && (Number(k.Mua_STT) === Number(s.Mua_STT) || Number(k.Tong_Goc) === Number(s.Tong_Goc))));
  if (trungSan.length) them('san_trung', 'do', trungSan.length + ' món có thể nhập 2 lần', ke(trungSan.map(k => k.Vat_Pham + ' ' + so(k.Tong_Goc) + ' của ' + (k.Nguoi_Mua || '?')), 3) + ' đã vào từ Sàn đấu, lại có dòng giống ở Thủ công.', 'Xoá dòng nhập tay nếu trùng.', 'daugia', 'Xem', DUNG);
  const cu = noCu.docs.map(d => d.data()).filter(k => k.Active !== false && k.Nguon === 'DAU_GIA' && k.Week_Sheet !== q.week && logic.tuanTuTen(k.Week_Sheet, 'END').start < w.start);
  if (cu.length) them('no_cu', 'vang', 'Còn ' + so(cu.reduce((a, k) => a + Number(k.Tong_Goc), 0)) + ' kim nợ từ tuần trước', ke(cu.map(k => (k.Nguoi_Mua || '?') + ' ' + so(k.Tong_Goc) + ' (' + k.Vat_Pham + ')'), 4) + '.', 'Nhắc người mua trả. Lương tuần này không đổi.', '', '', DUNG);
  choChia(kim).forEach(c => {
    if (c.cho > 0) them('chia_' + c.ma, 'do', c.ten + ' còn ' + so(c.cho) + ' kim chưa chia', 'Chốt rồi thì không chia vào tuần này được nữa.', 'Chia cho người đánh giải ở tab Thưởng.', 'thuong', 'Chia ngay');
    if (c.cho < 0) them('lo_' + c.ma, 'do', c.ten + ' chia lố ' + so(-c.cho) + ' kim', 'Đã chia ' + so(c.da) + ' nhưng phần người chơi chỉ có ' + so(c.tong) + '.', 'Gỡ lần chia cũ ở tab Thưởng rồi chia lại.', 'thuong', 'Sửa lần chia');
  });

  (L.chiaTrong || []).forEach(c => them('chia_trong_' + String(c.lenh).replace(/\W/g, '').slice(0, 40), 'do', 'Thưởng ' + ten(c.quy) + ' ' + so(c.kim) + ' kim chưa có ai nhận', 'Không ai có công ' + ten(c.quy) + ' tuần này nên khoản này chưa chia được.', 'Chấm công thì app tự chia. Không thưởng nữa thì gỡ ở tab Thưởng.', 'thuong', 'Xem Thưởng'));

  // Hoan kim tu dong: nhac neu con khoan nhap tay cho cung hoat dong, coi chung tinh 2 lan
  const tongHoan = ma => kim.filter(k => k.Nguon === 'HOAN' && k.Loai === 'CHI' && k.Quy === ma).reduce((a, k) => a + Number(k.So_Kim), 0);
  (L.hoan || []).filter(h => !h.bo && !h.coThu).forEach(h => {
    const t = kim.find(k => !k.Nguon && !k.Muc && k.Quy === h.ma && ((k.Loai === 'CHI' && Number(k.So_Kim) === h.tong) || (k.Loai === 'RIENG' && Math.abs(Number(k.So_Kim) - h.kim) < .3)));
    if (t) them('hoan_' + h.ma, 'do', 'Hoàn ' + h.ten + ' có thể tính 2 lần', 'App đã tự hoàn ' + so(h.tong) + ' kim, nhưng còn khoản nhập tay giống vậy ở nhóm ' + h.ten + '.', 'Xoá khoản nhập tay nếu trùng.', t.Loai === 'CHI' ? 'thuchi' : 'thuong', 'Xem', DUNG);
  });

  // 2) Cong thuc Chi tiet: nhom am, nhom co kim ma khong ai co cong
  if (L.theoLoai) {
    L.loai.forEach((ma, i) => {
      const con = logic.tron(L.quy[i] - (L.buNhom[i] || 0), 2);
      if (con > 0 && !(L.congLoai[i] > 0)) them('giu_' + ma, 'do', 'Nhóm ' + ten(ma) + ' có ' + so(con) + ' kim nhưng không ai có công', 'Số kim này không chia cho ai, bang giữ lại.', 'Chấm công cho nhóm này, hoặc sửa khoản thu sang nhóm khác.', 'thuchi', 'Xem Thu Chi');
      if (L.quy[i] < 0 && !(L.thieu > 0) && !(tongHoan(ma) >= -L.quy[i])) them('am_' + ma, 'vang', 'Nhóm ' + ten(ma) + ' chi nhiều hơn thu ' + so(-L.quy[i]) + ' kim', 'App đã trừ phần âm này vào các nhóm còn lại theo tỷ lệ, bang không phải bù.', 'Kiểm tra khoản chi có chọn đúng nhóm không.', 'thuchi', 'Xem Thu Chi', DUNG);
    });
    if (L.quyChung < 0 && !(L.thieu > 0)) them('rieng_am', 'vang', 'Mục Thưởng riêng âm ' + so(-L.quyChung) + ' kim', 'App đã trừ phần âm này vào các nhóm theo tỷ lệ.', 'Kiểm tra khoản chi, thưởng có chọn đúng nhóm không.', 'thuchi', 'Xem Thu Chi', DUNG);
    if (L.quyChung > 0) them('rieng_du', 'vang', 'Mục Thưởng riêng còn ' + so(L.quyChung) + ' kim', 'Mục này không chia theo công nên bang đang giữ.', 'Muốn chia vào lương thì sửa khoản thu sang một nhóm hoạt động.', 'thuchi', 'Xem Thu Chi', DUNG);
  }
  if (T.conLai < 0) them('am', 'do', 'Chi nhiều hơn thu ' + so(-T.conLai) + ' kim', 'Không ai có lương từ quỹ tuần này, bang phải bù phần âm.', 'Kiểm tra lại các khoản chi.', 'thuchi', 'Xem Thu Chi');
  else if (T.conLai > 0 && !(L.sumCong > 0)) them('khong_ai', 'do', 'Có ' + so(T.conLai) + ' kim nhưng chưa ai có công', 'Không chia được cho ai.', 'Chấm công trước khi chốt.', 'cham', 'Chấm công');

  // 3) Nghi nhap nham
  const tay = thu.concat(chi).filter(k => !k.Nguon), khoanNho = tay.filter(k => Number(k.So_Kim) > 0 && Number(k.So_Kim) < 10);
  if (khoanNho.length) them('nho', 'vang', 'Khoản quá nhỏ: ' + ke(khoanNho.map(k => (k.Loai === 'CHI' ? 'Chi ' : 'Thu ') + tenK(k) + ' ' + so(k.So_Kim)), 4), 'Có thể trước đây gõ 1.000 mà app ghi thành 1.', 'Sửa lại số kim nếu nhầm.', 'thuchi', 'Sửa', DUNG);
  const tongDG = {}; dg.forEach(k => { const m = 'x' + k.Nguon_Ma; (tongDG[m] = tongDG[m] || { ten: k.Nguon_Ten, bang: 0, goc: 0 }).bang += Number(k.So_Kim); tongDG[m].goc += Number(k.Tong_Goc); });
  const trung = []; tay.forEach((k, i) => {
    const d = k.Loai === 'THU' && Object.values(tongDG).find(t => [t.bang, t.goc].some(v => Math.abs(v - Number(k.So_Kim)) < .01)), m = k.Loai === 'THU' && dg.find(y => y.Quy === k.Quy && Number(y.Tong_Goc) === Number(k.So_Kim) && Number(k.So_Kim) >= 100);
    if (d) trung.push('Thu ' + tenK(k) + ' ' + so(k.So_Kim) + ' bằng tổng đấu giá ' + d.ten);
    else if (m) trung.push('Thu ' + tenK(k) + ' ' + so(k.So_Kim) + ' giống món ' + m.Vat_Pham);
    else if (tay.findIndex(y => y.Loai === k.Loai && y.Quy === k.Quy && (y.Muc || '') === (k.Muc || '') && Number(y.So_Kim) === Number(k.So_Kim) && (y.Ghi_Chu || '') === (k.Ghi_Chu || '')) < i) trung.push((k.Loai === 'CHI' ? 'Chi ' : 'Thu ') + tenK(k) + ' ' + so(k.So_Kim) + ' nhập 2 lần');
  });
  if (trung.length) them('trung', 'vang', 'Có thể tính hai lần: ' + trung.length + ' khoản', ke(trung, 3) + '.', 'Nếu trùng thì xoá khoản nhập tay ở Thu Chi.', 'thuchi', 'Xem Thu Chi', DUNG);
  const roi = {}; roster.forEach(r => { if (r.Status === 'LEFT') roi[r.STT] = r.Ingame_Canonical; });
  const nhanRoi = L.rows.filter(r => roi[r.stt] && r.tongKim > 0);
  if (nhanRoi.length) them('roi', 'vang', 'Người đã rời bang còn ' + so(nhanRoi.reduce((a, r) => a + r.tongKim, 0)) + ' kim', ke(nhanRoi.map(r => roi[r.stt] + ' ' + so(r.tongKim)), 4) + '. Có trong Lương phát nhưng không hiện ở tab Phát.', 'Phát riêng cho họ, hoặc gỡ công nếu không trả.', 'luong', 'Xem Lương', DUNG);

  const thuongTrung = {}; kim.filter(k => k.Loai === 'RIENG' && !k.Nguon).forEach(k => { const m = [k.STT, k.So_Kim, k.Quy, k.Ghi_Chu || ''].join('|'); (thuongTrung[m] = thuongTrung[m] || []).push(k); });
  const tt = Object.values(thuongTrung).filter(a => a.length > 1), tenStt = {}; roster.forEach(r => { tenStt[r.STT] = r.Ingame_Canonical; });
  if (tt.length) them('thuong_trung', 'vang', tt.length + ' người được thưởng giống nhau 2 lần', ke(tt.map(a => (tenStt[a[0].STT] || 'STT ' + a[0].STT) + ' ' + so(a[0].So_Kim) + ' kim'), 4) + '.', 'Nếu nhập trùng thì xoá bớt ở tab Thưởng.', 'thuong', 'Xem Thưởng', DUNG);

  // 3b) So voi 4 tuan da chot gan nhat
  const cac = truoc.filter(t => t && t.Status === 'LOCKED' && t.payroll && t.payroll.on && t.payroll.sumCong > 0).map(t => t.payroll), thuNhom = P => { const o = {}; (P.kim || []).filter(k => k.Loai === 'THU' && logic.bat(k.Active)).forEach(k => { o[k.Quy] = (o[k.Quy] || 0) + Number(k.So_Kim); }); return o; };
  const nayThu = thuNhom(L), congNhom = {}; ok.forEach(r => { const l = (hd[r.Event_ID] || {}).Loai_Cong; if (l) congNhom[l] = (congNhom[l] || 0) + 1; });
  const daBao = new Set();
  if (cac.length >= 3) L.loai.forEach(ma => {
    const c = cac.map(P => thuNhom(P)[ma] || 0), co = c.filter(v => v > 0);
    if (co.length >= Math.max(3, cac.length - 1) && !(nayThu[ma] > 0) && congNhom[ma] && !(L.hoan || []).some(h => h.ma === ma)) { daBao.add(ma); them('khong_thu_' + ma, 'do', ten(ma) + ' tuần này chưa có thu', co.length + ' trên ' + cac.length + ' tuần trước đều có, trung bình ' + so(Math.round(tb(co))) + ' kim.', 'Có thể quên nhập đấu giá.', 'daugia', 'Nhập thu', 'Tuần này không có'); }
  });
  if (L.theoLoai) L.loai.forEach((ma, i) => { if (ma !== 'BOSS' && L.congLoai[i] > 0 && !(L.gia[i] > 0) && !daBao.has(ma) && !(L.quy[i] < 0)) them('nhom_0_' + ma, 'vang', 'Nhóm ' + ten(ma) + ' có công nhưng không có kim', so(L.congLoai[i]) + ' công của nhóm này không được trả.', 'Nhập thu cho nhóm, hoặc bỏ qua nếu tuần này không có.', 'daugia', 'Nhập thu', 'Tuần này không có'); });
  const congThuong = L.rows.reduce((a, r) => a + (Number(r.thuong) || 0), 0);
  if (L.theoLoai && congThuong > 0 && !L.vao) them('thuong_cong', 'do', so(congThuong) + ' công thưởng chưa có kim trả', ke([cfg.Thuong_Vao_Loai, cfg.Thuong_Du_Phong == null ? 'VTT' : cfg.Thuong_Du_Phong].filter(m => m && L.loai.indexOf(m) >= 0).map(ten), 2) + ' tuần này không có thu.', 'Nhập thu cho một trong các nhóm này trước khi chốt.', 'daugia', 'Nhập thu', 'Tuần này không có');
  const k1 = P => P.tong.conLai / P.sumCong, soCu = P => Number(P.tong.chi) || 0;
  if (cac.length >= 2 && L.sumCong > 0 && T.conLai > 0) {
    const m = tb(cac.map(k1)), nay = k1(L), lechPt = m > 0 ? Math.round((nay - m) / m * 100) : 0;
    if (Math.abs(lechPt) >= 30) them('gia', 'vang', 'Kim 1 công ' + (lechPt > 0 ? 'tăng ' : 'giảm ') + Math.abs(lechPt) + '%', 'Tuần này ' + so(nay) + ' kim, ' + cac.length + ' tuần trước trung bình ' + so(m) + ' kim.', 'Xem lại các khoản thu, đủ rồi thì bỏ qua.', 'thuchi', 'Xem Thu Chi', DUNG);
    const mc = tb(cac.map(soCu)); if (mc > 0 && T.chi >= mc * 2 && T.chi - mc >= 50) them('chi', 'vang', 'Chi gấp ' + so(Math.round(T.chi / mc * 10) / 10) + ' lần mọi tuần', 'Tuần này ' + so(T.chi) + ' kim, ' + cac.length + ' tuần trước trung bình ' + so(Math.round(mc)) + ' kim.', 'Kiểm tra có khoản nào nhập nhầm.', 'thuchi', 'Xem Thu Chi', DUNG);
  }
  const nhan = L.rows.filter(r => r.tongKim > 0), mn = nhan.length ? tb(nhan.map(r => r.tongKim)) : 0, cao = nhan.length >= 10 ? nhan.filter(r => r.tongKim >= mn * 4) : [];
  if (cao.length) them('cao', 'vang', cao.length === 1 ? (tenStt[cao[0].stt] || 'STT ' + cao[0].stt) + ' nhận ' + so(cao[0].tongKim) + ' kim' : cao.length + ' người nhận cao bất thường', (cao.length > 1 ? ke(cao.map(r => (tenStt[r.stt] || 'STT ' + r.stt) + ' ' + so(r.tongKim)), 4) + '. ' : '') + 'Gấp hơn 4 lần mức trung bình ' + so(Math.round(mn)) + ' kim một người.', 'Kiểm tra hệ số và khoản thưởng riêng.', 'luong', 'Xem Lương', DUNG);
  if (cfg.Doi_Luong_Luc && Date.parse(cfg.Doi_Luong_Luc) >= tuLuc) them('doi_cach', 'vang', 'Cách tính lương vừa đổi trong tuần', 'Cả tuần này tính theo cách mới.', 'Kiểm tra lại ở Cài đặt nếu bạn không đổi.', 'caidat', 'Mở Cài đặt', DUNG);
  const khongTru = logic.tron(T.tongThuong - T.thuongTru - kim.filter(k => k.Loai === 'RIENG' && (k.Nguon === 'GIAI' || k.Nguon === 'HOAN' || k.Bang_Chu)).reduce((a, k) => a + Number(k.So_Kim), 0), 2);
  if (khongTru > 0) them('thuong_bu', 'vang', 'Thưởng ' + so(khongTru) + ' kim không trừ vào quỹ', 'Bang phải bỏ thêm số này ngoài tiền thu tuần này.', 'Đúng ý bang thì bỏ qua.', 'thuong', 'Xem Thưởng', DUNG);

  // 4) Doi so cuoi cung: tru di phan da biet ly do, con lai phai nam trong muc lam tron
  const giu = L.theoLoai ? L.loai.reduce((a, _, i) => a + (L.quy[i] > 0 && !(L.congLoai[i] > 0) ? L.quy[i] - (L.buNhom[i] || 0) : 0), 0) + Math.max(0, L.quyChung) : 0;
  const bu = logic.tron(L.theoLoai ? L.thieu : Math.max(0, -T.conLai), 2), khongCong = !L.theoLoai && !(L.sumCong > 0) ? Math.max(0, T.conLai) : 0, lamTron = logic.tron(lech + giu + khongCong - bu, 2);
  if (Math.abs(lamTron) > Math.max(1, nguoi) * .5 + 1) them('lech', 'do', 'Lương phát lệch ' + so(Math.abs(lamTron)) + ' kim chưa rõ lý do', 'Nên phát ' + so(nenPhat) + ', app tính ' + so(T.canPhat) + '.', 'Khoan chốt, chụp màn hình này gửi người phát triển app.');
  else if (lamTron) them('tron', 'xanh', 'Làm tròn từng người lệch ' + (lamTron > 0 ? '+' : '−') + so(Math.abs(lamTron)) + ' kim', lamTron > 0 ? 'Bang phát thêm ' + so(lamTron) + ' kim.' : 'Quỹ dư ' + so(-lamTron) + ' kim.', 'Bình thường, không cần làm gì.');
  return xong({ on: true, tien, tong: { thu: T.thu, chi: T.chi, thuong: T.tongThuong, conLai: T.conLai, nenPhat, canPhat: T.canPhat, lech, nguoi } });
}

module.exports = { raSoat, boQuaRaSoat };
