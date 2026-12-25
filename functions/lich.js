// Them/sua 1 hoat dong trong lich_hoat_dong cua 1 bang (port cua themLich/suaLich trong Code.gs).
// Lich la nguon du lieu cho man hinh Cham cong va Luong (xem trangchu.xem()).
'use strict';
const dbio = require('./db');
const { dauTuanNay, daAn, banVaAn } = require('./lich_tuan');
const caidat = require('./caidat');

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
  const tuNgay = (await col.limit(1).get()).empty ? null : dauTuanNay(); // lich dau tien cua bang: dung cho ca tuan cu de nhap bu
  const batch = dbio.db().batch();
  const refs = dsThu.map(thu => {
    const ref = col.doc();
    const data = { Thu: thu, Gio: String(e.Gio), Ten_Hoat_Dong: ten, Loai_Cong: loai, Active: true };
    if (nhomLap) data.Nhom_Lap = nhomLap;
    if (tuNgay) data.Tu_Ngay = tuNgay;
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
    if (r.Nhom_Lap || daAn(r)) return;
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
  if (q.active !== undefined) { patch.Active = !!q.active; patch.Tat_Tu = q.active ? null : dauTuanNay(); }
  if (!Object.keys(patch).length) throw new Error('Không có gì để sửa');
  await ref.set(patch, { merge: true });
  return { ok: true };
}

/** Bo 1 khung gio khoi lich ke tu tuan nay. KHONG xoa doc: chi danh dau An, vi luong.js can Loai_Cong cua no de tinh
 * cong da cham. q: { guild, eventId } */
async function xoaLich(q) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('lich_hoat_dong').doc(String(q.eventId));
  const snap = await ref.get();
  if (!snap.exists) throw new Error('Không tìm thấy hoạt động này');
  if (!daAn(snap.data())) await ref.set(banVaAn(), { merge: true });
  return { ok: true };
}

const gioChuan = g => { const p = String(g || '').split(':'); return p[0].padStart(2, '0') + ':' + (p[1] || ''); };
function gioThat(g) { return gioHopLe(g) && Number(g.split(':')[0]) < 24 && Number(g.split(':')[1]) < 60; }

/** Lich dang dung (khong gom khung da bo), xep theo loai. roi: khung gio thuoc loai khong con trong danh sach. q: { guild } */
async function xemLichTuan(q) {
  const [{ nhom }, ds, cfg] = await Promise.all([caidat.xemNhomPL(q), dbio.layLichHoatDong(q.guild), dbio.cauHinh(q.guild)]);
  const gon = e => ({ id: e.Event_ID, thu: Number(e.Thu), gio: gioChuan(e.Gio), ten: e.Ten_Hoat_Dong || '', bat: e.Active === true || String(e.Active).toUpperCase() === 'TRUE' });
  const con = ds.filter(e => !daAn(e)).sort((a, b) => Number(a.Thu) - Number(b.Thu) || gioChuan(a.Gio).localeCompare(gioChuan(b.Gio)));
  const co = new Set(nhom.map(n => n.ma));
  return {
    ok: true, nhom: nhom.map(n => Object.assign({}, n, { khung: con.filter(e => e.Loai_Cong === n.ma).map(gon) })),
    roi: con.filter(e => !co.has(e.Loai_Cong)).map(e => Object.assign(gon(e), { loai: e.Loai_Cong || '' })),
    giai: (cfg.Giai || []).filter(g => !g.an).map(g => ({ ma: g.ma, ten: g.ten, tl: Number(g.tl) }))
  };
}

/** Dem cong (OK) dang gan voi cac khung gio, de bao truoc khi bo. q: { guild, ids?: [...], ma?: 'PLD' } */
async function demCongLich(q) {
  let ids = (Array.isArray(q.ids) ? q.ids : []).map(String);
  if (q.ma) ids = (await dbio.layLichHoatDong(q.guild)).filter(e => e.Loai_Cong === String(q.ma)).map(e => e.Event_ID);
  ids = Array.from(new Set(ids)).filter(Boolean).slice(0, 200);
  const col = dbio.db().collection('guilds').doc(q.guild).collection('cham_cong');
  const so = await Promise.all(ids.map(id => col.where('Event_ID', '==', id).where('Status', '==', 'OK').count().get().then(r => r.data().count)));
  return { ok: true, cong: so.reduce((a, n) => a + n, 0) };
}

/** Luu 1 loai hoat dong kem gio rieng tung thu. Chi dung toi dung nhung khung duoc gui len: khung co id thi doi gio (giu nguyen
 * cong), khung khong id thi them moi, id trong bo thi an khoi lich. Khung nguoi khac vua them khong bi dung toi.
 * q: { guild, ma?: bo trong = loai moi, ten, khung: [{ id?, thu, gio }], bo?: [id,...] } */
async function luuLichTuan(q) {
  const khung = (Array.isArray(q.khung) ? q.khung : []).map(k => ({ id: k.id ? String(k.id) : '', thu: Number(k.thu), gio: gioChuan(k.gio) }));
  const bo = new Set((Array.isArray(q.bo) ? q.bo : []).map(String));
  if (khung.length > 100) throw new Error('Tối đa 100 khung giờ');
  khung.forEach(k => { if (THU_HOP_LE.indexOf(k.thu) < 0) throw new Error('Thứ không hợp lệ'); if (!gioThat(k.gio)) throw new Error('Giờ không hợp lệ'); });
  const ma0 = String(q.ma || '').trim(), tatCa = await dbio.layLichHoatDong(q.guild), theoId = {};
  tatCa.forEach(e => { theoId[e.Event_ID] = e; });
  khung.filter(k => k.id).map(k => k.id).concat(Array.from(bo)).forEach(id => {
    if (!theoId[id] || !ma0 || theoId[id].Loai_Cong !== ma0) throw new Error('Lịch vừa được người khác sửa, mở lại để xem bản mới');
  });
  const gui = new Set(khung.map(k => k.id).filter(Boolean));
  const conLai = tatCa.filter(e => ma0 && e.Loai_Cong === ma0 && !daAn(e) && !bo.has(e.Event_ID) && !gui.has(e.Event_ID)).map(e => ({ thu: Number(e.Thu), gio: gioChuan(e.Gio) }));
  const thay = {};
  conLai.concat(khung).forEach(k => { const x = k.thu + '@' + k.gio; if (thay[x]) throw new Error('Trùng giờ ' + k.gio + ' trong cùng một ngày'); thay[x] = 1; });

  // Ten loai: them moi hoac doi ten (kiem tra trung ten nam trong caidat)
  const nhomCu = (await caidat.xemNhomPL(q)).nhom.find(n => n.ma === ma0);
  if (ma0 && !nhomCu) throw new Error('Không có loại hoạt động này');
  const ten = String(q.ten || '').replace(/[|\s]+/g, ' ').trim().slice(0, 30);
  if (!ten) throw new Error('Thiếu tên hoạt động');
  const ma = ma0 || (await caidat.themNhomPL({ guild: q.guild, ten })).ma;
  if (ma0 && nhomCu.ten !== ten) await caidat.suaNhomPL({ guild: q.guild, ma, ten });

  const col = dbio.db().collection('guilds').doc(q.guild).collection('lich_hoat_dong'), batch = dbio.db().batch(), tuan = dauTuanNay();
  const patch = {}, them = (id, p) => { patch[id] = Object.assign(patch[id] || {}, p); };
  if (ma0 && nhomCu.ten !== ten) tatCa.filter(e => e.Loai_Cong === ma && e.Ten_Hoat_Dong === nhomCu.ten).forEach(e => them(e.Event_ID, { Ten_Hoat_Dong: ten }));
  khung.forEach(k => {
    if (k.id) {
      const e = theoId[k.id];
      if (Number(e.Thu) !== k.thu) throw new Error('Không đổi được thứ của khung giờ có sẵn');
      if (gioChuan(e.Gio) !== k.gio) them(k.id, { Gio: k.gio });
      if (daAn(e)) them(k.id, { An: false, An_Tu: null });
      return;
    }
    // Vua bo trong tuan nay roi them lai dung gio do: bat lai khung cu de noi lai voi cong da cham
    const cu = tatCa.find(e => e.Loai_Cong === ma && daAn(e) && e.An_Tu === tuan && Number(e.Thu) === k.thu && gioChuan(e.Gio) === k.gio);
    if (cu) return them(cu.Event_ID, { An: false, An_Tu: null, Active: true, Tat_Tu: null, Ten_Hoat_Dong: ten });
    const d = { Thu: k.thu, Gio: k.gio, Ten_Hoat_Dong: ten, Loai_Cong: ma, Active: true };
    if (tatCa.length) d.Tu_Ngay = tuan;
    batch.set(col.doc(), d);
  });
  bo.forEach(id => { if (!daAn(theoId[id])) them(id, banVaAn()); });
  Object.keys(patch).forEach(id => batch.set(col.doc(id), patch[id], { merge: true }));
  await batch.commit();
  return { ok: true, ma };
}

module.exports = { themLich, suaLich, gopLichCu, xoaLich, xemLichTuan, demCongLich, luuLichTuan };
