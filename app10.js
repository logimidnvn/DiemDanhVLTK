/* Cài đặt gom theo bang (Quản lý bang) và Form người mới: link #moi=<id bang> cho người chơi, trang sửa form và duyệt cho thư ký.
   Kiểu dáng ở form.css. Nạp trước app1.js nên chỉ khai báo, không gọi gì ngay. */

/* ----- Cài đặt ----- */
async function veCaiDat() {
  const tenQ = chu() ? 'tài khoản chủ' : (quyenCua().map(k => TENQ[k]).filter(Boolean).join(', ') || 'Không có quyền'), mot = S.bang.length === 1 && !chu();
  return [tenQ.charAt(0).toUpperCase() + tenQ.slice(1), h`<div class="ds"><div class="row"><span><span class="sub">Tên hiển thị của bạn</span><strong style="font-size:18px">${S.me.ten}</strong><span class="sub">Tên đăng nhập: ${S.me.id}</span></span><button class="btn sm nhat" data-a="doiTen">Đổi tên</button></div><button type="button" class="row cdr" data-a="doiMatKhau"><span><strong>Đổi mật khẩu</strong></span>${ic('phai', 22, 2.2)}</button></div>
  ${quyenCua().some(k => k !== 'XEM') && h`<section class="dsev"><h2 class="cdh">Bang</h2><div class="ds">${di(mot ? 'bangct' : 'bang', 'Quản lý bang', mot ? tenBang() : 'Lịch, lương, chấm công, form người mới')}</div></section>`}
  <section class="dsev"><h2 class="cdh">Ứng dụng</h2><div class="ds"><div class="row cdm"><strong>Màu nền</strong>${seg([['auto', 'Theo máy'], ['sang', 'Sáng'], ['toi', 'Tối']], nho.doc('vl_mau') || 'auto', 'mau', 'Màu nền')}</div>${di('huongdan', 'Hướng dẫn', 'Các bước cho từng việc')}</div></section>
  ${chu() && h`<section class="dsev"><h2 class="cdh">Hệ thống</h2><div class="ds">${di('ketnoi', 'Kết nối', 'Zalo, Make')}${di('user', 'Người dùng và quyền', 'Thêm, sửa, khoá')}<button type="button" class="row cdr" data-a="xoaLichCong"><span><strong class="bad">Xoá lịch, chấm công, thu chi thưởng</strong><span class="sub">Áp dụng cho mọi bang</span></span></button></div></section>`}<button class="btn wide" data-a="ra">Đăng xuất</button>`];
}

/* ----- Quản lý bang: chọn bang rồi mọi cài đặt của bang nằm một chỗ ----- */
async function veBang() {
  const r = await goi('dsBangTT'); S.dsb = r.list;
  return ['Chọn bang để cài đặt', h`<div class="ds">${r.list.map(b => h`<button type="button" class="row cdr" data-a="${b.active ? 'moBangCT' : 'suaBang'}" data-v="${b.id}"><span><strong>${b.ten}</strong><span class="sub">${b.active ? b.soNguoi + ' người' + (b.coLuong ? b.cach === 'TONG' ? ', lương gộp' : ', lương chi tiết' : ', chỉ chấm công') : 'Đang ẩn, dữ liệu vẫn còn'}</span></span>${b.cho > 0 && h`<em class="cdv bad">${b.cho} chờ duyệt</em>`}${ic('phai', 22, 2.2)}</button>`)}</div>${chu() && h`<button class="btn main big" data-a="themBang">Thêm bang mới</button>`}`];
}
const CD_CHON = {
  thuTu: ['Thứ tự tên chấm công', 'Chọn đúng theo cách bang dán danh sách Discord để app nhận tên chính xác.', [['INGAME_ZALO', 'Ingame trước', '12 - Tên Game - Tên Zalo'], ['ZALO_INGAME', 'Zalo trước', '12 - Tên Zalo - Tên Game']], 'doiThuTuAnh', 'Thu_Tu_Ten_Anh'],
  cach: ['Công thức tính lương', 'Chỉ đổi tuần chưa chốt.', [['TONG', 'Tính gộp', 'Một giá mọi công'], ['THEO_LOAI', 'Chi tiết', 'Mỗi nhóm một giá']], 'doiCongThuc', 'Cach_Chia'],
  nguoiXem: ['Công thức cho người xem', 'Người chơi thấy gì trên trang Lương của tôi.', [['TAT', 'Tắt', 'Chỉ số tiền'], ['TONG', 'Tổng', 'Gộp 1 công thức'], ['CHI_TIET', 'Chi tiết', 'Theo từng loại']], 'doiCheDoCTNguoiChoi', 'che_do']
};
async function veBangCT() {
  const x = S.bct = await goi('xemBangCT', {}), ql = co('TINH_LUONG'), ad = co('ADMIN_BANG'); MH.bangct[0] = tenBang(); S.dsb = S.bang;
  const chon = k => { const c = CD_CHON[k], v = c[2].find(o2 => o2[0] === x[k]) || c[2][0]; return h`<button type="button" class="row cdr" data-a="cdChon" data-v="${k}"><span><strong>${c[0]}</strong><span class="sub">${k === 'nguoiXem' ? 'Hiện trên trang Lương của tôi' : v[2]}</span></span><em class="cdv">${v[1]}</em>${ic('phai', 22, 2.2)}</button>`; };
  const muc = (t, ...m) => m.some(Boolean) && h`<section class="dsev"><h2 class="cdh">${t}</h2><div class="ds">${m}</div></section>`;
  const dan = (t, a, b, v, xau) => h`<a class="row" href="#${t}"><span><strong>${a}</strong><span class="sub">${b}</span></span>${v && h`<em class="cdv ${xau ? 'bad' : ''}">${v}</em>`}${ic('phai', 22, 2.2)}</a>`;
  return [x.soNguoi + ' người', h`${muc('Chấm công', ql && dan('lich', 'Lịch hoạt động', x.hoatDong.join(', ') || 'Chưa có hoạt động'), ad && chon('thuTu'))}
  ${muc('Lương', ql && chon('cach'), chu() && dan('tinh', 'Cách tính lương', 'Hệ số, thưởng riêng, mốc thưởng', x.coLuong ? 'Đang bật' : 'Đang tắt'), ql && chon('nguoiXem'), ad && dan('canhbao', 'Cảnh báo chốt lương', 'Giờ nhắc, người nhận tin Zalo'))}
  ${muc('Thành viên mới', co('CHAM_CONG') && dan('formmoi', 'Form người mới', 'Link gửi người chơi, duyệt, nội dung form', x.cho ? x.cho + ' chờ duyệt' : x.formMo ? 'Đang nhận' : 'Đang tắt', x.cho))}
  ${muc('Bang này', chu() && h`<button type="button" class="row cdr" data-a="suaBang" data-v="${S.g}"><span><strong>Tên bang, ẩn bang</strong></span>${ic('phai', 22, 2.2)}</button>`, chu() && h`<button type="button" class="row cdr" data-a="xoaBangHang" data-v="${S.g}" data-ten="${tenBang()}"><span><strong class="bad">Xoá bang</strong></span></button>`)}`];
}
async function cdChonDo(k) {
  const c = CD_CHON[k], cu = S.bct[k], r = await hoi(c[0], h`<p class="sub">${c[1]}</p><div class="cdc" role="radiogroup" aria-label="${c[0]}">${c[2].map(o2 => h`<label><input type="radio" name="v" value="${o2[0]}" ${o2[0] === cu ? 'checked' : ''}><span><b>${o2[1]}</b><small>${o2[2]}</small></span></label>`)}</div>`);
  if (!r || !r.v || r.v === cu) return; await goi(c[3], { [c[4]]: r.v }); bao('Đã lưu'); await ve();
}

/* ----- Form người mới: trang của bang ----- */
const fmLinkBang = () => location.href.split(/[?#]/)[0] + '#moi=' + S.g, fmCho = () => S.viec.filter(v => v.guild === S.g && v.loai === 'DON_MOI').reduce((a, v) => a + v.soLuong, 0);
const fmLoiMoi = () => 'FORM NGƯỜI MỚI\nBANG ' + tenBangMoi().toUpperCase() + '\n\nAnh em mới vào bang bấm link, điền thông tin và chọn STT:\n' + fmLinkBang() + '\n\nMỗi người chỉ điền 1 lần. Ai đã có trong danh sách thì không cần điền.';
const fmTheTV = () => { if (!co('CHAM_CONG')) return ''; const n = fmCho(); return h`<section class="box fmt"><div><h2>Form người mới</h2><p class="sub">Gửi link cho người mới tự điền</p></div><div class="g2"><button type="button" class="btn sm nhat" data-a="chep" data-v="${fmLinkBang()}">${ic('chep', 17, 2)}Chép link</button><a class="btn sm ${n ? 'main' : ''}" href="#duyetmoi">Duyệt${n ? ' (' + n + ')' : ' người mới'}</a></div></section>`; };
async function veFormMoi() {
  const f = await goi('xemForm', {}), d = await goi('xemDonMoi', {}), n = d.list.length, bb = f.cau.filter(c => c.bat).length;
  return [tenBang(), h`<div class="ds"><div class="row"><span><strong>Nhận người mới</strong><span class="sub">${f.mo ? 'Đang nhận' : 'Đang tắt, người chơi không điền được'}, còn ${d.soTrong} số trống</span></span>${co('ADMIN_BANG') && sw('fmMo', f.mo, 'Nhận người mới')}</div></div>
  <section class="box dcg10"><h2 class="fs15" style="margin:0">Link gửi cho người chơi</h2><p class="fmu">${fmLinkBang()}</p><button type="button" class="btn main big" data-a="chep" data-v="${fmLinkBang()}">${ic('chep', 20, 2)}Chép link form</button><button type="button" class="btn wide nhat" data-a="fmChepMoi">Chép lời nhắn kèm link</button><p class="sub">Dán vào nhóm Zalo của bang hoặc gửi riêng cho người mới.</p></section>
  <div class="ds">${di('duyetmoi', 'Duyệt người mới', n ? h`<b class="bad">${n} người đang chờ</b>` : 'Chưa có ai chờ duyệt')}${co('ADMIN_BANG') && di('formsua', 'Nội dung form', f.cau.length + ' câu hỏi, ' + (bb === f.cau.length ? 'đều bắt buộc' : bb + ' câu bắt buộc'))}</div>`];
}

/* ----- duyệt ----- */
const fmLuc = s => { const d = new Date(s), n = new Date(); return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }) + (d.toDateString() === n.toDateString() ? '' : ' ngày ' + d.getDate() + '/' + (d.getMonth() + 1)); };
async function veDuyetMoi() {
  const xong = S.dmXong === S.g, r = await goi('xemDonMoi', xong ? { xong: true } : {}); S.dm = r.list;
  const dong = d => h`<dl class="fmk">${d.dong.map(x => h`<div><dt>${x.ten}</dt><dd>${x.v}</dd></div>`)}</dl>`;
  return [xong ? r.list.length + ' người đã duyệt' : r.list.length ? r.list.length + ' người đang chờ' : 'Không có ai đang chờ', h`${seg([['', 'Chờ duyệt'], ['1', 'Đã duyệt']], xong ? '1' : '', 'dmLoc', 'Lọc đơn')}
  ${r.list.map(d => xong ? h`<details class="card fmd"><summary><span><strong>${d.stt}. ${d.ingame}</strong><span class="sub">${d.zalo}, duyệt ${fmLuc(d.luc)}${d.by && ' bởi ' + d.by}</span></span>${ic('xuong', 20, 2.2)}</summary>${dong(d)}</details>`
    : h`<section class="card"><div><h2 class="fs17">${d.stt}. ${d.ingame}</h2><p class="sub">${d.zalo}, gửi ${fmLuc(d.luc)}</p><p class="sub ${d.daNoi ? 'ok' : ''}">${d.daNoi ? 'Đã kích hoạt Bot, duyệt xong Bot nhắn ngay' : 'Chưa kích hoạt Bot'}</p></div>${d.canhBao.map(c => h`<p class="fmc">${c}</p>`)}${dong(d)}<div class="g2"><button type="button" class="btn" data-a="dmTuChoi" data-v="${d.id}">Từ chối</button><button type="button" class="btn main" data-a="dmDuyet" data-v="${d.id}">Duyệt</button></div></section>`)}
  ${!r.list.length && h`<p class="none">${xong ? 'Chưa duyệt ai qua form.' : 'Gửi link form cho người mới, họ điền xong sẽ hiện ở đây.'}</p>${!xong && h`<button type="button" class="btn wide nhat" data-a="chep" data-v="${fmLinkBang()}">Chép link form</button>`}`}`];
}
const fmTin = r => r.tin === 'DA_NHAN' ? ', Bot đã nhắn kết quả' : r.tin === 'LOI' ? ', nhưng Bot chưa nhắn được' : ', người này chưa kích hoạt Bot';
async function dmDuyetDo(id, stt) {
  const r = await goi('duyetDon', { id, ...(stt && { stt: +stt }) });
  if (r.code === 'STT_HET') {
    if (!r.trong.length) return hoi('Hết số trống', h`<p>STT ${r.stt} đã có người và bang không còn số nào từ 1 đến 100.</p>`, '');
    const k = await hoi('STT ' + r.stt + ' đã có người', h`<label class="f">Chọn số khác<select name="s">${r.trong.map(s => h`<option value="${s}">${s}</option>`)}</select></label>`, 'Duyệt'); return k ? dmDuyetDo(id, k.s) : null;
  }
  bao('Đã duyệt ' + r.ingame + ', STT ' + r.stt + fmTin(r)); await ve(); chuong();
}
async function dmTuChoiDo(id) {
  const d = S.dm.find(x => x.id === id), k = await hoi('Từ chối ' + d.ingame + '?', h`${o('ly', 'Lý do (Bot gửi cho người chơi)', '', 'maxlength="200" placeholder="Ví dụ: Sai tên ingame"')}<p class="sub">STT ${d.stt} mở lại cho người khác. Người này sửa rồi gửi lại được.</p>`, 'Từ chối', 'red'); if (!k) return;
  const r = await goi('tuChoiDon', { id, lyDo: k.ly }); bao('Đã từ chối ' + r.ingame + fmTin(r)); await ve(); chuong();
}

/* ----- sửa nội dung form ----- */
let FMS = [], FME = null; const FM_KIEU = [['CHU', 'Chữ'], ['SO', 'Số'], ['MOT', 'Chọn 1'], ['NHIEU', 'Chọn nhiều']], FM_CD = ['zalo', 'ingame', 'stt'];
const fmTay = nhan => h`<button type="button" class="fmy" data-tay aria-label="Đổi chỗ ${nhan}, dùng phím mũi tên lên xuống"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 8h14M5 12h14M5 16h14"/></svg></button>`;
const fmMoTa = c => c.id === 'stt' ? 'Tự lấy số trống từ 1 đến 100' : [(FM_KIEU.find(k => k[0] === c.kieu) || [])[1], c.lc.length && c.lc.length + ' lựa chọn', c.khac && 'có Mục khác', c.bat ? 'bắt buộc' : 'không bắt buộc'].filter(Boolean).join(', ');
async function veFormSua() {
  FMS = (await goi('xemForm', {})).cau; const dong = (c, i) => h`<div class="fmr" data-i="${i}">${FM_CD.includes(c.id) ? '' : fmTay(c.ten)}<span><strong>${c.ten}</strong><span class="sub">${fmMoTa(c)}</span></span>${FM_CD.includes(c.id) ? h`<em class="sub">Cố định</em>` : h`<button type="button" class="btn sm chu" data-a="fmSua" data-v="${i}" aria-label="Sửa ${c.ten}">Sửa</button>`}</div>`;
  return ['Chỉ áp dụng cho ' + tenBang() + '. Kéo để đổi thứ tự.', h`<div class="ds">${FMS.slice(0, 3).map(dong)}<div data-keo="cau">${FMS.slice(3).map((c, i) => dong(c, i + 3))}</div></div><button type="button" class="btn main big" data-a="fmSua" data-v="-1">Thêm câu hỏi</button><div class="g2"><a class="btn" href="${fmLinkBang()}" target="_blank" rel="noopener">Xem thử</a><button type="button" class="btn" data-a="fmLay">Lấy từ bang khác</button></div>`];
}
async function fmLuu(cau, tin) { const r = await goi('luuForm', { cau }); FMS = r.cau; bao(tin); }
function fmSuaMo(v) {
  const c = FMS[+v]; FME = { i: c ? +v : -1, ...(c ? JSON.parse(JSON.stringify(c)) : { ten: '', ghiChu: '', kieu: 'MOT', lc: ['', ''], khac: false, bat: true }) }; dlg.classList.remove('giua');
  tam(c ? 'Sửa câu hỏi' : 'Thêm câu hỏi', tenBang(), h`<div id="fme"></div><div class="luu">${c ? h`<button type="button" class="btn" style="color:var(--r)" data-a="fmXoa">Xoá câu hỏi</button>` : h`<button type="button" class="btn" data-a="dong">Hủy</button>`}<button type="button" class="btn main" data-a="fmLuuCau">Lưu</button></div>`); fmSuaVe();
}
const fmChonDuoc = () => FME.kieu === 'MOT' || FME.kieu === 'NHIEU';
function fmDocSua() { const q = s => $('#fme ' + s); if (!q('[name=ten]')) return; FME.ten = q('[name=ten]').value; FME.ghiChu = q('[name=ghiChu]').value; FME.bat = q('[name=bat]').checked; if (q('[name=khac]')) { FME.khac = q('[name=khac]').checked; FME.lc = [...document.querySelectorAll('#fme [name=lc]')].map(i => i.value); } }
function fmSuaVe() {
  $('#fme').innerHTML = out(h`<label class="f">Câu hỏi<input name="ten" maxlength="150" value="${FME.ten}"></label><label class="f">Ghi chú cho người điền<input name="ghiChu" maxlength="200" placeholder="Có thể để trống" value="${FME.ghiChu}"></label>
  <div><b class="fs15">Kiểu trả lời</b><div class="fmki" role="group" aria-label="Kiểu trả lời">${FM_KIEU.map(k => h`<button type="button" class="btn sm ${FME.kieu === k[0] ? 'main' : ''}" aria-pressed="${FME.kieu === k[0] ? 'true' : 'false'}" data-a="fmKieu" data-v="${k[0]}">${k[1]}</button>`)}</div></div>
  ${fmChonDuoc() && h`<div><b class="fs15">Lựa chọn</b><div data-keo="lc">${FME.lc.map((t, i) => h`<div class="fmo" data-i="${i}">${fmTay('lựa chọn ' + (i + 1))}<textarea name="lc" rows="${Math.max(1, Math.ceil(t.length / 24))}" maxlength="100" aria-label="Lựa chọn ${i + 1}">${t}</textarea><button type="button" class="btn sm chu" style="color:var(--r)" data-a="fmBoLC" aria-label="Xoá lựa chọn ${t || i + 1}">Xoá</button></div>`)}</div><button type="button" class="btn wide nhat" data-a="fmThemLC">Thêm lựa chọn</button></div><label class="row"><strong>Có ô "Mục khác"</strong><input type="checkbox" class="tg" name="khac" ${FME.khac ? 'checked' : ''}></label>`}
  <label class="row"><strong>Bắt buộc trả lời</strong><input type="checkbox" class="tg" name="bat" ${FME.bat ? 'checked' : ''}></label>`);
}
async function fmLuuCauDo(v, d, b) {
  fmDocSua(); const x = { id: FME.id, ten: FME.ten.trim(), ghiChu: FME.ghiChu, kieu: FME.kieu, lc: FME.lc.map(t => t.trim()).filter(Boolean), khac: FME.khac, bat: FME.bat };
  if (!x.ten) { bao('Chưa nhập câu hỏi'); return $('#fme [name=ten]').focus(); } if (fmChonDuoc() && !x.lc.length) { bao('Cần ít nhất 1 lựa chọn'); return A.fmThemLC(); }
  const L = FMS.slice(); if (FME.i < 0) L.push(x); else L[FME.i] = x; b.disabled = true; try { await fmLuu(L, 'Đã lưu câu hỏi'); } catch (e) { b.disabled = false; throw e; } dlg.close(); await ve();
}
/* kéo đổi chỗ: chuột, ngón tay hoặc phím mũi tên */
let fmKeo = null;
function fmDoiCho(e, xuong) { const k = xuong ? e.nextElementSibling : e.previousElementSibling; if (!k) return false; k[xuong ? 'after' : 'before'](e); return true; }
function fmKeoXong(L) { if (L.dataset.keo !== 'cau') return; const m = [...L.children].map(e => +e.dataset.i); if (m.every((x, i) => x === i + 3)) return; lam(async () => { try { await fmLuu(FMS.slice(0, 3).concat(m.map(i => FMS[i])), 'Đã đổi thứ tự'); } finally { await ve(); } }); }
document.addEventListener('pointerdown', e => { const t = e.target.closest && e.target.closest('[data-tay]'); if (!t || e.button) return; e.preventDefault(); const d = t.closest('[data-i]'); fmKeo = { d, L: d.parentNode }; d.classList.add('keo'); try { t.setPointerCapture(e.pointerId); } catch { /* bỏ qua */ } });
document.addEventListener('pointermove', e => { if (!fmKeo) return; const { d } = fmKeo, y = e.clientY, tr = d.previousElementSibling, sa = d.nextElementSibling, giua = x => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; }; if (tr && y < giua(tr)) fmDoiCho(d, false); else if (sa && y > giua(sa)) fmDoiCho(d, true); });
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { if (!fmKeo) return; const { d, L } = fmKeo; fmKeo = null; d.classList.remove('keo'); fmKeoXong(L); }));
document.addEventListener('keydown', e => { const t = e.target.closest && e.target.closest('[data-tay]'); if (!t || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const d = t.closest('[data-i]'); if (fmDoiCho(d, e.key === 'ArrowDown')) { t.focus(); fmKeoXong(d.parentNode); } });

/* ----- hướng dẫn kích hoạt Bot, dùng chung cho phiếu lương và form người mới ----- */
function kichHoatTip(bang, ma) {
  tip('Kích hoạt Bot Zalo để xem Chấm Công và Lương', h`<ol class="kh-buoc rong"><li>Mở <b>Zalo</b>, tìm <b>${TEN_BOT}</b></li><li>Nhập vào ô chat <b>“${tenGon(bang)}”</b> hoặc chép mã rồi dán vào ô chat<span class="kh-ma2"><b>${ma}</b><button type="button" data-a="chep" data-v="${ma}">${ic('chep', 16, 2)}Chép mã</button></span></li><li>Bấm <b>Gửi</b></li></ol><a class="kh-nut" href="${LINK_BOT}" target="_blank" rel="noopener">Mở Zalo</a>`);
}

/* ===== Người chơi điền form: #moi=<id bang> ===== */
let FM = null; const fmMoi = () => { const m = location.hash.match(/^#moi=(\w{1,40})$/); return m ? m[1] : ''; };
const fmKhung = (tieu, than) => { app.innerHTML = out(h`<div class="smon fm"><h1 class="sm-an-chu">Gia Nhập Bang</h1>${new Raw(SM_MAI.replace('Sổ Lương Bang', 'Gia Nhập Bang'))}<div class="sm-giay"><div class="kh-dau"><h2>${tieu}</h2>${FM.bang && h`<p>Bang <b>${FM.bang}</b></p>`}</div>${than}</div><div class="sm-mep"></div></div>`); };
const fmDon = () => nho.doc('vl_don_' + FM.g), fmGhiDon = id => { FM.don = id; nho.ghi('vl_don_' + FM.g, id, true); };
const fmNhap = () => nho.ghi('vl_nhap_' + FM.g, JSON.stringify({ tra: FM.tra, stt: FM.stt }), true); // chuyển sang game xem thông tin rồi quay lại không mất
async function veMoi() {
  FM = { g: fmMoi(), bang: '', tra: {}, stt: 0, buoc: 0, loi: new Set() }; FM.don = fmDon(); document.title = 'Form người mới - Điểm Danh Jx1'; app.innerHTML = out(h`<div class="login"><p class="sub">Đang tải...</p></div>`);
  let r; try { r = await gui({ action: 'moForm', guild: FM.g, don: FM.don }); } catch (e) { return fmKhung('Chưa mở được form', h`<p class="kh-loi">${e.message}</p><button type="button" class="kh-nut" data-a="fmTai">Tải lại</button>`); }
  if (!r.ok) { FM.bang = r.bang || ''; return fmKhung(r.code === 'DONG' ? 'Đang tạm ngưng nhận' : 'Link không đúng', h`<p class="fm-giua">${r.code === 'DONG' ? 'Bang chưa nhận người mới lúc này. Bạn nhắn Thư ký để biết thêm.' : 'Bạn xin lại link form từ Thư ký của bang.'}</p>`); }
  Object.assign(FM, { bang: r.bang, cau: r.cau, trong: r.trong, tt: r.don, buocs: fmChia(r.cau) });
  if (r.don) return fmTrangThai();
  try { const n = JSON.parse(nho.doc('vl_nhap_' + FM.g) || '{}'); FM.tra = n.tra || {}; if (r.trong.includes(n.stt) && FM.don) FM.stt = n.stt; } catch { /* bản nháp hỏng thì bỏ */ }
  fmBuocVe();
}
/** Chia câu hỏi thành tối đa 4 bước ngắn: tên, STT, rồi phần còn lại tách đôi khi nhiều lựa chọn */
function fmChia(cau) {
  const con = cau.slice(3), b1 = ['zalo', 'ingame']; while (con.length && b1.length < 5 && (con[0].kieu === 'CHU' || con[0].kieu === 'SO')) b1.push(con.shift().id);
  const a = [], b = []; let n = 0; con.forEach(c => { n += c.lc.length || 1; (b.length || (a.length && n > 14) ? b : a).push(c.id); });
  return [['Thông tin của bạn', b1], ['Chọn STT', ['stt']], [a.includes('phai') ? 'Nhân vật' : 'Thông tin thêm', a], [b.includes('trangbi') ? 'Trang bị và vai trò' : 'Thông tin thêm', b]].filter(x => x[1].length);
}
const fmCau = id => FM.cau.find(c => c.id === id);
const fmCo = c => { if (c.id === 'stt') return !!FM.stt; const v = FM.tra[c.id], k = c.khac && String(FM.tra[c.id + '_khac'] || '').trim(); return !!k || (Array.isArray(v) ? v.length > 0 : c.kieu === 'SO' ? /^\d[\d.,\s]{0,14}$/.test(String(v || '').trim()) : !!String(v || '').trim()); };
const fmNhacLoi = c => c.id === 'stt' ? 'Bạn chưa chọn STT' : c.kieu === 'SO' && String(FM.tra[c.id] || '').trim() ? 'Chỉ nhập số' : c.kieu === 'MOT' ? 'Chọn 1 mục' : c.kieu === 'NHIEU' ? 'Chọn ít nhất 1 mục' : 'Bạn chưa điền câu này';
function fmO(id) {
  const c = fmCau(id), v = FM.tra[id], chon = Array.isArray(v) ? v : v ? [v] : [], hai = c.lc.length > 3 && c.lc.every(t => t.length < 36), loi = FM.loi.has(id);
  const nhan = h`<span class="fm-l" id="l-${id}">${c.ten}${!c.bat && h`<i> (không bắt buộc)</i>`}</span>${c.ghiChu && h`<small class="fm-g" id="g-${id}">${c.ghiChu}</small>`}`;
  const than = id === 'stt' ? h`<span class="fm-l" id="l-stt">${FM.trong.length ? 'Còn ' + FM.trong.length + ' số trống' : 'Bang đã đủ 100 người'}</span><small class="fm-g">${FM.trong.length ? c.ghiChu : 'Bạn nhắn Thư ký để được xếp số.'}</small><div class="fm-s" role="group" aria-labelledby="l-stt">${FM.trong.map(s => h`<button type="button" class="fm-c ${s === FM.stt ? 'on' : ''}" aria-pressed="${s === FM.stt ? 'true' : 'false'}" data-a="fmStt" data-v="${s}">${s}</button>`)}</div><p class="fm-ok" id="fmsok" role="status">${FM.stt ? 'Số ' + FM.stt + ' đang giữ cho bạn 10 phút' : ''}</p>`
    : c.kieu === 'CHU' || c.kieu === 'SO' ? h`<label>${nhan}<input data-fq="${id}" value="${v || ''}" maxlength="${id === 'zalo' || id === 'ingame' ? 60 : 300}" autocomplete="off" ${new Raw(c.kieu === 'SO' ? 'inputmode="decimal"' : 'autocapitalize="none" spellcheck="false"')} aria-required="${c.bat ? 'true' : 'false'}" ${loi ? new Raw('aria-invalid="true"') : ''}></label>${id === 'ingame' && h`<p class="fm-ok" id="fmtok" role="status"></p>`}`
      : h`${nhan}<div class="fm-ds ${hai ? 'hai2' : ''}" role="group" aria-labelledby="l-${id}">${c.lc.map((t, i) => h`<button type="button" class="fm-c" aria-pressed="${chon.includes(t) ? 'true' : 'false'}" data-a="fmChon" data-v="${i}" data-q="${id}">${t}</button>`)}</div>${c.khac && h`<input data-fq="${id}_khac" value="${FM.tra[id + '_khac'] || ''}" maxlength="200" placeholder="Mục khác..." aria-label="Mục khác của câu ${c.ten}">`}`;
  return h`<div class="fm-q ${loi ? 'thieu' : ''}" data-fmq="${id}">${than}${loi && h`<p class="fm-loi" role="alert">${fmNhacLoi(c)}</p>`}</div>`;
}
function fmBuocVe(tin) {
  const [ten, ds] = FM.buocs[FM.buoc], cuoi = FM.buoc === FM.buocs.length - 1, L = ds.filter(i => FM.loi.has(i)); FM.tt = FM.tt && FM.sua ? FM.tt : null;
  fmKhung(ten, h`<div class="fm-b" aria-hidden="true">${FM.buocs.map((b, i) => h`<i class="${i <= FM.buoc ? 'x' : ''}"></i>`)}</div><p class="fm-n">Bước ${FM.buoc + 1}/${FM.buocs.length}</p>
  ${(tin || L.length > 0) && h`<p class="fm-bao" role="alert">${tin || 'Còn ' + L.length + ' câu chưa điền: ' + fmCau(L[0]).ten}</p>`}${ds.map(fmO)}
  <div class="fm-nut ${FM.buoc ? '' : 'mot'}">${FM.buoc > 0 && h`<button type="button" class="kh-nut nhe" data-a="fmLui">Lùi</button>`}<button type="button" class="kh-nut" data-a="fmTiep">${cuoi ? 'Gửi thông tin' : 'Tiếp tục'}</button></div>`);
  if (L.length) fmToi(L[0]); else scrollTo(0, 0);
}
/** Đưa màn hình và con trỏ tới đúng câu còn thiếu */
function fmToi(id) { const e = document.querySelector(`[data-fmq="${id}"]`); if (!e) return; const i = e.querySelector('input,button'); if (i) i.focus({ preventScroll: true }); e.scrollIntoView({ block: e.offsetHeight > innerHeight * .7 ? 'start' : 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
function fmHetLoi(id) { if (!FM.loi.delete(id)) return; const e = document.querySelector(`[data-fmq="${id}"]`); if (e) { e.classList.remove('thieu'); e.querySelector('.fm-loi')?.remove(); e.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid'); } if (!FM.buocs[FM.buoc][1].some(x => FM.loi.has(x))) document.querySelector('.fm-bao')?.remove(); }
async function fmTiepDo(v, d, b) {
  const ds = FM.buocs[FM.buoc][1]; FM.loi = new Set(ds.filter(id => { const c = fmCau(id); return c.kieu === 'SO' && String(FM.tra[id] || '').trim() ? !fmCo(c) : c.bat && !fmCo(c); })); if (FM.loi.size) return fmBuocVe();
  b.disabled = true; const cu = b.textContent; b.textContent = 'Đang kiểm tra...';
  try {
    if (FM.buoc === 0) { const t = await fmKiemTen(); if (t) return fmTrung(t); }
    if (FM.buoc < FM.buocs.length - 1) { FM.buoc++; return fmBuocVe(); }
    b.textContent = 'Đang gửi...'; const r = await gui({ action: 'guiForm', guild: FM.g, don: FM.don, stt: FM.stt, tra: FM.tra });
    if (r.ok) { FM.tt = r.don; FM.sua = false; nho.xoa('vl_nhap_' + FM.g); return fmTrangThai(); }
    if (r.code === 'THIEU') { FM.loi = new Set(r.thieu); FM.buoc = Math.max(0, FM.buocs.findIndex(x => x[1].some(i => FM.loi.has(i)))); return fmBuocVe(); }
    if (r.code === 'TRUNG') return fmTrung(r.trung);
    if (r.code === 'STT_HET') { FM.trong = r.trong; const s = FM.stt; FM.stt = 0; FM.buoc = 1; return fmBuocVe('Số ' + s + ' vừa có người lấy, bạn chọn số khác nhé'); }
    if (r.code === 'DA_DUYET' || r.code === 'DONG') return veMoi();
    throw new Error(r.message || 'Chưa gửi được, thử lại');
  } catch (e) { bao(e.message); } finally { if (b.isConnected) { b.disabled = false; b.textContent = cu; } }
}
async function fmKiemTen() {
  const k = FM.tra.ingame.trim() + '|' + FM.tra.zalo.trim(); if (FM.kt && FM.kt.k === k) return FM.kt.t;
  const r = await gui({ action: 'kiemTenMoi', guild: FM.g, ingame: FM.tra.ingame, zalo: FM.tra.zalo, don: FM.don }); if (!r.ok) throw new Error(r.message || 'Chưa kiểm tra được tên, thử lại'); FM.kt = { k, t: r.trung }; return r.trung;
}
function fmTrung(t) {
  if (t.don) { fmGhiDon(t.don); return veMoi(); }
  FM.trung = t; const cho = t.kieu === 'CHO';
  fmKhung('Thông tin của bạn', h`<div class="fm-the trai"><b>${cho ? 'Tên này đang chờ duyệt' : 'Tên này đã có trong bang'}</b><span>STT <b>${t.stt}</b> · ${t.ingame}</span><span>${cho ? 'Là bạn thì mở lại link trên máy đã gửi, hoặc nhắn Thư ký.' : 'Là bạn thì không cần điền lại.'}</span>${!cho && h`<button type="button" class="kh-nut" data-a="fmXemLuong">Xem công và lương</button>`}</div><button type="button" class="kh-nut nhe" data-a="fmTenKhac">Không phải tôi, nhập tên khác</button>`); scrollTo(0, 0);
}
function fmTrangThai() {
  const d = FM.tt; FM.stt = d.stt; const the = (n, t) => h`<div class="fm-the"><span>${n}</span><b class="so">${d.stt}</b><span>${t}</span></div>`;
  if (d.tt === 'DUYET') fmKhung('Đã vào bang', h`${the('STT của bạn', 'Thư ký đã duyệt')}<button type="button" class="kh-nut" data-a="fmXemPhieu">Xem công và lương</button>`);
  else if (d.tt === 'TU_CHOI') fmKhung('Chưa được duyệt', h`<div class="fm-the trai"><b>${d.lyDo ? 'Lý do: ' + d.lyDo : 'Thông tin cần sửa lại'}</b><span>Bạn sửa rồi gửi lại, Thư ký sẽ duyệt lần nữa.</span></div><button type="button" class="kh-nut" data-a="fmSuaDon">Sửa và gửi lại</button>`);
  else fmKhung('Đã gửi thông tin', h`${the('STT của bạn', 'Đang chờ thư ký duyệt')}${d.daNoi ? h`<p class="fm-ok giua">Đã tạm kích hoạt Bot, được duyệt là Bot nhắn ngay</p>` : h`<div class="kh-the"><div>${ic('botzalo', 24, 1.9)}<span><b>Nhận kết quả duyệt qua Zalo</b><small>Kích hoạt Bot ngay, được duyệt là Bot nhắn</small></span></div><button type="button" class="kh-nut" data-a="fmKichHoat">Kích hoạt Bot</button></div>`}
  <dl class="fm-xem">${[['Ingame', d.tra.ingame], ['Zalo', d.tra.zalo], ...d.dong.map(x => [x.ten, x.v])].map(x => h`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`)}</dl><button type="button" class="kh-nut nhe" data-a="fmSuaDon">Sửa thông tin</button>`); scrollTo(0, 0);
}
document.addEventListener('visibilitychange', async () => { // từ Zalo quay lại: cập nhật đã kích hoạt, đã duyệt hay chưa
  if (document.hidden || !FM || !FM.tt || FM.sua || !document.querySelector('.fm') || FM.tt.tt === 'DUYET') return; const id = FM.tt.id;
  try { const r = await gui({ action: 'xemDon', guild: FM.g, don: id }); if (r.ok && FM.tt && FM.tt.id === id && !FM.sua && (r.don.tt !== FM.tt.tt || r.don.daNoi !== FM.tt.daNoi)) { const noi = r.don.daNoi && !FM.tt.daNoi; FM.tt = r.don; try { $('#info').hidePopover(); } catch { /* máy cũ */ } fmTrangThai(); if (noi) bao('Đã kích hoạt Bot'); } } catch { /* mất mạng thì thôi */ }
});
document.addEventListener('input', e => { const q = e.target.dataset && e.target.dataset.fq; if (!q || !FM) return; FM.tra[q] = e.target.value; const id = q.replace(/_khac$/, ''), c = fmCau(id); if (q !== id && c.kieu === 'MOT' && e.target.value.trim()) { FM.tra[id] = ''; e.target.closest('[data-fmq]').querySelectorAll('.fm-c').forEach(n => n.setAttribute('aria-pressed', 'false')); } if (q === 'ingame') { const t = $('#fmtok'); if (t) t.textContent = ''; } fmHetLoi(id); fmNhap(); });
document.addEventListener('change', async e => { if (!e.target.dataset || e.target.dataset.fq !== 'ingame' || !FM || !String(FM.tra.ingame).trim()) return; const ten = FM.tra.ingame; FM.tra.zalo = FM.tra.zalo || ''; try { const t = await fmKiemTen(), p = $('#fmtok'); if (p && FM.tra.ingame === ten) p.textContent = t ? '' : 'Tên này chưa có trong bang'; } catch { /* bấm Tiếp tục sẽ kiểm tra lại */ } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.fq) { e.preventDefault(); const L = [...document.querySelectorAll('.fm [data-fq]')], n = L[L.indexOf(e.target) + 1]; if (n) n.focus(); else e.target.blur(); } });

Object.assign(CB_A, {
  cdChon: cdChonDo, moBangCT: v => { if (S.g !== v) { S.g = v; nho.ghi('vl_g', v, true); S.x = null; S.tvN = null; S.nb = {}; S.wtv = ''; } den('bangct'); },
  fmMo: async (v, d, b) => { await goi('luuForm', { mo: b.getAttribute('aria-checked') !== 'true' }); bao('Đã lưu'); await ve(); }, fmChepMoi: () => chep(fmLoiMoi()),
  dmLoc: v => { S.dmXong = v ? S.g : ''; return ve(); }, dmDuyet: async (v, d, b) => { b.disabled = true; try { await dmDuyetDo(v); } finally { b.disabled = false; } }, dmTuChoi: dmTuChoiDo,
  fmSua: fmSuaMo, fmKieu: v => { fmDocSua(); FME.kieu = v; if (fmChonDuoc() && !FME.lc.length) FME.lc = ['', '']; fmSuaVe(); $(`#fme [data-v=${v}]`).focus(); }, fmLuuCau: fmLuuCauDo,
  fmThemLC: () => { fmDocSua(); FME.lc.push(''); fmSuaVe(); [...document.querySelectorAll('#fme [name=lc]')].pop().focus(); }, fmBoLC: (v, d, b) => { b.closest('[data-i]').remove(); fmDocSua(); fmSuaVe(); },
  fmXoa: async () => { const i = FME.i; await dgDong(); if (!await hoi('Xoá câu hỏi này?', h`<p>${FMS[i].ten}</p><p class="sub">Câu trả lời của những đơn đã gửi vẫn giữ.</p>`, 'Xoá', 'red')) return; await fmLuu(FMS.filter((x, j) => j !== i), 'Đã xoá câu hỏi'); await ve(); },
  fmLay: async () => { const r = await hoi('Lấy nội dung form', h`<label class="f">Lấy từ<select name="b">${S.bang.filter(b => b.id !== S.g && b.active !== false).map(b => h`<option value="${b.id}">${b.ten}</option>`)}<option value="">Form mẫu ban đầu</option></select></label><p class="sub">Câu hỏi hiện tại của ${tenBang()} sẽ được thay thế.</p>`, 'Thay'); if (!r) return; await goi('luuForm', r.b ? { tuBang: r.b } : { macDinh: true }); bao('Đã thay nội dung form'); await ve(); },
  fmTai: () => veMoi(), fmTiep: fmTiepDo, fmLui: () => { FM.buoc--; FM.loi.clear(); fmBuocVe(); }, fmTenKhac: () => { FM.buoc = 0; FM.kt = null; FM.tra.ingame = ''; fmNhap(); fmBuocVe(); fmToi('ingame'); },
  fmChon: (v, d, b) => { const c = fmCau(d.q), t = c.lc[+v]; if (c.kieu === 'MOT') { FM.tra[c.id] = t; if (c.khac) FM.tra[c.id + '_khac'] = ''; } else { let L = [].concat(FM.tra[c.id] || []); const k = khoa(t) === 'khong'; L = L.includes(t) ? L.filter(x => x !== t) : k ? [t] : L.filter(x => khoa(x) !== 'khong').concat(t); FM.tra[c.id] = L; }
    const L = [].concat(FM.tra[c.id]), o2 = b.closest('[data-fmq]'); o2.querySelectorAll('.fm-c').forEach(n => n.setAttribute('aria-pressed', L.includes(c.lc[+n.dataset.v]) ? 'true' : 'false')); if (c.kieu === 'MOT' && c.khac) o2.querySelector('[data-fq]').value = ''; if (fmCo(c)) fmHetLoi(c.id); fmNhap(); },
  fmStt: async (v, d, b) => { const L = [...b.parentNode.children], sang = s => L.forEach(n => n.setAttribute('aria-pressed', +n.dataset.v === s ? 'true' : 'false')), cu = FM.stt; if (+v === cu) return; sang(+v); $('#fmsok').textContent = 'Đang giữ số ' + v + '...'; L.forEach(n => { n.disabled = true; });
    try { const r = await gui({ action: 'giuStt', guild: FM.g, stt: +v, don: FM.don }); if (r.don) fmGhiDon(r.don); if (r.ok) { FM.stt = +v; FM.loi.delete('stt'); fmNhap(); return fmBuocVe(); } if (r.code === 'STT_HET') { FM.trong = r.trong; if (!r.trong.includes(cu)) FM.stt = 0; return fmBuocVe('Số ' + v + ' vừa có người lấy, bạn chọn số khác nhé'); } if (r.code === 'DA_DUYET' || r.code === 'DONG') return veMoi(); throw new Error(r.message || 'Chưa giữ được số, thử lại'); }
    catch (e) { bao(e.message); if (b.isConnected) { sang(cu); $('#fmsok').textContent = ''; L.forEach(n => { n.disabled = false; }); } } },
  fmSuaDon: () => { FM.tra = JSON.parse(JSON.stringify(FM.tt.tra)); FM.stt = FM.trong.includes(FM.tt.stt) || FM.tt.tt === 'CHO' ? FM.tt.stt : 0; if (FM.stt && !FM.trong.includes(FM.stt)) FM.trong = FM.trong.concat(FM.stt).sort((a, b) => a - b); FM.sua = true; FM.buoc = 0; FM.loi.clear(); FM.kt = null; fmBuocVe(); },
  fmKichHoat: () => kichHoatTip(FM.bang, FM.tt.ma), fmXemPhieu: () => vaoCaNhan(FM.tt.ma, true),
  fmXemLuong: async () => { const r = await gui({ action: 'timNguoi', guild: FM.g, tu: FM.trung.ingame, stt: FM.trung.stt }); if (!r.ok) return bao('Chưa mở được phiếu, nhắn Thư ký để lấy link'); await vaoCaNhan(r.ma, true); }
});
