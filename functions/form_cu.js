// Form nguoi cu (cung link #moi=<bang>): nguoi da tung hoac dang o bang tu gui yeu cau, thu ky duyet thi moi doi danh sach.
//   Don nam chung don_moi voi nguoi moi, them: Loai QUAY_LAI | DOI_TEN | DOI_ACC | CAP_NHAT, Nguoi { s: STT, t: ten, z: Zalo luc gui }.
//   QUAY_LAI giu truoc 1 so (so cu neu con trong, khong thi so du bi 101-120). Ba viec kia khong dung toi so.
//   CAP_NHAT gui tu app moi (q.du): hoi them cac cau chon cua form, don co Doi: true va Tra chi giu nhung muc doi. Moi viec deu cho duyet; cai gi dang ngo thi co canh bao va phai xac nhan (canhBaoDoi).
//   Khong tra ma xem luong cho nguoi gui: ai cung go duoc ten nguoi khac.
'use strict';
const crypto = require('crypto');
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const zalo = require('./zalo');
const fm = require('./form_moi');

const VIEC = { QUAY_LAI: 'Mới quay lại bang', DOI_TEN: 'Đổi tên nhân vật', DOI_ACC: 'Đổi acc', CAP_NHAT: 'Cập nhật thông tin' };
const PHAI = ['Thiếu Lâm', 'Thiên Vương', 'Ngũ Độc', 'Đường Môn', 'Nga My', 'Thúy Yên', 'Cái Bang', 'Thiên Nhẫn', 'Võ Đang', 'Côn Lôn'];
const nay = () => new Date().toISOString(), loi = (code, o) => Object.assign({ ok: false, code }, o || {}), roi = r => r.Status === 'LEFT';
const cungTen = (a, b) => logic.khoaDau(a) === logic.khoaDau(b), chu = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const soRa = r => (roi(r) && Number(r.STT_Cu)) || Number(r.STT), zaloTach = z => String(z || '').split('/').map(s => s.trim()).filter(Boolean);
const lucTay = v => { const s = chu(v, 15); return /^\d[\d.,\s]*$/.test(s) ? s : ''; };

/** Cac cau chon cua form, tru nhung cau da co o rieng. Cau go chu khong hoi lai va khong tra ra ngoai vi ai cung tim duoc ten nguoi khac */
const cauChon = f => f.cau.filter(c => (c.kieu === 'MOT' || c.kieu === 'NHIEU') && fm.O_RIENG.indexOf(c.id) < 0);
/** Tim dung STT, dung ten (ingame, ten cu, Zalo), ca nguoi da roi bang. Khong goi y ten gan giong. q: { guild, tu } */
async function timCu(q) {
  const b = await fm.bangMo(q); if (!b) return loi('KHONG_CO_BANG'); const tu = chu(q.tu, 60), k = logic.khoa(tu), so = /^\d{1,3}$/.test(tu) ? Number(tu) : 0; if (!tu) return loi('THIEU_THONG_TIN');
  const giong = s => { const t = String(s || '').trim(); return !!t && (k ? logic.khoa(t) === k : t.toLowerCase() === tu.toLowerCase()); }, R = (await dbio.layRoster(b.id)).filter(r => r.Ingame_Canonical);
  const theoSo = so ? R.filter(r => soRa(r) === so) : [], theoTen = R.filter(r => theoSo.indexOf(r) < 0 && [r.Ingame_Canonical, r.Zalo_Name].concat(zaloTach(r.Zalo_Name), String(r.Aliases || '').split('|')).some(giong));
  const C = theoSo.length + theoTen.length ? cauChon(await fm.layForm(b.id)) : [], daChon = r => Object.fromEntries(C.map(c => [c.id, (r.Tra_Form || {})[c.id]]).filter(x => x[1] && x[1].length));
  const list = theoSo.concat(theoTen).sort((x, y) => roi(x) - roi(y)).slice(0, 8).map(r => { const z = zaloTach(r.Zalo_Name); return { k: Number(r.STT), so: soRa(r), ten: r.Ingame_Canonical, zalo: z[0] || '', zalo2: z.slice(1).join(' / '), phai: r.Phai || '', cap: r.Cap || '', lucTay: r.Luc_Tay || '', tra: roi(r) ? {} : daChon(r), roi: roi(r) ? String(r.Roi_Luc || '').slice(0, 10) || 'x' : '' }; });
  return { ok: true, list };
}

/** Lam sach theo tung viec. Tra ve { d: du lieu luu, thieu: [cau con thieu] } */
function docTra(viec, t, r) {
  t = t && typeof t === 'object' ? t : {}; const z0 = zaloTach(r.Zalo_Name), co = k => ({ QUAY_LAI: ['ingame', 'zalo', 'cap', 'luctay'], DOI_TEN: ['ingame'], DOI_ACC: ['ingame', 'phai', 'cap', 'luctay'], CAP_NHAT: ['zalo', 'zalo2', 'phai', 'cap', 'luctay'] })[viec].indexOf(k) >= 0;
  const d = { ingame: co('ingame') ? chu(t.ingame, 60) : r.Ingame_Canonical, zalo: co('zalo') ? chu(t.zalo, 60) : z0[0] || '', zalo2: co('zalo2') ? chu(t.zalo2, 60) : z0.slice(1).join(' / '), phai: co('phai') && PHAI.indexOf(t.phai) >= 0 ? t.phai : r.Phai || '', cap: co('cap') ? (/^\d{1,3}$/.test(chu(t.cap, 9)) ? chu(t.cap, 3) : '') : r.Cap || '', luctay: co('luctay') ? lucTay(t.luctay) : r.Luc_Tay || '' };
  const bat = { QUAY_LAI: ['ingame', 'zalo', 'cap'], DOI_TEN: ['ingame'], DOI_ACC: ['ingame', 'phai', 'cap'], CAP_NHAT: ['zalo'] }[viec], thieu = bat.filter(k => !d[k]);
  ['cap', 'luctay'].forEach(k => { if (co(k) && chu(t[k], 20) && !d[k] && thieu.indexOf(k) < 0) thieu.push(k); }); if (co('cap') && !chu(t.cap, 9) && viec === 'CAP_NHAT') d.cap = r.Cap || ''; if (co('luctay') && !chu(t.luctay, 9)) d.luctay = r.Luc_Tay || '';
  return { d, thieu };
}
const laCua = (x, r) => !!x.Loai && !!x.Nguoi && x.Nguoi.s === Number(r.STT) && cungTen(x.Nguoi.t, r.Ingame_Canonical);
const ghepZalo = d => zaloTach(d.zalo).concat(zaloTach(d.zalo2)).join(' / ');
/** Nhung muc se doi: [ten muc, dang co, moi] */
function khac(r, d) {
  return [['Tên nhân vật', r.Ingame_Canonical, d.ingame], ['Zalo', zaloTach(r.Zalo_Name).join(' / '), ghepZalo(d)], ['Môn phái', r.Phai, d.phai], ['Cấp', r.Cap, d.cap], ['Lực tay', r.Luc_Tay, d.luctay]].map(x => x.map(v => String(v == null || v === '-' ? '' : v))).filter(x => x[2] && x[1] !== x[2]);
}

/** Cau tra loi cua form khac gi so voi ho so. Tra ve { thieu } hoac { form: chi nhung cau doi (bo trong = xoa), doi: [ten cau, cu, moi] } */
async function soForm(g, r, q) {
  const C = cauChon(await fm.layForm(g)), cu = r.Tra_Form || {}, vao = Object.assign({}, q.tra); // "Muc khac" da go truoc day: nguoi choi khong thay lai, giu nguyen neu ho khong go cai moi
  C.forEach(c => { const k = c.id + '_khac', co = [].concat(vao[c.id] || []).length > 0; if (c.khac && cu[k] && !chu(vao[k], 200) && !(c.kieu === 'MOT' && co)) vao[k] = cu[k]; });
  const { tra, thieu } = fm.docTra(C, vao); if (thieu.length) return { thieu }; const moi = fm.hoSo(tra), form = {}, doi = [];
  C.forEach(c => { const x = noiCau(cu, c.id), y = noiCau(moi, c.id); if (x === y) return; doi.push([c.ten, x, y]); [c.id, c.id + '_khac'].forEach(k => { if (moi[k] || cu[k]) form[k] = moi[k] || ''; }); }); return { form, doi };
}
const noiCau = (o, id) => [].concat(o[id] || [], o[id + '_khac'] || []).join(', ');

/** q: { guild, don?, viec, k: STT dang luu, ten: ten luc tim, tra } */
async function guiCu(q) {
  const b = await fm.bangMo(q); if (!b) return loi('KHONG_CO_BANG'); const g = b.id, viec = Object.prototype.hasOwnProperty.call(VIEC, q.viec) ? q.viec : ''; if (!viec) return loi('THIEU_THONG_TIN');
  const x0 = await fm.docDon(g, q.don), cu = x0 && x0.Loai && (x0.TT === 'CHO' || x0.TT === 'TU_CHOI') ? x0 : null, don = cu ? cu.id : crypto.randomUUID(); if (x0 && x0.Loai && x0.TT === 'DANG') return loi('DA_DUYET');
  const R = await nho.trong(() => dbio.layRoster(g)), r = R.find(x => Number(x.STT) === Number(q.k) && cungTen(x.Ingame_Canonical, q.ten)); if (!r) return loi('KHONG_THAY'); if (roi(r) !== (viec === 'QUAY_LAI')) return loi('SAI_VIEC', { roi: roi(r) });
  const { d, thieu } = docTra(viec, q.tra, r); if (thieu.length) return loi('THIEU', { thieu });
  let rieng = null; if (viec === 'CAP_NHAT' && q.du) { // don chi giu nhung muc doi, de duyet sau khong ghi de len cai thu ky vua sua
    const f = await soForm(g, r, q); if (f.thieu) return loi('THIEU', { thieu: f.thieu }); const dz = ghepZalo(d) !== zaloTach(r.Zalo_Name).join(' / '), doi = khac(r, dz ? d : Object.assign({}, d, { zalo: '', zalo2: '' })).concat(f.doi); if (!doi.length) return loi('KHONG_DOI');
    const T = { ingame: r.Ingame_Canonical, zalo: dz ? d.zalo : '', zalo2: dz ? d.zalo2 : '', phai: d.phai !== (r.Phai || '') ? d.phai : '', cap: d.cap !== String(r.Cap || '') ? d.cap : '', luctay: d.luctay !== String(r.Luc_Tay || '') ? d.luctay : '', form: f.form }; rieng = { T, dong: [{ ten: 'Việc', v: VIEC[viec] }].concat(doi.map(x => ({ ten: x[0], v: x[2] || 'Bỏ trống' }))) };
  }
  if ((viec === 'DOI_TEN' || viec === 'DOI_ACC') && cungTen(d.ingame, r.Ingame_Canonical) && d.ingame === r.Ingame_Canonical) return loi('KHONG_DOI'); const doi = khac(r, d); if (viec === 'CAP_NHAT' && !rieng && !doi.length) return loi('KHONG_DOI');
  const tr = R.find(x => x !== r && !roi(x) && cungTen(x.Ingame_Canonical, d.ingame)); if (tr) return loi('TRUNG', { trung: { stt: Number(tr.STT), ingame: tr.Ingame_Canonical } });
  const cho = (await nho.trong(() => fm.choDuyet(g))).filter(x => x.id !== don); if (cho.some(x => laCua(x, r))) return loi('DANG_CHO');
  if (!cungTen(d.ingame, r.Ingame_Canonical) && cho.some(x => cungTen(x.Ingame, d.ingame))) return loi('TRUNG', { trung: { cho: true, ingame: d.ingame } });
  const dong = [{ ten: 'Việc', v: VIEC[viec] }, { ten: 'Tên nhân vật', v: d.ingame }, { ten: 'Zalo', v: ghepZalo(d) }, { ten: 'Môn phái', v: d.phai }, { ten: 'Cấp', v: d.cap }, { ten: 'Lực tay', v: d.luctay }].filter(x => x.v && x.v !== '-');
  for (let lan = 0; lan < 8; lan++) {
    const giuLai = viec === 'QUAY_LAI' && cu && cu.Loai === 'QUAY_LAI' && !lan && (await nho.trong(async () => (await fm.sttDuBi(g, don)).concat(await fm.sttTrong(g, don)))).indexOf(cu.STT) >= 0;
    const stt = viec !== 'QUAY_LAI' ? Number(r.STT) : giuLai ? cu.STT : await nho.trong(() => require('./members').soVeLai(g, r, R, don));
    const kq = await nho.ghi([g], ['don'], () => dbio.db().runTransaction(async t => {
      const refD = fm.refDon(g, don), sD = await t.get(refD), y = sD.exists ? sD.data() : null; if (y && y.TT !== 'CHO' && y.TT !== 'TU_CHOI') return 'DA_DUYET';
      if (viec === 'QUAY_LAI') { const s = await t.get(fm.refGiu(g, stt)), tv = await t.get(dbio.db().collection('guilds').doc(g).collection('thanh_vien').doc(String(stt))); if ((s.exists && s.data().Don !== don) || (tv.exists && tv.data().Status !== 'LEFT')) return 'STT_HET'; }
      if (y && y.Loai === 'QUAY_LAI' && y.TT === 'CHO' && (viec !== 'QUAY_LAI' || y.STT !== stt)) t.delete(fm.refGiu(g, y.STT));
      const o = { TT: 'CHO', Loai: viec, Nguoi: { s: Number(r.STT), t: r.Ingame_Canonical, z: r.Zalo_Name || '', so: soRa(r) }, STT: stt, Ingame: d.ingame, Zalo: ghepZalo(d), Tra: rieng ? rieng.T : d, Dong: rieng ? rieng.dong : dong, ...(rieng ? { Doi: true } : {}), Ma: '', Ly_Do: '', Gui_Luc: nay(), Zalo_User_ID: '', Zalo_Chat_ID: '' };
      if (viec === 'QUAY_LAI') t.set(fm.refGiu(g, stt), { Don: don }); t.set(refD, o); return o;
    }));
    if (kq === 'STT_HET') continue; return typeof kq === 'string' ? loi(kq) : { ok: true, don: fm.donRa(Object.assign({ id: don }, kq), b) };
  }
  throw new Error('Đang có nhiều người gửi cùng lúc, thử lại sau ít giây');
}

/** Dung nguoi cua don: dung so va ten luc gui, da doi so thi tim theo ten. */
function nguoiCua(R, d) {
  const N = d.Nguoi, la = x => cungTen(x.Ingame_Canonical, N.t) || cungTen(x.Ingame_Canonical, d.Ingame), r = R.find(x => Number(x.STT) === N.s && la(x)); if (r) return r;
  const L = R.filter(x => cungTen(x.Ingame_Canonical, N.t) && logic.khoa(x.Zalo_Name) === logic.khoa(N.z)), H = L.filter(x => roi(x) === (d.Loai === 'QUAY_LAI')); if (H.length === 1) return H[0];
  return d.Loai === 'QUAY_LAI' ? R.find(x => Number(x.STT) === d.STT && !roi(x) && cungTen(x.Ingame_Canonical, d.Ingame)) || null : L[0] || null;
}
/** He so cong cua 1 nguoi neu choi phai nay: rieng, roi vai tro, roi phai (nhu logic.tinhLuong) */
function heSoCua(hs, r, phai) { const tim = (l, k) => { const f = hs.filter(h => logic.bat(h.Active) && h.Loai === l && String(h.Khoa).toLowerCase() === String(k || '').toLowerCase()); return f.length ? Math.max(...f.map(h => Number(h.He_So))) : null; }; if (r.He_So !== '' && r.He_So != null) return Number(r.He_So); const v = tim('VAI_TRO', r.Vai_Tro); if (v != null) return v; const p = tim('PHAI', phai); return p == null ? 1 : p; }
/** Nhung cho trung, sai sot hoac dung toi luong: phai xem va xac nhan moi duyet duoc. cauTen: { id cau: ten } */
function canhBaoDoi(R, r, d, hs) {
  const T = d.Tra, cb = [], khacNguoi = R.filter(x => x !== r && !roi(x) && x.Ingame_Canonical), ai = x => 'STT ' + x.STT + ' ' + x.Ingame_Canonical, so = v => Number(String(v == null ? '' : v).replace(/[.,\s]/g, '')) || 0, vn = v => String(v).replace('.', ',');
  if (T.ingame && T.ingame !== r.Ingame_Canonical) { const g = khacNguoi.find(x => logic.khoa(x.Ingame_Canonical) && logic.khoa(x.Ingame_Canonical) === logic.khoa(T.ingame)); if (g) cb.push('Tên mới gần giống ' + ai(g) + '. Kiểm tra có gõ nhầm người không.'); }
  const zc = zaloTach(r.Zalo_Name).map(z => logic.khoa(z)); zaloTach(ghepZalo(T)).filter(z => logic.khoa(z) && zc.indexOf(logic.khoa(z)) < 0).forEach(z => { const t = khacNguoi.find(x => zaloTach(x.Zalo_Name).some(y => logic.khoa(y) === logic.khoa(z))); if (t) cb.push('Zalo ' + z + ' đang là của ' + ai(t) + '.'); });
  const pc = r.Phai && r.Phai !== '-' ? r.Phai : ''; if (T.phai && T.phai !== pc) { const a = heSoCua(hs, r, pc), b = heSoCua(hs, r, T.phai); if (pc) cb.push('Đổi môn phái từ ' + pc + ' sang ' + T.phai + '.' + (a === b ? ' Hệ số lương giữ nguyên.' : '')); if (a !== b) cb.push('Hệ số lương của các tuần chưa chốt đổi từ ' + vn(a) + ' thành ' + vn(b) + '.'); }
  const c0 = Number(r.Cap) || 0, c1 = Number(T.cap) || 0; if (T.cap && c1 !== c0 && d.Loai !== 'DOI_ACC') { if (c1 < 1 || c1 > 200) cb.push('Cấp ' + T.cap + ' có vẻ gõ nhầm.'); else if (c0 && c1 < c0) cb.push('Cấp giảm từ ' + c0 + ' xuống ' + c1 + '.'); else if (c0 && c1 - c0 >= 10) cb.push('Cấp tăng ' + (c1 - c0) + ' cấp một lần, từ ' + c0 + ' lên ' + c1 + '.'); }
  const l0 = so(r.Luc_Tay), l1 = so(T.luctay); if (T.luctay && l1 !== l0) { if ((l1 > 0 && l1 < 100) || l1 >= 1e6) cb.push('Lực tay ' + T.luctay + ' có vẻ gõ nhầm.'); else if (l0 && l1 && d.Loai !== 'DOI_ACC' && (l1 >= l0 * 2 || l1 * 2 <= l0)) cb.push('Lực tay đổi nhiều, từ ' + r.Luc_Tay + ' thành ' + T.luctay + '.'); }
  if (d.Loai === 'CAP_NHAT' && r.Form_Luc && Date.parse(d.Gui_Luc) - Date.parse(r.Form_Luc) < 864e5) cb.push('Người này đã cập nhật trong 24 giờ qua, có thể gửi trùng hoặc bị người khác sửa.');
  return cb;
}
/** Phan them cho the duyet cua thu ky */
function theDuyet(R, d, hs, cauTen) {
  const r = nguoiCua(R, d), o = { loai: d.Loai, nguoi: { so: d.Nguoi.so, ten: d.Nguoi.t, zalo: d.Nguoi.z, roi: r && roi(r) ? String(r.Roi_Luc || '').slice(0, 10) : '' }, doi: r ? khac(r, d.Tra) : [], canhBao: [], cu: 0 };
  if (!r) o.canhBao.push('Không còn thấy ' + d.Nguoi.t + ' trong danh sách. Từ chối để họ gửi lại.');
  else if (roi(r) !== (d.Loai === 'QUAY_LAI')) o.canhBao.push(roi(r) ? r.Ingame_Canonical + ' đã rời bang sau khi gửi. Từ chối để họ chọn lại.' : r.Ingame_Canonical + ' đang ở trong bang, STT ' + r.STT + '.');
  if (r && d.Tra.form) o.doi = o.doi.concat(Array.from(new Set(Object.keys(d.Tra.form).map(k => k.replace(/_khac$/, ''))), id => [cauTen[id] || id, noiCau(r.Tra_Form || {}, id), noiCau(d.Tra.form, id) || 'Bỏ trống']).filter(x => x[1] !== x[2]));
  if (r && roi(r) === (d.Loai === 'QUAY_LAI')) { const x = canhBaoDoi(R, r, d, hs || []); o.canhBao.push(...x); o.xn = x.length; }
  if (r && roi(r) && d.Loai === 'QUAY_LAI' && d.STT !== d.Nguoi.so) o.canhBao.unshift('Số cũ ' + d.Nguoi.so + ' đã có người nên cấp số ' + (d.STT > 100 ? 'dự bị ' : '') + d.STT + '.');
  return o;
}
const nhan = async (r, tin) => { if (!r || !r.Zalo_Chat_ID) return 'CHUA_NOI'; try { return (await zalo.guiTinZalo(r.Zalo_Chat_ID, tin)).ok ? 'DA_NHAN' : 'LOI'; } catch (e) { return 'LOI'; } };

/** Ghi don cap nhat (Doi: true) vao ho so: chi nhung muc co trong don */
async function apDung(g, r, d) {
  const T = d.Tra, ref = dbio.db().collection('guilds').doc(g).collection('thanh_vien').doc(String(r.STT));
  return dbio.db().runTransaction(async t => {
    const s = await t.get(ref), x = s.exists ? s.data() : null; if (!x || x.Status === 'LEFT' || !cungTen(x.Ingame_Canonical, r.Ingame_Canonical)) throw new Error(r.Ingame_Canonical + ' vừa thay đổi trong danh sách, thử lại');
    const n = Object.assign({}, x), z = ghepZalo(T), f = Object.assign({}, x.Tra_Form); if (z) { n.Zalo_Name = z; n.Discord_Raw = [r.STT, x.Ingame_Canonical, z].join(' - '); } if (T.phai) n.Phai = T.phai; if (T.cap) n.Cap = T.cap; if (T.luctay) n.Luc_Tay = T.luctay;
    Object.keys(T.form || {}).forEach(k => { if (T.form[k] && T.form[k].length) f[k] = T.form[k]; else delete f[k]; }); n.Tra_Form = f; n.Form_Luc = d.Gui_Luc; t.set(ref, n);
  });
}
const tenCau = async g => Object.fromEntries((await fm.layForm(g)).cau.map(c => [c.id, c.ten])), dsHeSo = g => require('./members').layHeSoCong(g), tomDoi = L => L.map(x => x[0] + ' ' + (x[1] || 'trống') + ' thành ' + x[2]).join('; ').slice(0, 400);
/** Duyet 1 lan nhieu don cap nhat KHONG co canh bao. Don co canh bao thi de lai cho duyet tung nguoi. q: { guild, ids } */
async function duyetNhieu(q, by) {
  const g = q.guild, b = (await dbio.moiBang()).find(x => x.id === g), ids = Array.from(new Set(Array.isArray(q.ids) ? q.ids : [])).slice(0, 120), [R, hs, ten] = await Promise.all([dbio.layRoster(g), dsHeSo(g), tenCau(g)]), xong = [], lai = [];
  const mot = async id => {
    let d; try { d = await fm.layDonDeDuyet(g, id); } catch (e) { return lai.push(id); } const tra = () => fm.refDon(g, id).set({ TT: 'CHO' }, { merge: true }), r = d.Doi ? nguoiCua(R, d) : null;
    try { const o = r && theDuyet(R, d, hs, ten); if (!o || o.canhBao.length) { await tra(); return lai.push(id); } await apDung(g, r, d); await fm.refDon(g, id).set({ TT: 'DUYET', STT: Number(r.STT), Duyet_Luc: nay(), Duyet_Boi: by }, { merge: true }); xong.push(r); } catch (e) { await tra(); lai.push(id); }
  };
  for (let i = 0; i < ids.length; i += 8) await Promise.all(ids.slice(i, i + 8).map(mot));
  await Promise.all(xong.map(r => nhan(r, 'Thư ký đã duyệt: ' + VIEC.CAP_NHAT + '.\n\nBang ' + b.ten + ', STT của bạn: ' + r.STT)));
  return { ok: true, xong: xong.length, lai: lai.length, _nk: 'Duyệt ' + xong.length + ' form cập nhật thông tin: STT ' + xong.map(r => r.STT).sort((x, y) => x - y).join(', ') };
}
/** Goi tu form_moi.duyetDon, don da duoc giu (DANG). tra(): tra don ve dang cho */
async function duyetCu(q, by, d, b, tra) {
  const g = q.guild, members = require('./members'), T = d.Tra; let stt, r, tom = '';
  try {
    const R = await dbio.layRoster(g); r = nguoiCua(R, d); if (!r) throw new Error('Không còn thấy ' + d.Nguoi.t + ' trong danh sách. Từ chối để họ gửi lại');
    const the = theDuyet(R, d, await dsHeSo(g), d.Doi ? await tenCau(g) : {}); tom = tomDoi(the.doi); if (the.xn && q.chac !== true) { await tra(); return loi('CAN_XAC_NHAN', { canhBao: the.canhBao }); }
    if (d.Doi) { if (roi(r)) throw new Error(r.Ingame_Canonical + ' đã rời bang. Từ chối để họ chọn lại'); stt = Number(r.STT); await apDung(g, r, d); }
    else { const p = { guild: g, stt: Number(r.STT), ingame: T.ingame }; stt = p.stt;
    if (d.Loai !== 'DOI_TEN') { if (d.Loai !== 'DOI_ACC') p.zalo = ghepZalo(T); if (T.phai) p.phai = T.phai; if (T.cap) p.cap = T.cap; }
    if (d.Loai === 'QUAY_LAI') {
      if (roi(r)) {
        stt = q.stt ? Number(q.stt) : d.STT; const trong = (await fm.sttDuBi(g, d.id)).concat(await fm.sttTrong(g, d.id)); if (trong.indexOf(stt) < 0 && !(stt === p.stt && stt > 120)) { await tra(); return loi('STT_HET', { stt, trong }); }
        const tr = R.find(x => x !== r && !roi(x) && cungTen(x.Ingame_Canonical, T.ingame)); if (tr) throw new Error('Tên ' + T.ingame + ' đang có STT ' + tr.STT + ' dùng');
        await fm.refGiu(g, d.STT).delete(); p.sttMoi = stt; p.roiBang = false;
      } else if (stt !== d.STT) throw new Error(r.Ingame_Canonical + ' đang ở trong bang, STT ' + r.STT);
    } else if (roi(r)) throw new Error(r.Ingame_Canonical + ' đã rời bang. Từ chối để họ chọn lại');
    const k = await members.suaTV(p); if (!k.ok) throw new Error('STT ' + stt + ' vừa có người dùng, duyệt lại'); stt = k.stt;
    if (T.luctay) await dbio.suaThanhVien(g, stt, { Luc_Tay: T.luctay }); if (d.Loai === 'DOI_ACC' && r.Form_Luc) await dbio.suaThanhVien(g, stt, { Tra_Form_Cu: r.Tra_Form || null, Tra_Form: null, Form_Luc: '' }); /* trang bi, vai tro cua acc cu khong con dung */ if (d.Loai === 'QUAY_LAI') await members.sinhMa(g, stt); }
  } catch (e) { await tra(); throw e; }
  await fm.refDon(g, d.id).set({ TT: 'DUYET', STT: stt, Duyet_Luc: nay(), Duyet_Boi: by }, { merge: true }); if (d.Loai === 'QUAY_LAI') await fm.refGiu(g, d.STT).delete();
  const doi = d.Loai !== 'DOI_TEN' && d.Loai !== 'DOI_ACC' ? '' : ' ' + d.Nguoi.t + ' thành ' + T.ingame;
  return { ok: true, stt, ingame: T.ingame, loai: d.Loai, tin: await nhan(r, 'Thư ký đã duyệt: ' + VIEC[d.Loai] + (doi ? doi.replace(d.Nguoi.t, 'từ ' + d.Nguoi.t) : '') + '.\n\nBang ' + b.ten + ', STT của bạn: ' + stt), _nk: 'Duyệt form người cũ: ' + VIEC[d.Loai] + (doi || ' ' + T.ingame) + ', STT ' + stt + (d.Doi && tom ? '. ' + tom : '') };
}
async function tuChoiCu(d, b, R) {
  return { ok: true, ingame: d.Nguoi.t, loai: d.Loai, tin: await nhan(nguoiCua(R, d), 'Yêu cầu ' + VIEC[d.Loai].toLowerCase() + ' ở bang ' + b.ten + ' chưa được duyệt.' + (d.Ly_Do ? '\n\nLý do: ' + d.Ly_Do : '') + '\n\nBấm link để sửa và gửi lại:\n' + fm.linkForm(b.id)), _nk: 'Từ chối form người cũ: ' + VIEC[d.Loai] + ', ' + d.Nguoi.t };
}

module.exports = { timCu, guiCu, duyetNhieu, tenCau, dsHeSo, theDuyet, duyetCu, tuChoiCu, VIEC, PHAI };
