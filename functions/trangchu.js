// Man hinh chinh cua frontend cu: 'xem' (1 tuan hien tai, theo ngay dang xem) va 'xemThang' (tong ket thang).
// Day la 2 action duoc goi o MOI lan mo app (taiX() trong index.html), nen rat quan trong port dung dinh dang.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');
const { xemLuongTuan } = require('./luong');

/** Xem du lieu 1 tuan (chua cot/rows cham cong) de ve man hinh Cham cong + Duyet. q: { guild, date } */
async function xem(guildId, date) {
  const week = logic.tuanCua(date, 'END');
  const [events, daChot, rows, chot] = await Promise.all([
    dbio.layLichHoatDong(guildId),
    payroll.daKhoaTuan(guildId, week.sheet),
    dbio.layChamCongTuan(guildId, week.sheet),
    dbio.layTuanChot(guildId, week.sheet)
  ]);

  // Cot = tung o "Event_ID@ngay" cho 7 ngay cua tuan, voi moi hoat dong lich vao dung thu do (ca dang tat, de giu cot lich su)
  const cot = [];
  for (let i = 0; i < 7; i++) {
    const d = logic.congNgay(week.start, i), thu = logic.thuCua(d);
    events.filter(e => Number(e.Thu) === thu).forEach(e => cot.push(e.Event_ID + '@' + d));
  }

  const bySTT = {};
  rows.filter(r => r.Status === 'OK').forEach(r => {
    const i = cot.indexOf(r.Event_ID + '@' + r.Date);
    if (i < 0) return;
    const a = bySTT[r.STT] = bySTT[r.STT] || Array(cot.length).fill(0);
    a[i] = (a[i] || 0) + 1;
  });
  const phatMap = (chot && chot.Da_Phat_STT) || {};
  const rowsOut = Object.keys(bySTT).map(Number).sort((a, b) => a - b)
    .map(stt => ({ stt, cham: bySTT[stt], daPhat: !!phatMap[stt] }));

  const review = rows.filter(r => r.Status === 'NEED_REVIEW')
    .map(r => ({ Log_ID: r._id, Event_ID: r.Event_ID, Date: r.Date, Raw_Text: r.Raw_Text, Reason: r.Reason, Suggest_STT: r.Suggest_STT }));

  return { ok: true, daChot, week, events, cot, rows: rowsOut, review, images: [] };
}

/** Tong ket thang: cong cac tuan co Chu nhat roi vao thang nay. q: { guild, thang } (thang dang 'YYYY-MM') */
async function xemThang(guildId, thang) {
  const [y, m] = thang.split('-').map(Number);
  const soNgay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const chuNhat = [];
  for (let d = 1; d <= soNgay; d++) {
    const ymd = thang + '-' + String(d).padStart(2, '0');
    if (logic.thuCua(ymd) === 8) chuNhat.push(ymd);
  }

  const [cfg, roster] = await Promise.all([dbio.cauHinh(guildId), dbio.layRoster(guildId)]);
  const theoDoiKim = logic.bat(cfg.Tinh_Luong);
  const tenCua = {}; roster.forEach(r => { tenCua[r.STT] = r.Ingame_Canonical; });

  let tongCong = 0, tongKim = 0;
  const congTheoStt = {}, kimTheoStt = {};
  const tuan = [];
  for (const ngayCN of chuNhat) {
    const w = logic.tuanCua(ngayCN, 'END');
    const daChot = await payroll.daKhoaTuan(guildId, w.sheet);
    const pl = daChot ? (await dbio.layTuanChot(guildId, w.sheet)).payroll : await xemLuongTuan(guildId, w.sheet);
    const list = (pl && pl.rows) || [];
    const cong = pl ? pl.sumCong || 0 : 0, kim = pl ? (pl.tong || {}).canPhat || 0 : 0;
    tongCong += cong; tongKim += kim;
    list.forEach(r => {
      congTheoStt[r.stt] = (congTheoStt[r.stt] || 0) + (r.goc || 0);
      kimTheoStt[r.stt] = (kimTheoStt[r.stt] || 0) + (r.tongKim || 0);
    });
    tuan.push({ start: w.start, end: w.end, co: list.length > 0, cong, nguoi: list.length, daChot, kim: theoDoiKim ? kim : 0, loi: false });
  }

  const list = Object.keys(congTheoStt).map(Number).sort((a, b) => a - b)
    .map(stt => ({ stt, ten: tenCua[stt] || '', cong: congTheoStt[stt], kim: kimTheoStt[stt] || 0 }));

  return { ok: true, thang, cong: tongCong, kim: theoDoiKim ? tongKim : null, list, tuan };
}

module.exports = { xem, xemThang };
