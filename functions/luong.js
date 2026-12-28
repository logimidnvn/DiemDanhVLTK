// Xem luong tuan (ban xem truoc, chua "chot" khoa nhu Sheets) - tong hop tu cham_cong + goi lai tinhLuong() da kiem chung.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const { tinhHoan, boChia } = require('./hoan_kim');

// Danh sach loai cong mac dinh khi bang chua cau hinh Danh_Sach_Loai (khop voi LOP cung hardcode ben frontend).
const MA_LOAI_MAC_DINH = ['PLD', 'QUA', 'BOSS', 'MB', 'VTT', 'CTC'];

/**
 * guilds/{id}/lich_hoat_dong/{eventId}: them field Loai_Cong (vd 'PLD','CTC'...) de biet 1 luot cham cong tinh vao loai nao.
 * guilds/{id}/he_so_cong, /muc_thuong, /kim: tuong duong He_So_Cong, Bonus_Work_Rules, Kim_Config cu.
 * cau_hinh/config co them truong Danh_Sach_Loai: ['PLD','CTC','VTT',...] (thu tu hien thi, tuong duong cot loai cu).
 */
async function xemLuongTuan(guildId, week) {
  const [roster, cfg, heSo, rules, kimLuu] = await Promise.all([
    dbio.layRoster(guildId),
    dbio.cauHinh(guildId),
    layDanhSach(guildId, 'he_so_cong'),
    layDanhSach(guildId, 'muc_thuong'),
    layKimTuan(guildId, week)
  ]);
  const loaiDung = cfg.Danh_Sach_Loai !== undefined ? cfg.Danh_Sach_Loai : MA_LOAI_MAC_DINH;
  const eventMap = {};
  (await dbio.layLichHoatDong(guildId)).forEach(e => { eventMap[e.Event_ID] = e; });

  const cham = (await dbio.layChamCongTuan(guildId, week)).filter(r => r.Status === 'OK');

  const congTheoStt = {}; // { stt: { PLD: 2, CTC: 1, ... } }
  cham.forEach(r => {
    const ev = eventMap[r.Event_ID], loai = ev && ev.Loai_Cong;
    if (!loai) return;
    const o = congTheoStt[r.STT] = congTheoStt[r.STT] || {};
    o[loai] = (o[loai] || 0) + 1;
  });

  const kimGhi = boChia(kimLuu, congTheoStt); // thuong chia deu: chia lai theo cong hien tai
  // Hoan kim cho nguoi di: sinh ra tu cong cua tuan, khong nam trong collection kim
  const { khoan, hoan } = tinhHoan(cfg, week, loaiDung, congTheoStt, kimGhi), kim = khoan.length ? kimGhi.concat(khoan) : kimGhi;

  // Loai da xoa (Loai_An) van duoc tinh trong tuan nao co cong hoac thu/chi cua no: xoa loai khong duoc lam doi luong.
  const coDung = new Set(kim.filter(k => k.Week_Sheet === week && logic.bat(k.Active)).map(k => String(k.Quy)));
  Object.keys(congTheoStt).forEach(s => Object.keys(congTheoStt[s]).forEach(l => coDung.add(l)));
  const loaiAn = (cfg.Loai_An || []).filter(ma => loaiDung.indexOf(ma) < 0 && coDung.has(ma));
  const loaiDanhSach = loaiDung.concat(loaiAn);

  const rosterByStt = {}; roster.forEach(r => { rosterByStt[r.STT] = r; });
  // Tinh cho ca nguoi chua co cong: ho van co the duoc thuong kim rieng, va FE can he so de hien.
  const coThuong = new Set(kim.filter(k => k.Week_Sheet === week && k.Loai === 'RIENG' && logic.bat(k.Active)).map(k => Number(k.STT)));
  const tatCa = new Set(Object.keys(congTheoStt).map(Number).concat(Array.from(coThuong), roster.filter(r => r.Status !== 'LEFT').map(r => Number(r.STT))));
  const members = Array.from(tatCa).sort((a, b) => a - b).map(stt => {
    const r = rosterByStt[stt] || {};
    return { stt, phai: r.Phai || '', vaiTro: r.Vai_Tro || '', heSo: r.He_So, loai: congTheoStt[stt] || {} };
  });

  const ketQua = logic.tinhLuong({ members, loai: loaiDanhSach, heSo, rules, kim, cfg, week });
  // rows chi giu nguoi co cong hoac co thuong rieng (so nguoi khong doi so voi truoc); he so cua moi nguoi nam o heSoStt
  const heSoStt = {}; ketQua.rows.forEach(r => { heSoStt[r.stt] = r.heSo; });
  ketQua.rows = ketQua.rows.filter(r => congTheoStt[r.stt] || coThuong.has(r.stt));
  // Danh sach kim rieng cua dung tuan nay, kem Kim_ID de FE go duoc (nut "Go" trong man hinh Luong).
  // Loai bo khoan da Go (Active=false) khoi danh sach hien thi - khong thi FE van hien khoan da go nhu dang con.
  const kimTuan = kim.filter(k => k.Week_Sheet === week && k.Active !== false).map(k => Object.assign({ Kim_ID: k._id }, k));
  // dsLoai: {ma, ten, mau} cho FE hien thi ten loai cong (vd dropdown chon loai hoat dong, nhom quy thuong...).
  // mau: chi so mau trong bang mau cua FE - 6 ma mac dinh dung dung thu tu cua chung (khop CSS co san .c-PLD..c-CTC),
  // ma tu them (ngoai 6 ma nay) dung Mau_Loai_<MA> da luu khi tao (xem themNhomPL trong caidat.js).
  const dsLoai = loaiDanhSach.map(ma => Object.assign({ ma, ten: cfg['Ten_Loai_' + ma] || ma, mau: mauCuaMa(ma, cfg) }, loaiAn.indexOf(ma) >= 0 ? { an: true } : {}));
  // Thuong chia deu ma khong con ai co cong: bao ra (ra soat, tab Thuong) thay vi lang le bien mat
  const coNhan = new Set(kimGhi.map(k => k.Ma_Lenh)), chiaTrong = kimLuu.filter(k => k.Loai === 'CHIA' && logic.bat(k.Active) && !coNhan.has(k.Ma_Lenh)).map(k => ({ lenh: k.Ma_Lenh, quy: k.Quy, kim: Number(k.So_Kim) }));
  return Object.assign({}, ketQua, { loai: loaiDanhSach, dsLoai, kim: kimTuan, heSoStt, hoan }, chiaTrong.length ? { chiaTrong } : {});
}

/** Mau (chi so) dung de to nhom phan loai ben FE. 6 ma mac dinh: chi so = vi tri trong MA_LOAI_MAC_DINH (0..5).
 * Ma tu them: lay tu Mau_Loai_<MA> da luu trong cau_hinh/config khi tao (xem caidat.themNhomPL). */
function mauCuaMa(ma, cfg) {
  const i = MA_LOAI_MAC_DINH.indexOf(ma);
  if (i >= 0) return i;
  const v = cfg['Mau_Loai_' + ma];
  return v != null ? Number(v) : 0;
}

/** Doc 1 collection con cua bang, tra ve mang kem _id (document id) */
async function layDanhSach(guildId, ten) {
  const snap = await nho.doc(guildId, 'khac', ten, () => dbio.db().collection('guilds').doc(guildId).collection(ten).get(), { col: ten, loc: () => true });
  return snap.docs.map(d => Object.assign({ _id: d.id }, d.data()));
}

/** Khoan thu, chi, thuong cua dung 1 tuan */
async function layKimTuan(guildId, week) {
  const snap = await nho.doc(guildId, nho.kimTuan(week), 'kim ' + week, () => dbio.db().collection('guilds').doc(guildId).collection('kim').where('Week_Sheet', '==', week).get(), { col: 'kim', loc: k => k.Week_Sheet === week, gop: true, lau: true });
  return snap.docs.map(d => Object.assign({ _id: d.id }, d.data()));
}

module.exports = { layKimTuan, xemLuongTuan, MA_LOAI_MAC_DINH, mauCuaMa };
