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

const TIN_START = 'Chào bạn! Đây là bot Điểm danh của bang.\n\nĐể nhận tin điểm danh và lương tự động, bạn cần kích hoạt:\n1. Mở phiếu lương bằng link của bang, bấm Kích hoạt Bot để chép mã.\n2. Dán mã đó vào đây rồi gửi.\n\n' + logic.LINK_APP;
const TIN_CHI = 'Mở phiếu lương, bấm Kích hoạt Bot để chép mã rồi dán vào đây:\n' + logic.LINK_APP;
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

/**
 * Xu ly 1 update tu Zalo (Make relay nguyen payload Zalo gui). Chi phan hoi khi: tin rieng (khong phai nhom)
 * + dung cu phap ma kich hoat + ma ton tai + ma chua thuoc Zalo khac. Con lai im lang (tra ve ma trang thai de log).
 */
async function xuLyTin(up) {
  const m = up && up.message;
  if (!m || up.event_name !== 'message.text.received' || !m.from || m.from.is_bot || !m.chat) return 'BO_QUA';
  if (String(m.chat.chat_type || '').toUpperCase() === 'GROUP') return 'BO_QUA';
  const text = String(m.text || '').trim().toLowerCase(), uid = String(m.from.id), cid = String(m.chat.id);

  if (/^\/?start$/.test(text)) { await guiTinZalo(cid, TIN_START); return 'HUONG_DAN'; }
  const khop = logic.RE_MA.test(text) ? text : (MA_TRONG_TIN.exec(text) || [])[1];
  if (!khop) { // khong phai ma: chi cach lay ma, toi da 3 lan moi gio de khong lam phien nguoi chi nhan tin choi
    if (m.message_id != null && await daXuLy(m.message_id)) return 'LAP';
    if (await soLanSai('nhac_' + uid) < 3) { await tangSoLanSai('nhac_' + uid); await guiTinZalo(cid, 'Tin này không có mã kích hoạt.\n\n' + TIN_CHI); }
    return 'SAI_CU_PHAP';
  }
  if (await soLanSai(uid) >= 5) return 'KHOA_TAM';
  if (m.message_id != null && await daXuLy(m.message_id)) return 'LAP';

  const guilds = await dbio.dsBangActive();
  let ket = null, coChu = false;
  for (const g of guilds) {
    const roster = await dbio.layRoster(g);
    const r = roster.find(x => x.Activation_Code === khop && x.Status !== 'LEFT');
    if (!r) continue;
    if (r.Zalo_User_ID && String(r.Zalo_User_ID) !== uid) { coChu = true; break; }
    if (r.Zalo_User_ID) { ket = { st: 'DA_KICH_HOAT', tin: 'Mã này đã được kích hoạt cho tài khoản Zalo của bạn rồi.' }; break; }

    // Zalo nay dang giu 1 ma khac o bang bat ky: go lien ket cu truoc, chi giu dung 1 lien ket hoat dong
    let cu = null, guildCu = null;
    for (const g2 of guilds) {
      const r2 = (await dbio.layRoster(g2)).find(x => String(x.Zalo_User_ID) === uid);
      if (r2) { cu = r2; guildCu = g2; break; }
    }
    await nho.ghi(Array.from(new Set([g].concat(guildCu || []))), ['khac'], async () => {
      if (cu) await dbio.suaThanhVien(guildCu, cu.STT, { Zalo_User_ID: '', Zalo_Chat_ID: '', Activated_At: '' });
      await dbio.suaThanhVien(g, r.STT, { Zalo_User_ID: uid, Zalo_Chat_ID: cid, Activated_At: new Date().toISOString() });
    });
    const cfg = await dbio.cauHinh(g);
    ket = cu
      ? { st: 'DINH_DANH_LAI', tin: 'Đã cập nhật mã mới. Mã cũ đã bị gỡ và tài khoản đã được định danh lại bằng mã mới.\nSTT ' + r.STT + ' - ' + r.Ingame_Canonical + ' - ' + (r.Zalo_Name || '(chưa có tên Zalo)') }
      : { st: 'KICH_HOAT', tin: 'Kích hoạt thành công!\nSTT ' + r.STT + ' - ' + r.Ingame_Canonical + ' - ' + (r.Zalo_Name || '(chưa có tên Zalo)') + '\nBang: ' + (cfg.GUILD_NAME || g) + '\n\nTừ nay Bot tự gửi công và phiếu lương cho bạn.\n\nKhông phải bạn? Nhắn thư ký để gỡ.' };
    break;
  }
  if (!ket) {
    await tangSoLanSai(uid); const het = await soLanSai(uid) >= 5;
    ket = { st: 'MA_SAI', tin: (coChu ? 'Mã này đã được một tài khoản Zalo khác kích hoạt. Nếu đúng là mã của bạn, nhắn thư ký để gỡ.' : 'Mã này chưa đúng.\n\n' + TIN_CHI) + (het ? '\n\nBạn đã gửi sai nhiều lần, thử lại sau 1 giờ.' : '') };
  }
  if (ket.tin) await guiTinZalo(cid, ket.tin);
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

module.exports = { zaloGoi, guiTinZalo, xuLyTin, guiThongBao, dsThongBao, TIN_START, botToken };
