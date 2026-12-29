// Man hinh chinh cua frontend cu: 'xem' (1 tuan hien tai, theo ngay dang xem) va 'xemThang' (tong ket thang).
// Day la 2 action duoc goi o MOI lan mo app (taiX() trong index.html), nen rat quan trong port dung dinh dang.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');
const { xemLuongTuan } = require('./luong');
const { hienTuan } = require('./lich_tuan');
const { tienPhat, nguon } = require('./dau_gia');
const { layKimTuan } = require('./luong');
const { dsKiem } = require('./kiem_ten');
const { phanBangChu, caiHoan } = require('./hoan_kim');

/** Xem du lieu 1 tuan (ca cot/rows cham cong lan so lieu luong) de ve man hinh Cham cong + Luong. q: { guild, date } */
async function xem(guildId, date, u) {
  const week = logic.tuanCua(date, 'END');
  const [lich, chamRows, chot, roster] = await Promise.all([
    dbio.layLichHoatDong(guildId),
    dbio.layChamCongTuan(guildId, week.sheet),
    dbio.layTuanChot(guildId, week.sheet),
    dbio.layRoster(guildId)
  ]);
  const daChot = !!(chot && chot.Status === 'LOCKED');

  // Lich cua dung tuan nay; khung da bo van hien neu tuan nay co nguoi cham, de cong khong bien mat khoi bang
  const coCham = new Set(chamRows.map(r => r.Event_ID)), events = lich.filter(e => hienTuan(e, week.start) || coCham.has(e.Event_ID));

  // Cot = tung o "Event_ID@ngay" cho 7 ngay cua tuan, voi moi hoat dong lich vao dung thu do (ca dang tat, de giu cot lich su)
  // evLoai di kem cot, cung chi muc, de FE to mau theo loai cong cua tung hoat dong (vd c-PLD, c-CTC...)
  const cot = [], evLoai = [];
  for (let i = 0; i < 7; i++) {
    const d = logic.congNgay(week.start, i), thu = logic.thuCua(d);
    events.filter(e => Number(e.Thu) === thu).forEach(e => { cot.push(e.Event_ID + '@' + d); evLoai.push(e.Loai_Cong || ''); });
  }

  const bySTT = {};
  chamRows.filter(r => r.Status === 'OK').forEach(r => {
    const i = cot.indexOf(r.Event_ID + '@' + r.Date);
    if (i < 0) return;
    const a = bySTT[r.STT] = bySTT[r.STT] || Array(cot.length).fill(0);
    a[i] = (a[i] || 0) + 1;
  });

  // Tuan da chot -> dung so da dong bang trong tuan_chot; chua chot -> tinh truc tiep tu cham_cong hien tai.
  const payrollInfo = (daChot && chot && chot.payroll) ? chot.payroll : await xemLuongTuan(guildId, week.sheet);
  const phatMap = (chot && chot.Da_Phat_STT) || {};
  const payrollByStt = {}; (payrollInfo.rows || []).forEach(r => { payrollByStt[r.stt] = r; });
  // Nguoi chua co cong tuan nay khong co dong luong: tra ve so 0 day du, neu khong FE loi khi doc r.theoLoai
  const dongTrong = (stt, ros) => ({ goc: 0, heSo: (payrollInfo.heSoStt || {})[stt] || Number(ros.He_So) || 1, theoLoai: (payrollInfo.loai || []).map(() => 0),
    thuong: 0, bac: 0, quyDoi: 0, tong: 0, luong: 0, kimRieng: 0, tongKim: 0 });
  const rosterByStt = {}; roster.forEach(r => { rosterByStt[Number(r.STT)] = r; });

  // Hien tat ca thanh vien dang hoat dong (ke ca chua co cong nao tuan nay, vd vua them hang loat), cong them
  // ai da roi bang nhung van con cong tuan nay (giu lich su). Khong the chi lay Object.keys(bySTT) vi se an mat
  // nguoi moi them (chua duoc cham cong lan nao) khoi ca trang Cham cong lan Luong.
  const sttSet = new Set(Object.keys(bySTT).map(Number));
  roster.forEach(r => { if (r.Status !== 'LEFT') sttSet.add(Number(r.STT)); });
  const rowsOut = Array.from(sttSet).sort((a, b) => a - b).map(stt => {
    const ros = rosterByStt[stt] || {}, p = payrollByStt[stt] || dongTrong(stt, ros);
    const ten = ros.Ingame_Canonical || ('STT ' + stt);
    // zalo: ten Zalo de FE tim kiem; zaloLinked: da nap/kich hoat bot Zalo (co Zalo_User_ID) hay chua, de FE loc.
    return Object.assign({ ten, zalo: ros.Zalo_Name || '', zaloLinked: !!ros.Zalo_User_ID }, p, { stt, cham: bySTT[stt] || Array(cot.length).fill(0), daPhat: !!phatMap[stt] });
  });

  const review = chamRows.filter(r => r.Status === 'NEED_REVIEW')
    .map(r => ({ Log_ID: r._id, Event_ID: r.Event_ID, Date: r.Date, Raw_Text: r.Raw_Text, Reason: r.Reason, Suggest_STT: r.Suggest_STT }));

  const trong = daChot ? [] : await payroll.cotTrong(guildId, week.sheet, chamRows);

  // Tuan da chot: luong dung so dong bang, con kim da nhan hay chua thi theo hien tai
  const tien = payrollInfo.on ? tienPhat(daChot ? await layKimTuan(guildId, week.sheet) : payrollInfo.kim || [], (payrollInfo.tong || {}).canPhat || 0, payrollInfo) : null;
  const cfg = payrollInfo.on ? await dbio.cauHinh(guildId) : {}, bangChu = u && payrollInfo.on ? phanBangChu(cfg, u, payrollInfo) : null, ng = payrollInfo.on ? await nguon(guildId) : null; // chi tai khoan Bang chu cua bang nay moi nhan duoc
  return {
    ok: true, tien, bangChu, giai: ng ? ng.giai.map(x => ({ ma: x.ma, ten: x.ten, mau: x.mau || 0 })) : [], quyGiai: ng ? ng.quy : '', hoan: payrollInfo.hoan || [], chiaTrong: (!daChot && payrollInfo.chiaTrong) || [], hoanCai: caiHoan(cfg, week.start), giuPhieu: !!(chot && chot.Phieu_Cho), daChot, week, events, cot, evLoai,
    dsLoai: payrollInfo.dsLoai || [], loai: payrollInfo.loai || [],
    cachChia: payrollInfo.theoLoai ? 'THEO_LOAI' : 'TONG',
    tinhLuong: !!payrollInfo.on, coSheet: true,
    kim: payrollInfo.kim || [], quy: payrollInfo.quy || [], congLoai: payrollInfo.congLoai || [], trong,
    gia: payrollInfo.gia || [], tong: payrollInfo.tong || {}, sumCong: payrollInfo.sumCong || 0,
    rows: rowsOut, review, kiem: daChot ? { can: [], doi: [] } : dsKiem(chamRows, roster), images: []
  };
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
    const chot = await dbio.layTuanChot(guildId, w.sheet), daChot = !!(chot && chot.Status === 'LOCKED');
    const pl = daChot ? chot.payroll : await xemLuongTuan(guildId, w.sheet);
    const list = (pl && pl.rows) || [];
    const cong = pl ? pl.sumCong || 0 : 0, kim = pl ? (pl.tong || {}).canPhat || 0 : 0;
    tongCong += cong; tongKim += kim;
    list.forEach(r => {
      congTheoStt[r.stt] = (congTheoStt[r.stt] || 0) + (r.goc || 0);
      kimTheoStt[r.stt] = (kimTheoStt[r.stt] || 0) + (r.tongKim || 0);
    });
    tuan.push({ start: w.start, end: w.end, co: list.length > 0, cong, nguoi: list.filter(r => r.goc > 0).length, daChot, kim: theoDoiKim ? kim : 0, loi: false });
  }

  const list = Object.keys(congTheoStt).map(Number).sort((a, b) => a - b)
    .map(stt => ({ stt, ten: tenCua[stt] || '', cong: congTheoStt[stt], kim: kimTheoStt[stt] || 0 }));

  return { ok: true, thang, cong: tongCong, kim: theoDoiKim ? tongKim : null, list, tuan };
}

module.exports = { xem, xemThang };
