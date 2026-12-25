// CRUD lich gui tin Zalo tu dong hang tuan (collection "lich_gui"). Viec gui that theo lich do ham
// scheduled "guiTinTheoLich" trong index.js dam nhiem, chay dinh ky va doi chieu voi cac dong o day.
'use strict';
const dbio = require('./db');
const logic = require('./logic_thuan');

const LOAI_HOP_LE = ['CONG4', 'CONG7', 'LUONG'];
const THU_HOP_LE = [2, 3, 4, 5, 6, 7, 8];

/** Cac thu cua 1 lich: ban moi luu DS_Thu (nhieu thu), ban cu chi co Thu */
const dsThu = l => (Array.isArray(l.DS_Thu) && l.DS_Thu.length ? l.DS_Thu : [l.Thu]).map(Number).filter(t => THU_HOP_LE.indexOf(t) >= 0);

/** Lich nao phai gui ngay bay gio: da toi gio va chua qua TRE phut. Bo hen gio goi 15 phut 1 lan, phut le nao cung khong bi sot, qua nua dem van tinh dung ngay.
 * vn: Date da cong 7 gio (doc bang getUTC*). Tra ve { ngay, week } hoac null neu chua toi gio / da gui. */
const TRE = 30;
function toiGio(l, vn) {
  const [gh, gm] = String(l.Gio || '').split(':').map(Number); if (!l.Active || !Number.isFinite(gh) || !Number.isFinite(gm)) return null;
  const phut = vn.getUTCHours() * 60 + vn.getUTCMinutes(), nay = vn.toISOString().slice(0, 10);
  for (const lui of [0, 1]) {
    const tre = phut + lui * 1440 - (gh * 60 + gm); if (tre < 0 || tre >= TRE) continue;
    const ngay = logic.congNgay(nay, -lui), week = logic.tuanCua(ngay, 'END').sheet; if (dsThu(l).indexOf(logic.thuCua(ngay)) < 0) continue;
    if (l.Last_Sent_Day === ngay || (!l.Last_Sent_Day && l.Last_Sent_Week === week)) return null;
    return { ngay, week };
  }
  return null;
}

/** q: { guild } */
async function dsLichGui(q) {
  const snap = await dbio.db().collection('guilds').doc(q.guild).collection('lich_gui').get();
  const list = snap.docs.map(d => { const l = d.data(); return { id: d.id, loai: l.Loai, ten: logic.TEN_TIN[l.Loai] || l.Loai, thu: dsThu(l), gio: l.Gio, active: l.Active !== false }; })
    .sort((a, b) => (a.thu[0] - b.thu[0]) || String(a.gio).localeCompare(String(b.gio)));
  return { ok: true, list };
}

/** Them moi (khong truyen id) hoac sua (truyen id) 1 lich gui. q: { guild, id?, loai, thu, gio, active } */
async function luuLichGui(q) {
  const loai = String(q.loai || '');
  if (LOAI_HOP_LE.indexOf(loai) < 0) throw new Error('Loại tin không hợp lệ');
  const thu = Array.from(new Set([].concat(q.thu == null ? [] : q.thu).map(Number))).sort((a, b) => a - b);
  if (!thu.length) throw new Error('Chọn ít nhất 1 thứ');
  if (thu.some(t => THU_HOP_LE.indexOf(t) < 0)) throw new Error('Thứ không hợp lệ');
  if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(String(q.gio || ''))) throw new Error('Giờ không hợp lệ');
  const data = { Loai: loai, Thu: thu[0], DS_Thu: thu, Gio: String(q.gio), Active: q.active !== false };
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

module.exports = { toiGio, dsThu, dsLichGui, luuLichGui, tatLichGui, xoaLichGui };
