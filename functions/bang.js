// Quan ly bang hoi (guild): tao moi, sua, liet ke. Doc 'guilds/{id}' la metadata cua 1 bang.
'use strict';
const dbio = require('./db');
const logic = require('./logic_thuan');
const auth = require('./auth');

function idHopLe(id) {
  const s = String(id == null ? '' : id).trim();
  if (!/^[A-Za-z0-9_]{2,30}$/.test(s)) throw new Error('Mã bang hội: 2-30 ký tự chữ/số/gạch dưới, không dấu');
  return s;
}
function tenHopLe(t) {
  const s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  if (!s || s.length > 60) throw new Error('Tên bang hội không được để trống, tối đa 60 ký tự');
  return s;
}

/** Sinh ma bang tu ten, viet hoa khong dau, them so neu trung (vd TEST -> TEST, TEST2, TEST3...) */
function sinhIdTuTen(ten, dsIdDaCo) {
  const goc = logic.boDau(ten).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20) || 'BANG';
  let id = goc, n = 2;
  while (dsIdDaCo.includes(id)) { id = goc + n; n++; }
  return id;
}

/** Tao bang hoi moi. Chi tai khoan CHU goi duoc. q: { id?, ten, saoChepTu? }.
 * Khong truyen id thi tu sinh ma tu ten. saoChepTu: id 1 bang co san de chep cau_hinh + lich_hoat_dong sang bang moi. */
async function taoBangHoi(nguoiGoi, q) {
  if (!nguoiGoi.chu) throw new Error('Chỉ tài khoản chủ mới tạo được bang hội');
  const ten = tenHopLe(q.ten);
  const ds = await dbio.moiBang();
  const dsId = ds.map(b => b.id);
  let id;
  if (q.id) {
    id = idHopLe(q.id);
    if (dsId.includes(id)) throw new Error('Mã bang hội đã tồn tại: ' + id);
  } else {
    id = sinhIdTuTen(ten, dsId);
  }
  const data = { ten, active: true, taoLuc: new Date().toISOString(), taoBoi: nguoiGoi.id };
  await dbio.ghiBang(id, data);
  if (q.saoChepTu && dsId.includes(q.saoChepTu)) {
    await dbio.chepCauHinhVaLich(q.saoChepTu, id);
  } else {
    // Bang hoan toan moi (khong sao chep): bat dau khong co loai hoat dong nao san, chu khong tu dung
    // 6 ma mac dinh (PLD/QUA/BOSS/MB/VTT/CTC) nhu truoc - chu bang tu them loai thi moi co.
    await dbio.datCauHinh(id, 'Danh_Sach_Loai', []);
  }
  return { ok: true, id, ten };
}

/** Sua ten va/hoac bat-tat active cua 1 bang da co. Chi tai khoan CHU. q: { id, ten?, active? } */
async function suaBangHoi(nguoiGoi, q) {
  if (!nguoiGoi.chu) throw new Error('Chỉ tài khoản chủ mới sửa được bang hội');
  const id = idHopLe(q.id);
  const ds = await dbio.moiBang();
  if (!ds.some(b => b.id === id)) throw new Error('Không tìm thấy bang hội: ' + id);
  const patch = {};
  if (q.ten !== undefined) patch.ten = tenHopLe(q.ten);
  if (q.active !== undefined) patch.active = !!q.active;
  if (!Object.keys(patch).length) throw new Error('Không có gì để sửa');
  await dbio.suaBang(id, patch);
  return { ok: true };
}

/** Danh sach bang hoi ma nguoi goi duoc thay: CHU thay het, nguoi khac chi thay bang minh co quyen.
 * Moi bang tra ve kem truong 'quyen' - 1 MANG cac quyen doc lap, vd ['CHAM_CONG','TINH_LUONG'] - de FE
 * tinh menu hien ra. Du lieu cu (1 chuoi) duoc tu dong chuyen thanh mang tuong duong (xem auth.chuanHoaQuyen). */
async function dsBang(nguoiGoi) {
  const ds = await dbio.moiBang();
  if (nguoiGoi.chu) return ds.map(b => Object.assign({}, b, { quyen: ['XEM', 'CHAM_CONG', 'TINH_LUONG', 'ADMIN_BANG', 'CHU'] }));
  const quyen = nguoiGoi.quyen || {};
  return ds.filter(b => quyen[b.id] && auth.chuanHoaQuyen(quyen[b.id]).length)
    .map(b => Object.assign({}, b, { quyen: auth.chuanHoaQuyen(quyen[b.id]) }));
}

module.exports = { taoBangHoi, suaBangHoi, dsBang, idHopLe, tenHopLe };
