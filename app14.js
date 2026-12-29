/* Sàn đấu: người chơi tự trả giá trên web, hết giờ thì khoá, Thư ký xác nhận thì vào Khoản thu. Kiểu dáng: san.css. Máy chủ: functions/san_dau.js.
   Nạp trước app1.js nên chỉ khai báo. Luật giá ở đây chỉ để báo sớm, máy chủ luôn kiểm tra lại. */

/* ----- dùng chung ----- */
let sdLech = 0; // giờ máy chủ trừ giờ máy này
const sdNay = () => Date.now() + sdLech, sdDang = m => !m.x && m.het > sdNay(), sdHai = n => String(n).padStart(2, '0'), sdVN = t => new Date(t + 252e5).toISOString();
const sdGio = t => sdVN(t).slice(11, 16), sdGiay = t => sdVN(t).slice(11, 19), sdNgay = t => (sdVN(t).slice(0, 10) === homNay() ? '' : ' ' + ngan(sdVN(t).slice(0, 10)));
const sdKe = m => (m.L[0] ? (Math.floor(m.L[0].g / m.b) + 1) * m.b : m.kd), sdGia = m => (m.L[0] ? m.L[0].g : m.kd), sdTen = m => h`${m.ten}${m.sl > 1 ? h` <i>×${so(m.sl)}</i>` : ''}`;
const sdCon = m => { const s = Math.max(0, Math.ceil((m.het - sdNay()) / 1e3)); return s < 600 ? 'Còn ' + sdHai(s / 60 | 0) + ':' + sdHai(s % 60) : 'Chốt ' + sdGio(m.het) + sdNgay(m.het); };
/** Phiên = các món mở cùng một lần. Món cũ chưa có mã phiên thì gom theo giờ chốt. Món trong phiên theo thứ tự lúc mở */
const sdMaP = m => m.p || 't' + m.het.toString(36), sdHetChu = t => { const d = sdVN(t).slice(0, 10); return sdGio(t) + ', ' + thuDai(d) + ' ' + ngan(d); };
function sdPhien(L) {
  const M = new Map(); [...L].sort((a, b) => (a.id < b.id ? -1 : 1)).forEach(m => { const k = sdMaP(m); M.has(k) ? M.get(k).push(m) : M.set(k, [m]); });
  return [...M].map(([p, ds]) => { const dang = ds.some(sdDang); return { p, ds, dang, het: Math.max(...(dang ? ds.filter(sdDang) : ds).map(m => m.het)) }; }).sort((a, b) => b.dang - a.dang || (a.dang ? a.het - b.het : b.het - a.het));
}
const sdDoi = t => { const s = Math.max(0, Math.ceil((t - sdNay()) / 1e3)), n = s / 86400 | 0; return (n ? n + ' ngày ' : '') + sdHai((s / 3600 | 0) % 24) + ':' + sdHai((s / 60 | 0) % 60) + ':' + sdHai(s % 60); };
const sdGap = L => L.some(m => sdDang(m) && m.het - sdNay() < 3e5);
/** Bao lâu hỏi máy chủ 1 lần: sắp chốt 4 giây, đang đấu 20 giây, không có món nào đang đấu thì 1 phút cho đỡ tốn */
const sdNhipHoi = L => (sdGap(L) ? 4e3 : L.some(sdDang) ? 2e4 : 6e4);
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
  document.querySelectorAll('[data-sdh]').forEach(e => { e.textContent = sdDoi(+e.dataset.sdh); });
  document.querySelectorAll('[data-sdhop]').forEach(e => { e.innerHTML = out(sdHop(+e.dataset.sdhop)); });
  document.querySelectorAll('[data-sdc]').forEach(e => { const m = L.find(x => x.id === e.dataset.sdc); if (m && sdDang(m)) { e.textContent = sdCon(m); e.classList.toggle('gap', m.het - sdNay() < 3e5); } });
}

/* ================= NGƯỜI CHƠI ================= */
let SP = null; // { v, list, luc: giờ máy chủ lúc lấy, loc: nhóm đang lọc, mo: món đang mở, go: { id: chữ đang gõ }, chac: giá đang hỏi lại }
const sdLink = () => /^#dau=\w{1,40}(?:\.\w{1,12})?$/.test(location.hash), sdLinkP = () => (location.hash.match(/^#dau=\w{1,40}\.(\w{1,12})$/) || [])[1] || '', sdQ = () => ({ ma: S.maRieng, may: S.mayTam || mayCua({ ma: S.maRieng }) });
const sdMay = () => { let m = nho.doc('vl_md'); if (!m) { m = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); nho.ghi('vl_md', m, true); } return m; };
/** Nút vào sàn trên phiếu lương, chỉ hiện khi có món đang mở hoặc còn phải giao kim */
const sdNut = x => x.san ? h`<button type="button" class="sd-vao" data-a="sdVao"><span><b>Sàn đấu giá</b><small>${[x.san.mo && x.san.mo + ' món đang mở', x.san.no && 'còn giao ' + so(x.san.no) + ' kim'].filter(Boolean).join(', ')}</small></span>${ic('phai', 22, 2.4)}</button>` : '';
async function sdVao() {
  sdDung(); document.title = 'Sàn đấu giá - Điểm Danh Jx1'; hdDon(); SP = { v: null, list: null, p: S.vaoSan ? sdLinkP() : '', mo: '', go: {}, chac: 0 }; scrollTo(0, 0);
  sdKhung(h`<p class="sd-ct giua">Đang tải...</p>`); await sdTai(true);
}
const sdKhung = than => { app.innerHTML = out(gdTet() ? tetVo(true, than) : h`<div class="smon sd"><h1 class="sm-an-chu">Sàn Đấu Giá</h1>${new Raw(SM_MAI.replace('Sổ Lương Bang', 'Sàn Đấu Giá'))}<div class="sm-giay"><div class="sd-ai"><span>Đại Hiệp <b>${S.ca ? S.ca.ingame : ''}</b></span><button type="button" data-a="sdVe">Phiếu lương ${ic('phai', 15, 2.6)}</button></div>${than}</div><div class="sm-mep"></div></div>`); };
const sdO = () => SP && app.querySelector('.smon.sd');
function sdNhan(r) { sdLech = r.nay - Date.now(); SP.luc = r.nay; if (!r.nhu) { SP.v = r.v; SP.list = r.list; } }
async function sdTai(dau) {
  clearTimeout(sdHen); const P = SP; if (!sdO()) return sdDung(); let doi = 2e4;
  try {
    const r = await gui({ action: 'sanNC', ...sdQ(), ...(P.v != null && { v: P.v }) }); if (SP !== P || !sdO()) return;
    if (!r.ok) { sdDung(); return r.code === 'CAN_MK' ? moPhieu({ ma: S.maRieng }, {}) : sdLoi(r.message); }
    const cu = P.v; sdNhan(r); if (dau) { const m = sdNow() && (sdNhomDS('dang')[0] || sdNhomDS('chua')[0]); P.mo = m ? m.id : ''; gdMoi(); }
    if (dau) { sdVeNC(); sdCu = P.list.filter(sdDang).map(m => m.id).join(); clearInterval(sdNhip); sdNhip = setInterval(() => { if (!sdO()) return sdDung(); sdDem(SP.list || [], sdHetGio); }, 1000); } else if (cu !== P.v) sdVa();
    sdKQ();
    doi = sdNhipHoi(P.list);
  } catch (e) { if (SP !== P || !sdO()) return; if (!P.list) return sdLoi(e.message); }
  sdHen = setTimeout(() => (document.hidden ? 0 : sdTai()), doi);
}
/** Có món vừa hết giờ: xếp lại nhóm, vài giây sau lấy bản chốt để báo ai trúng */
function sdHetGio() { SP.loc = ''; sdVeNC(); clearTimeout(sdHen); sdHen = setTimeout(() => (document.hidden ? 0 : sdTai()), 6500); }
/** Phiên đang xem: theo link, không có thì phiên sắp chốt nhất */
function sdNow() { const T = sdPhien(SP.list), x = T.find(y => y.p === SP.p) || T[0]; SP.p = x ? x.p : ''; return x; }
const sdLoi = t => sdKhung(h`<p class="sd-ct giua">${t || 'Chưa mở được sàn đấu'}</p><button type="button" class="kh-nut" data-a="sdVao">Thử lại</button>`);
document.addEventListener('visibilitychange', () => { if (!document.hidden && sdO()) sdTai(); });
const sdLog = m => m.L.length ? h`<ol class="sd-lg">${m.L.map(l => h`<li class="${l.me ? 'toi' : ''}"><span>${l.s}. ${l.t}</span><b>${so(l.g)}</b><time>${sdGiay(l.l)}</time></li>`)}</ol>` : h`<p class="sd-ct">Chưa ai trả giá.</p>`;
const sdLuat = m => !sdDang(m) ? 'Đã chốt ' + sdHetChu(m.het) + '. Khởi điểm ' + so(m.kd) + ' kim.' : 'Khởi điểm ' + so(m.kd) + ', bước giá ' + so(m.b) + sdMot(m) + '. Chốt ' + sdGio(m.het) + sdNgay(m.het) + '.';
/** Dòng trạng thái dưới tên món: [chữ, lớp màu] */
function sdTT(m) {
  const d = m.L[0]; if (!d || m.x === 'TON') return [sdDang(m) ? 'Chưa ai trả giá' : 'Không ai mua', ''];
  if (!sdDang(m)) return d.me ? ['Bạn đã trúng', 'x'] : [d.s + '. ' + d.t, '']; return d.me ? ['Bạn đang dẫn đầu', 'x'] : m.L.some(l => l.me) ? ['Có người vượt giá bạn', 'd'] : [d.s + '. ' + d.t, ''];
}
const sdLuot = m => (m.L.length ? so(m.L.length) + ' lượt trả' : 'Khởi điểm');
const sdDongNC = (m, het) => { const [t, c] = sdTT(m), dang = sdDang(m), mo = SP.mo === m.id, toi = m.L[0] && m.L[0].me; return h`<section class="sd-m" data-sdm="${m.id}"><button type="button" class="sd-d" data-a="sdMo" data-v="${m.id}" aria-expanded="${mo ? 'true' : 'false'}"><b>${sdTen(m)}</b><b class="sd-g">${so(sdGia(m))} kim</b><span class="sd-t ${c}">${t}</span>${dang && m.het !== het ? h`<span data-sdc="${m.id}">${sdCon(m)}</span>` : h`<span class="sd-n">${sdLuot(m)}</span>`}</button>
  ${mo && h`<div class="sd-mo"><div class="sd-log">${sdLog(m)}</div>${dang && gdTet() && h`<div class="sd-nh">${sdNhanhO(m)}</div>`}${dang && h`<div class="sd-rg"><button type="button" data-a="sdBuoc" data-v="-1" data-i="${m.id}" aria-label="Giảm 1 bước">−</button><input id="sdo" data-i="${m.id}" inputmode="numeric" autocomplete="off" enterkeyhint="send" aria-label="Giá muốn trả" value="${SP.go[m.id] || so(sdKe(m))}"><button type="button" data-a="sdBuoc" data-v="1" data-i="${m.id}" aria-label="Tăng 1 bước">+</button><button type="button" class="ra" data-a="sdRa" data-v="${m.id}" ${toi ? 'disabled' : ''}>${toi ? 'Đang dẫn' : 'Trả giá'}</button></div>`}<p class="sd-ct" id="sdbao" role="status">${sdLuat(m)}</p></div>`}</section>`; };
/** 3 mức giá bấm nhanh: giá thấp nhất, thêm 2 bước, thêm 5 bước */
const sdNhanhO = m => { const k = sdKe(m), v = soNhap(SP.go[m.id]) || k; return h`${[0, 2, 5].map(n => h`<button type="button" data-a="sdNhanh" data-v="${k + n * m.b}" data-i="${m.id}" aria-pressed="${v === k + n * m.b ? 'true' : 'false'}">${so(k + n * m.b)}</button>`)}`; };
const sdNhanhVe = m => { const e = $('.sd-nh'); if (e) e.innerHTML = out(sdNhanhO(m)); };
/** 4 nhóm của bộ lọc. Đang đấu, chưa đấu: của phiên đang xem. Đã đấu, hàng tồn: mọi phiên đã chốt trong tuần */
const SD_NHOM = [['dang', 'Đang đấu', 'Chưa có món nào đang có người trả giá.'], ['chua', 'Chưa đấu', 'Món nào cũng đã có người trả giá.'], ['ban', 'Đã đấu', 'Tuần này chưa có món nào đấu xong.'], ['ton', 'Hàng tồn', 'Không có hàng tồn.']];
const sdNhomNC = m => (sdDang(m) ? (m.L.length ? 'dang' : 'chua') : m.L.length && m.x !== 'TON' ? 'ban' : 'ton');
const sdNhomDS = v => SP.list.filter(m => sdNhomNC(m) === v && (!sdDang(m) || sdMaP(m) === SP.p)).sort((a, b) => (sdDang(a) ? sdVuot(b) - sdVuot(a) || (a.id < b.id ? -1 : 1) : b.het - a.het || (a.id < b.id ? -1 : 1)));
const sdVuot = m => sdDang(m) && m.L.some(l => l.me) && !m.L[0].me;
const sdLocO = () => h`${SD_NHOM.map(([k, t]) => h`<button type="button" data-a="sdNhom" data-v="${k}" aria-pressed="${SP.loc === k ? 'true' : 'false'}"><b>${sdNhomDS(k).length}</b>${t}</button>`)}`;
/** Tổng kết các món mình thắng */
function sdTongKet(L) {
  if (!L.length) return ''; const tong = a => a.reduce((t, m) => t + m.L[0].g, 0), con = tong(L.filter(m => m.x !== 'NHAN'));
  return h`<section class="sd-tkb"><h2 class="sd-h">Bạn thắng ${L.length} món</h2><div class="sd-mo sd-tk">${L.map(m => h`<div><span>${sdTen(m)}</span><b>${so(m.L[0].g)}</b><em class="${m.x === 'NHAN' ? 'x' : 'd'}">${m.x === 'NHAN' ? 'Đã giao' : 'Chờ giao'}</em></div>`)}<div class="t"><span>Tổng</span><b>${so(tong(L))}</b><em>kim</em></div>${con ? h`<p>Còn giao Thư ký <b>${so(con)} kim</b></p>` : h`<p class="x">Đã giao đủ kim</p>`}</div></section>`;
}
/** Khung đầu phiên: giờ chốt, đếm ngược, mình đang dẫn đầu mấy món */
function sdDauP(x) {
  const D = x.ds.filter(sdDang), dan = D.filter(m => m.L[0] && m.L[0].me), V = D.filter(sdVuot), vuot = V.length; if (gdTet()) return tetDauP(x, dan, V);
  return h`<div><span><b>${x.dang ? 'Phiên chốt ' : 'Phiên đã chốt '}${sdHetChu(x.het)}</b><small>${so(x.ds.length)} vật phẩm</small></span>${x.dang && h`<span class="ho"><small>Còn lại</small><b data-sdh="${x.het}">${sdDoi(x.het)}</b></span>`}</div>${x.dang && h`<p>${dan.length ? 'Bạn dẫn đầu ' + dan.length + ' món, ' + so(dan.reduce((t, m) => t + m.L[0].g, 0)) + ' kim' : 'Bạn chưa dẫn đầu món nào'}${vuot > 0 && ', bị vượt ' + vuot + ' món'}</p>`}`;
}
function sdVeNC() {
  if (!sdO() || !SP.list) return; const y = scrollY, x = sdNow(), T = sdPhien(SP.list).filter(p => p.dang && p.p !== SP.p), het = x ? x.het : 0;
  if (!SP.loc) SP.loc = (SD_NHOM.find(n => sdNhomDS(n[0]).length) || SD_NHOM[0])[0];
  const thang = SP.list.filter(m => !sdDang(m) && m.L[0] && m.L[0].me && m.x !== 'TON').sort((a, b) => b.het - a.het), L = sdNhomDS(SP.loc); SP.le = false;
  sdKhung(h`${x ? h`<section class="sd-pd" id="sdpd">${sdDauP(x)}</section><div class="sd-loc" role="group" aria-label="Lọc món đấu giá">${sdLocO()}</div>` : gdTet() ? h`<section class="tet-t dau"><strong class="tet-bien">Sàn Đấu Giá</strong><p class="tet-ai">Chưa có phiên đấu nào. Khi có phiên mới, Thư ký sẽ báo trong nhóm.</p></section>` : h`<p class="sd-ct giua">Chưa có phiên đấu nào. Khi có phiên mới, Thư ký sẽ báo trong nhóm.</p>`}
  <div class="sd-ds">${L.map(m => sdDongNC(m, het))}${x && !L.length && h`<p class="sd-ct giua">${SD_NHOM.find(n => n[0] === SP.loc)[2]}</p>`}</div>${sdTongKet(thang)}
  ${T.length > 0 && h`<button type="button" class="sd-pk" data-a="sdPhKhac" aria-expanded="${SP.khac ? 'true' : 'false'}"><span><b>Phiên khác</b><small>${T.length} đang mở</small></span>${ic('phai', 20, 2.4)}</button>${SP.khac && T.map(p => h`<button type="button" class="sd-pk con" data-a="sdPhXem" data-v="${p.p}"><span><b>Phiên chốt ${sdHetChu(p.het)}</b><small>${so(p.ds.length)} vật phẩm</small></span>${ic('phai', 18, 2.4)}</button>`)}`}<div class="tet-cuoi sm-nut">${gdNut()}</div>`); scrollTo(0, y);
}
/** Món đang mở vừa sang nhóm khác (có người trả giá, hết giờ): đi theo món đó, không để nó biến mất trước mắt */
function sdTheo() { const m = SP.list.find(x => x.id === SP.mo); if (m && document.querySelector(`[data-sdm="${m.id}"]`)) SP.loc = sdNhomNC(m); sdVeNC(); }
/** Có lượt mới: đang gõ giá thì chỉ thay chữ tại chỗ, gõ xong mới xếp lại nhóm. Không gõ thì vẽ lại */
function sdVa() {
  const o = $('#sdo'), go = o && document.activeElement === o, dangGo = go && SP.list.find(m => m.id === o.dataset.i);
  if (!dangGo || !sdDang(dangGo)) { if (o && !go && SP.go[o.dataset.i]) { const m = SP.list.find(x => x.id === o.dataset.i); if (m && soNhap(SP.go[m.id]) < sdKe(m)) delete SP.go[m.id]; } return sdTheo(); }
  SP.le = true; const pd = $('#sdpd'), lc = $('.sd-loc'); if (pd) pd.innerHTML = out(sdDauP(sdNow())); if (lc) lc.innerHTML = out(sdLocO()); sdNhanhVe(dangGo);
  SP.list.forEach(m => { const e = document.querySelector(`[data-sdm="${m.id}"]`); if (!e) return; const n = e.querySelector('.sd-n'), [t, c] = sdTT(m), s = e.querySelector('.sd-t'), g = e.querySelector('.sd-log'), r = e.querySelector('.ra'), toi = !!(m.L[0] && m.L[0].me); if (n) n.textContent = sdLuot(m); s.className = 'sd-t ' + c; s.textContent = t; e.querySelector('.sd-g').textContent = so(sdGia(m)) + ' kim'; if (g) g.innerHTML = out(sdLog(m)); if (r && !SP.gui) { r.disabled = toi; r.textContent = toi ? 'Đang dẫn' : 'Trả giá'; } });
}
document.addEventListener('focusout', e => { if (e.target.id !== 'sdo' || !SP || !SP.le) return; setTimeout(() => { if (SP && SP.le && !SP.gui && sdO() && !(document.activeElement && document.activeElement.id === 'sdo')) sdTheo(); }, 250); });
const sdBao = (t, m) => { const e = $('#sdbao'); if (e) { e.textContent = t || sdLuat(m); e.classList.toggle('d', !!t); } };
async function sdRa(id) {
  const m = SP.list.find(x => x.id === id), o = $('#sdo'); if (!m || !o) return; const v = soNhap(o.value), loi = sdXet(m, v); if (loi) return sdBao(loi, m);
  if (v >= sdGia(m) * 2 && m.L.length && SP.chac !== v) { SP.chac = v; return sdBao('Cao gấp ' + so(v / sdGia(m), 1) + ' lần giá hiện tại. Bấm Trả giá lần nữa để trả ' + so(v) + ' kim.', m); }
  SP.chac = 0; const nut = app.querySelector('.sd-rg .ra'); if (nut) { nut.disabled = true; nut.textContent = 'Đang gửi'; } const P = SP; let r; P.gui = true;
  try { r = await gui({ action: 'traGia', ...sdQ(), id, gia: v, d: sdMay() }); } catch (e) { r = { message: e.message }; } P.gui = false;
  if (SP !== P || !sdO()) return; if (r.code === 'CAN_MK') return moPhieu({ ma: S.maRieng }, {}); if (r.list) { sdNhan(r); const moi = SP.list.find(x => x.id === id); if (moi) SP.loc = sdNhomNC(moi); } if (r.ok) delete SP.go[id]; o.blur(); sdVeNC(); // món vừa được trả giá chuyển sang nhóm Đang đấu, đi theo món
  if (r.ok) { bao('Đã trả ' + so(v) + ' kim'); if (navigator.vibrate) navigator.vibrate(30); } else sdBao(r.message || 'Chưa gửi được, thử lại', m);
}
document.addEventListener('input', e => { const o = e.target; if (o.id !== 'sdo' || !SP) return; SP.go[o.dataset.i] = o.value; SP.chac = 0; const m = SP.list.find(x => x.id === o.dataset.i), v = soNhap(o.value); sdBao(o.value && v >= sdKe(m) && v % m.b ? sdXet(m, v) : '', m); sdNhanhVe(m); });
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
  const V = sdDsVP(), n = V.filter(g => g.kd).length;
  return ['Người chơi tự trả giá, hết giờ thì khoá.', h`${dau}<section class="box sd-moi"><h2>Đấu giá</h2><div class="g2"><button type="button" class="btn main" data-a="sdForm">Mở phiên đấu</button><button type="button" class="btn nhat" data-a="sdVatPham">Thêm vật phẩm</button></div><p class="sub">${V.length ? V.length + ' vật phẩm trong danh sách' + (n ? ', ' + n + ' đã có giá' : ', chưa có giá') : 'Lập danh sách vật phẩm để mở phiên nhanh hơn.'}</p></section><div id="sdq" class="sd-q">${sdThan()}</div>`, false, sdSau];
}
const sdConO = () => S.t === 'luong' && S.luongTab === 'daugia' && dgPhan() === 'san' && !!$('#sdq');
function sdSau() {
  sdDung(); sdCu = SD.d.list.filter(sdDang).map(m => m.id).join(); sdNhip = setInterval(() => { if (!sdConO()) return sdDung(); sdDem(SD.d.list, sdVeQT); }, 1000); sdHoi();
  const c = $('.sd-hd'); if (c) c.scrollLeft = SD.cuon || 0;
}
function sdHoi() { clearTimeout(sdHen); sdHen = setTimeout(async () => { if (!sdConO()) return sdDung(); try { if (!document.hidden && await sdLay(1) && sdConO()) sdVeQT(); } catch { /* lần sau thử lại */ } if (sdConO()) sdHoi(); }, sdNhipHoi(SD.d.list)); }
function sdVeQT() { const e = $('#sdq'); if (!e) return; const c = $('.sd-hd'); if (c) SD.cuon = c.scrollLeft; e.innerHTML = out(sdThan()); const m = $('.sd-hd'); if (m) m.scrollLeft = SD.cuon || 0; }
function sdThan() {
  const T = SD.d.list, N = { cho: T.filter(sdCho), dang: T.filter(sdDang).sort((a, b) => a.het - b.het), xong: T.filter(m => m.x).sort((a, b) => b.het - a.het) }; N.cho.sort((a, b) => b.het - a.het);
  const loc = SD.loc || (N.cho.length ? 'cho' : 'dang'), hd = SD.d.nguon.filter(n => N[loc].some(m => m.n === n.ma)); if (SD.n && (loc === 'dang' || !hd.some(n => n.ma === SD.n))) SD.n = '';
  const L = N[loc].filter(m => !SD.n || m.n === SD.n), kim = L.reduce((t, m) => t + (m.L[0] && m.x !== 'TON' ? m.L[0].g : 0), 0), gom = {}; if (loc === 'cho') L.forEach(m => { const k = m.ai.s + '|' + m.ai.t; (gom[k] = gom[k] || []).push(m); });
  const nhieu = Object.values(gom).filter(a => a.length > 1);
  return h`<div class="sd-ghim"><div class="loc" role="group" aria-label="Lọc trạng thái">${[['cho', 'Chờ nhận'], ['dang', 'Đang đấu'], ['xong', 'Đã xong']].map(([k, t]) => h`<button type="button" data-a="sdLoc" data-v="${k}" aria-pressed="${loc === k ? 'true' : 'false'}">${t}${N[k].length > 0 && h` <i class="${k === 'cho' ? 'do' : ''}">${N[k].length}</i>`}</button>`)}</div>
  ${loc !== 'dang' && hd.length > 1 && h`<div class="ch-dg sd-hd" role="group" aria-label="Lọc theo hoạt động"><button type="button" data-a="sdLocHD" data-v="" aria-pressed="${SD.n ? 'false' : 'true'}">Tất cả</button>${hd.map(n => h`<button type="button" class="${lop(n.ma)}" data-a="sdLocHD" data-v="${n.ma}" aria-pressed="${SD.n === n.ma ? 'true' : 'false'}">${n.ten} <b>${N[loc].filter(m => m.n === n.ma).length}</b></button>`)}</div>`}</div>
  ${L.length > 0 && h`<p class="sd-tom">${so(L.length)} món${kim > 0 && h`, <b>${so(kim)} kim</b>`}${!kim ? '' : loc === 'cho' ? ' chờ nhận' : loc === 'dang' ? ' đang trả' : ' đã vào quỹ'}</p>`}
  ${nhieu.length > 0 && h`<section class="ds sd-gom">${nhieu.map(a => h`<div class="row"><span><strong>${a[0].ai.s}. ${a[0].ai.t}</strong><span class="sub">Thắng ${a.length} món, thu <b>${so(a.reduce((t, m) => t + m.L[0].g, 0))} kim</b></span></span><button type="button" class="btn sm main" data-a="sdNhan" data-v="${a.map(m => m.id).join()}">Đã nhận đủ</button></div>`)}</section>`}
  ${loc === 'dang' ? sdPhien(L).map((x, i, T) => sdTheP(x, T.length === 1)) : L.map(m => sdThe(m, loc))}${!L.length && h`<p class="none">${loc === 'cho' ? 'Không có món nào chờ xác nhận.' : loc === 'dang' ? 'Chưa có phiên nào đang đấu.' : 'Tuần này chưa có món nào xong.'}</p>`}`;
}
/** Thẻ 1 phiên đang đấu: bấm mở ra các món, chép link phiên */
function sdTheP(x, mot) {
  const mo = SD.ph == null ? mot : SD.ph === x.p, tra = x.ds.filter(m => m.L[0]), kim = tra.reduce((t, m) => t + m.L[0].g, 0);
  return h`<section class="box sd-ph"><button type="button" class="sd-pn" data-a="sdPh" data-v="${x.p}" aria-expanded="${mo ? 'true' : 'false'}"><span><strong>Phiên chốt ${sdHetChu(x.het)}</strong><span class="sub">${so(x.ds.length)} món, ${tra.length ? tra.length + ' món có người trả, ' + so(kim) + ' kim' : 'chưa ai trả giá'}</span></span>${ic('phai', 20, 2.2)}</button>${mo && x.ds.map(m => sdThe(m, 'dang'))}<button type="button" class="btn nhat" data-a="sdChep" data-v="${x.p}">${ic('chep', 18, 2)}Sao chép link phiên</button></section>`;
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
const sdOSo = v => { const n = soNhap(v); return Number.isInteger(n) && n > 0 ? n : 0; };
const sdMaKhoa = t => khoa(t || ''), sdCuCua = t => { const k = sdMaKhoa(t); return k ? SDF.cu.find(x => sdMaKhoa(x.ten) === k) : null; };
const sdBuocTu = t => [10, 5, 1].find(x => t % x === 0 && t > x) || 1;
/** Giá gợi ý cho n cái = giá 1 cái (lần mở gần nhất hoặc đặt trong danh sách) x n, làm tròn cho chia hết bước giá */
function sdTinh(c, n) { const t = c.kd * n, b = c.b > 0 ? Math.max(1, Math.round(c.b * n)) : sdBuocTu(Math.round(t)); return { b, kd: Math.max(b, Math.round(t / b) * b) }; }
/** Có giá cũ thì tự điền. Thư ký đã tự sửa giá thì giữ nguyên */
function sdDien(d) { const c = sdCuCua(d.ten), n = sdOSo(d.sl); if (c && c.n && !d.n && SD.d.nguon.some(x => x.ma === c.n)) d.n = c.n; if (c && c.kd && n && !d.tay) { const g = sdTinh(c, n); d.b = so(g.b); d.kd = so(g.kd); } return d; }
const sdDongMoi = o => { const d = sdDien({ ten: '', sl: '1', kd: '', b: '10', n: '', tay: false, tb: false, ...o }); if (!d.n) d.n = SDF.n; return d; };
const sdLocal = t => sdVN(t).slice(0, 16), sdTuLocal = v => Date.parse(v + ':00+07:00') || 0;
let SDN = null; // phiên soạn dở, đóng nhầm thì mở lại vẫn còn
function sdForm() {
  const cu = SD.d.gia.map(g => ({ ...g })), N = SDN && SDN.g === S.g ? SDN : null, som = Math.ceil((sdNay() + 18e5) / 3e5) * 3e5; SDN = null;
  const F = SDF = { g: S.g, ds: N ? N.ds : [], cu, het: N && N.het > sdNay() + 6e4 ? N.het : som, lenh: dgMa(), n: '', chon: !N, moi: -1, tim: '' };
  tam('Mở phiên đấu', 'Người chơi thấy ngay sau khi bấm Tạo phiên', h`<div class="sd-f"><div><div class="sdf-g"><label class="f">Ngày<input type="date" id="sdng" value="${sdLocal(F.het).slice(0, 10)}"></label><label class="f">Giờ<input type="time" id="sdgi" value="${sdGio(F.het)}"></label></div><p class="sub" id="sdcau" role="status"></p></div><div><div class="sdf-gh" id="sdgh"><div class="sdf-hg"><span><strong id="sddem"></strong><b id="sdtong"></b></span><button type="button" class="btn nhat" id="sdthem" data-a="sdChonMo"></button><button type="button" class="btn main" id="sdmo" data-a="sdMoSan">Tạo phiên</button></div><p class="bad" id="sdloi" role="alert"></p><div class="sdf-ch" id="sdch"></div><div class="sdf-o sdf-hd"><span>Số lượng</span><span>Khởi điểm</span><span>Bước giá</span></div></div><div class="sdf-b" id="sdds"></div></div></div>`, () => { if (F.ds.length && !F.xong) SDN = F; if (SDF === F) SDF = null; });
  sdVeChon(); sdVeF(); if (N) bao('Đã giữ lại phiên đang soạn');
  goi('xemDauGia', { week: S.x.week.sheet }, 1).then(r => { if (SDF !== F) return; Object.values(r.gia || {}).forEach(g => { const c = cu.find(y => sdMaKhoa(y.ten) === sdMaKhoa(g.ten)); if (c) c.ban = c.ban || g.don; else cu.push({ ten: g.ten, ban: g.don }); }); sdVeNut(); F.ds.forEach((d, i) => sdVeGY(i)); }, () => {});
}
/** Khung chọn vật phẩm nằm trong cụm ghim, đang ở cuối bảng vẫn thêm được */
function sdVeChon() { const F = SDF, e = $('#sdch'), n = $('#sdthem'); n.textContent = F.chon ? 'Đóng' : '+ Thêm'; n.setAttribute('aria-expanded', !!F.chon); F.tim = ''; e.innerHTML = F.chon ? out(h`<span class="timo">${svgTim}<input id="sdvt" autocomplete="off" maxlength="60" placeholder="Tìm hoặc gõ tên vật phẩm" aria-label="Tìm hoặc gõ tên vật phẩm">${nutXoa}</span><div class="sd-vp" id="sdvn"></div>`) : ''; if (F.chon) sdVeNut(); }
function sdVeNut() {
  const F = SDF, e = $('#sdvn'), k = sdMaKhoa(F.tim); if (!e) return; const L = F.cu.filter(c => !k || sdMaKhoa(c.ten).includes(k));
  e.innerHTML = out(h`${L.map(c => h`<button type="button" data-a="sdChonVP" data-v="${F.cu.indexOf(c)}">${c.ten}${c.kd ? h` <b>${so(c.kd)}</b>` : ''}</button>`)}${k && !sdCuCua(F.tim) ? h`<button type="button" class="them" data-a="sdChonVP" data-v="moi">+ Thêm “${F.tim.trim()}”</button>` : ''}${!L.length && !k && h`<p class="sub">Gõ tên món ở trên để thêm. Mở phiên xong app sẽ nhớ.</p>`}`);
}
/** Chỉ hiện khi giá đang gõ khác giá gợi ý, hoặc món chưa có giá mà từng bán tay */
function sdGoiY(d, i) {
  const c = sdCuCua(d.ten), n = sdOSo(d.sl) || 1; if (!c) return ''; if (!c.kd) return c.ban && !sdOSo(d.kd) ? h`<p class="sdf-gy">Lần trước bán tay được ${so(Math.round(c.ban * n))} kim.</p>` : '';
  const m = sdTinh(c, n), don = so(c.kd); if (!d.tay || (so(m.kd) === so(sdOSo(d.kd)) && so(m.b) === so(sdOSo(d.b)))) return '';
  return h`<div class="sd-gyi"><span>Gợi ý <b>${so(m.kd)} kim</b></span><button type="button" class="dung" data-a="sdDungGia" data-v="${i}">Dùng giá này</button><button type="button" class="sd-i" data-a="sdVs" data-v="${i}" aria-expanded="${d.vs ? 'true' : 'false'}" aria-label="Vì sao gợi ý giá này">i</button></div>${d.vs && h`<div class="sd-vs">${c.sl > 0 && h`<div><span>${c.tay ? 'Giá bạn đặt' : 'Lần trước mở'}<small>${c.luc && !c.tay ? ngan(sdVN(c.luc).slice(0, 10)) + ', s' : 'S'}ố lượng ${so(c.sl)}</small></span><b>${so(Math.round(c.kd * c.sl))} kim</b></div>`}<div><span>Đơn giá<small>${c.sl > 0 ? so(Math.round(c.kd * c.sl)) + ' : ' + so(c.sl) : c.tay ? 'Đặt trong danh sách vật phẩm' : 'Theo lần mở trước'}</small></span><b>${don} kim</b></div><div class="kq"><span>Lần này ${so(n)} cái<small>${don} × ${so(n)}${Math.abs(c.kd * n - m.kd) > .5 ? ', làm tròn cho chia hết bước giá ' + so(m.b) : ''}</small></span><b>${so(m.kd)} kim</b></div>${c.ban > 0 && h`<div><span>Lần trước bán được<small>Tính cho ${so(n)} cái</small></span><b>${so(Math.round(c.ban * n))} kim</b></div>`}</div>`}`;
}
const sdVeGY = i => { const e = $('#sdgy' + i); if (e) e.innerHTML = out(sdGoiY(SDF.ds[i], i)); };
const sdLe = d => sdOSo(d.b) > 0 && sdOSo(d.kd) % sdOSo(d.b) !== 0, sdSai = (d, c) => !sdOSo(d[c]) || (c === 'kd' && sdLe(d));
const sdThieu = d => (!sdOSo(d.sl) ? 'Thiếu số lượng' : !sdOSo(d.kd) ? 'Thiếu khởi điểm' : !sdOSo(d.b) ? 'Thiếu bước giá' : sdLe(d) ? 'Khởi điểm phải chia hết cho bước giá' : !d.n ? 'Chọn hoạt động nhận tiền' : '');
const sdLoiGio = () => (!SDF.het ? 'Chọn đủ ngày và giờ' : SDF.het < sdNay() + 3e4 ? 'Giờ chốt phải sau lúc này' : SDF.het > sdNay() + 14 * 864e5 ? 'Giờ chốt không quá 14 ngày' : '');
function sdVeF() {
  const F = SDF, N = SD.d.nguon, o = (d, i, c, t) => h`<label class="${c === 'sl' ? '' : 'k'}"><input data-sdf="${i}" data-c="${c}" inputmode="numeric" autocomplete="off" aria-label="${t} ${d.ten}" value="${d[c]}">${c !== 'sl' && h`<span>kim</span>`}</label>`;
  $('#sdds').innerHTML = out(F.ds.length ? h`${F.ds.map((d, i) => h`<section class="${i === F.moi ? 'moi' : ''}" data-sdr="${i}"><div class="sdf-n"><strong>${d.ten}</strong><select class="nh ${d.n ? lop(d.n) : 'sai'}" data-sdf="${i}" data-c="n" data-nf aria-label="Hoạt động nhận tiền của ${d.ten}"><option value="">Chọn</option>${N.map(n => h`<option value="${n.ma}" ${n.ma === d.n ? 'selected' : ''}>${n.ten}</option>`)}</select><button type="button" data-a="sdBoDong" data-v="${i}" aria-label="Xoá ${d.ten}">${ic('xoa', 20, 1.9)}</button></div><div class="sdf-o">${o(d, i, 'sl', 'Số lượng')}${o(d, i, 'kd', 'Khởi điểm')}${o(d, i, 'b', 'Bước giá')}</div><p class="bad" data-sde="${i}"></p><div id="sdgy${i}">${sdGoiY(d, i)}</div></section>`)}` : h`<p class="none">Chọn vật phẩm ở trên để thêm vào phiên.</p>`); sdSoat();
}
function sdSoat() {
  const F = SDF, g = sdLoiGio(), c = $('#sdcau'); c.textContent = g || 'Phiên chốt ' + sdHetChu(F.het); c.classList.toggle('bad', !!g);
  F.ds.forEach((d, i) => { document.querySelector(`[data-sde="${i}"]`).textContent = sdThieu(d); document.querySelectorAll(`input[data-sdf="${i}"]`).forEach(o => o.classList.toggle('sai', sdSai(d, o.dataset.c))); });
  $('#sddem').textContent = F.ds.length + ' vật phẩm'; $('#sdtong').textContent = so(F.ds.reduce((t, d) => t + sdOSo(d.kd), 0)) + ' kim'; $('#sdloi').textContent = '';
}
/** Cuộn tới 1 dòng, nằm ngay dưới cụm ghim */
function sdToi(i) { const e = document.querySelector(`[data-sdr="${i}"]`), g = $('#sdgh'); if (e) dlg.scrollTo({ top: dlg.scrollTop + e.getBoundingClientRect().top - dlg.getBoundingClientRect().top - g.offsetHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
document.addEventListener('input', e => {
  const o = e.target, F = SDF; if (!F) return; if (o.id === 'sdvt') { F.tim = o.value; return sdVeNut(); } if (o.id === 'sdng' || o.id === 'sdgi') { F.het = $('#sdng').value && $('#sdgi').value ? sdTuLocal($('#sdng').value + 'T' + $('#sdgi').value) : 0; return sdSoat(); }
  const i = o.dataset.sdf, c = o.dataset.c; if (i == null) return; const d = F.ds[i]; d[c] = o.value;
  if (c === 'n') { F.n = o.value; o.className = 'nh ' + (o.value ? lop(o.value) : 'sai'); } else if (c === 'sl') sdDien(d); else { d.tay = true; if (c === 'b') d.tb = true; else if (!d.tb && sdOSo(d.kd)) d.b = so(sdBuocTu(sdOSo(d.kd))); }
  ['kd', 'b'].forEach(k => { const p = document.querySelector(`[data-sdf="${i}"][data-c="${k}"]`); if (p !== o && p.value !== d[k]) p.value = d[k]; }); sdVeGY(+i); sdSoat();
});
document.addEventListener('focusin', e => { if (SDF && e.target.tagName === 'INPUT' && e.target.dataset.sdf) e.target.select(); });
async function sdMoSan() {
  const F = SDF, nut = $('#sdmo'); if (!F || nut.disabled) return; if (!F.ds.length) { $('#sdloi').textContent = 'Thêm ít nhất 1 vật phẩm.'; return; } if (sdLoiGio()) { sdSoat(); dlg.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const i = F.ds.findIndex(sdThieu); if (i >= 0) { if (F.chon) { F.chon = false; sdVeChon(); } const o = document.querySelector(`input.sai[data-sdf="${i}"]`) || document.querySelector(`select[data-sdf="${i}"]`); o.focus({ preventScroll: true }); sdToi(i); $('#sdloi').textContent = F.ds[i].ten + ': ' + sdThieu(F.ds[i]).toLowerCase() + '.'; return; }
  nut.disabled = true; nut.textContent = 'Đang tạo'; let r; try { r = await goi('moSan', { het: F.het, ds: F.ds.map(d => ({ ten: d.ten, sl: sdOSo(d.sl), kd: sdOSo(d.kd), b: sdOSo(d.b), n: d.n })), maLenh: F.lenh }, 1); } catch (e) { if (SDF === F) { $('#sdloi').textContent = e.message; nut.disabled = false; nut.textContent = 'Thử lại'; } return; }
  F.xong = true; SDN = null; if (SDF === F) await dgDong(); SD.loc = 'dang'; SD.n = ''; SD.ph = r.p; await sdLay(1); if (sdConO()) await ve(); sdChep(r.p);
}
/** Tin mời của 1 phiên, xem trước rồi mới chép. Link chỉ mở đúng phiên đó */
const sdLinkCua = p => location.origin + location.pathname + '#dau=' + S.g + '.' + p;
const sdTinP = x => 'ĐẤU GIÁ BANG ' + tenBang().replace(/^bang\s+/i, '').toUpperCase() + '\nChốt ' + sdHetChu(x.het) + '\n\n' + x.ds.map((m, i) => (i + 1) + '. ' + m.ten + (m.sl > 1 ? ' x' + so(m.sl) : '') + '\n    ' + (m.L[0] ? 'Đang ' : 'Khởi điểm ') + so(sdGia(m)) + ' kim, bước giá ' + so(m.b) + ' kim').join('\n') + '\n\nBấm link để trả giá:\n' + sdLinkCua(x.p);
function sdChep(p) {
  const x = sdPhien(SD.d.list.filter(sdDang)).find(y => y.p === p); if (!x) return bao('Phiên này đã chốt');
  tam('Gửi phiên đấu', 'Xem trước tin, dán vào Zalo hoặc Discord', h`<div class="sd-tin">${sdTinP(x)}</div><button type="button" class="btn main big" data-a="chep" data-v="${sdTinP(x)}">${ic('chep', 20, 2)}Sao chép tin và link</button><button type="button" class="btn wide nhat" data-a="chep" data-v="${sdLinkCua(p)}">Chỉ sao chép link</button>`);
}
Object.assign(CB_A, {
  sdVao, sdVe: () => { sdDung(); SP = null; S.vaoSan = false; scrollTo(0, 0); return moPhieu({ ma: S.maRieng }, { may: S.mayTam }); }, sdMo: v => { SP.mo = SP.mo === v ? '' : v; SP.chac = 0; sdVeNC(); }, sdRa,
  sdBuoc: (v, d) => { const m = SP.list.find(x => x.id === d.i), o = $('#sdo'), n = soNhap(o.value) || sdKe(m), k = Math.max(sdKe(m), n % m.b ? (v > 0 ? Math.ceil(n / m.b) : Math.floor(n / m.b)) * m.b : n + v * m.b); o.value = SP.go[m.id] = so(k); SP.chac = 0; sdBao('', m); sdNhanhVe(m); },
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
  sdPhKhac: () => { SP.khac = !SP.khac; sdVeNC(); }, sdPhXem: v => { SP.p = v; SP.loc = ''; SP.khac = false; SP.chac = 0; const m = sdNow() && (sdNhomDS('dang')[0] || sdNhomDS('chua')[0]); SP.mo = m ? m.id : ''; sdVeNC(); scrollTo(0, 0); }, sdPh: (v, d, b) => { SD.ph = b.getAttribute('aria-expanded') === 'true' ? '' : v; SD.mo = SD.xoa = ''; sdVeQT(); },
  sdForm, sdMoSan, sdChonMo: () => { SDF.chon = !SDF.chon; sdVeChon(); if (SDF.chon) $('#sdvt').focus({ preventScroll: true }); },
  sdChonVP: v => { const F = SDF; F.ds.unshift(sdDongMoi({ ten: v === 'moi' ? F.tim.trim() : F.cu[v].ten })); F.moi = 0; F.chon = false; sdVeChon(); sdVeF(); const o = document.querySelector('[data-sdf="0"][data-c=sl]'); o.focus({ preventScroll: true }); o.select(); sdToi(0); },
  sdBoDong: v => { SDF.ds.splice(+v, 1); SDF.moi = -1; sdVeF(); }, sdDungGia: v => { const d = SDF.ds[v]; d.tay = d.tb = d.vs = false; sdDien(d); sdVeF(); }, sdVs: v => { const d = SDF.ds[v]; d.vs = !d.vs; sdVeGY(+v); },
  sdVatPham, sdVpThem, sdVpSua, sdVpXem: () => { VPS.het = !VPS.het; sdVpVe(); }
});
/** Đổi bộ lọc khi đang cuộn sâu: kéo danh sách về ngay dưới thanh lọc */
function sdLen() { const q = $('#sdq'); if (q && q.getBoundingClientRect().top < 0) scrollTo(0, scrollY + q.getBoundingClientRect().top); }

/* ----- danh sách vật phẩm đấu giá của bang: tên, giá 1 cái, hoạt động nhận tiền ----- */
const VPS = { q: '', het: false }, sdDsVP = () => SD.d.gia.filter(g => g.ds), sdTenHD = n => (SD.d.nguon.find(x => x.ma === n) || {}).ten || '';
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
