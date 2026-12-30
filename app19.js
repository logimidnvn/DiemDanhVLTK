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
