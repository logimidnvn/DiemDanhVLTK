// Lop doc/ghi Firestore - thay the cho doc()/them()/sua() cua Sheets trong Code.gs goc.
// Schema: guilds/{guildId}/thanh_vien/{stt}, /lich_hoat_dong/{eventId}, /cham_cong/{logId}
'use strict';
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const nho = require('./nho_dem');

function db() { return getFirestore(); }

/** Doc toan bo roster cua 1 bang, tra ve dang giong doc(ss,'Roster_Mapping') cu */
async function layRoster(guildId) {
  const snap = await nho.doc(guildId, 'khac', 'thanh_vien', () => db().collection('guilds').doc(guildId).collection('thanh_vien').get());
  return snap.docs.map(d => Object.assign({ STT: Number(d.id) }, d.data()));
}

/** Doc 1 hoat dong (Event_Schedule cu) */
async function layHoatDong(guildId, eventId) {
  const d = await db().collection('guilds').doc(guildId).collection('lich_hoat_dong').doc(eventId).get();
  return d.exists ? Object.assign({ Event_ID: eventId }, d.data()) : null;
}

/** Thay toan bo cong cua 1 buoi bang danh sach moi trong DUNG 1 lan ghi: mat mang giua chung thi giu nguyen cong cu, khong bao gio mat ca hai */
async function thayChamCong(guildId, eventId, date, rows, by) {
  const col = db().collection('guilds').doc(guildId).collection('cham_cong');
  const snap = await col.where('Event_ID', '==', eventId).where('Date', '==', date).where('Status', 'in', ['OK', 'NEED_REVIEW']).get();
  const batch = db().batch(), luc = new Date().toISOString();
  snap.docs.forEach(d => batch.update(d.ref, { Status: d.data().Status === 'OK' ? 'VOID' : 'REJECTED', Reviewed_By: by, Reviewed_At: luc }));
  rows.forEach(r => batch.set(col.doc(), r));
  if (snap.size || rows.length) await batch.commit();
}

/** Vo hieu cac dong cham_cong cu cung Event_ID + Date, status OK/NEED_REVIEW -> VOID/REJECTED */
async function voHieuChamCongCu(guildId, eventId, date, by) {
  const col = db().collection('guilds').doc(guildId).collection('cham_cong');
  const snap = await col.where('Event_ID', '==', eventId).where('Date', '==', date)
    .where('Status', 'in', ['OK', 'NEED_REVIEW']).get();
  const batch = db().batch();
  snap.docs.forEach(d => {
    const old = d.data();
    batch.update(d.ref, { Status: old.Status === 'OK' ? 'VOID' : 'REJECTED', Reviewed_By: by, Reviewed_At: new Date().toISOString() });
  });
  if (snap.size) await batch.commit();
  return snap.size;
}

/** Ghi nhieu dong cham_cong moi cung luc (batch, giong sua() da toi uu truoc do) */
async function ghiChamCong(guildId, rows) {
  const col = db().collection('guilds').doc(guildId).collection('cham_cong');
  const batch = db().batch();
  rows.forEach(r => batch.set(col.doc(), r));
  if (rows.length) await batch.commit();
}

/** Danh sach toan bo bang (active + an), doc tu collection 'guilds' (giong moiBang() cu doc tu PropertiesService) */
async function moiBang() {
  const snap = await db().collection('guilds').get();
  return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
}
async function dsBangActive() { return (await moiBang()).filter(b => b.active !== false).map(b => b.id); }

/** Tao moi 1 bang (doc 'guilds/{id}'), ghi de toan bo neu da ton tai - dung luc tao, kiem tra trung o lop logic */
async function ghiBang(id, data) {
  await db().collection('guilds').doc(id).set(data, { merge: false });
}
/** Sua 1 phan du lieu bang (ten, active, ...) */
async function suaBang(id, patch) {
  await db().collection('guilds').doc(id).set(patch, { merge: true });
}

/** Chep cau_hinh (config) + lich_hoat_dong tu 1 bang nguon sang bang dich moi tao (dung khi tao bang + saoChepTu) */
async function chepCauHinhVaLich(guildNguon, guildDich) {
  const cfg = await db().collection('guilds').doc(guildNguon).collection('cau_hinh').doc('config').get();
  if (cfg.exists) await db().collection('guilds').doc(guildDich).collection('cau_hinh').doc('config').set(cfg.data(), { merge: true });
  const lichSnap = await db().collection('guilds').doc(guildNguon).collection('lich_hoat_dong').get();
  if (!lichSnap.size) return;
  const batch = db().batch();
  lichSnap.docs.filter(d => d.data().An !== true).forEach(d => batch.set(db().collection('guilds').doc(guildDich).collection('lich_hoat_dong').doc(d.id), Object.assign(d.data(), { Tu_Ngay: null, Tat_Tu: null })));
  await batch.commit();
}

/** User theo id (username), doc 'users/{id}' */
async function layUser(id) {
  const d = await db().collection('users').doc(id).get();
  return d.exists ? Object.assign({ id: id }, d.data()) : null;
}
async function ghiUser(u) {
  const { id } = u, rest = Object.assign({}, u); delete rest.id;
  await db().collection('users').doc(id).set(rest, { merge: false });
}
/** Toan bo tai khoan trong he thong (dung cho man hinh Quan ly tai khoan) */
async function layTatCaUser() {
  const snap = await db().collection('users').get();
  return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
}

/** Cau hinh bang (Guild_Config cu), doc 'guilds/{id}/cau_hinh/config' - 1 doc duy nhat chua moi key */
async function cauHinh(guildId) {
  const d = await db().collection('guilds').doc(guildId).collection('cau_hinh').doc('config').get();
  return d.exists ? d.data() : {};
}
async function datCauHinh(guildId, k, v) {
  await db().collection('guilds').doc(guildId).collection('cau_hinh').doc('config').set({ [k]: v }, { merge: true });
}

/** Ghi/xoa 1 thanh vien (doc id = STT, dang chuoi) */
async function ghiThanhVien(guildId, stt, data) {
  await db().collection('guilds').doc(guildId).collection('thanh_vien').doc(String(stt)).set(data, { merge: false });
}
async function suaThanhVien(guildId, stt, patch) {
  await db().collection('guilds').doc(guildId).collection('thanh_vien').doc(String(stt)).set(patch, { merge: true });
}
async function xoaThanhVien(guildId, stt) {
  await db().collection('guilds').doc(guildId).collection('thanh_vien').doc(String(stt)).delete();
}
/** Xoa toan bo collection con (dung cho xoaDanhSach) - Firestore khong co "xoa ca bang" 1 lenh, phai xoa tung doc */
async function xoaCaCollection(guildId, ten) {
  const snap = await db().collection('guilds').doc(guildId).collection(ten).get();
  const batch = db().batch();
  snap.docs.forEach(d => batch.delete(d.ref));
  if (snap.size) await batch.commit();
  return snap.size;
}
/** Cap nhat 1 field STT trong moi doc cua 1 collection con khop dieu kien (dung khi doi STT) */
async function doiSttTrongCollection(guildId, ten, sttCu, sttMoi) {
  const col = db().collection('guilds').doc(guildId).collection(ten);
  const snap = await col.where('STT', '==', sttCu).get();
  const batch = db().batch();
  snap.docs.forEach(d => batch.update(d.ref, { STT: sttMoi }));
  if (snap.size) await batch.commit();
  return snap.size;
}

/** Toan bo lich hoat dong cua 1 bang (giong layRoster nhung doc lich_hoat_dong) */
async function layLichHoatDong(guildId) {
  const snap = await nho.doc(guildId, 'khac', 'lich_hoat_dong', () => db().collection('guilds').doc(guildId).collection('lich_hoat_dong').get());
  return snap.docs.map(d => Object.assign({ Event_ID: d.id }, d.data()));
}
/** Dem so dong cham_cong Status=OK khop Event_ID+Date */
async function demChamCongOK(guildId, eventId, date) {
  const snap = await db().collection('guilds').doc(guildId).collection('cham_cong')
    .where('Event_ID', '==', eventId).where('Date', '==', date).where('Status', '==', 'OK').get();
  return snap.size;
}
/** So dong Status=NEED_REVIEW trong 1 tuan */
async function demChoDuyet(guildId, week) {
  const snap = await db().collection('guilds').doc(guildId).collection('cham_cong')
    .where('Week_Sheet', '==', week).where('Status', '==', 'NEED_REVIEW').get();
  return snap.size;
}
/** Toan bo dong cham_cong con hieu luc (OK + NEED_REVIEW) cua 1 tuan, kem id doc (dung cho man hinh Xem/Duyet) */
async function layChamCongTuan(guildId, week) {
  const snap = await nho.doc(guildId, 'cham', 'cham_cong ' + week, () => db().collection('guilds').doc(guildId).collection('cham_cong')
    .where('Week_Sheet', '==', week).where('Status', 'in', ['OK', 'NEED_REVIEW']).get());
  return snap.docs.map(d => Object.assign({ _id: d.id }, d.data()));
}
/** Doc / ghi trang thai chot cua 1 tuan: guilds/{g}/tuan_chot/{week} */
async function layTuanChot(guildId, week) {
  const d = await db().collection('guilds').doc(guildId).collection('tuan_chot').doc(week).get();
  return d.exists ? d.data() : null;
}
async function ghiTuanChot(guildId, week, data) {
  await db().collection('guilds').doc(guildId).collection('tuan_chot').doc(week).set(data, { merge: true });
}

/** Mau tin nhan (Zalo): guilds/{g}/mau_tin/{id} */
async function layMauTin(guildId) {
  const snap = await db().collection('guilds').doc(guildId).collection('mau_tin').get();
  return snap.docs.map(d => Object.assign({ ID: d.id }, d.data()));
}
async function ghiMauTin(guildId, id, data) {
  await db().collection('guilds').doc(guildId).collection('mau_tin').doc(id).set(data, { merge: true });
}
async function xoaMauTinDoc(guildId, id) {
  await db().collection('guilds').doc(guildId).collection('mau_tin').doc(id).delete();
}

/** Da co tai khoan CHU nao chua (dung de khoa khoiTaoChu sau lan dau) */
async function coChuNaoChua() {
  const snap = await db().collection('users').where('chu', '==', true).limit(1).get();
  return !snap.empty;
}

module.exports = { db, layRoster, layHoatDong, voHieuChamCongCu, thayChamCong, ghiChamCong, FieldValue, moiBang, dsBangActive, ghiBang, suaBang, chepCauHinhVaLich, layUser, ghiUser, layTatCaUser, cauHinh, datCauHinh, ghiThanhVien, suaThanhVien, xoaThanhVien, xoaCaCollection, doiSttTrongCollection, layLichHoatDong, demChamCongOK, demChoDuyet, layChamCongTuan, layTuanChot, ghiTuanChot, layMauTin, ghiMauTin, xoaMauTinDoc, coChuNaoChua };
