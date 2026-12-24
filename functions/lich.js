// Them/sua 1 hoat dong trong lich_hoat_dong cua 1 bang (port cua themLich/suaLich trong Code.gs).
// Lich la nguon du lieu cho man hinh Cham cong va Luong (xem trangchu.xem()).
'use strict';
const dbio = require('./db');

const THU_HOP_LE = [2, 3, 4, 5, 6, 7, 8];

function gioHopLe(g) { return /^\d{1,2}:\d{2}$/.test(String(g || '')); }

function maNhomMoi() { return 'G' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

/** q: { guild, event: { Thu, ThuList?, Gio, Ten_Hoat_Dong, Loai } }
 * ThuList (mang nhieu thu) neu co se dung thay Thu don: tao nhieu ban ghi lap lai, dung chung 1 Nhom_Lap de sau nay sua/xoa/gop ca nhom. */
async function themLich(q) {
  const e = q.event || {};
  if (!gioHopLe(e.Gio)) throw new Error('Giờ không hợp lệ');
  const ten = String(e.Ten_Hoat_Dong || '').trim();
  if (!ten) throw new Error('Thiếu tên hoạt động');
  const loai = String(e.Loai || '').trim();
  const dsThuTho = Array.isArray(e.ThuList) ? e.ThuList : [e.Thu];
  const dsThu = Array.from(new Set(dsThuTho.map(Number))).filter(t => THU_HOP_LE.indexOf(t) >= 0);
  if (!dsThu.length) throw new Error('Thứ không hợp lệ');
  const col = dbio.db().collection('guilds').doc(q.guild).collection('lich_hoat_dong');
  const nhomLap = dsThu.length > 1 ? maNhomMoi() : null;
  const batch = dbio.db().batch();
  const refs = dsThu.map(thu => {
    const ref = col.doc();
    const data = { Thu: thu, Gio: String(e.Gio), Ten_Hoat_Dong: ten, Loai_Cong: loai, Active: true };
    if (nhomLap) data.Nhom_Lap = nhomLap;
    batch.set(ref, data);
    return ref;
  });
  await batch.commit();
  return { ok: true, eventId: refs[0].id, eventIds: refs.map(r => r.id), nhomLap };
}

/** Gop cac hoat dong da tao rieng le tu truoc nhung trung Loai_Cong+Gio+Ten_Hoat_Dong thanh 1 nhom lap lai
 * (chi gan them field Nhom_Lap, khong doi/xoa gi khac - an toan, chay lai nhieu lan khong sao).
 * q: { guild } */
async function gopLichCu(q) {
  if (!q.guild) throw new Error('Thiếu guild');
  const col = dbio.db().collection('guilds').doc(q.guild).collection('lich_hoat_dong');
  const snap = await col.get();
  const nhom = {};
  snap.docs.forEach(d => {
    const r = d.data();
    if (r.Nhom_Lap) return;
    const key = (r.Loai_Cong || '') + '|' + (r.Gio || '') + '|' + (r.Ten_Hoat_Dong || '');
    (nhom[key] = nhom[key] || []).push(d.id);
  });
  const ketQua = [], allOps = [];
  Object.keys(nhom).forEach(key => {
    const ids = nhom[key];
    if (ids.length < 2) return;
    const [loai, gio, ten] = key.split('|');
    const nhomLap = maNhomMoi();
    ids.forEach(id => allOps.push(id));
    ketQua.push({ nhomLap, ten, gio, loai, soNgay: ids.length, _ids: ids });
  });
  for (const nk of ketQua) {
    const batch = dbio.db().batch();
    nk._ids.forEach(id => batch.set(col.doc(id), { Nhom_Lap: nk.nhomLap }, { merge: true }));
    await batch.commit();
    delete nk._ids;
  }
  return { ok: true, nhom: ketQua, soNhomMoi: ketQua.length };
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

/** Xoa han 1 hoat dong khoi lich (khong dung toi cham_cong, nen cong da cham cac ngay truoc KHONG mat). q: { guild, eventId } */
async function xoaLich(q) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('lich_hoat_dong').doc(String(q.eventId));
  const snap = await ref.get();
  if (!snap.exists) throw new Error('Không tìm thấy hoạt động này');
  await ref.delete();
  return { ok: true };
}

module.exports = { themLich, suaLich, gopLichCu, xoaLich };
