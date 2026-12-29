// San dau: nguoi choi tu tra gia tren web, het gio thi khoa, Thu ky xac nhan thi thanh khoan THU nhu dau gia nhap tay (dau_gia.js).
// Moi bang 1 doc guilds/{guild}/san_dau/chung { V, M: { id: mon }, G: { khoa ten: vat pham }, C: [ma lenh gan day] }: xem = 1 luot doc, tra gia = 1 luot ghi.
//   mon: { p: ma phien (cac mon mo cung 1 lan), ten, sl, kd, b, n: ma hoat dong, nt: ten hoat dong, het: ms, L: [luot, moi nhat dung dau], Bo: [luot cua nguoi khong lay], X, By, Luc }
//   vat pham: { ten, kd, b: khoi diem, buoc gia cua 1 cai (lan mo gan nhat, hoac dat tay trong danh sach), sl: so luong cua lan do, n: hoat dong, luc, ban: gia ban 1 cai, ds: 1 neu nam trong danh sach cua bang, tt: thu tu, tay: 1 neu gia dat tay }
//   luot: { k: ma luot, i: ma nguoi (ND, di theo nguoi khi doi STT, doi ten), s: STT luc tra, t: ten luc tra, g: gia, l: ms, d: ma may, m: 1 neu mat khau vua tao/cap trong 2 gio }
//   X: '' chua xong | 'NHAN' da nhan kim | 'TON' vao hang ton | 'XOA'
// Luat gia: cao hon gia hien tai, chia het cho buoc gia, truoc gio chot tinh theo dong ho may chu. Khong gia han, khong rut gia.
// Ma may (d) va dau mat khau (m) chi quan tri thay, de canh bao nghi ngo. Nguoi choi chi thay ten, gia, gio.
'use strict';
const crypto = require('crypto');
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const mk = require('./mat_khau');
const payroll = require('./payroll');
const dg = require('./dau_gia');
const { ghiTuan } = require('./khoa_tuan');

const NGAY = 864e5, PHUT = 6e4, TREN = 1e7, MO_MAX = 80, GIU = 14 * NGAY, CHO_CHOT = 3000; // sau gio chot 3 giay moi cho xac nhan, de luot dang ghi kip vao
const ref = g => dbio.db().collection('guilds').doc(String(g)).collection('san_dau').doc('chung');
const ma = n => crypto.randomBytes(n || 5).toString('hex'), chu = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const ngayVN = t => new Date(t + 7 * 36e5).toISOString().slice(0, 10), tuanCua = t => logic.tuanCua(ngayVN(t), 'END'), so = n => logic.so(logic.tron(n, 2));
const loi = t => { throw new Error(t); };

/* ----- ban nho trong RAM va giao dich ----- */
const ram = new Map(), hang = new Map(), trong0 = () => ({ V: 0, M: {}, G: {}, C: [] });
const chuan = d => Object.assign(trong0(), d);
/** Doc ban dau gia, dung lai ban trong RAM neu chua qua tuoi (ms) */
function lay(g, tuoi) {
  const c = ram.get(g); if (c && Date.now() - c.luc < tuoi) return c.p;
  const x = { luc: Date.now(), p: ref(g).get().then(s => chuan(s.exists ? s.data() : null)) }; ram.set(g, x);
  x.p.catch(() => { if (ram.get(g) === x) ram.delete(g); }); return x.p;
}
const gan = d => { const n = Date.now(); return Object.values(d.M).some(m => !m.X && m.het > n - 1e4 && m.het - n < 5 * PHUT); };
const xem = async g => { const c = ram.get(g), d = c && await c.p.catch(() => null); return lay(g, d && !gan(d) ? 15e3 : 2e3); };
/** Sua ban dau gia trong 1 giao dich. fn(d, t): doi thang vao d, nem loi thi khong ghi gi. tuan: co thi khoa theo tuan luong */
function sua(g, fn, tuan) {
  const viec = async () => {
    let d = null; const lam = async t => { const s = await t.get(ref(g)); d = chuan(s.exists ? JSON.parse(JSON.stringify(s.data())) : null); const kq = await fn(d, t); if (!kq || !kq._thoi) { d.V++; t.set(ref(g), d); } return kq; };
    const kq = await (tuan ? ghiTuan(g, tuan, 'Tuần này đã chốt lương', lam) : dbio.db().runTransaction(lam));
    ram.set(g, { luc: Date.now(), p: Promise.resolve(d) }); return kq;
  };
  const truoc = hang.get(g) || Promise.resolve(), nay = truoc.then(viec, viec); // xep hang trong may chu nay, bot phai chay lai giao dich luc nhieu nguoi cung tra
  hang.set(g, nay.catch(() => {})); return nay;
}
const mon = (d, id) => d.M[String(id)] && d.M[String(id)].X !== 'XOA' ? d.M[String(id)] : loi('Món này không còn trên sàn');
const dang = (m, n) => !m.X && m.het > (n || Date.now()), ke = m => (m.L[0] ? (Math.floor(m.L[0].g / m.b) + 1) * m.b : m.kd);

/* ----- phia nguoi choi ----- */
const phien = new Map();
/** Nguoi dang xem la ai. Nho 10 phut de trang tu hoi lai khong ton luot doc */
async function nguoiXem(q, moi) {
  const k = (q.ma || q.guild + '|' + q.stt) + '|' + q.may, c = phien.get(k); if (!moi && c && Date.now() - c.luc < 10 * PHUT) return c;
  const t = await mk.tim(q); if (!t || mk.chan(q, t.r)) return null;
  const x = { luc: Date.now(), g: t.g, stt: t.stt, ref: t.ref, r: { ND: t.r.ND || '', Ingame_Canonical: t.r.Ingame_Canonical, MK: { L: (t.r.MK || {}).L } } };
  if (phien.size >= 2000) phien.delete(phien.keys().next().value); phien.set(k, x); return x;
}
function choNguoi(d, nd) {
  const n = Date.now(), dau = Date.parse(tuanCua(n).start + 'T00:00:00+07:00');
  const L = Object.keys(d.M).map(id => [id, d.M[id]]).filter(([, m]) => m.X !== 'XOA' && (!m.X ? m.het > n || m.L.length || m.het >= dau : m.het >= dau)).map(([id, m]) => ({ id, p: m.p || '', ten: m.ten, sl: m.sl, kd: m.kd, b: m.b, het: m.het, x: m.X === 'TON' ? 'TON' : m.X === 'NHAN' && m.L[0] && nd && m.L[0].i === nd ? 'NHAN' : '', L: m.L.map(l => Object.assign({ s: l.s, t: l.t, g: l.g, l: l.l }, nd && l.i === nd ? { me: 1 } : {})) }));
  return { v: d.V, nay: n, list: L };
}
/** q: { ma | guild+stt, may, v? } */
async function sanNC(q) {
  const x = await nguoiXem(q); if (!x) return { ok: false, code: 'CAN_MK' };
  const d = await xem(x.g); if (q.v != null && Number(q.v) === d.V) return { ok: true, v: d.V, nay: Date.now(), nhu: 1 };
  return Object.assign({ ok: true }, choNguoi(d, x.r.ND));
}
/** Ma nguoi, tao 1 lan duy nhat khi tra gia lan dau, nam trong doc thanh_vien nen di theo nguoi */
async function maNguoi(x) {
  if (x.r.ND) return x.r.ND;
  return (x.r.ND = await nho.ghi([x.g], ['khac'], () => dbio.db().runTransaction(async t => { const s = await t.get(x.ref), cu = s.exists && s.data().ND; if (cu) return cu; const m = ma(6); t.set(x.ref, { ND: m }, { merge: true }); return m; })));
}
/** q: { ma | guild+stt, may, id, gia, d: ma may ngau nhien } */
async function traGia(q) {
  const luc = Date.now(), x = await nguoiXem(q, true); if (!x) return { ok: false, code: 'CAN_MK' };
  const gia = Number(q.gia), nd = await maNguoi(x), may = /^[a-z0-9]{6,20}$/.test(q.d || '') ? q.d : '', moi = x.r.MK.L && luc - Date.parse(x.r.MK.L) < 2 * 60 * PHUT;
  let bao = '';
  try {
    if (await require('./thuong_mai').daKhoa(x.g)) loi('Bang tạm ngừng dùng hệ thống, chưa trả giá được');
    await sua(x.g, d => {
      const m = d.M[String(q.id)]; if (!m || m.X === 'XOA') loi('Món này không còn trên sàn');
      if (m.X || m.het <= luc) loi('Đã hết giờ, không nhận thêm');
      const dau = m.L[0]; if (dau && dau.i === nd) { if (dau.g === gia) return { _thoi: 1 }; loi('Bạn đang dẫn đầu rồi'); } // bam 2 lan do mang cham
      if (!Number.isInteger(gia) || gia <= 0 || gia > TREN) loi('Số kim không hợp lệ');
      if (gia < ke(m)) loi('Phải trả từ ' + so(ke(m)) + ' kim trở lên'); if (gia % m.b) loi('Giá phải chia hết cho ' + so(m.b));
      if (m.L.length >= 400) loi('Món này đã quá nhiều lượt trả');
      m.L.unshift(Object.assign({ k: ma(3), i: nd, s: x.stt, t: x.r.Ingame_Canonical, g: gia, l: luc, d: may }, moi ? { m: 1 } : {}));
    });
  } catch (e) { bao = e.message; }
  return Object.assign({ ok: !bao }, bao ? { code: 'GIA', message: bao } : {}, choNguoi(await lay(x.g, bao ? 0 : 5e3), nd));
}
/** Cho phieu luong: may mon dang mo, minh con phai giao bao nhieu */
async function tomNguoi(g, r) {
  const d = await lay(g, PHUT), n = Date.now(), L = Object.values(d.M), cua = L.filter(m => !m.X && m.het <= n && m.L[0] && r.ND && m.L[0].i === r.ND);
  const mo = L.filter(m => dang(m, n)).length; return mo || cua.length ? { mo, no: cua.reduce((a, m) => a + m.L[0].g, 0), so: cua.length } : null;
}

/* ----- phia quan tri ----- */
/** Tim nguoi hien tai theo ma nguoi; chua thay (ban nho cu) thi theo STT va ten luc tra */
function timNguoi(roster) {
  const N = new Map(), T = new Map(); roster.forEach(r => { if (r.ND) N.set(r.ND, r); T.set(Number(r.STT) + '|' + logic.khoa(r.Ingame_Canonical), r); });
  return l => N.get(l.i) || T.get(l.s + '|' + logic.khoa(l.t)) || null;
}
/** Dieu can de y cua 1 mon */
function ruiRo(m, d, tim) {
  const R = [], dau = m.L[0]; if (!dau) return R; const may = {};
  m.L.forEach(l => { if (l.d) (may[l.d] = may[l.d] || new Map()).set(l.i, l.s + '. ' + l.t); });
  Object.values(may).filter(x => x.size > 1).forEach(x => R.push({ k: 'MAY', t: [...x.values()].slice(0, 4).join(' và ') + ' trả giá từ cùng một máy' }));
  const r = tim(dau); if (r ? r.Status === 'LEFT' : true) R.push({ k: 'ROI', t: dau.t + (r ? ' đã rời bang' : ' không còn trong danh sách bang') });
  if (dau.m) R.push({ k: 'MK', t: 'Mật khẩu của ' + dau.t + ' mới tạo hoặc mới cấp lại lúc trả giá' });
  const cu = d.G[logic.khoa(m.ten)]; if (cu && cu.ban > 0 && dau.g / m.sl >= cu.ban * 3) R.push({ k: 'CAO', t: 'Giá cao gấp ' + so(Math.round(dau.g / m.sl / cu.ban * 10) / 10) + ' lần lần bán trước' });
  return R;
}
/** q: { guild } */
async function xemSan(q) {
  const g = q.guild; let d = await xem(g); const n = Date.now(), het = Object.keys(d.M).filter(id => !d.M[id].X && !d.M[id].L.length && d.M[id].het + CHO_CHOT < n);
  if (het.length) { await nho.ngoai(() => vaoTon(g, het)); d = await lay(g, 5e3); }
  const [roster, ng] = await Promise.all([dbio.layRoster(g), dg.nguon(g)]), tim = timNguoi(roster), dau = Date.parse(tuanCua(n).start + 'T00:00:00+07:00');
  return {
    ok: true, v: d.V, nay: n, nguon: ng.loai.map(l => ({ ma: l.ma, ten: l.ten })).concat(ng.giai.map(x => ({ ma: x.ma, ten: x.ten, tl: Number(x.tl) }))),
    gia: xepVP(d.G),
    list: Object.keys(d.M).map(id => [id, d.M[id]]).filter(([, m]) => m.X !== 'XOA' && (!m.X || m.het >= dau)).map(([id, m]) => {
      const r = m.L[0] && tim(m.L[0]);
      return { id, p: m.p || '', ten: m.ten, sl: m.sl, kd: m.kd, b: m.b, n: m.n, nt: m.nt, het: m.het, x: m.X || '', by: m.XB || '', ai: r ? { s: Number(r.STT), t: r.Ingame_Canonical } : m.L[0] ? { s: m.L[0].s, t: m.L[0].t } : null, L: m.L.map(l => ({ k: l.k, s: l.s, t: l.t, g: l.g, l: l.l, i: l.i })), rr: m.X ? [] : ruiRo(m, d, tim) };
    })
  };
}

/** Vat pham cho form: mon da co gia (moi mo truoc) len dau, roi toi danh sach cua bang. Mon trong danh sach luon co mat, mon cu khac lay 60 */
function xepVP(G) {
  const L = Object.values(G).sort((a, b) => (b.kd > 0) - (a.kd > 0) || (b.luc || 0) - (a.luc || 0) || (a.tt || 0) - (b.tt || 0)); let c = 0; return L.filter(x => x.ds || c++ < 60);
}
/** Sua danh sach vat pham cua bang. gia, b la cua ca sl cai (khong gui sl: cua 1 cai), luu lai thanh don gia; bo trong thi chua co gia.
 * q: { guild, them: [{ ten, gia?, sl? }] } | { guild, sua: { cu: ten cu, ten, sl, gia, b, n } } | { guild, xoa: ten } */
async function luuVatPham(q) {
  const gia = v => { if (v == null || v === '') return 0; const n = Number(v); if (!(n > 0) || n > TREN) loi('Giá không hợp lệ'); return Math.round(n * 1e4) / 1e4; }, ten = v => { const t = chu(v, 60); if (!logic.khoa(t)) loi('Thiếu tên vật phẩm'); return t; };
  const soL = v => { if (v == null || v === '') return 1; const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 1e6) loi('Số lượng không hợp lệ'); return n; };
  const datGia = (o, sl, kd, b) => { if (kd && b > kd) loi('Bước giá phải nhỏ hơn khởi điểm'); kd /= sl; b /= sl; if (Math.abs(kd - (o.kd || 0)) > 1e-9 || sl !== (o.sl || 1)) { o.sl = kd && sl > 1 ? sl : 0; o.tay = kd ? 1 : 0; } if (kd) o.kd = kd; else delete o.kd; if (kd && b) o.b = b; else delete o.b; };
  if (Array.isArray(q.them)) {
    const M = q.them.map(x => ({ ten: ten((x || {}).ten), kd: gia((x || {}).gia), sl: soL((x || {}).sl) })); if (!M.length || M.length > 100) loi(M.length ? 'Tối đa 100 món mỗi lần' : 'Chưa có món nào');
    return sua(q.guild, d => {
      let tt = Math.max(0, ...Object.values(d.G).map(x => x.tt || 0)), moi = 0;
      M.forEach(m => { const k = logic.khoa(m.ten), o = d.G[k] = d.G[k] || { ten: m.ten, luc: 0 }; if (!o.ds) { o.ds = 1; o.tt = ++tt; moi++; } if (m.kd) datGia(o, m.sl, m.kd, 0); });
      if (Object.values(d.G).filter(x => x.ds).length > 150) loi('Danh sách tối đa 150 món'); return { ok: true, moi, _nk: 'Thêm ' + moi + ' vật phẩm đấu giá' };
    });
  }
  if (q.sua) {
    const s = q.sua, t = ten(s.ten), sl = soL(s.sl), kd = gia(s.gia), b = gia(s.b), ng = s.n ? await dg.nguon(q.guild) : null; if (ng && !ng.loai.concat(ng.giai).some(y => y.ma === s.n)) loi('Chọn hoạt động');
    return sua(q.guild, d => { const c = logic.khoa(s.cu), k = logic.khoa(t), o = d.G[c]; if (!o) loi('Món này không còn trong danh sách'); if (k !== c && d.G[k]) loi('Đã có món ' + d.G[k].ten); delete d.G[c]; o.ten = t; if (!o.ds) { o.ds = 1; o.tt = Math.max(0, ...Object.values(d.G).map(x => x.tt || 0)) + 1; } datGia(o, sl, kd, b); if (s.n) o.n = s.n; else delete o.n; d.G[k] = o; return { ok: true, _nk: 'Sửa vật phẩm đấu giá ' + t }; });
  }
  return sua(q.guild, d => { const k = logic.khoa(q.xoa); if (!k || !d.G[k]) loi('Món này không còn trong danh sách'); const t = d.G[k].ten; delete d.G[k]; return { ok: true, _nk: 'Bỏ vật phẩm đấu giá ' + t }; });
}

/** q: { guild, maLenh, het: ms, ds: [{ ten, sl, kd, b, n }] } */
async function moSan(q, by) {
  const ds = Array.isArray(q.ds) ? q.ds : [], n = Date.now(), het = Number(q.het); if (!ds.length || ds.length > 50) loi(ds.length ? 'Tối đa 50 món mỗi lần' : 'Chưa có món nào');
  if (!(het > n + 30e3)) loi('Giờ chốt phải sau lúc này'); if (het > n + 14 * NGAY) loi('Giờ chốt không quá 14 ngày');
  const ng = await dg.nguon(q.guild), M = ds.map((v, i) => {
    const o = t => loi((ds.length > 1 ? 'Dòng ' + (i + 1) + ': ' : '') + t), x = { ten: chu(v.ten, 60), sl: Number(v.sl), kd: Number(v.kd), b: Number(v.b) }, ngu = ng.loai.concat(ng.giai).find(y => y.ma === v.n);
    if (!x.ten) o('thiếu tên món'); if (!Number.isInteger(x.sl) || x.sl < 1 || x.sl > 1e6) o('số lượng không hợp lệ'); if (!Number.isInteger(x.kd) || x.kd < 1 || x.kd > TREN) o('thiếu giá khởi điểm');
    if (!Number.isInteger(x.b) || x.b < 1 || x.b > TREN) o('thiếu bước giá'); if (x.kd % x.b) o('khởi điểm ' + so(x.kd) + ' phải chia hết cho bước giá ' + so(x.b)); if (!ngu) o('chọn hoạt động');
    return Object.assign(x, { n: ngu.ma, nt: ngu.ten, het, L: [], X: '', By: by || '', Luc: n });
  }), lenh = chu(q.maLenh, 40), p = lenh ? crypto.createHash('sha1').update(q.guild + lenh).digest('hex').slice(0, 8) : ma(4); // gui lai cung lenh thi ra cung ma phien
  M.forEach(m => { m.p = p; });
  return sua(q.guild, d => {
    if (lenh && d.C.indexOf(lenh) >= 0) return { ok: true, daCo: true, p, _thoi: 1 };
    Object.keys(d.M).forEach(id => { if (d.M[id].X && d.M[id].het < n - GIU) delete d.M[id]; }); // mon da xong qua 2 tuan
    if (Object.values(d.M).filter(m => dang(m, n)).length + M.length > MO_MAX) loi('Sàn chỉ mở cùng lúc ' + MO_MAX + ' món');
    M.forEach((m, i) => { d.M[(n + i).toString(36) + ma(2)] = m; const k = logic.khoa(m.ten); if (k) d.G[k] = Object.assign({}, d.G[k], { ten: m.ten, kd: m.kd / m.sl, b: m.b / m.sl, sl: m.sl, n: m.n, luc: n + i, tay: 0 }); });
    const K = Object.keys(d.G).filter(k => !d.G[k].ds); if (K.length > 200) K.sort((a, b) => d.G[a].luc - d.G[b].luc).slice(0, K.length - 200).forEach(k => delete d.G[k]);
    if (lenh) d.C = [lenh].concat(d.C).slice(0, 20); return { ok: true, so: M.length, p };
  });
}
/** Doi gio chot (chi khi con dang dau; het = 0: chot ngay) hoac doi hoat dong. q: { guild, id, het?, n? } */
async function suaSan(q) {
  const ng = q.n ? await dg.nguon(q.guild) : null;
  return sua(q.guild, d => {
    const m = mon(d, q.id), n = Date.now(); if (m.X) loi('Món này đã xong');
    if (q.n) { const x = ng.loai.concat(ng.giai).find(y => y.ma === q.n); if (!x) loi('Chọn hoạt động'); m.n = x.ma; m.nt = x.ten; const k = logic.khoa(m.ten); if (d.G[k]) d.G[k].n = x.ma; return { ok: true, _nk: 'Đổi hoạt động của món ' + m.ten + ' sang ' + x.ten }; }
    if (!dang(m, n)) loi('Món này đã hết giờ'); const het = Number(q.het);
    if (het === 0) { m.het = n; return { ok: true, _nk: 'Chốt ngay món ' + m.ten + ' trên sàn' }; }
    if (!(het > n + 30e3) || het > n + 14 * NGAY) loi('Giờ chốt không hợp lệ'); m.het = het;
    return { ok: true, _nk: 'Đổi giờ chốt món ' + m.ten + ' thành ' + new Date(het + 7 * 36e5).toISOString().slice(11, 16) + ' ' + logic.ngayNgan(ngayVN(het)) };
  });
}
/** Xoa 1 luot tra nham. q: { guild, id, k } */
const xoaLuot = q => sua(q.guild, d => { const m = mon(d, q.id), i = m.L.findIndex(l => l.k === q.k); if (m.X) loi('Món này đã xong'); if (i < 0) loi('Lượt này không còn'); const l = m.L.splice(i, 1)[0]; return { ok: true, _nk: 'Xoá lượt trả ' + so(l.g) + ' kim của STT ' + l.s + ' ' + l.t + ', món ' + m.ten }; });
/** Go han 1 mon khoi san. q: { guild, id } */
const xoaSan = q => sua(q.guild, d => { const m = mon(d, q.id); if (m.X) loi('Món này đã xong'); m.X = 'XOA'; return { ok: true, _nk: 'Gỡ món ' + m.ten + ' khỏi sàn đấu' + (m.L.length ? ', đang có ' + m.L.length + ' lượt trả' : '') }; });

const cKim = (g, id) => dbio.db().collection('guilds').doc(g).collection('kim').doc('san_' + id), cTon = (g, id) => dbio.db().collection('guilds').doc(g).collection('hang_ton').doc('san_' + id);
/** Bien mon tren san thanh mon cua dau_gia.js; hoat dong vua bi bo thi van giu ten cu */
function monDG(m, ng, ban) {
  const N = Object.assign({}, ng, { loai: ng.loai.concat(ng.loai.concat(ng.tatCa).some(x => x.ma === m.n) ? [] : { ma: m.n, ten: m.nt }) });
  return dg.kiemMon(Object.assign({ n: m.n, vp: m.ten, sl: m.sl, kim: m.kd, ghiChu: 'Sàn đấu' }, ban), -1, N);
}
async function vaoTon(g, ids) {
  const ng = await dg.nguon(g);
  return nho.ghi([g], ['kim'], () => sua(g, (d, t) => {
    let n = 0; ids.forEach(id => { const m = d.M[id]; if (!m || m.X || m.L.length || m.het > Date.now()) return; m.X = 'TON'; m.XL = Date.now(); t.set(cTon(g, id), dg.banTonKho(monDG(m, ng), 'Sàn đấu')); n++; }); return n ? { ok: true, so: n } : { ok: true, _thoi: 1 };
  }));
}
/** Da nhan kim: ghi thanh khoan THU cua tuan chot mon do; tuan do da chot luong thi vao tuan nay. q: { guild, ids } */
async function xacNhanSan(q, by) {
  const g = q.guild, ids = Array.from(new Set((Array.isArray(q.ids) ? q.ids : []).map(String))); if (!ids.length || ids.length > 100) loi('Chưa chọn món nào');
  const [ng, roster, d0] = await Promise.all([dg.nguon(g), dbio.layRoster(g), lay(g, 0)]), tim = timNguoi(roster), theo = {}, nay = tuanCua(Date.now()).sheet, khoa = {};
  for (const id of ids) { const m = mon(d0, id); let w = tuanCua(m.het).sheet; if (w !== nay) { if (!(w in khoa)) khoa[w] = await payroll.daKhoaTuan(g, w); if (khoa[w]) w = nay; } (theo[w] = theo[w] || []).push(id); }
  let tong = 0, dem = 0; const ten = [];
  for (const w of Object.keys(theo)) {
    const r = await nho.ghi([g], ['kim', 'kim_' + w], () => sua(g, (d, t) => {
      let k = 0, c = 0; const L = [];
      theo[w].forEach(id => {
        const m = mon(d, id); if (m.X === 'NHAN') return; if (m.X || !m.L.length) loi('Món ' + m.ten + ' không có người mua'); if (m.het + CHO_CHOT > Date.now()) loi('Món ' + m.ten + ' chưa hết giờ, đợi vài giây');
        const l = m.L[0], n = tim(l), x = monDG(m, ng, { ai: n ? n.Ingame_Canonical : l.t, stt: n ? Number(n.STT) : l.s, kim: l.g, nhan: true });
        t.set(cKim(g, id), dg.banKim(x, w, by)); Object.assign(m, { X: 'NHAN', XB: by || '', XL: Date.now(), W: w }); const kh = logic.khoa(m.ten); if (d.G[kh]) d.G[kh].ban = l.g / m.sl; k += l.g; c++; L.push(m.ten);
      });
      return c ? { ok: true, k, c, L } : { ok: true, k: 0, c: 0, L, _thoi: 1 };
    }, w));
    tong += r.k; dem += r.c; ten.push(...r.L);
  }
  return Object.assign({ ok: true, so: dem, tong }, dem ? { _nk: 'Đã nhận ' + so(tong) + ' kim sàn đấu: ' + ten.slice(0, 4).join(', ') + (ten.length > 4 ? ' và ' + (ten.length - 4) + ' món' : '') } : { daCo: true });
}
/** Bam nham Da nhan kim: rut khoan thu, mon quay lai cho xac nhan. q: { guild, id } */
async function hoanSan(q) {
  const g = q.guild, m0 = mon(await lay(g, 0), q.id); if (m0.X !== 'NHAN') loi('Món này chưa xác nhận');
  return nho.ghi([g], ['kim', 'kim_' + m0.W], () => sua(g, (d, t) => { const m = mon(d, q.id); if (m.X !== 'NHAN') loi('Món này chưa xác nhận'); t.set(cKim(g, q.id), { Active: false }, { merge: true }); m.X = ''; return { ok: true, _nk: 'Bỏ xác nhận nhận kim món ' + m.ten }; }, m0.W));
}
/** Nguoi thang khong lay. q: { guild, id, kieu: 'HAI' giao nguoi tra cao thu 2 | 'TON' cho vao hang ton } */
async function khongLay(q) {
  const g = q.guild, ng = await dg.nguon(g);
  return nho.ghi([g], q.kieu === 'TON' ? ['kim'] : [], () => sua(g, (d, t) => {
    const m = mon(d, q.id), dau = m.L[0]; if (m.X) loi('Món này đã xong'); if (m.het + CHO_CHOT > Date.now()) loi('Món này chưa hết giờ, đợi vài giây');
    if (q.kieu === 'TON') { m.X = 'TON'; m.XL = Date.now(); t.set(cTon(g, q.id), dg.banTonKho(monDG(m, ng), 'Sàn đấu')); return { ok: true, _nk: 'Cho món ' + m.ten + ' vào hàng tồn' + (dau ? ', ' + dau.t + ' không lấy' : '') }; }
    if (!dau) loi('Chưa ai trả giá'); const hai = m.L.find(l => l.i !== dau.i); if (!hai) loi('Không có người trả thứ 2');
    m.Bo = (m.Bo || []).concat(m.L.filter(l => l.i === dau.i)); m.L = m.L.filter(l => l.i !== dau.i);
    return { ok: true, ai: hai.t, gia: hai.g, _nk: dau.t + ' không lấy món ' + m.ten + ', giao cho ' + hai.t + ' giá ' + so(hai.g) };
  }));
}

/** Cho nut chuong va Ra soat: mon cho xac nhan, mon con dang dau, dieu can de y. Dung ban nho 1 phut */
async function tomTat(g, roster) {
  const d = await lay(g, PHUT), n = Date.now(), tim = timNguoi(roster), L = Object.values(d.M).filter(m => !m.X), cho = L.filter(m => m.het <= n && m.L.length);
  return { cho: cho.map(m => ({ ten: m.ten, ai: m.L[0].t, kim: m.L[0].g, het: m.het, w: tuanCua(m.het).sheet })), mo: L.filter(m => m.het > n).map(m => ({ ten: m.ten, het: m.het })), rui: [].concat(...L.filter(m => m.L.length).map(m => ruiRo(m, d, tim).filter(r => r.k !== 'MK' || m.het <= n).map(r => ({ k: r.k, ten: m.ten, t: r.t })))) };
}

module.exports = { sanNC, traGia, tomNguoi, xemSan, luuVatPham, moSan, suaSan, xoaLuot, xoaSan, xacNhanSan, hoanSan, khongLay, tomTat, _ram: ram, _phien: phien };
