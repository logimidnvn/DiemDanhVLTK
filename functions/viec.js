// Viec can lam (nut chuong): gom viec con dang do cua moi bang ma nguoi dung co quyen. Lam xong thi tu bien mat, khong luu gi them.
// Chi doc du lieu; moi truy van deu loc hep hoac limit(1) vi app goi lai lenh nay thuong xuyen.
//   gap = true: can lam ngay (so do tren chuong); false: khi ranh
//   toi: 'Duyet' | 'ChamCong' | 'Luong' | 'ThanhVien'; tab: tab cua trang Luong; ngay + ev: buoi can mo o Cham cong
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const auth = require('./auth');
const nho = require('./nho_dem');
const { layKimTuan } = require('./luong');
const { dauTuanNay, hienTuan } = require('./lich_tuan');
const { choChia } = require('./dau_gia');
const { choDuyet } = require('./form_moi');
const { demItDi } = require('./it_di');

const TON_LAU = 14, CHO_ANH = 36e5; // hang ton tinh la lau sau 14 ngay; buoi cham cong cho 1 tieng sau gio dien ra
const so = n => logic.so(logic.tron(n, 2));
const ke = (ds, n) => ds.slice(0, n).join(', ') + (ds.length > n ? ' và ' + (ds.length - n) + ' mục khác' : '');
const ngay = d => (logic.thuCua(d) === 8 ? 'Chủ nhật ' : 'thứ ' + logic.thuCua(d) + ' ') + logic.ngayNgan(d);
const khoang = w => 'tuần ' + logic.ngayNgan(w.start) + ' đến ' + logic.ngayNgan(w.end);

async function viecCuaBang(b, cap) {
  const cham = cap.indexOf('CHAM_CONG') >= 0, luong = cap.indexOf('TINH_LUONG') >= 0, g = b.id, ds = [];
  if (!cham && !luong) return ds;
  const col = ten => dbio.db().collection('guilds').doc(g).collection(ten), doc = async (nhom, khoa, q, o) => (await nho.doc(g, nhom, khoa, () => q.get(), o)).docs.map(d => Object.assign({ _id: d.id }, d.data()));
  const them = (gap, loai, noiDung, phu, nut, toi, o) => ds.push(Object.assign({ guild: g, bang: b.ten || g, gap, loai, noiDung, phu, nut, toi, soLuong: 1 }, o || {}));
  const nay = dauTuanNay(), W = [0, -7, -14].map(n => logic.tuanCua(logic.congNgay(nay, n), 'END')); // tuan nay, tuan truoc, tuan truoc nua
  const [lich, cfg, chot] = await Promise.all([dbio.layLichHoatDong(g), dbio.cauHinh(g), Promise.all(W.map(w => dbio.layTuanChot(g, w.sheet)))]);
  const khoa = chot.map(t => !!(t && t.Status === 'LOCKED')), ten = {}; lich.forEach(e => { ten[e.Event_ID] = e.Ten_Hoat_Dong; });
  const congTuan = [0, 1].map(i => (khoa[i] ? [] : dbio.layChamCongTuan(g, W[i].sheet))), coCham = (await congTuan[1]).length > 0; // cong ca tuan da co san trong bo nho, khong hoi le tung buoi

  if (cham) for (const i of [1, 0]) {
    if (khoa[i]) continue;
    const w = W[i], cong = await congTuan[i], cho = cong.filter(r => r.Status === 'NEED_REVIEW'), daCham = new Set(cong.map(r => r.Event_ID + '@' + r.Date));
    if (cho.length) {
      const buoi = {}; cho.forEach(r => { buoi[r.Date + '|' + r.Event_ID] = (ten[r.Event_ID] || 'Hoạt động') + ', ' + ngay(r.Date); }); const k = Object.keys(buoi).sort();
      them(true, 'DUYET_TEN', cho.length + ' tên cần chọn', ke(k.map(x => buoi[x]), 2), 'Chọn', 'Duyet', { week: w.sheet, soLuong: cho.length, ngay: k[0].split('|')[0], ev: k[0].split('|')[1] });
    }
    if (i === 1 && !coCham) continue; // tuan truoc bang chua dung app
    const qua = lich.filter(e => logic.bat(e.Active) && hienTuan(e, w.start)).map(e => ({ e, d: logic.congNgay(w.start, Number(e.Thu) - 2) })).filter(x => logic.giay(x.d, x.e.Gio) + CHO_ANH <= Date.now());
    const trong = qua.filter(x => !daCham.has(x.e.Event_ID + '@' + x.d))
      .sort((x, y) => (x.d + x.e.Gio < y.d + y.e.Gio ? -1 : 1));
    if (trong.length) them(true, 'CHUA_CHAM', trong.length + ' buổi chưa chấm công', ke(trong.map(x => x.e.Ten_Hoat_Dong + ' ' + x.e.Gio + ' ' + ngay(x.d)), 2), 'Chấm', 'ChamCong', { week: w.sheet, soLuong: trong.length, ngay: trong[0].d, ev: trong[0].e.Event_ID });
  }

  if (cham) { const don = await choDuyet(g); if (don.length) them(true, 'DON_MOI', don.length + (don.every(d => !d.Loai) ? ' người mới' : don.every(d => d.Loai) ? ' người cũ' : ' form') + ' chờ duyệt', ke(don.map(d => (d.Loai ? d.Nguoi.t + ' ' + require('./form_cu').VIEC[d.Loai].toLowerCase() : d.STT + '. ' + d.Ingame)), 2), 'Duyệt', 'DuyetMoi', { soLuong: don.length, moi: don.filter(d => !d.Loai).length }); const it = await demItDi(g); if (it.n) them(false, 'IT_DI', it.n + ' người ít đi hoạt động', it.lau ? it.lau + ' người từ ' + it.roi + ' tuần liền' : 'Nên nhắc sớm', 'Xem', 'ItDi', { soLuong: it.n }); }

  if (luong) {
    const on = logic.bat(cfg.Tinh_Luong), tuan = n => ({ week: W[n].sheet });
    if (!khoa[1] && coCham) them(true, 'CHUA_CHOT', 'Chưa chốt ' + (on ? 'lương ' : 'công ') + khoang(W[1]), 'Đã hết tuần, rà soát rồi chốt', 'Rà soát', 'Luong', Object.assign({ tab: 'luong' }, tuan(1)));
    const roster = await dbio.layRoster(g), con = {}; roster.forEach(r => { if (r.Status !== 'LEFT') con[Number(r.STT)] = r; });
    [2, 1, 0].forEach(n => {
      if (!khoa[n] || !(chot[n].payroll || {}).on) return;
      const da = chot[n].Da_Phat_STT || {}, no = (chot[n].payroll.rows || []).filter(r => r.tongKim > 0 && con[r.stt] && !da[String(r.stt)]);
      if (no.length) them(true, 'CHUA_PHAT', no.length + ' người chưa phát lương', 'Còn ' + so(no.reduce((a, r) => a + Number(r.tongKim), 0)) + ' kim, ' + khoang(W[n]), 'Phát', 'Luong', Object.assign({ tab: 'phatluong', soLuong: no.length }, tuan(n)));
    });
    if (on) {
      for (const n of [1, 0]) if (!khoa[n]) {
        const kim = (await layKimTuan(g, W[n].sheet)).filter(k => k.Active !== false);
        choChia(kim).filter(c => c.cho > 0).forEach(c => them(true, 'CHUA_CHIA', c.ten + ' còn ' + so(c.cho) + ' kim chưa chia', 'Chia trước khi chốt ' + khoang(W[n]), 'Chia', 'Luong', Object.assign({ tab: 'thuong' }, tuan(n))));
      }
      const sd = await require('./san_dau').tomTat(g, roster).catch(() => null), S = o => Object.assign({ tab: 'daugia', san: true, week: W[0].sheet }, o); // san dau
      if (sd && sd.cho.length) them(true, 'SAN_CHO', sd.cho.length + ' món đấu giá chờ xác nhận', 'Còn thu ' + so(sd.cho.reduce((a, m) => a + m.kim, 0)) + ' kim: ' + ke(Array.from(new Set(sd.cho.map(m => m.ai))), 3), 'Xác nhận', 'Luong', S({ soLuong: sd.cho.length }));
      if (sd) sd.rui = sd.rui.filter(r => r.k !== 'MK'); if (sd && sd.rui.length) them(true, 'SAN_RUI', sd.rui.length + ' điều cần kiểm tra ở Sàn đấu', sd.rui[0].ten + ': ' + sd.rui[0].t, 'Kiểm tra', 'Luong', S({ soLuong: sd.rui.length }));
      const no = (await doc('kim', 'chua nhan', col('kim').where('Da_Nhan', '==', false), { col: 'kim', loc: k => k.Da_Nhan === false, gop: true })).filter(k => k.Active !== false && k.Nguon === 'DAU_GIA'), theo = {};
      no.forEach(k => { (theo[k.Week_Sheet] = theo[k.Week_Sheet] || []).push(k); });
      Object.keys(theo).sort((a, b) => logic.tuanTuTen(a, 'END').start < logic.tuanTuTen(b, 'END').start ? -1 : 1).forEach(s => {
        const L = theo[s], ai = Array.from(new Set(L.map(k => k.Nguoi_Mua || '?')));
        them(false, 'CHUA_NHAN', 'Còn ' + so(L.reduce((a, k) => a + Number(k.Tong_Goc), 0)) + ' kim đấu giá chưa nhận', ke(ai, 2) + ', ' + khoang(logic.tuanTuTen(s, 'END')), 'Xem', 'Luong', { tab: 'daugia', week: s, soLuong: L.length });
      });
      const han = new Date(Date.now() - TON_LAU * 864e5).toISOString(), ton = (await doc('kim', 'hang_ton', col('hang_ton').where('Active', '==', true), { col: 'hang_ton', loc: k => k.Active === true })).filter(k => String(k.Created_At || '9') < han), gia = ton.reduce((a, k) => a + (Number(k.Gia) || 0), 0);
      if (ton.length) them(false, 'TON_LAU', ton.length + ' món tồn hơn 2 tuần', gia ? 'Dự kiến ' + so(gia) + ' kim' : ke(ton.map(k => k.Vat_Pham), 2), 'Xem', 'Luong', { tab: 'daugia', week: W[0].sheet, soLuong: ton.length });
    }
    for (const n of [1, 0]) {
      const loi = (await doc('khac', 'tin loi ' + W[n].sheet, col('tin_log').where('Week_Sheet', '==', W[n].sheet).where('Ok', '==', false), { col: 'tin_log', loc: x => x.Week_Sheet === W[n].sheet && x.Ok === false })).filter(x => (con[Number(x.STT)] || {}).Zalo_Chat_ID);
      if (loi.length) them(false, 'TIN_LOI', loi.length + ' tin Zalo gửi lỗi', khoang(W[n]).replace(/^t/, 'T'), 'Gửi lại', 'Luong', Object.assign({ tab: 'luong', soLuong: loi.length }, tuan(n)));
    }
    const mem = Object.values(con), chua = mem.filter(r => !r.Zalo_Chat_ID).length;
    if (chua && chua < mem.length) them(false, 'CHUA_NOI_ZALO', chua + ' thành viên chưa nối Zalo', 'Chưa nhận được phiếu lương', 'Xem', 'ThanhVien', { soLuong: chua }); // bang chua ai noi = khong dung bot, khong nhac
  }
  const bac = ['DUYET_TEN', 'DON_MOI', 'SAN_RUI', 'SAN_CHO', 'CHUA_CHAM', 'CHUA_CHIA', 'CHUA_CHOT', 'CHUA_PHAT'];
  return ds.sort((a, c) => (c.gap - a.gap) || (a.gap ? bac.indexOf(a.loai) - bac.indexOf(c.loai) : 0));
}

/** guild: bang dang chon, chi bao viec cua bang do. Bo trong = moi bang (ban app cu) */
async function nhacViec(u, guild) {
  const bang = (await dbio.bangGan()).filter(b => b.active !== false && (!guild || b.id === guild));
  const ds = await Promise.all(bang.map(async b => {
    const cap = await auth.capCua(u, b.id); if (!cap.length) return [];
    try { return await viecCuaBang(b, cap); } catch (e) { console.error('[nhacViec] ' + b.id + ' ' + (e && e.stack || e)); return []; } // 1 bang loi khong lam mat viec cua bang khac
  }));
  const list = [].concat(...ds);
  if (u.chu) try { // sap het muc mien phi trong ngay: chi bao tai khoan chu
    const m = await require('./tai_nguyen').mucHomNay(), doc = m.d / m.doc >= m.g / m.ghi, p = Math.max(m.d / m.doc, m.g / m.ghi), gio = require('./tai_nguyen').gioTinhLai();
    if (p >= .8) bang.forEach(b => list.unshift({ guild: b.id, bang: b.ten || b.id, gap: true, loai: 'TAI_NGUYEN', noiDung: p >= 1 ? 'Đã vượt mức miễn phí hôm nay' : 'Sắp hết mức miễn phí hôm nay', phu: 'Đã ' + (doc ? 'đọc ' + so(m.d) + ' / ' + so(m.doc) : 'ghi ' + so(m.g) + ' / ' + so(m.ghi)) + ', tính lại lúc ' + gio + ':00', nut: 'Xem', toi: 'TaiNguyen', soLuong: 1 }));
  } catch (e) { console.error('[nhacViec] tai nguyen', e && e.message); }
  try { list.unshift(...await require('./thuong_mai').viec(u, bang)); } catch (e) { console.error('[nhacViec] thuong mai', e && e.message); }
  return { ok: true, list };
}

module.exports = { nhacViec, viecCuaBang };
