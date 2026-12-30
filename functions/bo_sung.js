// Bo sung ho so thanh vien tu bang khao sat (Google Form xuat PDF, Excel, hoac dan tu Google Sheets).
//  Chi ghi cap, mon phai, luc tay va cac cau chon cua form. KHONG doi STT, ten ingame, ten Zalo, khong them nguoi, khong cho ai roi bang.
//  Nguoi da tu dien form trong app (co Form_Luc): chi them cho con trong. Nguoi khac: o trong thi dien, cap chi tang, mon phai doi khi dung ten nhan vat.
'use strict';
const logic = require('./logic_thuan'), dbio = require('./db'), fm = require('./form_moi');
const COT = { gio: /dauthoigian|timestamp/, zalo: /^(ten)?zalo/, ingame: /^ten.*(nhanvat|ingame)|^ingame/, stt: /^stt/, cap: /^cap/, phai: /^monphai/, he: /^hephai/, luctay: /^luctay/, trangbi: /^trangbi/, dautu: /^mucdodautu/, vaitro: /^vaitro/, vitri: /vitrinay|^muonthamgia/ };
const TEN_CU = { '5hanhcui': '5hanhcoban' }; // form Google cu ghi "5 Hanh cui"
const chu = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim(), trong = v => !chu(v) || chu(v) === '-', kh = v => logic.khoa(v) || chu(v).toLowerCase(), tach = z => chu(z).split('/').map(kh).filter(Boolean);
const gio = v => { const m = chu(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d\d)(?::(\d\d))?/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4] - 7, +m[5], +m[6] || 0) : 0; };
const lucTay = v => { const s = chu(v).replace(/[.,\s]/g, ''); return /^\d+$/.test(s) && (+s === 0 || (+s >= 100 && +s < 1e6)) ? String(+s) : ''; }; // 20, 25 hay 22 trieu la go nham

function docBang(bang, cau) {
  if (!Array.isArray(bang) || bang.length > 2000) throw new Error('Bảng không hợp lệ hoặc quá 2.000 dòng');
  const iH = bang.findIndex(r => Array.isArray(r) && r.some(x => COT.ingame.test(logic.khoa(x))) && r.some(x => COT.zalo.test(logic.khoa(x)))); if (iH < 0) throw new Error('Không thấy cột Tên Zalo và Tên nhân vật. Dán cả dòng tiêu đề');
  const H = bang[iH].map(logic.khoa), c = {}; Object.keys(COT).forEach(k => { c[k] = H.findIndex(x => COT[k].test(x)); }); const C = cau.filter(x => x.lc.length && fm.O_RIENG.indexOf(x.id) < 0), la = {};
  const ds = bang.slice(iH + 1).map((r, i) => {
    const o = k => (c[k] < 0 ? '' : chu(r[c[k]])), d = { dong: iH + 2 + i, gio: gio(o('gio')), zalo: o('zalo'), ingame: o('ingame'), stt: Number(o('stt')) || 0, cap: (o('cap').match(/^(\d{1,3})\.?$/) || [])[1] || '', phai: trong(o('phai')) ? '' : logic.chuanPhai(o('phai')), luctay: lucTay(o('luctay')), ltGoc: o('luctay'), tra: {} };
    if (d.phai && Object.values(logic.PHAI_MA).indexOf(d.phai) < 0) d.phai = '';
    C.forEach(x => {
      const v = c[x.id] === undefined ? '' : o(x.id); if (!v) return; const tim = s => { const k = TEN_CU[logic.khoa(s)] || logic.khoa(s); return x.lc.find(l => logic.khoa(l) === k); }, mot = tim(v);
      if (x.kieu === 'MOT') { if (mot) d.tra[x.id] = mot; else { const vt = C.find(y => y.id === 'vitri'), k = vt && vt.lc.find(l => logic.khoa(l) === logic.khoa(v)); if (x.id === 'vaitro' && k) d.tra.vitri = [k]; else la[v] = 1; } return; }
      const L = [], K = []; (mot ? [v] : v.split(',')).map(chu).filter(Boolean).forEach(s => { const l = tim(s); if (l) { if (L.indexOf(l) < 0) L.push(l); } else K.push(s); }); if (L.length) d.tra[x.id] = L; if (K.length) { if (x.khac) d.tra[x.id + '_khac'] = K.join(', ').slice(0, 200); else K.forEach(s => { la[s] = 1; }); }
    }); return d;
  }).filter(d => d.ingame || d.zalo);
  return { ds, la: Object.keys(la).slice(0, 20) };
}
/** Dong nay la ai: { r, ten: dung ten nhan vat } hoac { ly } */
function laAi(d, on, roiB) {
  const tenLa = r => [r.Ingame_Canonical].concat(String(r.Aliases || '').split('|')).filter(Boolean).map(kh).indexOf(kh(d.ingame)) >= 0, zl = tach(d.zalo), zaloLa = r => tach(r.Zalo_Name).some(z => zl.indexOf(z) >= 0);
  if (!d.ingame) return { ly: 'Thiếu tên nhân vật' }; const so = on.find(r => Number(r.STT) === d.stt), T = on.filter(tenLa), Z = on.filter(zaloLa);
  if (so && (tenLa(so) || zaloLa(so))) return { r: so, ten: tenLa(so) };
  if (T.length) { const x = T.length === 1 ? T[0] : T.find(zaloLa); return x ? { r: x, ten: true } : { ly: 'Tên trùng nhiều người: STT ' + T.map(r => r.STT).join(', ') }; }
  if (roiB.some(r => tenLa(r) || (kh(r.Ingame_Canonical) === kh(d.ingame)))) return { ly: 'Đã rời bang' };
  return Z.length === 1 ? { r: Z[0], ten: false } : { ly: Z.length ? 'Zalo trùng nhiều người: STT ' + Z.map(r => r.STT).join(', ') : 'Không có trong bang' };
}
/** q: { guild, bang: [[o, o...]], xacNhan } . xacNhan !== true thi chi xem truoc */
async function boSung(q) {
  const g = q.guild, { cau } = await fm.layForm(g), { ds, la } = docBang(q.bang, cau), R = await dbio.layRoster(g), on = R.filter(r => r.Status !== 'LEFT' && r.Ingame_Canonical), roiB = R.filter(r => r.Status === 'LEFT'), nhom = new Map(), bo = [], loiLT = [];
  ds.forEach(d => {
    const k = laAi(d, on, roiB); if (!k.r) return bo.push({ dong: d.dong, ten: d.ingame, zalo: d.zalo, ly: k.ly });
    if (!k.ten && !trong(k.r.Phai) && d.phai && d.phai !== k.r.Phai) return bo.push({ dong: d.dong, ten: d.ingame, zalo: d.zalo, ly: 'STT ' + k.r.STT + ' ' + k.r.Ingame_Canonical + ' nay chơi ' + k.r.Phai + ', khảo sát ghi ' + d.phai });
    const s = Number(k.r.STT); if (!nhom.has(s)) nhom.set(s, []); nhom.get(s).push(Object.assign({ dungTen: k.ten, dungCap: Number(k.r.Cap) === Number(d.cap) }, d));
  });
  const list = [], viec = [], nhan = Object.fromEntries(cau.map(x => [x.id, x.ten]));
  nhom.forEach((L, s) => { // mot nguoi gui nhieu lan: dung ten nhan vat truoc, roi dung cap, roi moi nhat
    const r = on.find(x => Number(x.STT) === s), d = L.sort((a, b) => b.dungTen - a.dungTen || (a.dungTen ? 0 : b.dungCap - a.dungCap) || b.gio - a.gio || b.dong - a.dong)[0], da = !!r.Form_Luc, cu = r.Tra_Form || {}, p = {}, doi = [], dat = (k, ten, v) => { p[k] = v; doi.push([ten, trong(r[k]) ? '' : String(r[k]), v]); };
    if (d.cap && (trong(r.Cap) || (!da && Number(d.cap) > Number(r.Cap)))) dat('Cap', 'Cấp', d.cap);
    if (d.phai && (trong(r.Phai) || (!da && d.dungTen && d.phai !== r.Phai))) dat('Phai', 'Môn phái', d.phai);
    if (d.luctay && trong(r.Luc_Tay)) dat('Luc_Tay', 'Lực tay', d.luctay); else if (d.ltGoc && !d.luctay && trong(r.Luc_Tay)) loiLT.push({ stt: s, ten: r.Ingame_Canonical, v: d.ltGoc });
    const them = {}; Object.keys(d.tra).forEach(k => { const goc = k.replace(/_khac$/, ''); if ((cu[goc] && cu[goc].length) || cu[goc + '_khac']) return; them[k] = d.tra[k]; doi.push([nhan[goc] || goc, '', [].concat(d.tra[k]).join(', ')]); });
    if (Object.keys(them).length) p.Tra_Form = them; if (!da && Object.keys(d.tra).length) p.Form_Luc = new Date(d.gio || Date.now()).toISOString();
    if (doi.length) { viec.push([s, p]); list.push({ stt: s, ten: r.Ingame_Canonical, zalo: r.Zalo_Name || '', tuTen: d.dungTen ? '' : d.ingame, doi }); }
  });
  list.sort((a, b) => a.stt - b.stt); const coBang = new Set(nhom.keys()), con = on.filter(r => !r.Form_Luc && !coBang.has(Number(r.STT))).map(r => ({ stt: Number(r.STT), ten: r.Ingame_Canonical }));
  const kq = { ok: true, list, bo, la, loiLT, con, tong: ds.length }; if (q.xacNhan !== true) return Object.assign(kq, { xemTruoc: true });
  await Promise.all(viec.map(([s, p]) => dbio.suaThanhVien(g, s, p)));
  const ph = list.map(x => [x.stt, x.doi.find(y => y[0] === 'Môn phái' && y[1])]).filter(x => x[1]).map(x => 'STT ' + x[0] + ' ' + x[1][1] + ' thành ' + x[1][2]);
  return Object.assign(kq, { _nk: 'Bổ sung hồ sơ từ khảo sát cho ' + list.length + ' người' + (ph.length ? '. Đổi môn phái: ' + ph.join(', ').slice(0, 300) : '') });
}
module.exports = { boSung };
