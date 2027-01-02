/* Ngày chốt lương: thẻ nhắc trên trang Lương, thanh "Kim để phát lương", bảng rà soát trước khi chốt, người mua chưa trả, cài đặt cảnh báo Zalo.
   Kiểu dáng ở canhbao.css. Nạp trước app1.js nên chỉ khai báo, không gọi gì ngay. */
const CB_NHOM = [['chan', 'Phải xong'], ['do', 'Cần xử lý'], ['vang', 'Nên xem lại']];
let RS = null, CBT = {}; // RS: lần rà soát đang mở; CBT: thẻ nhắc gần nhất theo bang và tuần, để vẽ ngay không giật trang
const cbGio = g => String(g).replace(/^0/, '').replace(':00', 'h').replace(':', 'h'), cbGap = R => R.ds.filter(x => x.muc === 'chan' || x.muc === 'do'), cbVang = R => R.ds.filter(x => x.muc === 'vang');

/* ----- kim để phát lương ----- */
function kimPhat(t, soNguoi) {
  if (!t || !(t.can > 0)) return ''; const nho = t.bu <= soNguoi * .5 + 1;
  return h`<div class="kp">${(t.gom || []).map(r => h`<div class="kp-d"><span>${r.ten}${r.phu && h`<i>${r.n} người, ${r.phu}</i>`}</span><b>${so(r.kim)}</b></div>`)}<div class="kp-d tong"><span>Tổng phát ${soNguoi} người</span><b>${so(t.can)}</b></div>${t.cho > 0 && h`<p class="kp-n">Người mua còn nợ ${so(t.cho)} kim, đã tính trong số trên.</p>`}${t.bu > 0 && !nho && h`<p class="kp-n bad">Thiếu ${so(t.bu)} kim chưa rõ lấy từ đâu. Nếu Bang chủ tài trợ thì đánh dấu ở tab Thưởng.</p>`}</div>`;
}
/** Máy chủ chỉ gửi x.bangChu cho đúng tài khoản Bang chủ của bang này */
function phanBC(b) {
  if (!b) return ''; const d = (t, v, c) => h`<div class="kp-d"><span>${t}</span><b class="${c}">${(v < 0 ? '−' : '+') + so(Math.abs(v))}</b></div>`;
  return h`<section class="cbl"><div><h2 class="nho">Phần của Bang chủ</h2><p class="sub">Chỉ Bang chủ thấy mục này</p></div><div class="kp">${b.ung.map(u => d(u.ten, u.kim, 'ok'))}${d('Lương của bạn', b.luong, 'ok')}${b.taiTro > 0 && d('Tài trợ thưởng bang', -b.taiTro, 'bad')}<div class="kp-d tong"><span>${b.nhan < 0 ? 'Bạn chi thêm' : 'Bạn nhận về'}</span><b class="${b.nhan < 0 ? 'bad' : 'ok'}">${so(Math.abs(b.nhan))} kim</b></div></div></section>`;
}
const cbNguoi = x => x.rows.filter(r => +r.tongKim > 0).length;
const noDs = t => h`<section class="no-l"><div><h2>Người mua chưa trả</h2><b>${so(t.cho)} kim</b></div><div class="ds">${t.no.length ? t.no.map(k => h`<div class="dg-q"><span><strong>${k.ai}, ${so(k.kim)} kim</strong><span class="sub">${k.vp}</span></span><button type="button" class="btn sm nhat" data-a="cbNhan" data-v="${k.id}">Đã nhận</button></div>`) : h`<p class="none">Đã nhận đủ.</p>`}</div></section>`;

/* ----- thẻ nhắc trên trang Lương (từ chủ nhật tới khi chốt) ----- */
const cbToiNgay = x => homNay() >= x.week.end;
const cbKhung = x => { if (!co('TINH_LUONG') && !co('ADMIN_BANG')) return ''; const mo = !x.daChot && cbToiNgay(x), c = CBT[S.g + x.week.sheet];
  return h`${mo && co('TINH_LUONG') && h`<div id="cbl">${c ? cbThe(x, c) : ''}</div>`}${x.tien && (mo || x.daChot || x.tien.cho > 0) && x.tien.can > 0 && h`<section class="cbl"><h2 class="nho">Kim phát kỳ này</h2>${kimPhat(x.tien, cbNguoi(x))}${x.tien.cho > 0 && h`<button type="button" class="btn sm nhat" data-a="cbNo">Xem ai chưa trả</button>`}</section>${phanBC(x.bangChu)}`}`; };
function cbThe(x, R) {
  const g = cbGap(R), v = cbVang(R).length, con = R.gioGui ? Math.round((gioSo(x.week.end, R.gioGui) - Date.now()) / 6e4) : null, qua = homNay() > x.week.end;
  const viec = g.length ? 'Còn ' + g.length + ' việc cần làm' + (v ? ', ' + v + ' mục nên xem lại' : '') + '.' : v ? 'Còn ' + v + ' mục nên xem lại, không bắt buộc.' : 'Số liệu khớp.';
  const gap = R.giuPhieu ? ['Đang giữ ' + R.soPhieu + ' phiếu lương', 'Tới giờ gửi nhưng tuần này chưa chốt. Người chơi chỉ thấy công tạm tính, chốt xong app gửi ngay.'] : qua ? ['Tuần này chưa chốt lương', viec]
    : con != null && con > 0 && con <= 120 ? ['Còn ' + (con < 60 ? con + ' phút' : so(Math.round(con / 6) / 10) + ' giờ') + ' là gửi phiếu lương', viec + ' Chưa chốt thì phiếu được giữ lại.'] : null;
  if (!g.length && !gap) return h`<section class="cbl xong"><div><h2>Sẵn sàng chốt lương</h2><p class="sub">${viec}</p></div><button type="button" class="btn main" data-a="chot">Chốt lương</button></section>`;
  return h`<section class="cbl ${gap ? 'gap' : ''}"><div><h2>${gap ? gap[0] : 'Hôm nay chốt lương'}</h2><p class="sub">${gap ? gap[1] : (R.gioGui ? 'Phiếu lương gửi lúc ' + cbGio(R.gioGui) + '. ' : '') + viec}</p></div>${g.length > 0 && h`<div>${g.slice(0, 4).map(w => h`<div class="dg-q"><span><strong>${w.tieu}</strong><span class="sub">${w.noi}</span></span><button type="button" class="btn sm nhat" data-a="${w.toi ? 'rsToi' : 'chot'}" data-v="${w.toi}">Xem</button></div>`)}</div>`}<button type="button" class="btn main" data-a="chot">Rà soát và chốt</button></section>`;
}
async function cbTai() {
  const x = S.x, k = S.g + x.week.sheet; if (!$('#cbl') || x.daChot) return;
  try { const R = await goi('xemViecChot', { week: x.week.sheet }, 1); CBT = { [k]: R }; if ($('#cbl') && S.x && S.g + S.x.week.sheet === k) $('#cbl').innerHTML = out(cbThe(x, R)); } catch (e) { /* mất mạng: trang Lương vẫn dùng được, nút Rà soát ở dưới */ }
}

/* ----- rà soát trước khi chốt ----- */
async function raSoatMo(chot) {
  const r = await goi('raSoat', { week: S.x.week.sheet }), n = cbGap(r).length, v = cbVang(r).length, chan = r.ds.some(x => x.muc === 'chan'); RS = { chot, r }; CBT = {}; dlg.classList.remove('giua');
  tam(chot ? 'Chốt ' + (r.on ? 'lương' : 'công') + ' tuần này' : 'Rà soát lương', n ? n + ' việc cần xử lý' + (v ? ', ' + v + ' mục nên xem lại' : '') : v ? v + ' mục nên xem lại, không bắt buộc' : 'Số liệu khớp, không có gì bất thường', h`${r.tien ? kimPhat(r.tien, r.tong.nguoi) : ''}
  ${CB_NHOM.map(([m, t]) => { const L = r.ds.filter(x => x.muc === m); return L.length > 0 && h`<div class="rs-g"><h3>${t} (${L.length})</h3>${L.map(x => h`<div class="rs ${m === 'vang' ? 'vang' : 'can'}"><strong>${x.tieu}</strong><p>${x.noi}</p><p class="rs-h">${x.huong}</p>${(x.nut || x.xem) && h`<div class="rs-n">${x.nut && h`<button type="button" class="btn sm nhat" data-a="rsToi" data-v="${x.toi}">${x.nut}</button>`}${x.xem && h`<button type="button" class="btn sm" data-a="rsBo" data-v="${x.id}">${x.xem}</button>`}</div>`}</div>`)}</div>`; })}
  <div class="luu"><button class="btn" type="button" data-a="dong">${chot ? 'Để sau' : 'Đóng'}</button><button class="btn ${chot && n ? 'red' : 'main'}" type="button" data-a="${chot ? 'rsChot' : 'rsLai'}" ${chot && chan ? new Raw('disabled') : ''}>${!chot ? 'Kiểm tra lại' : chan ? 'Chưa chốt được' : n ? 'Vẫn chốt' : r.on ? 'Chốt lương' : 'Chốt công'}</button></div>${chot && h`<p class="sub">Chốt rồi thì không sửa được công, thu chi, thưởng và lương của tuần này nữa.</p>`}`); dlg.scrollTop = 0;
}
async function rsToiDo(v) {
  if (v === 'no') return cbNoMo(); if (dlg.open) await dgDong(); if (v === 'san' || v === 'daugia') { nho.ghi('vl_dgp', v === 'san' ? 'san' : 'tay', true); v = 'daugia'; SD.loc = ''; }
  if (['thuchi', 'daugia', 'thuong', 'luong'].includes(v)) { S.luongTab = v; if (S.t === 'luong') { scrollTo(0, 0); return ve(); } return den('luong'); }
  if (v === 'duyet') return den('kiemten'); if (v === 'cham') S.tg = 'tuan'; den(v);
}
async function rsBoDo(v) { const x = RS && RS.r.ds.find(y => y.id === v); if (!x) return; const y = dlg.scrollTop; await goi('boQuaRaSoat', { week: S.x.week.sheet, id: v, ky: x.ky }); await raSoatMo(RS.chot); dlg.scrollTop = y; cbTai(); }
async function rsChotDo(v, d, b) { b.disabled = true; const t = RS && RS.r.tong; await dgDong(); await chot(t ? { xacNhanTrong: true, canPhat: t.canPhat } : { xacNhanTrong: true }); }
async function chot(them) {
  const week = S.x.week.sheet, r = await goi('chotLuong', { week, ...them });
  if (r.ok) {
    CBT = {}; bao(r.already ? 'Tuần này đã chốt từ trước' : r.phieuCho ? 'Đã chốt. Đang gửi phiếu lương...' : r.coLuong ? 'Đã chốt lương tuần này' : 'Đã chốt tuần này'); chuong(); await ve();
    if (r.phieuCho) { const g = await goi('guiPhieuCho', { week }); if (g.gui || g.loi) bao('Đã gửi phiếu lương cho ' + g.gui + ' người' + (g.loi ? ', ' + g.loi + ' tin lỗi' : '')); }
    return;
  }
  if (r.code === 'SO_DOI') { bao(r.message); return raSoatMo(true); }
  if (r.code === 'CHUA_CHAM_DU') { if (await hoi('Còn hoạt động chưa có công', h`<p>${r.list.join(', ')}</p><p>Nếu các hoạt động này không diễn ra thì chốt được.</p>`, 'Vẫn chốt', 'red')) return chot({ xacNhanTrong: true }); return; }
  await hoi('Chưa chốt được', h`<p class="wspl">${r.message}</p>`, '');
}

/* ----- người mua chưa trả ----- */
function cbNoMo() { const x = S.x, t = x.tien || { can: 0, co: 0, cho: 0, bu: 0, no: [] }; dlg.classList.remove('giua'); tam('Kim phát kỳ này', t.no.length ? 'Còn ' + t.no.length + ' món chưa nhận kim' : 'Đã nhận đủ', h`${kimPhat(t, cbNguoi(x))}${noDs(t)}<div class="luu mot"><button class="btn" type="button" data-a="${RS && RS.quay ? 'rsLai' : 'dong'}">${RS && RS.quay ? 'Quay lại rà soát' : 'Đóng'}</button></div>`, () => { if (S.doi) { S.doi = 0; ve(); } }); }
async function cbNhanDo(v, d, b) { b.disabled = true; try { await goi('nhanKim', { id: v, nhan: true }); } catch (e) { b.disabled = false; throw e; } CBT = {}; bao('Đã nhận kim'); if (dlg.open) { S.doi = 1; await taiX(); cbNoMo(); } else await ve(); chuong(); }

/* ----- tab Phát: kim đang có trả được cho bao nhiêu người ----- */
function plKim(d, daPhat, chuaPhat, kimDa, kimChua) {
  const t = d.tien; if (!t || !t.no.length || !chuaPhat.length) return '';
  const co1 = Math.max(0, t.co - kimDa), du = co1 >= kimChua, n = du ? chuaPhat.length : Math.floor(co1 / kimChua * chuaPhat.length);
  return h`<section class="cbl"><div><h2>${du ? 'Đủ kim phát cho cả ' + n + ' người' : 'Đủ kim phát cho khoảng ' + n + ' trên ' + chuaPhat.length + ' người'}</h2><p class="sub">Còn ${so(t.cho)} kim người mua chưa trả.</p></div>${kimPhat(t, daPhat.length + chuaPhat.length)}</section>${noDs(t)}`;
}

/* ----- cài đặt cảnh báo ----- */
const CB_G = Array.from({ length: 35 }, (_, n) => { const p = 360 + n * 30; return String(p / 60 | 0).padStart(2, '0') + ':' + String(p % 60).padStart(2, '0'); });
let CBC = null;
async function veCanhBao() {
  const c = CBC = await goi('xemCanhBao', {}), H = c.gio, tat = !c.bat && new Raw('disabled'), noi = c.nguoi.some(x => x.noi);
  return ['Nhắn Zalo ngày chủ nhật, khi tuần chưa chốt', h`<label class="cbc cbb" style="min-height:60px"><span><b>Bật cảnh báo</b><span class="sub">${tenBangMoi()}</span></span><input type="checkbox" class="tg" data-cb="bat" ${c.bat ? 'checked' : ''} aria-label="Bật cảnh báo"></label>
  ${!c.coLuong && h`<div class="alert"><p>Bang này đang tắt tính lương nên không có cảnh báo.</p></div>`}
  <fieldset class="cbc" ${tat}><div class="cbo"><h2>Giờ nhắc</h2><div class="cbg">${H.map((g, i) => h`<select data-cb="gio" data-i="${i}" aria-label="Giờ nhắc ${cbGio(g)}, bấm để đổi hoặc xoá">${H.length > 1 && h`<option value="xoa">Xoá giờ này</option>`}${CB_G.map(x => h`<option value="${x}" ${x === g ? 'selected' : ''}>${cbGio(x)}</option>`)}</select>`)}${H.length < 5 && h`<select data-cb="moi" class="moi" aria-label="Thêm giờ nhắc"><option value="" selected>+</option>${CB_G.filter(g => !H.includes(g)).map(g => h`<option value="${g}">${cbGio(g)}</option>`)}</select>`}</div></div>
  <div class="cbo ngang"><h2>Nhắc khi</h2>${seg([['', 'Chưa chốt'], ['1', 'Luôn nhắc']], c.luon ? '1' : '', 'cbLuon', 'Nhắc khi')}</div></fieldset>
  <fieldset class="cbc" ${tat}><div class="cbo dau"><h2>Người nhận</h2><button type="button" class="btn chu" data-a="cbThem">+ Thêm</button></div>${c.nguoi.map(x => x.noi ? h`<label class="cbn"><span><b>${x.ten}</b><i>${x.vaiTro || 'STT ' + x.stt}</i></span><input type="checkbox" class="tg" data-cb="nguoi" data-s="${x.stt}" checked aria-label="Gửi cho ${x.ten}"></label>` : h`<div class="cbn"><span class="mo"><b>${x.ten}</b><i>${x.vaiTro ? x.vaiTro + ', ' : ''}chưa nối Zalo</i></span><button type="button" class="btn chu" data-a="chep" data-v="${x.ma}">Chép mã</button><button type="button" class="btn chu" style="color:var(--r)" data-a="cbBo" data-v="${x.stt}" aria-label="Bỏ ${x.ten}">Bỏ</button></div>`)}${!c.nguoi.length && h`<p class="sub">Chưa có ai. Thêm admin bang hoặc thư ký để nhận tin.</p>`}</fieldset>
  <div class="cb-cuoi"><span class="sub">Tự lưu khi thay đổi</span><button type="button" class="btn sm nhat" data-a="cbThu" ${c.bat && noi ? '' : new Raw('disabled')}>Gửi thử</button></div>`];
}
async function cbLuu(p) { try { await goi('luuCanhBao', p); bao('Đã lưu'); } catch (e) { bao(e.message); } await ve(); }
let cbTV = [];
async function cbThemMo() { cbTV = (await goi('dsThanhVien', {})).list.filter(t => !t.roiBang && t.ingame && !CBC.nguoi.some(n => n.stt === t.stt)); dlg.classList.remove('giua'); tam('Thêm người nhận', 'Người chưa nối Zalo vẫn thêm được, nối xong sẽ nhận tin', h`<label class="timo">${svgTim}<input id="cbTim" type="search" autocomplete="off" placeholder="Tìm tên ingame, Zalo hoặc STT" aria-label="Tìm người">${nutXoa}</label><div class="ngl" id="cbDs"></div>`); cbThemVe(); }
function cbThemVe() { const k = khoa($('#cbTim').value), L = cbTV.filter(t => !k || khoa(t.ingame).includes(k) || khoa(t.zalo || '').includes(k) || String(t.stt) === k).sort((a, b) => b.daKetNoiZalo - a.daKetNoiZalo || a.stt - b.stt); $('#cbDs').innerHTML = out(L.length ? h`${L.slice(0, 150).map(t => h`<button type="button" class="ngr" data-a="cbChon" data-v="${t.stt}"><em>${t.stt}</em><span><b>${t.ingame}</b><i>${t.daKetNoiZalo ? 'Đã nối Zalo' : 'Chưa nối Zalo'}${t.vaiTro ? ', ' + t.vaiTro : ''}</i></span></button>`)}` : h`<p class="none">Không tìm thấy.</p>`); }
document.addEventListener('input', e => { if (e.target.id === 'cbTim') cbThemVe(); });
document.addEventListener('change', e => {
  const t = e.target, c = t.dataset && t.dataset.cb; if (!c || !CBC) return;
  if (c === 'bat') return cbLuu({ bat: t.checked }); if (c === 'nguoi') return cbLuu({ stt: +t.dataset.s, nhan: t.checked });
  const H = CBC.gio.slice(); if (c === 'moi') { if (!t.value) return; H.push(t.value); } else if (t.value === 'xoa') H.splice(+t.dataset.i, 1); else H[+t.dataset.i] = t.value;
  cbLuu({ gio: H });
});
const CB_A = {
  raSoat: () => raSoatMo(false), rsLai: () => raSoatMo(!!(RS && RS.chot)), rsToi: async v => { if (v === 'no') { if (RS) RS.quay = dlg.open; if (!S.x.tien || dlg.open) await taiX(); } else RS = null; return rsToiDo(v); }, rsBo: rsBoDo, rsChot: rsChotDo,
  cbNo: () => { RS = null; cbNoMo(); }, cbNhan: cbNhanDo, cbLuon: v => cbLuu({ luon: !!v }), cbThem: cbThemMo, cbChon: async v => { await dgDong(); await cbLuu({ stt: +v, nhan: true }); }, cbBo: v => cbLuu({ stt: +v, nhan: false }),
  cbThu: async () => { const r = await goi('guiThuCanhBao', {}); bao('Đã gửi thử cho ' + r.gui + ' người'); }
};

/* ----- Link chung của bang #bang=<id>: gõ STT, tên ingame hoặc tên Zalo là ra phiếu ----- */
const LINK_BOT = 'https://zalo.me/1321160572238337296', TEN_BOT = 'Bot Chấm Công Jx1';
/** Link gửi người chơi: dùng mã ngắn của bang (#moi=s1), chưa có thì dùng mã dài. Link dài cũ vẫn chạy */
const linkCua = loai => location.href.split(/[?#]/)[0] + '#' + loai + '=' + ((S.bang.find(b => b.id === S.g) || {}).link || S.g);
const linkNgan = () => location.hash.match(/^#(moi|bang|dau)=([a-z0-9]{1,14})(\.\w{1,12})?$/);
/** Đổi mã ngắn trong địa chỉ thành mã bang rồi mới mở trang. Máy đã mở 1 lần thì nhớ, lần sau không phải hỏi lại */
async function giaiLink(mo) {
  const m = linkNgan(), k = 'vl_ln_' + m[2]; let id = nho.doc(k);
  if (!id) {
    app.innerHTML = out(h`<div class="login"><p class="sub">Đang tải...</p></div>`);
    try { const r = await gui({ action: 'timLink', ma: m[2] }); id = r.ok ? r.id : ''; if (r.code === 'LOI') throw new Error(r.message); if (id) nho.ghi(k, id, true); }
    catch { app.innerHTML = out(h`<div class="login"><h1>Chưa mở được link</h1><p class="sub">Kiểm tra mạng rồi thử lại.</p><button type="button" class="btn main big" id="lnLai">Tải lại</button></div>`); $('#lnLai').onclick = () => location.reload(); return; }
  }
  if (id) history.replaceState(null, '', location.pathname + location.search + '#' + m[1] + '=' + id + (m[3] || ''));
  mo();
}
function linkBang() { const m = location.hash.match(/^#(?:bang|dau)=(\w{1,40})(?:\.\w{1,12})?$/); return m ? m[1] : ''; }
/* Trang chủ của bang (#bang=...): 2 lối vào. Chỉ hiện khi máy chưa nhớ người, đã nhớ thì app3.js mở thẳng phiếu lương */
const nhaCo = () => /^#bang=/.test(location.hash), nhaNut = () => (nhaCo() ? h`<button type="button" data-a="nhaBang">Quay lại</button>` : '');
async function veNhaBang() {
  sdDung(); SP = null; S.vaoSan = false; document.title = 'Trang bang - Điểm Danh Jx1'; hdDon();
  const ve1 = ten => { app.innerHTML = out(h`<div class="smon"><h1 class="sm-an-chu">Bang Hội</h1>${new Raw(SM_MAI.replace('Sổ Lương Bang', 'Bang Hội'))}<div class="sm-giay"><div class="kh-dau"><h2>${ten || ' '}</h2></div>${new Raw(SM_VACH)}
  <nav class="nha" aria-label="Lối vào của bang">${[['phieu', GD_LX, 'Phiếu Lương', 'Xem công và lương'], ['san', GD_BUA, 'Sàn Đấu Giá', 'Xem hàng và trả giá']].map(x => h`<button type="button" data-a="nhaVao" data-v="${x[0]}"><i>${new Raw(x[1])}</i><span><b>${x[2]}</b><small>${x[3]}</small></span>${ic('phai', 22, 2.4)}</button>`)}</nav></div><div class="sm-mep"></div></div>`); };
  const ten = () => ((S.dsBangCK || []).find(x => x.id === linkBang()) || {}).ten; ve1(ten()); scrollTo(0, 0);
  if (!S.dsBangCK) try { S.dsBangCK = (await gui({ action: 'dsBangCongKhai' })).list || []; const e = app.querySelector('.nha') && app.querySelector('.kh-dau h2'); if (e) e.textContent = ten() || 'Bang'; } catch { /* mất mạng: 2 nút vẫn bấm được */ }
}
function nhaVaoDo(v) { S.vaoSan = v === 'san'; return veTimMa(); }
async function veTimMa(loi, gt = {}) {
  document.title = 'Xem công và lương - Điểm Danh Jx1';
  if (!S.dsBangCK) { app.innerHTML = out(h`<div class="login"><p class="sub">Đang tải...</p></div>`); try { S.dsBangCK = (await gui({ action: 'dsBangCongKhai' })).list || []; } catch { S.dsBangCK = null; loi = 'Không tải được danh sách bang. Kiểm tra mạng rồi thử lại.'; } }
  const ds = S.dsBangCK || [], b = ds.find(x => x.id === linkBang()), chon = gt.guild || '';
  app.innerHTML = out(h`<div class="smon"><h1 class="sm-an-chu">Sổ Lương Bang</h1>${new Raw(SM_MAI)}<div class="sm-giay">
  <div class="kh-dau"><h2>${S.vaoSan ? 'Vào sàn đấu giá' : 'Xem công và lương'}</h2>${b && h`<p>Bang <b>${b.ten}</b></p>`}</div>${new Raw(SM_VACH)}
  <form id="ftm" class="kh-form">${!b && h`<label>Bang của bạn<select name="guild" required><option value="">Chọn bang</option>${ds.map(x => h`<option value="${x.id}" ${x.id === chon ? 'selected' : ''}>${x.ten}</option>`)}</select></label>`}
  <label>STT, tên ingame hoặc tên Zalo<input name="tu" required maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" value="${gt.tu || ''}"></label>
  ${loi ? h`<p class="kh-loi" role="alert">${loi}</p>` : h`<p class="kh-phu">Gõ một trong ba là được. Tên thì gõ đủ, không cần dấu.</p>`}
  <button class="kh-nut">${S.vaoSan ? 'Vào sàn đấu' : 'Xem phiếu của tôi'}</button></form>
  <div class="sm-nut"><button type="button" data-a="veNhapMa">Tôi có mã định danh</button>${nhaNut()}${!b && h`<button type="button" data-a="doiVaiTro">Chọn lại vai trò</button>`}</div>
  </div><div class="sm-mep"></div></div>`);
  $('#ftm').onsubmit = async e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), n = e.target.querySelector('.kh-nut'), q = { guild: b ? b.id : f.guild, tu: f.tu.trim() };
    if (!q.tu || n.disabled) return; n.disabled = true; n.textContent = 'Đang tìm...'; await timNguoiDo(q);
  };
}
async function timNguoiDo(q) {
  let r; try { r = await gui({ action: 'timNguoi', mk: 1, ...q }); } catch (e) { return veTimMa(e.message, q); }
  if (r.code === 'NHIEU_NGUOI') return khHoi('Bạn là ai?', 'Có ' + r.list.length + ' người trùng tên này.', r.list, x => timNguoiDo({ ...q, stt: x.stt }), q);
  if (!r.ok) return veTimMa(r.code === 'LOI' ? r.message : 'Không tìm thấy trong bang. Kiểm tra lại STT hoặc gõ đủ tên.', q);
  if (r.theoStt) return khHoi('Có phải bạn không?', 'Bấm vào tên nếu đúng.', [r], () => moPhieu({ guild: q.guild, stt: r.stt }, { luu: true }), q); // gõ nhầm 1 số là ra người khác nên hỏi lại
  await moPhieu({ guild: q.guild, stt: r.stt }, { luu: true });
}
function khHoi(tieu, phu, ds, chon, q) {
  app.innerHTML = out(h`<div class="smon"><h1 class="sm-an-chu">Sổ Lương Bang</h1>${new Raw(SM_MAI)}<div class="sm-giay"><div class="kh-dau"><h2>${tieu}</h2><p>${phu}</p></div>${new Raw(SM_VACH)}
  <div class="kh-ds">${ds.map((x, i) => h`<button type="button" data-kh="${i}"><b>${x.stt}. ${x.ingame}</b>${x.zalo && h`<span>Zalo: ${x.zalo}</span>`}</button>`)}</div>
  <div class="sm-nut"><button type="button" data-kh="lai">Không phải, nhập lại</button></div></div><div class="sm-mep"></div></div>`);
  app.querySelectorAll('[data-kh]').forEach(n => { n.onclick = () => { if (n.dataset.kh === 'lai') return veTimMa('', q); app.querySelectorAll('[data-kh]').forEach(m => { m.disabled = true; }); chon(ds[+n.dataset.kh]); }; });
}
const tenGon = t => String(t || '').replace(/\s*-\s*/g, ' ').trim();
const theMoi = (tong, noi) => tong > noi ? h`<section class="box dcg10"><h2 style="font-size:15px;margin:0">Mời cả bang kích hoạt</h2><div class="kh-tien" role="img" aria-label="${noi} trên ${tong} người đã nối"><i style="width:${Math.round(noi / tong * 100)}%"></i></div>
  <button class="btn main big" data-a="chepMoi">${ic('chep', 20, 2)}Chép lời mời</button><button class="btn wide nhat" data-a="chepChua">Chép tên người chưa nối (${tong - noi})</button><p class="sub">Dán vào nhóm Zalo của bang rồi ghim lại.</p></section>` : '';
const tenBangMoi = () => (S.bang.find(b => b.id === S.g) || {}).ten || '';
Object.assign(CB_A, {
  nhaBang: veNhaBang, nhaVao: nhaVaoDo,
  chepMoi: () => chep('NHẬN CÔNG VÀ LƯƠNG QUA ZALO\nBANG ' + tenBangMoi().toUpperCase() + '\n\n1. KÍCH HOẠT BOT ZALO\nBấm link: ' + LINK_BOT + '\nNhắn cho Bot: ' + tenGon(tenBangMoi()) + '\n\n2. NHẬN LINK LƯƠNG CỦA TÔI\nBot gửi link riêng của bạn. Bấm vào để xem công và lương mỗi ngày.\n\nMỗi người chỉ làm 1 lần. Không mở được link thì tìm trong Zalo: ' + TEN_BOT),
  chepChua: async () => { const l = (await goi('dsThanhVien', {})).list.filter(t => !t.roiBang && !t.daKetNoiZalo); return chep('CÒN ' + l.length + ' NGƯỜI CHƯA KÍCH HOẠT BOT\n\n' + l.map(t => t.stt + '. ' + (t.ingame || t.zalo)).join('\n') + '\n\nMở Bot rồi nhắn: ' + tenGon(tenBangMoi()) + '\n' + LINK_BOT); },
  goNoi: async v => { const t = (await goi('dsThanhVien', {})).list.find(x => x.stt === +v); if (!t || !await hoi('Gỡ nối Zalo của ' + t.ingame + '?', h`<p>Người này sẽ không nhận tin từ Bot cho tới khi kích hoạt lại. Công và lương giữ nguyên.</p>`, 'Gỡ nối', 'red')) return; await goi('goNoi', { stt: +v }); await ve(); bao('Đã gỡ nối'); },
  goHetNoi: async v => { if (!await hoi('Gỡ nối Zalo cả bang?', h`<p>${tenBang()}: ${v} người đang nối sẽ không nhận tin từ Bot nữa, gồm cả cảnh báo chốt lương.</p><p class="sub">Không khôi phục được. Muốn nhận lại thì từng người phải tự nhắn Bot. Công, lương và mã giữ nguyên.</p>`, 'Gỡ hết', 'red')) return; const r = await goi('goHetNoi', {}); await ve(); bao('Đã gỡ nối ' + r.so + ' người'); }
});
