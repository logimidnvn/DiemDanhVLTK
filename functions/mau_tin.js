// Port cua phan quan ly "Mau tin nhan" (Mau_Tin) trong Code.gs - khong dung toi Zalo API, chi CRUD Firestore.
'use strict';
const crypto = require('crypto');
const logic = require('./logic_thuan');
const dbio = require('./db');

/** Noi dung dang dung cua moi loai tin: mau Mac_Dinh trong mau_tin neu bang da co, khong thi dung mau goc MAU_GOC */
async function mauCua(guildId) {
  const rows = await dbio.layMauTin(guildId);
  const cf = await dbio.cauHinh(guildId);
  const m = {};
  Object.keys(logic.MAU_GOC).forEach(k => {
    const cua = rows.filter(r => r.Kind === k), mac = cua.find(r => logic.bat(r.Mac_Dinh)) || cua[0];
    m[k] = logic.mauMoi(k, mac ? String(mac.Noi_Dung || '') : String(cf['Mau_' + k] || ''));
  });
  return m;
}

/** Mau dang dung cua bang + mau goc + cac muc duoc phep chen (API cu, giu de tuong thich) */
async function xemMau(guildId) {
  const [m, cf] = await Promise.all([mauCua(guildId), dbio.cauHinh(guildId)]);
  const ra = {};
  Object.keys(logic.MAU_GOC).forEach(k => { ra[k] = { text: m[k] || logic.MAU_GOC[k], goc: logic.MAU_GOC[k], daSua: !!m[k], muc: logic.MUC[k] }; });
  return { ok: true, mau: ra, bang: cf.GUILD_NAME };
}

/** Danh sach mau tin kieu moi: nhieu mau tu dat ten cho moi loai */
async function dsMauTin(guildId) {
  const [rows, cf] = await Promise.all([dbio.layMauTin(guildId), dbio.cauHinh(guildId)]);
  const ra = Object.keys(logic.MAU_GOC).map(k => {
    const cua = rows.filter(r => r.Kind === k).sort((a, b) => a.Ten < b.Ten ? -1 : 1);
    if (cua.length) return cua.map(r => ({ id: r.ID, kind: k, ten: r.Ten, noiDung: logic.mauMoi(k, r.Noi_Dung), macDinh: logic.bat(r.Mac_Dinh), muc: logic.MUC[k] }));
    const old = logic.mauMoi(k, String(cf['Mau_' + k] || ''));
    return [{ id: '', kind: k, ten: logic.TEN_TIN[k] || 'Nối Zalo', noiDung: old || logic.MAU_GOC[k], macDinh: true, muc: logic.MUC[k] }];
  }).flat();
  return { ok: true, list: ra, bang: cf.GUILD_NAME };
}

function mauHopLe(kind, text) {
  if (!logic.MAU_GOC[kind]) throw new Error('Loại tin không hợp lệ');
  const t = String(text == null ? '' : text).replace(/\r/g, '').trim();
  if (t.length > 1500) throw new Error('Mẫu dài quá 1.500 ký tự');
  const la = (t.match(/\{[^{}]*\}/g) || []).map(x => x.slice(1, -1)).find(x => logic.MUC[kind].indexOf(x) < 0);
  if (la != null) throw new Error('Không có mục {' + la + '} cho tin này. Chạm các nút bên dưới để chèn đúng mục.');
  return t;
}

/** Them moi (khong truyen id) hoac sua (truyen id) 1 mau tin */
async function luuMauTin(q) {
  if (!logic.MAU_GOC[q.kind]) throw new Error('Loại tin không hợp lệ');
  const t = mauHopLe(q.kind, q.noiDung), ten = String(q.ten || '').trim().slice(0, 60) || (logic.TEN_TIN[q.kind] || q.kind);
  const rows = await dbio.layMauTin(q.guild), cungLoai = rows.filter(r => r.Kind === q.kind);
  const datMacDinh = async (id) => { for (const r of cungLoai) if (r.ID !== id && logic.bat(r.Mac_Dinh)) await dbio.ghiMauTin(q.guild, r.ID, { Mac_Dinh: false }); };

  if (q.id) {
    const r = rows.find(x => x.ID === q.id); if (!r) throw new Error('Không tìm thấy mẫu này');
    await dbio.ghiMauTin(q.guild, q.id, { Ten: ten, Noi_Dung: t, Updated_At: new Date().toISOString() });
    if (q.macDinh) { await datMacDinh(q.id); await dbio.ghiMauTin(q.guild, q.id, { Mac_Dinh: true }); }
    return { ok: true, id: q.id };
  }
  const id = crypto.randomUUID(), macDinh = !cungLoai.length || !!q.macDinh;
  await dbio.ghiMauTin(q.guild, id, { Kind: q.kind, Ten: ten, Noi_Dung: t, Mac_Dinh: macDinh, Updated_At: new Date().toISOString() });
  if (macDinh && cungLoai.length) await datMacDinh(id);
  return { ok: true, id };
}

/** Xoa 1 mau tin; phai con it nhat 1 mau cho moi loai */
async function xoaMauTin(q) {
  const rows = await dbio.layMauTin(q.guild), r = rows.find(x => x.ID === q.id);
  if (!r) return { ok: true };
  const cungLoai = rows.filter(x => x.Kind === r.Kind);
  if (cungLoai.length <= 1) throw new Error('Phải giữ ít nhất 1 mẫu cho loại tin này');
  await dbio.xoaMauTinDoc(q.guild, q.id);
  if (logic.bat(r.Mac_Dinh)) { const con = cungLoai.find(x => x.ID !== q.id); if (con) await dbio.ghiMauTin(q.guild, con.ID, { Mac_Dinh: true }); }
  return { ok: true };
}

/** API cu (1 mau/loai, luu trong cau_hinh): giu de tuong thich voi bang chua dung Mau_Tin nhieu mau */
async function luuMau(q) {
  const t = mauHopLe(q.kind, q.text);
  await dbio.datCauHinh(q.guild, 'Mau_' + q.kind, t === logic.MAU_GOC[q.kind] ? '' : t);
  return { ok: true };
}

module.exports = { mauCua, xemMau, dsMauTin, luuMauTin, xoaMauTin, mauHopLe, luuMau };
