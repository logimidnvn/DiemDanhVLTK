// Cai dat cau_hinh cua 1 bang: cong thuc luong (Cach_Chia va cac cong tac bat/tat),
// va thu tu ten trong anh cham cong Discord (Thu_Tu_Ten_Anh). Doc/ghi doc 'guilds/{g}/cau_hinh/config'.
'use strict';
const dbio = require('./db');

const CACH_CHIA_HOP_LE = ['TONG', 'THEO_LOAI'];
const THU_TU_TEN_HOP_LE = ['INGAME_ZALO', 'ZALO_INGAME'];
const KHOA_BAT_TAT = ['Tinh_Luong', 'Bonus_Multiply_By_Factor', 'Chi_Tiet_Nhan_He_So', 'Thuong_Tru_Quy'];

/** Xem cong thuc dang dung cua 1 bang (man hinh cai dat, moi nguoi tu cap TINH_LUONG tro len deu xem duoc). q: { guild } */
async function xemCongThuc(q) {
  const cfg = await dbio.cauHinh(q.guild);
  return { ok: true, Cach_Chia: cfg.Cach_Chia || 'TONG' };
}

/** Doi cong thuc chia luong (Cach_Chia). Khong doi cac tuan da chot (da dong bang trong tuan_chot). q: { guild, Cach_Chia } */
async function doiCongThuc(q) {
  const cc = String(q.Cach_Chia || '');
  if (CACH_CHIA_HOP_LE.indexOf(cc) < 0) throw new Error('Cách chia lương không hợp lệ: ' + cc);
  await dbio.datCauHinh(q.guild, 'Cach_Chia', cc);
  return { ok: true };
}

/** Sua 1 hoac nhieu cai dat lien quan luong cung luc (chi tai khoan CHU). q: { guild, Cach_Chia?, Tinh_Luong?, Bonus_Multiply_By_Factor?, Chi_Tiet_Nhan_He_So?, Thuong_Tru_Quy? } */
async function caiLuong(q) {
  const patch = {};
  if (q.Cach_Chia !== undefined) {
    if (CACH_CHIA_HOP_LE.indexOf(q.Cach_Chia) < 0) throw new Error('Cách chia lương không hợp lệ: ' + q.Cach_Chia);
    patch.Cach_Chia = q.Cach_Chia;
  }
  KHOA_BAT_TAT.forEach(k => { if (q[k] !== undefined) patch[k] = !!q[k]; });
  if (!Object.keys(patch).length) throw new Error('Không có gì để sửa');
  for (const k of Object.keys(patch)) await dbio.datCauHinh(q.guild, k, patch[k]);
  return { ok: true };
}

/** Xem thu tu ten dang dung trong anh cham cong Discord. q: { guild } */
async function xemThuTuAnh(q) {
  const cfg = await dbio.cauHinh(q.guild);
  return { ok: true, Thu_Tu_Ten_Anh: cfg.Thu_Tu_Ten_Anh || 'INGAME_ZALO' };
}

/** Doi thu tu ten dung khi doc anh cham cong Discord. q: { guild, Thu_Tu_Ten_Anh } */
async function doiThuTuAnh(q) {
  const v = String(q.Thu_Tu_Ten_Anh || '');
  if (THU_TU_TEN_HOP_LE.indexOf(v) < 0) throw new Error('Thứ tự tên không hợp lệ: ' + v);
  await dbio.datCauHinh(q.guild, 'Thu_Tu_Ten_Anh', v);
  return { ok: true };
}

module.exports = { xemCongThuc, doiCongThuc, caiLuong, xemThuTuAnh, doiThuTuAnh };
