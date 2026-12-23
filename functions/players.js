// Tra cuu cong/luong ca nhan bang Ma kich hoat rieng (man hinh nguoi choi, khong can tai khoan quan tri).
// Action 'xemMa' duoc goi dac biet trong api.js (bo qua xac thuc user/key - tu xac thuc bang chinh ma nay).
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const { xemLuongTuan } = require('./luong');

function homNayVN() {
  const vn = new Date(Date.now() + 7 * 3600 * 1000); // quy doi UTC -> gio VN (UTC+7)
  return vn.toISOString().slice(0, 10);
}

async function timTheoMa(ma) {
  const snap = await dbio.db().collectionGroup('thanh_vien').where('Activation_Code', '==', ma).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { guildId: doc.ref.parent.parent.id, stt: Number(doc.id), r: doc.data() };
}

/** Xem cong/luong 1 nguoi theo Ma kich hoat rieng, khong can tai khoan. q: { ma, doi? } (doi: -1|1 lui/toi 1 tuan) */
async function xemCaNhan(q) {
  const ma = String(q.ma || '').trim();
  if (!ma) return { ok: false, code: 'MA_SAI' };
  const found = await timTheoMa(ma);
  if (!found) return { ok: false, code: 'MA_SAI' };
  const { guildId, stt, r } = found;

  const [bangDoc, cfg] = await Promise.all([
    dbio.db().collection('guilds').doc(guildId).get(),
    dbio.cauHinh(guildId)
  ]);
  const tenBang = (bangDoc.data() || {}).ten || '';

  let ngay = homNayVN();
  if (q.doi) ngay = logic.congNgay(ngay, Number(q.doi) * 7);
  const week = logic.tuanCua(ngay, 'END');

  const data = await xemLuongTuan(guildId, week.sheet);
  const row = data.rows.find(x => x.stt === stt) || null;

  const [events, chamSnap] = await Promise.all([
    dbio.db().collection('guilds').doc(guildId).collection('lich_hoat_dong').get()
      .then(s => s.docs.map(d => Object.assign({ _id: d.id }, d.data()))),
    dbio.db().collection('guilds').doc(guildId).collection('cham_cong').where('Week_Sheet', '==', week.sheet).get()
  ]);
  const chamCuaToi = chamSnap.docs.map(d => d.data()).filter(c => Number(c.STT) === stt);
  const hoatDong = events.filter(e => logic.bat(e.Active)).map(e => {
    const c = chamCuaToi.find(x => x.Event_ID === e._id);
    return { ten: e.Ten_Hoat_Dong, thu: Number(e.Thu), gio: e.Gio, co: !!(c && c.Status === 'OK') };
  }).sort((a, b) => a.thu - b.thu || (a.gio || '').localeCompare(b.gio || ''));

  const mode = cfg.Hien_Thi_CT_Nguoi_Choi || 'TONG';
  let formula = null;
  if (row && mode !== 'TAT') {
    formula = data.theoLoai
      ? { kieu: 'THEO_LOAI', heSo: row.heSo, thuong: row.thuong, dong: data.dsLoai.map((l, i) => ({ ten: l.ten, cong: row.theoLoai[i], gia: data.gia[i] })), luong: row.luong }
      : { kieu: 'TONG', congGoc: row.goc, heSo: row.heSo, quyDoi: row.quyDoi, thuong: row.thuong, tong: row.tong, donGia: data.tong.donGia, luong: row.luong };
  }

  return {
    ok: true, stt, ingame: r.Ingame_Canonical, zalo: r.Zalo_Name, bang: tenBang, roiBang: r.Status === 'LEFT',
    week: { start: week.start, end: week.end, sheet: week.sheet },
    luong: row ? row.luong : 0, tongKim: row ? row.tongKim : 0, congGoc: row ? row.goc : 0,
    heSo: row ? row.heSo : (r.He_So !== '' && r.He_So != null ? Number(r.He_So) : null),
    mode, formula, hoatDong
  };
}

module.exports = { xemCaNhan };
