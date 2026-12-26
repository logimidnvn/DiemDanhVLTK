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
  if (cho) return { ok: false, code: 'CON_CHO_DUYET', message: 'Còn ' + cho + ' dòng chờ duyệt (NEED_REVIEW), duyệt xong mới chốt được' };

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

module.exports = { cotTrong, daKhoaTuan, chotLuong, tickPhat, xemDaChot };
