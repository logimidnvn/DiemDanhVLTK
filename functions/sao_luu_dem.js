// Sao luu tu dong moi dem (goi tu ham hen gio trong main.js luc 3 gio sang). Giu 7 dem gan nhat.
//   sao_luu_dem/{bang}_{ngay}_{manh}: toan bo danh sach, lich, cai dat, tuan da chot, va cong + thu chi 5 tuan gan nhat, nen gzip.
//   sao_luu_dem/{bang}_cu_{ngay cuoi tuan}_{manh}: cong + thu chi cua 1 tuan cu hon, luu 1 lan va giu mai.
//   sao_luu_dem/_so: so theo doi, da luu nhung gi. firestore.rules chan moi truy cap tu trinh duyet.
// Ban sao cua dem nay phai doc lai duoc va dung so dong thi moi xoa ban cu nhat.
// Cong va thu chi lay qua bo nho dem (ban gop san), nen ca 2 bang chi ton vai tram luot doc moi dem.
'use strict';
const zlib = require('node:zlib');
const { Timestamp } = require('firebase-admin/firestore');
const dbio = require('./db');
const logic = require('./logic_thuan');
const nho = require('./nho_dem');
const { layKimTuan } = require('./luong');
const { dauTuanNay } = require('./lich_tuan');

const GIU = 7, SO_TUAN = 5, MANH = 7e5, LE = ['thanh_vien', 'lich_hoat_dong', 'cau_hinh', 'he_so_cong', 'muc_thuong', 'hang_ton', 'lich_gui', 'mau_tin', 'tuan_chot', 'san_dau', 'don_moi', 'giu_stt'];
const col = () => dbio.db().collection('sao_luu_dem'), G = g => dbio.db().collection('guilds').doc(g), ngayVN = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);

/* ----- dong goi: giu dung kieu moc gio cua Firestore, gap kieu la thi bao loi chu khong luu sai ----- */
const goi = v => {
  if (v === null || typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) return v;
  if (Array.isArray(v)) return v.map(goi);
  if (v && typeof v.toMillis === 'function') return { $gio: [v.seconds, v.nanoseconds] };
  if (v && typeof v === 'object' && [Object.prototype, null].indexOf(Object.getPrototypeOf(v)) >= 0) return Object.fromEntries(Object.entries(v).filter(x => x[1] !== undefined).map(([k, x]) => [k, goi(x)]));
  throw new Error('kiểu dữ liệu lạ, không sao lưu được');
};
const mo = v => (Array.isArray(v) ? v.map(mo) : v && typeof v === 'object' ? (v.$gio ? new Timestamp(v.$gio[0], v.$gio[1]) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mo(x)]))) : v);
async function cat(ten, du) {
  const s = zlib.gzipSync(JSON.stringify(goi(du))).toString('base64'), n = Math.ceil(s.length / MANH);
  for (let i = 0; i < n; i++) await col().doc(ten + '_' + i).set({ n, luc: Date.now(), d: s.slice(i * MANH, (i + 1) * MANH) });
  if (demDong(await doc(ten)) !== demDong(du)) throw new Error('bản sao đọc lại không khớp'); return n;
}
async function doc(ten) {
  const a = await col().doc(ten + '_0').get(); if (!a.exists) return null; const s = [a.data().d];
  for (let i = 1; i < a.data().n; i++) { const x = await col().doc(ten + '_' + i).get(); if (!x.exists) throw new Error('bản sao thiếu mảnh'); s.push(x.data().d); }
  return mo(JSON.parse(zlib.gunzipSync(Buffer.from(s.join(''), 'base64')).toString()));
}
const demDong = du => Object.values(du || {}).reduce((a, o) => a + Object.keys(o).length, 0);
async function xoa(ten) { const a = await col().doc(ten + '_0').get(); if (!a.exists) return; for (let i = a.data().n - 1; i >= 0; i--) await col().doc(ten + '_' + i).delete(); }

const bo = L => Object.fromEntries(L.map(r => { const x = Object.assign({}, r), id = x._id; delete x._id; return [id, x]; }));
const congKim = async (g, ds) => { const cham_cong = {}, kim = {}; for (const w of ds) { Object.assign(cham_cong, bo(await dbio.layChamCongTuan(g, w))); Object.assign(kim, bo(await layKimTuan(g, w))); } return { cham_cong, kim }; };

/** Sao luu 1 bang. so: so theo doi. Tra ve so dong da luu */
async function motBang(g, ngay, so) {
  const du = {}; for (const t of LE) du[t] = Object.fromEntries((await G(g).collection(t).get()).docs.map(d => [d.id, d.data()]));
  const nay = dauTuanNay(), gan = Array.from({ length: SO_TUAN }, (_, i) => logic.tuanCua(logic.congNgay(nay, -7 * i), 'END').sheet);
  Object.assign(du, await congKim(g, gan)); const bang = await G(g).get(); du._bang = bang.exists ? { [g]: bang.data() } : {};
  const n = await cat(g + '_' + ngay, du), cu = (so.cu || {})[g] || [], them = [];
  for (const w of Object.keys(du.tuan_chot).filter(w => /^\d{6}_/.test(w) && gan.indexOf(w) < 0 && cu.indexOf(w.slice(0, 6)) < 0 && du.tuan_chot[w].Status === 'LOCKED').slice(0, 8)) { const x = await congKim(g, [w]); if (demDong(x)) await cat(g + '_cu_' + w.slice(0, 6), x); them.push(w.slice(0, 6)); }
  return { dong: demDong(du), n, cu: cu.concat(them) };
}

/** Chay moi dem. Da xong dem nay roi thi thoi. 1 bang hong khong lam mat ban sao cua bang khac */
async function chay() {
  const ngay = ngayVN(), ref = col().doc('_so'), s = await ref.get(), so = s.exists ? s.data() : {}, ds = (so.ds || []).slice(); if (ds.some(x => x.ngay === ngay && x.ok)) return { daCo: true };
  const kq = { ngay, luc: Date.now(), ok: true, bang: {} }, cu = Object.assign({}, so.cu), loi = [];
  for (const b of await dbio.moiBang()) {
    try { const r = await nho.trong(() => motBang(b.id, ngay, so)); kq.bang[b.id] = r.dong; cu[b.id] = r.cu; } catch (e) { kq.ok = false; loi.push(b.ten || b.id); console.error('[sao_luu_dem]', b.id, e && e.stack || e); }
  }
  try { const du = {}; for (const t of ['users', 'tm_dang_ky', 'tm_giao_dich', 'tm_don']) du[t] = Object.fromEntries((await dbio.db().collection(t).get()).docs.map(d => [d.id, d.data()])); await cat('users_' + ngay, du); } catch (e) { kq.ok = false; loi.push('tài khoản'); console.error('[sao_luu_dem] users', e && e.message); }
  const moi = [kq].concat(ds.filter(x => x.ngay !== ngay)).sort((a, b) => (a.ngay < b.ngay ? 1 : -1)), tot = moi.filter(x => x.ok), giu = new Set(tot.slice(0, GIU).map(x => x.ngay).concat(ngay)), qua = tot.length > GIU ? moi.filter(x => !giu.has(x.ngay) && x.ngay < tot[GIU - 1].ngay) : []; // chi bo ban cu khi da du 7 ban tot moi hon
  await ref.set({ ds: moi.filter(x => qua.indexOf(x) < 0), cu });
  for (const x of qua) for (const t of Object.keys(x.bang).concat('users')) await xoa(t + '_' + x.ngay);
  return { ok: kq.ok, loi, dong: Object.values(kq.bang).reduce((a, n) => a + n, 0), soBang: Object.keys(kq.bang).length };
}

/** Cac dem da sao luu, chi tai khoan chu */
async function xemSaoLuu(u) {
  if (!u.chu) throw new Error('Chỉ tài khoản chủ xem được sao lưu'); const s = await col().doc('_so').get();
  return { ok: true, giu: GIU, list: ((s.exists && s.data().ds) || []).map(x => ({ ngay: x.ngay, luc: x.luc, du: !!x.ok, bang: x.bang || {} })) };
}
// Cac phan chon duoc khi khoi phuc. San dau dang mo, don nguoi moi: khong khoi phuc, de khong de len viec dang chay
const PHAN = [['nguoi', 'Danh sách người', ['thanh_vien']], ['cong', 'Công và lịch', ['lich_hoat_dong', 'cham_cong']], ['kim', 'Thu chi, đấu giá', ['kim', 'hang_ton']], ['chot', 'Tuần đã chốt', ['tuan_chot']], ['cai', 'Cài đặt', ['cau_hinh', 'he_so_cong', 'muc_thuong', 'lich_gui', 'mau_tin']]];
const RIENG = { thanh_vien: ['MK', 'ND'], tuan_chot: ['Dang_Chot'], cau_hinh: ['Canh_Bao_Da'], lich_gui: ['Last_Sent_Day', 'Last_Sent_Week'] }; // nguoi con do thi giu mat khau hien tai; dau viec da lam giu nguyen
const chu = o => JSON.stringify(goi(o), (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1))) : v));
/** Dua du lieu 1 bang ve nhu ban sao. q: { guild, ngay, xemTruoc: true (chi dem) | phan: [ma], xacNhan: 'KHOI PHUC' }
 * Doc nao mat thi tao lai, khac thi sua ve nhu dem do; thu them vao sau dem do thi giu nguyen. Truoc khi ghi cat ban hien tai lai (giu 5 ban gan nhat) */
async function khoiPhuc(u, q) {
  if (!u.chu) throw new Error('Chỉ tài khoản chủ khôi phục được'); const g = String(q.guild || ''); if (!/^\w{1,40}$/.test(g) || !/^\d{4}-\d\d-\d\d$/.test(q.ngay || '')) throw new Error('Thiếu bang hoặc ngày');
  const xem = q.xemTruoc === true, chon = PHAN.filter(p => xem || (Array.isArray(q.phan) && q.phan.indexOf(p[0]) >= 0)); if (!xem && q.xacNhan !== 'KHOI PHUC') throw new Error('Cần gõ KHOI PHUC để xác nhận'); if (!chon.length) throw new Error('Chưa chọn phần cần khôi phục');
  const du = await doc(g + '_' + q.ngay); if (!du) throw new Error('Không có bản sao đêm này');
  const viec = [], truoc = {}, dem = chon.map(([ma, ten, cot]) => ({ ma, ten, cot, mat: 0, doi: 0 }));
  for (const n of dem) for (const t of n.cot) {
    const tuan = t === 'cham_cong' || t === 'kim' ? Array.from(new Set(Object.values(du[t] || {}).map(x => x.Week_Sheet))) : null, c = G(g).collection(t), co = {}, R0 = RIENG[t] || [];
    if (!tuan) (await c.get()).docs.forEach(d => { co[d.id] = d.data(); }); else for (const w of tuan) (await c.where('Week_Sheet', '==', w).get()).docs.forEach(d => { co[d.id] = d.data(); });
    truoc[t] = co;
    Object.keys(du[t] || {}).forEach(id => {
      let x = du[t][id]; if (co[id]) { x = Object.assign({}, x); R0.forEach(k => { delete x[k]; if (co[id][k] !== undefined) x[k] = co[id][k]; }); if (chu(x) === chu(co[id])) return; n.doi++; } else n.mat++;
      viec.push([c.doc(id), x]);
    });
  }
  const list = dem.map(({ cot, ...x }) => x); if (xem) return { ok: true, xemTruoc: true, list };
  if (!viec.length) return { ok: true, so: 0, list };
  const so = col().doc('_truoc'), s0 = await so.get(), ten = g + '_truoc_' + Date.now(), cu = ((s0.exists && s0.data().ds) || []).concat(ten); await cat(ten, truoc); await so.set({ ds: cu.slice(-5) }); for (const t of cu.slice(0, -5)) await xoa(t);
  await nho.ghi([g], undefined, async () => { for (let i = 0; i < viec.length; i += 400) { const b = dbio.db().batch(); viec.slice(i, i + 400).forEach(([r, d]) => b.set(r, d)); await b.commit(); } });
  return { ok: true, so: viec.length, list, _nk: 'Khôi phục ' + chon.map(p => p[1].toLowerCase()).join(', ') + ' về bản sao đêm ' + q.ngay.slice(8) + '/' + q.ngay.slice(5, 7) + ', ' + viec.length + ' dòng' };
}

module.exports = { chay, xemSaoLuu, khoiPhuc, _doc: doc };
