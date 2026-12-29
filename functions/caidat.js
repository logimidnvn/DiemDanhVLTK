// Cai dat cau_hinh cua 1 bang: cong thuc luong (Cach_Chia va cac cong tac bat/tat),
// va thu tu ten trong anh cham cong Discord (Thu_Tu_Ten_Anh). Doc/ghi doc 'guilds/{g}/cau_hinh/config'.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');
const { xemLuongTuan, MA_LOAI_MAC_DINH, mauCuaMa } = require('./luong');

const { daAn, banVaAn } = require('./lich_tuan');

const TEN_NHOM_TOI_DA = 30;
const SO_NHOM_TOI_DA = 24;
const tenNhomHopLe = t => String(t || '').replace(/[|\s]+/g, ' ').trim().slice(0, TEN_NHOM_TOI_DA);

const CACH_CHIA_HOP_LE = ['TONG', 'THEO_LOAI'];
const THU_TU_TEN_HOP_LE = ['INGAME_ZALO', 'ZALO_INGAME'];
const KHOA_BAT_TAT = ['Tinh_Luong', 'Bonus_Multiply_By_Factor', 'Chi_Tiet_Nhan_He_So', 'Thuong_Tru_Quy'];
const CT_NGUOI_CHOI_HOP_LE = ['TAT', 'TONG', 'CHI_TIET'];

/** Che do hien thi cong thuc tinh luong o trang xem cua nguoi choi (nhap ma rieng, khong dang nhap):
 * TAT = chi hien so tien, khong giai thich; TONG = hien tom tat cong + he so + gia; CHI_TIET = hien ca
 * theo tung loai hoat dong. Moi bang tu chon, mac dinh TONG. q: { guild } */
async function xemCheDoCTNguoiChoi(q) {
  const cfg = await dbio.cauHinh(q.guild);
  return { ok: true, che_do: cfg.Hien_Thi_CT_Nguoi_Choi || 'TONG' };
}
async function doiCheDoCTNguoiChoi(q) {
  const v = String(q.che_do || '');
  if (CT_NGUOI_CHOI_HOP_LE.indexOf(v) < 0) throw new Error('Chế độ không hợp lệ: ' + v);
  await dbio.datCauHinh(q.guild, 'Hien_Thi_CT_Nguoi_Choi', v);
  return { ok: true };
}

/** Xem cong thuc dang dung cua 1 bang (man hinh cai dat, moi nguoi tu cap TINH_LUONG tro len deu xem duoc). q: { guild } */
async function xemCongThuc(q) {
  const cfg = await dbio.cauHinh(q.guild);
  return { ok: true, Cach_Chia: cfg.Cach_Chia || 'TONG' };
}

/** Doi cong thuc chia luong (Cach_Chia). Khong doi cac tuan da chot (da dong bang trong tuan_chot). q: { guild, Cach_Chia } */
/** Ghi luc doi cach tinh luong, de ra soat nhac neu doi giua tuan */
const dauDoi = g => dbio.datCauHinh(g, 'Doi_Luong_Luc', new Date().toISOString());
async function doiCongThuc(q) {
  const cc = String(q.Cach_Chia || '');
  if (CACH_CHIA_HOP_LE.indexOf(cc) < 0) throw new Error('Cách chia lương không hợp lệ: ' + cc);
  if ((await dbio.cauHinh(q.guild)).Cach_Chia !== cc) await dauDoi(q.guild);
  await dbio.datCauHinh(q.guild, 'Cach_Chia', cc);
  return { ok: true };
}

/** Sua 1 hoac nhieu cai dat lien quan luong cung luc (chi tai khoan CHU). q: { guild, Cach_Chia?, Tinh_Luong?, Bonus_Multiply_By_Factor?, Chi_Tiet_Nhan_He_So?, Thuong_Tru_Quy? } */
async function caiLuong(q) {
  const patch = {};
  if (q.Cach_Chia !== undefined) {
    if (CACH_CHIA_HOP_LE.indexOf(q.Cach_Chia) < 0) throw new Error('Cách chia lương không hợp lệ: ' + q.Cach_Chia);
    patch.Cach_Chia = q.Cach_Chia;
  }
  KHOA_BAT_TAT.forEach(k => { if (q[k] !== undefined) patch[k] = !!q[k]; });
  if (!Object.keys(patch).length) throw new Error('Không có gì để sửa');
  for (const k of Object.keys(patch)) await dbio.datCauHinh(q.guild, k, patch[k]);
  await dauDoi(q.guild);
  return { ok: true };
}

/** Xem thu tu ten dang dung trong anh cham cong Discord. q: { guild } */
async function xemThuTuAnh(q) {
  const cfg = await dbio.cauHinh(q.guild);
  return { ok: true, Thu_Tu_Ten_Anh: cfg.Thu_Tu_Ten_Anh || 'INGAME_ZALO' };
}

/** Doi thu tu ten dung khi doc anh cham cong Discord. q: { guild, Thu_Tu_Ten_Anh } */
async function doiThuTuAnh(q) {
  const v = String(q.Thu_Tu_Ten_Anh || '');
  if (THU_TU_TEN_HOP_LE.indexOf(v) < 0) throw new Error('Thứ tự tên không hợp lệ: ' + v);
  await dbio.datCauHinh(q.guild, 'Thu_Tu_Ten_Anh', v);
  return { ok: true };
}

/** Luu toan bo moc thuong cong (xoa het moc cu, ghi lai danh sach moi) - port cua luuMoc.
 * q: { guild, mocs: [[nguong, congThuong], ...] } */
async function luuMoc(q) {
  const mocs = (q.mocs || [])
    .map(m => [Number(String(m[0]).replace(',', '.')), Number(String(m[1]).replace(',', '.'))])
    .filter(m => m[0] > 0 && m[1] > 0);
  const col = dbio.db().collection('guilds').doc(q.guild).collection('muc_thuong');
  const old = await col.get();
  const batch = dbio.db().batch();
  old.docs.forEach(d => batch.delete(d.ref));
  mocs.forEach(m => batch.set(col.doc(), { Nguong_Cong: m[0], Cong_Thuong: m[1], Active: true }));
  await batch.commit();
  await dauDoi(q.guild);
  return { ok: true };
}

/** Xem cach tinh luong chi tiet + 1 vi du thuc te (man hinh Cai dat > Cách tính lương). q: { guild, date } */
async function xemCachTinh(q) {
  const [cfg, mocsSnap, roster] = await Promise.all([
    dbio.cauHinh(q.guild),
    dbio.db().collection('guilds').doc(q.guild).collection('muc_thuong').get(),
    dbio.layRoster(q.guild)
  ]);
  const mocs = mocsSnap.docs.map(d => d.data()).filter(m => m.Active !== false)
    .map(m => [Number(m.Nguong_Cong) || 0, Number(m.Cong_Thuong) || 0]).sort((a, b) => a[0] - b[0]);

  let tuan = null, viDu = null;
  if (q.date) {
    const week = logic.tuanCua(q.date, 'END');
    const daChot = await payroll.daKhoaTuan(q.guild, week.sheet);
    const chot = daChot ? await dbio.layTuanChot(q.guild, week.sheet) : null;
    const info = (daChot && chot && chot.payroll) ? chot.payroll : await xemLuongTuan(q.guild, week.sheet);
    if (info.on) {
      tuan = info.theoLoai
        ? { cach: 'THEO_LOAI', vao: info.vao, nhom: (info.loai || []).map((ma, i) => ({ ma, ten: ((info.dsLoai || []).find(d => d.ma === ma) || {}).ten || ma, kim: (info.quy || [])[i] || 0, cong: (info.congLoai || [])[i] || 0, gia: (info.gia || [])[i] || 0 })) }
        : { cach: 'TONG', conLai: (info.tong || {}).conLai || 0, tongCong: info.sumCong || 0, donGia: (info.tong || {}).donGia || 0 };
      const mau = (info.rows || []).slice().sort((a, b) => b.tong - a.tong)[0];
      if (mau) {
        const r = roster.find(x => Number(x.STT) === mau.stt);
        viDu = Object.assign({ ten: r ? r.Ingame_Canonical : 'STT ' + mau.stt, loai: info.loai || [] }, mau);
      }
    }
  }

  return {
    ok: true, Tinh_Luong: logic.bat(cfg.Tinh_Luong), Cach_Chia: cfg.Cach_Chia || 'TONG',
    Bonus_Multiply_By_Factor: logic.bat(cfg.Bonus_Multiply_By_Factor),
    Chi_Tiet_Nhan_He_So: (cfg.Chi_Tiet_Nhan_He_So == null || cfg.Chi_Tiet_Nhan_He_So === '') ? true : logic.bat(cfg.Chi_Tiet_Nhan_He_So),
    Thuong_Tru_Quy: logic.bat(cfg.Thuong_Tru_Quy), mocs, tuan, viDu
  };
}

/* ----- Nhom phan loai (Thu/Chi) - dung chung Danh_Sach_Loai voi luong.js ----- */
async function dsNhomPL(guildId) {
  const cfg = await dbio.cauHinh(guildId);
  const ds = cfg.Danh_Sach_Loai !== undefined ? cfg.Danh_Sach_Loai : MA_LOAI_MAC_DINH;
  return ds.map(ma => ({ ma, ten: cfg['Ten_Loai_' + ma] || ma, mau: mauCuaMa(ma, cfg) }));
}

/** Xem danh sach nhom phan loai dang dung (Vao nhom nao? trong Nhap thu chi). q: { guild } */
async function xemNhomPL(q) {
  return { ok: true, nhom: await dsNhomPL(q.guild) };
}

/** Hoat dong danh giai dang dung cung ten: hai muc trung ten thi nhap thu chi de chon nham */
const trungGiai = (cfg, ten) => (cfg.Giai || []).some(x => !x.an && String(x.ten).toLowerCase() === ten.toLowerCase());

/** Them 1 nhom phan loai moi - tu sinh ma rieng (khong trung 6 ma mac dinh/ma dang co), tu gan mau ke tiep
 * chua dung (khong can chon mau tay). Dung chung cho ca Thu lan Chi.
 * q: { guild, ten } */
async function themNhomPL(q) {
  const ten = tenNhomHopLe(q.ten);
  if (!ten) throw new Error('Thiếu tên nhóm');
  const cfg = await dbio.cauHinh(q.guild);
  const ds = cfg.Danh_Sach_Loai !== undefined ? cfg.Danh_Sach_Loai.slice() : MA_LOAI_MAC_DINH.slice();
  if (ds.length >= SO_NHOM_TOI_DA) throw new Error('Đã đạt tối đa ' + SO_NHOM_TOI_DA + ' nhóm');
  const tenHienTai = ds.map(ma => cfg['Ten_Loai_' + ma] || ma);
  if (tenHienTai.some(t => t.toLowerCase() === ten.toLowerCase()) || trungGiai(cfg, ten)) throw new Error('Tên nhóm này đã có');
  // Them lai dung ten loai da xoa: dung lai ma cu de noi lien voi cong va thu/chi truoc do
  const an = cfg.Loai_An || [], maCu = an.find(ma => (cfg['Ten_Loai_' + ma] || ma).toLowerCase() === ten.toLowerCase());
  if (maCu) {
    await dbio.datCauHinh(q.guild, 'Danh_Sach_Loai', ds.concat(maCu));
    await dbio.datCauHinh(q.guild, 'Loai_An', an.filter(ma => ma !== maCu));
    return { ok: true, ma: maCu, nhom: await dsNhomPL(q.guild) };
  }
  const taCa = ds.concat(MA_LOAI_MAC_DINH);
  let n = 1, maMoi;
  // Khong dung lai ma da tung cap (con Ten_Loai_ luu), neu khong cong cua loai cu se nhap vao loai moi
  do { maMoi = 'NL' + n; n++; } while (taCa.indexOf(maMoi) >= 0 || cfg['Ten_Loai_' + maMoi] !== undefined);
  const mauDem = Number(cfg.Mau_Loai_Dem != null ? cfg.Mau_Loai_Dem : MA_LOAI_MAC_DINH.length);
  ds.push(maMoi);
  await dbio.datCauHinh(q.guild, 'Danh_Sach_Loai', ds);
  await dbio.datCauHinh(q.guild, 'Ten_Loai_' + maMoi, ten);
  await dbio.datCauHinh(q.guild, 'Mau_Loai_' + maMoi, mauDem);
  await dbio.datCauHinh(q.guild, 'Mau_Loai_Dem', mauDem + 1);
  return { ok: true, ma: maMoi, nhom: await dsNhomPL(q.guild) };
}

/** Doi ten hien thi cua 1 nhom (ap dung duoc ca cho 6 nhom mac dinh lan nhom tu them). Khong doi ma/mau.
 * q: { guild, ma, ten } */
async function suaNhomPL(q) {
  const ma = String(q.ma || '').trim();
  const ten = tenNhomHopLe(q.ten);
  if (!ma) throw new Error('Thiếu mã nhóm');
  if (!ten) throw new Error('Thiếu tên nhóm');
  const cfg = await dbio.cauHinh(q.guild);
  const ds = cfg.Danh_Sach_Loai !== undefined ? cfg.Danh_Sach_Loai : MA_LOAI_MAC_DINH;
  if (ds.indexOf(ma) < 0) throw new Error('Không có nhóm này');
  const trungTen = ds.filter(m => m !== ma).some(m => (cfg['Ten_Loai_' + m] || m).toLowerCase() === ten.toLowerCase());
  if (trungTen || trungGiai(cfg, ten)) throw new Error('Tên nhóm này đã có');
  await dbio.datCauHinh(q.guild, 'Ten_Loai_' + ma, ten);
  return { ok: true, nhom: await dsNhomPL(q.guild) };
}

/** Xoa 1 nhom khoi danh sach dang dung (an khoi lua chon khi nhap moi). Khong xoa cac khoan Thu/Chi da nhap
 * theo nhom nay, khong xoa ten/mau da luu: ma chuyen sang Loai_An de luong.js van tinh cong cu cua no, cac khung gio
 * cua no duoc an khoi lich ke tu tuan nay (khong xoa).
 * q: { guild, ma } */
async function xoaNhomPL(q) {
  const ma = String(q.ma || '').trim();
  if (!ma) throw new Error('Thiếu mã nhóm');
  const cfg = await dbio.cauHinh(q.guild);
  const ds = cfg.Danh_Sach_Loai !== undefined ? cfg.Danh_Sach_Loai.slice() : MA_LOAI_MAC_DINH.slice();
  const i = ds.indexOf(ma);
  if (i < 0) throw new Error('Không có nhóm này');
  ds.splice(i, 1);
  await dbio.datCauHinh(q.guild, 'Loai_An', Array.from(new Set((cfg.Loai_An || []).concat(ma))));
  const col = dbio.db().collection('guilds').doc(q.guild).collection('lich_hoat_dong'), batch = dbio.db().batch();
  const an = (await dbio.layLichHoatDong(q.guild)).filter(e => e.Loai_Cong === ma && !daAn(e));
  an.forEach(e => batch.set(col.doc(e.Event_ID), banVaAn(), { merge: true }));
  if (an.length) await batch.commit();
  await dbio.datCauHinh(q.guild, 'Danh_Sach_Loai', ds);
  return { ok: true, nhom: await dsNhomPL(q.guild) };
}

module.exports = { xemCongThuc, doiCongThuc, caiLuong, xemThuTuAnh, doiThuTuAnh, luuMoc, xemCachTinh, xemCheDoCTNguoiChoi, doiCheDoCTNguoiChoi, xemNhomPL, themNhomPL, suaNhomPL, xoaNhomPL };
