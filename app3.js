'use strict';
 // Sheets đôi khi trả Active dạng chữ "TRUE"/"FALSE" thay vì boolean thật, phải nhận cả hai
const tenHd = e => e.Ten_Hoat_Dong + ' ' + gio(e.Gio), dangChon = () => S.x.events.find(e => e.Event_ID === S.ev);
const oHd = k => h`<button class="hdg ${lop(k.e.Loai_Cong)}" aria-pressed="${k.e.Event_ID === S.ev ? 'true' : 'false'}" ${k.st === 'tat' ? new Raw('disabled aria-disabled="true" style="opacity:.55"') : new Raw(`data-a="chonEv" data-v="${k.e.Event_ID}"`)}><span class="gi ${k.st === 'xong' ? 'd' : ''}">${gio(k.e.Gio)}</span><span><strong>${k.e.Ten_Hoat_Dong}</strong><span class="sub ${k.st === 'xong' ? 'ok' : k.st === 'cho' ? 'bad' : ''}">${k.st === 'xong' ? k.n + ' người' + (k.r ? ', ' + k.r + ' tên chờ duyệt' : '') : k.st === 'tat' ? 'Đang tắt' : k.st === 'cho' ? 'Đang chờ ảnh' : 'Chưa tới giờ'}</span></span>${k.st === 'xong' && !k.r && h`<span class="ok" style="display:flex">${ic('xong', 24, 2.6)}</span>`}</button>`;
const nutAnh = () => { const e = dangChon(); return e && h`<button class="btn main big" data-a="danTen">${ic('cham', 22, 2.2)}Chấm Công</button>`; };
const ketQuaCham = () => { const kq = S.ketQua; return kq && kq.g === S.g && kq.ev === S.ev && kq.ngay === S.ngay ? kq : null; };
const phuNgay = ds => { const dc = ds.filter(k => k.st !== 'tat'), con = dc.filter(k => k.st !== 'xong').length; return thuDai(S.ngay) + ', ' + ngan(S.ngay) + '. ' + (!dc.length ? 'Lịch không có hoạt động.' : con ? 'Còn ' + con + ' trên ' + dc.length + ' hoạt động chưa chấm.' : 'Đã chấm đủ ' + dc.length + ' hoạt động.'); };



const doc64 = f => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => ko(new Error('Không đọc được ảnh ' + f.name)); r.readAsDataURL(f); });
const taiAnh = f => new Promise((ok, ko) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { i.u = u; ok(i); }; i.onerror = () => ko(new Error('File ' + f.name + ' không phải ảnh hợp lệ')); i.src = u; });
const canvasBlob = (c, q) => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('Máy không nén được ảnh này')), 'image/jpeg', q));
/** Thu nhỏ còn cạnh dài tối đa 1600 điểm ảnh, JPEG 60%: vẫn đọc rõ tên, nhẹ hơn ảnh chụp màn hình nhiều lần */

const shaTep = async f => { try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join(''); } catch { return ''; } };



let ocrW; 
/** Đọc tên ngay trên máy; không được thì gửi ảnh đã cắt cho máy chủ đọc */





/* ---------- dán tên: kiểm tra trước, trùng thì chọn, rồi mới cộng công ---------- */

/* ---------- duyệt từng tên ---------- */

/** Đoán nhanh STT/ingame/Zalo từ chữ trên ảnh (y hệt cách Reason hiển thị), để tiền điền vào ô "Thêm người mới". Backend tự đoán lại chuẩn hơn nếu bỏ trống. */

const tuan = x => h`<div style="display:grid;grid-template-columns:44px 1fr 44px;align-items:center"><button class="btn sm chu" style="padding:0;color:var(--i)" data-a="ngay" data-v="-7" aria-label="Tuần trước">${ic('trai', 24, 2.2)}</button><div style="text-align:center;font-weight:700;font-size:17px">Tuần ${ngan(x.week.start)} đến ${ngan(x.week.end)}</div><button class="btn sm chu" style="padding:0;color:var(--i)" data-a="ngay" data-v="7" aria-label="Tuần sau">${ic('phai', 24, 2.2)}</button></div>`;



/* ---------- thành viên ---------- */

const chipVT = (L, on) => h`${[{ ten: '', heSo: '' }].concat(L || []).map(v => h`<label><input type="radio" name="vaiTro" value="${v.ten}" ${v.ten === on ? 'checked' : ''}>${v.ten || 'Không'}${v.heSo && h`<small>×${so(v.heSo)}</small>`}</label>`)}`;
const demTV = () => { const g = S.tv.tong; return g.thanhVien + ' người' + (ART ? '' : ', ' + g.ketNoi + ' đã nối Zalo'); };
/* ---------- phát lương ---------- */

/* ---------- bot zalo ---------- */

/* ---------- lịch gửi (thêm / sửa) ---------- */

/* ---------- thông báo tự do: tin không liên quan công/lương, ai cũng gửi được ---------- */






/* ---------- nhập danh sách từ file ---------- */


/** items: [{t,x,y}] lấy từ pdf.js hoặc Tesseract (y lớn = ở trên). Gom theo dòng co giãn (không chia ô cứng), dò neo cột qua tiêu đề Tên Zalo/Tên Ingame, cột Hệ số lấy token số nằm cuối cùng bên phải mỗi dòng dữ liệu để khỏi lệch khi tiêu đề Hệ số nằm tách dòng hoặc giá trị bị trôi ngang. */










/* ---------- lương ---------- */
/** Sửa trong bảng đầy đủ: S.nb giữ các ô đã đổi, chỉ ghi khi bấm Lưu */
const soNB = () => Object.keys(S.nb).length, thanhNB = () => h`<div class="luu" style="position:static"><button class="btn big" data-a="boNB">${ic('dong', 20, 2.4)}Hủy</button><button class="btn main big" data-a="luuNB">${ic('xong', 22, 2.6)}Lưu ${soNB()} thay đổi</button></div>`;
const TENL = {}, tenL = m => TENL[m] || m;
/** Mỗi loại hoạt động một ô màu kèm số lần đi */
const demMau = (x, r) => { const L = x.dsLoai.filter(l => x.evLoai.includes(l.ma)); return h`<span class="demm" style="grid-template-columns:repeat(${Math.min(6, L.length) || 1},minmax(0,1fr))">${L.map(l => { const n = r.cham.reduce((a, c, i) => a + (x.evLoai[i] === l.ma && +c > 0 ? 1 : 0), 0); return h`<span class="${n ? lop(l.ma) : 'k'}">${l.ten}<b>${n}</b></span>`; })}</span>`; };
/** Tô phần tên khớp với chữ đang tìm, không phân biệt dấu và hoa thường */



/** Tấm trượt của một người: lưới công để chạm thêm, gỡ và cách tính lương */
/** Phiếu một người. Chạm ô chỉ là bản nháp (S.nhap): có màu = có công, xám = chưa có; bấm Lưu mới ghi, bấm X hoặc Hủy thì bỏ. */

const nhomQ = (x, l, sel, thuong) => h`<fieldset class="nhomq"><legend>${l}</legend>${x.dsLoai.filter(q => q.ma !== 'BOSS').sort((a, b) => (b.ma === 'PLD') - (a.ma === 'PLD')).map((q, i) => {
  const k = x.loai.indexOf(q.ma), c = k < 0 ? 0 : +x.quy[k], rieng = !LOP.includes(q.ma);
  return h`<label class="${lop(q.ma)}" ${new Raw(rieng ? `style="${mauNhomRieng(q.mau)}"` : '')}><input type="radio" name="quy" value="${q.ma}" ${sel ? (sel === q.ma ? 'checked' : '') : (i ? '' : 'checked')}><b>${q.ten}</b><small>${q.ma === 'PLD' ? 'Boss, PLD, BHTA, Lục Đại' : c ? 'đang có ' + so(c) : 'chưa có'}</small></label>`;
})}${thuong !== false && h`<label class="c-KHAC"><input type="radio" name="quy" value="CHUNG" ${sel === 'CHUNG' ? 'checked' : ''}><b>Thưởng riêng</b><small>không chia theo công</small></label>`}</fieldset>`;
/* ---------- xoá công theo ngày tự chọn ---------- */

/* ---------- thưởng riêng ---------- */


/* ---------- cài đặt ---------- */


const formEv = (x, e = {}) => h`${o('gio', 'Giờ', e.Gio || '21:00', 'type="time" required')}<label class="f">Loại hoạt động<select name="loai">${x.dsLoai.map(l => h`<option value="${l.ma}" ${l.ma === e.Loai_Cong ? 'selected' : ''}>${l.ten}</option>`)}</select></label>`;
const tenLoai = (x, ma) => (x.dsLoai.find(l => l.ma === ma) || {}).ten || ma;





// Moi quyen la 1 o tick DOC LAP, khong con xep chong (co the tick Chấm công + Admin bang ma khong can Tính lương).
const QOPT = [['XEM', 'Xem: chỉ xem bảng công'], ['CHAM_CONG', 'Chấm công: gửi ảnh, duyệt tên'], ['TINH_LUONG', 'Tính lương: xem lương/kim, đổi công thức, thưởng, chốt & phát lương'], ['ADMIN_BANG', 'Admin bang: lịch, danh sách, vai trò, mẫu tin, thu chi']];
// Du lieu tai khoan cu (truoc khi co quyen doc lap) luu 1 chuoi don cho moi bang - hien thi tick san dung
// nhung quyen ma muc do do tung bao gom, de sua lan dau khong lam mat quyen dang co.
const KE_THUA_CU_FE = { XEM: ['XEM'], CHAM_CONG: ['XEM', 'CHAM_CONG'], TINH_LUONG: ['XEM', 'CHAM_CONG', 'TINH_LUONG'], ADMIN_BANG: ['XEM', 'CHAM_CONG', 'TINH_LUONG', 'ADMIN_BANG'] };
const quyenHienCua = v => Array.isArray(v) ? v : (KE_THUA_CU_FE[v] || []);
const formQ = u => h`${S.dsb.length > 1 ? h`<label class="f">Áp dụng nhanh nhiều bang</label><div class="g2" role="group" aria-label="Quyền để áp dụng nhanh">${QOPT.map(q => h`<label class="ck"><input type="checkbox" class="qNhanh" value="${q[0]}">${q[1].split(':')[0]}</label>`)}</div><button class="btn sm" type="button" data-a="apDungQuyen" style="align-self:start">Áp dụng cho các bang đã tick "Quyền ở..." bên dưới</button>` : ''}
${S.dsb.map(b => { const hien = quyenHienCua((u.quyen || {})[b.id]); return h`<label class="f"><span class="bar"><input type="checkbox" class="pickBang" value="${b.id}">Quyền ở ${b.ten}</span><div class="g2" role="group" aria-label="Quyền ở ${b.ten}">${QOPT.map(q => h`<label class="ck"><input type="checkbox" name="q_${b.id}_${q[0]}" ${hien.indexOf(q[0]) >= 0 ? 'checked' : ''}>${q[1]}</label>`)}</div></label>`; })}`;
const layQ = r => { const o = {}; S.dsb.forEach(b => { const ds = QOPT.map(q => q[0]).filter(k => r['q_' + b.id + '_' + k]); if (ds.length) o[b.id] = ds; }); return o; };
const dauTongKet = k => h`<div class="ds">${k.lich.map(l => (l.kind !== 'LUONG' || k.coLuong) && h`<div class="row"><span><strong>${l.ten}</strong><span class="sub ${l.giu ? 'bad' : ''}">${l.giu ? 'Đang giữ: ' + l.giu : l.daGui || l.make ? [l.daGui && 'Đã gửi ' + l.daGui + ' người', l.make && 'đã gửi sang Make'].filter(Boolean).join(', ') : l.lichTom ? 'Gửi ' + l.lichTom : 'Chưa đặt lịch gửi'}</span></span>${/^chưa chấm/.test(l.giu) && h`<button class="btn sm" data-a="guiTin" data-v="${l.kind}">Gửi luôn</button>`}</div>`)}</div>`;
const nutRieng = x => h`${x.sheets && h`<a class="row" href="${x.sheets}" target="_blank" rel="noopener"><span><strong>Mở Google Sheets</strong><span class="sub">Bảng công đầy đủ của bang</span></span>${ic('phai', 22, 2.2)}</a>`}${x.daChot && h`<div class="row"><span><strong>Tin Zalo bị từ chối</strong><span class="sub">Chỉ gửi lại tin chắc chắn chưa tới</span></span><button class="btn sm" data-a="guiLai">Gửi lại</button></div>`}`;


/* ---------- gửi qua Make ---------- */

const giuMk = () => { const u = $('#mkUrl'); if (u) S.mk.url = u.value.trim(); };



/* ---------- bảng tổng kết: nguồn chữ cho tin Zalo ---------- */
const TEN_TIN = { CONG4: 'Thứ 4', CONG7: 'Chủ nhật', LUONG: 'Phiếu lương' };


/* ---------- mẫu tin nhắn: nhiều mẫu tự đặt tên mỗi loại, thêm/sửa/xoá tuỳ ý ---------- */
const KINDTEN = { CONG4: 'Công thứ 2, 3, 4', CONG7: 'Công cả tuần', LUONG: 'Phiếu lương', NOI: 'Nối Zalo' };

/** Máy tính: xem thử nằm cạnh ô soạn, tự cập nhật khi ngừng gõ */
let henMau; 


/* ---------- chuông ---------- */


/* ---------- hướng dẫn ---------- */
const HD = {
  tk: ['Thư ký', [
    ['Chấm công mỗi tối', 'Từ ảnh Discord tới bảng công', ['Chụp danh sách người trong kênh thoại Discord, thấy rõ số và tên.', 'Mở Chấm công. App chọn sẵn hoạt động đang thiếu ảnh, đổi nếu chưa đúng.', 'Bấm Upload Ảnh, chọn một hoặc nhiều ảnh, rồi bấm Chấm. Ảnh trùng app tự bỏ.', 'Qua Duyệt để xác nhận những tên máy chưa chắc.'], 'cham', 'Mở Chấm công'],
    ['Duyệt tên', 'Khi máy đọc chưa chắc', ['Trong Chấm công, những tên chưa chắc hiện ngay trong khung đỏ ở trên.', 'Đúng người thì bấm nút Đúng, là X. Sai thì chọn người khác trong danh sách gợi ý hoặc Tìm người khác.', 'Để bật Nhớ cách viết này, lần sau app tự nhận.'], 'cham', 'Mở Chấm công'],
    ['Thêm hoặc gỡ công bằng tay', 'Khi có người báo thiếu', ['Mở Lương, gõ tên vào ô tìm rồi chạm vào người đó.', 'Ô có màu là đã có công, ô xám là chưa. Chạm để thêm hoặc gỡ, bao nhiêu ô cũng được.', 'Bấm Lưu để xác nhận. Bấm X hoặc Hủy thì không có gì thay đổi.', 'Tuần đã chốt thì không sửa được.'], 'luong', 'Mở Lương'],
    ['Chấm bằng cách dán tên', 'Khi không có ảnh hoặc cần bổ sung', ['Trong Chấm công, chọn hoạt động rồi bấm Chấm Tay.', 'Mỗi dòng một người: STT, tên ingame, tên Zalo hoặc mã định danh đều được. Bấm Kiểm tra.', 'Khung vàng là tên bị trùng hoặc chưa khớp. Tick đúng người được cộng công.', 'Bấm Cộng công. Ai đã có công rồi thì app không cộng thêm.'], 'cham', 'Mở Chấm công'],
    ['Xem lại ngày, tuần, tháng', 'Biết còn thiếu ảnh nào', ['Trong Chấm công, bấm Hôm qua, Tuần này hoặc Tháng này.', 'Ở Tuần này, ô viền đỏ là hoạt động đang chờ ảnh. Chạm vào để chấm bù.'], 'cham', 'Mở Chấm công']]],
  ad: ['Admin bang', [
    ['Nhập thu chi', 'Trước khi chốt lương', ['Mở Lương, bấm Nhập thu chi.', 'Chọn Thu hoặc Chi, gõ số kim.', 'Khoản thu thì chọn nhóm: tiền Boss, BHTA, Lục Đại vào nhóm PLD. Khoản chi luôn trừ vào nhóm PLD.'], 'luong', 'Mở Lương'],
    ['Thưởng riêng cho từng người', 'Hoàn MB, thưởng kim', ['Mở Lương, vào Thưởng riêng.', 'Chọn người rồi gõ số kim mỗi người, hoặc dán danh sách "tên: số kim".', 'App tính tổng và hỏi lại trước khi ghi.'], 'thuong', 'Mở Thưởng riêng'],
    ['Chốt lương cuối tuần', 'Sáng hoặc chiều Chủ nhật', ['Duyệt hết tên và chấm đủ hoạt động. Chuông sẽ báo việc còn thiếu.', 'Mở Lương, xem lại số Cần phát rồi bấm Chốt lương tuần này.', ART ? 'Vào Bảng tổng kết để chép phiếu lương gửi mọi người.' : 'Bot tự gửi phiếu lương lúc 19h Chủ nhật. Chốt muộn hơn thì gửi ngay.', 'Sau khi chốt không sửa được công và lương của tuần đó.'], 'luong', 'Mở Lương'],
    ['Phát lương và đánh dấu', 'Để không phát hai lần', ['Mở Lương, bấm Tick người đã nhận lương.', 'Đưa kim cho ai thì tick người đó. Mục Chưa phát cho biết còn ai.'], 'tv', 'Mở danh sách'],
    ['Thêm thành viên', 'Dán danh sách hoặc nhập từ file', ['Mở Bang, bấm Thêm rồi dán mỗi dòng một người. Thiếu STT thì app tự cấp.', 'Có sẵn file Excel, PDF hoặc ảnh chụp bảng thành viên thì bấm Nhập danh sách từ file để thêm cả loạt.'], 'tv', 'Mở Bang'],
    ['Sửa STT, tên, vai trò', 'Khi bang sắp xếp lại', ['Mở Bang, tìm người rồi bấm Sửa.', 'Gõ STT mới. Số đó đang có người thì app hỏi để hai người đổi chỗ, công và lương vẫn theo đúng người.', 'Chọn Vai trò có sẵn, hoặc bấm Thêm để tạo vai trò dùng lại cho cả bang. Số ×2 cạnh tên là hệ số của vai trò.'], 'tv', 'Mở Bang'],
    ['Sửa mẫu tin nhắn', 'Lời nhắn theo ý của bang', ['Vào Cài đặt, Mẫu tin nhắn, chọn loại tin.', 'Sửa chữ tùy ý. Chạm các nút bên dưới để chèn tên, số công, số kim.', 'Bấm Xem thử để thấy tin bằng số thật của một người, rồi Lưu mẫu.'], 'mau', 'Mở Mẫu tin nhắn'],
    [ART ? 'Gửi tin công và lương' : 'Nối Zalo cho thành viên', ART ? 'Chép tin rồi dán vào Zalo' : 'Có sẵn tin để gửi nhóm', null, 'gui']]],
  chu: ['Chủ', [
    ['Chọn công thức lương', 'Tính gộp hoặc Chi tiết', ['Vào Cài đặt, Cách tính lương.', 'Bật Tính lương rồi chọn công thức. Mỗi công thức có công tắc nhân hệ số thưởng công riêng.', 'Bấm Xem cách tính để thấy ví dụ bằng số của bang.', 'Đổi công thức chỉ tính lại các tuần chưa chốt.'], 'tinh', 'Mở Cách tính lương'],
    ['Thêm bang', 'Mỗi bang dữ liệu riêng', ['Vào Cài đặt, Quản lý bang, bấm Thêm bang mới.', 'Chọn chép lịch và quy tắc từ bang đang có. Thành viên không chép sang.'], 'bang', 'Mở Quản lý bang'],
    ...(ART ? [['Đưa số liệu sang Google Sheets', 'File Excel còn công thức', ['Mở Lương, chọn tuần rồi bấm Tải Excel.', 'Tải file đó lên Google Drive và mở bằng Google Sheets.'], 'luong', 'Mở Lương'], ['Cho người khác cùng dùng', 'Mời làm Editor', ['Bấm Share trên artifact rồi mời người đó làm Editor.', 'Ai là Editor đều có toàn quyền với mọi bang, nên chỉ mời người tin được.'], '', '']]
      : [['Cấp quyền cho người khác', 'Theo từng bang', ['Vào Cài đặt, Người dùng và quyền, bấm Thêm người dùng.', 'Chọn quyền ở từng bang: Xem, Chấm công hoặc Admin.', 'Đặt mật khẩu rồi gửi tên đăng nhập và mật khẩu cho người đó, họ tự đổi lại mật khẩu trong Cài đặt nếu muốn.'], 'user', 'Mở Người dùng'], ['Kết nối Zalo và khảo sát', 'Làm một lần', ['Vào Cài đặt, Kết nối dữ liệu.', 'Dán link Google Sheets của khảo sát và token Zalo Bot.', 'Bấm Kiểm tra tất cả kết nối, mục nào đỏ thì sửa mục đó.'], 'ketnoi', 'Mở Kết nối'], ['Gửi tin qua Make', 'Nếu muốn tự dựng kịch bản', ['Trên Make, tạo kịch bản bắt đầu bằng Webhooks, Custom webhook rồi chép link.', 'Vào Cài đặt, Kết nối dữ liệu, Gửi qua Make. Dán link, bấm Lưu và gửi thử.', 'Trong Make, thêm Iterator cho danh_sach. Mỗi người có sẵn noi_dung là tin hoàn chỉnh.', 'Chọn Make hoặc Cả hai rồi bấm Lưu kết nối.'], 'make', 'Mở Kết nối Make']])]]
};

/** Bốn chỉ dẫn lần đầu mở app, khoanh đúng nút trên màn hình thật */
const BUOC = [['.loc', 'Chọn thời gian', 'Hôm nay để chấm công. Hôm qua, Tuần này, Tháng này để xem lại và chấm bù.'], ['#nanh', 'Gửi ảnh Discord ở đây', 'Chụp danh sách người trong kênh thoại rồi bấm nút này. App đọc tên và chấm công cho cả nhóm.'], ['#banduyet', 'Duyệt tên chưa chắc', 'Số đỏ là số tên máy chưa chắc. Bấm vào để xác nhận từng tên.'], ['#nhd', 'Cần giúp thì bấm dấu hỏi', 'Có hướng dẫn từng bước cho thư ký, admin và chủ.']];


/* ---------- hành động ---------- */
let ban = false; 
const chep = async t => { try { await navigator.clipboard.writeText(t); bao('Đã chép'); } catch { await hoi('Chép nội dung này', h`<textarea readonly>${t}</textarea>`, ''); } };
const ks = d => S.ks.list.find(x => x.dong === +d);

const xongDuyet = async () => { ve(); chuong(); };
const A = {
  chonVaiTro: v => { if (v === 'player') { nho.ghi('vl_vt', 'player', true); veTimMa(); } else { nho.xoa('vl_vt'); nho.xoa('vl_ma'); veLogin(); } },
  doiVaiTro: () => { nho.xoa('vl_vt'); nho.xoa('vl_ma'); S.ca = null; S.caDoi = 0; veBanLaAi(); },
  veTimMa: () => veTimMa(),
  dungMaTimDuoc: v => vaoCaNhan(v, true),
  tuanCaNhan: v => doiTuanCaNhan(+v),
  ctToggle: () => { const b = $('#ctBox'), c = $('#ctCar'); if (!b) return; b.hidden = !b.hidden; if (c) c.style.transform = b.hidden ? '' : 'rotate(180deg)'; },
  hdToggle: (v, d, b) => { const t = b.closest('.tile'); if (t) t.classList.toggle('open'); },
  dong: () => dlg.close(), tg: v => { S.files = []; S.tg = v === 'tuan' || v === 'thang' ? v : ''; S.ngay = v === 'qua' ? cong(homNay(), -1) : homNay(); ve(); }, toi: (v, d) => { S.files = []; S.tg = ''; S.ngay = v; if (d.e) S.ev = d.e; scrollTo(0, 0); ve(); },
  chonNgay: async () => { const r = await hoi('Chọn ngày', o('d', 'Ngày cần xem hoặc chấm bù', S.ngay, 'type="date" required'), 'Xem'); if (r) A.toi(r.d, {}); }, xemTuan: v => { S.ngay = cong(v, 6) > homNay() ? homNay() : cong(v, 6); den('luong'); },
  scrollDuyet: () => { const w = $('#duyetwrap'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, duyetUng: (v, d) => { S.duyetChon[v] = +d.s; ve(); }, duyetKhac: async v => { const s = await chonNguoi('Đây là ai?'); if (s) { S.duyetChon[v] = s; ve(); } }, kl: v => { S.kl = v; ve(); }, luongTab: v => { S.luongTab = v; ve(); }, infoTip: v => { const p = v.split('|'), k = p[0], a = +p[1], b = +p[2], c = +p[3]; let tieu, than; if (k === 'lp') { const lech = Math.round((a - b - c) * 100) / 100; tieu = 'Lương phát'; than = h`<p>Là tổng đã làm tròn riêng cho từng người, có thể lệch vài kim so với (Thu − Chi) + Thưởng do làm tròn lẻ mỗi người.</p><p class="calc-eq">${so(b)} + ${so(c)} = ${so(b + c)}, thực tế ${so(a)} kim → lệch ${lech > 0 ? '+' : ''}${so(lech)} kim</p>`; } else if (k === 'cl') { tieu = 'Còn lại'; than = h`<p>Còn lại = Thu − Chi.</p><p class="calc-eq">${so(a)} − ${so(b)} = <b style="color:var(--ok)">${so(a - b)} kim</b></p>`; } else { tieu = 'Kim 1 công'; than = h`<p>Kim 1 công = (Thu − Chi) / Tổng công, làm tròn 1 số lẻ (≥0,05 lên):</p><p class="calc-eq">${so(a)} / ${so(b)} = <b style="color:var(--ok)">${so(c, 1)} kim</b></p>`; } tip(tieu, than); }, dsInfo: v => dsInfoPopup(S.x, v), mau: v => { nho.ghi('vl_mau', v, true); apMau(); ve(); }, vt: v => { S.vt = v; ve(); },
  chiTiep: v => chiDan(+v, 1), chiDong: () => { nho.ghi('vl_hd', '1', true); chiDan(99, 1); }, chiLai: () => { nho.xoa('vl_hd'); S.tg = ''; S.ngay = homNay(); den('cham'); },
  nguoi: async v => { S.nhap = {}; if (co('CHAM_CONG') && !S.tvN) { S.tvN = {}; (await goi('dsThanhVien', {})).list.forEach(t => { S.tvN[t.stt] = t; }); } veNguoi(v); },
  oCong: (v, d, b) => { const co = b.getAttribute('aria-pressed') !== 'true', goc = +S.x.rows.find(r => r.stt === +d.s).cham[S.x.cot.indexOf(v)] > 0; if (co === goc) delete S.nhap[v]; else S.nhap[v] = co; const y = dlg.scrollTop; veNguoi(d.s); dlg.scrollTop = y; const n = [...dlg.querySelectorAll('[data-a=oCong]')].find(e => e.dataset.v === v); if (n) n.focus({ preventScroll: true }); },
  o: (v, d, b) => { const k = d.s + '|' + v, goc = !!d.c, co = b.getAttribute('aria-pressed') !== 'true', td = b.parentNode, x = S.x.cot.indexOf(v), r = S.x.rows.find(y => y.stt === +d.s); if (co === goc) delete S.nb[k]; else S.nb[k] = co; b.setAttribute('aria-pressed', co); b.textContent = co ? goc ? r.cham[x] : 1 : ''; td.classList.toggle('d', co); td.classList.toggle('xam', !co); td.classList.toggle('moi', co !== goc);
    let hd = $('.hd'); if (!hd) { $('main').insertAdjacentHTML('afterend', '<div class="hd"></div>'); hd = $('.hd'); } hd.innerHTML = out(soNB() ? thanhNB() : S.hdL || ''); },
  boNB: () => { S.nb = {}; ve(); }, luuNB: async () => { const doi = Object.entries(S.nb).map(([k, co]) => { const [stt, q] = k.split('|'), [eventId, date] = q.split('@'); return { stt: +stt, eventId, date, co }; }), r = await goi('suaCong', { doi }); S.nb = {}; bao('Đã lưu' + (r.them ? ', thêm ' + r.them + ' công' : '') + (r.go ? ', gỡ ' + r.go + ' công' : '')); const s = $('.scroll'), a = s ? s.scrollLeft : 0, y = scrollY; await ve(); if ($('.scroll')) $('.scroll').scrollLeft = a; scrollTo(0, y); chuong(); },
  boNhap: () => { S.nhap = {}; dlg.close(); }, luuCong: v => lam(async () => { const doi = Object.entries(S.nhap).map(([k, co]) => { const [eventId, date] = k.split('@'); return { eventId, date, co }; }), nut = dlg.querySelector('[data-a=luuCong]'); if (nut) nut.disabled = true; try { const r = await goi('suaCong', { stt: +v, doi }); S.nhap = {}; S.doi = 1; bao('Đã lưu' + (r.them ? ', thêm ' + r.them + ' công' : '') + (r.go ? ', gỡ ' + r.go + ' công' : '')); await taiX(); dlg.close(); } catch (e) { if (nut) nut.disabled = false; throw e; } }),
  tinNguoi: v => lam(async () => { S.tk = await goi('xemTongKet', { week: S.x.week.sheet }); A.xemTin(v); }), phatNguoi: v => lam(async () => { const r = S.x.rows.find(y => y.stt === +v); await goi('tickPhat', { week: S.x.week.sheet, stts: [+v], daPhat: !r.daPhat }); S.doi = 1; await taiX(); dlg.close(); }),
  thuChi: async () => { const r = await hoi('Nhập thu chi', h`<div class="loc"><label><input type="radio" name="loai" value="THU" checked>Thu</label><label><input type="radio" name="loai" value="CHI">Chi</label></div><label class="kimto"><input name="kim" inputmode="decimal" required autofocus autocomplete="off" placeholder="0" aria-label="Số kim">kim</label>${nhomQ(S.x, 'Vào nhóm nào?')}`, 'Thêm'); if (r) { await goi('themKim', { week: S.x.week.sheet, loai: r.loai, soKim: r.kim, quy: r.quy }); bao('Đã thêm khoản ' + (r.loai === 'THU' ? 'thu ' : 'chi ') + r.kim + ' kim'); ve(); chuong(); } },
  suaKimHang: async v => {
    const k = (S.x.kim || []).find(y => y.Kim_ID === v); if (!k) return;
    const ten = k.Loai === 'THU' ? 'thu' : 'chi';
    const r = await hoi('Sửa khoản ' + ten, h`<label class="kimto"><input name="kim" inputmode="decimal" required autofocus autocomplete="off" value="${k.So_Kim}" aria-label="Số kim">kim</label>${nhomQ(S.x, 'Vào nhóm nào?', k.Quy, k.Loai === 'THU')}`, 'Lưu');
    if (!r) return;
    await goi('suaKim', { id: v, soKim: r.kim, quy: r.quy });
    bao('Đã lưu khoản ' + ten); ve(); chuong();
  },
  moc: async () => { const m = S.ct.mocs.concat([['', '']]), r = await hoi('Mốc thưởng công', h`<p class="sub fs15">Chỉ lấy mốc cao nhất đạt được. Để trống cả hai ô để bỏ một mốc.</p>${m.map((v, i) => h`<div style="display:grid;grid-template-columns:auto 1fr auto 1fr;gap:10px;align-items:center"><span>Đủ</span><input name="a${i}" value="${String(v[0]).replace('.', ',')}" inputmode="decimal" aria-label="Mốc công"><span>thưởng</span><input name="b${i}" value="${String(v[1]).replace('.', ',')}" inputmode="decimal" aria-label="Công thưởng"></div>`)}`); if (r) { await goi('luuMoc', { mocs: m.map((_, i) => [r['a' + i].trim(), r['b' + i].trim()]).filter(v => v[0] || v[1]) }); bao('Đã lưu mốc thưởng'); ve(); } },
  danTen: async () => {
    const e = dangChon(); if (!e) return;
    const r = await hoi('Chấm ' + tenHd(e), h`<p class="sub fs15">Mỗi dòng một người: Stt - tên ingame - tên Zalo, hoặc Stt - tên Zalo - tên ingame đều được, không cần đúng thứ tự, app tự đối chiếu. Ghi thẳng, không hỏi lại; dòng nào không khớp sẽ báo riêng để xử lý sau.</p><label class="f">Danh sách<textarea name="t" required style="min-height:210px" placeholder="001 - ALongSayHi - Long&#10;002 - Trẻ Khỏe Đẹp - Bảo Đinh"></textarea></label>${!ART && h`<button class="btn sm nhat" type="button" data-a="danBN" style="align-self:start">Dán từ bộ nhớ</button>`}<details><summary style="min-height:36px;cursor:pointer;font-size:14px;color:var(--p)">Lấy danh sách từ ảnh Discord bằng ChatGPT/Gemini</summary><p class="sub" style="font-size:14px">Chụp màn hình kênh thoại Discord, dán ảnh vào ChatGPT hoặc Gemini, nhờ lọc tên theo cú pháp Discord (Stt - Tên - Tên), rồi dán kết quả vào ô trên.</p></details>`, 'Chấm Công'); if (!r || !r.t.trim()) return;
    const k = await goi('chamBangTay', { eventId: e.Event_ID, date: S.ngay, text: r.t });
    S.ketQua = { g: S.g, ev: e.Event_ID, ngay: S.ngay, ...k }; ve(); chuong();
  },
  kqKiemTra: () => { S.locLK = S.ev + '@' + S.ngay; S.kl = 'ds'; S.locCV = 'co'; den('luong'); },
  boLocLK: () => { S.locLK = null; ve(); },
  danBN: async () => { const o1 = dlg.querySelector('textarea'); try { const t = await navigator.clipboard.readText(); o1.value += (o1.value && !o1.value.endsWith('\n') ? '\n' : '') + t; } catch { bao('Máy chưa cho đọc bộ nhớ. Giữ ngón tay trong ô rồi chọn Dán.'); } o1.focus(); },
  ktTim: async v => { const s = await chonNguoi('"' + S.kt.k.list[v].raw + '" là ai?'); if (!s) return; const l = S.kt.k.list[v]; if (!l.ung.some(u => u.stt === s)) l.ung.push({ stt: s, cach: 'tự chọn' }); l.tt = 'GAN'; S.kt.chon.add(s); ve(); },
  ktCong: async () => {
    const K = S.kt, sot = K.k.list.filter(l => l.tt !== 'OK' && !l.ung.some(u => K.chon.has(u.stt))), stts = [...K.chon].filter(s => !(K.k.nguoi[s] || {}).daCo);
    if (sot.length && !await hoi('Còn ' + sot.length + ' dòng chưa chọn ai', h`<p>${sot.slice(0, 8).map(l => '"' + l.raw + '"').join(', ')}</p><p>Các dòng này sẽ không được cộng công.</p>`, 'Vẫn cộng công')) return;
    const r = await goi('congTen', { eventId: K.ev, date: K.date, stts }); bao('Đã cộng công cho ' + r.granted + ' người' + (r.daCo ? ', ' + r.daCo + ' người đã có từ trước' : '')); S.kt = null; den('cham'); chuong();
  },
  mtXem: v => { S.mt.xem = v; ve(); }, mtThem: () => { S.mt.them = 1; ve(); }, mtChep: () => S.mt.tin ? chep(S.mt.tin) : bao('Chưa có tin để chép'),
  mtMoi: v => den('mau?kind=' + v), mtXoa: async v => { if (!await hoi('Xoá mẫu này?', h`<p>Không thể hoàn tác.</p>`, 'Xoá', 'red')) return; await goi('xoaMauTin', { id: v }); bao('Đã xoá mẫu'); den('mauds'); },
  mtNguoi: async () => { S.tv = null; const s = await chonNguoi('Xem thử tin của ai?'); if (s) { S.mt.stt = s; ve(); } },
  mtChen: v => { const t = $('#mt'), a = t.selectionStart, z = t.selectionEnd; t.setRangeText('{' + v + '}', a, z, 'end'); S.mt.noiDung = t.value; t.focus({ preventScroll: true }); canhMau(); },
  mtLuu: async () => { const M = S.mt, ten = $('#mtTen').value.trim(), noiDung = $('#mt').value, macDinh = M.soCungLoai > 1 ? !!($('#mtMacDinh') && $('#mtMacDinh').checked) : true; if (!ten) return bao('Chưa đặt tên mẫu'); const r = await goi('luuMauTin', { id: M.id || undefined, kind: M.kind, ten: ten, noiDung: noiDung, macDinh: macDinh }); bao('Đã lưu mẫu tin'); den('mau?kind=' + M.kind + '&id=' + r.id); },
  suaTV: async v => {
    const t = S.tv.list.find(x => x.stt === +v), r = await hoi(t.ingame || 'Sửa STT ' + v, h`<div style="display:grid;grid-template-columns:92px 1fr;gap:10px">${o('sttMoi', 'STT', t.stt, 'inputmode="numeric" pattern="[0-9]{1,4}" required data-nf')}${o('ingame', 'Tên ingame', t.ingame, 'required')}</div><div class="g3">${o('zalo', 'Tên Zalo', t.zalo)}${o('phai', 'Môn phái', t.phai)}${o('cap', 'Cấp độ', t.cap, 'inputmode="numeric"')}</div>
    <fieldset class="vt"><legend>Vai trò</legend><div id="vtd">${chipVT(S.tv.vaiTro, t.vaiTro || '')}</div></fieldset><p class="sub mtm6">Vai trò mới tạo ở trang "Vai trò" (nút Vai trò trên đầu danh sách Thành viên).</p>
    ${o('heSo', 'Hệ số riêng', String(t.heSo || '').replace('.', ','), 'inputmode="decimal" placeholder="trống"')}<p class="sub mtm6">Để trống thì lấy hệ số theo vai trò, rồi tới môn phái.</p>
    <label class="f">Mã kích hoạt riêng (gửi cho người chơi để xem lương)</label>
    <div class="maRow"><input id="maIn" readonly value="${t.ma || 'Chưa có mã'}" style="font-family:ui-monospace,monospace;font-size:13.5px" aria-label="Mã kích hoạt riêng"><button class="tron" type="button" data-a="chepMaHang" data-v="${v}" aria-label="Chép mã" style="width:44px;height:44px">${ic('chep', 18, 2)}</button></div>
    <div class="g2" style="margin-top:2px"><button class="btn" type="button" data-a="capMaHang" data-v="${v}">Cấp mã mới</button><button class="btn" value="roi" ${t.roiBang ? '' : new Raw('style="color:var(--r)"')}>${t.roiBang ? 'Cho vào lại bang' : 'Cho rời bang'}</button></div>
    <div id="maUndo" class="maUndo" hidden>Đã cấp mã mới, mã cũ không dùng được nữa. <button type="button" data-a="huyMaHang" data-v="${v}">Hủy, dùng lại mã cũ</button></div>`); if (!r) return;
    if (r._nut === 'roi' && !t.roiBang && !await hoi('Cho ' + t.ingame + ' rời bang?', h`<p>Công và lương đã có vẫn giữ. Sau này cho vào lại được.</p>`, 'Cho rời bang', 'red')) return;
    const q = { stt: +v, sttMoi: r.sttMoi.trim(), ingame: r.ingame, zalo: r.zalo, phai: r.phai, cap: r.cap, vaiTro: r.vaiTro || '', heSo: r.heSo.trim(), ...(r._nut === 'roi' && { roiBang: !t.roiBang }) }; let k = await goi('suaTV', q);
    if (k.code === 'STT_DA_CO') { if (!await hoi('Đổi chỗ với STT ' + k.stt + '?', h`<p>STT ${k.stt} đang là của <b>${k.ten || 'người chưa có tên'}</b>${k.roiBang && ' (đã rời bang)'}.</p><p>${t.ingame} thành STT ${k.stt}, ${k.ten || 'người kia'} thành STT ${v}. Công, lương và mã định danh vẫn đúng người.</p>`, 'Đổi chỗ')) return ve(); k = await goi('suaTV', { ...q, doiCho: true }); }
    S.tvN = null; bao(k.stt !== +v ? 'Đã đổi STT ' + v + ' thành ' + k.stt : 'Đã lưu'); ve();
  },
  vaiTroQL: async () => { const L = S.tv.vaiTro || []; tam('Vai trò của bang', L.length + ' vai trò, dùng khi tính hệ số lương', h`${L.length ? h`<div class="ds">${L.map(v => h`<div class="row"><span><strong>${v.ten}</strong>${v.heSo && h`<span class="sub">hệ số riêng ×${so(v.heSo)}</span>`}</span><span class="g6n"><button class="btn sm nhat" data-a="suaVaiTroHang" data-v="${v.ten}">Sửa</button><button class="btn sm" style="color:var(--r)" data-a="xoaVaiTroHang" data-v="${v.ten}">Xoá</button></span></div>`)}</div>` : h`<p class="none">Chưa có vai trò nào.</p>`}<button class="btn main wide mt10" data-a="themVaiTroHang">+ Thêm vai trò</button>`); },
  themVaiTroHang: async () => { const r = await hoi('Thêm vai trò', h`${o('ten', 'Tên vai trò', '', 'maxlength="30" required autocomplete="off"')}${o('heSo', 'Hệ số riêng (bỏ trống nếu không có)', '', 'inputmode="decimal"')}`, 'Lưu'); if (!r) return; const k = await goi('themVaiTro', { ten: r.ten, heSo: r.heSo.trim() }); S.tv.vaiTro = k.vaiTro; bao('Đã lưu vai trò ' + k.ten); A.vaiTroQL(); },
  suaVaiTroHang: async v => { const cu = (S.tv.vaiTro || []).find(x => x.ten === v) || { ten: v }; const r = await hoi('Sửa vai trò', h`${o('ten', 'Tên vai trò', cu.ten, 'maxlength="30" required autocomplete="off"')}${o('heSo', 'Hệ số riêng (bỏ trống nếu không có)', cu.heSo || '', 'inputmode="decimal"')}`, 'Lưu'); if (!r) return; const k = await goi('suaVaiTro', { cu: v, moi: r.ten, heSo: r.heSo.trim() }); S.tv.vaiTro = k.vaiTro; bao('Đã lưu vai trò ' + r.ten); A.vaiTroQL(); },
  xoaVaiTroHang: async v => { if (!await hoi('Xoá vai trò "' + v + '"?', h`<p>Ai đang giữ vai trò này sẽ chuyển về "Không". Không ảnh hưởng công/lương đã chấm.</p>`, 'Xoá', 'red')) return; const k = await goi('xoaVaiTro', { ten: v }); S.tv.vaiTro = k.vaiTro; bao('Đã xoá vai trò ' + v); A.vaiTroQL(); },
  nhomPLQL: async () => {
    const k = await goi('xemNhomPL', {}), L = k.nhom || [];
    tam('Loại hoạt động', L.length + ' loại, dùng cho Lịch hoạt động và Nhập thu chi', h`${L.length ? h`<div class="ds">${L.map(g => h`<div class="row"><span style="display:flex;align-items:center;gap:10px"><span class="grp-dot ${lop(g.ma)}" ${new Raw(LOP.includes(g.ma) ? '' : `style="${mauNhomRieng(g.mau)}"`)}>${esc((g.ten || '?').slice(0, 1).toUpperCase())}</span><strong>${g.ten}</strong></span><span class="g6n"><button class="btn sm nhat" data-a="suaNhomPLHang" data-v="${g.ma}">Sửa</button><button class="btn sm" style="color:var(--r)" data-a="xoaNhomPLHang" data-v="${g.ma}">Xoá</button></span></div>`)}</div>` : h`<p class="none">Chưa có loại nào.</p>`}<button class="btn main wide mt10" data-a="themNhomPLHang">+ Thêm loại hoạt động</button>`);
  },
  themNhomPLHang: async () => { const r = await hoi('Thêm loại hoạt động', h`${o('ten', 'Tên loại', '', 'maxlength="30" required autocomplete="off"')}<p class="sub">Màu được tự động chọn, không trùng với loại đang có.</p>`, 'Lưu'); if (!r) return; await goi('themNhomPL', { ten: r.ten }); if (S.x) await taiX(); bao('Đã thêm loại ' + r.ten); A.nhomPLQL(); },
  suaNhomPLHang: async ma => { const L = (await goi('xemNhomPL', {})).nhom || [], cu = L.find(x => x.ma === ma) || { ten: ma }; const r = await hoi('Sửa loại hoạt động', o('ten', 'Tên loại', cu.ten, 'maxlength="30" required autocomplete="off"'), 'Lưu'); if (!r) return; await goi('suaNhomPL', { ma, ten: r.ten }); if (S.x) await taiX(); bao('Đã lưu loại ' + r.ten); A.nhomPLQL(); },
  xoaNhomPLHang: async ma => { const L = (await goi('xemNhomPL', {})).nhom || [], cu = L.find(x => x.ma === ma) || { ten: ma }; if (!await hoi('Xoá loại "' + cu.ten + '"?', h`<p>Các khoản thu/chi và hoạt động đã dùng loại này vẫn giữ nguyên, chỉ ẩn khỏi danh sách chọn khi nhập mới.</p>`, 'Xoá', 'red')) return; await goi('xoaNhomPL', { ma }); if (S.x) await taiX(); bao('Đã xoá loại ' + cu.ten); A.nhomPLQL(); },
  chep: v => chep(v),
  bzMode: v => { S.bz.mode = v; ve(); }, bzGon: () => { S.bz.gon = !S.bz.gon; ve(); },
  guiNgay: async () => {
    const B = S.bz, chon = B.mode === 'chon', stts = chon ? Object.keys(B.chon).map(Number) : undefined;
    if (chon && !stts.length) return bao('Chưa chọn ai');
    if (!await hoi('Gửi ' + TEN_TIN[B.kind] + ' ngay' + (chon ? ' cho ' + stts.length + ' người' : '') + '?', h`<p>Gửi ngay, không chờ lịch tự động.</p>`, 'Gửi ngay')) return;
    const x = await taiX(), r = await goi('guiNgay', { week: x.week.sheet, kind: B.kind, stts });
    if (!r.ok) return bao(r.message || 'Chưa gửi được');
    S.bz.chon = {}; bao('Đã xếp hàng gửi cho ' + r.soNguoi + ' người'); ve();
  },
  themLichGui: () => { S.lg = null; den('lichgui'); },
  tbLoai: v => { S.tb.loai = v; ve(); },
  guiThongBao: async () => {
    const nd = (S.tb.noiDung || '').trim(); if (!nd) return bao('Nhập nội dung thông báo');
    const chon = S.tb.loai === 'CHON', stts = chon ? Object.keys(S.tb.chon).map(Number) : undefined;
    if (chon && !stts.length) return bao('Chưa chọn ai');
    if (!await hoi('Gửi thông báo' + (chon ? ' cho ' + stts.length + ' người đã chọn' : ' cho cả bang') + '?', h`<p>${nd}</p>`, 'Gửi')) return;
    const r = await goi('guiThongBao', { noiDung: nd, loai: chon ? 'CHON' : 'CA_BANG', stts });
    if (!r.ok) return bao(r.message || 'Chưa gửi được');
    S.tb.noiDung = ''; S.tb.chon = {}; bao('Đã gửi cho ' + r.gui + '/' + r.tongNhan + ' người' + (r.loi ? ', ' + r.loi + ' lỗi' : '')); ve();
  },
  luuLichGui: async () => {
    const L = S.lg; if (!L.thu.length) return bao('Chọn ít nhất 1 thứ trong tuần');
    await goi('luuLichGui', { id: L._id || undefined, loai: L.loai, thu: L.thu, gio: L.gio, active: L.active }); S.lg = null; bao('Đã lưu lịch gửi'); den('botzalo');
  },
  xoaLichGui: async v => { if (!await hoi('Xoá lịch gửi này?', h`<p>Không ảnh hưởng công, lương đã có.</p>`, 'Xoá', 'red')) return; await goi('xoaLichGui', { id: v }); S.lg = null; bao('Đã xoá lịch gửi'); den('botzalo'); },
  xoaDS: async () => { if (!await hoi('Xoá toàn bộ danh sách bang?', h`<p>Toàn bộ thành viên của bang đang chọn sẽ mất hết, để nạp lại danh sách mới từ đầu. Công và lương các tuần trước vẫn giữ nguyên.</p>`, 'Xoá hết', 'red')) return; const r = await goi('xoaDanhSach'); S.ksList = null; const e = $('#ksxem'); if (e) e.innerHTML = ''; bao('Đã xoá ' + (r.soLuong || 0) + ' người, nạp lại danh sách mới đi'); },
  xemTin: async (v, d) => { const r = S.tk.rows.find(y => y.stt === +v), m = (d && d.k) || (S.tk.coLuong ? 'LUONG' : 'CONG7'); S.xt = r.stt; if (dlg.open) { dlg.close(); await new Promise(k => setTimeout(k, 60)); } await hoi(r.stt + '. ' + r.ten, h`<div class="loc">${Object.keys(TEN_TIN).filter(k => r.tin[k]).map(k => h`<button type="button" aria-pressed="${k === m ? 'true' : 'false'}" data-a="doiTin" data-v="${k}">${TEN_TIN[k]}</button>`)}</div><p class="tin" id="tin">${r.tin[m]}</p><button type="button" class="btn main" data-a="chepTin1">Chép tin</button>`, ''); },
  doiTin: v => { $('#tin').textContent = S.tk.rows.find(y => y.stt === S.xt).tin[v]; dlg.querySelectorAll('.loc button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }, chepTin1: () => chep($('#tin').textContent),
  lai: () => ve(), chuong: async () => { await chuong(); ve(); }, chep: (v) => chep(v),
  ngay: v => { S.ngay = cong(S.ngay, +v); S.files = []; S.tg = ''; S.di = 0; ve(); }, chonEv: v => { S.ev = v; document.querySelectorAll('[data-a=chonEv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); const hd = $('.hd'); if (hd && !S.files.length) hd.innerHTML = out(nutAnh()); if (S.files.length) veCat(); }, cham: chamAnh, boAnh: () => { S.files = []; $('#cat').innerHTML = ''; if ($('.hd')) $('.hd').hidden = false; },
  chuyen: async (v, d) => { const ds = S.x.events.filter(e => +e.Thu === thu(S.ngay) && e.Event_ID !== d.e); if (!ds.length) return bao('Ngày này không có hoạt động khác'); const r = await hoi('Chuyển ảnh sang hoạt động khác', h`<label class="f">Hoạt động đúng<select name="e">${ds.map(e => h`<option value="${e.Event_ID}">${gio(e.Gio)} ${e.Ten_Hoat_Dong}</option>`)}</select></label><p class="sub">Công của mọi người trong ảnh cũng chuyển theo.</p>`, 'Chuyển'); if (r) { await goi('chuyenAnh', { imageKey: v, toEventId: r.e }); bao('Đã chuyển'); ve(); } },
  dung: async (v, d) => { await goi('duyet', { logId: v, stt: +d.s, hocAlias: S.duyetHoc[v] !== false }); delete S.duyetChon[v]; delete S.duyetHoc[v]; xongDuyet(); }, boTen: async v => { await goi('duyet', { logId: v }); delete S.duyetChon[v]; delete S.duyetHoc[v]; xongDuyet(); },
  themDuyet: async v => {
    const r = S.x.review.find(x => x.Log_ID === v), g = doanTen(r.Raw_Text);
    const d = await hoi('Thêm người mới vào bang', h`${o('stt', 'STT (bỏ trống để tự cấp số)', g.stt)}${o('ingame', 'Tên ingame', g.ingame, 'required')}${o('zalo', 'Tên Zalo', g.zalo)}`, 'Thêm');
    if (!d) return;
    const k = await goi('duyetThem', { logId: v, stt: d.stt.trim() ? +d.stt : undefined, ingame: d.ingame, zalo: d.zalo });
    bao('Đã thêm STT ' + k.stt + ' - ' + k.ingame + (k.ma ? ', mã: ' + k.ma : ''));
    delete S.duyetChon[v]; delete S.duyetHoc[v];
    xongDuyet();
  },
  loc: v => { S.loc = v; ve(); },
  locBo: (v, d) => { if (d.f === 'all') { S.locCV = 'all'; S.locZalo = 'all'; } else if (d.f === 'cv') S.locCV = v; else S.locZalo = v; ve(); },
  xoaTimL: () => { S.timL = ''; const i = $('#timL'); if (i) i.value = ''; locLuong(); i && i.focus(); },
  xoaTimTh: () => { const i = $('#timTh'); if (!i) return; i.value = ''; locThuong(''); i.focus(); },
  xoaTimTV: () => { S.tim = ''; const i = $('#tim'); if (!i) return; i.value = ''; locTen(); i.focus(); },
  kebabKim: (v, d, b) => { const row = b.closest('.row2'); if (!row) return; const mo = !row.classList.contains('mo'); document.querySelectorAll('.row2.mo').forEach(r => r !== row && r.classList.remove('mo')); row.classList.toggle('mo', mo); },
  dsThuGon: (v, d, b) => { const body = $('#dsBody'); if (!body) return; S.dsGon = !S.dsGon; body.classList.toggle('dong', S.dsGon); b.classList.toggle('dong', S.dsGon); const t = b.querySelector('.tlabel'); if (t) t.textContent = S.dsGon ? 'Mở rộng' : 'Thu gọn'; },
  doiTuan: async () => { const w = S.x && S.x.week ? S.x : await taiX(), r = await hoi('Chọn tuần phát lương', o('d', 'Một ngày bất kỳ trong tuần', S.ngay, 'type="date" required'), 'Xem'); if (r) { const x = await goi('xem', { date: r.d }); if (!x.coSheet) return bao('Tuần này chưa có bảng công'); S.wtv = x.week.sheet; ve(); } },
  chepMa: () => { const l = S.tv.list.filter(t => !t.roiBang && (ART || !t.daKetNoiZalo) && t.ma); return l.length ? chep(l.map(t => t.stt + '. ' + t.ingame + ': ' + t.ma).join('\n') + (ART ? '' : '\n\nMở Zalo Bot của bang, gửi đúng mã của mình để nhận tin công và lương.')) : bao('Ai cũng đã nối Zalo'); },
  chepMaHang: v => { const t = S.tv.list.find(x => x.stt === +v); return t && t.ma ? chep(t.ma) : bao('Chưa có mã'); },
  capMaHang: async v => {
    const t = S.tv.list.find(x => x.stt === +v); if (!t) return;
    const maCu = t.ma, k = await goi('capMa', { stt: t.stt, reset: true });
    t.ma = k.ma; t._maCu = maCu;
    const inp = dlg.querySelector('#maIn'), un = dlg.querySelector('#maUndo');
    if (inp) inp.value = k.ma; if (un) un.hidden = !maCu;
    bao('Đã cấp mã mới' + (ART ? '' : ', Zalo đang nối cũng được gỡ'));
  },
  huyMaHang: async v => {
    const t = S.tv.list.find(x => x.stt === +v); if (!t || !t._maCu) return;
    const k = await goi('capMa', { stt: t.stt, restore: t._maCu });
    t.ma = k.ma; delete t._maCu;
    const inp = dlg.querySelector('#maIn'), un = dlg.querySelector('#maUndo');
    if (inp) inp.value = k.ma; if (un) un.hidden = true;
    bao('Đã khôi phục mã cũ');
  },
  phatHet: async () => { const l = S.tv.list.filter(t => !t.roiBang && t.kim > 0 && !t.daPhat).map(t => t.stt); if (await hoi('Đánh dấu ' + l.length + ' người đã nhận lương?', h`<p>Tuần ${S.tv.week}.</p>`, 'Đánh dấu')) { await goi('tickPhat', { week: S.tv.week, stts: l, daPhat: true }); ve(); chuong(); } },
  themTVMoi: async () => {
    const ke = S.tv.list.reduce((a, t) => Math.max(a, +t.stt || 0), 0) + 1;
    const r = await hoi('Thêm thành viên mới', h`<div style="display:grid;grid-template-columns:92px 1fr;gap:10px">${o('stt', 'STT', ke, 'inputmode="numeric" pattern="[0-9]{1,4}" required data-nf')}${o('ingame', 'Tên ingame', '', 'required placeholder="Bắt buộc"')}</div><div class="g3">${o('zalo', 'Tên Zalo', '')}${o('phai', 'Môn phái', '')}${o('cap', 'Cấp độ', '', 'inputmode="numeric"')}</div>
    <fieldset class="vt"><legend>Vai trò</legend>${chipVT(S.tv.vaiTro, '')}</fieldset><p class="sub mtm6">Vai trò mới tạo ở trang "Vai trò" (nút Vai trò trên đầu danh sách Thành viên).</p>
    ${o('heSo', 'Hệ số riêng', '', 'inputmode="decimal" placeholder="trống"')}<p class="sub mtm6">Để trống thì lấy hệ số theo vai trò, rồi tới môn phái.</p>
    <p class="sub">🔑 Mã kích hoạt riêng sẽ được tạo tự động sau khi lưu thành viên này.</p>`, 'Lưu');
    if (!r) return;
    const k = await goi('themTV', { list: [{ stt: r.stt, ingame: r.ingame, zalo: r.zalo, phai: r.phai, cap: r.cap, vaiTro: r.vaiTro || '', heSo: r.heSo.trim() }] });
    if (!k.ok) return hoi('Chưa thêm được', h`<div>${(k.loi && k.loi.length ? k.loi : ['Có lỗi, thử lại']).map(l => h`<p class="bad">${l}</p>`)}</div>`, '');
    bao('Đã thêm ' + r.ingame); ve();
  },
  themTVHangLoat: async () => { const r = await hoi('Dán danh sách nhiều người', h`<label class="f">Mỗi dòng một người<textarea name="text" required placeholder="33 - Nhất Vân Long - Duy Đỗ&#10;34 - NM - Đại Sư Tỷ - Trâm"></textarea></label><p class="sub">Dán thẳng danh sách Discord cũng được. Thiếu STT thì tự cấp số tiếp theo.</p>`, 'Kiểm tra'); if (!r) return; const k = await goi('themTV', { text: r.text, xacNhan: false }); if (!k.ok) return hoi('Cần sửa danh sách', h`<div>${(k.loi || []).map(l => h`<p class="bad">${l}</p>`)}</div><p class="sub">Chưa thêm ai.</p>`, ''); if (await hoi('Thêm ' + k.list.length + ' người?', h`<div style="max-height:45vh;overflow:auto">${k.list.map(l => h`<div class="row"><span><strong>${l.stt}. ${l.ingame}</strong><span class="sub">${l.zalo || 'chưa có Zalo'}</span></span></div>`)}</div>`, 'Thêm')) { await goi('themTV', { text: r.text }); bao('Đã thêm ' + k.list.length + ' người'); ve(); } },
  tabKs: v => { S.tabKs = v; ve(); }, ksSub: v => { S.ksSub = v; S.ksList = null; ve(); }, doiMatKhau: async () => { const r = await hoi('Đổi mật khẩu', h`${o('moi', 'Mật khẩu mới (từ 6 ký tự)', '', 'required minlength="6" maxlength="40" type="password" autocomplete="new-password"')}` , 'Đổi'); if (!r) return; await goi('doiMatKhau', { matKhauMoi: r.moi }); S.key = r.moi; try { if (localStorage.getItem('vl_key') != null) localStorage.setItem('vl_key', r.moi); else sessionStorage.setItem('vl_key', r.moi); } catch {} bao('Đã đổi mật khẩu'); }, ks1: async (v, d) => { const x = ks(v); let s = d.s; if (s === '?') { S.tv = null; s = await chonNguoi(x.ingame + ' là ai trong bang?'); if (!s) return; } if (!s && !await hoi('Thêm người mới?', h`<p>${x.ingame}, Zalo: ${x.zalo || 'chưa có'}.</p>`, 'Thêm')) return; await goi('ghiKhaoSat', { chon: [{ dong: x.dong, ingame: x.ingame, stt: +s || undefined }] }); bao('Đã lưu'); ve(); chuong(); },
  ksHet: async () => { const c = S.ks.list.filter(x => x.loai === 'CAP_NHAT' || x.loai === 'MOI'); if (!await hoi('Cập nhật danh sách?', h`<p>${c.filter(x => x.loai === 'CAP_NHAT').length} người được điền phái, cấp. ${c.filter(x => x.loai === 'MOI').length} người mới được cấp STT và mã.</p>`, 'Cập nhật')) return; const r = await goi('ghiKhaoSat', { chon: c.map(x => ({ dong: x.dong, ingame: x.ingame, stt: x.stt || undefined })) }); bao('Đã cập nhật ' + r.capNhat + ', thêm ' + r.them.length + ' người'); ve(); chuong(); },
  boKim: async v => { if (await hoi('Gỡ khoản này?', h`<p>Khoản này không còn tính vào lương. Dòng ghi vẫn được giữ trong ${ART ? 'file Excel' : 'Google Sheets'}.</p>`, 'Gỡ', 'red')) { await goi('tatKim', { id: v }); ve(); } },
  chot: async () => { const x = S.x; if (await hoi((x.tinhLuong ? 'Chốt lương ' : 'Chốt công ') + x.week.sheet + '?', h`${x.tinhLuong && h`<p>Tổng cần phát: <b>${so(x.tong.canPhat)} kim</b>.</p>`}<p>Sau khi chốt không sửa được công và lương của tuần này nữa.</p>${!ART && x.tinhLuong && h`<p>Bot gửi phiếu lương tối Chủ nhật. Chốt muộn hơn thì gửi ngay.</p>`}`, 'Chốt')) await chot({}); },
  denPhat: () => { S.wtv = S.x.week.sheet; S.loc = 'phat'; }, kieu: v => { S.kieu = v; ve(); },
  doiTen: async () => { const r = await hoi('Đổi tên hiển thị', o('ten', 'Tên mới', S.me.ten, 'required maxlength="40"')); if (r) { S.me = (await goi('doiTen', { ten: r.ten })).user; ve(); } },
  thu7: v => { S.thu = +v; ve(); }, themEv: async () => { const r = await hoi('Thêm hoạt động ' + tThu(S.thu), formEv(S.x), 'Thêm'); if (r) { await goi('themLich', { event: { Thu: S.thu, Gio: r.gio.slice(0, 5), Ten_Hoat_Dong: tenLoai(S.x, r.loai), Loai: r.loai } }); ve(); } },
  suaEv: async v => { const e = S.x.events.find(y => y.Event_ID === v), r = await hoi('Sửa hoạt động', formEv(S.x, e)); if (r) { await goi('suaLich', { eventId: v, gio: r.gio.slice(0, 5), ten: tenLoai(S.x, r.loai), loai: r.loai }); ve(); } }, tatEv: async (v, d, b) => { await goi('suaLich', { eventId: v, active: b.getAttribute('aria-checked') !== 'true' }); ve(); }, xoaCongHD: async v => { const x = await taiX(), ev = x.events.find(e => e.Event_ID === v) || {}; if (!await hoi('Xoá toàn bộ công của "' + (ev.Ten_Hoat_Dong || '') + '"?', h`<p>Toàn bộ công đã chấm và tên đang chờ duyệt của hoạt động này trong ngày ${thuDai(S.ngay)} sẽ bị xoá. Công của hoạt động hoặc ngày khác không đổi. Không hoàn tác được.</p>`, 'Xoá công', 'red')) return; const r = await goi('xoaCongHD', { eventId: v, date: S.ngay }); bao('Đã xoá công của ' + r.count + ' lượt chấm'); ve(); }, xcNgay: v => { S.xcNgay = v; S.xcEv = ''; ve(); }, xcEv: v => { S.xcEv = v; ve(); },
  xoaCongTheoNgay: async v => { const ev = (S.x.events.find(e => e.Event_ID === v) || {}).Ten_Hoat_Dong || ''; if (!await hoi('Xoá công "' + ev + '" ngày ' + ngan(S.xcNgay) + '?', h`<p>Toàn bộ công đã chấm và tên đang chờ duyệt của hoạt động này trong ngày đã chọn sẽ bị xoá. Không hoàn tác được.</p>`, 'Xoá công', 'red')) return; const r = await goi('xoaCongHD', { eventId: v, date: S.xcNgay }); bao('Đã xoá công của ' + r.count + ' lượt chấm'); S.xcEv = ''; ve(); chuong(); },
   thuKn: async () => { S.thuKn = await goi('thuKetNoi'); ve(); },
  doiTuanPL: async () => { const r = await hoi('Chọn tuần phát lương', o('d', 'Một ngày bất kỳ trong tuần', S.ngay, 'type="date" required'), 'Xem'); if (r) { const x = await goi('xem', { date: r.d }); if (!x.coSheet) return bao('Tuần này chưa có bảng công'); S.wpl = x.week.sheet; S.plTick = {}; ve(); } },
  luuPhatLuong: async () => { const d = S.pl, ds = Object.entries(S.plTick); const on = ds.filter(x => x[1]).map(x => +x[0]), off = ds.filter(x => !x[1]).map(x => +x[0]); if (on.length) await goi('tickPhat', { week: d.week, stts: on, daPhat: true }); if (off.length) await goi('tickPhat', { week: d.week, stts: off, daPhat: false }); S.plTick = {}; bao('Đã lưu phát lương'); ve(); chuong(); },
  tatLichGui: async (v, d, b) => { await goi('tatLichGui', { id: v, active: b.getAttribute('aria-checked') !== 'true' }); ve(); },
  themLichGui: () => { S.lg = null; den('lichgui'); },
  luuLichGui: async () => { const L = S.lg, id = location.hash.split('?')[1]; const q = { loai: L.loai, thu: L.thu, gio: $('#lgGio').value, active: $('#lgActive').checked, ...(id && { id }) }; const r = await goi('luuLichGui', q); if (!r.ok) return bao(r.message || 'Không lưu được'); S.lg = null; den('botzalo'); bao('Đã lưu lịch gửi'); },
  xoaLichGui: async v => { if (await hoi('Xoá lịch này?', '', 'Xoá', 'red')) { await goi('xoaLichGui', { id: v }); S.lg = null; den('botzalo'); bao('Đã xoá lịch gửi'); } },
  themBang: async () => { const r = await hoi('Thêm bang mới', h`${o('ten', 'Tên bang', '', 'required maxlength="40"')}<label class="f">Chép lịch và quy tắc từ<select name="c">${S.dsb.map(b => h`<option value="${b.id}">${b.ten}</option>`)}<option value="">Không chép</option></select></label><p class="sub">${ART ? 'Thành viên và khảo sát không chép sang.' : 'Tạo folder và Google Sheets mới, mất khoảng nửa phút.'}</p>`, 'Tạo bang'); if (r) { await goi('themBang', { ten: r.ten, saoChepTu: r.c }); S.bang = (await goi('toi')).bang; bao('Đã tạo bang ' + r.ten); ve(); } },
  suaBang: async v => { const b = S.dsb.find(x => x.id === v), r = await hoi('Sửa bang', h`${o('ten', 'Tên bang', b.ten, 'required maxlength="40"')}<label class="ck"><input type="checkbox" name="an" ${b.active ? '' : 'checked'}>Ẩn bang này</label><p class="sub">Ẩn thì không ai vào được, dữ liệu vẫn còn.</p>`); if (r) { await goi('suaBang', { id: v, ten: r.ten, active: !r.an }); S.bang = (await goi('toi')).bang; if (!S.bang.some(x => x.id === S.g)) S.g = S.bang[0].id; ve(); } },
  apDungQuyen: () => { const vs = [...dlg.querySelectorAll('.qNhanh:checked')].map(c => c.value); dlg.querySelectorAll('.pickBang:checked').forEach(c => { QOPT.forEach(q => { const i = dlg.querySelector('input[name="q_' + c.value + '_' + q[0] + '"]'); if (i) i.checked = vs.indexOf(q[0]) >= 0; }); }); },
  datLaiTatCaMK: async () => { if (!await hoi('Đặt lại mật khẩu 123456 cho tất cả?', h`<p>Mọi tài khoản (kể cả của bạn) sẽ có mật khẩu là 123456. Nên nhắc mọi người đổi lại sau.</p>`, 'Đặt lại')) return; const r = await goi('datLaiTatCaMK'); bao('Đã đặt lại mật khẩu cho ' + r.soLuong + ' tài khoản'); },
  cachChia: async v => { if (v !== S.ct.Cach_Chia) { await goi('caiLuong', { Cach_Chia: v }); ve(); } },
  doiCongThuc: async v => { await goi('doiCongThuc', { Cach_Chia: v }); bao('Đã đổi công thức lương'); ve(); },
  doiCheDoCTNguoiChoi: async v => { await goi('doiCheDoCTNguoiChoi', { che_do: v }); bao('Đã lưu'); ve(); },
  doiThuTuAnh: async v => { await goi('doiThuTuAnh', { Thu_Tu_Ten_Anh: v }); bao('Đã lưu'); ve(); },
  viec: v => { const w = S.viec[+v]; S.g = w.guild; nho.ghi('vl_g', S.g, true); if (w.loai === 'CHUA_PHAT') { S.wpl = w.week; S.plTick = {}; return den('phatluong'); } if (w.loai === 'CHUA_NOI_ZALO') { S.timBZ = ''; return den('botzalo'); } if (w.week) { const s = w.week; S.ngay = '20' + s.slice(4, 6) + '-' + s.slice(2, 4) + '-' + s.slice(0, 2); if (S.ngay > homNay()) S.ngay = homNay(); S.x = null; } else S.wtv = ''; den({ Duyet: 'cham', ChamCong: w.loai === 'THIEU_ANH' ? 'luong' : 'cham', Luong: 'luong', ThanhVien: 'tv', KhaoSat: 'khaosat', KetNoi: 'ketnoi', TongKet: 'tongket' }[w.toi]); }
};
Object.assign(A, {
  ra: () => { xoaNho(); ['vl_key', 'vl_g'].forEach(nho.xoa); S.me = null; S.key = ''; S.viec = []; S.files = []; S.tvN = null; veLogin(); },
  chepMa2: async () => { S.tv = await goi('dsThanhVien', {}); await A.chepMa(); },
  guiTin: async v => { if (!await hoi('Gửi luôn tin này?', h`<p>Các hoạt động chưa có công được xem là không diễn ra.</p>`, 'Gửi luôn')) return; const r = await goi('guiTinGiu', { kind: v }); bao(r.ok ? 'Đã gửi' : r.message); ve(); chuong(); },
  linkKs: async v => { const b = S.kn.bang.find(x => x.id === v), r = await hoi('Khảo sát của ' + b.ten, h`${o('link', 'Link Google Sheets câu trả lời', b.khaoSat, 'type="url" required placeholder="https://docs.google.com/spreadsheets/d/..."')}${o('tab', 'Tên tab (trống = tab đầu tiên)', b.khaoSatTab)}<p class="sub">Tài khoản Google chạy hệ thống phải xem được file này.</p>`); if (r) { await goi('caiKhaoSat', { guild: v, link: r.link.trim(), tab: r.tab.trim() }); S.thuKn = null; bao('Đã lưu link'); ve(); chuong(); } },
  token: async () => { const r = await hoi('Token Zalo Bot', h`${o('t', 'Dán token từ bot.zaloplatforms.com', '', 'type="password" required autocomplete="off"')}<p class="sub">Token chỉ lưu trong Apps Script, không ai xem lại được.</p>`); if (r) { await goi('luuKetNoi', { zaloToken: r.t.trim() }); S.thuKn = null; bao('Đã lưu token'); ve(); } },
  relay: async () => { const r = await hoi('Cách nhận mã kích hoạt', h`${o('s', 'Mã bí mật webhook (trống = tự hỏi Zalo 5 phút một lần)', '', 'type="password" autocomplete="off"')}<p class="sub">Chỉ điền khi đã dựng kịch bản Make hoặc n8n nhận tin Zalo. Mã này phải giống hệt mã bạn đặt trong Make/n8n, ít nhất 16 ký tự.</p>`); if (r) { await goi('luuKetNoi', { relaySecret: r.s.trim() }); ve(); } },
  themUser: async () => { const r = await hoi('Thêm người dùng', h`${o('ten', 'Tên hiển thị', '', 'required maxlength="40"')}${o('id', 'Tên đăng nhập', '', 'required pattern="[a-z0-9]{3,20}" autocapitalize="none" autocomplete="off" title="3 đến 20 chữ thường không dấu hoặc số"')}${o('mk', 'Mật khẩu (từ 6 ký tự)', '', 'required minlength="6" maxlength="40" type="password" autocomplete="new-password"')}${formQ({})}`, 'Tạo'); if (r) { await goi('taoUser', { id: r.id, ten: r.ten, matKhau: r.mk, quyen: layQ(r) }); bao('Đã tạo, gửi tên đăng nhập và mật khẩu cho người đó'); ve(); } },
  suaUser: async v => { const u = S.us.find(x => x.id === v), r = await hoi('Sửa ' + u.id, h`${o('ten', 'Tên hiển thị', u.ten, 'required maxlength="40"')}${!u.chu && h`${formQ(u)}<label class="ck"><input type="checkbox" name="khoa" ${u.active ? '' : 'checked'}>Khóa tài khoản</label>${o('mk', 'Đặt mật khẩu mới (để trống nếu không đổi)', '', 'minlength="6" maxlength="40" type="password" autocomplete="new-password"')}`}`); if (!r) return; await goi('suaUser', u.chu ? { id: v, ten: r.ten } : { id: v, ten: r.ten, quyen: layQ(r), active: !r.khoa, matKhauMoi: r.mk || undefined }); if (u.id === S.me.id) S.me.ten = r.ten; if (r.mk) bao('Đã đặt mật khẩu mới cho ' + u.id); ve(); },
  guiLai: async () => { await goi('guiLaiLoi', { week: S.x.week.sheet }); bao('Đã gửi lại các tin bị từ chối'); chuong(); },
  mkQua: v => { giuMk(); S.mk.qua = v; ve(); }, mkTin: v => { giuMk(); S.mk.tin[v] = !S.mk.tin[v]; ve(); }, mkGo: async () => { if (!await hoi('Gỡ link Make?', h`<p>App quay lại chỉ gửi bằng Zalo Bot.</p>`, 'Gỡ link', 'red')) return; await goi('luuKetNoi', { makeUrl: '', qua: 'ZALO' }); S.mk = null; bao('Đã gỡ link Make'); ve(); },
  mkThu: async () => { giuMk(); const M = S.mk; if (M.url) { await goi('luuKetNoi', { makeUrl: M.url }); M.url = ''; } const r = await goi('thuMake'); M.thuOk = r.ok; M.thu = r.ok ? 'Gửi thử thành công, ' + new Date(Date.now() + 252e5).toISOString().slice(11, 16) : r.message; ve(); },
  mkLuu: async () => { giuMk(); const M = S.mk; await goi('luuKetNoi', { ...(M.url && { makeUrl: M.url }), qua: M.qua, tinMake: M.tin }); S.mk = null; bao('Đã lưu kết nối'); ve(); }
});
['Tinh_Luong', 'Bonus_Multiply_By_Factor', 'Chi_Tiet_Nhan_He_So', 'Thuong_Tru_Quy'].forEach(k => { A['ct_' + k] = async () => { await goi('caiLuong', { [k]: !S.ct[k] }); ve(); }; });

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const f = A[b.dataset.a]; if (!f) return; if (dlg.contains(b)) { const p = f(b.dataset.v, b.dataset, b); if (p && p.catch) p.catch(x => bao(x.message)); return; } lam(async () => f(b.dataset.v, b.dataset, b)); });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'gs') { S.g = t.value; nho.ghi('vl_g', S.g, true); S.wtv = ''; S.files = []; S.thuKn = null; S.tvN = null; S.di = 0; S.kt = null; S.timL = ''; S.locCV = null; S.locZalo = null; S.luongTab = null; if (S.t === 'kiemten') den('cham'); else ve(); } else if (t.id === 'tep') nhanTep(t.files); else if (t.dataset.hocDuyet) S.duyetHoc[t.dataset.hocDuyet] = t.checked;
  else if (t.dataset.c === 'kt') { if (t.checked) S.kt.chon.add(+t.value); else S.kt.chon.delete(+t.value); ve(); }
  else if (t.dataset.c === 'plTick') { S.plTick[+t.value] = t.checked; ve(); }
  else if (t.id === 'plAll') { const on = t.checked; S.pl.list.filter(x => !x.roiBang && x.kim > 0).forEach(x => { const k = khoa(S.timPL || ''), m = !k || khoa(String(x.stt)).includes(k) || khoa(x.ingame).includes(k); if (m) S.plTick[x.stt] = on; }); ve(); }
  else if (t.dataset.c === 'lgThu') { const v = +t.value, s = new Set(S.lg.thu); if (t.checked) s.add(v); else s.delete(v); S.lg.thu = [...s].sort((a, b) => a - b); }
  else if (t.id === 'lgLoai') { S.lg.loai = t.value; }
  else if (t.id === 'lgActive') { S.lg.active = t.checked; }
  else if (t.dataset.c === 'bzChon') { if (t.checked) S.bz.chon[t.value] = 1; else delete S.bz.chon[t.value]; ve(); }
  else if (t.id === 'bzKind') { S.bz.kind = t.value; }
  else if (t.dataset.c === 'tbChon') { if (t.checked) S.tb.chon[t.value] = 1; else delete S.tb.chon[t.value]; ve(); }
  else if (t.id === 'tbAll') { const on = t.checked, k = khoa(S.tb.q || ''); (S.tb.all || []).forEach(x => { const m = !k || khoa(String(x.stt)).includes(k) || khoa(x.ingame).includes(k) || khoa(x.zalo || '').includes(k); if (m) { if (on) S.tb.chon[x.stt] = 1; else delete S.tb.chon[x.stt]; } }); ve(); }
  });
document.addEventListener('input', e => { if (e.target.id === 'tim') { S.tim = e.target.value; locTen(); } else if (e.target.id === 'timL') { S.timL = e.target.value; locLuong(); } else if (e.target.id === 'mt') { S.mt.noiDung = e.target.value; clearTimeout(henMau); henMau = setTimeout(canhMau, 500); } else if (e.target.id === 'timPL') { S.timPL = e.target.value; ve(); } else if (e.target.id === 'timBZ') { S.timBZ = e.target.value; ve(); } else if (e.target.id === 'lgGio') { S.lg.gio = e.target.value; } else if (e.target.id === 'tbNoi') { S.tb.noiDung = e.target.value; const d = $('#tbDem'); if (d) d.textContent = e.target.value.length + ' / 2000'; const g = document.querySelector('[data-a="guiThongBao"]'); if (g) g.disabled = !e.target.value.trim() || !(Object.keys(S.tb.chon).length || S.tb.loai === 'CA_BANG'); } else if (e.target.id === 'tbQ') { S.tb.q = e.target.value; locTB(); } });
document.addEventListener('paste', e => { if (S.t === 'cham' && $('#tep') && e.clipboardData && e.clipboardData.files.length) { e.preventDefault(); nhanTep(e.clipboardData.files); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.chi')) A.chiDong(); });
dlg.addEventListener('click', e => { if (e.target === dlg && dlg.querySelector('.tam') && !dlg.querySelector('.luu')) dlg.close(); });
addEventListener('hashchange', () => { if (S.me) { if (dlg.open) dlg.close(); if (soNB()) { bao('Đã bỏ ' + soNB() + ' thay đổi công chưa lưu'); S.nb = {}; } scrollTo(0, 0); ve(); } }); addEventListener('resize', () => { if ($('.chi')) chiDan(+$('.chi .main').dataset.v - 1, 1); }); setInterval(() => { if (!document.hidden) chuong(); }, 300000); document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) chuong(); });
S.url = API_URL || nho.doc('vl_url'); S.user = nho.doc('vl_user'); S.key = nho.doc('vl_key');
if (S.url && S.user && S.key) vao();
else if (nho.doc('vl_vt') === 'player') { const ma = nho.doc('vl_ma'); ma ? vaoCaNhan(ma) : veNhapMa(); }
else veBanLaAi();

/* Phông chữ tải sau để không chặn màn hình đầu tiên */
document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap' }));
