/* Trang Thành viên: bộ lọc theo câu trả lời trong form và hồ sơ từng người. Lọc ngay trên máy, không hỏi thêm máy chủ. Nạp trước app1.js nên chỉ khai báo. */
const BL_XEP = ['STT', 'Lực tay', 'Cấp'], BL_TEN = { phai: 'Môn phái', he: 'Hệ phái', trangbi: 'Trang bị', dautu: 'Mức độ đầu tư', vaitro: 'Vai trò mong muốn', vitri: 'Muốn tham gia' };
const BL_TT = [['moi', 'Mới vào', t => tvMoi(t)], ['it', 'Ít hoạt động', t => itSo(t.stt) > 0], ['chung', 'Chung acc', t => haiZalo(t.zalo).length > 1], ['noi', 'Đã nối Zalo', t => t.daKetNoiZalo], ['chua', 'Chưa nối Zalo', t => !t.daKetNoiZalo], ['form', 'Chưa điền form', t => !t.formLuc]];
let BL = null, BLC = null; // BL: điều kiện đang lọc của bang đang mở; BLC: { g, luc, cau } nội dung câu hỏi
const blMoi = () => ({ g: S.g, capTu: '', capDen: '', ltTu: '', ltDen: '', xep: 0, f: {} }), bl = () => (BL && BL.g === S.g ? BL : BL = blMoi());
const blSo = v => +String(v == null ? '' : v).split(/,\d{1,2}$/)[0].replace(/\D/g, '') || 0, blCham = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), blCoSo = v => /^\d/.test(String(v || '').trim());
const blGon = L => { const n = L.map(t => t.replace(/\s*\(.*$/, '')); return Object.fromEntries(L.map((t, i) => [t, n[i] && n.filter(x => x === n[i]).length === 1 ? n[i] : t])); };
const blCo = v => String(v || '').trim() === '-' ? '' : v; // danh sách nhập từ file ghi "-" khi trống
/** Các mục một người đã chọn ở câu id */
const blCua = (t, id) => id === 'phai' ? [blCo(t.phai)].filter(Boolean) : t.tra ? [].concat(t.tra[id] || [], t.tra[id + '_khac'] ? '_khac' : []) : [], blGiong = (id, a, b) => a === b || (id === 'phai' && khoa(a) === khoa(b));
const blChon = k => bl().f[k] || [], blDem = () => { const b = bl(); return Object.values(b.f).reduce((a, L) => a + L.length, 0) + (b.capTu || b.capDen ? 1 : 0) + (b.ltTu || b.ltDen ? 1 : 0); };
function blKhop(t) {
  const b = bl(), trong = (v, a, z) => (!a && !z) || (blCoSo(v) && (!a || blSo(v) >= blSo(a)) && (!z || blSo(v) <= blSo(z)));
  return trong(t.cap, b.capTu, b.capDen) && trong(t.lucTay, b.ltTu, b.ltDen) && Object.entries(b.f).every(([id, L]) => !L.length || (id === 'tt' ? t.roiBang || L.some(k => BL_TT.find(x => x[0] === k)[2](t)) : blCua(t, id).some(v => L.some(x => blGiong(id, v, x)))));
}
/** Lọc và xếp. Xếp theo STT thì giữ nguyên thứ tự sẵn có của mục đang mở */
function blLoc(L) { const x = bl().xep, k = x === 1 ? 'lucTay' : 'cap', r = L.filter(blKhop); return x ? r.sort((a, b) => blCoSo(b[k]) - blCoSo(a[k]) || blSo(b[k]) - blSo(a[k])) : r; }
const blDat = (...tt) => { BL = blMoi(); if (tt.length) BL.f.tt = tt; };
async function blCau() { if (BLC && BLC.g === S.g && Date.now() - BLC.luc < 6e5) return BLC.cau; if (!co('CHAM_CONG')) return []; const g = S.g, r = await goi('xemLoc', {}); if (r.nap) { xoaNho(); S.tv = await goi('dsThanhVien', {}); } BLC = { g, luc: Date.now(), cau: r.cau }; return r.cau; }
/** Các nhóm chọn: [id, tên nhóm, [[giá trị, chữ hiện]]]. Mục đã bỏ khỏi form mà còn người chọn vẫn hiện */
function blNhom(cau) {
  const L = S.tv.list.filter(t => !t.roiBang), C = cau.filter(c => c.lc.length && c.id !== 'cap' && c.id !== 'luctay').slice(); if (!C.some(c => c.id === 'phai')) C.unshift({ id: 'phai', ten: 'Môn phái', lc: FC_PHAI });
  return C.map(c => { const lc = c.lc.slice(); let khac = false; L.forEach(t => blCua(t, c.id).forEach(v => { if (v === '_khac') khac = true; else if (!lc.some(x => blGiong(c.id, x, v))) lc.push(v); })); const g = blGon(lc); return [c.id, BL_TEN[c.id] || c.ten, lc.map(v => [v, g[v]]).concat(khac ? [['_khac', 'Mục khác']] : [])]; })
    .concat([['tt', 'Tình trạng', BL_TT.filter(x => x[0] !== 'it' || (co('CHAM_CONG') && IT && IT.bat)).map(x => [x[0], x[1]])]]);
}
const blChu = (id, v) => id === 'tt' ? BL_TT.find(x => x[0] === v)[1] : v === '_khac' ? 'Mục khác' : blGon(((BLC && BLC.g === S.g && BLC.cau.find(c => c.id === id)) || { lc: [v] }).lc)[v] || v;
const blKhoang = (n, a, z) => n + (a ? ' từ ' + a : '') + (z ? ' đến ' + z : '');
const blDang = () => { const b = bl(), r = []; if (b.capTu || b.capDen) r.push(['cap', '', blKhoang('Cấp', b.capTu, b.capDen)]); if (b.ltTu || b.ltDen) r.push(['lt', '', blKhoang('Lực tay', b.ltTu, b.ltDen)]); Object.entries(b.f).forEach(([id, L]) => L.forEach(v => r.push([id, v, blChu(id, v)]))); return r; };
const blNut = () => { const n = blDem(); return h`<button type="button" class="btn bl-n ${n ? 'main' : 'nhat'}" data-a="blMo">${ic('loc', 20, 2.2)}${n ? 'Lọc (' + n + ')' : 'Bộ lọc'}</button>`; };
const blThe = () => blDem() > 0 && h`<div class="chips bl-t" role="group" aria-label="Điều kiện đang lọc">${blDang().map(x => h`<button type="button" data-a="blBo" data-id="${x[0]}" data-v="${x[1]}" aria-label="Bỏ lọc ${x[2]}">${x[2]}${ic('dong', 14, 3)}</button>`)}<button type="button" class="x" data-a="blXoa">Xoá lọc</button></div>`;
const blDau = (n, tong) => h`<div class="bl-d"><b>${n === tong ? n + ' người' : n + ' trên ' + tong + ' người'}</b><button type="button" data-a="blXep">Xếp theo: ${BL_XEP[bl().xep]}</button></div>`;

async function blMo() {
  const cau = await blCau(), T = S.tv.list.filter(t => !t.roiBang), b = bl(), o1 = (k, nhan, ch) => h`<input data-bl="${k}" value="${b[k]}" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="${ch}" aria-label="${nhan} ${ch.toLowerCase()}">`, dien = T.filter(t => t.formLuc).length;
  dlg.classList.remove('giua'); tam('Bộ lọc', tenBang(), h`<div class="bl">
  <section><h3>Cấp</h3><div class="g2">${o1('capTu', 'Cấp', 'Từ')}${o1('capDen', 'Cấp', 'Đến')}</div><h3 class="mt10">Lực tay</h3><div class="g2">${o1('ltTu', 'Lực tay', 'Từ')}${o1('ltDen', 'Lực tay', 'Đến')}</div></section>
  ${co('CHAM_CONG') && dien < T.length && h`<p class="bl-g">Mới có ${dien} trên ${T.length} người điền form. Người chưa điền chỉ lọc được theo cấp, lực tay, môn phái và tình trạng.<button type="button" class="btn wide nhat" data-a="blNhac">Chép lời nhắc điền form</button></p>`}
  ${blNhom(cau).map(([id, ten, L]) => h`<section role="group" aria-label="${ten}"><div class="bl-h"><h3>${ten}</h3><span data-dem="${id}">${blChon(id).length ? 'Đã chọn ' + blChon(id).length : ''}</span></div><div class="bl-c">${L.map(([v, chu]) => { const n = T.filter(t => id === 'tt' ? BL_TT.find(x => x[0] === v)[2](t) : blCua(t, id).some(x => blGiong(id, x, v))).length; return h`<button type="button" data-a="blBam" data-id="${id}" data-v="${v}" aria-pressed="${blChon(id).includes(v) ? 'true' : 'false'}" class="${n ? '' : 'k'}">${chu}<i>${n}</i></button>`; })}</div></section>`)}
  <p class="sub">Trong một nhóm, khớp một mục là hiện. Nhiều nhóm thì phải khớp hết.</p></div><div class="luu"><button type="button" class="btn" data-a="blXoa">Xoá lọc</button><button type="button" class="btn main" data-a="dong" id="blXem"></button></div>`, () => { if (S.t === 'tv') ve(); }); blDemLai();
}
const blDemLai = () => { const e = $('#blXem'); if (e) e.textContent = 'Xem ' + S.tv.list.filter(t => !t.roiBang && blKhop(t)).length + ' người'; };

/* ----- hồ sơ ----- */
async function tvHoSo(v) {
  const cau = await blCau(), t = S.tv.list.find(x => x.stt === +v); if (!t) return; const ql = co('THANH_VIEN'), hang = L => h`<dl class="bl-hs">${L.filter(x => x[1]).map(x => h`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`)}</dl>`, tra = t.tra || {}, ngayV = s => ngan(new Date(Date.parse(s) + 252e5).toISOString().slice(0, 10));
  const form = cau.filter(c => !['zalo', 'ingame', 'cap', 'phai', 'luctay'].includes(c.id)).map(c => { const g = blGon(c.lc); return [BL_TEN[c.id] || c.ten, [].concat(tra[c.id] || []).map(x => g[x] || x).concat(tra[c.id + '_khac'] || []).join(', ')]; });
  dlg.classList.remove('giua'); tam((t.roiBang ? '' : t.stt + '. ') + (t.ingame || '(trống)'), zaloRa(t.zalo) ? 'Zalo ' + zaloRa(t.zalo) : tenBang(), h`<div><h3 class="bl-th">Nhân vật</h3>${hang([['Cấp', blCo(t.cap) || 'Chưa có'], ['Môn phái', blCo(t.phai) || 'Chưa có'], ['Lực tay', blCoSo(t.lucTay) ? blSo(t.lucTay) ? blCham(blSo(t.lucTay)) : '0 (buff)' : 'Chưa có'], ...form])}${co('CHAM_CONG') && h`<p class="sub">${t.formLuc ? 'Điền form ngày ' + ngayV(t.formLuc) : 'Người này chưa điền form.'}</p>`}</div>
  <div><h3 class="bl-th">Trong bang</h3>${hang([['Vai trò', t.vaiTro || 'Không'], ['Hệ số riêng', t.heSo !== '' && t.heSo != null && so(t.heSo)], ['Zalo Bot', t.daKetNoiZalo ? 'Đã nối' : 'Chưa nối'], ['Vào bang', t.vaoLuc && ngayV(t.vaoLuc)], ['Ít hoạt động', !t.roiBang && itSo(t.stt) > 0 && itSo(t.stt) + ' tuần liền'], ['Đã rời bang', t.roiBang && roiPhu(t)]])}</div>${ql && h`<button type="button" class="btn main big" data-a="tvSuaMo" data-v="${t.stt}">Sửa thông tin</button>`}`);
}
const blChep = () => { const L = blLoc(S.tv.list.filter(t => !t.roiBang)); return chep(tenBang().toUpperCase() + '\n' + blDang().map(x => x[2]).join(', ') + '\n' + L.length + ' người\n\n' + L.map(t => t.stt + '. ' + t.ingame + (t.zalo ? ' - ' + zaloRa(t.zalo) : '')).join('\n')); };

const blNhac = () => { const L = S.tv.list.filter(t => !t.roiBang && !t.formLuc); return chep('ĐIỀN THÔNG TIN NHÂN VẬT\nBANG ' + tenBangMoi().toUpperCase() + '\n\nBấm link, chọn "Tôi là người cũ", gõ STT, chọn "Cập nhật thông tin":\n' + fmLinkBang() + '\n\nCòn thiếu ' + L.length + ' người:\n' + L.map(t => t.stt + '. ' + t.ingame).join('\n')); };

document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.bl; if (!k) return; bl()[k] = e.target.value.replace(/[^\d.,]/g, ''); if (bl()[k] !== e.target.value) e.target.value = bl()[k]; blDemLai(); });
Object.assign(CB_A, {
  blMo, blXep: () => { bl().xep = (bl().xep + 1) % 3; return ve(); }, blChep, blNhac, tvHoSo, tvSuaMo: async v => { await dgDong(); A.suaTV(v); },
  blBam: (v, d, b) => { const f = bl().f, L = f[d.id] || [], x = L.includes(v); f[d.id] = x ? L.filter(y => y !== v) : L.concat(v); b.setAttribute('aria-pressed', x ? 'false' : 'true'); const e = dlg.querySelector(`[data-dem="${d.id}"]`); if (e) e.textContent = f[d.id].length ? 'Đã chọn ' + f[d.id].length : ''; blDemLai(); },
  blBo: (v, d) => { const b = bl(); if (d.id === 'cap') b.capTu = b.capDen = ''; else if (d.id === 'lt') b.ltTu = b.ltDen = ''; else b.f[d.id] = blChon(d.id).filter(x => x !== v); return ve(); },
  blXoa: () => { const x = bl().xep; BL = blMoi(); BL.xep = x; if (!dlg.open) return ve(); dlg.querySelectorAll('[data-bl]').forEach(i => { i.value = ''; }); dlg.querySelectorAll('[data-a=blBam]').forEach(i => i.setAttribute('aria-pressed', 'false')); dlg.querySelectorAll('[data-dem]').forEach(i => { i.textContent = ''; }); blDemLai(); }
});

/* ----- bổ sung hồ sơ từ bảng khảo sát: dán từ Google Sheets, hoặc file Excel, PDF. Không đổi STT, ingame, Zalo ----- */
let BS = null; const bsSeg = t => seg([['file', 'Danh sách bang'], ['form', 'Bảng khảo sát']], t, 'ksSub', 'Loại file');
/** Chữ dán từ Google Sheets (cách nhau bằng tab, ô có xuống dòng thì nằm trong ngoặc kép) thành mảng hàng, ô */
function bsTach(s) {
  const R = [[]]; let o1 = '', nh = false; const het = () => { R[R.length - 1].push(o1); o1 = ''; };
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (nh) { if (c === '"') { if (s[i + 1] === '"') { o1 += '"'; i++; } else nh = false; } else o1 += c; } else if (c === '"' && !o1) nh = true; else if (c === '\t') het(); else if (c === '\n') { het(); R.push([]); } else if (c !== '\r') o1 += c; }
  het(); return R.filter(r => r.some(x => x.trim()));
}
/** Bảng PDF xuất từ Google Sheets: mỗi ô là một đoạn chữ, xếp vào cột theo mép trái của dòng tiêu đề */
async function bsPdf(f) {
  if (!window.pdfjsLib) { await taiTV('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; }
  const doc = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise, hang = []; let cot = null;
  for (let p = 1; p <= doc.numPages; p++) {
    const tc = await (await doc.getPage(p)).getTextContent({ disableCombineTextItems: true }), D = new Map(), o1 = tc.items.filter(i => i.str).map(i => ({ t: i.str, x: i.transform[4], y: i.transform[5], e: i.transform[4] + i.width }));
    let tr = null; o1.forEach(i => { // chữ nối liền đoạn trước là cùng một ô, dù tràn sang cột bên; chạm đúng mép trái một cột thì là ô mới
      const lien = tr && Math.abs(i.y - tr.y) < 1 && Math.abs(i.x - tr.e) < 1, mep = cot && cot.some(c => Math.abs(c - i.x) < .3); if (lien && !mep) { tr.o.t += i.t; tr.e = i.e; return; }
      if (!i.t.trim()) return; const k = [...D.keys()].find(y => Math.abs(y - i.y) < 1.5), o2 = { t: i.t, x: i.x }; if (k == null) D.set(i.y, [o2]); else D.get(k).push(o2); tr = { o: o2, y: i.y, e: i.e };
      if (!cot) { const L = D.get(k == null ? i.y : k); if (/^stt$/i.test(i.t.trim()) && L.some(z => /zalo/i.test(z.t))) cot = L.map(z => z.x); }
    });
    if (!cot) { const L = [...D.values()].find(v => v.some(i => /zalo/i.test(i.t)) && v.some(i => /nh[aâ]n v[aậ]t|ingame/i.test(i.t))); if (!L) continue; cot = L.map(i => i.x); } cot.sort((m, n) => m - n);
    [...D.entries()].sort((m, n) => n[0] - m[0]).forEach(([, L]) => { const r = cot.map(() => ''); L.forEach(i => { let c = cot.findIndex(x => x > i.x + .5); c = c < 0 ? cot.length - 1 : Math.max(0, c - 1); r[c] += i.t; }); hang.push(r); });
  }
  const so1 = (hang[0] || []).map((t, i) => (/^\s*(cấp|lực tay)/i.test(t) ? i : -1)).filter(i => i >= 0); // số căn phải nằm sát chữ ở ô kế nên PDF trả về dính liền
  hang.slice(1).forEach(r => so1.forEach(i => { const m = !String(r[i + 1]).trim() && r[i].trim().match(/^([\d.,]+)\s+(.+)$/); if (m) { r[i] = m[1]; r[i + 1] = m[2]; } }));
  return hang;
}
function veBoSung() {
  const r = BS && BS.g === S.g ? BS.r : null, dong = x => h`<div class="row"><span><strong>${x.stt}. ${x.ten}</strong>${x.tuTen && h`<span class="sub">Khảo sát ghi tên ${x.tuTen}, khớp theo Zalo</span>`}<span class="sub">${x.doi.map((d, i) => h`${i > 0 && '; '}${d[0]}: ${d[1] && h`${d[1]} → `}<b>${d[2]}</b>`)}</span></span></div>`;
  const doiPhai = r ? r.list.filter(x => x.doi.some(d => d[0] === 'Môn phái' && d[1])) : [];
  return ['Điền cấp, môn phái, lực tay, trang bị, vai trò', h`${bsSeg('form')}
  ${!r ? h`<div class="box dcg10"><p>Dán bảng câu trả lời khảo sát (chép cả dòng tiêu đề từ Google Sheets), hoặc chọn file Excel, PDF. App cho xem trước, chưa ghi gì. STT, tên ingame và tên Zalo giữ nguyên.</p><label class="f">Dán bảng vào đây<textarea id="bsDan" style="min-height:150px" autocomplete="off" spellcheck="false"></textarea></label><button type="button" class="btn main big" data-a="bsXem">Xem trước</button><label class="btn wide">Chọn file Excel hoặc PDF<input class="an" type="file" id="bsFile" accept=".xlsx,.xls,.csv,.pdf"></label></div>`
    : h`<div class="g3 so3 kt3"><div class="box"><b>${r.list.length}</b><span class="sub">Sẽ bổ sung</span></div><div class="box"><b>${r.bo.length}</b><span class="sub">Bỏ qua</span></div><div class="box"><b>${r.con.length}</b><span class="sub">Còn thiếu</span></div></div>
  ${doiPhai.length > 0 && h`<p class="fmc">${doiPhai.length} người đổi môn phái: ${doiPhai.map(x => 'STT ' + x.stt).join(', ')}. Bang tính hệ số theo môn phái thì lương tuần chưa chốt sẽ đổi theo.</p>`}
  ${r.loiLT.length > 0 && h`<p class="fmc">Lực tay có vẻ gõ nhầm nên để trống: ${r.loiLT.map(x => 'STT ' + x.stt + ' ghi ' + x.v).join(', ')}.</p>`}${r.la.length > 0 && h`<p class="fmc">Không có trong form nên bỏ: ${r.la.join(', ')}.</p>`}
  ${r.list.length > 0 && h`<div class="ds">${r.list.map(dong)}</div>`}
  ${r.bo.length > 0 && h`<details class="xo"><summary>${r.bo.length} dòng bỏ qua</summary>${r.bo.map(x => h`<div>${x.ten || x.zalo}: ${x.ly}</div>`)}</details>`}${r.con.length > 0 && h`<details class="xo"><summary>${r.con.length} người chưa có khảo sát</summary>${r.con.map(x => h`<div>${x.stt}. ${x.ten}</div>`)}</details>`}`}`, false, () => { const e = $('#bsFile'); if (e) e.onchange = () => { const f = e.files[0]; if (f) lam(async () => bsGui(/\.pdf$/i.test(f.name) ? await bsPdf(f) : await bsExcel(f))); }; }, r ? h`<div class="luu"><button type="button" class="btn" data-a="bsLai">Bảng khác</button>${r.list.length > 0 && h`<button type="button" class="btn main" data-a="bsGhi">Bổ sung ${r.list.length} người</button>`}</div>` : ''];
}
async function bsExcel(f) { if (!window.XLSX) await taiTV('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: false, dateNF: 'dd/mm/yyyy hh:mm:ss' }); }
async function bsGui(bang) { if (!bang.length) return bao('Bảng đang trống'); const r = await goi('boSungHoSo', { bang, xacNhan: false }); BS = { g: S.g, bang, r }; await ve(); scrollTo(0, 0); }
Object.assign(CB_A, {
  bsXem: () => bsGui(bsTach($('#bsDan').value)), bsLai: () => { BS = null; return ve(); },
  bsGhi: async () => { const n = BS.r.list.length; if (!await hoi('Bổ sung hồ sơ ' + n + ' người?', h`<p>Bang ${tenBang()}. Chỉ điền cấp, môn phái, lực tay và câu trả lời form. STT, tên ingame, tên Zalo giữ nguyên.</p>`, 'Bổ sung')) return; const r = await goi('boSungHoSo', { bang: BS.bang, xacNhan: true }); BS = null; bao('Đã bổ sung hồ sơ ' + r.list.length + ' người'); den('tv'); }
});

/* ----- tab để mở lâu: hỏi xem có bản mới không (nhiều nhất 10 phút một lần). Đang không nhập gì thì tự tải lại khi quay lại tab, đang nhập dở thì chỉ hiện nút ----- */
let PB_LUC = Date.now(), PB_GO = false; const pbCua = s => (String(s).match(/app1\.js\?v=([\w.]+)/) || [])[1] || '';
async function pbXem(quayLai) {
  if (Date.now() - PB_LUC < 6e5 || !S.me) return; PB_LUC = Date.now(); const cu = pbCua(document.querySelector('script[src*="app1.js"]').src); let moi = ''; try { const r = await fetch(location.pathname, { cache: 'no-store' }); if (r.ok) moi = pbCua(await r.text()); } catch { return; }
  if (!moi || moi === cu) return; let thu = ''; try { thu = sessionStorage.vl_pb || ''; } catch { }
  if (quayLai && thu !== moi && !PB_GO && !dlg.open && !soNB()) return pbTai(moi);
  if ($('#pbm')) return; const d = document.createElement('div'); d.id = 'pbm'; d.setAttribute('role', 'status'); d.innerHTML = out(h`<span>App có bản mới</span><button type="button">Tải lại</button>`); d.lastElementChild.onclick = () => pbTai(moi); document.body.append(d);
}
const pbTai = v => { try { sessionStorage.vl_pb = v; } catch { } location.reload(); };
document.addEventListener('input', () => { PB_GO = true; }); addEventListener('hashchange', () => { PB_GO = false; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) pbXem(true); }); addEventListener('focus', () => pbXem(true)); setInterval(() => { if (!document.hidden) pbXem(false); }, 6e5);
