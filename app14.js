/* Sàn đấu: người chơi tự trả giá trên web, hết giờ thì khoá, Thư ký xác nhận thì vào Khoản thu. Kiểu dáng: san.css. Máy chủ: functions/san_dau.js.
   Nạp trước app1.js nên chỉ khai báo. Luật giá ở đây chỉ để báo sớm, máy chủ luôn kiểm tra lại. */

/* ----- dùng chung ----- */
let sdLech = 0; // giờ máy chủ trừ giờ máy này
const sdNay = () => Date.now() + sdLech, sdDang = m => !m.x && m.het > sdNay(), sdHai = n => String(n).padStart(2, '0'), sdVN = t => new Date(t + 252e5).toISOString();
const sdGio = t => sdVN(t).slice(11, 16), sdGiay = t => sdVN(t).slice(11, 19), sdNgay = t => (sdVN(t).slice(0, 10) === homNay() ? '' : ' ' + ngan(sdVN(t).slice(0, 10)));
const sdKe = m => (m.L[0] ? (Math.floor(m.L[0].g / m.b) + 1) * m.b : m.kd), sdGia = m => (m.L[0] ? m.L[0].g : m.kd), sdTen = m => h`${m.ten}${m.sl > 1 ? h` <i>×${so(m.sl)}</i>` : ''}`;
const sdCon = m => { const s = Math.max(0, Math.ceil((m.het - sdNay()) / 1e3)); return s < 600 ? 'Còn ' + sdHai(s / 60 | 0) + ':' + sdHai(s % 60) : 'Chốt ' + sdGio(m.het) + sdNgay(m.het); };
const sdGap = L => L.some(m => sdDang(m) && m.het - sdNay() < 3e5);
const sdMot = m => m.sl > 1 && m.b % m.sl === 0 ? ' (' + so(m.b / m.sl) + ' × ' + so(m.sl) + ' cái)' : '';
/** Giá v có hợp lệ không, trả về câu báo lỗi hoặc '' */
function sdXet(m, v) {
  if (!sdDang(m)) return 'Đã hết giờ'; if (!Number.isInteger(v) || v <= 0) return 'Nhập số kim muốn trả'; const k = sdKe(m);
  if (v % m.b) { const a = Math.floor(v / m.b) * m.b; return a >= k ? 'Chọn ' + so(a) + ' hoặc ' + so(a + m.b) : 'Trả từ ' + so(k) + ', chia hết cho ' + so(m.b); }
  return v < k ? 'Trả từ ' + so(k) + ' trở lên' : '';
}
/** Đồng hồ: mỗi giây sửa chữ đếm ngược, món vừa hết giờ thì vẽ lại */
let sdNhip = 0, sdHen = 0, sdCu = '';
function sdDung() { clearInterval(sdNhip); clearTimeout(sdHen); sdNhip = sdHen = 0; }
function sdDem(L, veLai) {
  const c = L.filter(sdDang).map(m => m.id).join(); if (c !== sdCu) { const lan = sdCu; sdCu = c; if (lan) return veLai(); }
  document.querySelectorAll('[data-sdc]').forEach(e => { const m = L.find(x => x.id === e.dataset.sdc); if (m && sdDang(m)) { e.textContent = sdCon(m); e.classList.toggle('gap', m.het - sdNay() < 3e5); } });
}

/* ================= NGƯỜI CHƠI ================= */
let SP = null; // { v, list, mo: món đang mở, go: { id: chữ đang gõ }, chac: giá đang hỏi lại }
const sdLink = () => /^#dau=\w{1,40}$/.test(location.hash), sdQ = () => ({ ma: S.maRieng, may: S.mayTam || mayCua({ ma: S.maRieng }) });
const sdMay = () => { let m = nho.doc('vl_md'); if (!m) { m = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); nho.ghi('vl_md', m, true); } return m; };
/** Nút vào sàn trên phiếu lương, chỉ hiện khi có món đang mở hoặc còn phải giao kim */
const sdNut = x => x.san ? h`<button type="button" class="sd-vao" data-a="sdVao"><span><b>Sàn đấu giá</b><small>${[x.san.mo && x.san.mo + ' món đang mở', x.san.no && 'còn giao ' + so(x.san.no) + ' kim'].filter(Boolean).join(', ')}</small></span>${ic('phai', 22, 2.4)}</button>` : '';
async function sdVao() {
  sdDung(); document.title = 'Sàn đấu giá - Điểm Danh Jx1'; hdDon(); SP = { v: null, list: null, mo: '', go: {}, chac: 0 }; scrollTo(0, 0);
  sdKhung(h`<p class="sd-ct giua">Đang tải...</p>`); await sdTai(true);
}
const sdKhung = than => { app.innerHTML = out(h`<div class="smon sd"><h1 class="sm-an-chu">Sàn Đấu Giá</h1>${new Raw(SM_MAI.replace('Sổ Lương Bang', 'Sàn Đấu Giá'))}<div class="sm-giay"><div class="sd-ai"><span>Đại Hiệp <b>${S.ca ? S.ca.ingame : ''}</b></span><button type="button" data-a="sdVe">Phiếu lương ${ic('phai', 15, 2.6)}</button></div>${than}</div><div class="sm-mep"></div></div>`); };
const sdO = () => SP && app.querySelector('.smon.sd');
function sdNhan(r) { sdLech = r.nay - Date.now(); if (!r.nhu) { SP.v = r.v; SP.list = r.list; } }
async function sdTai(dau) {
  clearTimeout(sdHen); const P = SP; if (!sdO()) return sdDung(); let doi = 2e4;
  try {
    const r = await gui({ action: 'sanNC', ...sdQ(), ...(P.v != null && { v: P.v }) }); if (SP !== P || !sdO()) return;
    if (!r.ok) { sdDung(); return r.code === 'CAN_MK' ? moPhieu({ ma: S.maRieng }, {}) : sdLoi(r.message); }
    const cu = P.v; sdNhan(r); if (dau) { const m = P.list.filter(sdDang).sort((a, b) => a.het - b.het)[0]; P.mo = m ? m.id : ''; }
    if (dau) { sdVeNC(); sdCu = P.list.filter(sdDang).map(m => m.id).join(); clearInterval(sdNhip); sdNhip = setInterval(() => { if (!sdO()) return sdDung(); sdDem(SP.list || [], sdVeNC); }, 1000); } else if (cu !== P.v) sdVa();
    doi = sdGap(P.list) ? 4e3 : 2e4;
  } catch (e) { if (SP !== P || !sdO()) return; if (!P.list) return sdLoi(e.message); }
  sdHen = setTimeout(() => (document.hidden ? 0 : sdTai()), doi);
}
const sdLoi = t => sdKhung(h`<p class="sd-ct giua">${t || 'Chưa mở được sàn đấu'}</p><button type="button" class="kh-nut" data-a="sdVao">Thử lại</button>`);
document.addEventListener('visibilitychange', () => { if (!document.hidden && sdO()) sdTai(); });
const sdLog = m => m.L.length ? h`<ol class="sd-lg">${m.L.map(l => h`<li class="${l.me ? 'toi' : ''}"><span>${l.s}. ${l.t}</span><b>${so(l.g)}</b><time>${sdGiay(l.l)}</time></li>`)}</ol>` : h`<p class="sd-ct">Chưa ai trả giá.</p>`;
const sdLuat = m => 'Khởi điểm ' + so(m.kd) + ', bước giá ' + so(m.b) + sdMot(m) + '. Chốt ' + sdGio(m.het) + sdNgay(m.het) + '.';
/** Dòng trạng thái dưới tên món: [chữ, lớp màu] */
function sdTT(m) {
  const d = m.L[0]; if (!d || m.x === 'TON') return [sdDang(m) ? 'Chưa ai trả giá' : 'Không ai mua', ''];
  if (!sdDang(m)) return [d.s + '. ' + d.t, '']; return d.me ? ['Bạn đang dẫn đầu', 'x'] : m.L.some(l => l.me) ? ['Có người vượt giá bạn', 'd'] : [d.s + '. ' + d.t, ''];
}
const sdDongNC = m => { const [t, c] = sdTT(m), dang = sdDang(m), mo = SP.mo === m.id, toi = m.L[0] && m.L[0].me; return h`<section class="sd-m" data-sdm="${m.id}"><button type="button" class="sd-d" data-a="sdMo" data-v="${m.id}" aria-expanded="${mo ? 'true' : 'false'}"><b>${sdTen(m)}</b><b class="sd-g">${so(sdGia(m))} kim</b><span class="sd-t ${c}">${t}</span>${dang ? h`<span data-sdc="${m.id}">${sdCon(m)}</span>` : h`<span>${sdGio(m.het)}${sdNgay(m.het)}</span>`}</button>
  ${mo && h`<div class="sd-mo"><div class="sd-log">${sdLog(m)}</div>${dang && h`<div class="sd-rg"><button type="button" data-a="sdBuoc" data-v="-1" data-i="${m.id}" aria-label="Giảm 1 bước">−</button><input id="sdo" data-i="${m.id}" inputmode="numeric" autocomplete="off" enterkeyhint="send" aria-label="Giá muốn trả" value="${SP.go[m.id] || so(sdKe(m))}"><button type="button" data-a="sdBuoc" data-v="1" data-i="${m.id}" aria-label="Tăng 1 bước">+</button><button type="button" class="ra" data-a="sdRa" data-v="${m.id}" ${toi ? 'disabled' : ''}>Trả giá</button></div><p class="sd-ct" id="sdbao" role="status">${sdLuat(m)}</p>`}</div>`}</section>`; };
/** Tổng kết các món mình thắng */
function sdTongKet(L) {
  if (!L.length) return ''; const tong = a => a.reduce((t, m) => t + m.L[0].g, 0), con = tong(L.filter(m => m.x !== 'NHAN'));
  return h`<h2 class="sd-h">Bạn thắng ${L.length} món</h2><div class="sd-mo sd-tk">${L.map(m => h`<div><span>${sdTen(m)}</span><b>${so(m.L[0].g)}</b><em class="${m.x === 'NHAN' ? 'x' : 'd'}">${m.x === 'NHAN' ? 'Đã giao' : 'Chờ giao'}</em></div>`)}<div class="t"><span>Tổng</span><b>${so(tong(L))}</b><em>kim</em></div>${con ? h`<p>Còn giao Thư ký <b>${so(con)} kim</b></p>` : h`<p class="x">Đã giao đủ kim</p>`}</div>`;
}
function sdVeNC() {
  if (!sdO() || !SP.list) return; const y = scrollY, L = SP.list, dang = L.filter(sdDang).sort((a, b) => a.het - b.het), het = L.filter(m => !sdDang(m)).sort((a, b) => b.het - a.het), toi = het.filter(m => m.L[0] && m.L[0].me && m.x !== 'TON'), khac = het.filter(m => !toi.includes(m));
  sdKhung(h`<div class="sd-ds">${dang.map(sdDongNC)}${!dang.length && h`<p class="sd-ct giua">Chưa có món nào đang mở. Khi có món mới, Thư ký sẽ báo trong nhóm.</p>`}</div>${sdTongKet(toi)}${khac.length > 0 && h`<h2 class="sd-h">Món khác đã chốt</h2><div class="sd-ds">${khac.map(sdDongNC)}</div>`}`); scrollTo(0, y);
}
/** Có lượt mới: chỉ thay chữ, giữ nguyên ô đang gõ. Có món thêm, bớt thì vẽ lại */
function sdVa() {
  const o = $('#sdo'), go = o && document.activeElement === o, coMon = [...document.querySelectorAll('[data-sdm]')].map(e => e.dataset.sdm);
  if (SP.list.some(m => !coMon.includes(m.id) && !(m.L[0] && m.L[0].me && !sdDang(m))) || coMon.some(i => !SP.list.some(m => m.id === i)) || !go) { if (o && !go && SP.go[o.dataset.i]) { const m = SP.list.find(x => x.id === o.dataset.i); if (m && soNhap(SP.go[m.id]) < sdKe(m)) delete SP.go[m.id]; } return sdVeNC(); }
  SP.list.forEach(m => { const e = document.querySelector(`[data-sdm="${m.id}"]`); if (!e) return; const [t, c] = sdTT(m), s = e.querySelector('.sd-t'), g = e.querySelector('.sd-log'), r = e.querySelector('.ra'); s.className = 'sd-t ' + c; s.textContent = t; e.querySelector('.sd-g').textContent = so(sdGia(m)) + ' kim'; if (g) g.innerHTML = out(sdLog(m)); if (r) r.disabled = !!(m.L[0] && m.L[0].me); });
}
const sdBao = (t, m) => { const e = $('#sdbao'); if (e) { e.textContent = t || sdLuat(m); e.classList.toggle('d', !!t); } };
async function sdRa(id) {
  const m = SP.list.find(x => x.id === id), o = $('#sdo'); if (!m || !o) return; const v = soNhap(o.value), loi = sdXet(m, v); if (loi) return sdBao(loi, m);
  if (v >= sdGia(m) * 2 && m.L.length && SP.chac !== v) { SP.chac = v; return sdBao('Cao gấp ' + so(v / sdGia(m), 1) + ' lần giá hiện tại. Bấm Trả giá lần nữa để trả ' + so(v) + ' kim.', m); }
  SP.chac = 0; const nut = app.querySelector('.sd-rg .ra'); if (nut) { nut.disabled = true; nut.textContent = 'Đang gửi'; } const P = SP; let r;
  try { r = await gui({ action: 'traGia', ...sdQ(), id, gia: v, d: sdMay() }); } catch (e) { r = { message: e.message }; }
  if (SP !== P || !sdO()) return; if (r.code === 'CAN_MK') return moPhieu({ ma: S.maRieng }, {}); if (r.list) sdNhan(r); if (r.ok) delete SP.go[id]; o.blur(); sdVeNC();
  if (r.ok) { bao('Đã trả ' + so(v) + ' kim'); if (navigator.vibrate) navigator.vibrate(30); } else sdBao(r.message || 'Chưa gửi được, thử lại', m);
}
document.addEventListener('input', e => { const o = e.target; if (o.id !== 'sdo' || !SP) return; SP.go[o.dataset.i] = o.value; SP.chac = 0; const m = SP.list.find(x => x.id === o.dataset.i), v = soNhap(o.value); sdBao(o.value && v >= sdKe(m) && v % m.b ? sdXet(m, v) : '', m); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'sdo') { e.preventDefault(); sdRa(e.target.dataset.i); } });
/** Máy đã nhớ người nào của bang này (1 người có thể ở cả 2 bang) */
function maCuaBang(g) {
  const ma = nho.doc('vl_vt') === 'player' ? nho.doc('vl_ma') : '', o = mayDoc(), k = Object.keys(o).filter(x => x.includes('|')), cua = k.filter(x => x.startsWith(g + '|')).map(x => o[x]);
  return cua.includes(ma) ? ma : cua[0] || (k.some(x => o[x] === ma) ? '' : ma);
}

/* ================= THƯ KÝ ================= */
let SD = { d: null, luc: 0, g: '', loc: '', n: '', mo: '', xoa: '', khong: '' }, SDF = null;
const dgPhan = () => (nho.doc('vl_dgp') === 'tay' ? 'tay' : 'san');
const sdCho = m => !m.x && !sdDang(m) && m.L.length > 0, sdNhom = m => (m.x ? 'xong' : sdDang(m) ? 'dang' : 'cho');
/** Sàn đấu | Thủ công, nằm dưới các tab của trang Lương */
const sdThanh = () => h`<div class="sd-hai" role="group" aria-label="Kiểu đấu giá">${[['san', 'Sàn đấu'], ['tay', 'Thủ công']].map(([v, t]) => h`<button type="button" data-a="sdPhan" data-v="${v}" aria-pressed="${dgPhan() === v ? 'true' : 'false'}">${t}</button>`)}</div>`;
async function sdLay(im) { const g = S.g, r = await goi('xemSan', {}, im); if (g !== S.g) return false; const khac = !SD.d || SD.g !== g || SD.d.v !== r.v; SD.d = r; SD.g = g; SD.luc = Date.now(); sdLech = r.nay - Date.now(); return khac; }
async function veSanQT(dau) {
  if (SD.g !== S.g) SD = { d: null, luc: 0, g: S.g, loc: '', n: '', mo: '', xoa: '', khong: '' };
  if (!SD.d || Date.now() - SD.luc > 3000) await sdLay();
  return ['Người chơi tự trả giá, hết giờ thì khoá.', h`${dau}<section class="box sd-moi"><div class="sd-hg"><h2>Mở đấu giá mới</h2><button type="button" class="btn sm nhat" data-a="sdChep">${ic('chep', 17, 2)}Chép link</button></div><div class="sd-ba"><button type="button" class="btn main" data-a="sdForm" data-v="tin">Dán tin</button>${S.me.docAnh && h`<button type="button" class="btn nhat" data-a="sdForm" data-v="anh">Chọn ảnh</button>`}<button type="button" class="btn nhat" data-a="sdForm" data-v="tay">Nhập tay</button></div>${sdNutVP()}</section><div id="sdq" class="sd-q">${sdThan()}</div>`, false, sdSau];
}
const sdConO = () => S.t === 'luong' && S.luongTab === 'daugia' && dgPhan() === 'san' && !!$('#sdq');
function sdSau() {
  sdDung(); sdCu = SD.d.list.filter(sdDang).map(m => m.id).join(); sdNhip = setInterval(() => { if (!sdConO()) return sdDung(); sdDem(SD.d.list, sdVeQT); }, 1000); sdHoi();
  const c = $('.sd-hd'); if (c) c.scrollLeft = SD.cuon || 0;
}
function sdHoi() { clearTimeout(sdHen); sdHen = setTimeout(async () => { if (!sdConO()) return sdDung(); try { if (!document.hidden && await sdLay(1) && sdConO()) sdVeQT(); } catch { /* lần sau thử lại */ } if (sdConO()) sdHoi(); }, sdGap(SD.d.list) ? 4e3 : 2e4); }
function sdVeQT() { const e = $('#sdq'); if (!e) return; const c = $('.sd-hd'); if (c) SD.cuon = c.scrollLeft; e.innerHTML = out(sdThan()); const m = $('.sd-hd'); if (m) m.scrollLeft = SD.cuon || 0; }
function sdThan() {
  const T = SD.d.list, N = { cho: T.filter(sdCho), dang: T.filter(sdDang).sort((a, b) => a.het - b.het), xong: T.filter(m => m.x).sort((a, b) => b.het - a.het) }; N.cho.sort((a, b) => b.het - a.het);
  const loc = SD.loc || (N.cho.length ? 'cho' : 'dang'), hd = SD.d.nguon.filter(n => N[loc].some(m => m.n === n.ma)); if (SD.n && !hd.some(n => n.ma === SD.n)) SD.n = '';
  const L = N[loc].filter(m => !SD.n || m.n === SD.n), kim = L.reduce((t, m) => t + (m.L[0] && m.x !== 'TON' ? m.L[0].g : 0), 0), gom = {}; if (loc === 'cho') L.forEach(m => { const k = m.ai.s + '|' + m.ai.t; (gom[k] = gom[k] || []).push(m); });
  const nhieu = Object.values(gom).filter(a => a.length > 1);
  return h`<div class="sd-ghim"><div class="loc" role="group" aria-label="Lọc trạng thái">${[['cho', 'Chờ nhận'], ['dang', 'Đang đấu'], ['xong', 'Đã xong']].map(([k, t]) => h`<button type="button" data-a="sdLoc" data-v="${k}" aria-pressed="${loc === k ? 'true' : 'false'}">${t}${N[k].length > 0 && h` <i class="${k === 'cho' ? 'do' : ''}">${N[k].length}</i>`}</button>`)}</div>
  ${hd.length > 1 && h`<div class="ch-dg sd-hd" role="group" aria-label="Lọc theo hoạt động"><button type="button" data-a="sdLocHD" data-v="" aria-pressed="${SD.n ? 'false' : 'true'}">Tất cả</button>${hd.map(n => h`<button type="button" class="${lop(n.ma)}" data-a="sdLocHD" data-v="${n.ma}" aria-pressed="${SD.n === n.ma ? 'true' : 'false'}">${n.ten} <b>${N[loc].filter(m => m.n === n.ma).length}</b></button>`)}</div>`}</div>
  ${L.length > 0 && h`<p class="sd-tom">${so(L.length)} món${kim > 0 && h`, <b>${so(kim)} kim</b>`}${!kim ? '' : loc === 'cho' ? ' chờ nhận' : loc === 'dang' ? ' đang trả' : ' đã vào quỹ'}</p>`}
  ${nhieu.length > 0 && h`<section class="ds sd-gom">${nhieu.map(a => h`<div class="row"><span><strong>${a[0].ai.s}. ${a[0].ai.t}</strong><span class="sub">Thắng ${a.length} món, thu <b>${so(a.reduce((t, m) => t + m.L[0].g, 0))} kim</b></span></span><button type="button" class="btn sm main" data-a="sdNhan" data-v="${a.map(m => m.id).join()}">Đã nhận đủ</button></div>`)}</section>`}
  ${L.map(m => sdThe(m, loc))}${!L.length && h`<p class="none">${loc === 'cho' ? 'Không có món nào chờ xác nhận.' : loc === 'dang' ? 'Chưa có món nào đang đấu.' : 'Tuần này chưa có món nào xong.'}</p>`}`;
}
/** Thẻ 1 món. Bấm vào để xem lịch sử trả giá và các nút sửa */
function sdThe(m, loc) {
  const mo = SD.mo === m.id, d = m.L[0], hai = d && m.L.find(l => l.i !== d.i), xoa = SD.xoa === m.id;
  return h`<section class="box sd-the ${m.rr.some(r => r.k !== 'MK') ? 'co' : ''}"><button type="button" class="sd-d" data-a="sdXem" data-v="${m.id}" aria-expanded="${mo ? 'true' : 'false'}"><b>${sdTen(m)}</b><b class="sd-g">${so(sdGia(m))}</b><span><span class="nh ${lop(m.n)}">${m.nt}</span> ${m.x === 'TON' ? 'Không ai lấy' : d ? m.ai.s + '. ' + m.ai.t : 'Chưa ai trả giá'}</span>${loc === 'dang' ? h`<span data-sdc="${m.id}">${sdCon(m)}</span>` : h`<span class="${m.x === 'NHAN' ? 'ok' : ''}">${m.x === 'NHAN' ? 'Đã nhận kim' : m.x === 'TON' ? 'Hàng tồn' : 'Chốt ' + sdGio(m.het) + sdNgay(m.het)}</span>`}</button>
  ${m.rr.map(r => h`<p class="sd-rr ${r.k === 'MK' ? 'nhe' : ''}">${r.t}</p>`)}
  ${mo && h`<div class="sd-lich">${m.L.length ? h`<ol class="sd-lg">${m.L.map(l => h`<li><span>${l.s}. ${l.t}</span><b>${so(l.g)}</b>${xoa ? h`<button type="button" data-a="sdXoaLuot" data-v="${l.k}" data-i="${m.id}">Xoá</button>` : h`<time>${sdGiay(l.l)}</time>`}</li>`)}</ol>` : h`<p class="sub">Chưa ai trả giá.</p>`}<p class="sub">Khởi điểm ${so(m.kd)}, bước giá ${so(m.b)}${sdMot(m)}.</p></div>`}
  ${loc === 'cho' && (SD.khong === m.id ? h`<div class="sd-nut">${hai && h`<button type="button" class="btn" data-a="sdKhongLay" data-v="HAI" data-i="${m.id}">Giao ${hai.s}. ${hai.t}, ${so(hai.g)}</button>`}<button type="button" class="btn" data-a="sdKhongLay" data-v="TON" data-i="${m.id}">Cho vào hàng tồn</button></div><button type="button" class="btn chu" data-a="sdKhong" data-v="">Quay lại</button>`
    : h`<div class="g2"><button type="button" class="btn main" data-a="sdNhan" data-v="${m.id}">Đã nhận kim</button><button type="button" class="btn" data-a="sdKhong" data-v="${m.id}">Không lấy</button></div>`)}
  ${mo && m.x !== 'NHAN' && m.x !== 'TON' && h`<div class="g2 sd-phu">${loc === 'dang' && h`<button type="button" class="btn sm nhat" data-a="sdGioChot" data-v="${m.id}">Đổi giờ chốt</button>`}<button type="button" class="btn sm nhat" data-a="sdLoai" data-v="${m.id}">Đổi hoạt động</button>${m.L.length > 0 && h`<button type="button" class="btn sm nhat" data-a="sdXoa" data-v="${m.id}">${xoa ? 'Xong' : 'Xoá lượt nhầm'}</button>`}<button type="button" class="btn sm nhat do" data-a="sdGo" data-v="${m.id}">Gỡ khỏi sàn</button></div>`}
  ${mo && m.x === 'NHAN' && h`<button type="button" class="btn sm nhat" data-a="sdHoan" data-v="${m.id}">Bỏ xác nhận</button>`}</section>`;
}
const sdMon = id => SD.d.list.find(m => m.id === id);
/** Chạy 1 lệnh rồi tải lại sàn. Hỏng thì vẫn tải lại để thấy số mới nhất */
async function sdLam(action, q, noi) { let r; try { r = await goi(action, q); } finally { await sdLay(1).catch(() => {}); if (sdConO()) sdVeQT(); } if (noi) bao(typeof noi === 'function' ? noi(r) : noi); chuong(); return r; }

/* ----- form mở đấu giá ----- */
const sdSo = t => { const m = String(t || '').replace(/[.,](?=\d{3})/g, '').match(/^(\d+)(?:k(\d?)\d*)?$/i); return !m ? 0 : m[2] === undefined ? +m[1] : +m[1] * 1000 + (+m[2] || 0) * 100; };
const sdOSo = v => { const n = soNhap(v); return Number.isInteger(n) && n > 0 ? n : 0; };
const sdMaKhoa = t => khoa(t || ''), sdCuCua = t => { const k = sdMaKhoa(t); return k ? SDF.cu.find(x => sdMaKhoa(x.ten) === k) : null; };
/** Giá gợi ý cho n cái = giá 1 cái (lần mở gần nhất hoặc đặt trong danh sách) x n, làm tròn cho chia hết bước giá */
function sdTinh(c, n) { const t = c.kd * n, b = c.b > 0 ? Math.max(1, Math.round(c.b * n)) : [10, 5, 1].find(x => Math.round(t) % x === 0); return { b, kd: Math.max(b, Math.round(t / b) * b) }; }
/** Có giá cũ thì tự điền. Thư ký đã tự sửa giá thì giữ nguyên */
function sdDien(d) { const c = sdCuCua(d.ten), n = sdOSo(d.sl); if (c && c.n && !d.n && SD.d.nguon.some(x => x.ma === c.n)) d.n = c.n; if (c && c.kd && n && !d.tay) { const g = sdTinh(c, n); d.b = so(g.b); d.kd = so(g.kd); } return d; }
const sdDongMoi = (o = {}) => sdDien({ ten: '', sl: '1', kd: '', b: '10', n: SDF.n || '', het: 0, tay: false, ...o });
const sdGan = d => { const k = sdMaKhoa(d.ten); return k.length > 1 && !sdCuCua(d.ten) ? SDF.cu.find(x => sdMaKhoa(x.ten).includes(k)) : null; };
/** Tách tin: "Đấu giá 1 càn khôn ... giá khởi điểm 250kim bước giá 10/1 thời gian chốt 16:30 ngày 29-11-2026". Bước 10/1 là 10 kim cho mỗi 1 cái */
function sdDocTin(t) {
  t = String(t).normalize('NFC'); const SO = '(\\d[\\d.,]*(?:k(?!im)\\d*)?)', re = (a, b = '') => new RegExp(a + '\\s*:?\\s*' + SO + b, 'i');
  return (/đấu giá/i.test(t) ? t.split(/đấu giá/i) : t.split('\n')).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).map(x => {
    const a = x.match(/^[-*•:.\s]*(?:(\d+)\s*(?:x\b|cái|viên|món)?\s+)?(.*?)(?=[\s,.:-]*(?:giá\s+)?khởi điểm|[\s,.:-]*bước giá|[\s,.:-]*(?:thời gian|giờ)?\s*chốt|$)/i), g = x.match(re('khởi điểm')), b = x.match(re('bước giá', '(?:\\s*/\\s*(\\d+))?')), c = x.match(/chốt\s*:?\s*(?:lúc\s*)?(\d{1,2})\s*[:hg]\s*(\d{2})?(?:\s*(?:ngày)?\s*(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{4}))?)?/i), sl = +a[1] || 1; let het = 0;
    if (c) { const n = homNay(), d = c[3] ? (c[5] || n.slice(0, 4)) + '-' + sdHai(c[4]) + '-' + sdHai(c[3]) : n; het = Date.parse(d + 'T' + sdHai(c[1]) + ':' + (c[2] || '00') + ':00+07:00') || 0; }
    const ten = a[2].trim().replace(/(^|\s)\S/g, y => y.toUpperCase()), cu = sdCuCua(ten), o = { ten: cu ? cu.ten : ten, sl: String(sl), het }; if (b) o.b = so(b[2] ? Math.max(1, Math.round(sdSo(b[1]) * sl / +b[2])) : sdSo(b[1])); if (g) o.kd = so(sdSo(g[1]));
    const d = sdDongMoi(o); if (g) d.kd = o.kd; if (b) d.b = o.b; d.tay = !!(g || b); return d;
  }).filter(d => d.ten);
}
const sdLocal = t => sdVN(t).slice(0, 16), sdTuLocal = v => Date.parse(v + ':00+07:00') || 0;
async function sdForm(v) {
  const x = S.x, cu = SD.d.gia.map(g => ({ ...g })); SDF = { buoc: v, tin: '', ds: [], cu, het: Math.ceil((sdNay() + 18e5) / 3e5) * 3e5, lenh: dgMa(), n: '', dang: false, loi: '' };
  tam('Mở đấu giá', 'Người chơi thấy ngay sau khi bấm Mở', h`<div id="sdf" class="sd-f"></div>`, () => { SDF = null; }); if (v === 'tay') SDF.ds = [sdDongMoi()]; if (v !== 'tin') SDF.buoc = v === 'anh' ? 'anh' : 'ds'; sdVeF(); if (v === 'tin') $('#sdtin').focus({ preventScroll: true });
  const F = SDF; goi('xemDauGia', { week: x.week.sheet }, 1).then(r => { if (SDF !== F) return; Object.values(r.gia || {}).forEach(g => { const c = cu.find(y => sdMaKhoa(y.ten) === sdMaKhoa(g.ten)); if (c) c.ban = c.ban || g.don; else cu.push({ ten: g.ten, ban: g.don }); }); F.ds.forEach((d, i) => { const e = $('#sdgy' + i); if (e) e.innerHTML = out(sdGoiY(d, i)); }); F.ds.forEach((d, i) => sdVpGan(i)); }, () => {});
}
/** Vật phẩm để chạm chọn dưới ô tên: ô trống thì 2 dòng món hay dùng và nút Tất cả, đang gõ thì lọc theo chữ */
function sdVpHtml(d, i) {
  const k = sdMaKhoa(d.ten), cu = SDF.cu, nut = c => h`<button type="button" data-a="sdChonVP" data-v="${cu.indexOf(c)}" data-i="${i}">${c.ten}${c.kd ? h` <b>${so(c.kd)}</b>` : ''}</button>`; if (!cu.length || (k && (!d.go || sdCuCua(d.ten)))) return '';
  if (k) { const L = cu.filter(c => sdMaKhoa(c.ten).includes(k)); return L.length ? h`<div class="sd-vp">${L.slice(0, 8).map(nut)}</div>` : ''; }
  return h`<div class="sd-vp ${SDF.moRong ? 'het' : 'gon'}">${(SDF.moRong ? cu : cu.slice(0, 8)).map(nut)}${cu.length > 2 && h`<button type="button" class="them" data-a="sdVpHet">${SDF.moRong ? 'Thu gọn' : 'Tất cả ' + cu.length}</button>`}</div>`;
}
function sdVpGan(i) { const e = $('#sdvp' + i); if (!e) return; e.innerHTML = out(sdVpHtml(SDF.ds[i], i)); const g = e.querySelector('.gon'); if (!g) return; const c = () => [...g.children]; while (c().length > 2 && c().at(-1).offsetTop > c()[0].offsetTop + 60) c().at(-2).remove(); }
function sdGoiY(d, i) {
  const c = sdCuCua(d.ten), g = sdGan(d), n = sdOSo(d.sl) || 1, nut = [], bo = SDF.ds.length > 1 && ['sdBoDong', 'Bỏ'], ve = (t, L) => (t || L.some(Boolean)) && h`<div class="sd-gy"><span>${t}</span>${L.filter(Boolean).map(([a, x]) => h`<button type="button" data-a="${a}" data-v="${i}">${x}</button>`)}</div>`;
  if (!c || !c.kd) return ve(!d.ten.trim() || (d.go && !c && SDF.cu.some(x => sdMaKhoa(x.ten).includes(sdMaKhoa(d.ten)))) ? '' : g && !d.go ? h`Có phải ${g.ten}?` : h`Chưa có giá cũ. Mở lần này xong app sẽ nhớ.${c && c.ban ? ' Bán tay được ' + so(Math.round(c.ban * n)) + '.' : ''}`, [g && !d.go && ['sdDungTen', 'Đúng'], bo]);
  const m = sdTinh(c, n), khac = d.tay && (so(m.kd) !== d.kd || so(m.b) !== d.b), don = so(c.kd); if (khac) nut.push(['sdDungGia', 'Dùng giá này']); if (bo) nut.push(bo);
  return h`<div class="sd-gyi"><span>Gợi ý khởi điểm <b>${so(m.kd)} kim</b>${n > 1 && h` <span class="nw">(${don} × ${so(n)})</span>`}</span><button type="button" class="sd-i" data-a="sdVs" data-v="${i}" aria-expanded="${d.vs ? 'true' : 'false'}" aria-label="Vì sao gợi ý giá này">i</button></div>${d.vs && h`<div class="sd-vs">${c.sl > 0 && h`<div><span>${c.tay ? 'Giá bạn đặt' : 'Lần trước mở'}<small>${c.luc && !c.tay ? ngan(sdVN(c.luc).slice(0, 10)) + ', s' : 'S'}ố lượng ${so(c.sl)}</small></span><b>${so(Math.round(c.kd * c.sl))} kim</b></div>`}<div><span>Đơn giá<small>${c.sl > 0 ? so(Math.round(c.kd * c.sl)) + ' : ' + so(c.sl) : c.tay ? 'Đặt trong danh sách vật phẩm' : 'Theo lần mở trước'}</small></span><b>${don} kim</b></div><div class="kq"><span>Lần này ${so(n)} cái<small>${don} × ${so(n)}${Math.abs(c.kd * n - m.kd) > .5 ? ', làm tròn cho chia hết bước giá ' + so(m.b) : ''}</small></span><b>${so(m.kd)} kim</b></div>${c.ban > 0 && h`<div><span>Lần trước bán được<small>Tính cho ${so(n)} cái</small></span><b>${so(Math.round(c.ban * n))} kim</b></div>`}</div>`}${nut.length > 0 && ve('', nut)}`;
}
const sdSai = (d, c) => c === 'ten' ? !d.ten.trim() : c === 'n' ? !d.n : !sdOSo(d[c]) || (c === 'kd' && sdOSo(d.b) > 0 && sdOSo(d.kd) % sdOSo(d.b) !== 0);
function sdKiem() {
  const F = SDF; if (F.ds.some(d => ['ten', 'sl', 'b', 'n'].some(c => sdSai(d, c)) || !sdOSo(d.kd))) return 'Điền hết ô đỏ rồi mới mở được.'; const le = F.ds.find(d => sdSai(d, 'kd')); if (le) return 'Khởi điểm ' + le.kd + ' phải chia hết cho bước giá ' + le.b + '.';
  const t = F.ds.find(d => (d.het || F.het) < sdNay() + 3e4); return t ? (t.het ? 'Giờ chốt của ' + t.ten + ' đã qua, sửa lại.' : 'Giờ chốt phải sau lúc này.') : '';
}
function sdVeF() {
  const e = $('#sdf'), F = SDF; if (!e || !F) return;
  if (F.buoc === 'tin') { e.innerHTML = out(h`<label class="f">Tin đấu giá trên Discord hoặc Zalo<textarea id="sdtin" rows="5" placeholder="Đấu giá 1 càn khôn song tuyệt bội giá khởi điểm 250 bước giá 10/1 chốt 16:30 ngày 29-11">${F.tin}</textarea></label><p class="sub">Dán nhiều tin một lần cũng được. Thiếu giá thì app lấy giá lần trước.</p>${F.loi && h`<p class="bad" role="alert">${F.loi}</p>`}<div class="luu"><button type="button" class="btn" data-a="sdBuocF" data-v="tay">Nhập tay</button><button type="button" class="btn main" data-a="sdDoc">Đọc tin</button></div>`); return; }
  if (F.buoc === 'anh') { e.innerHTML = out(F.dang ? h`<p class="sd-cho" role="status">Đang đọc ảnh, thường dưới nửa phút...</p><div class="ga-ch"><i></i></div>` : h`<p class="sub fs15">Chụp màn hình tin đấu giá rồi chọn ảnh, app tự điền tên, số lượng, giá, giờ chốt.</p>${F.loi && h`<p class="bad" role="alert">${F.loi}</p>`}<input class="an" type="file" id="sdtep" accept="image/*" multiple tabindex="-1" aria-hidden="true"><div class="luu"><button type="button" class="btn" data-a="sdBuocF" data-v="tin">Dán tin</button><button type="button" class="btn main" data-a="sdAnh">${ic('anh', 21, 2.1)}Chọn ảnh</button></div>`); return; }
  const N = SD.d.nguon, o1 = (d, i, c, t) => h`<label>${t}<input data-sdf="${i}" data-c="${c}" ${c === 'ten' ? 'maxlength=60 autocomplete=off' : 'inputmode=numeric autocomplete=off'} value="${d[c]}" class="${sdSai(d, c) ? 'sai' : ''}"></label>`;
  e.innerHTML = out(h`${F.ds.map((d, i) => h`<section class="sd-o"><div class="sd-o1"><label>Tên món<span class="timo">${svgTim}<input data-sdf="${i}" data-c="ten" maxlength="60" autocomplete="off" placeholder="Tìm hoặc gõ tên vật phẩm" value="${d.ten}">${nutXoa}</span></label><div class="sd-vpo" id="sdvp${i}"></div>${o1(d, i, 'sl', 'Số lượng')}${o1(d, i, 'kd', 'Khởi điểm')}${o1(d, i, 'b', 'Bước giá')}<label>Tiền vào hoạt động<select data-sdf="${i}" data-c="n" class="${d.n ? '' : 'sai'}"><option value="">Chọn</option>${N.map(n => h`<option value="${n.ma}" ${n.ma === d.n ? 'selected' : ''}>${n.ten}${n.tl != null ? ', bang ' + so(n.tl) + '%' : ''}</option>`)}</select></label></div>${d.het > 0 && d.het !== F.het && h`<div class="sd-gy"><span>Chốt riêng ${sdGio(d.het)}${sdNgay(d.het)}</span><button type="button" data-a="sdGioChung" data-v="${i}">Dùng giờ chung</button></div>`}<div id="sdgy${i}">${sdGoiY(d, i)}</div></section>`)}
  <button type="button" class="btn nhat" data-a="sdThemDong">+ Thêm món</button>
  <label class="f">Giờ chốt chung<input type="datetime-local" id="sdhet" value="${sdLocal(F.het)}"></label><p class="bad" id="sdloi" role="alert">${sdKiem()}</p><div class="luu"><button type="button" class="btn" data-a="dong">Huỷ</button><button type="button" class="btn main" id="sdmo" data-a="sdMoSan" ${sdKiem() ? 'disabled' : ''}>Mở đấu giá ${F.ds.length} món</button></div>`);
  F.ds.forEach((d, i) => sdVpGan(i));
}
function sdSauDoc(ds) { const F = SDF; if (!ds.length) { F.loi = 'Chưa đọc được món nào, kiểm tra lại nội dung.'; return sdVeF(); } F.ds = ds; const g = ds.map(d => d.het).filter(Boolean); if (g.length) { F.het = g[0]; ds.forEach(d => { if (d.het === F.het) d.het = 0; }); } F.buoc = 'ds'; F.loi = ''; sdVeF(); const s = $('#sdf').closest('dialog'); s.scrollTop = 0; }
async function sdAnh(tep) {
  const F = SDF; if (!F || !tep.length) return; F.dang = true; F.loi = ''; sdVeF();
  try { const a = await Promise.all(tep.slice(0, 6).map(gaNen)); a.forEach(x => URL.revokeObjectURL(x.u)); const r = await goi('docTinSan', { anh: a.flatMap(x => x.kq) }, 1); if (SDF !== F) return; F.dang = false; sdSauDoc(sdDocTin(r.dong.join('\n'))); } catch (e) { if (SDF !== F) return; F.dang = false; F.loi = e.message + '. Thử lại hoặc dán tin.'; sdVeF(); }
}
function sdSoat() { const t = sdKiem(); $('#sdloi').textContent = t; $('#sdmo').disabled = !!t; document.querySelectorAll('[data-sdf]').forEach(o => o.classList.toggle('sai', sdSai(SDF.ds[o.dataset.sdf], o.dataset.c))); }
document.addEventListener('input', e => {
  const o = e.target, F = SDF; if (!F) return; if (o.id === 'sdtin') { F.tin = o.value; return; } if (o.id === 'sdhet') { F.het = sdTuLocal(o.value); return sdSoat(); }
  const i = o.dataset.sdf, c = o.dataset.c; if (i == null) return; const d = F.ds[i]; d[c] = o.value; if (c === 'kd' || c === 'b') d.tay = true; else if (c === 'n') F.n = o.value; else { if (c === 'ten') { d.go = true; const co = !!sdCuCua(d.ten); if (co !== !!d.tu) { d.tay = co && !!d.kd && d.tay; if (!co) { d.kd = ''; d.tay = false; } } d.tu = co; } sdDien(d); if (c === 'ten') sdVpGan(+i); ['kd', 'b', 'n'].forEach(k => { const p = document.querySelector(`[data-sdf="${i}"][data-c="${k}"]`); if (p && p.value !== d[k]) p.value = d[k]; }); }
  $('#sdgy' + i).innerHTML = out(sdGoiY(d, i)); sdSoat();
});
document.addEventListener('change', e => { if (e.target.id === 'sdtep') { const f = [...e.target.files]; e.target.value = ''; sdAnh(f); } });
async function sdMoSan() {
  const F = SDF, nut = $('#sdmo'); if (!F || sdKiem() || nut.disabled) return; nut.disabled = true; nut.textContent = 'Đang mở...'; const theo = new Map(); F.ds.forEach(d => { const k = d.het || F.het; theo.set(k, (theo.get(k) || []).concat({ ten: d.ten.trim(), sl: sdOSo(d.sl), kd: sdOSo(d.kd), b: sdOSo(d.b), n: d.n })); });
  try { let i = 0; for (const [het, ds] of theo) await goi('moSan', { het, ds, maLenh: F.lenh + '_' + i++ }, 1); } catch (e) { if (SDF === F) { $('#sdloi').textContent = e.message; nut.disabled = false; nut.textContent = 'Thử lại'; } return; }
  const n = F.ds.length; await dgDong(); SD.loc = 'dang'; SD.n = ''; await sdLay(1); if (sdConO()) sdVeQT();
  if (await hoi('Đã mở ' + n + ' món', h`<p>Gửi link vào nhóm để bang vào trả giá.</p>`, 'Chép tin mời', 'main', true)) await sdChep();
}
/** Tin mời kèm link của bang. Danh sách lấy từ các món đang đấu */
function sdChep() {
  const L = SD.d.list.filter(sdDang).sort((a, b) => a.het - b.het), link = location.origin + location.pathname + '#dau=' + S.g;
  return chep('SÀN ĐẤU GIÁ ' + tenBang().toUpperCase() + '\n' + L.slice(0, 20).map(m => '- ' + m.ten + (m.sl > 1 ? ' x' + m.sl : '') + ', từ ' + so(sdKe(m)) + ' kim, chốt ' + sdGio(m.het) + sdNgay(m.het)).join('\n') + (L.length > 20 ? '\n- và ' + (L.length - 20) + ' món nữa' : '') + '\n\nVào trả giá: ' + link);
}
Object.assign(CB_A, {
  sdVao, sdVe: () => { sdDung(); SP = null; S.vaoSan = false; scrollTo(0, 0); return moPhieu({ ma: S.maRieng }, { may: S.mayTam }); }, sdMo: v => { SP.mo = SP.mo === v ? '' : v; SP.chac = 0; sdVeNC(); }, sdRa,
  sdBuoc: (v, d) => { const m = SP.list.find(x => x.id === d.i), o = $('#sdo'), n = soNhap(o.value) || sdKe(m), k = Math.max(sdKe(m), n % m.b ? (v > 0 ? Math.ceil(n / m.b) : Math.floor(n / m.b)) * m.b : n + v * m.b); o.value = SP.go[m.id] = so(k); SP.chac = 0; sdBao('', m); },
  sdPhan: v => { nho.ghi('vl_dgp', v, true); return ve(); }, sdLoc: v => { SD.loc = v; SD.mo = SD.xoa = SD.khong = ''; sdVeQT(); sdLen(); }, sdLocHD: v => { SD.n = v === SD.n ? '' : v; sdVeQT(); sdLen(); }, sdXem: v => { SD.mo = SD.mo === v ? '' : v; SD.xoa = ''; sdVeQT(); }, sdKhong: v => { SD.khong = v; sdVeQT(); }, sdXoa: v => { SD.xoa = SD.xoa === v ? '' : v; sdVeQT(); }, sdChep,
  sdNhan: async v => {
    const L = v.split(',').map(sdMon).filter(Boolean), t = L.reduce((a, m) => a + m.L[0].g, 0); if (!L.length) return;
    const rr = [...new Set(L.flatMap(m => m.rr.map(r => r.t)))]; if ((L.length > 1 || rr.length) && !await hoi('Đã nhận ' + so(t) + ' kim?', h`<p>${L[0].ai.t} trả ${L.map(m => m.ten).join(', ')}.</p>${rr.length > 0 && h`<div class="sd-rrs"><b>Cần kiểm tra</b>${rr.map(x => h`<p>${x}</p>`)}</div>`}`, 'Đã nhận')) return;
    await sdLam('xacNhanSan', { ids: L.map(m => m.id) }, r => (r.daCo ? 'Món này đã được xác nhận rồi' : 'Đã ghi ' + so(r.tong) + ' kim vào Khoản thu'));
  },
  sdKhongLay: async (v, d) => { SD.khong = ''; await sdLam('khongLay', { id: d.i, kieu: v }, r => (v === 'TON' ? 'Đã cho vào hàng tồn' : 'Chuyển cho ' + r.ai + ', ' + so(r.gia) + ' kim')); },
  sdHoan: async v => { const m = sdMon(v); if (await hoi('Bỏ xác nhận ' + m.ten + '?', h`<p>Rút ${so(m.L[0].g)} kim khỏi Khoản thu, món quay lại mục Chờ nhận.</p>`, 'Bỏ xác nhận', 'red')) { SD.loc = ''; await sdLam('hoanSan', { id: v }, 'Đã rút khỏi Khoản thu'); } },
  sdXoaLuot: async (v, d) => { const l = sdMon(d.i).L.find(x => x.k === v); if (await hoi('Xoá lượt ' + so(l.g) + ' kim?', h`<p>Lượt của ${l.s}. ${l.t}. Nhật ký có ghi lại.</p>`, 'Xoá', 'red')) await sdLam('xoaLuot', { id: d.i, k: v }, 'Đã xoá lượt trả'); },
  sdGo: async v => { const m = sdMon(v); if (await hoi('Gỡ ' + m.ten + ' khỏi sàn?', h`<p>${m.L.length ? 'Đang có ' + m.L.length + ' lượt trả giá, gỡ rồi không lấy lại được.' : 'Chưa ai trả giá món này.'}</p>`, 'Gỡ', 'red')) await sdLam('xoaSan', { id: v }, 'Đã gỡ khỏi sàn'); },
  sdLoai: async v => { const m = sdMon(v), r = await hoi('Tiền ' + m.ten + ' vào đâu?', h`<div class="sd-chon">${SD.d.nguon.map(n => h`<label><input type="radio" name="n" value="${n.ma}" ${n.ma === m.n ? 'checked' : ''}><span>${n.ten}${n.tl != null ? ', bang nhận ' + so(n.tl) + '%' : ''}</span></label>`)}</div>`, 'Đổi'); if (r && r.n && r.n !== m.n) await sdLam('suaSan', { id: v, n: r.n }, 'Đã đổi hoạt động'); },
  sdGioChot: async v => { const m = sdMon(v), r = await hoi('Giờ chốt ' + m.ten, h`<label class="f">Chốt lúc<input type="datetime-local" name="t" data-nf value="${sdLocal(m.het)}"></label><button class="btn wide" value="nay">Chốt ngay bây giờ</button>`, 'Lưu'); if (!r) return; await sdLam('suaSan', { id: v, het: r._nut === 'nay' ? 0 : sdTuLocal(r.t) }, r._nut === 'nay' ? 'Đã chốt' : 'Đã đổi giờ chốt'); },
  sdForm, sdBuocF: v => { SDF.loi = ''; if (v === 'tay') { SDF.ds = [sdDongMoi()]; SDF.buoc = 'ds'; } else SDF.buoc = v; sdVeF(); }, sdDoc: () => sdSauDoc(sdDocTin(SDF.tin)), sdAnh: () => $('#sdtep').click(), sdMoSan,
  sdThemDong: () => { SDF.ds.push(sdDongMoi()); sdVeF(); const o = document.querySelectorAll('[data-c=ten]'); o[o.length - 1].focus(); }, sdBoDong: v => { SDF.ds.splice(+v, 1); sdVeF(); }, sdGioChung: v => { SDF.ds[v].het = 0; sdVeF(); }, sdDungTen: v => { const d = SDF.ds[v]; d.ten = sdGan(d).ten; sdDien(d); sdVeF(); }, sdDungGia: v => { const d = SDF.ds[v]; d.tay = false; sdDien(d); sdVeF(); },
  sdChonVP: (v, b) => { const F = SDF, d = F.ds[b.i], c = F.cu[v]; Object.assign(d, { go: false, vs: false, tu: true }, sdDongMoi({ ten: c.ten, sl: d.sl, het: d.het, n: '' })); if (!d.n) d.n = F.n; F.moRong = 0; const y = dlg.scrollTop; sdVeF(); dlg.scrollTop = y; const o = document.querySelector(`[data-sdf="${b.i}"][data-c=sl]`); o.focus({ preventScroll: true }); o.select(); },
  sdVpHet: () => { SDF.moRong = !SDF.moRong; SDF.ds.forEach((d, i) => sdVpGan(i)); }, sdVs: v => { const d = SDF.ds[v]; d.vs = !d.vs; $('#sdgy' + v).innerHTML = out(sdGoiY(d, +v)); },
  sdVatPham, sdVpThem, sdVpSua, sdVpXem: () => { VPS.het = !VPS.het; sdVpVe(); }
});
/** Đổi bộ lọc khi đang cuộn sâu: kéo danh sách về ngay dưới thanh lọc */
function sdLen() { const q = $('#sdq'); if (q && q.getBoundingClientRect().top < 0) scrollTo(0, scrollY + q.getBoundingClientRect().top); }

/* ----- danh sách vật phẩm đấu giá của bang: tên, giá 1 cái, hoạt động nhận tiền ----- */
const VPS = { q: '', het: false }, sdDsVP = () => SD.d.gia.filter(g => g.ds), sdTenHD = n => (SD.d.nguon.find(x => x.ma === n) || {}).ten || '';
const sdNutVP = () => { const L = sdDsVP(), n = L.filter(g => g.kd).length; return h`<button type="button" class="sd-dvp" data-a="sdVatPham"><span><strong>Vật phẩm đấu giá</strong><span class="sub">${L.length ? L.length + ' món' + (n ? ', ' + n + ' đã có giá' : ', chưa có giá') : 'Lập danh sách để chọn nhanh khi mở'}</span></span>${ic('phai', 20, 2.2)}</button>`; };
function sdVatPham() {
  VPS.q = ''; VPS.het = false; dlg.classList.remove('giua');
  tam('Vật phẩm đấu giá', tenBang() + (sdDsVP().length ? ', chạm để đặt giá và hoạt động' : ''), h`${sdDsVP().length > 8 && h`<label class="timo">${svgTim}<input id="vptim" type="search" autocomplete="off" placeholder="Tìm vật phẩm" aria-label="Tìm vật phẩm">${nutXoa}</label>`}<div id="vpds"></div><button type="button" class="btn main big" data-a="sdVpThem">+ Thêm vật phẩm</button>`); sdVpVe();
}
function sdVpVe() {
  const k = sdMaKhoa(VPS.q), L = sdDsVP(), T = L.filter(g => !k || sdMaKhoa(g.ten).includes(k)), het = VPS.het || k || T.length <= 10, H = het ? T : T.slice(0, 8);
  $('#vpds').innerHTML = out(H.length ? h`<div class="ds vpds">${H.map(g => h`<button type="button" data-a="sdVpSua" data-v="${g.ten}"><strong>${g.ten}${g.n && sdTenHD(g.n) && h`<i>${sdTenHD(g.n)}</i>`}</strong><em class="${g.kd ? '' : 'k'}">${g.kd ? so(g.kd) + ' kim' : 'Chưa có giá'}</em></button>`)}</div>${!k && T.length > 10 && h`<button type="button" class="btn wide nhat" data-a="sdVpXem">${VPS.het ? 'Thu gọn' : 'Xem thêm ' + (T.length - 8) + ' món'}</button>`}` : h`<p class="none">${L.length ? 'Không có món nào khớp.' : 'Chưa có món nào. Bấm Thêm rồi dán cả danh sách một lần.'}</p>`);
}
document.addEventListener('input', e => { if (e.target.id === 'vptim') { VPS.q = e.target.value; sdVpVe(); } });
async function sdVpLuu(q, noi) { try { const r = await goi('luuVatPham', q); await sdLay(1); bao(typeof noi === 'function' ? noi(r) : noi); } catch (e) { bao(e.message); } if (sdConO()) await ve(); sdVatPham(); }
/** Mỗi dòng 1 món. Giá 1 cái ghi sau dấu = hoặc hai chấm, vì tên món có thể có số (Nhất Kỷ 7 ngày) */
const sdVpDoc = t => String(t).normalize('NFC').split('\n').map(x => x.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '').trim()).filter(Boolean).map(x => { const m = x.match(/^(.*?)(?:\s+x\s*(\d+))?\s*[=:]\s*([\d.,]+)\s*(?:kim)?$/i); return m ? { ten: m[1].trim(), gia: soNhap(m[3]), ...(m[2] && { sl: +m[2] }) } : { ten: x }; });
async function sdVpThem() {
  await dgDong(); const r = await hoi('Thêm vật phẩm', h`<label class="f">Mỗi dòng 1 món<textarea name="ds" rows="7" placeholder="Lam Bảo Rương x100 = 1000&#10;Tẩy Tuỷ Kinh = 50&#10;Thiết La Hán"></textarea></label><p class="sub">x100 = 1000 là 100 cái khởi điểm 1.000, app tự ra đơn giá 10. Chưa có giá thì chỉ ghi tên.</p>`, 'Thêm');
  const L = r ? sdVpDoc(r.ds) : []; if (!L.length) return sdVatPham(); await sdVpLuu({ them: L }, k => (k.moi ? 'Đã thêm ' + k.moi + ' món' : 'Các món này đã có trong danh sách'));
}
const sdDonGia = (sl, kd) => (sl > 0 && kd > 0 ? h`Đơn giá <b>${so(kd / sl)} kim</b>${sl > 1 && h` <span>(${so(kd)} : ${so(sl)})</span>`}` : 'Nhập số lượng và khởi điểm, app tự tính đơn giá.');
document.addEventListener('input', e => { const f = e.target.form, o = $('#vpdg'); if (o && f && f.contains(o)) o.innerHTML = out(sdDonGia(sdOSo(f.sl.value), soNhap(f.gia.value))); });
document.addEventListener('focusin', e => { if (e.target.closest('.vp3')) e.target.select(); });
async function sdVpSua(v) {
  const g = SD.d.gia.find(x => x.ten === v); if (!g) return; await dgDong();
  const r = await hoi('Sửa vật phẩm', h`<label class="f">Tên<input name="ten" maxlength="60" required data-nf value="${g.ten}"></label><div class="vp3"><label class="f">Số lượng<input name="sl" inputmode="numeric" autocomplete="off" value="${so(g.sl || 1)}"></label><label class="f">Khởi điểm<input name="gia" inputmode="decimal" autocomplete="off" data-nf value="${g.kd ? so(g.kd * (g.sl || 1)) : ''}"></label><label class="f">Bước giá<input name="b" inputmode="decimal" autocomplete="off" data-nf placeholder="Tự tính" value="${g.b ? so(g.b * (g.sl || 1)) : ''}"></label></div><p class="vpdg" id="vpdg" role="status">${sdDonGia(g.sl || 1, g.kd * (g.sl || 1))}</p><label class="f">Tiền vào hoạt động<select name="n" data-nf><option value="">Chọn sau</option>${SD.d.nguon.map(n => h`<option value="${n.ma}" ${n.ma === g.n ? 'selected' : ''}>${n.ten}</option>`)}</select></label><button class="btn wide do" value="xoa" formnovalidate>Bỏ khỏi danh sách</button>`, 'Lưu');
  if (!r) return sdVatPham(); if (r._nut === 'xoa') return sdVpLuu({ xoa: g.ten }, 'Đã bỏ ' + g.ten);
  await sdVpLuu({ sua: { cu: g.ten, ten: r.ten, sl: sdOSo(r.sl) || 1, gia: r.gia.trim() ? soNhap(r.gia) : '', b: r.b.trim() ? soNhap(r.b) : '', n: r.n } }, 'Đã lưu ' + r.ten.trim());
}
