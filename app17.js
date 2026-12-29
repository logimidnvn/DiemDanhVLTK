/* Bán hệ thống cho bang khác: tạo tài khoản dùng thử (#dangky), chờ duyệt, dải đếm hạn, gia hạn bằng QR; trang Thương mại cho tài khoản chủ.
   Công tắc tắt thì khách không thấy gì, hai bang sẵn có không đổi. Kiểu dáng ở thuongmai.css. Nạp trước app1.js nên chỉ khai báo. */
const tmTien = n => so(n) + 'đ', tmNgay = d => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4), tmGio = t => { const d = new Date(Date.parse(t) + 252e5).toISOString(); return d.slice(11, 16) + ', ' + ngan(d.slice(0, 10)); };
const tmHan = () => (chu() ? null : (S.bang.find(b => b.id === S.g) || {}).han), tmKhoa = () => !!(tmHan() || {}).khoa, tmLink = () => location.href.split(/[?#]/)[0] + '#dangky', laDangKy = () => location.hash === '#dangky';
const tmLogo = (k, c) => h`<span class="tm-logo ${c || ''}">${ic(k, 34, 2.4)}</span>`;

/* ----- ô mật khẩu có nút mắt, ô nhập lại ----- */
const oMK = (n, l, a = '', p) => h`<div class="f"><label class="mkl" for="mk_${n}">${l}</label><span class="mkw"><input id="mk_${n}" name="${n}" type="password" autocapitalize="none" spellcheck="false" ${new Raw(a)}><button type="button" class="mke" data-a="mkMat" aria-label="Hiện mật khẩu" aria-pressed="false">${ic('mat', 24, 2)}</button></span>${p && h`<span class="sub">${p}</span>`}</div>`;
/** Hai ô: mật khẩu mới và nhập lại. Khớp hay chưa báo ngay dưới ô thứ hai; chưa khớp thì trình duyệt không cho gửi */
const oMK2 = (n, l, a, p) => h`${oMK(n, l, a + ' autocomplete="new-password"', p)}${oMK(n + '2', 'Nhập lại ' + l.charAt(0).toLowerCase() + l.slice(1), 'required maxlength="40" autocomplete="new-password" data-lai="' + n + '"', h`<span id="mks_${n}" role="status"></span>`)}`;
document.addEventListener('input', e => { const f = e.target.form, l = f && f.querySelector('#dkl'); if (l) l.textContent = ''; const b = f && f.querySelector('[data-lai]'); if (!b || (e.target !== b && e.target.name !== b.dataset.lai)) return; const s = $('#mks_' + b.dataset.lai), k = b.value.trim() === f[b.dataset.lai].value.trim(); b.setCustomValidity(k ? '' : 'Hai mật khẩu chưa khớp nhau'); s.textContent = !b.value ? '' : k ? 'Hai mật khẩu khớp nhau' : 'Hai mật khẩu chưa khớp'; s.className = k ? 'ok' : 'bad'; });
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.mke')) e.preventDefault(); }); // bấm mắt mà bàn phím không tụt

/* ----- vào bằng mật khẩu tạm ----- */
/** d: { lan, toiDa }. Lần cuối bắt buộc đổi. S.key đang giữ mật khẩu tạm vừa gõ, không ghi xuống máy */
function veMKTam(d, lau) {
  const het = d.lan >= d.toiDa, tam0 = S.key, con = d.toiDa - d.lan; document.title = 'Đổi mật khẩu - Điểm Danh Jx1'; scrollTo(0, 0);
  app.innerHTML = out(h`<div class="tm-dk"><form id="fmt">${tmLogo('khoa', het ? 'r' : 'c')}<div><h1>${het ? 'Cần đổi mật khẩu' : 'Nên đổi mật khẩu'}</h1><p class="sub fs15">${het ? 'Đây là lần cuối dùng mật khẩu tạm. Đổi xong mới vào được.' : 'Bạn đang dùng mật khẩu tạm, lần ' + d.lan + ' trên ' + d.toiDa + '. Còn vào được ' + con + ' lần nữa.'}</p></div>
  <div class="mkv ${het ? 'r' : ''}" role="img" aria-label="Đã dùng ${d.lan} trên ${d.toiDa} lần">${Array.from({ length: d.toiDa }, (_, i) => h`<i class="${i < d.lan ? 'on' : ''}"></i>`)}</div>
  <input type="text" name="u" value="${S.user}" autocomplete="username" hidden><div class="box tm-o">${oMK2('moi', 'Mật khẩu mới', 'required minlength="8" maxlength="40"', 'Từ 8 ký tự')}</div><p class="bad" id="dkl" role="alert"></p>
  <button class="btn main big">Đổi mật khẩu và vào</button>${!het && h`<button type="button" class="btn" id="mktSau">Để sau, vào luôn</button>`}<button type="button" class="btn chu" data-a="tmVe">Đăng nhập tài khoản khác</button></form></div>`);
  const f = $('#fmt'), nut = [...f.querySelectorAll('.btn')], lam1 = async viec => { nut.forEach(b => { b.disabled = true; }); $('#dkl').textContent = ''; try { S.key = await viec(); await vao(lau === undefined ? true : lau); } catch (x) { S.key = tam0; if (x.don) return veMKTam(x.don, lau); if (!$('#dkl')) return veLogin(x.message); nut.forEach(b => { b.disabled = false; }); $('#dkl').textContent = x.message; } };
  f.onsubmit = e => { e.preventDefault(); const moi = f.moi.value.trim(); lam1(async () => { soat(await gui({ action: 'doiMKTam', moi })); return moi; }); };
  if (!het) $('#mktSau').onclick = () => lam1(async () => soat(await gui({ action: 'vaoTam' })).phien);
}
/** Bảng hiện mật khẩu tạm vừa cấp, chỉ hiện 1 lần. k: { id, ten, mk, toiDa } */
function mkTamXong(k, ai, xong) {
  const tin = 'Mật khẩu tạm vào Điểm Danh Jx1\nLink: ' + location.href.split(/[?#]/)[0] + '\nTên đăng nhập: ' + k.id + '\nMật khẩu tạm: ' + k.mk + '\nDùng được tối đa ' + k.toiDa + ' lần, trong 7 ngày. Vào rồi đổi mật khẩu ngay nhé.';
  tam('Đã cấp mật khẩu tạm', h`Cho tài khoản <b>${k.id}</b>`, h`<div class="mkt"><span>Mật khẩu tạm</span><b>${k.mk.slice(0, 3)} ${k.mk.slice(3)}</b></div><p class="sub fs15">Dùng được tối đa ${k.toiDa} lần đăng nhập. App nhắc đổi mật khẩu mỗi lần vào, lần thứ ${k.toiDa} bắt buộc đổi.</p><button type="button" class="btn main big" data-a="chep" data-v="${tin}">${ic('chep', 20, 2)}Chép tin gửi ${ai}</button><p class="sub">Đóng bảng này là không xem lại được, chỉ cấp mới.</p>`, xong);
}

/* ----- thư ký: bang trưởng thuê tự tạo, tối đa 2 người ----- */
const TK_VIEC = { CHAM_CONG: 'Chấm công, thành viên', TINH_LUONG: 'Lương, thu chi, đấu giá' };
async function veThuKy() {
  if (chu()) return ['', h`<p class="none">Trang này dành cho bang trưởng thuê phần mềm. Bang của bạn thêm người ở Người dùng và quyền.</p>`]; const r = await goi('xemThuKy', {}), n = r.list.length;
  return ['Mỗi bang tối đa ' + r.toiDa + ' thư ký', h`${r.list.map(t => h`<section class="box dcg10"><div class="tm-ct"><span><strong>${t.ten}</strong><span class="sub fs15">Tên đăng nhập ${t.id}</span><span class="sub fs15">${t.viec.map(v => TK_VIEC[v]).join('. ')}</span></span><em class="tm-n ${t.tam ? 'c' : 'x'}">${t.tam ? 'Mật khẩu tạm' : 'Đang dùng'}</em></div><div class="g2 tk-n"><button type="button" class="btn" data-a="tkXoa" data-v="${t.id}" data-t="${t.ten}">Xoá</button><button type="button" class="btn nhat" data-a="tkCap" data-v="${t.id}" data-t="${t.ten}">Cấp lại mật khẩu</button></div></section>`)}
  ${n < r.toiDa ? h`<button type="button" class="btn main big" data-a="tkThem">+ Thêm thư ký (${n}/${r.toiDa})</button>` : h`<div class="box"><p class="sub fs15">Đã đủ ${r.toiDa} thư ký. Xoá bớt một người để thêm người mới.</p></div>`}<p class="sub fs15">Thư ký không gia hạn, không thêm thư ký khác và không đổi được cài đặt của bang.</p>`];
}

/* ----- tạo tài khoản, chờ duyệt ----- */
/** Dòng "Chưa có tài khoản" ở màn đăng nhập: chỉ hiện khi đang mở bán */
async function tmMoiDK() { try { const r = await gui({ action: 'moDangKy' }), e = $('#tmdk'); if (r.mo && e) e.innerHTML = out(h`<button class="btn wide nhat" type="button" data-a="tmDK">Tạo tài khoản, dùng thử ${r.ngay} ngày</button>`); } catch { /* không có mạng thì thôi */ } }
async function veDangKy() {
  document.title = 'Tạo tài khoản - Điểm Danh Jx1'; app.innerHTML = out(h`<div class="login"><div class="sheet">${XUONG}</div></div>`); let r;
  try { r = await gui({ action: 'moDangKy' }); } catch (e) { app.innerHTML = out(h`<div class="login"><div class="sheet"><h1>Chưa tải được</h1><p class="sub">${e.message}</p><button class="btn main big" data-a="tmDK">Thử lại</button></div></div>`); return; }
  if (!r.mo) { app.innerHTML = out(h`<div class="login"><div class="sheet"><h1>Chưa mở đăng ký</h1><p class="sub fs15">Hiện chưa nhận thêm bang mới. Bạn quay lại sau nhé.</p><button class="btn main big" data-a="tmVe">Đăng nhập</button></div></div>`); return; }
  app.innerHTML = out(h`<div class="tm-dk"><form id="fdk" novalidate>${tmLogo('xong')}<div><h1>Dùng thử miễn phí ${r.ngay} ngày</h1><p class="sub fs15">Tạo tài khoản cho bang của bạn. Chưa cần trả tiền.</p></div>
  <div class="box tm-o">${o('bang', 'Tên bang', '', 'required maxlength="40" autocomplete="off"')}<div class="g2">${o('server', 'Server', '', 'maxlength="20" autocomplete="off" placeholder="S5"')}${o('soNguoi', 'Số người', '', 'required inputmode="numeric" autocomplete="off" placeholder="80"')}</div>${o('zalo', 'Số Zalo của bạn', '', 'required type="tel" inputmode="tel" autocomplete="tel" placeholder="0900000000"')}<p class="sub">Để admin liên hệ khi cần.</p></div>
  <div class="box tm-o">${o('id', 'Tên đăng nhập', '', 'required maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false"')}<p class="sub">Chữ thường và số, 3 đến 20 ký tự.</p>${oMK2('matKhau', 'Mật khẩu', 'required maxlength="40"', 'Từ 8 ký tự. Đừng dùng mật khẩu tài khoản game.')}</div>
  <p class="bad" id="dkl" role="alert"></p><button class="btn main big">Tạo tài khoản</button><p class="sub tac">Không cần cài app, không hỏi tài khoản game.</p><button type="button" class="btn chu" data-a="tmVe">Đã có tài khoản? Đăng nhập</button></form></div>`);
  $('#fdk').onsubmit = async e => {
    e.preventDefault(); const f = e.target, q = Object.fromEntries(new FormData(f)), nut = f.querySelector('.main'), loi = (n, t) => { $('#dkl').textContent = t; if (n) f[n].focus(); };
    q.id = q.id.trim().toLowerCase(); q.matKhau = q.matKhau.trim();
    if (!q.bang.trim()) return loi('bang', 'Nhập tên bang'); if (!(+q.soNguoi > 0)) return loi('soNguoi', 'Nhập số người trong bang'); if (!/^0\d{9}$/.test(q.zalo.replace(/[\s.]/g, ''))) return loi('zalo', 'Số Zalo gồm 10 số, bắt đầu bằng 0');
    if (!/^[a-z0-9]{3,20}$/.test(q.id)) return loi('id', 'Tên đăng nhập 3 đến 20 ký tự, chỉ chữ thường và số, không dấu'); if (q.matKhau.length < 8) return loi('matKhau', 'Mật khẩu cần từ 8 ký tự'); if (q.matKhau2.trim() !== q.matKhau) return loi('matKhau2', 'Hai mật khẩu chưa khớp nhau'); delete q.matKhau2;
    nut.disabled = true; loi('', ''); try { soat(await gui({ action: 'dangKy', ...q })); } catch (x) { nut.disabled = false; return loi(/đăng nhập/.test(x.message) ? 'id' : '', x.message); }
    S.user = q.id; S.key = q.matKhau; nho.ghi('vl_user', S.user, true); nho.ghi('vl_key', S.key, true); history.replaceState(null, '', location.pathname + location.search); await vao(true);
  };
}
/** d: { code, don, lienHe, ngay } máy chủ trả về khi đăng nhập bằng tài khoản chưa duyệt */
function veChoDuyet(d) {
  document.title = 'Chờ duyệt - Điểm Danh Jx1'; const x = d.don, cho = d.code === 'CHO_DUYET', b = (c, n, t, p) => h`<li><i class="${c}">${n}</i><div><b>${t}</b><span class="sub fs15">${p}</span></div></li>`; scrollTo(0, 0);
  app.innerHTML = out(h`<div class="tm-dk"><div class="tm-c">${tmLogo(cho ? 'dho' : 'dong', cho ? 'c' : 'r')}<div><h1>${cho ? 'Đang chờ duyệt' : 'Chưa được duyệt'}</h1><p class="sub fs15">${cho ? 'Tài khoản đã tạo xong. Admin duyệt là bạn vào dùng được ngay.' : x.lyDo ? 'Lý do: ' + x.lyDo : 'Nhắn admin để biết thêm, hoặc đăng ký lại.'}</p></div>
  ${cho && h`<ol class="box tm-b">${b('x', ic('xong', 18, 3), 'Đã gửi đăng ký', tmGio(x.luc))}${b('p', '2', 'Admin xem và duyệt', 'Mở lại trang này để biết kết quả')}${b('', '3', 'Bắt đầu ' + d.ngay + ' ngày dùng thử', 'Ngày chờ duyệt không bị tính')}</ol>`}
  <div class="ds"><div class="row"><span class="sub fs15">Bang</span><b>${x.bang}${x.server ? ', ' + x.server : ''}</b></div><div class="row"><span class="sub fs15">Tên đăng nhập</span><b>${x.id}</b></div><div class="row"><span class="sub fs15">Zalo</span><b>${x.zalo}</b></div></div>
  ${cho ? h`<button type="button" class="btn nhat big" data-a="tmHoi">Xem đã duyệt chưa</button>` : h`<button type="button" class="btn main big" data-a="tmDK">Đăng ký lại</button>`}${tmNhan(d.lienHe)}<button type="button" class="btn chu" data-a="tmVe">Đăng nhập tài khoản khác</button></div></div>`);
}
const tmNhan = z => z && h`<a class="btn wide" href="https://zalo.me/${z}" target="_blank" rel="noopener">Nhắn admin qua Zalo</a>`;

/* ----- dải đếm hạn, màn hết hạn ----- */
function tmDai(t) {
  const x = tmHan(); if (!x || t === 'giahan' || (x.khoa && t === 'cham') || (!x.nhac && (x.loai === 'TRA' || (t !== 'cham' && t !== 'luong')))) return ''; // còn xa hạn thì chỉ hiện ở 2 trang chính
  const thu = x.loai === 'THU';
  return h`<a class="tm-dai ${x.khoa || !x.con ? 'r' : x.nhac ? 'c' : ''}" href="#giahan"><span class="tm-so"><b>${Math.max(0, x.con)}</b>ngày</span><span class="tm-t"><b>${x.khoa ? 'Đã hết hạn' : !x.con ? 'Hết hạn hôm nay' : x.nhac ? 'Sắp hết hạn' : 'Đang dùng thử'}</b><span>${x.khoa ? 'Từ ' + tmNgay(cong(x.het, 1)) : !x.con ? 'Khoá sau 23:59' : (thu ? 'Thử tới ' : 'Dùng tới ') + tmNgay(x.het)}</span></span><em>Gia hạn</em></a>`;
}
function veHetHan() {
  const x = tmHan(), d = (k, t, c) => h`<div class="row tm-k"><span class="${c}">${ic(k, 22, 2.4)}</span><span>${t}</span></div>`;
  return ['Bang ' + tenBang(), h`<section class="box tm-hh">${tmLogo('khoa', 'r')}<div><h2>Đã hết hạn</h2><p class="sub fs15">${x.loai === 'THU' ? 'Dùng thử' : 'Gói đang dùng'} hết ngày ${tmNgay(x.het)}. Dữ liệu của bang vẫn còn nguyên.</p></div><a class="btn main big" href="#giahan">Gia hạn để dùng tiếp</a></section>
  <section class="dsev"><h2>Vẫn xem được</h2><div class="ds">${d('xong', 'Công, lương, thu chi các tuần cũ', 'ok')}${d('xong', 'Phiếu lương của người chơi', 'ok')}</div></section>
  <section class="dsev"><h2>Tạm khoá tới khi gia hạn</h2><div class="ds">${d('khoa', 'Chấm công và chốt lương', 'bad')}${d('khoa', 'Trả giá ở sàn đấu', 'bad')}${d('khoa', 'Bot Zalo gửi tin', 'bad')}</div></section>`];
}

/* ----- gia hạn bằng QR ----- */
let GH = null, ghHen = 0; // { n: số tháng, r: thông tin gói, don, toi: lúc thôi tự hỏi }
/** Chuỗi VietQR (EMVCo) có sẵn số tiền và nội dung, app ngân hàng nào ở Việt Nam cũng đọc được */
function vietQR(bin, tk, soTien, nd) {
  const f = (i, v) => i + String(v.length).padStart(2, '0') + v, s = f('00', '01') + f('01', '12') + f('38', f('00', 'A000000727') + f('01', f('00', bin) + f('01', tk)) + f('02', 'QRIBFTTA')) + f('53', '704') + f('54', String(soTien)) + f('58', 'VN') + f('62', f('08', nd)) + '6304';
  let c = 0xffff; for (const k of s) { c ^= k.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return s + c.toString(16).toUpperCase().padStart(4, '0');
}
async function ghAnh(d) {
  if (!window.qrcode) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'qr.js?v=1'; s.onload = ok; s.onerror = () => { s.remove(); ko(new Error('Chưa tải được mã QR, kiểm tra mạng rồi thử lại')); }; document.head.append(s); });
  const q = qrcode(0, 'M'); q.addData(vietQR(d.bank.bin, d.bank.so, d.tien, d.nd)); q.make(); const n = q.getModuleCount(), o1 = 12, le = 4, c = document.createElement('canvas'); c.width = c.height = (n + le * 2) * o1; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + le) * o1, (y + le) * o1, o1, o1); return c.toDataURL('image/png');
}
async function veGiaHan() {
  if (chu() || !(S.bang.find(b => b.id === S.g) || {}).han) { const c = chu(); return ['Bang ' + tenBang(), h`<p class="none">${c ? 'Bang của khách gia hạn ở trang Thương mại.' : 'Bang này không có hạn dùng, không cần gia hạn.'}</p>`]; }
  const r = await goi('xemGiaHan', {}), h0 = r.han; if (!h0) return ['Bang ' + tenBang(), h`<p class="none">Bang này không có hạn dùng, không cần gia hạn.</p>`];
  const cu = GH && GH.g === S.g ? GH : { g: S.g, n: 1 }; GH = cu; GH.r = r;
  if (GH.don && GH.don.xong) return ['Bang ' + tenBang(), ghXong()];
  const g = r.goi.find(x => x.thang === GH.n), quyen = co('ADMIN_BANG'), phu = h0.khoa ? 'Đã hết hạn ngày ' + tmNgay(h0.het) : (h0.loai === 'THU' ? 'Đang dùng thử tới ' : 'Đang dùng tới ') + tmNgay(h0.het);
  const than = !quyen ? h`<p class="none">Nhờ tài khoản quản trị của bang gia hạn.</p>` : !r.coBank ? h`<div class="box"><p>Chưa trả tiền tự động được. Nhắn admin để gia hạn.</p></div>${tmNhan(r.lienHe)}`
    : h`<div class="g3">${r.goi.map(x => h`<button type="button" class="tm-goi" aria-pressed="${x.thang === GH.n ? 'true' : 'false'}" data-a="ghChon" data-v="${x.thang}"><b>${x.thang} tháng</b><span>${tmTien(x.tien)}</span></button>`)}</div><div id="ghq">${ghThe()}</div><p class="sub fs15 tac">Tiền vào là tự gia hạn tới <b>${tmNgay(g.den)}</b>.${h0.khoa ? '' : ' Ngày còn lại được cộng tiếp.'}</p>${tmNhan(r.lienHe)}`;
  return [phu, than, false, () => { if (quyen && r.coBank) ghTao(); }];
}
function ghThe() {
  const d = GH.don; if (GH.loi) return h`<div class="alert"><p>${GH.loi}</p><button type="button" class="btn" data-a="ghLai">Thử lại</button></div>`; if (!d || d.thang !== GH.n || !GH.anh) return h`<div class="box tm-qr"><div class="to">${tmTien(GH.r.goi.find(x => x.thang === GH.n).tien)}</div><div class="tm-anh cho" role="status" aria-label="Đang tạo mã QR"></div></div>`;
  const dg = (t, v, c) => h`<div class="row"><span class="sub fs15">${t}</span>${c ? h`<button type="button" class="btn sm nhat" data-a="chep" data-v="${c}">${v}${ic('chep', 17, 2)}</button>` : h`<b>${v}</b>`}</div>`;
  return h`<div class="box tm-qr"><div class="to">${tmTien(d.tien)}</div><img class="tm-anh" src="${GH.anh}" alt="Mã QR chuyển ${tmTien(d.tien)}, nội dung ${d.nd}"><p class="sub fs15 tac">Quét bằng app ngân hàng, số tiền và nội dung điền sẵn.</p><a class="btn nhat wide" href="${GH.anh}" download="gia-han-${d.nd}.png">Lưu ảnh QR về máy</a>
  <div class="tm-tk">${dg('Ngân hàng', d.bank.ten)}${dg('Chủ tài khoản', d.bank.chu)}${dg('Số tài khoản', d.bank.so, d.bank.so)}${dg('Số tiền', tmTien(d.tien), String(d.tien))}${dg('Nội dung', d.nd, d.nd)}</div><p class="sub fs15 tac">Giữ đúng nội dung <b>${d.nd}</b> thì máy mới nhận ra.</p></div><div class="tm-cho" role="status">${GH.nghi ? h`<span><b>Chưa thấy tiền vào</b><span>Đã chuyển rồi thì bấm kiểm tra lại</span></span><button type="button" class="btn sm" data-a="ghHoi">Kiểm tra</button>` : h`<i></i><span><b>Đang chờ tiền vào</b><span>Chuyển xong đợi vài giây, trang tự đổi</span></span>`}</div>`;
}
const ghXong = () => { const d = GH.don; return h`<section class="box tm-xong"><span>${ic('xong', 50, 3)}</span><h2>Đã nhận tiền</h2><p class="sub fs15">Hệ thống tự gia hạn, bạn dùng tiếp ngay.</p></section><div class="ds"><div class="row"><span class="sub fs15">Số tiền</span><b>${tmTien(d.tien)}</b></div><div class="row"><span class="sub fs15">Gói</span><b>${d.thang} tháng</b></div><div class="row"><span class="sub fs15">Dùng tới</span><b>${tmNgay(d.den)}</b></div><div class="row"><span class="sub fs15">Nội dung</span><b>${d.nd}</b></div></div><button type="button" class="btn main big" data-a="ghVao">Vào quản lý bang</button>`; };
const ghVe = () => { const e = $('#ghq'); if (e && GH) e.innerHTML = out(ghThe()); };
async function ghTao() {
  const G = GH, n = G.n; if (G.don && G.don.thang === n && G.anh) return ghTheoDoi(); G.loi = '';
  try { const r = await goi('taoDonTT', { thang: n }, 1), anh = await ghAnh(r.don); if (GH !== G || G.n !== n) return; G.don = r.don; G.anh = anh; G.nghi = false; G.toi = Date.now() + 9e5; } catch (e) { if (GH !== G || G.n !== n) return; G.loi = e.message; }
  ghVe(); if (!G.loi) ghTheoDoi();
}
/** Hỏi máy chủ 5 giây 1 lần, tối đa 15 phút, chỉ khi trang đang mở trước mặt */
function ghTheoDoi() { clearTimeout(ghHen); const G = GH; if (!G || !G.don || G.don.xong) return; if (Date.now() > G.toi) { G.nghi = true; return ghVe(); } ghHen = setTimeout(async () => { if (GH !== G || S.t !== 'giahan') return; if (!document.hidden) await ghXet(); if (GH === G && S.t === 'giahan') ghTheoDoi(); }, 5000); }
async function ghXet() {
  const G = GH, d = G && G.don; if (!d) return false; let r; try { r = await goi('xemGiaHan', { ma: d.ma }, 1); } catch { return false; } if (GH !== G || G.don !== d || !r.don.xong) return false;
  G.don = r.don; xoaNho(); try { const t = await goi('toi', {}, 1); S.bang = t.bang; } catch { /* lần tải sau sẽ mới */ } if (S.t === 'giahan') { await ve(); scrollTo(0, 0); } chuong(); return true;
}

/* ----- tài khoản chủ: công tắc, duyệt bang ----- */
let TM = null, TML = 'tat';
const tmNhanHan = b => (b.loai === 'FREE' ? ['g', 'Miễn phí'] : b.con < 0 ? ['r', 'Hết hạn'] : [b.con <= TM.cai.nhac ? 'c' : b.loai === 'THU' ? 'p' : 'x', b.con ? 'Còn ' + b.con + ' ngày' : 'Hết hôm nay']);
async function veThuongMai() {
  if (!chu()) return ['', h`<p class="none">Chỉ tài khoản chủ xem được.</p>`]; const r = TM = await goi('xemThuongMai', {}), c = r.cai, bat = c.bat;
  const L = { tat: r.bang, thu: r.bang.filter(b => b.loai === 'THU' && b.con >= 0), tra: r.bang.filter(b => b.loai === 'TRA' && b.con >= 0), het: r.bang.filter(b => b.loai !== 'FREE' && b.con < 0), free: r.bang.filter(b => b.loai === 'FREE') }; if (!L[TML].length) TML = 'tat';
  const truoc = t => { const p = Math.max(0, Math.round((Date.now() - Date.parse(t)) / 6e4)); return p < 60 ? p + ' phút trước' : p < 1440 ? Math.round(p / 60) + ' giờ trước' : Math.round(p / 1440) + ' ngày trước'; };
  return ['Chỉ tài khoản chủ thấy trang này', h`<section class="box dcg10"><div class="tm-ct"><span><strong>Mở bán cho bang khác</strong><span class="sub fs15">${bat ? 'Đang mở. Ai có link cũng đăng ký được, bạn duyệt mới vào.' : 'Đang tắt. Hệ thống chạy như cũ.'}</span></span>${sw('tmBat', bat, 'Mở bán cho bang khác')}</div>${bat && h`<button type="button" class="btn nhat wide" data-a="chep" data-v="${tmLink()}">${ic('chep', 18, 2)}Chép link đăng ký</button>`}</section>
  <div class="ds">${di('giatien', 'Giá và nhận tiền', h`${tmTien(c.gia)} mỗi tháng, thử ${c.ngay} ngày${!c.bank ? h`. <b class="bad">Chưa có tài khoản nhận tiền</b>` : !c.coKhoa ? h`. <b class="bad">Chưa nối SePay</b>` : r.xem.length ? h`. <b class="bad">${r.xem.length} khoản cần xem</b>` : ''}`)}</div>
  ${bat ? h`<div class="g2"><div class="box tm-s"><span class="sub fs15">Đang trả phí</span><b class="to">${L.tra.length}</b><span class="sub fs15">bang</span></div><div class="box tm-s"><span class="sub fs15">Thu tháng ${+homNay().slice(5, 7)}</span><b class="to">${so(r.thu / 1000)}</b><span class="sub fs15">nghìn đồng</span></div></div>
  <section class="dsev"><h2>Chờ duyệt (${r.cho.length})</h2>${r.cho.length ? r.cho.map(x => h`<div class="box dcg10"><div class="tm-ct"><span><strong>${x.bang}</strong><span class="sub fs15">${x.server ? x.server + ', ' : ''}${x.so} người. Tên đăng nhập ${x.id}</span><span class="sub fs15">Zalo <a href="https://zalo.me/${x.zalo}" target="_blank" rel="noopener">${x.zalo}</a></span></span><span class="sub">${truoc(x.luc)}</span></div><div class="g2"><button type="button" class="btn" data-a="tmTu" data-v="${x.id}">Từ chối</button><button type="button" class="btn main" data-a="tmDuyet" data-v="${x.id}">Duyệt</button></div></div>`) : h`<div class="box"><p class="sub fs15">Không có bang nào chờ duyệt.</p></div>`}</section>
  <section class="dsev"><h2>Các bang</h2><div class="tm-loc">${[['tat', 'Tất cả'], ['thu', 'Dùng thử'], ['tra', 'Trả phí'], ['het', 'Hết hạn'], ['free', 'Miễn phí']].filter(x => x[0] === 'tat' || L[x[0]].length).map(x => h`<button type="button" aria-pressed="${TML === x[0] ? 'true' : 'false'}" data-a="tmLoc" data-v="${x[0]}">${x[1]} ${L[x[0]].length}</button>`)}</div>
  <div class="ds">${L[TML].map(b => { const n = tmNhanHan(b), t = h`<span><strong>${b.ten}</strong><span class="sub">${b.loai === 'FREE' ? 'Không có hạn dùng' : (b.loai === 'THU' ? 'Thử tới ' : 'Dùng tới ') + tmNgay(b.het)}</span></span><em class="tm-n ${n[0]}">${n[1]}</em>`; return b.loai === 'FREE' ? h`<div class="row">${t}</div>` : h`<button type="button" class="row cdr" data-a="tmBang" data-v="${b.id}">${t}${ic('phai', 20, 2.2)}</button>`; })}</div></section>`
    : h`<section class="box dcg10"><h2>Khi đang tắt</h2><p class="sub fs15">Trang đăng ký không mở. Không đếm hạn, không thu tiền, không khoá bang nào.</p><p class="sub fs15">${r.bang.filter(b => b.loai === 'FREE').map(b => b.ten).join(' và ')} luôn miễn phí, bật hay tắt đều không đổi.</p></section>`}`];
}
function tmBangMo(id) {
  const b = TM.bang.find(x => x.id === id), d = (t, v) => h`<div><span>${t}</span><b>${v}</b></div>`;
  tam(b.ten, tmNhanHan(b)[1], h`<div class="ke tm-ke">${d(b.loai === 'THU' ? 'Dùng thử tới' : 'Dùng tới', tmNgay(b.het))}${d('Tên đăng nhập', b.chu)}${d('Zalo', h`<a href="https://zalo.me/${b.zalo}" target="_blank" rel="noopener">${b.zalo}</a>`)}${d('Thư ký', b.thuKy + '/2')}</div>
  <h3 class="tm-h">Khách quên mật khẩu</h3><p class="sub">Tạo mật khẩu tạm gửi cho khách. Mật khẩu cũ hết dùng ngay.</p><button type="button" class="btn nhat wide" data-a="tmCap" data-v="${b.chu}">${ic('khoa', 20, 2.2)}Cấp mật khẩu tạm</button>
  <h3 class="tm-h">Cộng thêm ngày</h3><p class="sub">Khi khách trả tiền mặt, hoặc bạn muốn tặng ngày.</p><form id="tmcn" class="tm-cn"><input name="ngay" inputmode="numeric" autocomplete="off" placeholder="30" aria-label="Số ngày cộng thêm" required><button class="btn main">Cộng ngày</button></form>`);
  $('#tmcn').onsubmit = async e => { e.preventDefault(); const nut = e.target.querySelector('.btn'); nut.disabled = true; try { const k = await goi('giaHanTay', { id, ngay: +e.target.ngay.value }); dlg.close(); bao('Đã gia hạn tới ' + tmNgay(k.den)); await ve(); } catch (x) { nut.disabled = false; bao(x.message); } };
}

/* ----- tài khoản chủ: giá, tài khoản nhận tiền, tiền đã vào ----- */
const TM_KQ = { THIEU: x => ['Chuyển thiếu tiền', 'Thiếu ' + tmTien(x.can - x.tien) + ' nên chưa tự gia hạn.'], TRUNG: () => ['Chuyển lần 2 cùng một mã', 'Mã này đã gia hạn rồi. Bấm gia hạn để cộng thêm.'], KHONG_BANG: () => ['Bang không còn trong hệ thống', 'Hoàn tiền cho khách rồi bấm Bỏ qua.'] };
async function veGiaTien() {
  if (!chu()) return ['', h`<p class="none">Chỉ tài khoản chủ xem được.</p>`]; const r = TM = await goi('xemThuongMai', {}), c = r.cai, nh = c.bank && r.nganHang.find(n => n[0] === c.bank.bin);
  const d = (k, a, b, v) => h`<button type="button" class="row cdr" data-a="tmSua" data-v="${k}"><span><strong>${a}</strong><span class="sub">${b}</span></span><em class="cdv">${v}</em>${ic('phai', 20, 2.2)}</button>`;
  return ['', h`<div class="ds">${d('gia', 'Giá mỗi tháng', 'Tính theo từng bang', tmTien(c.gia))}${d('ngay', 'Dùng thử', 'Tính từ lúc bạn duyệt', c.ngay + ' ngày')}${d('nhac', 'Nhắc trước khi hết', 'Dải màu cam và nút chuông', c.nhac + ' ngày')}${d('zalo', 'Zalo của bạn', 'Để khách bấm nhắn admin', c.zalo || 'Chưa có')}</div>
  <section class="dsev"><h2>Nhận tiền tự động</h2><div class="ds"><button type="button" class="row cdr" data-a="tmBank"><span><strong>${c.bank ? nh[1] + ' ' + c.bank.so : 'Tài khoản nhận tiền'}</strong><span class="sub">${c.bank ? c.bank.chu : 'Chưa có, khách chưa trả tiền được'}</span></span><em class="cdv ${c.bank ? '' : 'bad'}">${c.bank ? 'Sửa' : 'Thêm'}</em>${ic('phai', 20, 2.2)}</button><button type="button" class="row cdr" data-a="tmSePay"><span><strong>Nối SePay</strong><span class="sub">Báo tiền vào để tự gia hạn</span></span><em class="cdv ${c.coKhoa ? '' : 'bad'}">${c.coKhoa ? 'Đã tạo khoá' : 'Chưa nối'}</em>${ic('phai', 20, 2.2)}</button></div><p class="sub">Tiền vào thẳng tài khoản của bạn. Hệ thống chỉ lưu khoản có mã JX1, các khoản khác bỏ qua.</p></section>
  ${r.xem.length > 0 && h`<section class="dsev"><h2>Cần bạn xem (${r.xem.length})</h2>${r.xem.map(x => { const k = (TM_KQ[x.kq] || (() => ['Cần xem lại', '']))(x); return h`<div class="box dcg10"><div class="tm-ct"><span><strong>${k[0]}</strong><span class="sub fs15">${x.bang}, mã ${x.ma}</span><span class="sub fs15">${tmGio(x.luc)}</span></span><b>+${tmTien(x.tien)}</b></div><p class="sub fs15">${k[1]}</p><div class="g2"><button type="button" class="btn" data-a="tmGD" data-v="${x.id}" data-m="BO_QUA">Bỏ qua</button>${x.kq !== 'KHONG_BANG' && h`<button type="button" class="btn main" data-a="tmGD" data-v="${x.id}" data-m="GIA_HAN">Gia hạn ${x.thang} tháng</button>`}</div></div>`; })}</section>`}
  <section class="dsev"><h2>Tiền đã vào tháng ${+homNay().slice(5, 7)}</h2>${r.vao.length ? h`<div class="ds">${r.vao.map(x => h`<div class="row"><span><strong>${x.bang}</strong><span class="sub">${tmGio(x.luc)}</span></span><span class="num"><b class="ok">+${tmTien(x.tien)}</b><span class="sub">${x.den ? 'Tới ' + tmNgay(x.den) : 'Đã bỏ qua'}</span></span></div>`)}</div>` : h`<div class="box"><p class="sub fs15">Chưa có khoản nào.</p></div>`}</section>`];
}
const TM_SUA = { gia: ['Giá mỗi tháng', 'Số tiền (đồng)', 'inputmode="numeric"', 'Áp dụng cho mã QR tạo từ bây giờ. Mã khách đã tạo giữ giá cũ.'], ngay: ['Dùng thử', 'Số ngày', 'inputmode="numeric"', 'Áp dụng cho bang duyệt từ bây giờ.'], nhac: ['Nhắc trước khi hết', 'Số ngày', 'inputmode="numeric"', ''], zalo: ['Zalo của bạn', 'Số điện thoại Zalo', 'type="tel" inputmode="tel"', 'Khách thấy số này khi chờ duyệt và lúc gia hạn. Bỏ trống thì ẩn nút nhắn.'] };
async function tmSuaDo(k) { const m = TM_SUA[k], r = await hoi(m[0], h`${o('v', m[1], k === 'gia' ? so(TM.cai.gia) : TM.cai[k], m[2] + ' autocomplete="off"')}${m[3] && h`<p class="sub">${m[3]}</p>`}`); if (!r) return; await goi('luuThuongMai', { [k]: k === 'zalo' ? r.v : +r.v.replace(/\D/g, '') }); bao('Đã lưu'); await ve(); }
async function tmBankDo() {
  const b = TM.cai.bank || {}, r = await hoi('Tài khoản nhận tiền', h`<label class="f">Ngân hàng<select name="bin" required><option value="">Chọn ngân hàng</option>${TM.nganHang.map(n => h`<option value="${n[0]}" ${n[0] === b.bin ? 'selected' : ''}>${n[1]}</option>`)}</select></label>${o('so', 'Số tài khoản', b.so || '', 'required autocomplete="off" autocapitalize="characters"')}${o('chu', 'Tên chủ tài khoản', b.chu || '', 'required maxlength="50" autocomplete="off"')}<p class="sub">SePay cấp tài khoản ảo (VA) thì nhập số VA đó. Lưu xong, thử quét mã xem hiện đúng tên bạn chưa.</p>`); if (!r) return;
  await goi('luuThuongMai', { bank: { bin: r.bin, so: r.so, chu: r.chu } }); bao('Đã lưu tài khoản nhận tiền'); await ve();
}
const tmWeb = () => S.url + '?nguon=sepay';
async function tmSePayDo() {
  const c = TM.cai, r = await hoi('Nối SePay', h`<ol class="gm-b"><li>Mở <a href="https://my.sepay.vn" target="_blank" rel="noopener">my.sepay.vn</a>, đăng ký và liên kết tài khoản ngân hàng của bạn.</li><li>Vào Webhooks, bấm Thêm webhook. Chọn sự kiện "Có tiền vào", dán địa chỉ này:</li></ol><p class="fmu">${tmWeb()}</p><button type="button" class="btn sm nhat" data-a="chep" data-v="${tmWeb()}">${ic('chep', 17, 2)}Chép địa chỉ</button><ol class="gm-b" start="3"><li>Mục Bảo mật chọn "API Key", dán khoá tạo ở nút dưới.</li></ol><p class="sub">${c.coKhoa ? 'Đã có khoá. Tạo khoá mới thì khoá cũ hết dùng, phải dán lại bên SePay.' : 'Khoá chỉ hiện 1 lần, đừng gửi cho ai.'}</p>`, c.coKhoa ? 'Tạo khoá mới' : 'Tạo khoá'); if (!r) return;
  const k = await goi('taoKhoaSePay', {}); await hoi('Khoá cho SePay', h`<p class="fmu">${k.khoa}</p><button type="button" class="btn main wide" data-a="chep" data-v="${k.khoa}">${ic('chep', 18, 2)}Chép khoá</button><p class="sub">Dán vào ô API Key bên SePay ngay. Đóng bảng này là không xem lại được.</p>`, ''); await ve();
}

Object.assign(CB_A, {
  mkMat: (v, d, b) => { const i = b.parentNode.querySelector('input'), hien = i.type === 'password'; i.type = hien ? 'text' : 'password'; b.setAttribute('aria-pressed', hien); b.setAttribute('aria-label', hien ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); b.innerHTML = out(ic(hien ? 'matDong' : 'mat', 24, 2)); },
  tmCap: async (v, d, b) => { b.disabled = true; try { mkTamXong(await goi('capMKTam', { id: v }), 'khách'); } catch (e) { b.disabled = false; throw e; } },
  tkThem: async () => { const r = await hoi('Thêm thư ký', h`${o('ten', 'Tên', '', 'required maxlength="40" autocomplete="off"')}${o('id', 'Tên đăng nhập (chữ thường và số)', '', 'required pattern="[a-zA-Z0-9]{3,20}" maxlength="20" autocapitalize="none" spellcheck="false" autocomplete="off" title="3 đến 20 chữ không dấu hoặc số"')}<fieldset class="tk-v"><legend>Được làm</legend>${Object.entries(TK_VIEC).map(([k, t]) => h`<label class="ck"><input type="checkbox" name="${k}" checked>${t}</label>`)}</fieldset>`, 'Tạo'); if (!r) return; const k = await goi('themThuKy', { ten: r.ten, id: r.id, viec: Object.keys(TK_VIEC).filter(x => r[x]) }); await ve(); mkTamXong(k, 'thư ký'); },
  tkCap: async (v, d) => { if (!await hoi('Cấp lại mật khẩu cho ' + d.t + '?', h`<p>Tạo mật khẩu tạm để gửi cho thư ký. Mật khẩu cũ hết dùng ngay.</p>`, 'Cấp')) return; const k = await goi('capMKTam', { id: v }); await ve(); mkTamXong(k, 'thư ký'); },
  tkXoa: async (v, d) => { if (!await hoi('Xoá thư ký ' + d.t + '?', h`<p>Người này không đăng nhập được nữa. Công, lương họ đã ghi vẫn giữ nguyên.</p>`, 'Xoá', 'red')) return; await goi('xoaThuKy', { id: v }); bao('Đã xoá thư ký ' + d.t); await ve(); },
  tmDK: () => veDangKy(), tmVe: () => { ['vl_key'].forEach(nho.xoa); S.key = ''; if (location.hash) history.replaceState(null, '', location.pathname + location.search); veLogin(); }, tmHoi: async () => { await vao(true); if (!S.me) bao('Admin chưa duyệt, bạn xem lại sau nhé'); },
  ghChon: async v => { GH.n = +v; GH.don = null; GH.anh = ''; GH.loi = ''; await ve(); }, ghLai: () => { GH.loi = ''; ghVe(); return ghTao(); }, ghHoi: async () => { if (!await ghXet()) bao('Chưa thấy tiền vào. Vừa chuyển thì đợi thêm chút'); }, ghVao: () => { GH = null; den('cham'); },
  tmLoc: v => { TML = v; return ve(); }, tmBang: v => tmBangMo(v), tmSua: v => tmSuaDo(v), tmBank: () => tmBankDo(), tmSePay: () => tmSePayDo(),
  tmBat: async () => { const bat = !TM.cai.bat; if (bat && !await hoi('Mở bán cho bang khác?', h`<p>Ai có link đăng ký đều tạo tài khoản được, nhưng phải chờ bạn duyệt mới vào.</p>${!TM.cai.bank && h`<p class="sub">Chưa có tài khoản nhận tiền: khách vẫn dùng thử được, nhưng chưa tự gia hạn được.</p>`}`, 'Mở bán')) return; if (!bat && TM.bang.some(b => b.loai !== 'FREE') && !await hoi('Tắt bán?', h`<p>Không nhận đăng ký mới. Bang khách đang có vẫn dùng được và không bị khoá, kể cả bang đã hết hạn.</p>`, 'Tắt', 'red')) return; await goi('luuThuongMai', { bat }); bao(bat ? 'Đã mở bán' : 'Đã tắt'); await ve(); chuong(); },
  tmDuyet: async v => { const x = TM.cho.find(c => c.id === v); if (!await hoi('Duyệt ' + x.bang + '?', h`<p>Tạo bang riêng và cho dùng thử ${TM.cai.ngay} ngày, tính từ hôm nay.</p>`, 'Duyệt')) return; const r = await goi('duyetDK', { id: v }); bao('Đã duyệt, dùng thử tới ' + tmNgay(r.het)); const t = await goi('toi', {}, 1); S.bang = t.bang; await ve(); chuong(); },
  tmTu: async v => { const x = TM.cho.find(c => c.id === v), r = await hoi('Từ chối ' + x.bang + '?', o('lyDo', 'Lý do, khách sẽ thấy', '', 'maxlength="120" autocomplete="off" placeholder="Không bắt buộc"'), 'Từ chối', 'red'); if (!r) return; await goi('tuChoiDK', { id: v, lyDo: r.lyDo }); bao('Đã từ chối'); await ve(); chuong(); },
  tmGD: async (v, d) => { const r = await goi('xuLyGD', { id: v, viec: d.m }); bao(r.den ? 'Đã gia hạn tới ' + tmNgay(r.den) : 'Đã bỏ qua'); await ve(); chuong(); }
});
