// Thu/chi quy (collection "kim") + thuong kim rieng cho nhieu nguoi cung luc.
// Port cua themKim/tatKim (boKim)/themThuong trong Code.gs, chay tren Firestore.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');

/** q: { guild, week, loai: 'THU'|'CHI', soKim, quy, ghiChu } */
async function themKim(q, by) {
  if (await payroll.daKhoaTuan(q.guild, q.week)) throw new Error('Tuần đã chốt lương, không thể sửa thu chi');
  const loai = q.loai === 'CHI' ? 'CHI' : 'THU';
  const soKim = logic.soNhap(q.soKim);
  if (!(soKim > 0)) throw new Error('Số kim phải lớn hơn 0');
  await dbio.db().collection('guilds').doc(q.guild).collection('kim').add({
    Week_Sheet: q.week, Loai: loai, Quy: String(q.quy || 'CHUNG'), So_Kim: soKim,
    Ghi_Chu: String(q.ghiChu || '').slice(0, 200), Active: true, By: by || '', Created_At: new Date().toISOString()
  });
  return { ok: true };
}

/** Go 1 khoan kim: khong xoa dong (giu lam su, nhu Google Sheets cu), chi danh dau Active=false de khong tinh vao luong nua.
 * q: { guild, id } */
async function tatKim(q) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('kim').doc(String(q.id)), snap = await ref.get();
  if (!snap.exists) throw new Error('Không tìm thấy khoản này');
  if (snap.data().Nguon === 'DAU_GIA') throw new Error('Khoản này sửa hoặc xoá ở tab Đấu giá');
  if (await payroll.daKhoaTuan(q.guild, snap.data().Week_Sheet)) throw new Error('Tuần đã chốt lương, không gỡ được');
  await ref.set({ Active: false }, { merge: true });
  return { ok: true };
}

/** Sua 1 khoan Thu/Chi da co (so kim, nhom quy, ghi chu) - khong doi Loai (THU/CHI) va khong sua duoc khoan Thuong RIENG qua day.
 * q: { guild, id, soKim, quy, ghiChu } */
async function suaKim(q) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('kim').doc(String(q.id));
  const snap = await ref.get();
  if (!snap.exists) throw new Error('Không tìm thấy khoản này');
  const d = snap.data();
  if (d.Nguon === 'DAU_GIA') throw new Error('Khoản này sửa ở tab Đấu giá');
  if (d.Loai !== 'THU' && d.Loai !== 'CHI') throw new Error('Chỉ sửa được khoản Thu/Chi');
  if (await payroll.daKhoaTuan(q.guild, d.Week_Sheet)) throw new Error('Tuần đã chốt lương, không thể sửa thu chi');
  const soKim = logic.soNhap(q.soKim);
  if (!(soKim > 0)) throw new Error('Số kim phải lớn hơn 0');
  await ref.set({ Quy: String(q.quy || 'CHUNG'), So_Kim: soKim, Ghi_Chu: String(q.ghiChu || '').slice(0, 200) }, { merge: true });
  return { ok: true };
}

/** Thuong kim RIENG cho nhieu nguoi 1 luc (port cua themThuong). xacNhan=false: chi kiem tra + tra ve danh sach, chua ghi gi.
 * q: { guild, week, soKim?, ghiChu, quy, maLenh, xacNhan, stts?: [so,...], text? } */
async function themThuong(q, by) {
  if (await payroll.daKhoaTuan(q.guild, q.week)) throw new Error('Tuần đã chốt lương, không thể thưởng thêm');
  const roster = (await dbio.layRoster(q.guild)).filter(r => r.Status !== 'LEFT');
  const loi = [], entries = [];
  const timTen = key => {
    if (/^\d+$/.test(key)) { const r = roster.find(x => Number(x.STT) === Number(key)); return r ? [r] : []; }
    const k = logic.khoa(key);
    return roster.filter(x => logic.khoa(x.Ingame_Canonical).indexOf(k) >= 0 || logic.khoa(x.Zalo_Name || '').indexOf(k) >= 0);
  };

  if (q.text && String(q.text).trim()) {
    const macDinh = q.soKim ? Number(String(q.soKim).replace(',', '.')) : null;
    String(q.text).split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach((line, i) => {
      const m = line.match(/^(.*?):\s*([\d.,]+)?\s*$/);
      const key = (m ? m[1] : line).trim(), kim = m && m[2] ? Number(m[2].replace(',', '.')) : macDinh;
      const nhan = 'Dòng ' + (i + 1) + ' (' + (key || line) + '): ';
      if (!key) { loi.push(nhan + 'thiếu tên hoặc STT'); return; }
      if (kim == null || !(kim > 0)) { loi.push(nhan + 'thiếu số kim'); return; }
      const found = timTen(key);
      if (!found.length) { loi.push(nhan + 'không tìm thấy'); return; }
      if (found.length > 1) { loi.push(nhan + 'trùng ' + found.length + ' người'); return; }
      entries.push({ stt: Number(found[0].STT), ten: found[0].Ingame_Canonical, kim });
    });
  } else {
    const kim = Number(String(q.soKim).replace(',', '.'));
    if (!(kim > 0)) throw new Error('Thiếu số kim');
    (q.stts || []).forEach(stt => {
      const r = roster.find(x => Number(x.STT) === Number(stt));
      if (r) entries.push({ stt: Number(stt), ten: r.Ingame_Canonical, kim });
    });
    if (!entries.length) loi.push('Chưa chọn ai');
  }

  const tong = entries.reduce((a, e) => a + e.kim, 0);
  if (q.xacNhan === false) return { ok: !loi.length && entries.length > 0, loi, list: entries, tong };
  if (loi.length || !entries.length) throw new Error(loi[0] || 'Chưa có khoản thưởng nào hợp lệ');

  const col = dbio.db().collection('guilds').doc(q.guild).collection('kim');
  for (const e of entries) {
    await col.add({
      Week_Sheet: q.week, Loai: 'RIENG', Quy: String(q.quy || 'CHUNG'), STT: e.stt, So_Kim: e.kim,
      Ghi_Chu: String(q.ghiChu || '').slice(0, 200), Ma_Lenh: String(q.maLenh || ''), Active: true, By: by || '', Created_At: new Date().toISOString()
    });
  }
  return { ok: true, list: entries, tong };
}

module.exports = { themKim, tatKim, suaKim, themThuong };
