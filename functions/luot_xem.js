// Luot xem trang luong cua nguoi choi: ai da mo, ai chua mo, hay bam vao dau. Chi ADMIN_BANG xem duoc.
// 1 doc cho moi bang moi tuan: luot_xem/{guild}_{chu nhat}, truong P: { "{stt}_{dau ten}": { n: so lan mo, l: mo gan nhat, c: xem sau khi chot, k: { DD, CT, TT, NK } } }.
// Trang luong tu gop: mo lai trong 30 phut khong bao, moi nut 1 tuan chi bao 1 lan. Moi lan bao = 1 luot doc + 1 luot ghi.
// Chi nhan bao tu may dung duoc phieu bang mat khau cua chinh nguoi do; quan tri mo ho khong co khoa may nen khong tinh. Giu tuan nay va tuan truoc.
'use strict';
const crypto = require('crypto');
const dbio = require('./db');
const logic = require('./logic_thuan');
const mk = require('./mat_khau');

const NUT = ['DD', 'CT', 'TT', 'NK']; // diem danh tung hoat dong, cach tinh kim, xem tuan truoc, ngan kho bang
const ref = (g, end) => dbio.db().collection('luot_xem').doc(g + '_' + end), homNay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const tuan = lui => logic.tuanCua(logic.congNgay(homNay(), -7 * lui), 'END');
const dau = ten => crypto.createHash('sha1').update(logic.khoa(ten) || String(ten || '')).digest('hex').slice(0, 8);

/** Trang luong bao: { ma | guild+stt, may, mo?: 1, chot?: ten tuan da chot dang xem, k?: [nut da bam] } */
async function ghiXem(q) {
  const t = await mk.tim(q); if (!t || mk.chan(q, t.r)) return { ok: false, code: 'BO_QUA' };
  const inc = dbio.FieldValue.increment(1), nay = tuan(0), truoc = tuan(1), khoa = t.stt + '_' + dau(t.r.Ingame_Canonical), p = {}, sua = w => (p[w.end] = p[w.end] || {});
  if (q.mo) Object.assign(sua(nay), { n: inc, l: Date.now() });
  const k = (Array.isArray(q.k) ? q.k : []).filter(x => NUT.indexOf(x) >= 0); if (k.length) sua(nay).k = Object.fromEntries(k.map(x => [x, 1]));
  [nay, truoc].forEach(w => { if (q.chot === w.sheet) sua(w).c = Date.now(); });
  await Promise.all(Object.keys(p).map(end => ref(t.g, end).set({ P: { [khoa]: p[end] } }, { merge: true })));
  return { ok: true };
}

/** Bang cho quan tri. q: { guild, lui: 0 tuan nay | 1 tuan truoc } */
async function xemLuotXem(q) {
  const lui = Number(q.lui) === 1 ? 1 : 0, w = tuan(lui), g = q.guild;
  const [ds, a, b, chot] = await Promise.all([dbio.layRoster(g), ref(g, w.end).get(), lui ? null : ref(g, tuan(1).end).get(), dbio.layTuanChot(g, w.sheet)]);
  const nguoi = ds.filter(r => r.Status !== 'LEFT' && r.Ingame_Canonical).sort((x, y) => x.STT - y.STT), ten = new Set(ds.map(r => dau(r.Ingame_Canonical)));
  // Doi STT: tim theo ten. Doi ten: tim theo STT, mien la ten cu khong phai cua nguoi khac.
  const gom = s => {
    const P = (s && s.exists && s.data().P) || {}, m = new Map();
    Object.keys(P).forEach(k => { const [stt, h] = k.split('_'), x = P[k], kk = ten.has(h) ? h : '#' + stt, o = m.get(kk) || { n: 0, l: 0, c: 0, k: {} };
      m.set(kk, { n: o.n + (Number(x.n) || 0), l: Math.max(o.l, Number(x.l) || 0), c: Math.max(o.c, Number(x.c) || 0), k: Object.assign({}, o.k, x.k) }); });
    return r => { const x = m.get(dau(r.Ingame_Canonical)), y = m.get('#' + r.STT); return x && y ? { n: x.n + y.n, l: Math.max(x.l, y.l), c: Math.max(x.c, y.c), k: Object.assign({}, x.k, y.k) } : x || y || null; };
  };
  const A = gom(a), B = gom(b);
  return { ok: true, start: w.start, end: w.end, lui, daChot: !!(chot && chot.Status === 'LOCKED'),
    list: nguoi.map(r => { const x = A(r) || { n: 0, l: 0, c: 0, k: {} }, y = B(r); return { stt: r.STT, ten: r.Ingame_Canonical, n: x.n, l: x.l, c: x.c, k: Object.keys(x.k), cu: y ? Math.max(y.l, y.c) : 0 }; }) };
}
/** Thu 2 hang tuan, goi tu ham hen gio: bo cac tuan cu hon tuan truoc */
async function donCu() { const ds = await dbio.moiBang(); await Promise.all(ds.reduce((a, b) => a.concat([2, 3, 4].map(n => ref(b.id, tuan(n).end).delete())), [])); }

module.exports = { ghiXem, xemLuotXem, donCu };
