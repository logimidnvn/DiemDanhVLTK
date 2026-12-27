// Port cua phan "Doi chieu & chot luong" trong Code.gs, thiet ke lai cho Firestore.
// Khac voi ban goc: khong co doiChieu/docLuong (doi chieu Sheets vs JS) vi he thong moi
// chi co 1 nguon tinh luong duy nhat (tinhLuong() trong logic_thuan.js, da kiem chung 54/54 ca).
// "Chot" = dong bang ket qua tinhLuong() cua 1 tuan vao guilds/{g}/tuan_chot/{week} va khoa khong cho sua cong tuan do nua.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const { xemLuongTuan } = require('./luong');
const { hienTuan } = require('./lich_tuan');
const khoaTuan = require('./khoa_tuan');

/** Hoat dong da den gio dien ra trong tuan ma chua ai co cong - dau hieu quen gui anh/cham cong */
async function cotTrong(guildId, week, cham) { // cham: cac dong cong cua tuan neu da doc san
  const w = logic.tuanTuTen(week, 'END');
  const events = (await dbio.layLichHoatDong(guildId)).filter(e => logic.bat(e.Active) && hienTuan(e, w.start));
  const out = [];
  for (const e of events) {
    const date = logic.congNgay(w.start, Number(e.Thu) - 2);
    if (logic.giay(date, e.Gio) > Date.now()) continue; // chua den gio thi bo qua
    const n = cham ? cham.some(r => r.Status === 'OK' && r.Event_ID === e.Event_ID && r.Date === date) : await dbio.demChamCongOK(guildId, e.Event_ID, date);
    if (!n) out.push(logic.tenThu(e.Thu) + ' ' + date.slice(8) + '/' + date.slice(5, 7) + ' ' + e.Gio + ' ' + e.Ten_Hoat_Dong);
  }
  return out;
}

/** Da khoa chua (tuan_chot ton tai voi Status=LOCKED) */
async function daKhoaTuan(guildId, week) {
  const t = await dbio.layTuanChot(guildId, week);
  return !!(t && t.Status === 'LOCKED');
}

/** Chot luong 1 tuan. q: {guild, week, xacNhanTrong?}. by: ten nguoi chot. */
async function chotLuong(q, by) {
  const giu = await khoaTuan.giuCho(q.guild, q.week);
  if (giu === 'LOCKED') return { ok: true, already: true };
  if (giu) return { ok: false, code: 'DANG_CHOT', message: 'Có người đang chốt lương tuần này, chờ vài giây rồi mở lại' };
  let xong = false;
  try { const r = await chotKhiDaGiu(q, by); xong = r.ok; return r; } finally { if (!xong) await khoaTuan.nhaCho(q.guild, q.week); }
}
async function chotKhiDaGiu(q, by) {
  const cho = await dbio.demChoDuyet(q.guild, q.week);
  if (cho) return { ok: false, code: 'CON_CHO_DUYET', message: 'Còn ' + cho + ' tên cần chọn ở Kiểm tra tên, chọn xong mới chốt được' };

  const trong = await cotTrong(q.guild, q.week);
  if (trong.length && !q.xacNhanTrong) return { ok: false, code: 'CHUA_CHAM_DU', message: 'Chưa có công nào cho: ' + trong.join(', '), list: trong };

  const w = logic.tuanTuTen(q.week, 'END');
  if (by !== 'Long' && Date.now() < logic.giay(logic.congNgay(w.start, 5), '23:00')) {
    return { ok: false, code: 'CHUA_DEN_GIO', message: 'Chỉ chốt được từ 23:00 thứ 7 tuần này, tránh bấm nhầm chốt sớm' };
  }

  const ketQua = await xemLuongTuan(q.guild, q.week);
  if (q.canPhat != null && ketQua.on && Math.abs(Number(q.canPhat) - ketQua.tong.canPhat) > 0.01) return { ok: false, code: 'SO_DOI', message: 'Số liệu vừa đổi trong lúc bạn xem, kiểm tra lại rồi chốt' };
  await dbio.ghiTuanChot(q.guild, q.week, {
    Status: 'LOCKED', Locked_By: by, Locked_At: new Date().toISOString(),
    payroll: ketQua, Da_Phat: false, Dang_Chot: null
  });
  const sau = await dbio.layTuanChot(q.guild, q.week);
  return { ok: true, phieuCho: !!(sau && sau.Phieu_Cho), coLuong: !!ketQua.on, luongDu: (ketQua.tong || {}).luongDu, canPhat: (ketQua.tong || {}).canPhat };
  // Ghi chu: gui thong bao Zalo (guiKhiDu/guiHangCho trong ban goc) chua port - can Zalo OA API credentials, de sau.
}

/** Tick/bo tick da phat luong theo tung STT cho 1 tuan da chot (port cua tickPhat cu - frontend goi theo danh sach STT).
 * q: { guild, week, stts: [so,...], daPhat: true|false } */
async function tickPhat(q) {
  const t = await dbio.layTuanChot(q.guild, q.week);
  if (!t || t.Status !== 'LOCKED') throw new Error('Tuần chưa chốt lương');
  const stts = Array.from(new Set((q.stts || []).map(Number))).filter(n => Number.isFinite(n));
  if (!stts.length) throw new Error('Chưa chọn thành viên nào');
  const map = {}; // chi ghi nguoi vua tick (Firestore tu gop vao danh sach cu): 2 nguoi tick cung luc khong de len nhau
  stts.forEach(stt => { map[String(stt)] = !!q.daPhat; });
  await dbio.ghiTuanChot(q.guild, q.week, { Da_Phat_STT: map });
  return { ok: true };
}

/** Xem ket qua da chot cua 1 tuan (du lieu dong bang, khong tinh lai). daPhat = da phat du het ca roster dang hoat dong chua. */
async function xemDaChot(guildId, week) {
  const t = await dbio.layTuanChot(guildId, week);
  if (!t || t.Status !== 'LOCKED') return { ok: false, code: 'CHUA_CHOT' };
  const map = t.Da_Phat_STT || {};
  const roster = (await dbio.layRoster(guildId)).filter(r => r.Status !== 'LEFT');
  const daPhat = roster.length > 0 && roster.every(r => map[String(r.STT)]);
  return Object.assign({ ok: true }, t.payroll, { daPhatSTT: map, daPhat, lockedBy: t.Locked_By, lockedAt: t.Locked_At });
}

/* ----- Gop them kim cho tuan DA CHOT (chi tai khoan chu) -----
 * Khong mo khoa tuan: cong, he so, chi, thuong trong so da chot giu nguyen, chi them 1 khoan THU roi chia lai theo cong.
 * Ban chot cu luu nguyen o guilds/{g}/chot_cu/{week}_{luc}. Chi dung cho cach tinh gop, va khi chua ai duoc danh dau da nhan luong. */
function gopVao(p, kim, khoan) {
  if (!p || !p.on || p.theoLoai) throw new Error('Chỉ góp thêm được ở bang tính lương gộp');
  if (!(p.sumCong > 0)) throw new Error('Tuần này chưa có công để chia');
  const conLai = logic.tron(p.tong.conLai + kim, 2);
  const rows = p.rows.map(r => { const luong = conLai > 0 ? logic.xuong2(r.tong * conLai / p.sumCong) : 0; return Object.assign({}, r, { luong, tongKim: logic.lamTronKim(luong + r.kimRieng) }); });
  const cong = k => rows.reduce((a, r) => a + r[k], 0);
  return Object.assign({}, p, { rows, quyChung: logic.tron((p.quyChung || 0) + kim, 2), kim: (p.kim || []).concat(khoan || []),
    tong: Object.assign({}, p.tong, { thu: logic.tron(p.tong.thu + kim, 2), conLai, donGia: conLai > 0 ? conLai / p.sumCong : 0, luongDu: logic.tron(conLai - cong('luong'), 2), canPhat: logic.tron(cong('tongKim'), 2) }) });
}
function soGop(q, u) {
  if (!u.chu) throw new Error('Chỉ tài khoản chủ góp thêm được vào tuần đã chốt');
  const kim = logic.soNhap(q.soKim); if (!(kim > 0 && kim <= 1e6)) throw new Error('Số kim phải lớn hơn 0'); return kim;
}
function sanGop(t) {
  if (!t || t.Status !== 'LOCKED' || !t.payroll) throw new Error('Tuần này chưa chốt lương, thêm ở + Thu khác');
  if (Object.values(t.Da_Phat_STT || {}).some(Boolean)) throw new Error('Đã có người nhận lương tuần này, bỏ đánh dấu ở mục Phát rồi mới góp thêm được');
}
/** Xem truoc, khong ghi gi. q: { guild, week, soKim } */
async function xemGopChot(q, u) {
  const kim = soGop(q, u), t = await dbio.layTuanChot(q.guild, q.week); sanGop(t); const m = gopVao(t.payroll, kim), cu = {}; t.payroll.rows.forEach(r => { cu[r.stt] = r.tongKim; });
  return { ok: true, kim, cu: t.payroll.tong, moi: m.tong, list: m.rows.map(r => ({ stt: r.stt, cu: cu[r.stt], moi: r.tongKim })) };
}
/** Ghi that. q: { guild, week, soKim, ghiChu, maLenh, cu: tong luong dang chot, moi: tong luong moi da xem truoc } */
async function gopChot(q, u) {
  const kim = soGop(q, u), lenh = String(q.maLenh || '').slice(0, 40), ten = String(q.ghiChu || '').trim().slice(0, 100); if (!lenh || !ten) throw new Error('Thiếu tên khoản góp');
  const G = dbio.db().collection('guilds').doc(q.guild), ref = G.collection('tuan_chot').doc(String(q.week)), k = G.collection('kim').doc(), luc = new Date().toISOString(), by = u.ten || u.id;
  return dbio.db().runTransaction(async t => {
    const s = await t.get(ref), d = s.exists ? s.data() : null; sanGop(d); if ((d.Gop || []).some(g => g.lenh === lenh)) return { ok: true, daCo: true, canPhat: d.payroll.tong.canPhat };
    const khoan = { Week_Sheet: String(q.week), Loai: 'THU', Quy: 'CHUNG', So_Kim: kim, Ghi_Chu: ten, Active: true, Bo_Sung: true, By: by, Created_At: luc };
    const m = gopVao(d.payroll, kim, [Object.assign({ Kim_ID: k.id, _id: k.id }, khoan)]);
    if (Number(q.cu) !== d.payroll.tong.canPhat || Number(q.moi) !== m.tong.canPhat) throw new Error('Số liệu vừa đổi, xem lại rồi góp');
    t.set(G.collection('chot_cu').doc(q.week + '_' + luc.replace(/[:.]/g, '-')), { week: String(q.week), luc, by, payroll: d.payroll });
    t.set(k, khoan); t.update(ref, { payroll: m, Gop: (d.Gop || []).concat({ lenh, kim, ten, by, luc }) });
    return { ok: true, kim, cu: d.payroll.tong.canPhat, canPhat: m.tong.canPhat };
  });
}

module.exports = { gopVao, xemGopChot, gopChot, cotTrong, daKhoaTuan, chotLuong, tickPhat, xemDaChot };
