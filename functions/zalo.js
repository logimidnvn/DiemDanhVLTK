// Zalo Bot API: nhan tin kich hoat (lien ket Zalo_User_ID/Zalo_Chat_ID voi 1 thanh vien qua Activation_Code)
// va gui thong bao tu do. Port tu xuLyTin()/guiThongBao()/dsThongBao() trong Code.gs.
//
// Khac voi ban goc (Apps Script):
//  - Apps Script dung CacheService (bo nho tam) de: (1) chong xu ly trung 1 tin nhan (msg_<id>),
//    (2) dem so lan go sai ma de khoa tam 1 gio (sai_<uid>). Ban Firestore nay dung 1 collection
//    rieng "_zalo_rl" (rate-limit) de 2 viec do, vi Cloud Functions khong co bo nho dung chung
//    giua cac lan goi (moi lan goi co the la 1 instance khac).
//  - RELAY_SECRET: Make goi sang ham HTTP zaloRelay (xem index.js) thay vi Apps Script tu polling
//    (hoiZalo) hay tu nhan webhook cua Zalo truc tiep - dung dung kien truc hien tai cua bang (Zalo -> Make -> backend).
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const { khopNguoi } = require('./players');
const donMoi = () => require('./form_moi'); // nap khi dung: form_moi cung can zalo.js

const ZALO_API = 'https://bot-api.zaloplatforms.com/bot';

function botToken() {
  const t = process.env.ZALO_BOT_TOKEN;
  if (!t) throw new Error('Chưa cấu hình ZALO_BOT_TOKEN');
  return t;
}

async function zaloGoi(method, body) {
  const r = await fetch(ZALO_API + botToken() + '/' + method, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {})
  });
  let j = {}; try { j = await r.json(); } catch (e) { /* khong phai JSON */ }
  return { http: r.status, ok: j.ok === true, body: j };
}

async function guiTinZalo(chatId, text) {
  return module.exports.zaloGoi('sendMessage', { chat_id: String(chatId), text: String(text).slice(0, 2000) });
}

const MA_TRONG_TIN = /(?:^|[^a-z0-9_])(\d{1,4}_[a-z0-9]{1,24}_[a-z0-9]{1,24}_\d{3})(?![a-z0-9_])/;

/** Firestore doc rieng cho rate-limit/chong trung, thay the CacheService cua Apps Script. TTL tu don gian hoa bang truong het_han. */
function rlDoc(key) { return dbio.db().collection('_zalo_rl').doc(key); }
async function daXuLy(msgId) {
  const ref = rlDoc('msg_' + msgId), snap = await ref.get();
  if (snap.exists) return true;
  await ref.set({ at: Date.now(), het_han: Date.now() + 21600000 });
  return false;
}
async function soLanSai(uid) {
  const snap = await rlDoc('sai_' + uid).get();
  if (!snap.exists) return 0;
  const d = snap.data();
  if (d.het_han && d.het_han < Date.now()) return 0;
  return d.n || 0;
}
async function tangSoLanSai(uid) {
  const ref = rlDoc('sai_' + uid), snap = await ref.get();
  const n = (snap.exists && snap.data().het_han > Date.now() ? snap.data().n || 0 : 0) + 1;
  await ref.set({ n, het_han: Date.now() + 3600000 });
}

const nguoiCua = g => dbio.db().collection('guilds').doc(g).collection('thanh_vien');
/** Doc dung nguoi can tim (1 luot doc), khong tai ca danh sach bang */
async function timCot(g, cot, v) { const s = await nguoiCua(g).where(cot, '==', v).get(); return s.docs.map(d => Object.assign({ STT: Number(d.id) }, d.data())).filter(r => r.Status !== 'LEFT'); }
/** Tim theo ma kich hoat o moi bang. Chi muc cua Activation_Code chi mo cho collectionGroup (firestore.indexes.json), tim trong tung bang se bi Firestore tu choi */
async function timMa(ma, bangs) {
  const s = await dbio.db().collectionGroup('thanh_vien').where('Activation_Code', '==', ma).get();
  for (const d of s.docs) { const b = bangs.find(x => x.id === d.ref.parent.parent.id), r = d.data(); if (b && r.Status !== 'LEFT') return { b, r: Object.assign({ STT: Number(d.id) }, r) }; }
  return null;
}
const dsBang = async () => (await dbio.moiBang()).filter(b => b.active !== false && b.ten);
const gon = ten => String(ten).replace(/\s*-\s*/g, ' ').trim();
const dongTen = r => 'STT ' + r.STT + ' - ' + r.Ingame_Canonical + (r.Zalo_Name ? ' - ' + r.Zalo_Name : '');
// Link khong kem tuan de mo ngay nao cung ra tuan hien tai
const tinXong = r => 'Đại hiệp đã kích hoạt Bot thành công, từ nay Chấm công & Lương bạn hãy xem tại trang này mỗi ngày:\n' + logic.LINK_APP + '#xem=' + r.Activation_Code + '\n\nNếu có sai sót hãy liên hệ Thư ký để kiểm tra.';
const tinMoi = bangs => { const t = bangs.filter(b => !/^test/i.test(b.ten)).map(b => gon(b.ten)); return 'Nhắn tên bang hoặc mã định danh của bạn để kích hoạt' + (t.length ? ', ví dụ:\n' + t.join('\n') : '.'); };

/** Tach ten bang o dau tin: "Thích S3", "thich - s3 8", "S3 longkiem". Phan con lai la nguoi can tim. Ten goi tat phai chi dung 1 bang */
function tachBang(text, bangs) {
  const w = text.trim().replace(/^bang\s+/i, '').split(/\s+/);
  for (let n = w.length; n > 0; n--) {
    const k = logic.khoa(w.slice(0, n).join('')); if (!k) continue;
    let ds = bangs.filter(b => logic.khoa(b.ten) === k || logic.khoa(b.id) === k);
    if (!ds.length) ds = bangs.filter(b => b.ten.split(/\s+-\s+/).some(p => logic.khoa(p) === k));
    if (ds.length === 1) return { bang: ds[0], con: w.slice(n).join(' ').replace(/^[-:,.\s]+/, '') };
  }
  return null;
}

async function dangNoi(uid, bangs) { const cu = []; for (const b of bangs) for (const x of await timCot(b.id, 'Zalo_User_ID', uid)) cu.push([b.id, x.STT]); return cu; }
/** Go moi lien ket cu cua Zalo nay (truoc khi noi vao nguoi vua duoc duyet) */
async function goNoiCu(uid) {
  const cu = await dangNoi(String(uid), await dsBang()); if (!cu.length) return;
  await nho.ghi(Array.from(new Set(cu.map(c => c[0]))), ['khac'], async () => { for (const [g, s] of cu) await dbio.suaThanhVien(g, s, { Zalo_User_ID: '', Zalo_Chat_ID: '', Activated_At: '' }); });
}

/** Noi Zalo nay voi 1 thanh vien, go lien ket cu neu co (moi Zalo chi giu 1 nguoi). Tra ve { st, tin } */
async function noi(bang, r, uid, cid, bangs) {
  if (r.Zalo_User_ID && String(r.Zalo_User_ID) !== uid) return { st: 'CO_CHU', tin: dongTen(r) + '\nNgười này đã được một tài khoản Zalo khác kích hoạt. Nếu đúng là bạn, nhắn thư ký để gỡ.' };
  if (r.Zalo_User_ID) return { st: 'DA_KICH_HOAT', tin: tinXong(r) };
  const cu = await dangNoi(uid, bangs);
  await nho.ghi(Array.from(new Set([bang.id].concat(cu.map(c => c[0])))), ['khac'], async () => {
    for (const [g, s] of cu) await dbio.suaThanhVien(g, s, { Zalo_User_ID: '', Zalo_Chat_ID: '', Activated_At: '' });
    await dbio.suaThanhVien(bang.id, r.STT, { Zalo_User_ID: uid, Zalo_Chat_ID: cid, Activated_At: new Date().toISOString() });
  });
  return { st: cu.length ? 'DINH_DANH_LAI' : 'KICH_HOAT', tin: tinXong(r) };
}

const DONG_Y = new Set(['ok', 'oke', 'okay', 'okie', 'dung', 'dungroi', 'phai', 'co', 'yes', 'u', 'uh', 'uhm', 'vang', 'da']);
/** Tin khong phai ma: nhan ten bang -> tu nhan ra theo ten Zalo -> khong ra thi hoi STT hoac ten ingame, dung thi nhan OK */
async function tuNhan(text, uid, cid, ten) {
  const ref = rlDoc('cho_' + uid), snap = await ref.get(), cho = snap.exists && snap.data().het_han > Date.now() ? snap.data() : null;
  const bangs = await dsBang(), nhoCho = o => ref.set(Object.assign({ het_han: Date.now() + 18e5 }, o)), xong = async kq => { await ref.delete(); return kq; };
  if (cho && cho.stt && DONG_Y.has(logic.khoa(text))) {
    const b = bangs.find(x => x.id === cho.g);
    if (b && cho.don) { const m = (await donMoi().timDonCho(b.id, { tu: String(cho.stt) })).find(x => x.id === cho.don); if (m) return xong(await donMoi().tamNoi(b, m, uid, cid)); }
    const d = b && !cho.don && await nguoiCua(b.id).doc(String(cho.stt)).get();
    if (d && d.exists && d.data().Status !== 'LEFT') return xong(await noi(b, Object.assign({ STT: cho.stt }, d.data()), uid, cid, bangs));
  }
  const t = tachBang(text, bangs), bang = t ? t.bang : cho && bangs.find(x => x.id === cho.g), tu = (t ? t.con : text).replace(/^stt\s*[:.]?\s*/i, '').slice(0, 80);
  if (!bang) { // chua biet bang nao: chi cach lam, toi da 3 lan moi gio de khong lam phien nguoi chi nhan tin choi
    if (await soLanSai('nhac_' + uid) >= 3) return { st: 'SAI_CU_PHAP' };
    await tangSoLanSai('nhac_' + uid);
    for (const b of bangs) { const r = (await timCot(b.id, 'Zalo_User_ID', uid))[0]; if (r) return { st: 'DA_KICH_HOAT', tin: tinXong(r) }; }
    return { st: 'SAI_CU_PHAP', tin: tinMoi(bangs) };
  }
  if (await soLanSai('tim_' + uid) >= 20) return { st: 'KHOA_TAM' };
  await tangSoLanSai('tim_' + uid);
  const hoiStt = 'Bạn nhắn STT hoặc tên ingame của mình nhé.';
  if (!tu) {
    const dang = (await timCot(bang.id, 'Zalo_User_ID', uid))[0]; if (dang) return xong(await noi(bang, dang, uid, cid, bangs));
    const ds = ten ? khopNguoi(await nho.trong(() => dbio.layRoster(bang.id)), ten, true).ra : [], trong = ds.filter(r => !r.Zalo_User_ID);
    const daTam = (await donMoi().timDonCho(bang.id, { uid }))[0]; if (daTam) return xong(await donMoi().tamNoi(bang, daTam, uid, cid));
    const don = ten ? (await donMoi().timDonCho(bang.id, { ten })).filter(d => !d.Zalo_User_ID) : []; if (don.length === 1 && !trong.length) return xong(await donMoi().tamNoi(bang, don[0], uid, cid)); // nguoi moi dang cho duyet
    if (ds.length === 1 && trong.length === 1 && !don.length) return xong(await noi(bang, ds[0], uid, cid, bangs));
    await nhoCho({ g: bang.id });
    const nhieu = ds.map(dongTen).concat(don.map(d => 'STT ' + d.STT + ' - ' + d.Ingame + ' - ' + d.Zalo + ' (chờ duyệt)'));
    if (nhieu.length > 1) return { st: 'HOI_STT', tin: 'Bang ' + bang.ten + ' có ' + nhieu.length + ' người tên Zalo "' + ten + '":\n' + nhieu.slice(0, 10).join('\n') + '\n\nBạn nhắn STT của mình nhé.' };
    return { st: 'HOI_STT', tin: (ds.length ? dongTen(ds[0]) + '\nNgười này đã được một tài khoản Zalo khác kích hoạt. Nếu đúng là bạn, nhắn thư ký để gỡ.\n\nNếu không phải, ' + hoiStt.charAt(0).toLowerCase() + hoiStt.slice(1) : 'Bang ' + bang.ten + ' chưa có ai tên Zalo là "' + (ten || 'của bạn') + '".\n\n' + hoiStt) };
  }
  const laSo = /^\d{1,4}$/.test(tu), d = laSo && await nguoiCua(bang.id).doc(String(Number(tu))).get();
  const mot = d && d.exists ? khopNguoi([Object.assign({ STT: Number(tu) }, d.data())], tu).ra : [], ds = mot.length ? mot : khopNguoi(await nho.trong(() => dbio.layRoster(bang.id)), tu).ra;
  if (ds.length === 1 && t) return xong(await noi(bang, ds[0], uid, cid, bangs)); // nhan du "ten bang + STT": noi luon
  if (ds.length === 1) {
    if (ds[0].Zalo_User_ID) { const kq = await noi(bang, ds[0], uid, cid, bangs); return kq.st === 'CO_CHU' ? kq : xong(kq); }
    await nhoCho({ g: bang.id, stt: ds[0].STT }); return { st: 'HOI_OK', tin: dongTen(ds[0]) + '\nBang: ' + bang.ten + '\n\nĐúng là bạn thì nhắn OK.\nSai thì nhắn lại STT hoặc tên ingame.' };
  }
  const don = ds.length ? [] : await donMoi().timDonCho(bang.id, { tu });
  if (don.length === 1) {
    if (t || don[0].Zalo_User_ID) return xong(await donMoi().tamNoi(bang, don[0], uid, cid));
    await nhoCho({ g: bang.id, stt: don[0].STT, don: don[0].id }); return { st: 'HOI_OK', tin: 'STT ' + don[0].STT + ' - ' + don[0].Ingame + ' - ' + don[0].Zalo + '\nBang: ' + bang.ten + ', đang chờ duyệt\n\nĐúng là bạn thì nhắn OK.\nSai thì nhắn lại STT hoặc tên ingame.' };
  }
  await nhoCho({ g: bang.id });
  return { st: 'HOI_STT', tin: ds.length ? 'Có ' + ds.length + ' người trùng tên này:\n' + ds.slice(0, 10).map(dongTen).join('\n') + '\n\nBạn nhắn STT của mình nhé.' : 'Không thấy "' + tu + '" trong bang ' + bang.ten + '.\n\n' + hoiStt };
}

/**
 * Xu ly 1 update tu Zalo (Make relay nguyen payload Zalo gui). Chi tra loi tin rieng, khong tra loi trong nhom.
 * Gui ma kich hoat, hoac nhan ten bang roi lam theo Bot (tuNhan). Tra ve ma trang thai de log.
 */
async function xuLyTin(up) {
  try { return await xuLy1(up); } catch (e) { // loi may chu: bao nguoi choi thay vi im lang
    console.error('[zalo] xu ly tin loi', e && (e.stack || e));
    try { await guiTinZalo(String(up.message.chat.id), 'Bot đang bận, bạn nhắn lại sau ít phút. Vẫn không được thì nhắn Thư ký.'); } catch (e2) { /* khong gui duoc thi thoi */ }
    return 'LOI';
  }
}
async function xuLy1(up) {
  const m = up && up.message;
  if (!m || up.event_name !== 'message.text.received' || !m.from || m.from.is_bot || !m.chat) return 'BO_QUA';
  if (String(m.chat.chat_type || '').toUpperCase() === 'GROUP') return 'BO_QUA';
  const goc = String(m.text || '').trim(), text = goc.toLowerCase(), uid = String(m.from.id), cid = String(m.chat.id);
  if (!goc) return 'BO_QUA';
  if (m.message_id != null && await daXuLy(m.message_id)) return 'LAP';

  if (/^\/?start$/.test(text)) { await guiTinZalo(cid, 'Chào bạn! Đây là Bot gửi công và lương của bang.\n\n' + tinMoi(await dsBang())); return 'HUONG_DAN'; }
  const khop = logic.RE_MA.test(text) ? text : (MA_TRONG_TIN.exec(text) || [])[1];
  if (!khop) { const kq = await tuNhan(goc.slice(0, 200), uid, cid, String(m.from.display_name || '').trim()); if (kq.tin) await guiTinZalo(cid, kq.tin); return kq.st; }

  if (await soLanSai(uid) >= 5) return 'KHOA_TAM';
  const bangs = await dsBang(), thay = await timMa(khop, bangs); let ket = thay && await noi(thay.b, thay.r, uid, cid, bangs);
  if (!thay) { const m = await donMoi().timDonTheoMa(khop, bangs); if (m) ket = await donMoi().tamNoi(m.b, m.d, uid, cid); } // nguoi moi dang cho duyet
  if (!ket || ket.st === 'CO_CHU') {
    await tangSoLanSai(uid);
    ket = { st: 'MA_SAI', tin: (ket ? ket.tin : 'Mã này chưa đúng.\n\n' + tinMoi(bangs)) + (await soLanSai(uid) >= 5 ? '\n\nBạn đã gửi sai nhiều lần, thử lại sau 1 giờ.' : '') };
  }
  await guiTinZalo(cid, ket.tin);
  return ket.st;
}

/** Gui thong bao tu do (khong lien quan cong/luong) cho ca bang hoac danh sach STT da chon. */
async function guiThongBao(q, by) {
  const nd = String(q.noiDung || '').trim();
  if (!nd) throw new Error('Thiếu nội dung thông báo');
  if (nd.length > 2000) throw new Error('Nội dung tối đa 2.000 ký tự');
  const loai = q.loai === 'CHON' ? 'CHON' : 'CA_BANG';
  const roster = await dbio.layRoster(q.guild);
  const noiZalo = roster.filter(r => r.Zalo_Chat_ID && r.Status !== 'LEFT');
  const chon = loai === 'CHON' ? new Set((q.stts || []).map(Number)) : null;
  const ds = chon ? noiZalo.filter(r => chon.has(Number(r.STT))) : noiZalo;
  if (!ds.length) return { ok: false, code: 'KHONG_CO_NGUOI_NHAN', message: 'Không có ai nhận được: chưa ai nối Zalo, hoặc chưa chọn người nào còn nối Zalo' };

  let gui = 0, loi = 0;
  for (const r of ds) {
    try { const res = await guiTinZalo(r.Zalo_Chat_ID, nd); if (res.ok) gui++; else loi++; }
    catch (e) { loi++; }
  }
  await dbio.db().collection('guilds').doc(q.guild).collection('thong_bao_log').add({
    Created_At: new Date().toISOString(), By: by || '', Noi_Dung: nd, Loai: loai,
    STT_Nhan: ds.map(r => r.STT).join(','), Tong_Nhan: ds.length, So_Gui: gui, So_Loi: loi
  });
  return { ok: true, tongNhan: ds.length, gui, loi };
}

/** Lich su thong bao tu do da gui, moi nhat truoc, toi da 50 dong. */
async function dsThongBao(q) {
  const snap = await dbio.db().collection('guilds').doc(q.guild).collection('thong_bao_log')
    .orderBy('Created_At', 'desc').limit(50).get();
  return { ok: true, list: snap.docs.map(d => { const x = d.data(); return { id: d.id, luc: x.Created_At, by: x.By, noiDung: x.Noi_Dung, loai: x.Loai, tongNhan: Number(x.Tong_Nhan) || 0, gui: Number(x.So_Gui) || 0, loi: Number(x.So_Loi) || 0 }; }) };
}

module.exports = { goNoiCu, zaloGoi, guiTinZalo, xuLyTin, guiThongBao, dsThongBao, botToken };
