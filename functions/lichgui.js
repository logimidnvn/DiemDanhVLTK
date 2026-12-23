// CRUD lich gui tin Zalo tu dong hang tuan (collection "lich_gui"). Viec gui that theo lich do ham
// scheduled "guiTinTheoLich" trong index.js dam nhiem, chay dinh ky va doi chieu voi cac dong o day.
'use strict';
const dbio = require('./db');

const LOAI_HOP_LE = ['CONG4', 'CONG7', 'LUONG'];
const THU_HOP_LE = [2, 3, 4, 5, 6, 7, 8];

/** q: { guild } */
async function dsLichGui(q) {
  const snap = await dbio.db().collection('guilds').doc(q.guild).collection('lich_gui').get();
  const list = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (a.Thu - b.Thu) || String(a.Gio).localeCompare(String(b.Gio)));
  return { ok: true, list };
}

/** Them moi (khong truyen id) hoac sua (truyen id) 1 lich gui. q: { guild, id?, loai, thu, gio, active } */
async function luuLichGui(q) {
  const loai = String(q.loai || '');
  if (LOAI_HOP_LE.indexOf(loai) < 0) throw new Error('Loại tin không hợp lệ');
  const thu = Number(q.thu);
  if (THU_HOP_LE.indexOf(thu) < 0) throw new Error('Thứ không hợp lệ');
  if (!/^\d{1,2}:\d{2}$/.test(String(q.gio || ''))) throw new Error('Giờ không hợp lệ');
  const data = { Loai: loai, Thu: thu, Gio: String(q.gio), Active: q.active !== false };
  const col = dbio.db().collection('guilds').doc(q.guild).collection('lich_gui');
  if (q.id) {
    const snap = await col.doc(String(q.id)).get();
    if (!snap.exists) throw new Error('Không tìm thấy lịch gửi này');
    await col.doc(String(q.id)).set(data, { merge: true });
    return { ok: true, id: q.id };
  }
  const ref = await col.add(data);
  return { ok: true, id: ref.id };
}

/** Bat/tat 1 lich gui. q: { guild, id, active } */
async function tatLichGui(q) {
  await dbio.db().collection('guilds').doc(q.guild).collection('lich_gui').doc(String(q.id)).set({ Active: !!q.active }, { merge: true });
  return { ok: true };
}

/** Xoa han 1 lich gui. q: { guild, id } */
async function xoaLichGui(q) {
  await dbio.db().collection('guilds').doc(q.guild).collection('lich_gui').doc(String(q.id)).delete();
  return { ok: true };
}

module.exports = { dsLichGui, luuLichGui, tatLichGui, xoaLichGui };
