'use strict';
function bao(t) { const m = $('#msg'); m.innerHTML = out(h`<div class="toast">${t}</div>`); try { m.popover = 'manual'; if (m.matches(':popover-open')) m.hidePopover(); m.showPopover(); } catch { /* máy cũ: vẫn hiện, có thể nằm dưới hộp thoại */ } clearTimeout(tm); tm = setTimeout(() => { m.innerHTML = ''; try { m.hidePopover(); } catch { /* bỏ qua */ } }, 4500); }
function tip(tieu, than) { const m = $('#info'); m.innerHTML = out(h`<header><h3>${tieu}</h3><button type="button" class="tron" popovertarget="info" popovertargetaction="hide" aria-label="Đóng">${ic('dong', 20, 2.2)}</button></header>${than}`); try { if (m.matches(':popover-open')) m.hidePopover(); m.showPopover(); } catch { /* máy cũ */ } }
function xoaNho() { dem = new Map(); doi++; try { localStorage.removeItem('vl_dem'); sessionStorage.removeItem('vl_dem'); } catch { /* bỏ qua */ } }
function napNho() { try { const o = JSON.parse(khoDem().getItem('vl_dem') || '{}'); if (o.u === S.user && o.url === S.url) dem = new Map(o.ds.map(x => [x[0], { s: x[1], t: 0 }])); } catch { /* chưa có */ } }
function ghiNho() { clearTimeout(hen); hen = setTimeout(() => { try { khoDem().setItem('vl_dem', JSON.stringify({ u: S.user, url: S.url, ds: [...dem].filter(x => NHO.includes(JSON.parse(x[0]).action)).slice(-12).map(x => [x[0], x[1].s]) })); } catch { /* đầy bộ nhớ thì thôi */ } }, 400); }
async function gui(q) {
  let r; try { r = await fetch(S.url, { method: 'POST', body: JSON.stringify({ ...q, user: S.user, key: S.key }) }); } catch { throw new Error('Không kết nối được. Kiểm tra mạng hoặc link hệ thống.'); }
  let j; try { j = JSON.parse(await r.text()); } catch { throw new Error('Link hệ thống trả về nội dung lạ. Kiểm tra Apps Script đã triển khai với quyền "Bất kỳ ai".'); }
  if (j.code === 'SAI_DANG_NHAP') { xoaNho(); if (S.me) { S.me = null; ve(); } throw new Error('Sai tên đăng nhập hoặc khóa, hoặc tài khoản đã bị khóa.'); }
  return j;
}
function soat(j) {
  if (j.code === 'KHONG_CO_QUYEN') throw new Error('Tài khoản của bạn không có quyền làm việc này.');
  if (j.code === 'KHONG_CO_LENH') throw new Error('Code.gs đang là bản cũ. Dán bản mới rồi triển khai lại.');
  if (!j.ok && j.code === 'LOI') throw new Error(j.message); return j;
}
async function taiLai(k) { const d0 = doi, j = soat(await docChung(JSON.parse(k))), s = JSON.stringify(j), cu = dem.get(k); if (d0 === doi) { dem.delete(k); dem.set(k, { s, t: Date.now() }); ghiNho(); } return { s, khac: !cu || cu.s !== s }; }
async function goi(action, q = {}, im) {
  const day = { guild: S.g, ...q, action };
  if (DOC.includes(action)) {
    const k = JSON.stringify(day), c = dem.get(k);
    if (c) { if (Date.now() - c.t > TUOI && !c.dang) { c.dang = 1; taiLai(k).then(r => { if (!r.khac) return; if (action === 'toi') { const t = JSON.parse(r.s); S.me = t.user; S.bang = t.bang; if (!S.bang.some(b => b.id === S.g)) return vao(); } if (action !== 'nhacViec') lamMoi(); }, () => { c.dang = 0; }); } return JSON.parse(c.s); }
    if (!im && !dang++) document.body.append(bz); try { return JSON.parse((await taiLai(k)).s); } finally { if (!im && !--dang) bz.remove(); }
  }
  if (!im && !dang++) document.body.append(bz);
  try { const j = soat(await gui(day)); if (!CHI_DOC.includes(action) && q.xacNhan !== false) xoaNho(); return j; } finally { if (!im && !--dang) bz.remove(); }
}
function hoi(tieu, than, nut = 'Lưu', loai = 'main', giua = false) {
  return new Promise(ok => {
    const T = out(than), tren = nut && /<(input(?! type="(checkbox|radio|hidden))|textarea|select)/.test(T); // có ô gõ chữ: nút Lưu nằm trên để bàn phím không che
    dlg.classList.toggle('giua', !!giua);
    dlg.innerHTML = out(tren ? h`<form method="dialog"><header class="hdt"><button class="btn chu" type="button" data-a="dong">Hủy</button><h2>${tieu}</h2><button class="btn sm ${loai}" value="ok">${nut}</button></header>${new Raw(T)}</form>`
      : h`<form method="dialog"><h2 style="font-size:22px;line-height:1.25;font-weight:800">${tieu}</h2>${new Raw(T)}<div class="${nut ? 'g2' : ''}" style="display:grid"><button class="btn" type="button" data-a="dong">${nut ? 'Hủy' : 'Đóng'}</button>${nut && h`<button class="btn ${loai}" value="ok">${nut}</button>`}</div></form>`);
    const f = dlg.querySelector('form'); let kq = null;
    f.onsubmit = e => { if (e.submitter && e.submitter.value) kq = { ...Object.fromEntries(new FormData(f)), _nut: e.submitter.value }; };
    dlg.onclose = () => { dlg.onclose = null; dlg.innerHTML = ''; dlg.classList.remove('giua'); ok(kq); }; dlg.showModal();
    if (tren) { const o1 = f.querySelector('input:not([data-nf]), textarea:not([data-nf]), select:not([data-nf])'); if (o1) o1.focus({ preventScroll: true }); }
  });
}
function tam(tieu, phu, than, khiDong) {
  dlg.innerHTML = out(h`<div class="tam"><header><div><h2 tabindex="-1" autofocus>${tieu}</h2><p class="sub" style="font-size:15px">${phu}</p></div><button class="tron" data-a="dong" aria-label="Đóng">${ic('dong', 22, 2.2)}</button></header>${than}</div>`);
  dlg.onclose = () => { dlg.onclose = null; dlg.innerHTML = ''; if (khiDong) khiDong(); }; if (!dlg.open) dlg.showModal();
}
function khung(t, phu, than, full, hd) {
  const muc = [['cham', 'Chấm công'], ['luong', 'Lương'], ['tv', 'Bang'], ['botzalo', 'Zalo Bot'], ['caidat', 'Cài đặt']].filter(m => co(MH[m[0]][1])), on = CHA[CHA[t]] || CHA[t] || t, n = S.viec.length, d = choDuyet(), con = t in CHA;
  const nav = z => muc.map(m => h`<a href="#${m[0]}" class="${on === m[0] ? 'on' : ''}" ${on === m[0] ? new Raw('aria-current="page"') : ''}>${ic(m[0], z, on === m[0] ? 2.3 : 1.8)}${m[1]}${m[0] === 'cham' && d > 0 && h`<i>${d}</i>`}</a>`);
  app.innerHTML = out(h`<div class="app p-${t} ${full ? 'rong' : ''}"><nav class="side" aria-label="Menu"><b>Điểm Danh Jx1</b>${nav(22)}</nav>
  <header class="top"><span class="gsb"><select class="gs" id="gs" aria-label="Chọn bang">${S.bang.map(b => h`<option value="${b.id}" ${b.id === S.g ? 'selected' : ''}>${b.ten}</option>`)}</select>${ic('xuong', 18, 2.2)}</span>
  <span><a class="tron" href="#huongdan" aria-label="Hướng dẫn sử dụng" id="nhd">?</a><a class="tron" href="#viec" aria-label="Việc cần làm, ${n} việc" id="nch">${ic('chuong', 22)}${n > 0 && h`<i>${n}</i>`}</a></span></header>
  <main><div class="tt">${con && h`<a href="#${CHA[t] || (co('CHAM_CONG') ? 'cham' : 'luong')}" aria-label="Quay lại">${ic('trai', 26, 2.3)}</a>`}<div><h1>${MH[t][0]}</h1><p id="phu">${phu}</p></div></div>${than}</main>${hd && h`<div class="hd">${hd}</div>`}<nav class="nav" aria-label="Menu chính">${nav(24)}</nav></div>`);
  document.title = (n ? '(' + n + ') ' : '') + 'Điểm Danh Jx1';
}
function lamMoi() {
  const a = document.activeElement; if (dlg.open || S.files.length || soNB() || $('.chi') || (a && a.closest('main') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
  const y = scrollY, mo = [...document.querySelectorAll('main details[open] summary')].map(e => e.textContent); ve().then(() => { document.querySelectorAll('main summary').forEach(e => { if (mo.includes(e.textContent)) e.parentNode.open = true; }); scrollTo(0, y); });
}
async function ve() {
  if (!S.me) return veLogin();
  const t = trang(), l = ++luot, cho = !app.querySelector('.app') || S.t !== t ? setTimeout(() => { if (l === luot) khung(t, 'Đang tải...', XUONG); }, app.querySelector('.app') ? 90 : 0) : 0; S.t = t; // có sẵn dữ liệu thì đổi trang ngay, không nháy
  try { const v = await MH[t][2](); clearTimeout(cho); if (l !== luot || !S.me) return; khung(t, v[0], v[1], v[2], v[4]); if (v[3]) v[3](); if (t === 'cham' && !S.x.daChot) chiDan(); }
  catch (e) { clearTimeout(cho); if (l === luot && S.me) khung(t, 'Chưa tải được', h`<div class="alert"><p>${e.message}</p><button class="btn" data-a="lai">Tải lại</button></div>`); }
}
async function chuong() {
  if (!S.me) return; try {
    const r = await goi('nhacViec', {}, 1); S.viec = r.list || []; const n = S.viec.length, d = choDuyet(), dat = (e, k) => { if (!e) return; e.querySelector('i')?.remove(); if (k) e.insertAdjacentHTML('beforeend', out(h`<i>${k}</i>`)); };
    dat($('#nch'), n); document.querySelectorAll('a[href="#cham"]').forEach(a => { if (a.closest('nav')) dat(a, d); }); if (S.t === 'viec') ve(); if (!ART && navigator.setAppBadge) n ? navigator.setAppBadge(n) : navigator.clearAppBadge();
  } catch { /* lần sau thử lại */ }
}
function veLogin(loi) {
  document.title = 'Điểm Danh Jx1';
  app.innerHTML = out(h`<div class="login"><form id="fl"><h1>Điểm Danh Jx1</h1>${loi && h`<p class="bad" role="alert">${loi}</p>`}${!API_URL && o('url', 'Link hệ thống (chỉ nhập 1 lần)', S.url, 'type="url" required placeholder="https://script.google.com/macros/s/.../exec"')}
  ${o('user', 'Tên đăng nhập', S.user, 'required autocomplete="username" autocapitalize="none"')}${o('key', 'Mật khẩu', '', 'required type="password" autocomplete="current-password"')}
  <label style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="nho" checked>Nhớ trên máy này</label><button class="btn main big">Đăng nhập</button><p class="sub">Quên mật khẩu thì nhờ tài khoản chủ đặt lại.</p>
  <button class="btn chu" type="button" data-a="doiVaiTro">Không phải bạn? Chọn lại vai trò</button></form></div>`);
  $('#fl').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (!API_URL) { S.url = f.url.trim(); if (!/^https:\/\/script\.google\.com\/|^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(S.url)) return veLogin('Link hệ thống phải bắt đầu bằng https://script.google.com/'); }
    S.user = f.user.trim().toLowerCase(); S.key = f.key.trim(); await vao(!!f.nho); };
}

function veBanLaAi() {
  document.title = 'Điểm Danh Jx1';
  app.innerHTML = out(h`<div class="login"><div class="sheet gate"><h1>Bạn là ai?</h1><p class="sub">Chào mừng bạn đến <b>Điểm Danh Jx1</b>, được phát triển bởi <b>AnhLongDay</b>.</p><p class="sub">Chọn đúng vai trò để vào giao diện phù hợp.</p>
  <button class="role-card" type="button" data-a="chonVaiTro" data-v="admin">${ic('caidat', 24, 2)}<div><strong>Quản trị Bang</strong><span>Chấm công, duyệt, lương, cài đặt...</span></div>${ic('phai', 20, 2.2)}</button>
  <button class="role-card" type="button" data-a="chonVaiTro" data-v="player">${ic('tv', 24, 2)}<div><strong>Người trong Bang</strong><span>Xem công, lương...</span></div>${ic('phai', 20, 2.2)}</button>
  </div></div>`);
}
function veNhapMa(loi) {
  document.title = 'Điểm Danh Jx1';
  app.innerHTML = out(h`<div class="login"><div class="sheet gate"><h1>Xem lương &amp; Bảng công</h1>
  <form id="fm" style="width:100%">${o('ma', 'Mã của bạn', '', 'required placeholder="vd: 12_quochung_langtu_014" style="font-family:ui-monospace,monospace;font-size:14.5px"')}
  ${loi && h`<p class="bad" role="alert">${loi}</p>`}
  <button class="btn main big" style="margin-top:10px;width:100%">Xem của tôi</button></form>
  <button class="btn chu" type="button" data-a="veTimMa" style="margin-top:8px">Không nhớ mã? Tìm ngay</button>
  <button class="btn chu" type="button" data-a="doiVaiTro">Không phải bạn? Chọn lại vai trò</button></div></div>`);
  $('#fm').onsubmit = async e => { e.preventDefault(); const ma = new FormData(e.target).get('ma').trim(); if (ma) await vaoCaNhan(ma, true); };
}
async function vaoCaNhan(ma, luu) {
  let r; try { r = await gui({ action: 'xemMa', ma }); } catch (e) { return veNhapMa(e.message); }
  if (!r.ok) return veNhapMa('Mã không đúng. Liên hệ thư ký bang để được cấp lại mã.');
  S.ca = r; S.maRieng = ma; S.caDoi = 0; if (luu) { nho.ghi('vl_vt', 'player', true); nho.ghi('vl_ma', ma, true); }
  vePersonal();
}
async function veTimMa(loi) {
  document.title = 'Điểm Danh Jx1';
  if (!S.dsBangCK) { try { S.dsBangCK = (await gui({ action: 'dsBangCongKhai' })).list || []; } catch { S.dsBangCK = []; } }
  app.innerHTML = out(h`<div class="login"><div class="sheet gate" style="text-align:left;align-items:stretch"><h1 class="tac">Tìm mã của bạn</h1><p class="sub tac">Trả lời câu hỏi để được cấp mã</p>
  <form id="ftm" style="width:100%;display:flex;flex-direction:column;gap:16px">${o('stt', 'STT của bạn trong Bang là số mấy?', '', 'required type="number" min="1"')}${o('ingame', 'Tên ingame của bạn là gì?', '', 'required')}
  <label class="f">Bạn ở Bang nào?<select name="bang" required><option value="">— Chọn Bang —</option>${S.dsBangCK.map(b => h`<option value="${b.id}">${b.ten}</option>`)}</select></label>${loi && h`<p class="bad" role="alert">${loi}</p>`}<button class="btn main big">Tìm mã</button></form>
  <button class="btn chu" type="button" data-a="doiVaiTro">Không phải bạn? Chọn lại vai trò</button></div></div>`);
  $('#ftm').onsubmit = async e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), guild = f.bang, stt = Number(f.stt), ingame = (f.ingame || '').trim();
    if (!guild) return veTimMa('Chọn Bang của bạn.');
    let r; try { r = await gui({ action: 'timMaTuDong', guild, stt, ingame }); } catch (e2) { return veTimMa(e2.message); }
    if (!r.ok) return veTimMa('Không khớp STT/tên/Bang, kiểm tra lại hoặc hỏi thư ký bang.');
    veKetQuaTimMa(r);
  };
}
function veKetQuaTimMa(r) {
  document.title = 'Điểm Danh Jx1';
  app.innerHTML = out(h`<div class="login"><div class="sheet gate" style="align-items:stretch"><h1 class="tac">Kết quả</h1>
  <div class="card" style="align-items:center;text-align:center"><span class="sub">Mã của bạn là:</span><strong style="font-family:ui-monospace,monospace;font-size:15px;word-break:break-all">${r.ma}</strong><span class="sub">Lưu lại ngay để lần sau truy cập</span></div>
  <button class="btn main big" type="button" data-a="dungMaTimDuoc" data-v="${r.ma}">Xem Ngay</button><button class="btn chu" type="button" data-a="doiVaiTro">Không phải bạn? Chọn lại vai trò</button></div></div>`);
}
async function doiTuanCaNhan(d) {
  const doi = S.caDoi + d; let r; try { r = await gui({ action: 'xemMa', ma: S.maRieng, doi }); } catch (e) { return bao(e.message); }
  if (!r.ok) return bao('Không tải được');
  S.caDoi = doi; S.ca = r; vePersonal();
}
function vePersonal() {
  const x = S.ca; document.title = 'Lương của tôi - Điểm Danh Jx1';
  const tat = (x.ingame || '').trim().split(/\s+/).map(w => w[0]).join('').slice(-2).toUpperCase();
  const hd = x.hoatDong || [], td = hd.filter(d => d.co).length, tt = hd.length, deg0 = tt ? td / tt * 360 : 0;
  const nk = ngayTuanHD(hd, thu(homNay()));
  let streak = 0; for (const g of nk) { if (g.st === 'full') streak++; else if (g.st === 'none' && !streak) continue; else break; }
  const nd = nhomTheoLoai(hd), greet = loiChao(x.ingame);
  app.innerHTML = out(h`<div class="ph">
  <div class="hero">${streak >= 2 ? h`<div class="streakbadge">🔥 ${streak} ngày liền</div>` : ''}<div class="hero-top"><div class="avatar" style="background:rgba(255,255,255,.22);color:inherit">${tat}</div><div class="who"><strong>${x.ingame}</strong><span>${x.bang} · STT ${x.stt}${x.roiBang ? ' · đã rời bang' : ''}</span></div></div><p class="hero-greet">${greet}</p></div>
  <div class="card"><div class="weekbar"><button type="button" data-a="tuanCaNhan" data-v="-1" aria-label="Tuần trước">${ic('trai', 18, 2.2)}</button><strong>Tuần ${ngan(x.week.start)} đến ${ngan(x.week.end)}</strong><button type="button" data-a="tuanCaNhan" data-v="1" aria-label="Tuần sau">${ic('phai', 18, 2.2)}</button></div>
  <div class="ring-row"><div class="ring" style="background:conic-gradient(var(--ok) 0deg ${deg0}deg, var(--l) ${deg0}deg 360deg)"><b>${td}/${tt}</b><span>tổng công</span></div><div class="ring-info"><span class="lbl">Tiến độ điểm danh tuần này</span><div class="weekpills">${nk.map(g => h`<div class="wp ${g.st} ${g.today ? 'today' : ''}" title="${tThu(g.t)}"></div>`)}</div></div></div>
  </div>
  <div class="card"><h3 class="sub">Lương tuần này (tạm tính)</h3><div class="big-num">${so(x.luong)} <small>kim</small></div>
  <div class="meta-line sub">${x.heSo != null ? 'Hệ số ' + so(x.heSo) + ' · ' : ''}${x.congGoc} công</div>
  ${congThucHtml(x)}
  </div>
  <div class="card"><h3 class="sub">Thống kê theo hoạt động</h3>${tileGridHtml(nd)}
  </div>
  <button class="btn chu wide" type="button" data-a="doiVaiTro">Không phải bạn? Đổi mã khác</button>
  </div>`);
}

async function vao(lau) {
  if (lau !== undefined) xoaNho(); else napNho(); // đăng nhập mới thì bỏ dữ liệu của người trước
  try { const r = await goi('toi'); if (!r.bang.length) throw new Error('Tài khoản chưa được cấp quyền vào bang nào.'); S.me = r.user; S.bang = r.bang;
    if (lau !== undefined) { ['vl_url', 'vl_user', 'vl_key'].forEach(nho.xoa); nho.ghi('vl_url', S.url, true); nho.ghi('vl_user', S.user, true); nho.ghi('vl_key', S.key, lau); }
    const g = nho.doc('vl_g'); S.g = S.bang.some(b => b.id === g) ? g : S.bang[0].id; S.ngay = homNay(); ve(); chuong(); tienDoc();
  } catch (e) { S.me = null; veLogin(e.message); }
}
function hoatDong(x, d) {
  return x.events.filter(e => +e.Thu === thu(d)).map(e => { const i = x.cot.indexOf(e.Event_ID + '@' + d), n = i < 0 ? 0 : x.rows.filter(r => +r.cham[i] > 0).length, r = x.review.filter(v => v.Event_ID === e.Event_ID && v.Date === d).length, bat = batJs(e.Active); return { e, d, n, r, bat, st: n || r ? 'xong' : !bat ? 'tat' : gioSo(d, e.Gio) <= Date.now() ? 'cho' : 'sau' }; }).sort((a, b) => a.e.Gio < b.e.Gio ? -1 : 1); // hiện cả hoạt động đang tắt (xám, không bấm được), đồng nhất với trang Lịch hoạt động
}
async function veCham() {
  if (S.tg === 'thang') return veThang(); const x = await taiX(); if (S.tg === 'tuan') return veTuan(x);
  const ds = hoatDong(x, S.ngay), kha = ds.filter(k => k.st !== 'tat'), mo = !x.daChot && kha.length > 0;
  if (!ds.some(k => k.e.Event_ID === S.ev)) { const q = kha.filter(k => k.st !== 'sau'); S.ev = (kha.find(k => k.st === 'cho') || q[q.length - 1] || kha[0] || ds[0] || { e: {} }).e.Event_ID; } // chọn sẵn việc đang thiếu, bỏ qua hoạt động đang tắt
  const E = id => x.events.find(e => e.Event_ID === id) || { Gio: '', Ten_Hoat_Dong: id }, anh = x.images.filter(i => i.Date === S.ngay && i.Status !== 'PROCESSING');
  let gan = ''; if (!ds.length) for (let i = 1; i < 8 && !gan; i++) { const d = cong(S.ngay, -i); if (x.events.some(e => batJs(e.Active) && +e.Thu === thu(d))) gan = d; }
  const T = x.review.length > 0 && co('CHAM_CONG') ? (S.tv = await goi('dsThanhVien', { week: x.week.sheet })) : null;
  return [phuNgay(ds), h`${boLoc()}
  ${duyetBlock(x, T)}
  ${x.daChot && h`<div class="box">Tuần này đã chốt, không chấm thêm được.</div>`}
  ${ds.length ? h`<div class="dsev" id="dsev">${ds.map(oHd)}</div>` : h`<div class="box"><h2 style="font-size:19px;font-weight:800">${thuDai(S.ngay)} bang nghỉ</h2>${gan && h`<p class="sub" style="font-size:15px;margin:6px 0 14px">Ngày gần nhất có hoạt động là ${thuDai(gan)}, ${ngan(gan)}.</p><button class="btn wide" data-a="toi" data-v="${gan}">Xem ${thuDai(gan)}, ${ngan(gan)}</button>`}</div>`}
  ${(() => { const d = kha.find(k => k.e.Event_ID === S.ev && k.st === 'xong'); return d && co('CHAM_CONG') && h`<div class="g2"><button class="btn sm nhat" data-a="kqKiemTra">${ic('duyet', 20, 2.2)}Kiểm tra ${d.n} người đã chấm</button><button class="btn sm chu" data-a="xoaCongHD" data-v="${S.ev}" style="color:var(--r)">Xoá công đã chấm của "${d.e.Ten_Hoat_Dong}"</button></div>`; })()}
  ${(() => { const kq = ketQuaCham(); return kq && h`<div class="box" style="display:flex;flex-direction:column;gap:8px"><p><b class="ok">Đã chấm công cho ${kq.granted} người</b>${kq.review ? h`, ${kq.review} dòng chưa khớp ai` : ''}.</p>
  ${kq.review > 0 && h`<p class="sub">Những dòng này chưa cộng công, có thể gõ sai tên hoặc người đó chưa có trong Bang. Danh sách cần duyệt đã hiện ở trên, chọn đúng người ngay tại đó.</p>`}</div>`; })()}
  <div id="cat"></div><div id="kqa" class="dcg10"></div>
  ${anh.length > 0 && h`<details class="xo"><summary>${anh.length} ảnh đã gửi trong ngày</summary>${anh.map(i => h`<div class="row"><span><strong>${tenHd(E(i.Event_ID))}</strong><span class="sub ${i.Status === 'ERROR' ? 'bad' : ''}">${i.Status === 'ERROR' ? 'Đọc lỗi, gửi lại ảnh này' : String(i.Note).replace('OK', 'Nhận')} · ${i.By}</span></span>${i.Status === 'DONE' && !x.daChot && h`<button class="btn sm" data-a="chuyen" data-v="${i.Dedupe_Key}" data-e="${i.Event_ID}">Chuyển</button>`}</div>`)}</details>`}
  <button class="btn sm chu" data-a="chonNgay" style="align-self:center">Chọn ngày khác</button>`, false, () => { if (S.files.length) veCat(); }, mo && nutAnh()];
}
function veTuan(x) {
  const ng = [0, 1, 2, 3, 4, 5, 6].map(i => cong(x.week.start, i)).map(d => ({ d, k: hoatDong(x, d) })).filter(v => v.k.length), tat = ng.flatMap(v => v.k), dc = tat.filter(k => k.st !== 'tat'), xong = dc.filter(k => k.st === 'xong').length, cho = dc.filter(k => k.st === 'cho');
  if (!x.daChot && cho.length && !tat.some(k => k.e.Event_ID === S.ev && k.st === 'cho')) S.ev = cho[0].e.Event_ID;
  const c = cho.find(k => k.e.Event_ID === S.ev);
  return ['Tuần ' + ngan(x.week.start) + ' đến ' + ngan(x.week.end) + '. Đã chấm ' + xong + ' trên ' + dc.length + '.', h`${boLoc()}<div class="box" style="padding:12px"><div class="luoi" style="grid-template-columns:repeat(${ng.length || 1},minmax(0,1fr))">${ng.map(v => h`<div><span class="d ${v.d === homNay() ? 'nay' : ''}"><b>${tThu(thu(v.d))}</b>${+v.d.slice(8)}</span>${v.k.map(k => h`<button class="o ${lop(k.e.Loai_Cong)} ${k.st === 'xong' ? 'd' : k.st === 'tat' ? 'xam' : k.st}" ${k.st === 'tat' ? new Raw('disabled') : new Raw(`data-a="toi" data-v="${v.d}" data-e="${k.e.Event_ID}"`)} aria-label="${tenHd(k.e)} ${thuDai(v.d)}: ${k.st === 'xong' ? k.n + ' người' : k.st === 'tat' ? 'đang tắt' : k.st === 'cho' ? 'chờ ảnh' : 'chưa tới giờ'}">${k.e.Ten_Hoat_Dong}${k.st === 'xong' ? h`<em>${k.n}</em>` : h`<span>${k.st === 'cho' ? 'chờ' : k.st === 'tat' ? 'tắt' : gio(k.e.Gio)}</span>`}</button>`)}</div>`)}</div></div>
  <p class="sub">Ô đậm: đã chấm, ghi số người. Ô viền đỏ: chờ ảnh. Ô nhạt: chưa tới giờ. Chạm vào ô để mở hoạt động.`, false, null, c && !x.daChot && h`<button class="btn main big" data-a="toi" data-v="${c.d}" data-e="${c.e.Event_ID}">Chấm ${tenHd(c.e)}, ${tThu(thu(c.d))} ${ngan(c.d)}</button>`];
}
async function veThang() {
  const t = await goi('xemThang', { thang: homNay().slice(0, 7) }), kim = t.kim != null, m = (a, b) => h`<div><p class="sub">${a}</p><p style="font-size:22px;font-weight:800;line-height:1.25" class="num0">${b}</p></div>`, r0 = homNay();
  return ['Tháng ' + (+t.thang.slice(5)) + ', cộng các tuần có Chủ nhật trong tháng.', h`${boLoc()}<div class="box" style="display:grid;grid-template-columns:repeat(${kim ? 3 : 2},1fr);gap:10px">${m('Công', so(t.cong))}${kim && m('Kim', so(t.kim))}${m('Người đi', t.list.filter(p => p.cong).length)}</div>
  <div class="ds"><h2 class="pt12">Theo tuần</h2>${t.tuan.map(w => h`<button class="row nb" data-a="xemTuan" data-v="${w.start}" ${w.co ? '' : new Raw('disabled')}><span><strong>${ngan(w.start)} đến ${ngan(w.end)}</strong><span class="sub">${w.loi ? 'Chốt bằng bản cũ, xem trên Google Sheets' : !w.co || !w.cong ? w.start > r0 ? 'Chưa tới' : 'Chưa có dữ liệu' : w.nguoi + ' người' + (w.daChot ? ', đã chốt' : '')}</span></span><span class="num"><b>${so(w.cong)} công</b>${kim && w.kim > 0 && h`<span class="sub">${so(w.kim)} kim</span>`}</span></button>`)}</div>
  ${t.list.length > 0 && h`<details class="xo"><summary>Công của từng người</summary>${t.list.map(p => h`<div class="row"><span><strong>${p.stt}. ${p.ten}</strong></span><span class="num"><b>${so(p.cong)} công</b>${kim && p.kim > 0 && h`<span class="sub">${so(p.kim)} kim</span>`}</span></div>`)}</details>`}`];
}
async function nenAnh(f, canh = 1600, q = .6) {
  const im = await taiAnh(f), k = Math.min(1, canh / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.u);
  const b = await canvasBlob(c, q); return b.size < f.size || f.type !== 'image/jpeg' ? b : f;
}
async function nhanTep(fs) { fs = [...fs].filter(f => /^image\//.test(f.type)); if (!fs.length) return bao('Chưa có ảnh nào'); S.files = fs; await veCat(); }
async function veCat() { // cắt cột tên: bỏ avatar bên trái, icon micro bên phải, và phần trên/dưới không phải danh sách (thanh trạng thái, tiêu đề, kênh chat...); nhớ cho lần sau
  let i; try { i = await taiAnh(S.files[0]); } catch (e) { S.files = []; return bao(e.message); }
  const [a, b, t, u] = (nho.doc('vl_cat') || '22,18,0,0').split(',').map(Number);
  if ($('.hd')) $('.hd').hidden = true; $('#cat').innerHTML = out(h`<div class="card"><h2>Cắt cho vừa danh sách tên</h2><p class="sub">Kéo để chỉ còn lại cột tên: che avatar bên trái, icon micro bên phải, và phần trên/dưới nếu ảnh chụp cả màn hình (thanh trạng thái, tiêu đề kênh, thanh tìm kiếm...). Máy sẽ nhớ cho lần sau.</p><div class="crop"><img alt="Ảnh Discord đã chọn" src="${i.u}"><span id="ct" style="top:0;left:0;right:0;bottom:auto;height:${t}%"></span><span id="cd" style="bottom:0;left:0;right:0;top:auto;height:${u}%"></span><span id="cl" style="left:0;width:${a}%"></span><span id="cr" style="right:0;width:${b}%"></span></div>
  <div class="g2"><label class="f">Che bên trên<input type="range" id="rt" min="0" max="60" value="${t}"></label><label class="f">Che bên dưới<input type="range" id="rd" min="0" max="60" value="${u}"></label></div>
  <label class="f">Che bên trái<input type="range" id="ra" min="0" max="45" value="${a}"></label><label class="f">Che bên phải<input type="range" id="rb" min="0" max="45" value="${b}"></label><button class="btn main big" data-a="cham">Chấm ${S.files.length} ảnh vào ${tenHd(dangChon())}</button><button class="btn chu" data-a="boAnh">Bỏ, chọn ảnh khác</button></div>`);
  $('#cat').scrollIntoView({ block: 'start' }); const upd = () => { $('#cl').style.width = $('#ra').value + '%'; $('#cr').style.width = $('#rb').value + '%'; $('#ct').style.height = $('#rt').value + '%'; $('#cd').style.height = $('#rd').value + '%'; nho.ghi('vl_cat', $('#ra').value + ',' + $('#rb').value + ',' + $('#rt').value + ',' + $('#rd').value, true); }; $('#ra').oninput = $('#rb').oninput = $('#rt').oninput = $('#rd').oninput = upd;
}
function xuLyAnh(img) { // cắt, đảo màu nếu nền tối, tăng tương phản, phóng to -> OCR đọc chính xác hơn hẳn
  const [a, b, t, u] = (nho.doc('vl_cat') || '22,18,0,0').split(',').map(Number), W = img.naturalWidth, H = img.naturalHeight, x = Math.round(W * a / 100), w = Math.max(20, Math.round(W * (100 - a - b) / 100)), sy = Math.round(H * (t || 0) / 100), hh = Math.max(20, Math.round(H * (100 - (t || 0) - (u || 0)) / 100));
  const k = Math.min(4, Math.max(1, 900 / w), 8000 / hh), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hh * k); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, x, sy, w, hh, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, n = p.length / 4, y = new Uint8Array(n), hs = new Uint32Array(256); let s = 0; for (let i = 0; i < n; i++) { const v = y[i] = p[i * 4] * .299 + p[i * 4 + 1] * .587 + p[i * 4 + 2] * .114; s += v; hs[y[i]]++; }
  const toi = s / n < 128; let lo = 0, hi = 255, q = 0; while (lo < 254 && (q += hs[lo]) < n * .002) lo++; q = 0; while (hi > lo + 1 && (q += hs[hi]) < n * .002) hi--;
  for (let i = 0; i < n; i++) { let v = Math.max(0, Math.min(255, (y[i] - lo) * 255 / (hi - lo))); if (toi) v = 255 - v; p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; p[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return c;
}
async function docChu(c) { // đọc ngay trên máy bằng Tesseract; không tải được thì trả null để máy chủ đọc bằng Google Drive
  try { if (!window.Tesseract) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; s.onload = ok; s.onerror = ko; document.head.append(s); });
    ocrW = ocrW || await Tesseract.createWorker(['vie', 'eng']); await ocrW.setParameters({ tessedit_pageseg_mode: '6' }); const r = await ocrW.recognize(c); return r.data.text.trim() || null; } catch { ocrW = null; return null; }
}
async function docAnh(f) { const im = await taiAnh(f), c = xuLyAnh(im); URL.revokeObjectURL(im.u); const text = await docChu(c); return text ? { text } : { ocrBase64: c.toDataURL('image/png').split(',')[1] }; }
async function chamAnh() {
  const ds = S.files, nut = $('[data-a=cham]'), kq = $('#kqa'), ev = S.ev, ngay = S.ngay; if (nut) { nut.disabled = true; } S.files = []; let nhan = 0, cho = 0, xong = 0; const khopLoi = [];
  for (let i = 0; i < ds.length; i++) {
    const f = ds[i], dong = document.createElement('div'); dong.className = 'box'; dong.textContent = 'Ảnh ' + (i + 1) + '/' + ds.length + ': đang đọc tên...'; kq.append(dong); if (nut) nut.textContent = 'Đang chấm ' + (i + 1) + '/' + ds.length;
    try {
      const doc = await docAnh(f); if (doc.trong) { dong.innerHTML = out(h`<span class="bad">Ảnh ${i + 1}: không thấy tên nào.</span>`); continue; }
      const nen = await nenAnh(f), q = { eventId: ev, date: ngay, source: 'DISCORD', imageBase64: await doc64(nen), sha: await shaTep(f), mime: nen.type, capturedAt: f.lastModified ? new Date(f.lastModified).toISOString() : '', ...doc };
      let r = await goi('anh', q);
      if (!r.ok && ['SAI_KHUNG_GIO', 'ANH_DA_DUNG_CHO_HOAT_DONG_KHAC'].includes(r.code)) {
        const sg = r.suggest && S.x.events.find(e => e.Event_ID === r.suggest && +e.Thu === thu(ngay)), v = await hoi('Có thể nhầm khung giờ', h`<p>${r.message}.</p><p class="sub">Ảnh tải lại từ Discord hoặc Zalo có thể mang giờ tải về, không phải giờ chụp.</p>${sg && r.code === 'SAI_KHUNG_GIO' ? h`<label class="ck"><input type="radio" name="v" value="doi" checked>Đổi sang ${gio(sg.Gio)} ${sg.Ten_Hoat_Dong}</label><label class="ck"><input type="radio" name="v" value="giu">Giữ hoạt động đang chọn</label>` : h`<input type="hidden" name="v" value="giu"><p>Vẫn chấm cho hoạt động đang chọn?</p>`}`, 'Chấm');
        if (!v) { dong.textContent = 'Ảnh ' + (i + 1) + ': đã bỏ qua.'; continue; } r = await goi('anh', { ...q, confirmSlot: true, eventId: v.v === 'doi' ? sg.Event_ID : ev });
      }
      if (!r.ok && r.code === 'KHONG_KHOP_BANG') { dong.textContent = 'Ảnh ' + (i + 1) + ': chờ xác nhận chung bên dưới...'; khopLoi.push({ i, dong, q, nen }); continue; }
      if (!r.ok) { dong.innerHTML = out(h`<span class="bad">Ảnh ${i + 1}: ${r.message}</span>`); continue; }
      xong++; if (ART && r.tenAnh) luuDrive(nen, r.tenAnh, r.imageKey, S.g); nhan += r.granted; cho += r.review; dong.innerHTML = out(r.granted + r.review ? h`<b>Ảnh ${i + 1}: nhận ${r.granted} người</b>${r.review > 0 && h`, ${r.review} tên chờ duyệt`}` : h`<span class="bad">Ảnh ${i + 1}: không đọc được tên nào.</span>${ART ? ' Thử ảnh rõ hơn.' : ' Thử chỉnh lại phần cắt.'}`);
    } catch (e) { dong.innerHTML = out(h`<span class="bad">Ảnh ${i + 1}: ${e.message}</span>`); }
  }
  if (khopLoi.length) {
    const v = await hoi(khopLoi.length > 1 ? khopLoi.length + ' ảnh không khớp danh sách bang?' : 'Ảnh không khớp danh sách bang?', h`<p>${khopLoi.length} trên ${ds.length} ảnh báo không khớp: ${khopLoi.map(w => 'Ảnh ' + (w.i + 1)).join(', ')}.</p><p class="sub">Kiểm tra lại đã chọn đúng bang và đúng ảnh chưa (ảnh chụp từ Discord/Zalo của bang khác?). Vẫn lưu hết nếu chắc chắn đúng ảnh.</p>`, 'Vẫn lưu ' + khopLoi.length + ' ảnh', 'red');
    for (const w of khopLoi) {
      const { i, dong, q, nen } = w;
      if (!v) { dong.textContent = 'Ảnh ' + (i + 1) + ': đã bỏ qua.'; continue; }
      try {
        const r = await goi('anh', { ...q, confirmMismatch: true });
        if (!r.ok) { dong.innerHTML = out(h`<span class="bad">Ảnh ${i + 1}: ${r.message}</span>`); continue; }
        xong++; if (ART && r.tenAnh) luuDrive(nen, r.tenAnh, r.imageKey, S.g); nhan += r.granted; cho += r.review; dong.innerHTML = out(r.granted + r.review ? h`<b>Ảnh ${i + 1}: nhận ${r.granted} người</b>${r.review > 0 && h`, ${r.review} tên chờ duyệt`}` : h`<span class="bad">Ảnh ${i + 1}: không đọc được tên nào.</span>${ART ? ' Thử ảnh rõ hơn.' : ' Thử chỉnh lại phần cắt.'}`);
      } catch (e) { dong.innerHTML = out(h`<span class="bad">Ảnh ${i + 1}: ${e.message}</span>`); }
    }
  }
  if (nut) { nut.disabled = false; nut.closest('.card').remove(); }
  chuong();
  const x = await taiX(), m = $('#dsev'), hd = $('.hd'); if (S.t !== 'cham' || !m || S.ngay !== ngay) return; const ds2 = hoatDong(x, ngay), sau = !cho && ds2.find(k => k.st === 'cho'); if (sau && xong) S.ev = sau.e.Event_ID; m.innerHTML = out(ds2.map(oHd)); $('#phu').textContent = phuNgay(ds2); if (hd) { hd.innerHTML = out(cho ? h`<button type="button" class="btn main big" data-a="scrollDuyet">Duyệt ${cho} tên</button>` : nutAnh()); hd.hidden = false; }
  const wrap = $('#duyetwrap'); if (x.review.length > 0 && co('CHAM_CONG')) { const T = S.tv && S.tv.week === x.week.sheet ? S.tv : (S.tv = await goi('dsThanhVien', { week: x.week.sheet })); const wrapHtml = out(duyetBlock(x, T)); if (wrap) wrap.outerHTML = wrapHtml; else m.insertAdjacentHTML('beforebegin', wrapHtml); } else if (wrap) wrap.remove();
}
async function veKiemTen() {
  const K = S.kt; if (!K || K.g !== S.g) { setTimeout(() => den('cham')); return ['', XUONG]; }
  const N = K.k.nguoi, t = s => N[s] || { ten: '?', zalo: '' }, dem = {}; K.k.list.forEach(l => { if (l.tt === 'OK') (dem[l.ung[0].stt] = dem[l.ung[0].stt] || []).push(l.raw); });
  const canh = K.k.list.map((l, i) => ({ l, i })).filter(x => x.l.tt !== 'OK'), dung = Object.keys(dem).map(Number).sort((a, b) => a - b), moi = dung.filter(s => !t(s).daCo), daCo = dung.filter(s => t(s).daCo), doi = dung.filter(s => dem[s].length > 1), so1 = [...K.chon].filter(s => !t(s).daCo).length;
  const cach = s => (K.k.list.find(l => l.tt === 'OK' && l.ung[0].stt === s) || { ung: [{}] }).ung[0].cach, nguoi = (s, on) => h`<div class="row"><span><strong>${s}. ${t(s).ten}</strong><span class="sub">${t(s).zalo || 'chưa có Zalo'}</span></span><span class="the">${on || cach(s)}</span></div>`;
  return [K.ten + '. Chưa cộng công cho ai.', h`${canh.map(({ l, i }) => h`<section class="canh"><div><strong>${l.tt === 'TRUNG' ? h`"${l.raw}" trùng ${l.ung.length} người` : l.tt === 'GAN' ? h`"${l.raw}" chưa khớp hẳn` : h`"${l.raw}" không tìm thấy`}</strong><span class="sub">${l.tt === 'TRUNG' ? 'Chọn người được cộng công. Chọn nhiều người cũng được.' : l.tt === 'GAN' ? 'Có phải người dưới đây không? Không phải thì bỏ trống.' : l.ly || 'Tìm trong danh sách, hoặc bỏ qua dòng này.'}</span></div>
  ${l.ung.map(u => h`<label class="ung" aria-pressed="${K.chon.has(u.stt) ? 'true' : 'false'}"><b>${u.stt}</b><span><strong>${t(u.stt).ten}</strong><span class="sub">${[t(u.stt).zalo && 'Zalo ' + t(u.stt).zalo, t(u.stt).daCo && 'đã có công'].filter(Boolean).join(', ') || 'chưa có Zalo'}</span></span><input type="checkbox" data-c="kt" value="${u.stt}" ${K.chon.has(u.stt) ? 'checked' : ''} ${t(u.stt).daCo ? 'disabled' : ''} aria-label="Cộng công cho ${t(u.stt).ten}"></label>`)}${l.tt !== 'TRUNG' && h`<button class="btn sm nhat" data-a="ktTim" data-v="${i}">Tìm người</button>`}</section>`)}
  ${doi.map(s => h`<section class="canh"><div><strong>${dem[s].map(x => '"' + x + '"').join(' và ')} là một người</strong><span class="sub">Cùng là ${s}. ${t(s).ten} nên chỉ cộng 1 công.</span></div></section>`)}
  ${moi.length > 0 && h`<div class="ds"><h2 class="pt12">Nhận đúng ${moi.length} người</h2>${moi.map(s => nguoi(s))}</div>`}
  ${daCo.length > 0 && h`<div class="ds"><h2 class="pt12">Đã có công, không cộng thêm</h2>${daCo.map(s => nguoi(s, 'đã có'))}</div>`}`, false, null, so1 ? h`<button class="btn main big" data-a="ktCong">${ic('xong', 22, 2.6)}Cộng công cho ${so1} người</button>` : h`<button class="btn big" data-a="danTen">Sửa danh sách</button>`];
}
function duyetItem(x, T, r) {
  const e = x.events.find(v => v.Event_ID === r.Event_ID) || { Gio: '', Ten_Hoat_Dong: '' }, L = T.list.filter(t => !t.roiBang), tim = s => L.find(t => t.stt === +s);
  const sm = (String(r.Raw_Text).match(/^\D{0,3}0*(\d{1,4})(?!\d)/) || [])[1];
  const ung = [tim(r.Suggest_STT), tim(sm)].filter((t, i, a) => t && a.indexOf(t) === i);
  if (!(r.Log_ID in S.duyetChon)) S.duyetChon[r.Log_ID] = ung[0] ? ung[0].stt : 0;
  const chon = S.duyetChon[r.Log_ID]; let c = tim(chon); if (c && !ung.includes(c)) ung.unshift(c);
  const hoc = S.duyetHoc[r.Log_ID] !== false;
  return h`<div class="box" style="border:1px solid var(--l);display:flex;flex-direction:column;gap:10px">
  <div><p class="sub">${tenHd(e)}, ${thuDai(r.Date)} ${ngan(r.Date)}</p><p style="font-size:18px;line-height:1.3;font-weight:800;margin-top:2px;overflow-wrap:anywhere">${r.Raw_Text}</p><p class="bad" style="font-size:14px;margin-top:6px">${r.Reason}</p></div>
  <div class="dsev">${ung.map(t => h`<button type="button" class="ung" aria-pressed="${t.stt === chon ? 'true' : 'false'}" data-a="duyetUng" data-v="${r.Log_ID}" data-s="${t.stt}"><b>${t.stt}</b><span><strong>${t.ingame}</strong><span class="sub">${[t.zalo, t.stt === +sm ? 'số khớp' : t.stt === +r.Suggest_STT ? 'tên gần giống' : ''].filter(Boolean).join(' · ')}</span></span>${ic('xong', 24, 2.6)}</button>`)}</div>
  <label class="ck" style="font-size:14px;min-height:36px">Nhớ cách viết này cho lần sau<input class="tg" type="checkbox" role="switch" data-hoc-duyet="${r.Log_ID}" ${hoc ? 'checked' : ''}></label>
  <div class="g2"><button class="btn sm" data-a="duyetKhac" data-v="${r.Log_ID}">Tìm người khác</button><button class="btn sm" data-a="boTen" data-v="${r.Log_ID}">Bỏ tên này</button></div>
  ${c ? h`<button class="btn main" data-a="dung" data-v="${r.Log_ID}" data-s="${c.stt}">${ic('xong', 20, 2.4)}Đúng, là ${c.ingame}</button>` : h`<button class="btn nhat wide" data-a="themDuyet" data-v="${r.Log_ID}">${ic('tv', 18, 2)}Thêm người mới vào bang</button>`}
  </div>`;
}
function duyetBlock(x, T) {
  if (!x.review.length || !T || !co('CHAM_CONG')) return '';
  return h`<div class="box" style="border:2px solid var(--r);display:flex;flex-direction:column;gap:12px" id="duyetwrap">
  <strong class="bad" style="font-size:17px;display:flex;align-items:center;gap:8px">${ic('duyet', 20, 2.2)}${x.review.length} tên chưa chắc, cần duyệt</strong>
  <p class="sub" style="margin-top:-8px">Gõ sai tên hoặc Bang chưa có người này. Chọn đúng người, hoặc bỏ qua.</p>
  ${x.review.map(r => duyetItem(x, T, r))}</div>`;
}
function doanTen(raw) {
  let s = String(raw || '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^\W{0,3}(\d{1,4})\s*[-.:_)]\s*(.*)$/) || s.match(/^\W{0,3}(\d{1,4})\s+(\D.*)$/);
  const stt = m ? m[1] : '', rest = m ? m[2] : s;
  const p = rest.split(/[-_]/).map(x => x.trim()).filter(Boolean);
  return { stt, ingame: p[0] || '', zalo: p.slice(1).join(' - ') };
}
async function chonNguoi(tieu) { const L = (S.tv || await goi('dsThanhVien', {})).list.filter(t => !t.roiBang); const r = await hoi(tieu, h`<label class="f">Gõ STT hoặc tên<input name="q" list="dsn" required autocomplete="off"></label><datalist id="dsn">${L.map(t => h`<option value="${t.stt} - ${t.ingame} - ${t.zalo}"></option>`)}</datalist>`, 'Chọn'); if (!r) return 0;
  const m = r.q.match(/^\s*(\d+)/), k = khoa(r.q), c = m ? L.filter(t => t.stt === +m[1]) : L.filter(t => khoa(t.ingame).includes(k) || khoa(t.zalo).includes(k)); if (c.length !== 1) { bao(c.length ? 'Có ' + c.length + ' người khớp, gõ thêm hoặc dùng STT' : 'Không tìm thấy người này'); return 0; } return c[0].stt; }
async function veTV() {
  S.tv = await goi('dsThanhVien', {}); const T = S.tv, ql = co('TINH_LUONG');
  const demLoc = v => T.list.filter(t => v === 'all' ? !t.roiBang : v === 'roi' ? t.roiBang : v === 'co' ? (!t.roiBang && t.daKetNoiZalo) : (!t.roiBang && !t.daKetNoiZalo)).length;
  const loc = T.list.filter(t => { const v = S.loc || 'all'; return v === 'all' ? !t.roiBang : v === 'roi' ? t.roiBang : v === 'co' ? (!t.roiBang && t.daKetNoiZalo) : (!t.roiBang && !t.daKetNoiZalo); });
  const chipTV = (v, ten) => h`<button class="lchip ${(S.loc || 'all') === v ? 'on' : ''}" aria-pressed="${(S.loc || 'all') === v ? 'true' : 'false'}" data-a="loc" data-v="${v}">${ten}<span class="n">${demLoc(v)}</span></button>`;
  return [demTV(), h`${ql && h`<button class="btn main wide" data-a="themTVMoi">+ Thêm thành viên</button>`}
  <div class="timo-wrap">
  <label class="timo"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.500 15.500l5 5"/></svg><input id="tim" type="search" placeholder="Tìm STT, ingame, Zalo" aria-label="Tìm thành viên" autocomplete="off" value="${S.tim}"><button type="button" class="xoa" data-a="xoaTimTV" aria-label="Xoá tìm kiếm">✕</button></label>
  <div class="chips" role="group" aria-label="Lọc thành viên">${chipTV('all', 'Tất cả')}${chipTV('roi', 'Đã rời')}${chipTV('co', 'Đã nối Zalo')}${chipTV('khong', 'Chưa nối Zalo')}</div>
  </div>
  ${ql && h`<a class="btn sm wide" href="#khaosat">Nhập danh sách từ file (PDF, Excel, ảnh)</a>`}
  ${loc.length ? h`<div class="ds" id="ds">${loc.map(t => h`<div class="row" data-k="${t.stt + ' ' + khoa(t.ingame) + ' ' + khoa(t.zalo)}"><div><strong>${t.stt}. ${t.ingame || '(trống)'}</strong><span class="sub">${[t.zalo, t.phai, t.cap && 'cấp ' + t.cap, t.vaiTro, t.heSo && 'hệ số ' + so(t.heSo)].filter(Boolean).join(' · ')}</span>${ql && h`<span class="sub">${t.ma}</span>`}</div>
  ${ql && h`<button class="btn sm nhat" data-a="suaTV" data-v="${t.stt}" aria-label="Sửa ${t.ingame}">Sửa</button>`}</div>`)}</div>` : h`<p class="none">Không có ai trong mục này.</p>`}`, false, locTen];
}
async function vePhatLuong() { return noidungPhatLuong(); }
async function noidungPhatLuong() {
  let week = S.wpl; if (!week) { const x0 = S.x && S.x.week ? S.x : await taiX(); week = x0.week.sheet; }
  const d = await goi('dsThanhVien', { week }); S.pl = d; S.plTick = S.plTick || {};
  const all = d.list.filter(t => !t.roiBang && t.kim > 0), k = khoa(S.timPL || ''), loc = k ? all.filter(t => khoa(String(t.stt)).includes(k) || khoa(t.ingame).includes(k)) : all;
  const tick = stt => stt in S.plTick ? S.plTick[stt] : all.find(t => t.stt === stt).daPhat, chua = all.filter(t => !tick(t.stt)).length, soLuu = Object.keys(S.plTick).length;
  return [`Tuần ${d.week.slice(0, 2)}/${d.week.slice(2, 4)}: ${all.length - chua}/${all.length} đã phát`,
  h`<div class="box" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>${d.daChot ? 'Đã chốt, có thể tick phát lương' : 'Tuần chưa chốt nên chưa tick được'}</span><button class="btn sm nhat" data-a="doiTuanPL">Đổi tuần</button></div>
  <input id="timPL" type="search" placeholder="Tìm STT, tên ingame" aria-label="Tìm thành viên" value="${S.timPL || ''}">
  ${d.daChot && all.length > 0 && h`<label class="ck g10"><input type="checkbox" id="plAll" ${loc.length && loc.every(t => tick(t.stt)) ? 'checked' : ''}><span>Chọn tất cả (đang lọc)</span></label>`}
  ${loc.length ? h`<div class="ds">${loc.map(t => h`<div class="row"><div><strong>${t.stt}. ${t.ingame}</strong><span class="sub">${so(t.kim)} kim</span></div>${d.daChot ? h`<label class="ck"><span class="sub">${tick(t.stt) ? 'Đã phát' : 'Chưa phát'}</span><input type="checkbox" data-c="plTick" value="${t.stt}" ${tick(t.stt) ? 'checked' : ''} aria-label="Đã phát cho ${t.ingame}"></label>` : h`<span class="sub">${t.daPhat ? 'Đã phát' : 'Chưa phát'}</span>`}</div>`)}</div>` : h`<p class="none">Không có ai có lương tuần này.</p>`}`,
  false, null, d.daChot && soLuu > 0 && h`<button class="btn big" data-a="luuPhatLuong">Lưu ${soLuu} thay đổi</button>`];
}
async function veBotZalo() {
  const x = await taiX(), d = await goi('dsThanhVien', {}), lich = (await goi('dsLichGui', {})).list, k = khoa(S.timBZ || '');
  if (!S.bz || S.bz.g !== S.g) S.bz = { g: S.g, kind: 'CONG4', mode: 'all', chon: {}, gon: false };
  const all = d.list.filter(t => !t.roiBang), loc = k ? all.filter(t => khoa(String(t.stt)).includes(k) || khoa(t.ingame).includes(k) || khoa(t.zalo).includes(k)) : all;
  const noi = all.filter(t => t.daKetNoiZalo), kinds = ['CONG4', 'CONG7'].concat(x.tinhLuong ? ['LUONG'] : []), chon = S.bz.mode === 'chon';
  if (kinds.indexOf(S.bz.kind) < 0) S.bz.kind = kinds[0];
  const soGui = chon ? Object.keys(S.bz.chon).length : noi.length;
  return [`${d.tong.ketNoi}/${d.tong.thanhVien} đã nối Zalo`,
  h`<section class="box dcg10"><h2 style="font-size:15px;margin:0">Gửi ngay</h2>
  <label class="f">Nội dung gửi<select id="bzKind">${kinds.map(ki => h`<option value="${ki}" ${ki === S.bz.kind ? 'selected' : ''}>${TEN_TIN[ki]}</option>`)}</select></label>
  <div class="g2"><button class="seg ${chon ? '' : 'on'}" aria-pressed="${chon ? 'false' : 'true'}" data-a="bzMode" data-v="all">Tất cả đã nối (${noi.length})</button><button class="seg ${chon ? 'on' : ''}" aria-pressed="${chon ? 'true' : 'false'}" data-a="bzMode" data-v="chon">Chọn người</button></div>
  <button class="btn main big" data-a="guiNgay" ${soGui ? '' : 'disabled'}>Gửi ngay cho ${soGui} người</button>
  <p class="sub">Chỉ gửi được cho người đã nối Zalo. Gửi ngay không chờ lịch tự động.</p></section>
  ${di('mauds', 'Mẫu tin nhắn', 'Tự đặt tên, thêm/sửa/xoá tuỳ ý')}
  <h2 style="font-size:15px;margin-top:16px">Lịch gửi tự động</h2>
  <div class="ds">${lich.map(l => h`<div class="row"><a href="#lichgui?${l.id}" style="flex:1;min-width:0"><div><strong>${l.ten}</strong><span class="sub ${l.active ? '' : 'bad'}">${l.thu.map(t => t === 8 ? 'CN' : 'T' + t).join(', ')} lúc ${l.gio}</span></div></a>${sw('tatLichGui', l.active, l.ten, l.id)}</div>`)}</div>
  <button class="btn wide" data-a="themLichGui">+ Thêm lịch gửi</button>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px"><h2 style="font-size:15px;margin:0">Danh sách thành viên</h2><button class="btn sm chu" data-a="bzGon">${S.bz.gon ? 'Mở rộng' : 'Thu gọn'}</button></div>
  ${!S.bz.gon && h`<input id="timBZ" type="search" placeholder="Tìm STT, ingame, Zalo" aria-label="Tìm thành viên" value="${S.timBZ || ''}">
  ${loc.length ? h`<div class="ds">${loc.map(t => h`<div class="row"><div><strong>${t.stt}. ${t.ingame || '(trống)'}</strong><span class="sub">${t.zalo || ''}</span>${!t.daKetNoiZalo && h`<span class="sub bad">Chưa nối Zalo</span>`}</div>${chon && t.daKetNoiZalo ? h`<label class="ck"><input type="checkbox" data-c="bzChon" value="${t.stt}" ${S.bz.chon[t.stt] ? 'checked' : ''} aria-label="Chọn ${t.ingame || 'STT ' + t.stt}"></label>` : !t.daKetNoiZalo ? h`<button class="btn sm nhat" data-a="chep" data-v="${t.ma}">Chép mã</button>` : ''}</div>`)}</div>` : h`<p class="none">Không có ai.</p>`}`}`, false, null];
}
async function veLichGui() {
  const id = location.hash.split('?')[1], ds = (await goi('dsLichGui', {})).list, sua = ds.find(l => l.id === id);
  if (!S.lg || S.lg._id !== (id || '')) S.lg = Object.assign({ loai: 'CONG4', thu: [], gio: '20:00', active: true }, sua || {}, { _id: id || '' });
  const L = S.lg, DAY = [[2, 'T2'], [3, 'T3'], [4, 'T4'], [5, 'T5'], [6, 'T6'], [7, 'T7'], [8, 'CN']];
  return [sua ? 'Sửa lịch gửi' : 'Thêm lịch gửi', h`<div class="card">
  <label class="f">Nội dung gửi<select id="lgLoai" ${sua ? 'disabled' : ''}>${['CONG4', 'CONG7', 'LUONG'].map(k => h`<option value="${k}" ${k === L.loai ? 'selected' : ''}>${TEN_TIN[k]}</option>`)}</select></label>
  <label class="f">Gửi vào thứ (chọn nhiều được)<div class="chip">${DAY.map(d => h`<label><input type="checkbox" data-c="lgThu" value="${d[0]}" ${L.thu.includes(d[0]) ? 'checked' : ''}>${d[1]}</label>`)}</div></label>
  <label class="f">Giờ gửi<input id="lgGio" type="time" value="${L.gio}"></label>
  <label class="ck"><span>Bật lịch này</span><input type="checkbox" id="lgActive" ${L.active ? 'checked' : ''}></label>
  </div>`, false, null, h`<button class="btn main big" data-a="luuLichGui">Lưu lịch gửi</button>${sua && h`<button class="btn big" data-a="xoaLichGui" data-v="${id}" style="color:var(--r)">Xoá lịch này</button>`}`];
}
function locTB() { const k = khoa(S.tb.q || ''); document.querySelectorAll('#tbDs .row').forEach(r => { r.hidden = !!k && !r.dataset.k.includes(k); }); }
async function veThongBao() {
  const d = await goi('dsThanhVien', {}), k = khoa(S.tb && S.tb.q || '');
  if (!S.tb || S.tb.g !== S.g) S.tb = { g: S.g, loai: 'CA_BANG', noiDung: '', q: '', chon: {} };
  const all = d.list.filter(t => !t.roiBang), noi = all.filter(t => t.daKetNoiZalo), chuaNoi = all.length - noi.length; S.tb.all = noi;
  const loc = k ? noi.filter(t => khoa(String(t.stt)).includes(k) || khoa(t.ingame).includes(k) || khoa(t.zalo || '').includes(k)) : noi;
  const chon = S.tb.loai === 'CHON', daChonSTT = Object.keys(S.tb.chon).map(Number), soNhan = chon ? daChonSTT.length : noi.length, coND = !!(S.tb.noiDung || '').trim();
  return ['Tin không liên quan công/lương, ai cũng gửi được',
  h`<label class="f">Nội dung<textarea id="tbNoi" rows="6" maxlength="2000" placeholder="Ví dụ: Bang nghỉ Tết từ 29 Tết đến mùng 4, mùng 5 hoạt động lại bình thường.">${S.tb.noiDung}</textarea><span class="sub" style="display:block;text-align:right" id="tbDem">${(S.tb.noiDung || '').length} / 2000</span></label>
  <div><span class="sub" style="display:block;font-weight:700;margin-bottom:6px">Gửi cho</span><div class="g2"><button class="seg ${chon ? '' : 'on'}" aria-pressed="${chon ? 'false' : 'true'}" data-a="tbLoai" data-v="CA_BANG">Cả bang</button><button class="seg ${chon ? 'on' : ''}" aria-pressed="${chon ? 'true' : 'false'}" data-a="tbLoai" data-v="CHON">Chọn người</button></div></div>
  ${chon ? h`<input id="tbQ" type="search" placeholder="Tìm STT, ingame, Zalo" aria-label="Tìm thành viên" value="${S.tb.q || ''}">
  <div class="row" style="justify-content:space-between"><label class="ck g10"><input type="checkbox" id="tbAll" ${loc.length && loc.every(t => S.tb.chon[t.stt]) ? 'checked' : ''}>Chọn tất cả (${noi.length})</label><span class="sub">Đã chọn: ${soNhan}</span></div>
  <div class="ds" id="tbDs">${loc.map(t => h`<div class="row" data-k="${khoa(t.stt + ' ' + t.ingame + ' ' + (t.zalo || ''))}"><div><strong>${t.stt}. ${t.ingame || '(trống)'}</strong><span class="sub">${t.vaiTro || ''}</span></div><label class="ck"><input type="checkbox" data-c="tbChon" value="${t.stt}" ${S.tb.chon[t.stt] ? 'checked' : ''} aria-label="Chọn ${t.ingame || 'STT ' + t.stt}"></label></div>`)}</div>${!loc.length && h`<p class="none">Không có ai.</p>`}`
  : h`<div class="box" style="display:flex;align-items:center;gap:12px"><span class="sub">${noi.length} người sẽ nhận. ${chuaNoi > 0 ? chuaNoi + ' người chưa nối Zalo sẽ không nhận được.' : 'Mọi người trong bang đã kết nối Zalo.'}</span></div>`}
  ${di('thongbaols', 'Lịch sử thông báo', 'Các tin đã gửi, đã gửi cho bao nhiêu người')}`,
  false, null, h`<button class="btn main big" data-a="guiThongBao" ${soNhan && coND ? '' : 'disabled'}>Gửi thông báo cho ${soNhan} người</button>`];
}
async function veThongBaoLS() {
  const r = await goi('dsThongBao', {});
  return ['Các tin đã gửi gần đây', h`${r.list.length ? h`<div class="ds">${r.list.map(x => h`<div class="row" style="align-items:flex-start;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between;width:100%;gap:10px"><strong style="font-size:13px">${x.by}</strong><span class="sub" style="white-space:nowrap">${x.luc.slice(8, 10)}/${x.luc.slice(5, 7)} ${x.luc.slice(11, 16)}</span></div><p style="margin:0;font-size:15px;line-height:1.4">${x.noiDung}</p><span class="sub ${x.loi ? 'bad' : ''}">${x.loi ? 'Đã gửi ' + x.gui + '/' + x.tongNhan + ' người, ' + x.loi + ' lỗi' : 'Đã gửi ' + x.gui + '/' + x.tongNhan + (x.loai === 'CA_BANG' ? ' người, cả bang' : ' người đã chọn')}</span></div>`)}</div>` : h`<p class="none">Chưa gửi thông báo nào.</p>`}`, false, null];
}
function locTen() { const k = khoa(S.tim); document.querySelectorAll('#ds .row').forEach(r => { r.hidden = !!k && !r.dataset.k.includes(k); r.style.display = r.hidden ? 'none' : ''; }); }
function taiTV(src) { return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('Không tải được thư viện đọc file, kiểm tra mạng')); document.head.append(s); }); }
function capCot(ten) { const k = khoa(ten); if (k === 'stt') return 'stt'; if (k.indexOf('ingame') >= 0) return 'ingame'; if (k.indexOf('zalo') >= 0) return 'zalo'; if (k.indexOf('heso') >= 0 || /^hs/.test(k)) return 'heso'; if (k.indexOf('phai') >= 0) return 'phai'; if (k === 'cap' || k.indexOf('capdo') >= 0 || k === 'level' || k === 'lv') return 'cap'; return null; }
function tachCot(items) {
  const toks = items.map(it => ({ t: String(it.t || '').trim(), x: it.x, y: it.y })).filter(it => it.t).sort((a, b) => b.y - a.y);
  const rows = []; toks.forEach(it => { const r = rows[rows.length - 1]; if (r && Math.abs(r.y0 - it.y) <= 5) r.c.push(it); else rows.push({ y0: it.y, c: [it] }); });
  const dao = s => khoa(Array.from(s).reverse().join('')); // tiêu đề cột dọc (xoay chữ) đôi khi bị đọc ngược chiều, vd "HS" -> "SH"
  let zX = null, iX = null, hX = null, cX = null, pX = null, dataTu = -1;
  for (let ri = 0; ri < rows.length; ri++) {
    const row = rows[ri].c.sort((a, b) => a.x - b.x);
    const coSo = row.some(c => /^\d+$/.test(c.t) && c.x < 150);
    if (coSo && zX != null && iX != null) { dataTu = ri; break; }
    row.forEach((c, k) => { const kk = khoa(c.t), dk = dao(c.t), tr = k > 0 ? khoa(row[k - 1].t) : '', truoc = tr === 'ten', truocMon = tr === 'mon';
      if (zX == null && (kk.indexOf('zalo') >= 0 || dk.indexOf('zalo') >= 0)) zX = truoc ? row[k - 1].x : c.x;
      if (iX == null && (kk.indexOf('ingame') >= 0 || dk.indexOf('ingame') >= 0)) iX = truoc ? row[k - 1].x : c.x;
      if (hX == null && (kk.indexOf('heso') >= 0 || /^hs/.test(kk) || kk.indexOf('luong') >= 0 || dk.indexOf('heso') >= 0 || /^hs/.test(dk) || dk.indexOf('luong') >= 0)) hX = truoc ? row[k - 1].x : c.x; // "Hệ số", "HS", "HS lương"
      if (cX == null && (kk === 'cap' || kk.indexOf('capdo') >= 0 || kk === 'level' || kk === 'lv' || dk === 'cap' || dk.indexOf('capdo') >= 0 || dk === 'level' || dk === 'lv')) cX = truoc ? row[k - 1].x : c.x; // "Cấp", "Cấp độ", "Level"
      if (pX == null && (kk === 'phai' || kk.indexOf('monphai') >= 0 || dk === 'phai' || dk.indexOf('monphai') >= 0)) pX = truocMon ? row[k - 1].x : c.x; }); // "Môn Phái", "Phái"
  }
  if (dataTu < 0) dataTu = 0;
  if (zX == null || iX == null) return [];
  const bIngame = (zX + iX) / 2, list = [];
  const layCot = (rest, hX2) => { // lấy số gần vị trí 1 cột cho sẵn (hệ số, cấp độ), không phải số cuối dòng
    if (hX2 == null) return ['', rest];
    let bi = -1, bd = Infinity;
    rest.forEach((c, k) => { if (/^\d+([.,]\d*)?$/.test(c.t) || c.t === '-') { const kc = Math.abs(c.x - hX2); if (kc < bd) { bd = kc; bi = k; } } });
    if (bi >= 0 && bd < 40) return [rest[bi].t.replace(/[.,]+$/, '').replace(',', '.'), rest.slice(0, bi).concat(rest.slice(bi + 1))];
    return ['', rest];
  };
  for (let ri = dataTu; ri < rows.length; ri++) {
    const row = rows[ri].c.sort((a, b) => a.x - b.x);
    if (!row.length || !/^\d+$/.test(row[0].t)) continue;
    const stt = row[0].t; let rest = row.slice(1), heso = '', cap = '';
    [heso, rest] = layCot(rest, hX); [cap, rest] = layCot(rest, cX);
    if (hX != null && cX != null && cX - hX > 55) rest = rest.filter(c => !(c.x > hX - 10 && c.x < cX - 10 && /^\d+([.,]\d*)?$/.test(c.t))); // bảng có thêm cột khác (Hoàn MB, Thưởng Kim...) giữa Hệ số và Cấp thì bỏ số rác đó đi, không để dính vào ingame
    if (!heso) { const cuoi = rest[rest.length - 1]; if (cuoi && /^\d+([.,]\d*)?$/.test(cuoi.t) && cuoi.x > bIngame && (pX == null || cuoi.x < pX)) { heso = cuoi.t.replace(',', '.'); rest = rest.slice(0, -1); } }
    const ranhPhai = pX != null ? (hX != null ? hX - 20 : pX) : Infinity; // ranh ingame/môn phái neo theo cột Hệ số (hX) vì giá trị Môn Phái nhiều khi tràn sang trái so với tiêu đề
    const congRong = hX != null && cX != null && cX - hX > 55; // bảng có thêm cột khác (Hoàn MB, Thưởng Kim...) chen giữa Hệ số và Cấp -> khả năng có thêm cột Vai Trò ngay sau Môn Phái, phải lấy hẹp lại
    const bPhai = ranhPhai, hetPhai = pX != null ? ranhPhai + (congRong ? 150 : 250) : -1; // cột môn phái, chỉ lấy trong khoảng vừa đủ để khỏi dính bảng số liệu khác bên phải, nới rộng hơn khi không có cột nào khác sau Môn Phái để tên 2 chữ (Đường Môn...) không bị cắt
    const zalo = rest.filter(c => c.x < bIngame).map(c => c.t).join(' '), ingame = rest.filter(c => c.x >= bIngame && c.x < bPhai).map(c => c.t).join(' '), phai = pX != null ? rest.filter(c => c.x >= bPhai && c.x < hetPhai).map(c => c.t).join(' ') : '';
    if ((zalo || ingame) && ingame !== '-') list.push({ stt, zalo, ingame, heso, cap, phai });
  }
  return list;
}
async function docExcelKS(f) {
  if (!window.XLSX) await taiTV('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
  const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }), rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
  const iH = rows.findIndex(r => r.some(c => capCot(c))); if (iH < 0) return [];
  const cot = rows[iH].map(capCot);
  return rows.slice(iH + 1).map(r => { const o = {}; cot.forEach((c, i) => { if (c) o[c] = String(r[i] == null ? '' : r[i]).trim(); }); return o; }).filter(o => (o.stt || o.ingame) && o.ingame !== '-');
}
async function docPdfKS(f) {
  if (!window.pdfjsLib) { await taiTV('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; }
  const doc = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise; let items = [];
  for (let p = 1; p <= doc.numPages; p++) { const pg = await doc.getPage(p), tc = await pg.getTextContent(); items = items.concat(tc.items.map(it => ({ t: it.str, x: it.transform[4], y: it.transform[5] - (p - 1) * 1e5 }))); }
  return tachCot(items);
}
async function docAnhMotKS(f) {
  if (!window.Tesseract) await taiTV('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
  const im = await taiAnh(f); let w;
  try { w = await Tesseract.createWorker(['vie', 'eng']); await w.setParameters({ tessedit_pageseg_mode: '6' }); const r = await w.recognize(im); await w.terminate();
    return tachCot((r.data.words || []).map(wd => ({ t: wd.text, x: wd.bbox.x0, y: -wd.bbox.y0 }))); } finally { URL.revokeObjectURL(im.u); }
}
async function docAnhKS(fs) { let list = []; for (const f of fs) list = list.concat(await docAnhMotKS(f)); return list; }
async function veKhaoSatForm() {
  const k = await goi('xemKhaoSat'); S.ks = k; const N = l => k.list.filter(x => l.includes(x.loai)), xem = N(['CAN_XEM', 'DOI_TEN']), moi = N(['MOI']), cn = N(['CAP_NHAT']), t = S.tabKs || 'xem', ds = { xem, moi, khop: k.list.filter(x => ['CAP_NHAT', 'KHOP'].includes(x.loai)) }[t];
  return [k.list.length + ' câu trả lời từ Google Form.', h`<div class="g3 so3">${[['khop', 'Khớp', cn.length + N(['KHOP']).length], ['moi', 'Người mới', moi.length], ['xem', 'Cần xem', xem.length]].map(c => h`<button class="chip ${t === c[0] ? 'on' : ''}" aria-pressed="${t === c[0] ? 'true' : 'false'}" data-a="tabKs" data-v="${c[0]}"><b>${c[2]}</b><small>${c[1]}</small></button>`)}</div>
  ${t === 'xem' ? xem.map(d => h`<article class="card"><div><strong>${d.ingame}</strong> <span class="sub" style="display:inline">· ${d.zalo || 'thiếu Zalo'} · ${d.phai}</span><span class="sub">${d.lyDo}</span></div><div class="g2">${d.stt ? h`<button class="btn sm" data-a="ks1" data-v="${d.dong}" data-s="${d.stt}">Là STT ${d.stt}</button>` : h`<button class="btn sm" data-a="ks1" data-v="${d.dong}" data-s="?">Chọn thành viên</button>`}<button class="btn sm" data-a="ks1" data-v="${d.dong}" data-s="">Người mới</button></div></article>`) : ds.length > 0 && h`<div class="ds">${ds.map(d => h`<div class="row"><span><strong>${d.stt ? d.stt + '. ' : ''}${d.ingame}</strong><span class="sub">${[d.zalo, d.phai, d.cap && 'cấp ' + d.cap].filter(Boolean).join(' · ')}</span>${(d.thayDoi || []).length > 0 && h`<span class="sub">${d.thayDoi.join('; ')}</span>`}</span></div>`)}</div>`}
  ${!ds.length && h`<p class="none">Không có ai trong mục này.</p>`}${cn.length + moi.length > 0 && h`<button class="btn main big" data-a="ksHet">Cập nhật ${cn.length}, thêm ${moi.length} người mới</button>`}
  ${k.chuaKhaoSat.length > 0 && h`<details class="xo"><summary>${k.chuaKhaoSat.length} người chưa làm khảo sát</summary>${k.chuaKhaoSat.map(c => h`<div>${c.stt}. ${c.ingame}</div>`)}</details>`}`];
}
async function veKhaoSat() {
  const t = S.ksSub || 'file';
  if (t === 'form') { const [phu, than] = await veKhaoSatForm(); return [phu, h`${seg([['file', 'Từ file'], ['form', 'Từ Google Form']], t, 'ksSub', 'Nguồn danh sách')}${than}`]; }
  return ['Đọc STT, Tên Zalo, Tên Ingame, Hệ số từ file để thêm hoặc cập nhật thành viên', h`${seg([['file', 'Từ file'], ['form', 'Từ Google Form']], t, 'ksSub', 'Nguồn danh sách')}
  <div class="box"><p>Chọn file Excel (.xlsx) hoặc PDF danh sách thành viên/chấm công của bang. App đọc xong cho xem trước để sửa lại chỗ chưa đúng, chưa ghi gì cho tới khi bạn xác nhận.</p>
  <label class="btn main big" style="margin-top:10px">${ic('anh', 22, 2.2)}Chọn file<input class="an" type="file" id="fks" accept=".xlsx,.xls,.pdf"></label></div>
  <div id="ksxem"></div>
  <details style="margin-top:14px"><summary style="min-height:44px;cursor:pointer">Xoá toàn bộ danh sách để nạp lại từ đầu</summary><p class="sub">Dùng khi danh sách đang rối, muốn bỏ hết và nạp file mới hoàn toàn sạch. Không ảnh hưởng công đã chấm các tuần trước. Chỉ tài khoản chủ làm được.</p><button class="btn chu" data-a="xoaDS">Xoá toàn bộ danh sách bang</button></details>`, false, () => { const e = $('#fks'); if (e) e.onchange = e2 => { const fs = [...e2.target.files]; if (fs.length) docFileKS(fs); }; }];
}
async function docFileKS(fs) {
  const f = fs[0], ten = f.name.toLowerCase();
  $('#ksxem').innerHTML = out(h`<p class="sub">Đang đọc ${f.name}...</p>`);
  try {
    let list;
    if (/\.(xlsx|xls)$/.test(ten)) list = await docExcelKS(f);
    else if (f.type === 'application/pdf' || /\.pdf$/.test(ten)) list = await docPdfKS(f);
    else { $('#ksxem').innerHTML = out(h`<p class="bad">Chỉ đọc được file Excel (.xlsx) hoặc PDF.</p>`); return; }
    if (!list.length) { $('#ksxem').innerHTML = out(h`<p class="bad">Không đọc được dòng nào từ file này. Kiểm tra file có đúng bảng danh sách không, hoặc thử file khác.</p>`); return; }
    S.ksList = list; xemTruocKS();
  } catch (e) { $('#ksxem').innerHTML = out(h`<p class="bad">${e.message || 'Đọc file lỗi'}</p>`); }
}
