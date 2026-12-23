// Quan ly bang hoi (guild): tao moi, sua, liet ke. Doc 'guilds/{id}' la metadata cua 1 bang.
'use strict';
const dbio = require('./db');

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

/** Tao bang hoi moi. Chi tai khoan CHU goi duoc. q: { id, ten } */
async function taoBangHoi(nguoiGoi, q) {
  if (!nguoiGoi.chu) throw new Error('Chỉ tài khoản chủ mới tạo được bang hội');
  const id = idHopLe(q.id);
  const ten = tenHopLe(q.ten);
  const ds = await dbio.moiBang();
  if (ds.some(b => b.id === id)) throw new Error('Mã bang hội đã tồn tại: ' + id);
  const data = { ten, active: true, taoLuc: new Date().toISOString(), taoBoi: nguoiGoi.id };
  await dbio.ghiBang(id, data);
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

/** Danh sach bang hoi ma nguoi goi duoc thay: CHU thay het, nguoi khac chi thay bang minh co quyen */
async function dsBang(nguoiGoi) {
  const ds = await dbio.moiBang();
  if (nguoiGoi.chu) return ds;
  const quyen = nguoiGoi.quyen || {};
  return ds.filter(b => quyen[b.id]);
}

module.exports = { taoBangHoi, suaBangHoi, dsBang, idHopLe, tenHopLe };
