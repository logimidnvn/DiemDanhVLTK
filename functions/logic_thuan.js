// Logic thuan (khong goi Google) - port tu Code.gs, dung lai nguyen van cho Firebase Cloud Functions
'use strict';
const NHOM1 = { chinh: 'PLD', gop: ['BOSS'] };
const GIO_GUI = { CONG4: '23:30', CONG7: '08:00', LUONG: '19:00' };
const PHAI_MA = { TL: 'Thiếu Lâm', TV: 'Thiên Vương', DM: 'Đường Môn', '5D': 'Ngũ Độc', ND: 'Ngũ Độc', NM: 'Nga My', TY: 'Thúy Yên', CB: 'Cái Bang', TN: 'Thiên Nhẫn', VD: 'Võ Đang', CL: 'Côn Lôn' };

function boDau(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}
function khoa(s) { return boDau(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function khoaDau(s) { return String(s == null ? '' : s).normalize('NFC').toLowerCase().replace(/[\s\-_.…]+/g, ''); }

function giong(a, b) { // 0..1 theo Levenshtein
  if (!a || !b) return 0;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = q;
  }
  return 1 - p[b.length] / Math.max(a.length, b.length);
}

function phanTen(s) { // "Toro/Đại Sư Tỷ", "1981 (bùa)" -> các cách gọi
  const goc = String(s || '').replace(/\([^)]*\)/g, ' '); return [goc].concat(goc.split('/')).map(khoa).filter((k, i, a) => k.length >= 2 && a.indexOf(k) === i);
}
/** Dòng Discord thật: "0010 - NM - Đại Sư Tỷ - Trâm", "33- Nhất Vân Long - Duy Đỗ", "006 Tao Tên Tài", "007 - Táng Thiên Cổ Chùy - C..." */
function tachDong(raw) {
  let s = String(raw || '').normalize('NFC').replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D~|]/g, '-').replace(/\s+/g, ' ').trim();
  const c = s.search(/\.{2,}|…/), cut = c >= 0; if (cut) s = s.slice(0, c).trim(); // sau "..." chỉ còn icon micro bị OCR đọc nhầm
  let stt = null;
  const m = s.match(/^\W{0,3}(\d{1,4})\s*[-.:_)]\s*(.*)$/) || s.match(/^\W{0,3}(\d{1,4})\s+(\D.*)$/) || s.match(/^(\d{1,4})()$/);
  if (m) { stt = Number(m[1]); s = m[2]; }
  let p = s.split(/[-_]/).map(x => x.trim()).filter(x => khoa(x)), phai = '';
  if (p.length > 1 && PHAI_MA[p[0].toUpperCase()]) { phai = PHAI_MA[p[0].toUpperCase()]; p = p.slice(1); }
  return { raw: String(raw), stt: stt, ingame: p[0] || '', zalo: p.slice(1).join(' - '), rest: p.join(' - '), phai: phai, cut: cut };
}

function chuanBiRoster(roster) {
  const seen = {};
  return roster.map(r => {
    const stt = Number(r.STT);
    if (!Number.isInteger(stt) || stt <= 0) throw new Error('STT không hợp lệ trong Roster_Mapping: ' + r.STT);
    if (seen[stt]) throw new Error('STT bị trùng trong Roster_Mapping: ' + stt);
    seen[stt] = 1;
    const al = String(r.Aliases || '').split('|').map(khoa).filter(String), dr = tachDong(r.Discord_Raw);
    const ca = String(r.Aliases || '').split('|').filter(String).map(a => { const t = tachDong(a); return { k: khoa(a), stt: t.stt, rest: khoa(t.rest), cut: t.cut }; });
    return { stt: stt, active: r.Status !== 'LEFT', ca: ca, dau: khoaDau(String(r.Ingame_Canonical).replace(/\([^)]*\)/g, '')),
      ds: phanTen(r.Ingame_Canonical).concat(phanTen(dr.ingame), al), zl: phanTen(r.Zalo_Name).concat(dr.cut ? [] : phanTen(dr.zalo)),
      zt: String(r.Zalo_Name || '').split('/').map(z => z.split(/\s+/).map(khoa).filter(String)) };
  });
}

/**
 * Đối soát 1 dòng bằng 3 tín hiệu: STT, tên ingame, tên Zalo. Phải có 2 tín hiệu khớp (hoặc tên trùng tuyệt đối, duy nhất) mới OK;
 * còn lại NEED_REVIEW kèm gợi ý. Trả null nếu là chữ rác trên ảnh.
 */
function doiSoat(raw, idx) {
  const d = tachDong(raw), ten = phanTen(d.ingame), kz = khoa(d.zalo), tz = d.zalo.split(/\s+/).map(khoa).filter(String);
  const kq = (st, stt, how, conf, why, sg) => ({ raw: d.raw, status: st, stt: stt, method: how, conf: Math.round(conf * 100) / 100, reason: why || '', suggest: sg || '', phai: d.phai });
  const act = idx.filter(r => r.active), cutTen = d.cut && !d.zalo;
  // Ca dong da duoc admin duyet va bat "Nho cach viet nay": nhan lai ngay (alias luu nguyen dong, gom ca STT va ten Zalo).
  // Dong bi cat "..." thi diem cat moi lan co the khac nhau: chap nhan phan dau trung nhau neu cung STT.
  if (ten.length) {
    const kd = khoa(d.raw), kr = khoa(d.rest);
    const nho = act.filter(r => r.ca.some(a => a.k === kd || (d.stt != null && a.stt === d.stt && (a.rest === kr ||
      ((a.cut || d.cut) && Math.min(a.rest.length, kr.length) >= 8 && (d.cut && a.rest.indexOf(kr) === 0 || a.cut && kr.indexOf(a.rest) === 0))))));
    if (nho.length === 1) return kq('OK', nho[0].stt, 'DA_NHO', 1);
  }
  const trung = r => ten.some(t => r.ds.indexOf(t) >= 0);
  const diem = r => !ten.length ? 0 : trung(r) ? 1 : Math.max.apply(null, [0].concat(r.ds.map(k => Math.max.apply(null, ten.map(t => cutTen && t.length >= 4 && k.indexOf(t) === 0 ? 0.95 : giong(t, k))))));
  const dZalo = r => { // khớp tên Zalo, kể cả gọi tắt ("Cát" / "Hoàng Cát") hoặc bị cắt ("Minh Tr...")
    if (!kz) return 0; if (r.zl.indexOf(kz) >= 0) return 1;
    if (d.cut) return kz.length >= 3 && r.zl.some(z => z.indexOf(kz) === 0) ? 0.9 : 0;
    if (kz.length >= 3 && r.zt.some(z => z.length > 1 && tz.every(t => z.indexOf(t) >= 0))) return 0.85;
    return Math.max.apply(null, [0].concat(r.zl.map(z => z.length >= 4 && giong(kz, z) >= 0.8 ? 0.8 : 0)));
  };
  const top = act.map(r => ({ r: r, s: diem(r) })).sort((a, b) => b.s - a.s), exact = act.filter(trung);

  if (!d.cut && !exact.length && !/\p{L}/u.test(d.raw)) return null; // giờ, cấp, máu... trên ảnh
  if (d.stt != null) {
    const me = idx.find(r => r.stt === d.stt);
    if (me && !me.active) return kq('NEED_REVIEW', '', 'STT', 0.3, 'STT ' + d.stt + ' đã rời bang', '');
    if (me) {
      if (!ten.length) return kq('NEED_REVIEW', '', 'STT', 0.5, 'Chỉ đọc được STT', me.stt);
      if (trung(me)) return kq('OK', me.stt, 'STT+TEN', 1);
      const s = diem(me), z = dZalo(me), khac = top.find(x => x.r.stt !== me.stt);
      if (exact.length) return kq('NEED_REVIEW', '', 'STT_LECH_TEN', 0.4, 'STT ' + d.stt + ' nhưng tên là của STT ' + exact.map(r => r.stt).join(', '), exact.length === 1 ? exact[0].stt : '');
      if (s >= 0.75 && !(khac && khac.s >= s)) return kq('OK', me.stt, 'STT+GAN_DUNG', s);
      if (z >= 0.8) return kq('OK', me.stt, 'STT+ZALO', z);
      return kq('NEED_REVIEW', '', 'STT_LECH_TEN', s, 'STT đúng nhưng tên không khớp', s >= 0.4 ? me.stt : '');
    }
    return kq('NEED_REVIEW', '', 'STT_MOI', 0.2, 'STT ' + d.stt + ' chưa có trong danh sách', exact.length === 1 ? exact[0].stt : '');
  }
  if (!ten.length) return null;
  if (exact.length === 1) return kq('OK', exact[0].stt, 'TEN', 0.95);
  if (exact.length > 1) {
    const e = exact.filter(r => dZalo(r) >= 0.8), dau = exact.filter(r => r.dau === khoaDau(d.ingame));
    if (e.length === 1) return kq('OK', e[0].stt, 'TEN+ZALO', 0.95); if (dau.length === 1 && !kz) return kq('OK', dau[0].stt, 'TEN_CO_DAU', 0.9);
    return kq('NEED_REVIEW', '', 'TRUNG_TEN', 0.5, 'Nhiều người trùng tên: ' + exact.map(r => r.stt).join(', '), '');
  }
  if (cutTen) {
    const pre = act.filter(r => ten[0].length >= 4 && r.ds.some(k => k.indexOf(ten[0]) === 0));
    return kq('NEED_REVIEW', '', 'TEN_CAT', 0.5, pre.length > 1 ? 'Tên bị cắt khớp nhiều người: ' + pre.map(r => r.stt).join(', ') : 'Tên bị cắt và thiếu STT', pre.length === 1 ? pre[0].stt : '');
  }
  if (top[0] && top[0].s >= 0.6) return kq('NEED_REVIEW', '', 'GAN_DUNG', top[0].s, 'Tên gần giống, cần xác nhận', top[0].r.stt);
  return null;
}

function doiSoatCapDoi(raw, idx) {
  const a = doiSoat(raw, idx), d = tachDong(raw);
  if (!d.ingame || !d.zalo) return a;
  const dao = doiSoat((d.stt != null ? d.stt + ' - ' : '') + d.zalo + ' - ' + d.ingame, idx);
  if (a && a.status === 'OK' && (!dao || dao.status !== 'OK')) return a;
  if (dao && dao.status === 'OK' && (!a || a.status !== 'OK')) return dao;
  if (a && dao) return a.conf >= dao.conf ? a : dao;
  return a || dao;
}
function dongTheoThuTu(raw, thuTu) {
  if (thuTu !== 'ZALO_INGAME') return String(raw);
  const d = tachDong(raw); if (!d.ingame || !d.zalo) return String(raw);
  return (d.stt != null ? d.stt + ' - ' : '') + d.zalo + ' - ' + d.ingame;
}

/* ----- Khảo sát Google Form -> danh sách thành viên ----- */
function chuanPhai(v) { const k = khoa(v), t = Object.keys(PHAI_MA).find(m => khoa(PHAI_MA[m]) === k || m.toLowerCase() === k); return t ? PHAI_MA[t] : String(v || '').trim(); }
/** Chỉ lấy cột cần: giờ gửi, Zalo, nhân vật, cấp, môn phái, hệ phái (và STT, Bang nếu biểu mẫu có). Bỏ lực tay, trang bị, mức đầu tư. */
function locKhaoSat(bang) {
  const H = (bang[0] || []).map(khoa), tim = re => H.findIndex(h => re.test(h));
  const c = { gio: tim(/dauthoigian|timestamp/), zalo: tim(/zalo/), ingame: tim(/nhanvat|ingame/), cap: tim(/^cap(do)?$|^level/), phai: tim(/^monphai/), he: tim(/^hephai/), stt: tim(/^stt/), bang: tim(/^bang$|^banghoi|^bangnao|tenbang/) };
  if (c.ingame < 0 || c.zalo < 0) throw new Error('Không thấy cột Tên Zalo và Tên nhân vật trong bảng khảo sát');
  const o = (r, k) => c[k] < 0 || r[c[k]] == null ? '' : r[c[k]];
  const gio = v => { if (v && typeof v.getTime === 'function') return v.getTime(); const m = String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d\d)/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4] - 7, +m[5]) : 0; };
  return bang.slice(1).map((r, i) => {
    const ten = String(o(r, 'ingame')).trim(), he = khoa(o(r, 'he'));
    return { dong: i + 2, gio: gio(o(r, 'gio')), zalo: String(o(r, 'zalo')).trim(), ingame: ten, cap: Number(o(r, 'cap')) || '', phai: chuanPhai(o(r, 'phai')), vaiTro: /su?p?port|buff/.test(he) ? 'Support' : '', stt: Number(o(r, 'stt')) || 0, bang: String(o(r, 'bang')).trim() };
  }).filter(r => r.ingame);
}
/**
 * So từng câu trả lời với danh sách bang. Không tự ghi. Loại kết quả:
 * KHOP (không đổi gì), CAP_NHAT (khớp người, có thông tin mới), DOI_TEN (cùng Zalo, khác nhân vật), MOI (chưa có), CAN_XEM (mâu thuẫn)
 */
function soKhaoSat(ds, roster) {
  const act = roster.filter(r => r.Status !== 'LEFT'), idx = chuanBiRoster(act), info = {}; act.forEach(r => { info[Number(r.STT)] = r; });
  const kZalo = (z, r) => { const k = phanTen(z), t = String(z).split(/\s+/).map(khoa).filter(String); return !k.length ? 0 : k.some(x => r.zl.indexOf(x) >= 0) ? 1 : r.zt.some(w => w.length && t.length && (w.every(x => t.indexOf(x) >= 0) || t.every(x => w.indexOf(x) >= 0))) ? 0.8 : 0; };
  const kTen = (n, r) => { const k = phanTen(n); return k.some(x => r.ds.indexOf(x) >= 0) ? 1 : Math.max.apply(null, [0].concat(r.ds.map(d => Math.max.apply(null, [0].concat(k.map(x => giong(x, d))))))); };
  const kq = ds.map(d => {
    const c = idx.map(r => ({ r: r, t: kTen(d.ingame, r), z: kZalo(d.zalo, r) })), ra = (loai, stt, ly) => Object.assign({}, d, { loai: loai, stt: stt || '', lyDo: ly || '' });
    if (d.stt && info[d.stt]) { const x = c.find(y => y.r.stt === d.stt); return x.t >= 0.75 || x.z >= 0.8 ? ra('CAP_NHAT', d.stt) : ra('CAN_XEM', d.stt, 'STT ' + d.stt + ' đang là ' + info[d.stt].Ingame_Canonical); }
    const ca = c.filter(x => x.t >= 0.8 && x.z >= 0.8), ten = c.filter(x => x.t === 1), za = c.filter(x => x.z === 1);
    if (ca.length) { ca.sort((a, b) => b.t + b.z - a.t - a.z); if (ca.length === 1 || ca[0].t + ca[0].z > ca[1].t + ca[1].z) return ra('CAP_NHAT', ca[0].r.stt); return ra('CAN_XEM', '', 'Khớp nhiều người: STT ' + ca.map(x => x.r.stt).join(', ')); }
    if (ten.length > 1) return ra('CAN_XEM', '', 'Tên nhân vật trùng STT ' + ten.map(x => x.r.stt).join(', '));
    if (ten.length === 1) return !d.zalo ? ra('CAN_XEM', ten[0].r.stt, 'Câu trả lời thiếu tên Zalo') : !ten[0].r.zl.length ? ra('CAP_NHAT', ten[0].r.stt) : ra('CAN_XEM', ten[0].r.stt, 'Cùng nhân vật nhưng Zalo khác, danh sách ghi ' + info[ten[0].r.stt].Zalo_Name);
    if (za.length === 1) return ra('DOI_TEN', za[0].r.stt, 'Danh sách đang ghi nhân vật ' + (info[za[0].r.stt].Ingame_Canonical || '(trống)'));
    if (za.length > 1) return ra('CAN_XEM', '', 'Tên Zalo trùng STT ' + za.map(x => x.r.stt).join(', '));
    const gan = c.filter(x => x.t >= 0.8 || x.z >= 0.8 && x.t >= 0.35); if (gan.length === 1) return ra('CAN_XEM', gan[0].r.stt, 'Gần giống STT ' + gan[0].r.stt + ' ' + info[gan[0].r.stt].Ingame_Canonical);
    return d.zalo ? ra('MOI', '') : ra('CAN_XEM', '', 'Thiếu tên Zalo, có thể là nhân vật mới của người đã có');
  });
  // một người gửi nhiều lần: lấy lần mới nhất; nếu một câu khớp đủ tên + Zalo thì các câu chỉ khớp một phần vẫn để admin xem
  const nhom = {}; kq.filter(k => k.loai === 'CAP_NHAT' || k.loai === 'DOI_TEN').forEach(k => { (nhom[k.stt] = nhom[k.stt] || []).push(k); });
  Object.keys(nhom).forEach(s => { const g = nhom[s].sort((a, b) => (a.loai === 'DOI_TEN') - (b.loai === 'DOI_TEN') || b.gio - a.gio || b.dong - a.dong); g.slice(1).forEach(k => { if (k.loai === 'DOI_TEN') { k.loai = 'CAN_XEM'; k.lyDo = 'Zalo này đã có nhân vật ' + info[s].Ingame_Canonical + ' ở STT ' + s + ', có thể là nhân vật thứ 2'; } else { k.loai = 'BO_QUA'; k.lyDo = 'Đã có câu trả lời mới hơn'; } }); });
  const moi = {}; kq.filter(k => k.loai === 'MOI').forEach(k => { (moi[khoaDau(k.ingame)] = moi[khoaDau(k.ingame)] || []).push(k); });
  Object.keys(moi).forEach(m => moi[m].sort((a, b) => b.gio - a.gio || b.dong - a.dong).slice(1).forEach(k => { k.loai = 'BO_QUA'; k.lyDo = 'Đã có câu trả lời mới hơn'; }));
  kq.filter(k => k.loai === 'CAP_NHAT' || k.loai === 'DOI_TEN').forEach(k => {
    const r = info[k.stt], t = []; if (k.phai && k.phai !== r.Phai) t.push('Phái: ' + (r.Phai || 'trống') + ' -> ' + k.phai); if (k.vaiTro && k.vaiTro !== r.Vai_Tro) t.push('Vai trò: ' + (r.Vai_Tro || 'trống') + ' -> ' + k.vaiTro);
    if (k.cap && Number(k.cap) !== Number(r.Cap || 0)) t.push('Cấp: ' + (r.Cap || 'trống') + ' -> ' + k.cap); if (!r.Zalo_Name && k.zalo) t.push('Zalo: ' + k.zalo); if (k.loai === 'DOI_TEN') t.unshift('Nhân vật: ' + (r.Ingame_Canonical || 'trống') + ' -> ' + k.ingame);
    k.thayDoi = t; if (k.loai === 'CAP_NHAT' && !t.length) k.loai = 'KHOP';
  });
  const da = {}; kq.forEach(k => { if (k.stt) da[k.stt] = 1; });
  return { list: kq, chuaKhaoSat: act.filter(r => !da[r.STT] && r.Ingame_Canonical).map(r => ({ stt: Number(r.STT), ingame: r.Ingame_Canonical })) };
}

function congNgay(ymd, n) { const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function thuCua(ymd) { const w = new Date(ymd + 'T00:00:00Z').getUTCDay(); return w === 0 ? 8 : w + 1; } // 2..7, 8 = Chủ nhật
function tenThu(t) { return Number(t) === 8 ? 'CN' : 'T' + t; }
function tuanCua(ymd, mode) {
  const start = congNgay(ymd, 2 - thuCua(ymd)), end = congNgay(start, 6), n = mode === 'START' ? start : end;
  return { start: start, end: end, sheet: n.slice(8, 10) + n.slice(5, 7) + n.slice(2, 4) + '_Lương' };
}
function tuanTuTen(sheet, mode) {
  const m = String(sheet).match(/^(\d\d)(\d\d)(\d\d)_Lương$/);
  if (!m) throw new Error('Tên sheet tuần không đúng dạng DDMMYY_Lương: ' + sheet);
  const w = tuanCua('20' + m[3] + '-' + m[2] + '-' + m[1], mode);
  if (w.sheet !== sheet) throw new Error(sheet + ' không phải ngày đặt tên tuần (SHEET_DATE = ' + mode + ')');
  return w;
}
function giay(ymd, hm) { return Date.parse(ymd + 'T' + hm + ':00+07:00'); }

/** Ảnh chụp có rơi vào khung giờ của hoạt động không */
function kiemTraKhung(ev, ymd, capturedMs, cungNgay) {
  if (Number(ev.Thu) !== thuCua(ymd)) return { ok: false, code: 'SAI_THU', msg: ev.Ten_Hoat_Dong + ' là lịch ' + tenThu(ev.Thu) + ', ngày chọn là ' + tenThu(thuCua(ymd)) };
  if (!capturedMs) return { ok: true, warn: 'Không có giờ chụp nên chưa kiểm tra được khung giờ' };
  const trong = e => { const t = giay(ymd, e.Gio); return capturedMs >= t - Number(e.Mo_Truoc_Phut) * 6e4 && capturedMs <= t + Number(e.Dong_Sau_Phut) * 6e4; };
  if (trong(ev)) return { ok: true };
  const dung = cungNgay.find(e => e.Event_ID !== ev.Event_ID && trong(e));
  return { ok: false, code: 'SAI_KHUNG_GIO', suggest: dung ? dung.Event_ID : '',
    msg: 'Giờ chụp không thuộc khung ' + ev.Gio + ' ' + ev.Ten_Hoat_Dong + (dung ? ', có vẻ là ' + dung.Gio + ' ' + dung.Ten_Hoat_Dong : '') };
}

function tron(x, n) { const k = Math.pow(10, n); return Math.round((x + Number.EPSILON * Math.sign(x) * Math.abs(x)) * k) / k; }
function bat(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

/** Thưởng công có nhân hệ số không: mỗi công thức một công tắc riêng */
function nhanThuong(cfg) { const c = cfg.Chi_Tiet_Nhan_He_So; return cfg.Cach_Chia === 'THEO_LOAI' ? c == null || c === '' || bat(c) : bat(cfg.Bonus_Multiply_By_Factor); }
/** Công thưởng của mốc cao nhất đạt được, chưa nhân hệ số */
function bacThuong(rules, goc) {
  const on = rules.filter(r => bat(r.Active) && Number(r.Nguong_Cong) <= goc && Number(r.Nguong_Cong) > 0); if (!on.length) return 0;
  const m = Math.max.apply(null, on.map(r => Number(r.Nguong_Cong))); return Math.max.apply(null, on.filter(r => Number(r.Nguong_Cong) === m).map(r => Number(r.Cong_Thuong)));
}
/** Tính công/lương xác định, dùng để đối chiếu với công thức Sheets. members: [{stt, phai, vaiTro, heSo, loai:{PLD:7,...}}] */
function tinhLuong(o) {
  const cfg = o.cfg, on = bat(cfg.Tinh_Luong), theoLoai = cfg.Cach_Chia === 'THEO_LOAI', tru = bat(cfg.Thuong_Tru_Quy), nhan = nhanThuong(cfg);
  const hsOn = o.heSo.filter(h => bat(h.Active)), rOn = o.rules.filter(r => bat(r.Active)), kOn = o.kim.filter(k => bat(k.Active) && k.Week_Sheet === o.week);
  const tim = (loai, key) => { const f = hsOn.filter(h => h.Loai === loai && String(h.Khoa).toLowerCase() === String(key).toLowerCase()); return f.length ? Math.max.apply(null, f.map(h => Number(h.He_So))) : null; };
  const cong = (loai, quy) => tron(kOn.filter(k => k.Loai === loai && (quy == null || k.Quy === quy)).reduce((a, k) => a + Number(k.So_Kim), 0), 2);
  const rows = o.members.map(m => {
    let hs = m.heSo !== '' && m.heSo != null ? Number(m.heSo) : null; if (hs == null) hs = tim('VAI_TRO', m.vaiTro); if (hs == null) hs = tim('PHAI', m.phai); if (hs == null) hs = 1;
    const goc = o.loai.reduce((a, l) => a + (m.loai[l] || 0), 0), bac = bacThuong(rOn, goc);
    const r = { stt: m.stt, goc: goc, heSo: hs, theoLoai: o.loai.map(l => tron((m.loai[l] || 0) * hs, 2)), thuong: tron(bac * (nhan ? hs : 1), 2), bac: tron(bac, 2) };
    r.quyDoi = tron(r.theoLoai.reduce((a, x) => a + x, 0), 2); r.tong = tron(r.quyDoi + r.thuong, 2);
    r.kimRieng = on ? tron(kOn.filter(k => k.Loai === 'RIENG' && Number(k.STT) === m.stt).reduce((a, k) => a + Number(k.So_Kim), 0), 2) : 0;
    return r;
  });
  const sumCong = tron(rows.reduce((a, r) => a + r.tong, 0), 2), sumThuong = rows.reduce((a, r) => a + r.thuong, 0);
  // Thuong tru vao quy, tru phan cua nguoi danh giai (Nguon GIAI): phan do chua bao gio nam trong quy bang.
  // Khoan hoan (Nguon HOAN) da co dong CHI rieng, khoan Bang chu tai tro khong lay tu quy: deu khong tru them
  const truRieng = quy => tru ? tron(kOn.filter(k => k.Loai === 'RIENG' && k.Nguon !== 'GIAI' && k.Nguon !== 'HOAN' && !k.Bang_Chu && (quy == null || k.Quy === quy)).reduce((a, k) => a + Number(k.So_Kim), 0), 2) : 0;
  const quy = o.loai.map(l => tron(cong('THU', l) - cong('CHI', l) - truRieng(l), 2));
  const vao = [cfg.Thuong_Vao_Loai, cfg.Thuong_Du_Phong == null ? 'VTT' : cfg.Thuong_Du_Phong].find(l => quy[o.loai.indexOf(l)] > 0) || ''; // nhóm đang trả thưởng công
  const congLoai = o.loai.map((l, i) => tron(rows.reduce((a, r) => a + r.theoLoai[i], 0) + (l === vao ? sumThuong : 0), 2));
  const quyChung = tron(cong('THU', 'CHUNG') - cong('CHI', 'CHUNG') - truRieng('CHUNG'), 2);
  // Nhom am (chi > thu) phai lay kim tu nhom khac, neu khong bang phat nhieu hon so con lai: lay o nhom khong ai co cong truoc, roi chia theo ty le
  const am = theoLoai ? tron(quy.reduce((a, q) => a + Math.max(0, -q), 0) + Math.max(0, -quyChung), 2) : 0, buNhom = quy.map(() => 0);
  let conAm = am;
  [i => !(congLoai[i] > 0), i => congLoai[i] > 0].forEach(loc => { const s = quy.reduce((a, q, i) => a + (q > 0 && loc(i) ? q : 0), 0), lay = Math.min(conAm, s); if (lay > 0) { quy.forEach((q, i) => { if (q > 0 && loc(i)) buNhom[i] = q * lay / s; }); conAm -= lay; } });
  const gia = quy.map((q, i) => q - buNhom[i] > 1e-9 && congLoai[i] > 0 ? (q - buNhom[i]) / congLoai[i] : 0), giaThuong = gia[o.loai.indexOf(vao)] || 0;
  const thu = cong('THU'), tongThuong = cong('RIENG'), chi = cong('CHI'), thuongTru = truRieng(null), conLai = tron(thu - chi - thuongTru, 2);
  rows.forEach(r => {
    const x = theoLoai ? r.theoLoai.reduce((a, c, i) => a + c * gia[i], 0) + r.thuong * giaThuong : sumCong > 0 && conLai > 0 ? r.tong * conLai / sumCong : 0;
    r.luong = on ? xuong2(x) : 0; r.tongKim = lamTronKim(r.luong + r.kimRieng);
  });
  const tongCua = k => rows.reduce((a, r) => a + r[k], 0);
  return { rows: rows, on: on, theoLoai: theoLoai, sumCong: sumCong, quy: quy, gia: gia, congLoai: congLoai, quyChung: quyChung, vao: vao, buNhom: buNhom.map(b => tron(b, 2)), thieu: tron(conAm, 2),
    tong: { thu: thu, chi: chi, tongThuong: tongThuong, thuongTru: thuongTru, conLai: conLai, donGia: !theoLoai && conLai > 0 && sumCong > 0 ? conLai / sumCong : 0, luongDu: tron(conLai - tongCua('luong'), 2), canPhat: tron(tongCua('tongKim'), 2) } };
}
function xuong2(x) { return Math.trunc(tron(tron(x, 6) * 100, 4)) / 100; } // làm tròn xuống 0,01 kim để không chi quá quỹ
/** Doc so kim nguoi dung go: 1.000 / 1,000 / 1 000 deu la mot nghin; 12,5 / 12.5 la so le */
function soNhap(v) {
  if (typeof v === 'number') return v;
  const s = String(v == null ? '' : v).replace(/\s+/g, '');
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''));
  return Number(s.replace(',', '.'));
}
function lamTronKim(x) { const le = x - Math.floor(x); return le < 0.5 ? Math.floor(x) : Math.ceil(x); } // làm tròn số kim thực phát về số nguyên (<0,5 xuống, >=0,5 lên)

/** Mã stt_teningame_tenzalo_XXX (3 so ngau nhien, khong trung); used = Set ma da cap o tat ca cac bang
 * (khong can ghi them bang vao ma vi da chong trung qua Set used dung chung moi bang).
 * zalo co the rong - van ra ma hop le (fallback 'x'). guildId van nhan vao de tuong thich loi goi cu nhung khong dung nua. */
function taoMa(stt, ingame, zalo, guildId, used, rnd) {
  const phan = s => (khoa(s).slice(0, 24) || 'x');
  const goc = stt + '_' + phan(ingame) + '_' + phan(zalo) + '_';
  for (let i = 0; i < 2000; i++) {
    const c = goc + String(Math.floor((rnd || Math.random)() * 1000)).padStart(3, '0');
    if (!used.has(c)) { used.add(c); return c; }
  }
  throw new Error('Hết mã cho ' + goc);
}
const RE_MA = /^\d{1,4}_[a-z0-9]{1,24}_[a-z0-9]{1,24}_\d{3}$/;

const { loi } = require('./loi_giang_ho');
const TEN_TIN = { CONG4: 'Tin công Thứ 4', CONG7: 'Tin công Chủ nhật', LUONG: 'Phiếu lương' };
function ngayNgan(d) { return d.slice(8) + '/' + d.slice(5, 7); }
function heSoHopLe(v) { const n = Number(String(v).replace(',', '.')); if (!(n > 0 && n <= 20)) throw new Error('Hệ số phải lớn hơn 0 và không quá 20'); return n; }
const sachVaiTro = t => String(t || '').replace(/[|\s]+/g, ' ').trim().slice(0, 30);

function so(n) { const p = String(n).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return p.join(','); }
function so2(n) { return Number(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d),)/g, '.'); }
function gioNgan(g) { return g.replace(':00', 'h').replace(':', 'h'); }
/**
 * Ba tin Zalo của một người, chữ thuần, dòng ngắn cho màn hình điện thoại. Chỉ ghép số đã tính sẵn, không tính lại lương.
 * o: { bang, dv, week: {start, end}, ten, r (dòng của docLuong), bac (công thưởng chưa nhân), cach, vao, gia, donGia, loai: [{ma, ten, cong}], cham: [{ngay, gio, ten, co}], coLuong }
 */
const DAU_TIN = '{Tên ingame} - STT {STT}\nBang {Bang}\n\n';
const DAU_LINK = '{Tên ingame} - Bang {Bang} - STT {STT}\n\n';
const MAU_GOC = {
  CONG4: '⚔️ THIỆP BÁO CÔNG\nTuần {Từ ngày đến ngày}\n\n{Lời giang hồ}\n\nĐại hiệp có tổng công 3 ngày đầu tuần là {Công 3 ngày}\nXem chi tiết tại: {Link riêng}\n\nNếu có thắc mắc nhắn Thư ký nha',
  CONG7: '⚔️ THIỆP BÁO CÔNG\nTuần {Từ ngày đến ngày}\n\n{Lời giang hồ}\n\nĐại hiệp có tổng công cả tuần là {Công cả tuần}\nXem chi tiết tại: {Link riêng}\n\nNếu có thắc mắc nhắn Thư ký trước khi chốt lương nha',
  LUONG: '⚔️ THIỆP BAN THƯỞNG\nTuần {Từ ngày đến ngày}\n\n{Lời giang hồ}\n\nĐại hiệp {Tên ingame} có tổng kim là: {Tổng nhận} {Đơn vị}\nXem chi tiết tại: {Link riêng}',
  NOI: 'CHÀO ANH EM BANG {Bang},\nTừ tuần này công và lương\ngửi qua Zalo Bot của bang.\n\nCÁCH NỐI (làm 1 lần)\n1. Mở Zalo, tìm Bot của bang\n2. Gửi đúng mã của mình,\nví dụ: 1_longkiem_zalo_bang_482\n3. Bot trả lời là xong\n\nMã của ai người đó dùng.\nChưa có mã thì nhắn thư ký.'
};
// Mẫu gốc đời trước (tin dài). Bang nào đang lưu y nguyên mẫu này thì tự chuyển sang mẫu gốc mới; mẫu đã tự sửa thì giữ nguyên.
const MAU_CU = {
  CONG7: 'CHỐT CÔNG TUẦN {Tuần}\n' + DAU_TIN + 'TỔNG: {Số công} CÔNG\n{Câu thưởng công}\n\n{Công từng loại}\n\nThiếu công thì nhắn admin\ntrước {Giờ gửi lương} hôm nay.',
  CONG4: 'CHỐT CÔNG THỨ 2, 3, 4\n' + DAU_TIN + 'TỔNG: {Công T2-T4} CÔNG\n\n{Chi tiết T2-T4}\n\nThiếu công thì nhắn admin.',
  LUONG: 'PHIẾU LƯƠNG TUẦN {Tuần}\n' + DAU_TIN + 'TỔNG NHẬN: {Tổng nhận} KIM\n- Lương: {Lương}\n- Thưởng kim: {Thưởng kim}\n\nCÔNG: {Số công}, hệ số {Hệ số}\n{Câu thưởng công}\n\nCÁCH TÍNH\n{Cách tính}'
};
const MAU_CU2 = {
  CONG4: 'Kiểm tra Chấm Công, tuần {Từ ngày đến ngày}\n\n' + DAU_LINK + 'Tổng công: {Công có hệ số}\nXem chi tiết: {Link riêng}',
  CONG7: 'Kiểm tra Chấm Công, tuần {Từ ngày đến ngày}\n\n' + DAU_LINK + 'Tổng công: {Công có hệ số}\nXem chi tiết: {Link riêng}',
  LUONG: 'PHIẾU LƯƠNG TUẦN {Từ ngày đến ngày}\n\n' + DAU_LINK + 'Tổng nhận: {Tổng nhận} {Đơn vị}\nXem chi tiết: {Link riêng}'
};
const mauMoi = (k, t) => MAU_CU[k] && [MAU_CU[k], MAU_CU2[k]].includes(String(t || '').replace(/\r/g, '').trim()) ? MAU_GOC[k] : t;
const LINK_APP = 'https://logimidnvn.github.io/DiemDanhVLTK/';
/** Link riêng của một người: mã để sau dấu # nên không nằm trong nhật ký máy chủ web; kèm tuần để mở đúng tuần của phiếu dù bấm muộn */
const linkRieng = (ma, week) => LINK_APP + (RE_MA.test(String(ma || '')) ? '#xem=' + ma + '.' + week.sheet.slice(0, 6) : '');
const MUC_CHUNG = ['Tên ingame', 'Tên Zalo', 'STT', 'Mã định danh', 'Bang', 'Tuần', 'Số công', 'Công từng loại', 'Thưởng công', 'Câu thưởng công', 'Hệ số', 'Tổng công', 'Giờ gửi lương', 'Từ ngày đến ngày', 'Công có hệ số', 'Đơn vị', 'Link riêng'];
const MUC = { CONG4: MUC_CHUNG.concat('Lời giang hồ', 'Công 3 ngày', 'Công T2-T4', 'Chi tiết T2-T4'), CONG7: MUC_CHUNG.concat('Lời giang hồ', 'Công cả tuần', 'Công T2-T4'), LUONG: MUC_CHUNG.concat('Lời giang hồ', 'Công cả tuần', 'Tổng nhận', 'Lương', 'Thưởng kim', 'Cách tính'), NOI: ['Bang'] };
/** Thay các mục {…} trong mẫu. Dòng chỉ có một mục mà mục đó trống thì bỏ cả dòng. */
function dienMau(mau, v) {
  return String(mau).replace(/\r/g, '').split('\n').map(d => { const m = d.trim().match(/^\{([^{}]+)\}$/); if (m && m[1] in v && v[m[1]] === '') return null; return d.replace(/\{([^{}]+)\}/g, (a, k) => k in v ? v[k] : a); }).filter(d => d !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function soanTin(o) {
  const tuan = ngayNgan(o.week.end), t4 = congNgay(o.week.start, 2), dv = o.dv, hs = Number(o.r.heSo), coCong = o.loai.filter(l => l.cong > 0), mau = k => (o.mau || {})[k] || MAU_GOC[k];
  const lap = (e, i) => o.cham.some((x, k) => k !== i && x.ngay === e.ngay && x.ten === e.ten); // cùng tên trong ngày thì ghi thêm giờ
  const ngay = []; o.cham.forEach((e, i) => { if (e.ngay > t4) return; let d = ngay.find(x => x.ngay === e.ngay); if (!d) ngay.push(d = { ngay: e.ngay, co: [] }); if (e.co) d.co.push(e.ten + (lap(e, i) ? ' ' + gioNgan(e.gio) : '')); });
  const c4 = ngay.reduce((a, d) => a + d.co.length, 0), tin = {};
  const v = { 'Tên ingame': String(o.ten), 'Tên Zalo': String(o.zalo || ''), STT: String(o.r.stt), 'Mã định danh': String(o.ma || ''), Bang: String(o.bang), 'Tuần': tuan, 'Số công': so(o.r.goc), 'Công từng loại': coCong.map(l => '- ' + l.ten + ': ' + so(l.cong)).join('\n'), 'Thưởng công': so(o.bac),
    'Câu thưởng công': o.bac ? 'Thưởng thêm: ' + so(o.bac) + ' công' : '', 'Hệ số': so(hs), 'Tổng công': so(o.r.tong), 'Giờ gửi lương': gioNgan(o.gioLuong || GIO_GUI.LUONG), 'Từ ngày đến ngày': ngayNgan(o.week.start) + '-' + tuan, 'Đơn vị': String(dv || 'kim'), 'Link riêng': linkRieng(o.ma, o.week),
    'Công có hệ số': !hs || hs === 1 || !Number(o.r.goc) ? so(o.r.goc) : so(o.r.goc) + ' x hệ số ' + so(hs) + ' = ' + so(tron(o.r.goc * hs, 2)), 'Công T2-T4': so(c4), 'Chi tiết T2-T4': ngay.map(d => 'Thứ ' + thuCua(d.ngay) + ': ' + d.co.length + ' công' + (d.co.length ? '\n' + d.co.join(', ') : '')).join('\n\n') };
  const b = o.buoi || { x: Number(o.r.goc) || 0, y: 0, x4: c4, y4: 0 }, tren = (x, y) => so(x) + (y ? '/' + so(y) : ''), g = (kind, x, y) => loi({ kind, ten: o.ten, stt: o.r.stt, start: o.week.start, x, y, nghi: o.nghi, kim: o.r.tongKim });
  v['Công 3 ngày'] = tren(b.x4, b.y4); v['Công cả tuần'] = tren(b.x, b.y);
  tin.CONG4 = dienMau(mau('CONG4'), Object.assign({}, v, { 'Lời giang hồ': g('CONG4', b.x4, b.y4) })); tin.CONG7 = dienMau(mau('CONG7'), Object.assign({}, v, { 'Lời giang hồ': g('CONG7', b.x, b.y) }));
  if (!o.coLuong) return Object.assign(tin, { LUONG: '', c4: c4 });
  const p = [], nhan = !o.bac || hs === 1 || Math.abs(Number(o.r.thuong) - o.bac * hs) < 0.001; // đọc từ bảng đã chốt, không đọc công tắc hiện tại
  if (o.cach === 'THEO_LOAI') {
    p.push('(công x giá x hệ số)');
    o.loai.forEach(l => {
      const b = l.ma === o.vao ? o.bac : 0, gop = nhan ? b : 0, n = l.cong + gop, g = Number(l.gia); if (!l.cong && !b) return;
      if (g > 0) {
        if (n) p.push('- ' + l.ten + ': ' + so(n) + ' x ' + so2(g) + ' x ' + so(hs) + ' = ' + so2(n * hs * g)); if (gop) p.push('(' + so(l.cong) + ' công đi + ' + so(b) + ' thưởng)');
        if (b && !nhan) p.push('- Thưởng công: ' + so(b) + ' x ' + so2(g) + ' = ' + so2(b * g));
      } else p.push('- ' + l.ten + (NHOM1.gop.indexOf(l.ma) >= 0 ? ': đã gộp vào giá ' + NHOM1.chinh : ': tuần này không có quỹ'));
    });
    if (o.bac && !o.vao) p.push('- Thưởng ' + so(o.bac) + ' công: chưa có quỹ,', 'bang chủ thưởng ' + dv + ' riêng');
    p.push('', 'Giá 1 công đã làm tròn.');
  } else {
    p.push('- Công: ' + (o.bac ? nhan && hs !== 1 ? '(' + so(o.r.goc) + ' + ' + so(o.bac) + ') x ' + so(hs) : so(o.r.goc) + ' x ' + so(hs) + ' + ' + so(o.bac) : so(o.r.goc) + ' x ' + so(hs)) + ' = ' + so(o.r.tong), '- 1 công = ' + so(tron(Number(o.donGia), 4)) + ' ' + dv, '- Lương: ' + so(o.r.tong) + ' x ' + so(tron(Number(o.donGia), 4)) + ' = ' + so2(o.r.luong));
  }
  tin.LUONG = dienMau(mau('LUONG'), Object.assign(v, { 'Lời giang hồ': g('LUONG', b.x, b.y), 'Tổng nhận': so(o.r.tongKim), 'Lương': so2(o.r.luong), 'Thưởng kim': so(o.r.kimRieng), 'Câu thưởng công': o.bac ? 'Đủ mốc, thưởng ' + so(o.bac) + ' công' : '', 'Cách tính': p.join('\n') }));
  return Object.assign(tin, { c4: c4 });
}


module.exports = { LINK_APP, soNhap, boDau, khoa, khoaDau, giong, phanTen, tachDong, chuanBiRoster, doiSoat, doiSoatCapDoi, dongTheoThuTu, chuanPhai, locKhaoSat, soKhaoSat, congNgay, thuCua, tenThu, tuanCua, tuanTuTen, giay, kiemTraKhung, tron, bat, nhanThuong, bacThuong, tinhLuong, xuong2, lamTronKim, taoMa, RE_MA, so, so2, gioNgan, ngayNgan, dienMau, soanTin, mauMoi, linkRieng, MAU_GOC, MUC, MUC_CHUNG, NHOM1, GIO_GUI, PHAI_MA, heSoHopLe, sachVaiTro, TEN_TIN };
