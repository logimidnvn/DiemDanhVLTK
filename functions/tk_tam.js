// Mat khau tam cho tai khoan quan ly (khac mat_khau.js: cai do la mat khau xem luong cua nguoi choi) va thu ky cua bang thue.
//   users/{id}.Tam : { D: so lan da vao, S: so lan nhap sai, L: luc cap, P: ban bam phien, PH: phien het han }. Co Tam = dang dung mat khau tam, mat khau cu het tac dung
//     Vao bang mat khau tam: lan 1 den 4 duoc bam "De sau" (vaoTam, cap 1 phien 12 gio), lan thu 5 bat buoc doi (doiMKTam). Phien khong phai mat khau, het gio la phai vao lai.
//   users/{id}.ThuKy = id bang : thu ky do bang truong thue tu tao, toi da 2 nguoi. Danh sach nam trong guilds/{g}.Tm.TK de dem dung ca khi hai may bam cung luc
'use strict';
const crypto = require('crypto');
const dbio = require('./db');
const auth = require('./auth');
const TAM_MAX = 5, SAI_MAX = 10, HAN = 7 * 864e5, PHIEN = 12 * 36e5, THU_KY_MAX = 2, VIEC = ['CHAM_CONG', 'TINH_LUONG'];

const col = t => dbio.db().collection(t), luc = () => new Date().toISOString();
const ID = /^[a-z0-9]{3,20}$/, sachId = v => String(v || '').toLowerCase().trim(), soTam = v => { const s = String(v || '').replace(/\s/g, ''); return /^\d{6}$/.test(s) ? s : ''; };
/** Dat mat khau tam vao u, tra ve mat khau de gui di (chi hien 1 lan) */
function datTam(u) { const mk = String(crypto.randomInt(100000, 1000000)); auth.datMatKhau(u, mk); u.Tam = { D: 0, S: 0, L: luc() }; return mk; }

/** Kiem mat khau tam trong 1 giao dich. fn(u, t, r): lam gi khi dung. Khong phai mat khau tam thi null */
async function voiTam(q, fn) {
  const id = sachId(q.user), mk = soTam(q.key); if (!ID.test(id) || !mk) return null; const r = col('users').doc(id);
  return dbio.db().runTransaction(async t => {
    const s = await t.get(r), u = s.exists ? s.data() : null; if (!u || !u.active || !u.Tam) return null;
    if (u.Tam.S >= SAI_MAX || Date.now() - Date.parse(u.Tam.L) > HAN) return { ok: false, code: 'LOI', message: 'Mật khẩu tạm hết dùng được, nhờ cấp mật khẩu tạm mới.' };
    if (auth.bam(u.muoi, mk) !== u.hash) { t.set(r, Object.assign({}, u, { Tam: Object.assign({}, u.Tam, { S: u.Tam.S + 1 }) })); return null; }
    return fn(u, t, r);
  });
}
/** Dang nhap bang mat khau tam: bao web hien man doi mat khau, chua tinh la 1 lan vao */
const xemTam = q => voiTam(q, u => ({ ok: false, code: 'MK_TAM', lan: Math.min(u.Tam.D + 1, TAM_MAX), toiDa: TAM_MAX }));
/** "De sau, vao luon": tinh 1 lan, cap phien */
async function vaoTam(q) {
  const kq = await voiTam(q, (u, t, r) => {
    if (u.Tam.D + 1 >= TAM_MAX) return { ok: false, code: 'MK_TAM', lan: TAM_MAX, toiDa: TAM_MAX };
    const P = 'tam.' + crypto.randomBytes(24).toString('base64url'); t.set(r, Object.assign({}, u, { Tam: Object.assign({}, u.Tam, { D: u.Tam.D + 1, S: 0, P: auth.bam(u.muoi, P), PH: Date.now() + PHIEN }) })); return { ok: true, phien: P };
  });
  return kq || { ok: false, code: 'SAI_DANG_NHAP' };
}
async function doiMKTam(q) {
  const moi = String(q.moi == null ? '' : q.moi).trim(); if (moi.length < 8 || moi.length > 40) throw new Error('Mật khẩu từ 8 đến 40 ký tự'); if (moi === soTam(q.key)) throw new Error('Mật khẩu mới phải khác mật khẩu tạm');
  const kq = await voiTam(q, (u, t, r) => { const x = Object.assign({}, u); auth.datMatKhau(x, moi); t.set(r, x); return { ok: true }; }); return kq || { ok: false, code: 'SAI_DANG_NHAP' };
}

const laBangTruong = (b, u) => !!(b && b.Tm && b.Tm.Chu === u.id);
/** Tai khoan chu cap cho moi khach; bang truong thue cap cho thu ky cua minh. q: { id } */
async function capMKTam(u, q) {
  const id = sachId(q.id), r = col('users').doc(ID.test(id) ? id : '_'); let mk, ten;
  await dbio.db().runTransaction(async t => {
    const s = await t.get(r), x = s.exists ? Object.assign({}, s.data()) : null; let duoc = !!(x && !x.chu && u.chu);
    if (x && !x.chu && !u.chu && x.ThuKy) { const b = await t.get(col('guilds').doc(x.ThuKy)); duoc = b.exists && laBangTruong(b.data(), u) && (b.data().Tm.TK || []).indexOf(id) >= 0; }
    if (!duoc) throw new Error('Không tìm thấy tài khoản này trong bang của bạn'); ten = x.ten; mk = datTam(x); t.set(r, x);
  });
  return { ok: true, id, ten, mk, toiDa: TAM_MAX, _nk: 'Cấp mật khẩu tạm cho tài khoản ' + id };
}

/* ----- thu ky cua bang thue ----- */
async function xemThuKy(q) {
  const s = await col('guilds').doc(q.guild).get(), b = s.exists ? s.data() : {}; if (!b.Tm) throw new Error('Bang này do tài khoản chủ cấp tài khoản');
  const ds = (await Promise.all((b.Tm.TK || []).map(id => dbio.layUser(id)))).filter(Boolean);
  return { ok: true, toiDa: THU_KY_MAX, list: ds.map(u => ({ id: u.id, ten: u.ten, viec: auth.chuanHoaQuyen((u.quyen || {})[q.guild]).filter(k => VIEC.indexOf(k) >= 0), tam: !!u.Tam })) };
}
/** q: { guild, id, ten, viec: [CHAM_CONG, TINH_LUONG] } */
async function themThuKy(q) {
  const id = sachId(q.id), ten = auth.tenHienThi(q.ten), viec = VIEC.filter(k => Array.isArray(q.viec) && q.viec.indexOf(k) >= 0); let mk;
  if (!ID.test(id)) throw new Error('Tên đăng nhập 3-20 ký tự, chỉ chữ thường và số'); if (!viec.length) throw new Error('Chọn ít nhất 1 việc cho thư ký');
  await dbio.db().runTransaction(async t => {
    const rB = col('guilds').doc(q.guild), rU = col('users').doc(id), sB = await t.get(rB), sU = await t.get(rU), sD = await t.get(col('tm_dang_ky').doc(id)), b = sB.exists ? sB.data() : {};
    if (!b.Tm) throw new Error('Bang này do tài khoản chủ cấp tài khoản'); const TK = b.Tm.TK || []; if (TK.length >= THU_KY_MAX) throw new Error('Mỗi bang tối đa ' + THU_KY_MAX + ' thư ký, xoá bớt một người trước');
    if (sU.exists || (sD.exists && sD.data().TT === 'CHO')) throw new Error('Tên đăng nhập này đã có người dùng, chọn tên khác');
    const u = { ten, quyen: { [q.guild]: ['XEM'].concat(viec) }, active: true, taoLuc: luc(), Thue: true, ThuKy: q.guild }; mk = datTam(u); t.set(rU, u); t.set(rB, { Tm: Object.assign({}, b.Tm, { TK: TK.concat(id) }) }, { merge: true });
  });
  dbio.quenBang(); return { ok: true, id, ten, mk, toiDa: TAM_MAX, _nk: 'Thêm thư ký ' + ten + ' (' + id + ')' };
}
async function xoaThuKy(q) {
  const id = sachId(q.id); let ten = id;
  await dbio.db().runTransaction(async t => {
    const rB = col('guilds').doc(q.guild), rU = col('users').doc(ID.test(id) ? id : '_'), sB = await t.get(rB), sU = await t.get(rU), Tm = sB.exists && sB.data().Tm; if (!Tm || (Tm.TK || []).indexOf(id) < 0) throw new Error('Không tìm thấy thư ký này');
    if (sU.exists && sU.data().ThuKy === q.guild) { ten = sU.data().ten; t.delete(rU); } t.set(rB, { Tm: Object.assign({}, Tm, { TK: Tm.TK.filter(x => x !== id) }) }, { merge: true });
  });
  dbio.quenBang(); return { ok: true, _nk: 'Xoá thư ký ' + ten + ' (' + id + ')' };
}

module.exports = { xemTam, vaoTam, doiMKTam, capMKTam, xemThuKy, themThuKy, xoaThuKy, THU_KY_MAX };
