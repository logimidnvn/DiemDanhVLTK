// Lop doc/ghi Firestore - thay the cho doc()/them()/sua() cua Sheets trong Code.gs goc.
// Schema: guilds/{guildId}/thanh_vien/{stt}, /lich_hoat_dong/{eventId}, /cham_cong/{logId}
'use strict';
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const nho = require('./nho_dem');

function db() { return getFirestore(); }

/** Doc toan bo roster cua 1 bang, tra ve dang giong doc(ss,'Roster_Mapping') cu */
async function layRoster(guildId) {
  const snap = await nho.doc(guildId, 'khac', 'thanh_vien', () => db().collection('guilds').doc(guildId).collection('thanh_vien').get(), { col: 'thanh_vien', loc: () => true, gop: true });
  return snap.docs.map(d => Object.assign({ STT: Number(d.id) }, d.data()));
}

/** Doc 1 hoat dong (Event_Schedule cu) */
async function layHoatDong(guildId, eventId) {
  const d = await db().collection('guilds').doc(guildId).collection('lich_hoat_dong').doc(eventId).get();
  return d.exists ? Object.assign({ Event_ID: eventId }, d.data()) : null;
}

/** Thay toan bo cong cua 1 buoi bang danh sach moi trong DUNG 1 lan ghi: mat mang giua chung thi giu nguyen cong cu, khong bao gio mat ca hai */
async function thayChamCong(guildId, eventId, date, rows, by, week) {
  const col = db().collection('guilds').doc(guildId).collection('cham_cong'), luc = new Date().toISOString();
  await require('./khoa_tuan').ghiTuan(guildId, week, 'Tuần ' + week + ' đã chốt lương, không thể sửa công', async t => {
    const snap = await t.get(col.where('Event_ID', '==', eventId).where('Date', '==', date).where('Status', 'in', ['OK', 'NEED_REVIEW']));
    snap.docs.forEach(d => t.update(d.ref, { Status: d.data().Status === 'OK' ? 'VOID' : 'REJECTED', Reviewed_By: by, Reviewed_At: luc }));
    rows.forEach(r => t.set(col.doc(), r));
  });
}

/** Danh sach toan bo bang (active + an), doc tu collection 'guilds' (giong moiBang() cu doc tu PropertiesService) */
async function moiBang() {
  const snap = await db().collection('guilds').get();
  return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
}
async function dsBangActive() { return (await moiBang()).filter(b => b.active !== false).map(b => b.id); }
/** Danh sach bang dung de kiem tra quyen va loc: nho 1 phut trong RAM (gan nhu khong bao gio doi). Quyen cua tung tai khoan van doc truc tiep */
let bangNho = null;
function bangGan() { if (!bangNho || Date.now() - bangNho.luc > 6e4) { const x = { luc: Date.now(), p: moiBang() }; bangNho = x; x.p.catch(() => { if (bangNho === x) bangNho = null; }); } return bangNho.p; }

/** Vua ghi thang vao doc bang (thuong_mai.js): lan sau doc lai */
const quenBang = () => { bangNho = null; };
/** Tao moi 1 bang (doc 'guilds/{id}'), ghi de toan bo neu da ton tai - dung luc tao, kiem tra trung o lop logic */
async function ghiBang(id, data) {
  bangNho = null;
  await db().collection('guilds').doc(id).set(data, { merge: false });
}
/** Sua 1 phan du lieu bang (ten, active, ...) */
async function suaBang(id, patch) {
  bangNho = null;
  await db().collection('guilds').doc(id).set(patch, { merge: true });
}

/** Chep cau_hinh (config) + lich_hoat_dong tu 1 bang nguon sang bang dich moi tao (dung khi tao bang + saoChepTu) */
async function chepCauHinhVaLich(guildNguon, guildDich) {
  const cfg = await db().collection('guilds').doc(guildNguon).collection('cau_hinh').doc('config').get();
  if (cfg.exists) await db().collection('guilds').doc(guildDich).collection('cau_hinh').doc('config').set(cfg.data(), { merge: true });
  const form = await db().collection('guilds').doc(guildNguon).collection('cau_hinh').doc('form').get(); // noi dung form nguoi moi
  if (form.exists) await db().collection('guilds').doc(guildDich).collection('cau_hinh').doc('form').set({ Cau: form.data().Cau || [] }, { merge: true });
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
  return nho.motLan('cfg ' + guildId, async () => { const d = await db().collection('guilds').doc(guildId).collection('cau_hinh').doc('config').get(); return d.exists ? d.data() : {}; });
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
/** Doi STT a thanh b cho moi du lieu cua nguoi do (cong, kim, tin da gui, mon da mua, so da chot). hoanDoi = true: nguoi dang giu b chuyen ve a.
 * thanhVien: [[stt, du lieu | null]] ghi cung luc (null = xoa). Doc het truoc roi moi ghi, nen 2 nguoi khong bao gio bi don vao 1 so. */
async function doiSTT(guildId, a, b, hoanDoi, thanhVien) {
  a = Number(a); b = Number(b);
  const G = db().collection('guilds').doc(guildId), moi = s => (Number(s) === a ? b : hoanDoi && Number(s) === b ? a : null), viec = new Map();
  const dat = (d, p) => { const x = viec.get(d.ref.path) || { ref: d.ref, p: {} }; Object.assign(x.p, p); viec.set(d.ref.path, x); };
  for (const [ten, cot] of [['cham_cong', 'STT'], ['kim', 'STT'], ['kim', 'Mua_STT'], ['phat_luong', 'STT'], ['tin_log', 'STT']]) for (const s of hoanDoi ? [a, b] : [a]) {
    (await G.collection(ten).where(cot, '==', s).get()).docs.forEach(d => dat(d, { [cot]: moi(s) }));
  }
  // Thuong chia deu (CHIA) giu danh sach STT bo tick va tick them: cung phai di theo nguoi
  (await G.collection('kim').where('Loai', '==', 'CHIA').get()).docs.forEach(d => {
    const x = d.data(), p = {}; ['Bo', 'Them'].forEach(c => { const ds = x[c] || []; if (ds.some(s => moi(s) != null)) p[c] = ds.map(s => (moi(s) == null ? Number(s) : moi(s))); });
    if (Object.keys(p).length) dat(d, p);
  });
  const khoa = o => { const r = {}; Object.keys(o || {}).forEach(k => { const m = moi(k); r[m == null ? k : m] = o[k]; }); return r; };
  (await G.collection('tuan_chot').get()).docs.forEach(d => { // so da chot di theo nguoi, so kim giu nguyen
    if (d.data().Status !== 'LOCKED' && d.data().Dang_Chot && Date.now() - Date.parse(d.data().Dang_Chot) < 9e4) throw new Error('Đang chốt lương, thử lại sau ít giây'); // so dang tinh do, doi STT luc nay la lech nguoi
    const x = d.data(), P = x.payroll, p = {}, co = o => o && (o[a] !== undefined || (hoanDoi && o[b] !== undefined));
    if (co(x.Da_Phat_STT)) p.Da_Phat_STT = khoa(x.Da_Phat_STT);
    if (co(x.Di)) p.Di = khoa(x.Di); // so buoi di (it_di.js)
    if (P && ((P.rows || []).some(r => moi(r.stt) != null) || (P.kim || []).some(k => moi(k.STT) != null || moi(k.Mua_STT) != null) || co(P.heSoStt))) p.payroll = Object.assign({}, P, {
      rows: (P.rows || []).map(r => (moi(r.stt) == null ? r : Object.assign({}, r, { stt: moi(r.stt) }))).sort((m, n) => m.stt - n.stt),
      kim: (P.kim || []).map(k => Object.assign({}, k, moi(k.STT) == null ? {} : { STT: moi(k.STT) }, moi(k.Mua_STT) == null ? {} : { Mua_STT: moi(k.Mua_STT) }))
    }, P.heSoStt ? { heSoStt: khoa(P.heSoStt) } : {});
    if (Object.keys(p).length) dat(d, p);
  });
  const ds = Array.from(viec.values()), KHOI = 400;
  for (let i = 0; i === 0 || i < ds.length; i += KHOI) {
    const batch = db().batch();
    if (!i) (thanhVien || []).forEach(([s, d]) => { const r = G.collection('thanh_vien').doc(String(s)); if (d) batch.set(r, d); else batch.delete(r); });
    ds.slice(i, i + KHOI).forEach(x => batch.update(x.ref, x.p));
    await batch.commit();
  }
}

/** STT nay sang nguoi khac: nguoi cu cung toan bo cong, luong cu chuyen sang so luu tru tu 1001 tro len, nguoi moi bat dau trang */
async function thayNguoi(guildId, stt, roster, cu, moi) {
  const luu = Math.max(1000, ...roster.map(r => Number(r.STT))) + 1, X = Object.assign({}, cu, { STT_Cu: stt, Status: 'LEFT' }); delete X.STT; if (!X.Roi_Luc || cu.Status !== 'LEFT') X.Roi_Luc = new Date().toISOString();
  await doiSTT(guildId, stt, luu, false, [[luu, X], [stt, moi]]); return luu;
}

/** Toan bo lich hoat dong cua 1 bang (giong layRoster nhung doc lich_hoat_dong) */
async function layLichHoatDong(guildId) {
  const snap = await nho.doc(guildId, 'khac', 'lich_hoat_dong', () => db().collection('guilds').doc(guildId).collection('lich_hoat_dong').get(), { col: 'lich_hoat_dong', loc: () => true, gop: true });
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
  const logic = require('./logic_thuan'), w = /^\d{6}_Lương$/.test(String(week)) && logic.tuanCua('20' + week.slice(4, 6) + '-' + week.slice(2, 4) + '-' + week.slice(0, 2), 'END'), ngay = w && w.sheet === week ? Array.from({ length: 7 }, (_, i) => logic.congNgay(w.start, i)) : [];
  const hoi = () => db().collection('guilds').doc(guildId).collection('cham_cong').where('Week_Sheet', '==', week).where('Status', 'in', ['OK', 'NEED_REVIEW']).get();
  const snap = ngay.length ? await nho.doc(guildId, ['chamall'].concat(ngay.map(d => 'cham_' + d)), 'cham_cong ' + week, hoi, { col: 'cham_cong', loc: r => r.Week_Sheet === week && (r.Status === 'OK' || r.Status === 'NEED_REVIEW'), gop: true, lau: true }) : await hoi();
  const da = new Set(); // 1 nguoi 1 buoi chi 1 cong, du co lo ghi 2 dong
  return snap.docs.map(d => Object.assign({ _id: d.id }, d.data())).filter(r => { if (r.Status !== 'OK') return true; const k = r.Event_ID + '@' + r.Date + '@' + r.STT; if (da.has(k)) return false; da.add(k); return true; });
}
/** Doc / ghi trang thai chot cua 1 tuan: guilds/{g}/tuan_chot/{week} */
async function layTuanChot(guildId, week) {
  return nho.motLan('chot ' + guildId + ' ' + week, async () => { const d = await db().collection('guilds').doc(guildId).collection('tuan_chot').doc(week).get(); return d.exists ? d.data() : null; });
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

module.exports = { db, layRoster, layHoatDong, thayChamCong, FieldValue, moiBang, bangGan, quenBang, dsBangActive, ghiBang, suaBang, chepCauHinhVaLich, layUser, ghiUser, layTatCaUser, cauHinh, datCauHinh, ghiThanhVien, suaThanhVien, xoaThanhVien, xoaCaCollection, doiSTT, thayNguoi, layLichHoatDong, demChamCongOK, demChoDuyet, layChamCongTuan, layTuanChot, ghiTuanChot, layMauTin, ghiMauTin, xoaMauTinDoc, coChuNaoChua };
