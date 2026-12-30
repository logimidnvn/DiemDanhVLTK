/* Cài đặt gom theo bang (Quản lý bang) và Form người mới: link #moi=<id bang> cho người chơi, trang sửa form và duyệt cho thư ký.
   Kiểu dáng ở form.css. Nạp trước app1.js nên chỉ khai báo, không gọi gì ngay. */

/* ----- Cài đặt ----- */
async function veCaiDat() {
  const tenQ = chu() ? 'tài khoản chủ' : S.me.thuKy ? 'thư ký của bang' : (quyenCua().map(k => TENQ[k]).filter(Boolean).join(', ') || 'Không có quyền'), mot = S.bang.length === 1 && !chu();
  return [tenQ.charAt(0).toUpperCase() + tenQ.slice(1), h`<div class="ds"><div class="row"><span><span class="sub">Tên hiển thị của bạn</span><strong style="font-size:18px">${S.me.ten}</strong><span class="sub">Tên đăng nhập: ${S.me.id}</span></span><button class="btn sm nhat" data-a="doiTen">Đổi tên</button></div><button type="button" class="row cdr" data-a="doiMatKhau"><span><strong>Đổi mật khẩu</strong>${S.me.tam && h`<span class="sub bad">Đang dùng mật khẩu tạm, đổi ngay để khỏi bị khoá</span>`}</span>${ic('phai', 22, 2.2)}</button></div>
  ${quyenCua().some(k => k !== 'XEM') && h`<section class="dsev"><h2 class="cdh">Bang</h2><div class="ds">${di(mot ? 'bangct' : 'bang', 'Quản lý bang', mot ? tenBang() : 'Lịch, lương, chấm công, form người mới')}${di('linkbang', 'Link của bang', 'Đăng ký, xem lương, đấu giá')}</div></section>`}
  <section class="dsev"><h2 class="cdh">Ứng dụng</h2><div class="ds"><div class="row cdm"><strong>Màu nền</strong>${seg([['auto', 'Theo máy'], ['sang', 'Sáng'], ['toi', 'Tối']], nho.doc('vl_mau') || 'auto', 'mau', 'Màu nền')}</div>${di('huongdan', 'Trung tâm trợ giúp', 'Gõ câu hỏi, app chỉ cách làm')}</div></section>
  ${co('CHU') && !chu() && h`<section class="dsev"><h2 class="cdh">Người giúp việc</h2><div class="ds">${di('thuky', 'Thư ký', 'Thêm tối đa 2 người, cấp lại mật khẩu')}</div></section>`}
  ${tmHan() && !S.me.thuKy && h`<section class="dsev"><h2 class="cdh">Gói đang dùng</h2><div class="ds">${di('giahan', tmHan().loai === 'THU' ? 'Dùng thử' : 'Gói trả phí', (tmKhoa() ? 'Đã hết hạn ' : 'Tới ') + tmNgay(tmHan().het) + '. Bấm để gia hạn')}</div></section>`}
  ${chu() && h`<section class="dsev"><h2 class="cdh">Hệ thống</h2><div class="ds">${di('thuongmai', 'Thương mại', 'Mở bán, duyệt bang, nhận tiền')}${gmDong()}${di('user', 'Người dùng và quyền', 'Thêm, sửa, khoá')}${di('nhatky', 'Nhật ký thao tác', 'Ai làm gì, lúc nào')}${di('saoluu', 'Sao lưu mỗi đêm', h`<span id="slg">${slGan()}</span>`)}<button type="button" class="row cdr" data-a="xoaLichCong"><span><strong class="bad">Xoá lịch, chấm công, thu chi thưởng</strong><span class="sub">Áp dụng cho mọi bang</span></span></button></div></section>`}<button class="btn wide" data-a="ra">Đăng xuất</button>`];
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
  const x = S.bct = await goi('xemBangCT', {}), ql = co('TINH_LUONG') && !S.me.thuKy, ad = co('ADMIN_BANG'); MH.bangct[0] = tenBang(); S.dsb = S.bang;
  const chon = k => { const c = CD_CHON[k], v = c[2].find(o2 => o2[0] === x[k]) || c[2][0]; return h`<button type="button" class="row cdr" data-a="cdChon" data-v="${k}"><span><strong>${c[0]}</strong><span class="sub">${k === 'nguoiXem' ? 'Hiện trên trang Lương của tôi' : v[2]}</span></span><em class="cdv">${v[1]}</em>${ic('phai', 22, 2.2)}</button>`; };
  const muc = (t, ...m) => m.some(Boolean) && h`<section class="dsev"><h2 class="cdh">${t}</h2><div class="ds">${m}</div></section>`;
  const dan = (t, a, b, v, xau) => h`<a class="row" href="#${t}"><span><strong>${a}</strong><span class="sub">${b}</span></span>${v && h`<em class="cdv ${xau ? 'bad' : ''}">${v}</em>`}${ic('phai', 22, 2.2)}</a>`;
  return [x.soNguoi + ' người', h`${muc('Chấm công', ql && dan('lich', 'Lịch hoạt động', x.hoatDong.join(', ') || 'Chưa có hoạt động'), ad && chon('thuTu'))}
  ${muc('Lương', ql && chon('cach'), (chu() || co('CHU')) && dan('tinh', 'Cách tính lương', 'Hệ số, thưởng riêng, mốc thưởng', x.coLuong ? 'Đang bật' : 'Đang tắt'), ql && chon('nguoiXem'), ad && dan('canhbao', 'Cảnh báo chốt lương', 'Giờ nhắc, người nhận tin Zalo'))}
  ${muc('Thành viên', co('CHAM_CONG') && dan('formmoi', 'Form của bang', 'Người mới, người cũ, duyệt, nội dung form', x.cho ? x.cho + ' chờ duyệt' : x.formMo ? 'Đang nhận' : 'Đang tắt', x.cho), ad && dan('itdicd', 'Cảnh báo ít hoạt động', 'Ngưỡng nhắc và đề xuất cho rời', x.itDi ? 'Đang bật' : 'Đang tắt'))}
  ${muc('Nhật ký', ad && lxDong(), chu() && h`<button type="button" class="row cdr" data-a="nkBang"><span><strong>Nhật ký thao tác</strong><span class="sub">Ai làm gì ở bang này</span></span>${ic('phai', 22, 2.2)}</button>`)}
  ${muc('Bang này', chu() && h`<button type="button" class="row cdr" data-a="suaBang" data-v="${S.g}"><span><strong>Tên bang, ẩn bang</strong></span>${ic('phai', 22, 2.2)}</button>`, chu() && h`<button type="button" class="row cdr" data-a="xoaBangHang" data-v="${S.g}" data-ten="${tenBang()}"><span><strong class="bad">Xoá bang</strong></span></button>`)}`];
}
async function cdChonDo(k) {
  const c = CD_CHON[k], cu = S.bct[k], r = await hoi(c[0], h`<p class="sub">${c[1]}</p><div class="cdc" role="radiogroup" aria-label="${c[0]}">${c[2].map(o2 => h`<label><input type="radio" name="v" value="${o2[0]}" ${o2[0] === cu ? 'checked' : ''}><span><b>${o2[1]}</b><small>${o2[2]}</small></span></label>`)}</div>`);
  if (!r || !r.v || r.v === cu) return; await goi(c[3], { [c[4]]: r.v }); bao('Đã lưu'); await ve();
}

const doiBangDo = v => { if (S.g !== v) { S.g = v; nho.ghi('vl_g', v, true); S.x = null; S.tvN = null; S.nb = {}; S.wtv = ''; } };

/* ----- Form người mới: trang của bang ----- */
const fmLinkBang = () => linkCua('moi'), fmCho = () => S.viec.filter(v => v.guild === S.g && v.loai === 'DON_MOI').reduce((a, v) => a + v.soLuong, 0), fmChoMoi = () => S.viec.filter(v => v.guild === S.g && v.loai === 'DON_MOI').reduce((a, v) => a + (v.moi == null ? v.soLuong : v.moi), 0);
const fmLoiMoi = () => 'FORM CỦA BANG\nBANG ' + tenBangMoi().toUpperCase() + '\n\nAnh em mới vào bang bấm link, điền thông tin, app tự cấp STT:\n' + fmLinkBang() + '\n\nNgười cũ cập nhật cấp, trang bị, đổi tên, đổi acc hoặc mới quay lại cũng bấm link này, chọn "Tôi là người cũ".';
const fmTheTV = () => { if (!co('CHAM_CONG')) return ''; const n = fmCho(); return h`<section class="box fmt"><div><h2>Form của bang</h2><p class="sub">Người mới đăng ký, người cũ cập nhật</p></div><div class="g2"><button type="button" class="btn sm nhat" data-a="chep" data-v="${fmLinkBang()}">${ic('chep', 17, 2)}Chép link</button><a class="btn sm ${n ? 'main' : ''}" href="#duyetmoi">Duyệt${n ? ' (' + n + ')' : ' form'}</a></div></section><div class="ds">${di('itdi', 'Ít hoạt động', idSo() ? h`<b class="bad">${idSo()} người cần xem</b>` : 'Ai vắng nhiều tuần liền')}</div>`; };
async function veFormMoi() {
  const f = await goi('xemForm', {}), d = await goi('xemDonMoi', {}), n = d.list.length, bb = f.cau.filter(c => c.bat).length;
  return [tenBang(), h`<div class="ds"><div class="row"><span><strong>Nhận người mới</strong><span class="sub">${f.mo ? 'Đang nhận' : 'Đang tắt, người cũ vẫn gửi được'}, còn ${d.soTrong} số trống, ${d.duBi} số dự bị</span></span>${co('ADMIN_BANG') && sw('fmMo', f.mo, 'Nhận người mới')}</div></div>
  <section class="box dcg10"><h2 class="fs15" style="margin:0">Link gửi cho người chơi</h2><p class="fmu">${fmLinkBang()}</p><button type="button" class="btn main big" data-a="chep" data-v="${fmLinkBang()}">${ic('chep', 20, 2)}Chép link form</button><button type="button" class="btn wide nhat" data-a="fmChepMoi">Chép lời nhắn kèm link</button><p class="sub">Dán vào nhóm Zalo của bang hoặc gửi riêng. Người mới và người cũ dùng chung link này.</p></section>
  <div class="ds">${di('duyetmoi', 'Duyệt form', n ? h`<b class="bad">${n} người đang chờ</b>` : 'Chưa có ai chờ duyệt')}${co('ADMIN_BANG') && di('formsua', 'Nội dung form', f.cau.length + ' câu hỏi, ' + (bb === f.cau.length ? 'đều bắt buộc' : bb + ' câu bắt buộc'))}</div>`];
}

/* ----- Link của bang: mọi link gửi đi nằm một chỗ. Tin từng phiên đấu giá vẫn chép ở Sàn đấu ----- */
const lkLoi = loai => { const b = 'BANG ' + tenBangMoi().replace(/^bang\s+/i, '').toUpperCase(), l = linkCua(loai); return loai === 'moi' ? fmLoiMoi() : loai === 'bang' ? 'XEM CÔNG VÀ LƯƠNG\n' + b + '\n\nAnh em bấm link, gõ STT hoặc tên để xem công và lương:\n' + l + '\n\nLần đầu vào bạn tạo mật khẩu, lần sau máy tự nhớ.' : 'SÀN ĐẤU GIÁ\n' + b + '\n\nAnh em bấm link để xem món đang đấu và trả giá:\n' + l; };
async function veLinkBang() {
  let tat = false; if (co('CHAM_CONG')) try { tat = !(await goi('xemForm', {})).mo; } catch { /* không đọc được thì chỉ thiếu dòng nhắc */ }
  const the = (loai, ten, phu, luuY) => { const l = loai ? linkCua(loai) : location.href.split(/[?#]/)[0]; return h`<section class="box lkb"><div class="lkb-d"><span><h2>${ten}</h2><p class="sub">${phu}</p></span><a class="btn sm nhat" href="${l}" target="_blank" rel="noopener" aria-label="Mở thử link ${ten}">Mở thử</a></div>${luuY && h`<p class="sub bad">${luuY}</p>`}<p class="fmu">${l.replace(/^https?:\/\//, '')}</p><div class="${loai ? 'g2' : ''}"><button type="button" class="btn main ${loai ? '' : 'wide'}" data-a="chep" data-v="${l}">Chép link</button>${loai && h`<button type="button" class="btn" data-a="lkMoi" data-v="${loai}">Chép kèm lời nhắn</button>`}</div></section>`; };
  return ['Mỗi bang có link riêng, gửi đúng bang', h`${S.bang.length > 1 && S.bang.length < 4 && seg(S.bang.map(b => [b.id, b.ten]), S.g, 'lkBang', 'Chọn bang')}
  ${the('moi', 'Đăng ký mới', 'Người mới đăng ký, người cũ cập nhật, thư ký duyệt', tat && 'Đang tắt nhận người mới, bật lại ở Form của bang.')}${the('bang', 'Xem lương', 'Gõ STT hoặc tên để xem công và lương')}${the('dau', 'Đấu giá', 'Mở thẳng sàn đấu của bang')}${the('', 'Trang quản trị', 'Cho thư ký, cần tài khoản. Dùng chung mọi bang')}`];
}

/* ----- duyệt ----- */
const fmLuc = s => { const d = new Date(s), n = new Date(); return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }) + (d.toDateString() === n.toDateString() ? '' : ' ngày ' + d.getDate() + '/' + (d.getMonth() + 1)); };
const dmGop = () => S.dm.filter(d => d.gop && !d.canhBao.length);
async function dmHetDo() { const L = dmGop(), con = S.dm.length - L.length; if (!await hoi('Duyệt ' + L.length + ' form cập nhật?', h`<p>Các form này không trùng ai, không đổi môn phái, cấp và lực tay hợp lý.</p>${con > 0 && h`<p class="sub">${con} form còn lại bạn xem và duyệt từng người.</p>`}`, 'Duyệt hết')) return; const r = await goi('duyetNhieu', { ids: L.map(d => d.id) }); bao('Đã duyệt ' + r.xong + ' form' + (r.lai ? ', còn ' + r.lai + ' form cần xem riêng' : '')); await ve(); chuong(); }
async function veDuyetMoi() {
  const xong = S.dmXong === S.g, r = await goi('xemDonMoi', xong ? { xong: true } : {}); S.dm = r.list; const cu = r.list.filter(d => d.loai).length, hai = cu > 0 && cu < r.list.length, L = hai && S.dmAi ? r.list.filter(d => !!d.loai === (S.dmAi === 'cu')) : r.list;
  const dong = d => h`<dl class="fmk">${d.dong.map(x => h`<div><dt>${x.ten}</dt><dd>${x.v}</dd></div>`)}</dl>`;
  return [xong ? r.list.length + ' người đã duyệt' : r.list.length ? r.list.length + ' người đang chờ' : 'Không có ai đang chờ', h`${seg([['', 'Chờ duyệt'], ['1', 'Đã duyệt']], xong ? '1' : '', 'dmLoc', 'Lọc đơn')}${hai && h`<div class="tm-loc">${[['', 'Tất cả', r.list.length], ['moi', 'Người mới', r.list.length - cu], ['cu', 'Người cũ', cu]].map(x => h`<button type="button" aria-pressed="${(S.dmAi || '') === x[0] ? 'true' : 'false'}" data-a="dmAi" data-v="${x[0]}">${x[1]} ${x[2]}</button>`)}</div>`}
  ${!xong && dmGop().length > 1 && h`<button type="button" class="btn main big" data-a="dmHet">Duyệt ${dmGop().length} form không có cảnh báo</button>`}${L.map(d => xong ? h`<details class="card fmd"><summary><span><strong>${d.stt}. ${d.ingame}</strong><span class="sub">${d.zalo}, duyệt ${fmLuc(d.luc)}${d.by && ' bởi ' + d.by}</span></span>${d.loai && fcNhan(d.loai)}${ic('xuong', 20, 2.2)}</summary>${dong(d)}</details>`
    : d.loai ? fcDuyet(d) : h`<section class="card"><div><h2 class="fs17">${d.stt}. ${d.ingame}</h2><p class="sub">${d.zalo}, gửi ${fmLuc(d.luc)}</p><p class="sub ${d.daNoi ? 'ok' : ''}">${d.daNoi ? 'Đã kích hoạt Bot, duyệt xong Bot nhắn ngay' : 'Chưa kích hoạt Bot'}</p></div>${d.canhBao.map(c => h`<p class="fmc">${c}</p>`)}${dong(d)}<div class="g2"><button type="button" class="btn" data-a="dmTuChoi" data-v="${d.id}">Từ chối</button><button type="button" class="btn ${d.cu ? '' : 'main'}" data-a="dmDuyet" data-v="${d.id}">${d.cu ? 'Là người mới' : 'Duyệt'}</button></div>${d.cu > 0 && h`<button type="button" class="btn main wide" data-a="dmDuyet" data-v="${d.id}" data-cu="${d.cu}">Đúng, người cũ quay lại</button>`}</section>`)}
  ${!r.list.length && h`<p class="none">${xong ? 'Chưa duyệt ai qua form.' : 'Gửi link form vào nhóm, ai điền xong sẽ hiện ở đây.'}</p>${!xong && h`<button type="button" class="btn wide nhat" data-a="chep" data-v="${fmLinkBang()}">Chép link form</button>`}`}`];
}
const fmTin = r => r.tin === 'DA_NHAN' ? ', Bot đã nhắn kết quả' : r.tin === 'LOI' ? ', nhưng Bot chưa nhắn được' : ', người này chưa kích hoạt Bot';
async function dmDuyetDo(id, stt, cu, chac) {
  const r = await goi('duyetDon', { id, ...(stt && { stt: +stt }), ...(cu && { cu: +cu }), ...(chac && { chac: true }) });
  if (r.code === 'CAN_XAC_NHAN') { const d = S.dm.find(x => x.id === id) || {}, k = await hoi('Duyệt ' + ((d.nguoi && d.nguoi.ten) || 'form này') + '?', h`<ul class="dm-cb">${r.canhBao.map(x => h`<li>${x}</li>`)}</ul><p class="sub">Chưa chắc thì hỏi lại người chơi trước khi duyệt.</p>`, 'Xác nhận duyệt'); return k ? dmDuyetDo(id, stt, cu, true) : null; }
  if (r.code === 'STT_HET') {
    if (!r.trong.length) return hoi('Hết số trống', h`<p>STT ${r.stt} đã có người và bang không còn số nào từ 1 đến 100.</p>`, '');
    const k = await hoi('STT ' + r.stt + ' đã có người', h`<label class="f">Chọn số khác<select name="s">${r.trong.map(s => h`<option value="${s}">${s}</option>`)}</select></label>`, 'Duyệt'); return k ? dmDuyetDo(id, k.s, cu, chac) : null;
  }
  bao('Đã duyệt ' + r.ingame + ', STT ' + r.stt + fmTin(r)); await ve(); chuong();
}
async function dmTuChoiDo(id) {
  const d = S.dm.find(x => x.id === id), k = await hoi('Từ chối ' + d.ingame + '?', h`${o('ly', 'Lý do (Bot gửi cho người chơi)', '', 'maxlength="200" placeholder="Ví dụ: Sai tên ingame"')}<p class="sub">${(!d.loai || d.loai === 'QUAY_LAI') && 'STT ' + d.stt + ' mở lại cho người khác. '}Người này sửa rồi gửi lại được.</p>`, 'Từ chối', 'red'); if (!k) return;
  const r = await goi('tuChoiDon', { id, lyDo: k.ly }); bao('Đã từ chối ' + r.ingame + fmTin(r)); await ve(); chuong();
}

/* ----- sửa nội dung form ----- */
let FMS = [], FME = null; const FM_KIEU = [['CHU', 'Chữ'], ['SO', 'Số'], ['MOT', 'Chọn 1'], ['NHIEU', 'Chọn nhiều']], FM_CD = ['zalo', 'ingame'];
const fmTay = nhan => h`<button type="button" class="fmy" data-tay aria-label="Đổi chỗ ${nhan}, dùng phím mũi tên lên xuống"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 8h14M5 12h14M5 16h14"/></svg></button>`;
const fmMoTa = c => [(FM_KIEU.find(k => k[0] === c.kieu) || [])[1], c.lc.length && c.lc.length + ' lựa chọn', c.khac && 'có Mục khác', c.bat ? 'bắt buộc' : 'không bắt buộc'].filter(Boolean).join(', ');
async function veFormSua() {
  FMS = (await goi('xemForm', {})).cau; const dong = (c, i) => h`<div class="fmr" data-i="${i}">${FM_CD.includes(c.id) ? '' : fmTay(c.ten)}<span><strong>${c.ten}</strong><span class="sub">${fmMoTa(c)}</span></span>${FM_CD.includes(c.id) ? h`<em class="sub">Cố định</em>` : h`<button type="button" class="btn sm chu" data-a="fmSua" data-v="${i}" aria-label="Sửa ${c.ten}">Sửa</button>`}</div>`;
  return ['Chỉ áp dụng cho ' + tenBang() + '. Kéo để đổi thứ tự.', h`<div class="ds">${FMS.slice(0, 2).map(dong)}<div data-keo="cau">${FMS.slice(2).map((c, i) => dong(c, i + 2))}</div></div><p class="sub">STT không cần hỏi: app tự cấp ngẫu nhiên một số còn trống từ 1 đến 100.</p><button type="button" class="btn main big" data-a="fmSua" data-v="-1">Thêm câu hỏi</button><div class="g2"><a class="btn" href="${fmLinkBang()}" target="_blank" rel="noopener">Xem thử</a><button type="button" class="btn" data-a="fmLay">Lấy từ bang khác</button></div>`];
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
function fmKeoXong(L) { if (L.dataset.keo !== 'cau') return; const m = [...L.children].map(e => +e.dataset.i); if (m.every((x, i) => x === i + 2)) return; lam(async () => { try { await fmLuu(FMS.slice(0, 2).concat(m.map(i => FMS[i])), 'Đã đổi thứ tự'); } finally { await ve(); } }); }
document.addEventListener('pointerdown', e => { const t = e.target.closest && e.target.closest('[data-tay]'); if (!t || e.button) return; e.preventDefault(); const d = t.closest('[data-i]'); fmKeo = { d, L: d.parentNode }; d.classList.add('keo'); try { t.setPointerCapture(e.pointerId); } catch { /* bỏ qua */ } });
document.addEventListener('pointermove', e => { if (!fmKeo) return; const { d } = fmKeo, y = e.clientY, tr = d.previousElementSibling, sa = d.nextElementSibling, giua = x => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; }; if (tr && y < giua(tr)) fmDoiCho(d, false); else if (sa && y > giua(sa)) fmDoiCho(d, true); });
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { if (!fmKeo) return; const { d, L } = fmKeo; fmKeo = null; d.classList.remove('keo'); fmKeoXong(L); }));
document.addEventListener('keydown', e => { const t = e.target.closest && e.target.closest('[data-tay]'); if (!t || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const d = t.closest('[data-i]'); if (fmDoiCho(d, e.key === 'ArrowDown')) { t.focus(); fmKeoXong(d.parentNode); } });

/* ----- thành viên ít hoạt động ----- */
/* Thẻ và bộ lọc ở trang Lương, Bang: hỏi máy chủ 1 lần rồi nhớ 10 phút, xoá khi có lệnh làm số tuần đổi */
let IT = null; const IT_DOI = /chot|nghi|itdi|TV|don|roi|xoa/i, IT_MUC = [[0, 'Tất cả'], [1, '1 tuần'], [2, '2 tuần'], [3, 'Từ 3 tuần']];
async function itTai() {
  if (!co('CHAM_CONG')) return IT = null; const g = S.g; if (IT && IT.g === g && Date.now() - IT.luc < 6e5) return IT;
  try { const r = await goi('xemItDi', {}, 1); IT = { g, luc: Date.now(), bat: r.cai.bat, nguong: r.cai.nguong, soTuan: r.soTuan, m: Object.fromEntries(r.dem || []) }; } catch { IT = null; } return IT;
}
const itSo = stt => (IT && IT.g === S.g && IT.m[stt]) || 0, itMuc = (n, w) => n > 0 && (!w || (w === 3 ? n >= 3 : n === w)), itKhop = stt => itMuc(itSo(stt), S.itW || 0);
const itTag = stt => itSo(stt) > 0 && h`<em class="tvt it ${itSo(stt) >= 3 ? 'do' : ''}">Ít đi ${itSo(stt)} tuần</em>`;
const itHang = L => IT && IT.bat && IT.soTuan > 0 && h`<div class="itw" role="group" aria-label="Số tuần liền ít hoạt động">${IT_MUC.map(([w, t]) => h`<button type="button" data-a="itW" data-v="${w}" aria-pressed="${(S.itW || 0) === w ? 'true' : 'false'}">${t} <b>${L.filter(s => itMuc(itSo(s), w)).length}</b></button>`)}</div><p class="sub itg">Đi dưới ${IT.nguong}% số buổi, tính các tuần đã chốt gần nhất.</p>`;
const itTrong = () => !IT ? 'Chưa tải được, bạn mở lại trang.' : !IT.bat ? 'Cảnh báo ít hoạt động đang tắt ở bang này.' : !IT.soTuan ? 'Bang chưa có tuần nào chốt. Chốt tuần đầu tiên xong, app tự nhận ra ai ít đi.' : 'Không có ai trong mục này.';
const idSo = () => S.viec.filter(v => v.guild === S.g && v.loai === 'IT_DI').reduce((a, v) => a + v.soLuong, 0);
async function veItDi() {
  const r = S.itd = await goi('xemItDi', {}), c = r.cai, cd = co('ADMIN_BANG') && h`<a class="btn wide" href="#itdicd">Đặt ngưỡng cảnh báo</a>`;
  if (!c.bat) return [tenBang(), h`<p class="none">Cảnh báo đang tắt ở bang này.</p>${cd}`];
  if (r.soTuan < c.nhac) return [tenBang(), h`<div class="box"><p>Cần ít nhất ${c.nhac} tuần đã chốt mới báo được. Bang đang có ${r.soTuan} tuần.</p><p class="sub mt6">Mỗi tuần chốt xong app tự tính, bạn không phải làm gì thêm.</p></div>${cd}`];
  const lau = r.list.filter(x => x.n >= c.roi), moi = r.list.filter(x => x.n < c.roi);
  const the = x => h`<button type="button" class="card idt" data-a="idMo" data-v="${x.stt}"><span class="idd"><span><strong>${x.stt}. ${x.ingame}</strong><span class="sub">${x.zalo}${x.nhacLuc && h`${x.zalo && ', '}đã nhắc ${fmLuc(x.nhacLuc)}`}</span></span><em class="cdv">Xử lý</em></span><span class="idw">${x.tuan.map(t => t.nghi ? h`<i class="n">Nghỉ<small>${ngan(t.d)}</small></i>` : h`<i class="${t.it ? 'x' : 'd'}">${t.co}/${t.buoi}<small>${ngan(t.d)}</small></i>`)}</span></button>`;
  const nhom = (L, ten, phu, bad, nut) => L.length > 0 && h`<section class="idn"><div class="idh"><h2 class="${bad ? 'bad' : ''}">${ten} (${L.length})</h2><span class="sub">${phu}</span></div>${L.map(the)}${nut}</section>`;
  return ['Đi dưới ' + c.nguong + '% số buổi. Số trong ô: buổi đã đi / tổng buổi, ngày là đầu tuần.', h`${nhom(lau, 'Từ ' + c.roi + ' tuần liền', 'Cân nhắc cho rời', 1)}${nhom(moi, (c.roi - 1 > c.nhac ? c.nhac + ' đến ' + (c.roi - 1) : c.nhac) + ' tuần liền', 'Nên nhắc trước', 0, h`<button type="button" class="btn main big" data-a="idNhacNhom">Nhắc cả nhóm này qua Bot</button>`)}${!r.list.length && h`<p class="none">Không có ai vắng nhiều tuần liền.</p>`}${cd}`];
}
const idCua = v => S.itd.list.find(x => x.stt === +v);
function idMoDo(v) {
  const x = idCua(v), nut = (a, t, s, c) => h`<button type="button" class="row cdr" data-a="${a}" data-v="${v}"><span><strong class="${c || ''}">${t}</strong><span class="sub">${s}</span></span>${ic('phai', 20, 2.2)}</button>`; dlg.classList.remove('giua');
  tam(x.stt + '. ' + x.ingame, x.n + ' tuần liền đi ' + x.dem[0] + '/' + x.dem[1] + ' buổi.' + (x.cuoi ? ' Lần cuối: ' + x.cuoi.ten + ' ' + ngan(x.cuoi.ngay) + '.' : ''), h`<div class="ds">${x.noi ? nut('idNhac', 'Nhắc qua Bot', x.nhacLuc ? 'Đã nhắc ' + fmLuc(x.nhacLuc) : 'Đã nối Zalo, Bot nhắn riêng') : nut('idChep', 'Chép lời nhắc', 'Chưa nối Zalo, bạn dán vào tin nhắn riêng')}${nut('idNghi', 'Có xin nghỉ', 'Không cảnh báo tới ngày bạn chọn')}${co('ADMIN_BANG') && nut('idRoi', 'Cho rời bang', 'Công và lương cũ vẫn giữ', 'bad')}</div>`);
}
async function idGui(stts) {
  const r = await goi('nhacItDi', { stts }); bao(r.gui ? 'Bot đã nhắc ' + r.gui + ' người' + (r.chuaNoi ? ', ' + r.chuaNoi + ' người chưa nối Zalo' : '') + (r.loi ? ', ' + r.loi + ' tin lỗi' : '') : r.vuaNhac ? 'Vừa nhắc trong 24 giờ, để mai nhắc lại nhé' : 'Chưa gửi được tin nào'); await ve(); chuong();
}
async function veItDiCD() {
  const c = (await goi('xemItDi', {})).cai, o3 = (k, t, ds, dv) => h`<div class="row cdm"><strong>${t}</strong>${seg(ds.map(n => [String(n), n + dv]), String(c[k]), 'idDat_' + k, t)}</div>`;
  return [tenBang(), h`<div class="ds"><div class="row"><span><strong>Bật cảnh báo</strong><span class="sub">Hiện ở nút chuông sau khi chốt tuần</span></span>${sw('idBat', c.bat, 'Bật cảnh báo')}</div>${c.bat && h`${o3('nguong', 'Tính là ít khi đi dưới', [20, 30, 50], '%')}${o3('nhac', 'Nhắc từ', [1, 2, 3], ' tuần')}${o3('roi', 'Đề xuất cho rời từ', [3, 4, 5], ' tuần')}`}</div><p class="sub">Chỉ tính tuần đã chốt. Không tính người vào bang chưa đủ 2 tuần, người đang xin nghỉ và tuần bang không chấm công. App chỉ đề xuất, không tự cho ai rời.</p>`];
}
const idLuu = async p => { await goi('luuItDi', p); bao('Đã lưu'); await ve(); chuong(); };

/* ----- hướng dẫn kích hoạt Bot, dùng chung cho phiếu lương và form người mới ----- */
function kichHoatTip(bang, ma) {
  tip('Kích hoạt Bot Zalo để xem Chấm Công và Lương', h`<ol class="kh-buoc rong"><li>Mở <b>Zalo</b>, tìm <b>${TEN_BOT}</b></li><li>Nhập vào ô chat <b>“${tenGon(bang)}”</b> hoặc chép mã rồi dán vào ô chat<span class="kh-ma2"><b>${ma}</b><button type="button" data-a="chep" data-v="${ma}">${ic('chep', 16, 2)}Chép mã</button></span></li><li>Bấm <b>Gửi</b></li></ol><a class="kh-nut" href="${LINK_BOT}" target="_blank" rel="noopener">Mở Zalo</a>`);
}

/* ===== Người chơi điền form: #moi=<id bang> ===== */
let FM = null; const fmMoi = () => { const m = location.hash.match(/^#moi=(\w{1,40})$/); return m ? m[1] : ''; };
const fmKhung = (tieu, than) => { app.innerHTML = out(h`<div class="smon fm"><h1 class="sm-an-chu">Gia Nhập Bang</h1>${new Raw(SM_MAI.replace('Sổ Lương Bang', 'Gia Nhập Bang'))}<div class="sm-giay"><div class="kh-dau"><h2>${tieu}</h2>${FM.bang && h`<p>Bang <b>${FM.bang}</b></p>`}</div>${than}</div><div class="sm-mep"></div></div>`); };
const fmGhiDon = id => { FM.don = id; nho.ghi('vl_don_' + FM.g, id, true); };
const fmNhap = () => FC || nho.ghi('vl_nhap_' + FM.g, JSON.stringify(FM.tra), true); // chuyển sang game xem thông tin rồi quay lại không mất
async function veMoi() {
  FM = { g: fmMoi(), bang: '', tra: {}, buoc: 0, loi: new Set() }; FM.don = nho.doc('vl_don_' + FM.g); document.title = 'Form của bang - Điểm Danh Jx1'; app.innerHTML = out(h`<div class="login"><p class="sub">Đang tải...</p></div>`);
  let r; try { r = await gui({ action: 'moForm', guild: FM.g, don: FM.don }); } catch (e) { return fmKhung('Chưa mở được form', h`<p class="kh-loi">${e.message}</p><button type="button" class="kh-nut" data-a="fmTai">Tải lại</button>`); }
  if (!r.ok && r.code === 'DONG' && r.cau) r = { ok: true, dong: true, bang: r.bang, cau: r.cau }; // ngưng nhận người mới, người cũ vẫn gửi được
  if (!r.ok) { FM.bang = r.bang || ''; return fmKhung(r.code === 'DONG' ? 'Đang tạm ngưng nhận' : 'Link không đúng', h`<p class="fm-giua">${r.code === 'DONG' ? 'Bang chưa nhận người mới lúc này. Bạn nhắn Thư ký để biết thêm.' : 'Bạn xin lại link form từ Thư ký của bang.'}</p>`); }
  Object.assign(FM, { dong: r.dong, het: r.het, dau: r.don && r.don.tt === 'DUYET' ? r.don : null, bang: r.bang, cau: r.cau, tt: r.don, buocs: fmChia(r.cau) });
  if (r.don) return fmTrangThai();
  try { FM.tra = JSON.parse(nho.doc('vl_nhap_' + FM.g) || '{}'); } catch { /* bản nháp hỏng thì bỏ */ }
  fcChon();
}
const fmHetSo = () => fmKhung('Bang đã đủ người', h`<p class="fm-giua">Bang không còn số trống từ 1 đến 100. Bạn nhắn Thư ký để được xếp chỗ.</p><button type="button" class="kh-nut nhe" data-a="fcVe">Lùi</button>`);
/** Chia câu hỏi thành tối đa 3 bước ngắn: tên, rồi phần còn lại tách đôi khi nhiều lựa chọn */
function fmChia(cau) {
  const con = cau.slice(2), b1 = ['zalo', 'ingame']; while (con.length && b1.length < 5 && (con[0].kieu === 'CHU' || con[0].kieu === 'SO')) b1.push(con.shift().id);
  const a = [], b = []; let n = 0; con.forEach(c => { n += c.lc.length || 1; (b.length || (a.length && n > 14) ? b : a).push(c.id); });
  return [['Thông tin của bạn', b1], [a.includes('phai') ? 'Nhân vật' : 'Thông tin thêm', a], [b.includes('trangbi') ? 'Trang bị và vai trò' : 'Thông tin thêm', b]].filter(x => x[1].length);
}
const fmCau = id => FM.cau.find(c => c.id === id);
const fmCo = c => { const v = FM.tra[c.id], k = c.khac && String(FM.tra[c.id + '_khac'] || '').trim(); return !!k || (Array.isArray(v) ? v.length > 0 : c.kieu === 'SO' ? /^\d[\d.,\s]{0,14}$/.test(String(v || '').trim()) : !!String(v || '').trim()); };
const fmNhacLoi = c => c.kieu === 'SO' && String(FM.tra[c.id] || '').trim() ? 'Chỉ nhập số' : c.kieu === 'MOT' ? 'Chọn 1 mục' : c.kieu === 'NHIEU' ? 'Chọn ít nhất 1 mục' : 'Bạn chưa điền câu này';
function fmO(id) {
  const c = fmCau(id), v = FM.tra[id], chon = Array.isArray(v) ? v : v ? [v] : [], hai = c.lc.length > 3 && c.lc.every(t => t.length < 36), loi = FM.loi.has(id);
  const nhan = h`<span class="fm-l" id="l-${id}">${c.ten}${!c.bat && h`<i> (không bắt buộc)</i>`}</span>${c.ghiChu && h`<small class="fm-g" id="g-${id}">${c.ghiChu}</small>`}`;
  const than = c.kieu === 'CHU' || c.kieu === 'SO' ? h`<label>${nhan}<input data-fq="${id}" value="${v || ''}" maxlength="${id === 'zalo' || id === 'ingame' ? 60 : 300}" autocomplete="off" ${new Raw(c.kieu === 'SO' ? 'inputmode="decimal"' : 'autocapitalize="none" spellcheck="false"')} aria-required="${c.bat ? 'true' : 'false'}" ${loi ? new Raw('aria-invalid="true"') : ''}></label>${id === 'ingame' && h`<p class="fm-ok" id="fmtok" role="status"></p>`}`
      : h`${nhan}<div class="fm-ds ${hai ? 'hai2' : ''}" role="group" aria-labelledby="l-${id}">${c.lc.map((t, i) => h`<button type="button" class="fm-c" aria-pressed="${chon.includes(t) ? 'true' : 'false'}" data-a="fmChon" data-v="${i}" data-q="${id}">${t}</button>`)}</div>${c.khac && h`<input data-fq="${id}_khac" value="${FM.tra[id + '_khac'] || ''}" maxlength="200" placeholder="Mục khác..." aria-label="Mục khác của câu ${c.ten}">`}`;
  return h`<div class="fm-q ${loi ? 'thieu' : ''}" data-fmq="${id}">${than}${loi && h`<p class="fm-loi" role="alert">${fmNhacLoi(c)}</p>`}</div>`;
}
function fmBuocVe() {
  const [ten, ds] = FM.buocs[FM.buoc], cuoi = FM.buoc === FM.buocs.length - 1, L = ds.filter(i => FM.loi.has(i)); FM.tt = FM.tt && FM.sua ? FM.tt : null;
  fmKhung(ten, h`<div class="fm-b" aria-hidden="true">${FM.buocs.map((b, i) => h`<i class="${i <= FM.buoc ? 'x' : ''}"></i>`)}</div><p class="fm-n">Bước ${FM.buoc + 1}/${FM.buocs.length}</p>
  ${L.length > 0 && h`<p class="fm-bao" role="alert">Còn ${L.length} câu chưa điền: ${fmCau(L[0]).ten}</p>`}${ds.map(fmO)}
  <div class="fm-nut ${FM.buoc || !FM.sua ? '' : 'mot'}">${(FM.buoc > 0 || !FM.sua) && h`<button type="button" class="kh-nut nhe" data-a="fmLui">Lùi</button>`}<button type="button" class="kh-nut" data-a="fmTiep">${cuoi ? 'Gửi thông tin' : 'Tiếp tục'}</button></div>`);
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
    b.textContent = 'Đang gửi...'; const r = await gui({ action: 'guiForm', guild: FM.g, don: FM.don, tra: FM.tra });
    if (r.ok) { fmGhiDon(r.don.id); FM.tt = r.don; FM.sua = false; nho.xoa('vl_nhap_' + FM.g); return fmTrangThai(); }
    if (r.code === 'THIEU') { FM.loi = new Set(r.thieu); FM.buoc = Math.max(0, FM.buocs.findIndex(x => x[1].some(i => FM.loi.has(i)))); return fmBuocVe(); }
    if (r.code === 'TRUNG') return fmTrung(r.trung);
    if (r.code === 'HET_SO') return fmHetSo();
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
  if (FM.tt.loai) return fcTrangThai(FM.tt); FM.dau = FM.tt.tt === 'DUYET' ? FM.tt : null;
  const d = FM.tt, the = (n, t) => h`<div class="fm-the"><span>${n}</span><b class="so">${d.stt}</b><span>${t}</span></div>`;
  if (d.tt === 'DUYET') fmKhung('Đã vào bang', h`${the('STT của bạn', 'Thư ký đã duyệt')}<button type="button" class="kh-nut" data-a="fmXemPhieu">Xem công và lương</button><button type="button" class="kh-nut nhe" data-a="fcTimMo">Đổi tên, đổi acc, cập nhật</button>`);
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
  idMo: idMoDo, idNhac: async v => { await dgDong(); await idGui([+v]); }, idChep: async v => { const t = idCua(v).tin; await dgDong(); await chep(t); },
  idNghi: async v => { const x = idCua(v); await dgDong(); const r = await hoi(x.ingame + ' xin nghỉ', h`${o('den', 'Nghỉ tới hết ngày', cong(homNay(), 7), `type="date" required min="${homNay()}" max="${cong(homNay(), 180)}"`)}<p class="sub">Hết ngày này app đếm lại từ đầu.</p>`); if (!r) return; await goi('xinNghi', { stt: +v, den: r.den }); bao('Đã ghi ' + x.ingame + ' nghỉ tới ' + ngan(r.den)); await ve(); chuong(); },
  idRoi: async v => { const x = idCua(v); await dgDong(); if (!await hoi('Cho ' + x.ingame + ' rời bang?', h`<p>${x.n} tuần liền đi ${x.dem[0]}/${x.dem[1]} buổi.</p><p class="sub">${roiLoi(x.stt)}</p>`, 'Cho rời bang', 'red')) return; await goi('suaTV', { stt: +v, roiBang: true }); bao('Đã cho ' + x.ingame + ' rời bang'); await ve(); chuong(); },
  idNhacNhom: async () => { const L = S.itd.list.filter(x => x.n < S.itd.cai.roi), n = L.filter(x => x.noi).length; if (!n) return hoi('Chưa nhắc được', h`<p>Cả ${L.length} người trong nhóm chưa nối Zalo. Bấm vào từng người để chép lời nhắc.</p>`, ''); if (await hoi('Nhắc ' + n + ' người qua Bot?', h`<p class="wspl">${L.find(x => x.noi).tin}</p>${L.length > n && h`<p class="sub">${L.length - n} người chưa nối Zalo sẽ không nhận được.</p>`}`, 'Gửi')) await idGui(L.map(x => x.stt)); },
  idBat: (v, d, b) => idLuu({ bat: b.getAttribute('aria-checked') !== 'true' }), idDat_nguong: v => idLuu({ nguong: +v }), idDat_nhac: v => idLuu({ nhac: +v }), idDat_roi: v => idLuu({ roi: +v }),
  cdChon: cdChonDo, moBangCT: v => { doiBangDo(v); den('bangct'); }, lkBang: v => { doiBangDo(v); return ve(); }, lkMoi: v => chep(lkLoi(v)),
  fmMo: async (v, d, b) => { await goi('luuForm', { mo: b.getAttribute('aria-checked') !== 'true' }); bao('Đã lưu'); await ve(); }, fmChepMoi: () => chep(fmLoiMoi()),
  dmHet: dmHetDo, dmAi: v => { S.dmAi = v; return ve(); }, dmLoc: v => { S.dmXong = v ? S.g : ''; return ve(); }, dmDuyet: async (v, d, b) => { b.disabled = true; try { await dmDuyetDo(v, '', d.cu); } finally { b.disabled = false; } }, dmTuChoi: dmTuChoiDo,
  fmSua: fmSuaMo, fmKieu: v => { fmDocSua(); FME.kieu = v; if (fmChonDuoc() && !FME.lc.length) FME.lc = ['', '']; fmSuaVe(); $(`#fme [data-v=${v}]`).focus(); }, fmLuuCau: fmLuuCauDo,
  fmThemLC: () => { fmDocSua(); FME.lc.push(''); fmSuaVe(); [...document.querySelectorAll('#fme [name=lc]')].pop().focus(); }, fmBoLC: (v, d, b) => { b.closest('[data-i]').remove(); fmDocSua(); fmSuaVe(); },
  fmXoa: async () => { const i = FME.i; await dgDong(); if (!await hoi('Xoá câu hỏi này?', h`<p>${FMS[i].ten}</p><p class="sub">Câu trả lời của những đơn đã gửi vẫn giữ.</p>`, 'Xoá', 'red')) return; await fmLuu(FMS.filter((x, j) => j !== i), 'Đã xoá câu hỏi'); await ve(); },
  fmLay: async () => { const r = await hoi('Lấy nội dung form', h`<label class="f">Lấy từ<select name="b">${S.bang.filter(b => b.id !== S.g && b.active !== false).map(b => h`<option value="${b.id}">${b.ten}</option>`)}<option value="">Form mẫu ban đầu</option></select></label><p class="sub">Câu hỏi hiện tại của ${tenBang()} sẽ được thay thế.</p>`, 'Thay'); if (!r) return; await goi('luuForm', r.b ? { tuBang: r.b } : { macDinh: true }); bao('Đã thay nội dung form'); await ve(); },
  fmTai: () => veMoi(), fmTiep: fmTiepDo, fmLui: () => { if (!FM.buoc) return fcChon(); FM.buoc--; FM.loi.clear(); fmBuocVe(); }, fmTenKhac: () => { FM.buoc = 0; FM.kt = null; FM.tra.ingame = ''; fmNhap(); fmBuocVe(); fmToi('ingame'); },
  fmChon: (v, d, b) => { const c = fmCau(d.q), t = c.lc[+v]; if (c.kieu === 'MOT') { FM.tra[c.id] = t; if (c.khac) FM.tra[c.id + '_khac'] = ''; } else { let L = [].concat(FM.tra[c.id] || []); const k = khoa(t) === 'khong'; L = L.includes(t) ? L.filter(x => x !== t) : k ? [t] : L.filter(x => khoa(x) !== 'khong').concat(t); FM.tra[c.id] = L; }
    const L = [].concat(FM.tra[c.id]), o2 = b.closest('[data-fmq]'); o2.querySelectorAll('.fm-c').forEach(n => n.setAttribute('aria-pressed', L.includes(c.lc[+n.dataset.v]) ? 'true' : 'false')); if (c.kieu === 'MOT' && c.khac) o2.querySelector('[data-fq]').value = ''; if (fmCo(c)) fmHetLoi(c.id); fmNhap(); },
  fmSuaDon: () => { FM.tra = JSON.parse(JSON.stringify(FM.tt.tra)); FM.sua = true; FM.buoc = 0; FM.loi.clear(); FM.kt = null; fmBuocVe(); },
  fmKichHoat: () => kichHoatTip(FM.bang, FM.tt.ma), fmXemPhieu: () => vaoCaNhan(FM.tt.ma, true),
  fmXemLuong: async () => { const r = await gui({ action: 'timNguoi', mk: 1, guild: FM.g, tu: FM.trung.ingame, stt: FM.trung.stt }); if (!r.ok) return bao('Chưa mở được phiếu, nhắn Thư ký để lấy link'); await moPhieu({ guild: FM.g, stt: r.stt }, { luu: true }); }
});
