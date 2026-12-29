// Thu/chi quy (collection "kim") + thuong kim rieng cho nhieu nguoi cung luc.
// Port cua themKim/tatKim (boKim)/themThuong trong Code.gs, chay tren Firestore.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const { ghiTuan } = require('./khoa_tuan');

/** Khoan thu chi cua hoat dong danh giai (BHTA, Luc Dai...) hoac Muc khac: quy tinh luong van la quy cua danh giai (nhom PLD), chi ghi them Muc de tach so va hien ten.
 * muc: ma giai | 'KHAC'. cu: khoan dang sua (hoat dong da xoa van giu duoc). Tra ve { Quy, Muc, Muc_Ten } */
async function docMuc(g, muc, ghiChu, cu) {
  const ng = await require('./dau_gia').nguon(g), ma = String(muc);
  if (ma === 'KHAC') { if (!String(ghiChu || '').trim()) throw new Error('Mục khác cần ghi lý do'); return { Quy: ng.quy, Muc: ma, Muc_Ten: 'Mục khác' }; }
  const x = ng.tatCa.find(y => y.ma === ma); if (!x || (x.an && !(cu && cu.Muc === ma))) throw new Error('Không có hoạt động này, tải lại trang rồi chọn lại');
  return { Quy: ng.quy, Muc: ma, Muc_Ten: x.ten };
}

/** q: { guild, week, loai: 'THU'|'CHI', soKim, quy, muc?, ghiChu } */
async function themKim(q, by) {
  const loai = q.loai === 'CHI' ? 'CHI' : 'THU';
  const soKim = logic.soNhap(q.soKim);
  if (!(soKim > 0)) throw new Error('Số kim phải lớn hơn 0');
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('kim').doc(), vao = q.muc ? await docMuc(q.guild, q.muc, q.ghiChu) : { Quy: String(q.quy || 'CHUNG') };
  await ghiTuan(q.guild, q.week, 'Tuần đã chốt lương, không thể sửa thu chi', async t => t.set(ref, {
    Week_Sheet: q.week, Loai: loai, ...vao, So_Kim: soKim,
    Ghi_Chu: String(q.ghiChu || '').slice(0, 200), Active: true, By: by || '', Created_At: new Date().toISOString(), ...(loai === 'CHI' && q.bangChu ? { Bang_Chu: true } : {})
  }));
  return { ok: true };
}

/** Go 1 khoan kim: khong xoa dong (giu lam su, nhu Google Sheets cu), chi danh dau Active=false de khong tinh vao luong nua.
 * q: { guild, id } */
async function tatKim(q) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('kim').doc(String(q.id)), snap = await ref.get();
  if (!snap.exists) throw new Error('Không tìm thấy khoản này');
  if (snap.data().Nguon === 'DAU_GIA') throw new Error('Khoản này sửa hoặc xoá ở tab Đấu giá');
  await ghiTuan(q.guild, snap.data().Week_Sheet, 'Tuần đã chốt lương, không gỡ được', async t => t.set(ref, { Active: false }, { merge: true }));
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
  const soKim = logic.soNhap(q.soKim);
  if (!(soKim > 0)) throw new Error('Số kim phải lớn hơn 0');
  // Trang ban cu khong gui muc: quy khong doi thi giu nguyen muc dang co
  const quy = String(q.quy || 'CHUNG'), vao = q.muc ? await docMuc(q.guild, q.muc, q.ghiChu, d) : d.Muc && !(q.muc === undefined && quy === d.Quy) ? { Quy: quy, Muc: '', Muc_Ten: '' } : { Quy: quy };
  await ghiTuan(q.guild, d.Week_Sheet, 'Tuần đã chốt lương, không thể sửa thu chi', async t => t.set(ref, { ...vao, So_Kim: soKim, Ghi_Chu: String(q.ghiChu || '').slice(0, 200), ...(d.Loai === 'CHI' && q.bangChu !== undefined ? { Bang_Chu: !!q.bangChu } : {}) }, { merge: true }));
  return { ok: true };
}

/** Thuong kim RIENG cho nhieu nguoi 1 luc (port cua themThuong). xacNhan=false: chi kiem tra + tra ve danh sach, chua ghi gi.
 * q: { guild, week, soKim?, ghiChu, quy, maLenh, xacNhan, stts?: [so,...], text? } */
async function themThuong(q, by) {
  const roster = (await dbio.layRoster(q.guild)).filter(r => r.Status !== 'LEFT');
  const loi = [], entries = [];
  const timTen = key => {
    if (/^\d+$/.test(key)) { const r = roster.find(x => Number(x.STT) === Number(key)); return r ? [r] : []; }
    const k = logic.khoa(key);
    return roster.filter(x => logic.khoa(x.Ingame_Canonical).indexOf(k) >= 0 || logic.khoa(x.Zalo_Name || '').indexOf(k) >= 0);
  };

  if (q.text && String(q.text).trim()) {
    const macDinh = q.soKim ? logic.soNhap(q.soKim) : null;
    String(q.text).split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach((line, i) => {
      const m = line.match(/^(.*?):\s*([\d.,]+)?\s*$/);
      const key = (m ? m[1] : line).trim(), kim = m && m[2] ? logic.soNhap(m[2]) : macDinh;
      const nhan = 'Dòng ' + (i + 1) + ' (' + (key || line) + '): ';
      if (!key) { loi.push(nhan + 'thiếu tên hoặc STT'); return; }
      if (kim == null || !(kim > 0)) { loi.push(nhan + 'thiếu số kim'); return; }
      const found = timTen(key);
      if (!found.length) { loi.push(nhan + 'không tìm thấy'); return; }
      if (found.length > 1) { loi.push(nhan + 'trùng ' + found.length + ' người'); return; }
      entries.push({ stt: Number(found[0].STT), ten: found[0].Ingame_Canonical, kim });
    });
  } else {
    const kim = soChia(q.soKim);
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

  // Chia deu theo loai hoat dong thi luon tu chia lai khi doi cong. Man hinh khong gui danh sach bo tick / tick them (ban cu con mo) thi may chu tu so voi cong hien tai
  const theoLoai = q.quy && q.quy !== 'CHUNG' && !(q.text && String(q.text).trim());
  if (theoLoai && !q.tuChia) { const di = await nguoiDi(q.guild, q.week, String(q.quy)), ch = new Set(entries.map(e => e.stt)); q = Object.assign({}, q, { tuChia: true, bo: [...di].filter(s => !ch.has(s)), them: [...ch].filter(s => !di.has(s)) }); }

  // Ghi 1 lan: du ca danh sach hoac khong ghi gi. Ma lenh da co roi (bam 2 lan, mang cham gui lai) thi khong ghi them.
  const col = dbio.db().collection('guilds').doc(q.guild).collection('kim'), lenh = String(q.maLenh || '');
  return ghiTuan(q.guild, q.week, 'Tuần đã chốt lương, không thể thưởng thêm', async t => {
    if (lenh && !(await t.get(col.where('Ma_Lenh', '==', lenh).limit(1))).empty) return { ok: true, daCo: true, list: entries, tong };
    if (theoLoai) { // chia deu theo loai hoat dong: chi luu tong, nguoi nhan tinh theo cong (hoan_kim.boChia)
      const so = a => Array.from(new Set((Array.isArray(a) ? a : []).map(Number).filter(n => Number.isInteger(n) && n > 0))).slice(0, 500);
      t.set(col.doc(), Object.assign({ Week_Sheet: q.week, Loai: 'CHIA', Quy: String(q.quy), So_Kim: logic.tron(tong, 2), Bo: so(q.bo), Them: so(q.them), Ghi_Chu: String(q.ghiChu || '').slice(0, 200), Ma_Lenh: lenh || col.doc().id, Active: true, By: by || '', Created_At: new Date().toISOString() }, q.bangChu ? { Bang_Chu: true } : {}));
      return { ok: true, list: entries, tong: logic.tron(tong, 2) };
    }
    entries.forEach(e => t.set(col.doc(), {
      Week_Sheet: q.week, Loai: 'RIENG', Quy: String(q.quy || 'CHUNG'), STT: e.stt, So_Kim: e.kim,
      Ghi_Chu: String(q.ghiChu || '').slice(0, 200), Ma_Lenh: lenh, Active: true, By: by || '', Created_At: new Date().toISOString(), ...(q.bangChu ? { Bang_Chu: true } : {})
    }));
    return { ok: true, list: entries, tong };
  });
}
/** STT co cong loai `ma` trong tuan */
async function nguoiDi(g, week, ma) {
  const [lich, cham] = await Promise.all([dbio.layLichHoatDong(g), dbio.layChamCongTuan(g, week)]), id = new Set(lich.filter(e => e.Loai_Cong === ma).map(e => e.Event_ID));
  return new Set(cham.filter(r => r.Status === 'OK' && id.has(r.Event_ID)).map(r => Number(r.STT)));
}
// Nut chia deu gui len so da chia theo kieu may (33.333333333333336 hoac 1.125): do la so le, khong phai dau ngan cach nghin
const soChia = v => (typeof v === 'number' ? v : /^\d+\.\d*[1-9]$/.test(String(v)) ? Number(v) : logic.soNhap(v));

module.exports = { themKim, tatKim, suaKim, themThuong };
