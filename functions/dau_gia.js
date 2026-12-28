// Dau gia: vat pham ban duoc tu hoat dong bang va hoat dong danh giai (Luc Dai, BHTA... khong diem danh).
// Mon da ban la 1 khoan THU trong collection "kim" (Nguon = 'DAU_GIA') nen moi cho tinh luong dung chung 1 nguon so lieu.
//   So_Kim = phan vao quy bang, Tong_Goc = gia ban, Ty_Le = % bang nhan (chi co o danh giai)
// Phan nguoi danh giai (Tong_Goc - So_Kim) cho chia o tab Thuong, khi chia ghi thanh khoan RIENG co Nguon = 'GIAI'.
// Mon chua ban nam o collection "hang_ton", khong thuoc tuan nao, chua tinh vao quy.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');
const nho = require('./nho_dem');
const { ghiTuan } = require('./khoa_tuan');
const { dauTuanNay } = require('./lich_tuan');
const { MA_LOAI_MAC_DINH, layKimTuan } = require('./luong');

const col = (g, ten) => dbio.db().collection('guilds').doc(g).collection(ten);
const TUAN_GOI_Y = 12; // goi y gia va nguoi chia: nhin lai 12 tuan, de so dong phai doc khong tang mai theo thoi gian
async function kimGanDay(g, week) {
  const nay = dauTuanNay(), ds = Array.from(new Set([week].concat(Array.from({ length: TUAN_GOI_Y }, (_, i) => logic.tuanCua(logic.congNgay(nay, -7 * i), 'END').sheet))));
  return [].concat(...await Promise.all(ds.map(w => layKimTuan(g, w))));
}
const hangTon = async g => (await nho.doc(g, 'kim', 'hang_ton', () => col(g, 'hang_ton').where('Active', '==', true).get(), { col: 'hang_ton', loc: k => k.Active === true })).docs.map(d => Object.assign({ _id: d.id }, d.data()));
const chay = k => k.Active !== false;
const tron = v => logic.tron(v, 2);
const chu = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const KHOA = 'Tuần đã chốt lương, không sửa được đấu giá';
async function choMo(g, week) {
  if (!/^\d{6}_/.test(String(week || ''))) throw new Error('Thiếu tuần');
  if (await payroll.daKhoaTuan(g, week)) throw new Error(KHOA);
}

/** Quy nhan phan bang cua danh giai: nhom PLD; bang khong co ma PLD thi lay nhom ten PLD, roi nhom nhan thuong cong, roi nhom dau */
function quyGiai(cfg, ds) {
  if (ds.indexOf('PLD') >= 0) return 'PLD';
  return ds.find(ma => logic.khoa(cfg['Ten_Loai_' + ma] || ma) === 'pld') || (ds.indexOf(cfg.Thuong_Vao_Loai) >= 0 ? cfg.Thuong_Vao_Loai : ds[0]) || 'CHUNG';
}
async function nguon(g) {
  const cfg = await dbio.cauHinh(g), ds = (cfg.Danh_Sach_Loai !== undefined ? cfg.Danh_Sach_Loai : MA_LOAI_MAC_DINH), quy = quyGiai(cfg, ds), tatCa = cfg.Giai || [];
  return { cfg, quy, tatCa, tenQuy: cfg['Ten_Loai_' + quy] || quy, giai: tatCa.filter(x => !x.an), loai: ds.map(ma => ({ ma, ten: cfg['Ten_Loai_' + ma] || ma })) };
}

/** Phan cua nguoi danh giai theo tung giai trong 1 tuan: tong, da chia, con cho */
function choChia(kimTuan) {
  const o = {};
  kimTuan.forEach(k => {
    const la = k.Nguon === 'DAU_GIA' && k.Ty_Le != null, da = k.Nguon === 'GIAI' && k.Loai === 'RIENG'; if (!la && !da) return;
    const r = o[k.Nguon_Ma] = o[k.Nguon_Ma] || { ma: k.Nguon_Ma, ten: k.Nguon_Ten, tong: 0, da: 0 };
    if (la) r.tong += Number(k.Tong_Goc) - Number(k.So_Kim); else r.da += Number(k.So_Kim);
  });
  return Object.keys(o).map(m => Object.assign(o[m], { tong: tron(o[m].tong), da: tron(o[m].da), cho: tron(o[m].tong - o[m].da) })).filter(r => r.tong || r.da);
}

/** Kim phat ky nay gom nhung khoan nao. Lam tron = phan lech do moi nguoi duoc lam tron thanh so nguyen */
function gomPhat(on, canPhat, P) {
  const o = [], ma = {}, them = (k, ten, kim, phu) => { let r = ma[k]; if (!r) o.push(r = ma[k] = { ten, kim: 0, n: 0, phu: phu || '' }); r.kim += kim; r.n++; };
  them('luong', 'Lương theo công', P.rows.reduce((a, r) => a + (Number(r.luong) || 0), 0));
  const R = on.filter(k => k.Loai === 'RIENG'), hang = k => (k.Nguon === 'GIAI' ? 1 : k.Nguon === 'HOAN' ? 2 : k.Bang_Chu ? 3 : 4);
  R.slice().sort((a, b) => hang(a) - hang(b)).forEach(k => {
    const v = Number(k.So_Kim) || 0, h = hang(k);
    if (h === 1) them('g' + k.Nguon_Ma, 'Thưởng ' + k.Nguon_Ten, v); else if (h === 2) them('h' + k.Nguon_Ma, k.Nguon_Ten, v, k.Bang_Chu ? 'Bang chủ tài trợ' : 'lấy từ thu của bang'); else if (h === 3) them('bc', 'Bang chủ tài trợ', v); else them('khac', 'Thưởng khác', v);
  });
  o.forEach(r => { r.kim = Math.round(r.kim); }); const le = Math.round(canPhat) - o.reduce((a, r) => a + r.kim, 0); if (le) o.push({ ten: 'Làm tròn', kim: le, n: 0, phu: '' });
  return o.filter(r => r.kim);
}
/** Kim de phat luong: can phat, dang co trong tay (ca phan Bang chu tai tro), nguoi mua chua tra, phan chua co nguon. kim: moi khoan cua tuan, P: payroll */
function tienPhat(kim, canPhat, P) {
  // Tuan da chot: khoan hoan va thuong tu chia chi co trong so dong bang
  const co0 = new Set(kim.map(k => k._id)), on = kim.filter(chay).concat((P.kim || []).filter(k => (k.Nguon === 'HOAN' || k.Tu_Chia) && chay(k) && !co0.has(k._id))), tong = (ds, f) => ds.reduce((a, k) => a + (Number(k[f]) || 0), 0), thu = on.filter(k => k.Loai === 'THU'), dg = thu.filter(k => k.Nguon === 'DAU_GIA'), no = dg.filter(k => k.Da_Nhan === false);
  const cho = tron(tong(no, 'Tong_Goc')), giu = choChia(on).reduce((a, c) => a + Math.max(0, c.cho), 0);
  const co = Math.max(0, tron(tong(thu.filter(k => k.Nguon !== 'DAU_GIA'), 'So_Kim') + tong(dg, 'Tong_Goc') - tong(on.filter(k => k.Loai === 'CHI' && k.Nguon !== 'HOAN'), 'So_Kim') + tong(on.filter(k => k.Loai === 'RIENG' && k.Bang_Chu), 'So_Kim') - giu - cho));
  const gom = gomPhat(on, canPhat, P), le = canPhat - P.rows.reduce((a, r) => a + (Number(r.luong) || 0), 0) - tong(on.filter(k => k.Loai === 'RIENG'), 'So_Kim');
  return { can: tron(canPhat), co, cho, gom, bu: Math.max(0, tron(canPhat - co - cho - Math.max(0, le))), no: no.map(k => ({ id: k._id || k.Kim_ID, ai: k.Nguoi_Mua || '?', vp: k.Vat_Pham, kim: Number(k.Tong_Goc) })).sort((a, b) => b.kim - a.kim) };
}

/** q: { guild, week } */
async function xemDauGia(q) {
  const [ng, tatCa, ton, daChot] = await Promise.all([nguon(q.guild), kimGanDay(q.guild, q.week), hangTon(q.guild), payroll.daKhoaTuan(q.guild, q.week)]);
  const kim = tatCa.filter(chay), tuan = kim.filter(k => k.Week_Sheet === q.week), moi = (a, b) => String(b.Created_At || '').localeCompare(String(a.Created_At || ''));
  // Don gia lan ban gan nhat cua tung mon, de goi y gia; va nguoi duoc chia lan gan nhat cua tung giai
  const gia = {}, nhoChia = {}, nhoTeam = {};
  kim.filter(k => k.Nguon === 'DAU_GIA' && !k.Knb).sort(moi).forEach(k => { const t = logic.khoa(k.Vat_Pham); if (t && !gia[t]) gia[t] = { ten: k.Vat_Pham, don: Number(k.Tong_Goc) / (Number(k.So_Luong) || 1) }; });
  const lan = {};
  // Ke ca lan vua go: go de chia lai thi nguoi va team van con san
  tatCa.filter(k => k.Nguon === 'GIAI').sort(moi).forEach(k => {
    const m = k.Nguon_Ma; if (!lan[m]) { lan[m] = k.Ma_Lenh; nhoChia[m] = []; } if (lan[m] === k.Ma_Lenh) nhoChia[m].push(Number(k.STT));
    if (!k.Team) return; const r = nhoTeam[m] = nhoTeam[m] || { lenh: k.Ma_Lenh, t: [] }; if (r.lenh !== k.Ma_Lenh) return;
    const i = Number(k.Team) - 1; (r.t[i] = r.t[i] || { p: Number(k.Team_TL), ds: [] }).ds.push(Number(k.STT));
  });
  Object.keys(nhoTeam).forEach(m => { nhoTeam[m] = nhoTeam[m].t.filter(Boolean); });
  return {
    ok: true, daChot, quyGiai: { ma: ng.quy, ten: ng.tenQuy }, giai: ng.giai.map(x => ({ ma: x.ma, ten: x.ten, tl: Number(x.tl), mau: x.mau || 0 })), gia, nho: nhoChia, nhoTeam, cho: choChia(tuan),
    khoan: tuan.filter(k => k.Nguon === 'DAU_GIA').sort(moi).map(k => ({ id: k._id, n: k.Nguon_Ma, ten: k.Nguon_Ten, vp: k.Vat_Pham, sl: Number(k.So_Luong) || 1, ai: k.Nguoi_Mua || '', stt: k.Mua_STT || null, kim: Number(k.Tong_Goc), bang: Number(k.So_Kim), tl: k.Ty_Le == null ? null : Number(k.Ty_Le), nhan: k.Da_Nhan !== false, knb: !!k.Knb, gc: k.Ghi_Chu || '' })),
    ton: ton.filter(chay).sort(moi).map(k => ({ id: k._id, n: k.Nguon_Ma, ten: k.Nguon_Ten, vp: k.Vat_Pham, sl: Number(k.So_Luong) || 1, kim: Number(k.Gia) || 0, gc: k.Ghi_Chu || '' })),
    chia: Object.values(tuan.filter(k => k.Nguon === 'GIAI').sort(moi).reduce((o, k) => { const r = o[k.Ma_Lenh] = o[k.Ma_Lenh] || { lenh: k.Ma_Lenh, ma: k.Nguon_Ma, ten: k.Nguon_Ten, ds: [] }; r.ds.push(Object.assign({ stt: Number(k.STT), kim: Number(k.So_Kim) }, k.Team ? { team: Number(k.Team), p: Number(k.Team_TL) } : {})); return o; }, {}))
  };
}

function kiemMon(v, i, ng) {
  const loi = t => { throw new Error((i >= 0 ? 'Dòng ' + (i + 1) + ': ' : '') + t); };
  const g = ng.tatCa.find(x => x.ma === v.n), l = g ? null : ng.loai.find(x => x.ma === v.n);
  if (!g && !l) loi('chọn hoạt động');
  const m = { n: v.n, ten: (g || l).ten, tl: g ? Number(g.tl) : null, quy: g ? ng.quy : v.n, knb: !!v.knb, vp: v.knb ? 'Kim nguyên bảo' : chu(v.vp, 60), sl: v.knb ? 1 : Math.round(Number(v.sl) || 1), ai: v.knb ? '' : chu(v.ai, 60), stt: v.knb || !v.stt ? null : Number(v.stt), kim: tron(Number(v.kim) || 0), nhan: v.knb ? true : v.nhan !== false, gc: v.ghiChu == null ? null : chu(v.ghiChu, 100) }; // gc null = ban app cu khong gui ghi chu
  if (!m.vp) loi('thiếu tên vật phẩm');
  if (m.sl < 1 || m.sl > 1e6) loi('số lượng không hợp lệ');
  if (m.kim < 0 || m.kim > 1e7) loi('số kim không hợp lệ');
  if ((m.ai || m.knb) && !(m.kim > 0)) loi(m.knb ? 'thiếu số kim' : 'thiếu giá bán');
  return m;
}
function banKim(m, week, by, them) {
  const o = { Week_Sheet: week, Loai: 'THU', Quy: m.quy, So_Kim: m.tl == null ? m.kim : tron(m.kim * m.tl / 100), Tong_Goc: m.kim, Nguon: 'DAU_GIA', Nguon_Ma: m.n, Nguon_Ten: m.ten, Vat_Pham: m.vp, So_Luong: m.sl, Nguoi_Mua: m.ai, Mua_STT: m.stt, Da_Nhan: m.nhan, Knb: m.knb, Ghi_Chu: m.gc || '', Active: true, By: by || '', Created_At: new Date().toISOString() };
  o.Ty_Le = m.tl;
  return Object.assign(o, them || {});
}
const banTonKho = (m, by, them) => Object.assign({ Nguon_Ma: m.n, Nguon_Ten: m.ten, Vat_Pham: m.vp, So_Luong: m.sl, Gia: m.kim || 0, Ghi_Chu: m.gc || '', Active: true, By: by || '', Created_At: new Date().toISOString() }, them || {});

/** Them nhieu mon 1 luc, hoac sua 1 mon (ds co 1 phan tu mang id). Khong co nguoi mua va khong phai kim nguyen bao = hang ton.
 * q: { guild, week, maLenh, ds: [{ id?, n, vp, sl, ai, stt, kim, nhan, knb, ghiChu }] } */
async function luuDauGia(q, by) {
  const ds = Array.isArray(q.ds) ? q.ds : []; if (!ds.length || ds.length > 100) throw new Error(ds.length ? 'Tối đa 100 dòng mỗi lần' : 'Chưa có món nào');
  const ng = await nguon(q.guild), mon = ds.map((v, i) => kiemMon(v, ds.length > 1 ? i : -1, ng)), cKim = col(q.guild, 'kim'), cTon = col(q.guild, 'hang_ton'), ghi = [], batch = { set: (...a) => ghi.push(a) }, tuan = [];
  if (mon.some(m => m.ai || m.knb)) { await choMo(q.guild, q.week); tuan.push(q.week); }
  const lenh = chu(q.maLenh, 40);
  if (lenh) for (const c of [cKim, cTon]) if (!(await c.where('Ma_Lenh', '==', lenh).limit(1).get()).empty) return { ok: true, daCo: true }; // bam 2 lan / gui lai do mat mang
  let ton = 0;
  if (ds.length === 1 && ds[0].id) {
    const id = String(ds[0].id), a = await cKim.doc(id).get(), b = a.exists ? null : await cTon.doc(id).get(), cu = a.exists ? a.data() : b && b.exists ? b.data() : null, m = mon[0];
    if (!cu || !chay(cu) || (a.exists && cu.Nguon !== 'DAU_GIA')) throw new Error('Món này vừa được người khác sửa hoặc xoá');
    if (a.exists) { await choMo(q.guild, cu.Week_Sheet); tuan.push(cu.Week_Sheet); if (cu.Nguon_Ma === m.n && cu.Ty_Le != null) m.tl = Number(cu.Ty_Le); } // giu ty le luc nhap
    if (m.gc == null) m.gc = cu.Ghi_Chu || '';
    const ban = m.ai || m.knb, goc = { Created_At: cu.Created_At }; if (!ban) ton = 1;
    if (a.exists && ban) batch.set(cKim.doc(id), banKim(m, cu.Week_Sheet, by, goc), { merge: true });
    else if (!a.exists && !ban) batch.set(cTon.doc(id), banTonKho(m, by, goc), { merge: true });
    else if (a.exists) { batch.set(cKim.doc(id), { Active: false }, { merge: true }); batch.set(cTon.doc(), banTonKho(m, by)); }
    else { batch.set(cTon.doc(id), { Active: false }, { merge: true }); batch.set(cKim.doc(), banKim(m, q.week, by)); }
  } else mon.forEach((m, i) => {
    const them = { Ma_Lenh: lenh, Created_At: new Date(Date.now() - i).toISOString() }; // dong tren cung hien truoc
    if (m.ai || m.knb) batch.set(cKim.doc(), banKim(m, q.week, by, them)); else { ton++; batch.set(cTon.doc(), banTonKho(m, by, them)); }
  });
  return ghiTuan(q.guild, tuan, KHOA, async t => {
    if (lenh) for (const c of [cKim, cTon]) if (!(await t.get(c.where('Ma_Lenh', '==', lenh).limit(1))).empty) return { ok: true, daCo: true }; // 2 lan bam cham nhau
    ghi.forEach(a => t.set(...a));
    return { ok: true, so: mon.length, ton };
  });
}

/** Ban hang ton, duoc ban 1 phan. q: { guild, week, id, sl, kim, ai, stt, nhan, ghiChu } */
async function banTon(q, by) {
  await choMo(q.guild, q.week);
  const ref = col(q.guild, 'hang_ton').doc(String(q.id)), ng = await nguon(q.guild), moiRef = col(q.guild, 'kim').doc();
  return ghiTuan(q.guild, q.week, KHOA, async t => {
    const s = await t.get(ref), cu = s.exists ? s.data() : null; if (!cu || !chay(cu)) throw new Error('Món này không còn trong hàng tồn');
    const m = kiemMon({ n: cu.Nguon_Ma, vp: cu.Vat_Pham, sl: q.sl, ai: q.ai, stt: q.stt, kim: q.kim, nhan: q.nhan, ghiChu: q.ghiChu == null ? cu.Ghi_Chu || '' : q.ghiChu }, -1, Object.assign({}, ng, { loai: ng.loai.concat({ ma: cu.Nguon_Ma, ten: cu.Nguon_Ten }) }));
    if (!m.ai) throw new Error('Chọn người mua');
    const con = (Number(cu.So_Luong) || 1) - m.sl; if (con < 0) throw new Error('Chỉ còn tồn ' + cu.So_Luong);
    t.set(moiRef, banKim(m, q.week, by));
    t.set(ref, con ? { So_Luong: con, Gia: 0 } : { Active: false, So_Luong: 0 }, { merge: true });
    return { ok: true, con };
  });
}

/** Danh dau da nhan / chua nhan kim. Khong doi luong nen lam duoc ca sau khi chot. q: { guild, id, nhan } */
async function nhanKim(q) {
  const ref = col(q.guild, 'kim').doc(String(q.id)), s = await ref.get();
  if (!s.exists || s.data().Nguon !== 'DAU_GIA') throw new Error('Không tìm thấy khoản này');
  await ref.set({ Da_Nhan: q.nhan !== false }, { merge: true });
  return { ok: true };
}

/** Bo 1 mon (chi danh dau, khong xoa dong). q: { guild, id } */
async function xoaDauGia(q) {
  const a = col(q.guild, 'kim').doc(String(q.id)), s = await a.get();
  if (s.exists) { if (s.data().Nguon !== 'DAU_GIA') throw new Error('Không phải khoản đấu giá'); await ghiTuan(q.guild, s.data().Week_Sheet, KHOA, async t => t.set(a, { Active: false }, { merge: true })); return { ok: true }; }
  const b = col(q.guild, 'hang_ton').doc(String(q.id)); if (!(await b.get()).exists) throw new Error('Không tìm thấy món này');
  await b.set({ Active: false }, { merge: true });
  return { ok: true };
}

/** Them / sua hoat dong danh giai. Ty le moi chi dung cho khoan nhap tu sau. q: { guild, ma?, ten, tl } */
async function luuGiai(q) {
  const ng = await nguon(q.guild), ten = chu(q.ten, 30), tl = Number(q.tl), ds = ng.tatCa.map(x => Object.assign({}, x)), k = logic.khoa(ten);
  if (!ten) throw new Error('Thiếu tên hoạt động');
  if (q.tl === '' || q.tl == null || !(tl >= 0 && tl <= 100)) throw new Error('Tỷ lệ bang nhận từ 0 đến 100');
  if (ng.giai.some(x => x.ma !== q.ma && logic.khoa(x.ten) === k) || ng.loai.some(x => logic.khoa(x.ten) === k)) throw new Error('Đã có hoạt động tên này');
  let x = q.ma ? ds.find(y => y.ma === q.ma) : ds.find(y => y.an && logic.khoa(y.ten) === k); // them lai ten da xoa: dung lai ma cu
  if (q.ma && !x) throw new Error('Không có hoạt động này');
  if (!x) { let n = 1; while (ds.some(y => y.ma === 'GI' + n)) n++; ds.push(x = { ma: 'GI' + n, mau: (n + 5) % 8 }); }
  x.ten = ten; x.tl = tron(tl); delete x.an;
  await dbio.datCauHinh(q.guild, 'Giai', ds);
  return { ok: true, ma: x.ma };
}
/** Bo hoat dong danh giai khoi danh sach chon; khoan da nhap giu nguyen. q: { guild, ma } */
async function xoaGiai(q) {
  const ds = ((await dbio.cauHinh(q.guild)).Giai || []).map(x => x.ma === q.ma ? Object.assign({}, x, { an: true }) : x);
  await dbio.datCauHinh(q.guild, 'Giai', ds);
  return { ok: true };
}

/** Chia kim cho nguoi danh giai. q: { guild, week, ma, maLenh, ds: [{ stt, kim, team }], tl: [65, 35] khi chia theo team } */
async function chiaGiai(q, by) {
  await choMo(q.guild, q.week);
  const lenh = chu(q.maLenh, 40); if (!lenh) throw new Error('Thiếu mã lệnh');
  const kim = (await layKimTuan(q.guild, q.week)).filter(chay);
  if (kim.some(k => k.Ma_Lenh === lenh)) return { ok: true, daCo: true };
  const c = choChia(kim).find(x => x.ma === q.ma); if (!c || !(c.cho > 0)) throw new Error('Không còn kim chờ chia');
  const co = new Set((await dbio.layRoster(q.guild)).filter(r => r.Status !== 'LEFT').map(r => Number(r.STT))), thay = new Set();
  const ds = (Array.isArray(q.ds) ? q.ds : []).map(x => ({ stt: Number(x.stt), kim: tron(Number(x.kim)), team: Number(x.team) || 0 })).filter(x => x.kim > 0);
  if (!ds.length || ds.length > 200) throw new Error('Chưa chọn ai');
  const tl = q.tl == null ? null : (Array.isArray(q.tl) ? q.tl : []).map(Number);
  if (tl) {
    if (tl.length < 2 || tl.length > 3 || tl.some(p => !(p > 0)) || Math.abs(tl.reduce((a, p) => a + p, 0) - 100) > 0.001) throw new Error('Tỷ lệ các team phải đủ 100%');
    tl.forEach((p, i) => { if (!ds.some(x => x.team === i + 1)) throw new Error('Team ' + (i + 1) + ' chưa có ai'); });
    if (ds.some(x => !tl[x.team - 1])) throw new Error('Có người chưa xếp team');
  }
  ds.forEach(x => { if (!co.has(x.stt)) throw new Error('STT ' + x.stt + ' không có trong bang'); if (thay.has(x.stt)) throw new Error('STT ' + x.stt + ' bị lặp'); thay.add(x.stt); });
  const tong = tron(ds.reduce((a, x) => a + x.kim, 0)); if (tong > c.cho + 0.001) throw new Error('Vượt số kim chờ chia (' + c.cho + ')');
  // Chia deu bi le 0,01: phan le don vao nguoi dau de tong dung bang so cho chia
  const le = tron(c.cho - tong); if (le > 0 && le <= ds.length * 0.01 + 1e-9) ds[0].kim = tron(ds[0].kim + le);
  const quy = (kim.find(k => k.Nguon === 'DAU_GIA' && k.Nguon_Ma === q.ma) || {}).Quy || 'CHUNG', luc = new Date().toISOString(), cc = col(q.guild, 'kim');
  return ghiTuan(q.guild, q.week, KHOA, async t => {
    const nay = (await t.get(cc.where('Week_Sheet', '==', q.week))).docs.map(d => d.data()).filter(chay); // doc lai trong giao dich: 2 nguoi chia cung luc khong chia lo
    if (nay.some(k => k.Ma_Lenh === lenh)) return { ok: true, daCo: true };
    if (tron(ds.reduce((a, x) => a + x.kim, 0)) > ((choChia(nay).find(x => x.ma === q.ma) || {}).cho || 0) + 0.001) throw new Error('Vừa có người chia giải này, mở lại để xem');
    ds.forEach(x => t.set(cc.doc(), Object.assign({ Week_Sheet: q.week, Loai: 'RIENG', Quy: quy, STT: x.stt, So_Kim: x.kim, Nguon: 'GIAI', Nguon_Ma: q.ma, Nguon_Ten: c.ten, Ghi_Chu: c.ten, Ma_Lenh: lenh, Active: true, By: by || '', Created_At: luc }, tl ? { Team: x.team, Team_TL: tl[x.team - 1] } : {})));
    return { ok: true, so: ds.length };
  });
}
/** Go 1 lan chia, kim quay lai cho chia. q: { guild, week, lenh } */
async function goChiaGiai(q) {
  await choMo(q.guild, q.week);
  const s = await col(q.guild, 'kim').where('Ma_Lenh', '==', String(q.lenh)).get(), ds = s.docs.filter(d => d.data().Nguon === 'GIAI' && d.data().Week_Sheet === q.week);
  if (!ds.length) throw new Error('Không tìm thấy lần chia này');
  await ghiTuan(q.guild, q.week, KHOA, async t => ds.forEach(d => t.set(d.ref, { Active: false }, { merge: true })));
  return { ok: true };
}

module.exports = { xemDauGia, luuDauGia, banTon, nhanKim, xoaDauGia, luuGiai, xoaGiai, chiaGiai, goChiaGiai, choChia, tienPhat, nguon, kiemMon, banKim, banTonKho };
