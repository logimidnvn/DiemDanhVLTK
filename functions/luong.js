// Xem luong tuan (ban xem truoc, chua "chot" khoa nhu Sheets) - tong hop tu cham_cong + goi lai tinhLuong() da kiem chung.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');

// Danh sach loai cong mac dinh khi bang chua cau hinh Danh_Sach_Loai (khop voi LOP cung hardcode ben frontend).
const MA_LOAI_MAC_DINH = ['PLD', 'QUA', 'BOSS', 'MB', 'VTT', 'CTC'];

/**
 * guilds/{id}/lich_hoat_dong/{eventId}: them field Loai_Cong (vd 'PLD','CTC'...) de biet 1 luot cham cong tinh vao loai nao.
 * guilds/{id}/he_so_cong, /muc_thuong, /kim: tuong duong He_So_Cong, Bonus_Work_Rules, Kim_Config cu.
 * cau_hinh/config co them truong Danh_Sach_Loai: ['PLD','CTC','VTT',...] (thu tu hien thi, tuong duong cot loai cu).
 */
async function xemLuongTuan(guildId, week) {
  const [roster, cfg, heSo, rules, kim] = await Promise.all([
    dbio.layRoster(guildId),
    dbio.cauHinh(guildId),
    layDanhSach(guildId, 'he_so_cong'),
    layDanhSach(guildId, 'muc_thuong'),
    layDanhSach(guildId, 'kim')
  ]);
  const loaiDanhSach = (cfg.Danh_Sach_Loai && cfg.Danh_Sach_Loai.length) ? cfg.Danh_Sach_Loai : MA_LOAI_MAC_DINH;
  const eventMap = {};
  (await layDanhSach(guildId, 'lich_hoat_dong')).forEach(e => { eventMap[e._id] = e; });

  const snap = await dbio.db().collection('guilds').doc(guildId).collection('cham_cong')
    .where('Week_Sheet', '==', week).where('Status', '==', 'OK').get();

  const congTheoStt = {}; // { stt: { PLD: 2, CTC: 1, ... } }
  snap.docs.forEach(d => {
    const r = d.data(), ev = eventMap[r.Event_ID], loai = ev && ev.Loai_Cong;
    if (!loai) return;
    const o = congTheoStt[r.STT] = congTheoStt[r.STT] || {};
    o[loai] = (o[loai] || 0) + 1;
  });

  const rosterByStt = {}; roster.forEach(r => { rosterByStt[r.STT] = r; });
  const members = Object.keys(congTheoStt).map(sttStr => {
    const stt = Number(sttStr), r = rosterByStt[stt] || {};
    return { stt, phai: r.Phai || '', vaiTro: r.Vai_Tro || '', heSo: r.He_So, loai: congTheoStt[stt] };
  });

  const ketQua = logic.tinhLuong({ members, loai: loaiDanhSach, heSo, rules, kim, cfg, week });
  // Danh sach kim rieng cua dung tuan nay, kem Kim_ID de FE go duoc (nut "Go" trong man hinh Luong).
  // Loai bo khoan da Go (Active=false) khoi danh sach hien thi - khong thi FE van hien khoan da go nhu dang con.
  const kimTuan = kim.filter(k => k.Week_Sheet === week && k.Active !== false).map(k => Object.assign({ Kim_ID: k._id }, k));
  // dsLoai: {ma, ten} cho FE hien thi ten loai cong (vd dropdown chon loai hoat dong, nhom quy thuong...).
  const dsLoai = loaiDanhSach.map(ma => ({ ma, ten: cfg['Ten_Loai_' + ma] || ma }));
  return Object.assign({}, ketQua, { loai: loaiDanhSach, dsLoai, kim: kimTuan });
}

/** Doc 1 collection con cua bang, tra ve mang kem _id (document id) */
async function layDanhSach(guildId, ten) {
  const snap = await dbio.db().collection('guilds').doc(guildId).collection(ten).get();
  return snap.docs.map(d => Object.assign({ _id: d.id }, d.data()));
}

module.exports = { xemLuongTuan };
