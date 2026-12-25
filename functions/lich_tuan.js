// Quy tac "hoat dong nay co nam trong lich cua tuan do khong". Lich khong bao gio bi xoa han: bo khung gio chi danh dau An,
// de cong da cham van biet thuoc loai nao va luong khong doi; tuan cu van giu dung so buoi cua luc do.
//   Tu_Ngay: thu 2 cua tuan bat dau co khung gio nay (trong = co tu dau)
//   An + An_Tu: da bo khoi lich ke tu tuan co thu 2 = An_Tu
//   Tat_Tu: dang tat (Active=false) ke tu tuan nay, cac tuan truoc van tinh la co
'use strict';
const logic = require('./logic_thuan');

/** Thu 2 cua tuan hien tai (gio Viet Nam) */
function dauTuanNay() { return logic.tuanCua(new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), 'END').start; }
const daAn = e => logic.bat(e.An);
/** Khung gio co mat trong lich cua tuan bat dau ngay start (ke ca dang tat) */
function hienTuan(e, start) {
  if (e.Tu_Ngay && String(e.Tu_Ngay) > start) return false;
  return !(daAn(e) && (!e.An_Tu || String(e.An_Tu) <= start));
}
/** Khung gio dang chay trong tuan do (khong tinh khung dang tat) */
function chayTuan(e, start) {
  return hienTuan(e, start) && (logic.bat(e.Active) || !!(e.Tat_Tu && String(e.Tat_Tu) > start));
}
function banVaAn() { return { An: true, An_Tu: dauTuanNay(), An_Luc: new Date().toISOString() }; }

module.exports = { dauTuanNay, daAn, hienTuan, chayTuan, banVaAn };
