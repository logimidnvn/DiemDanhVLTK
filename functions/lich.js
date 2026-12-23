// Them/sua 1 hoat dong trong lich_hoat_dong cua 1 bang (port cua themLich/suaLich trong Code.gs).
// Lich la nguon du lieu cho man hinh Cham cong va Luong (xem trangchu.xem()).
'use strict';
const dbio = require('./db');

const THU_HOP_LE = [2, 3, 4, 5, 6, 7, 8];

function gioHopLe(g) { return /^\d{1,2}:\d{2}$/.test(String(g || '')); }

/** q: { guild, event: { Thu, Gio, Ten_Hoat_Dong, Loai } } */
async function themLich(q) {
  const e = q.event || {};
  const thu = Number(e.Thu);
  if (THU_HOP_LE.indexOf(thu) < 0) throw new Error('Thứ không hợp lệ');
  if (!gioHopLe(e.Gio)) throw new Error('Giờ không hợp lệ');
  const ten = String(e.Ten_Hoat_Dong || '').trim();
  if (!ten) throw new Error('Thiếu tên hoạt động');
  const loai = String(e.Loai || '').trim();
  const ref = await dbio.db().collection('guilds').doc(q.guild).collection('lich_hoat_dong').add({
    Thu: thu, Gio: String(e.Gio), Ten_Hoat_Dong: ten, Loai_Cong: loai, Active: true
  });
  return { ok: true, eventId: ref.id };
}

/** q: { guild, eventId, gio?, ten?, loai?, active? } - chi sua cac truong duoc truyen vao */
async function suaLich(q) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('lich_hoat_dong').doc(String(q.eventId));
  const snap = await ref.get();
  if (!snap.exists) throw new Error('Không tìm thấy hoạt động này');
  const patch = {};
  if (q.gio !== undefined) { if (!gioHopLe(q.gio)) throw new Error('Giờ không hợp lệ'); patch.Gio = String(q.gio); }
  if (q.ten !== undefined) { const t = String(q.ten).trim(); if (!t) throw new Error('Thiếu tên hoạt động'); patch.Ten_Hoat_Dong = t; }
  if (q.loai !== undefined) patch.Loai_Cong = String(q.loai || '').trim();
  if (q.active !== undefined) patch.Active = !!q.active;
  if (!Object.keys(patch).length) throw new Error('Không có gì để sửa');
  await ref.set(patch, { merge: true });
  return { ok: true };
}

module.exports = { themLich, suaLich };
