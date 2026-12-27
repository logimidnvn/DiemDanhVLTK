// Mat khau xem luong cua nguoi choi. Nam trong truong MK cua doc thanh_vien nen doi STT thi mat khau di theo dung nguoi, va xemMa khong ton them luot doc nao.
//  - Lan dau tu tao; may da vao duoc cap 1 khoa may (Y) de lan sau vao thang; may la phai nhap mat khau. Roi bang hoac bi xoa thi khong vao duoc.
//  - Thu ky cap lai: 6 so ngau nhien, la mat khau tam, dung toi da 5 lan, lan thu 5 bat buoc tao mat khau moi. Trong luc dung mat khau tam thi may chua duoc nho.
//  - Kiem tra bang ban bam (scrypt). Ban ma hoa (E, khoa lay tu bien bi mat cua may chu) chi de thu ky xem va gui lai khi nguoi choi quen.
// Cac lenh o day KHONG tang so dem nho_dem: danh sach thanh vien khong hien mat khau nen khong can doc lai, giu luot doc mien phi.
'use strict';
const crypto = require('crypto');
const dbio = require('./db');

const SAI_MAX = 5, KHOA = 15 * 6e4, TAM_MAX = 5, PHIEN = 30 * 6e4;
const nay = () => new Date().toISOString(), ma32 = () => crypto.randomBytes(24).toString('base64url');
const bam = (muoi, mk) => new Promise((ok, loi) => crypto.scrypt(mk, muoi, 32, (e, b) => (e ? loi(e) : ok(b.toString('hex')))));
const giong = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y); };
const sach = mk => String(mk == null ? '' : mk).normalize('NFC').trim(); // ban phim dien thoai hay tu them dau cach o cuoi
function hopLe(mk) { const s = sach(mk); if (s.length < 6 || s.length > 40) throw new Error('Mật khẩu từ 6 đến 40 ký tự'); return s; }

const khoaMH = () => crypto.createHash('sha256').update('mk-xem-luong|' + (process.env.ZALO_BOT_TOKEN || '')).digest();
function maHoa(s) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', khoaMH(), iv), d = Buffer.concat([c.update(s, 'utf8'), c.final()]); return [iv, c.getAuthTag(), d].map(x => x.toString('base64')).join('.'); }
function giaiMa(e) { try { const [iv, tag, d] = String(e).split('.').map(x => Buffer.from(x, 'base64')), c = crypto.createDecipheriv('aes-256-gcm', khoaMH(), iv); c.setAuthTag(tag); return Buffer.concat([c.update(d), c.final()]).toString('utf8'); } catch (x) { return ''; } }

async function banMoi(mk, them) { const M = crypto.randomUUID(); return Object.assign({ M, H: await bam(M, mk), E: maHoa(mk), L: nay(), T: false, D: 0, S: 0, K: 0, Y: ma32(), P: '', PH: 0 }, them); }

/** Tim nguoi theo ma dinh danh, hoac guild + stt. Tra ve { g, stt, ref, r } hoac null */
async function tim(q) {
  const ma = String(q.ma || '').trim(), cua = (g, stt) => dbio.db().collection('guilds').doc(g).collection('thanh_vien').doc(String(stt));
  if (ma) { const s = await dbio.db().collectionGroup('thanh_vien').where('Activation_Code', '==', ma).limit(1).get(); if (s.empty) return null; const d = s.docs[0], g = d.ref.parent.parent.id; return { g, stt: Number(d.id), ref: cua(g, d.id), r: d.data() }; }
  const g = String(q.guild || ''), stt = Number(q.stt); if (!/^\w{1,40}$/.test(g) || !Number.isInteger(stt) || stt < 1 || stt > 99999) return null;
  const ref = cua(g, stt), d = await ref.get(); return d.exists ? { g, stt, ref, r: d.data() } : null;
}
/** May nay co duoc xem khong. null = duoc; nguoc lai la ma loi de trang hien man hinh tao / nhap mat khau */
function chan(q, r) {
  if (r.Status === 'LEFT') return 'DA_ROI';
  const k = r.MK; if (!k) return 'TAO_MK';
  if (!k.T && giong(q.may, k.Y)) return null;
  if (k.T && k.D < TAM_MAX && Date.now() < k.PH && giong(q.may, k.P)) return null;
  return 'CAN_MK';
}

const loi = (code, x) => Object.assign({ ok: false, code }, x);
/** Chay trong giao dich: hai may bam cung luc van dem dung */
async function voi(q, fn) {
  const t0 = await tim(q); if (!t0) return loi('MA_SAI');
  return dbio.db().runTransaction(async t => {
    const s = await t.get(t0.ref); if (!s.exists) return loi('MA_SAI'); const r = s.data(); if (r.Status === 'LEFT') return loi('DA_ROI');
    const kq = await fn(r, MK => t.set(t0.ref, { MK }, { merge: true }));
    if (kq.ok) Object.assign(kq, { ma: r.Activation_Code }); return Object.assign(kq, { _ai: { g: t0.g, stt: t0.stt, ten: r.Ingame_Canonical } });
  });
}

/** Nguoi choi tu tao lan dau. q: { ma | guild+stt, mk } */
async function taoMK(q) {
  const mk = hopLe(q.mk), k = await banMoi(mk);
  return voi(q, async (r, ghi) => { if (r.MK) return loi('CAN_MK'); ghi(k); return { ok: true, may: k.Y }; });
}
/** Nhap mat khau tren may la. q: { ma | guild+stt, mk } */
async function vaoMK(q) {
  const mk = sach(q.mk).slice(0, 80);
  return voi(q, async (r, ghi) => {
    const k = r.MK; if (!k) return loi('TAO_MK');
    if (k.K > Date.now()) return loi('KHOA', { phut: Math.ceil((k.K - Date.now()) / 6e4) });
    if (!giong(await bam(k.M, mk), k.H)) {
      const S = (Number(k.S) || 0) + 1, het = S >= SAI_MAX; ghi(Object.assign({}, k, { S: het ? 0 : S, K: het ? Date.now() + KHOA : 0 }));
      return het ? loi('KHOA', { phut: KHOA / 6e4 }) : loi('SAI_MK', { con: SAI_MAX - S });
    }
    if (!k.T) { const E = giaiMa(k.E) === mk ? k.E : maHoa(mk); if (k.S || k.K || E !== k.E) ghi(Object.assign({}, k, { S: 0, K: 0, E })); return { ok: true, may: k.Y }; }
    if (k.D >= TAM_MAX) return loi('TAM_HET');
    const D = k.D + 1, P = ma32(); ghi(Object.assign({}, k, { S: 0, K: 0, D, P, PH: Date.now() + PHIEN }));
    return { ok: true, tam: true, con: TAM_MAX - D, may: P };
  });
}
/** Tu mat khau tam tao mat khau moi. q: { ma | guild+stt, may: phien vua nhan, mk } */
async function doiMK(q) {
  const mk = hopLe(q.mk), moi = await banMoi(mk);
  return voi(q, async (r, ghi) => {
    const k = r.MK; if (!k || !k.T || Date.now() > k.PH || !giong(q.may, k.P)) return loi(k ? 'CAN_MK' : 'TAO_MK');
    if (giong(await bam(k.M, mk), k.H)) throw new Error('Mật khẩu mới phải khác mật khẩu tạm');
    ghi(moi); return { ok: true, may: moi.Y };
  });
}

/* ----- phan thu ky ----- */
async function cua(q) { const t = await tim({ guild: q.guild, stt: q.stt }); if (!t) throw new Error('Không có STT ' + q.stt); return t; }
async function xemMK(q) {
  const k = (await cua(q)).r.MK; if (!k) return { ok: true, co: false };
  return { ok: true, co: true, mk: giaiMa(k.E), tam: !!k.T, dung: Number(k.D) || 0, toiDa: TAM_MAX, luc: k.L, khoa: k.K > Date.now() };
}
async function capMK(q, by) {
  const t = await cua(q); if (t.r.Status === 'LEFT') throw new Error('Người này đã rời bang');
  const mk = String(crypto.randomInt(100000, 1000000)), k = await banMoi(mk, { T: true, B: by || '' });
  await t.ref.set({ MK: k }, { merge: true });
  return { ok: true, co: true, mk, tam: true, dung: 0, toiDa: TAM_MAX, luc: k.L, khoa: false, _nk: 'Cấp mật khẩu tạm cho STT ' + t.stt + ' ' + t.r.Ingame_Canonical };
}

module.exports = { tim, chan, taoMK, vaoMK, doiMK, xemMK, capMK };
