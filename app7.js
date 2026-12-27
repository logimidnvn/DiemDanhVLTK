/* Trợ giúp: chỉ dẫn khoanh từng nút trên màn hình thật và hướng dẫn theo việc. Kiểu dáng ở trogiup.css.
   Mỗi trang tự hiện chỉ dẫn một lần; sau đó mở lại bất cứ lúc nào bằng nút dấu hỏi. Nạp trước app1.js nên chỉ khai báo, không gọi gì ngay. */
const HD_BUOC = {
  cham: [
    ['main .loc', 'Chọn ngày cần chấm', 'Hôm nay để chấm công. Hôm qua, Tuần này, Tháng này để xem lại và chấm bù.'],
    ['#dsev', 'Chọn hoạt động', 'Chạm vào hoạt động để chọn. Dấu ✓ là đã chấm. Vuốt sang trái để Xem hoặc Xoá công.'],
    ['.hd [data-a=danTen],main [data-a=danTen]', 'Bấm Chấm Công', 'Dán danh sách, mỗi dòng một người: STT - tên ingame - tên Zalo. App tự nhận đúng người.'],
    ['.kt-nhac', 'Kiểm tra tên', 'Tên nào app chưa chắc là ai sẽ hiện ở đây. Bấm vào, đọc câu hỏi rồi chọn câu trả lời.'],
    ['#nch', 'Chuông báo việc còn thiếu', 'Hoạt động chưa chấm và tên cần chọn đều hiện ở đây.']],
  luong: [
    ['main [data-a=ngay]', 'Đổi tuần', 'Bấm mũi tên để xem tuần trước hoặc tuần sau.', 'div'],
    ['main .loc', 'Năm mục của lương', 'Nhập Thu Chi, Đấu giá, Thưởng trước. Chốt xong mới sang Phát.'],
    ['.tren-l,main .box', 'Số liệu của tuần', 'Chạm vào từng ô để xem gồm những khoản nào. Nút i cho biết cách tính.'],
    ['.hang-l', 'Tìm và lọc người', 'Bấm kính lúp rồi gõ STT, tên ingame hoặc tên Zalo, rồi chạm vào người đó để xem và sửa công.'],
    ['.hd [data-a^=chot]', 'Chốt lương', 'App rà soát và chỉ chỗ sai lệch trước khi chốt. Chốt rồi thì công và lương tuần đó không sửa được nữa.']],
  tv: [
    ['[data-a=themTVMoi]', 'Thêm thành viên', 'Lưu xong app tự cấp mã định danh để người đó xem lương.'],
    ['#tim', 'Tìm thành viên', 'Gõ STT, tên ingame hoặc tên Zalo.'],
    ['[data-a=suaTV]', 'Sửa hoặc cho rời bang', 'Đổi STT, tên, vai trò, hệ số, chép mã định danh hoặc cho rời bang.']],
  botzalo: [
    ['#bzKind', 'Chọn nội dung gửi', 'Tin công Thứ 4, tin công Chủ nhật hoặc phiếu lương.'],
    ['[data-a=guiNgay]', 'Gửi ngay', 'Chỉ người đã nối Zalo mới nhận được tin.'],
    ['[data-a=themLichGui]', 'Hẹn giờ gửi', 'Chọn thứ và giờ, Bot tự gửi hằng tuần.'],
    ['#dsBZ [data-a=chep],main [data-a=chep]', 'Chép mã cho người chưa nối', 'Gửi mã này cho thành viên. Họ nhắn mã cho Bot Zalo là nối xong.']],
  lich: [
    ['main .loc', 'Xem lịch theo thứ', 'Chọn thứ để xem các khung giờ của ngày đó.'],
    ['.vds .vh', 'Bấm ‹ hoặc vuốt trái', 'Hiện nút Sửa và Xoá. Công tắc để tạm tắt một khung giờ.'],
    ['[data-a=nhomPLQL]', 'Đặt giờ riêng từng thứ', 'Thêm loại hoạt động hoặc bấm + để thêm khung giờ. Xoá lịch không làm mất công đã chấm.']],
  caidat: [
    ['a[href="#bang"],a[href="#bangct"]', 'Quản lý bang', 'Mọi cài đặt của bang nằm ở đây: lịch, lương, chấm công, form người mới.'],
    ['a[href="#user"]', 'Cấp quyền cho người khác', 'Tạo tài khoản và chọn quyền riêng ở từng bang.']],
  bangct: [
    ['a[href="#lich"]', 'Lịch hoạt động', 'Đặt tên hoạt động và giờ riêng cho từng thứ.'],
    ['[data-v=cach]', 'Công thức tính lương', 'Bấm vào để đổi. Chữ bên phải là lựa chọn đang dùng.'],
    ['a[href="#formmoi"]', 'Form người mới', 'Lấy link gửi người chơi, duyệt đơn và sửa câu hỏi.']],
  formmoi: [
    ['main [data-a=chep]', 'Link gửi cho người chơi', 'Chép link này dán vào nhóm Zalo. Mỗi bang có link riêng.'],
    ['a[href="#duyetmoi"]', 'Duyệt người mới', 'Duyệt xong người đó vào danh sách bang, Bot nhắn kết quả và link xem lương.'],
    ['a[href="#formsua"]', 'Sửa câu hỏi', 'Thêm, sửa, xoá câu hỏi và lựa chọn, chỉ áp dụng cho bang này.']],
  canhan: [
    ['.sm-tuan,.weekbar', 'Chọn tuần', 'Bấm mũi tên để xem lương tuần trước hoặc tuần sau.'],
    ['.kh-the', 'Nhận tin qua Zalo', 'Bấm Kích hoạt Bot rồi nhắn tên bang hoặc mã của bạn cho Bot, chỉ làm 1 lần.'],
    ['.sm-lon,.big-num', 'Số kim bạn nhận', 'Tuần chưa chốt thì hiện Công tạm tính. Có dấu Đã Chốt là số kim chính thức.'],
    ['.sm-ds li,.sm-cho,.ph [data-v^=gia]', 'Lương tính từ đâu', 'Bấm chữ i để xem cách tính từng dòng. Tuần chưa chốt thì mục này chưa có số.'],
    ['.sm-ngay,.weekpills', 'Điểm danh trong tuần', 'Số trong ô là số buổi bạn đã đi. Chạm tên hoạt động bên dưới để xem có đi hay vắng.'],
    ['.sm-kho,.ph .paygrid', 'Ngân khố bang', 'Thu, chi, thưởng và số còn lại để chia lương của cả bang.'],
    ['#trogiup', 'Cần giúp thì bấm dấu hỏi', 'Mở lại chỉ dẫn này và các câu hỏi hay gặp bất cứ lúc nào.']]
};
/* Hướng dẫn theo việc: [tên, tóm tắt, các bước, trang, chữ trên nút] */
const HD = {
  tk: ['Thư ký', [
    ['Chấm công mỗi buổi', 'Dán danh sách từ Discord', ['Mở Chấm công, chọn đúng hoạt động.', 'Bấm Chấm Công rồi dán danh sách, mỗi dòng một người: STT - tên ingame - tên Zalo. Thứ tự tên nào trước cũng được.', 'Có ảnh chụp kênh thoại Discord thì bấm Chọn ảnh Discord, app tự điền danh sách, xem lại rồi mới chấm. Chưa thấy nút này thì tài khoản chủ bật ở Cài đặt, Đọc ảnh chấm công.', 'Dòng nào không khớp app báo riêng để bạn duyệt sau.'], 'cham', 'Mở Chấm công'],
    ['Kiểm tra tên', 'Đổi tên, chung acc, người cũ quay lại', ['Chấm xong mà có tên chưa chắc, app mở trang Kiểm tra tên.', 'Mỗi tên là một câu hỏi: so dòng Discord ghi với danh sách bang rồi bấm câu trả lời.', 'Có thay đổi: công đã cộng, chỉ xác nhận. Cần bạn chọn: chưa cộng công cho ai.', '2 người chung 1 acc tính 1 công, 1 phần lương, app ghi đủ 2 tên Zalo.'], 'kiemten', 'Mở Kiểm tra tên'],
    ['Thêm hoặc gỡ công cho một người', 'Khi có người báo thiếu', ['Mở Lương, tìm tên rồi chạm vào người đó.', 'Ô có màu là đã có công, ô xám là chưa. Chạm để thêm hoặc gỡ.', 'Bấm Lưu để ghi. Tuần đã chốt thì không sửa được.'], 'luong', 'Mở Lương'],
    ['Chấm bù ngày trước', 'Xem buổi nào còn thiếu', ['Ở Chấm công, bấm Hôm qua, Tuần này hoặc Chọn ngày khác.', 'Chọn hoạt động còn thiếu rồi chấm như bình thường.'], 'cham', 'Mở Chấm công']]],
  ad: ['Admin bang', [
    ['Đặt lịch hoạt động', 'Giờ riêng cho từng thứ', ['Vào Cài đặt, Quản lý bang, chọn bang, mở Lịch hoạt động, bấm Cài đặt lịch hoạt động.', 'Bấm + Thêm loại hoạt động, hoặc vuốt một dòng sang trái rồi bấm Sửa.', 'Ở mỗi thứ bấm + để thêm khung giờ. Ví dụ PLD: Thứ 2 có 12:00 và 16:00, Thứ 3 chỉ 16:00.', 'Bấm Lưu lịch. Bỏ khung giờ hoặc xoá loại không làm mất công và lương đã chấm.'], 'lich', 'Mở Lịch hoạt động'],
    ['Nhập thu chi', 'Trước khi chốt lương', ['Mở Lương, vào mục Thu Chi, bấm + Khoản chi. Tiền đấu giá tự lấy sang, khoản thu ngoài đấu giá thì bấm + Thu khác.', 'Gõ số kim, chọn nhanh lý do và chọn quỹ.', 'Nhập nhầm thì bấm ‹ hoặc vuốt sang trái để sửa, xoá.'], 'luong', 'Mở Lương'],
    ['Sàn đấu giá', 'Người chơi tự trả giá trên web', ['Mở Lương, mục Đấu giá, phần Sàn đấu. Bấm Dán tin, Chọn ảnh hoặc Nhập tay.', 'Kiểm tra số lượng, giá, hoạt động nhận tiền và giờ chốt rồi bấm Mở đấu giá.', 'Bấm Chép link, dán vào nhóm bang. Hết giờ app tự khoá món đó.', 'Ở mục Chờ nhận, nhận kim xong bấm Đã nhận kim, tiền tự vào Khoản thu. Người thắng không lấy thì bấm Không lấy để giao người thứ 2 hoặc cho vào hàng tồn.', 'Chữ đỏ trong thẻ là điều cần kiểm tra trước khi nhận kim.'], 'luong', 'Mở Lương'],
    ['Nhập đấu giá bằng tay', 'Vật phẩm, kim nguyên bảo, hàng tồn', ['Mở Lương, vào mục Đấu giá, phần Thủ công, bấm + Thêm khoản thu.', 'Gõ một dòng như "200 lệnh bài st vtt chè 225", app tự tách món, hoạt động, người mua, giá.', 'Không có người mua thì món vào Hàng tồn, bán lúc nào bấm Bán lúc đó.', 'Chưa nhận kim vẫn tính vào tuần đấu giá. Nhận rồi thì bấm Chưa nhận để đổi.', 'Lục Đại, BHTA: bấm + ở hàng hoạt động, đặt tỷ lệ bang nhận. Phần người chơi chia ở mục Thưởng: bấm Chia, chọn Theo team, đặt tỷ lệ và chọn người từng team.'], 'luong', 'Mở Lương'],
    ['Thưởng và hoàn kim', 'Chia đều, từng người, hoàn kim người đi', ['Mở Lương, vào mục Thưởng, bấm + Thêm thưởng hoặc hoàn kim.', 'Chia đều: gõ tổng kim, chọn loại hoạt động để thưởng những người đã tham gia, hoặc tự chọn người. Trước khi chốt lương, ai được bổ sung công thì app tự chia lại.', 'Riêng: nhập số kim cho từng người. App hỏi lại trước khi ghi.', 'Hoàn kim: chọn hoạt động, gõ số kim mỗi người đi. Đặt một lần, các tuần sau app tự tính. Muốn khác thì bấm Sửa ở tuần đó, các tuần trước không đổi.', 'Kim lấy từ tiền túi Bang chủ thì đánh dấu Bang chủ tài trợ.'], 'luong', 'Mở Lương'],
    ['Chốt lương cuối tuần', 'Sau khi đủ công và thu chi', ['Bấm chuông xem còn việc nào ở mục Cần làm ngay.', 'Mở Lương, bấm Rà soát trước khi chốt, sửa các mục Cần xử lý.', 'Bấm Chốt lương tuần này. Chốt được từ 23h Thứ 7.', 'Chốt xong thì công và lương tuần đó khoá lại, người chơi thấy dấu Đã Chốt.'], 'luong', 'Mở Lương'],
    ['Phát lương và đánh dấu', 'Để không phát hai lần', ['Mở Lương, vào mục Phát (tuần đã chốt).', 'Đưa kim cho ai thì chạm vào ô của người đó, lưu ngay. Lọc Chưa phát để biết còn ai.'], 'luong', 'Mở Lương'],
    ['Thêm, sửa thành viên', 'STT, tên, vai trò, hệ số', ['Mở Bang, bấm + Thêm thành viên, hoặc Nhập danh sách từ file để thêm cả loạt.', 'Bấm Sửa ở một người để đổi thông tin, cấp mã mới hoặc cho rời bang.', 'Hệ số để trống thì lấy theo vai trò, rồi tới môn phái.'], 'tv', 'Mở Bang'],
    ['Nhận người mới bằng form', 'Người mới tự điền, thư ký duyệt', ['Vào Cài đặt, Quản lý bang, chọn bang, mở Form người mới, bấm Chép link form rồi gửi cho người mới.', 'Họ điền xong thì chuông báo. Mở Duyệt người mới, kiểm tra rồi bấm Duyệt.', 'Duyệt xong app thêm vào danh sách bang, Bot nhắn kết quả kèm link xem lương cho người đã kích hoạt Bot.', 'STT của người đã rời bang mở lại sau khi chốt lương tuần họ rời.'], 'formmoi', 'Mở Form người mới'],
    ['Người chơi quên mật khẩu', 'Gửi lại hoặc cấp mã 6 số', ['Mở Bang, tìm người đó, bấm Sửa.', 'Ở mục Mật khẩu xem lương, bấm Chép gửi lại rồi dán vào Zalo của người đó.', 'Nghi bị lộ hoặc có người lấy nhầm tên thì bấm Cấp mã 6 số. Người chơi phải tạo mật khẩu mới, mã này dùng tối đa 5 lần.'], 'tv', 'Mở Bang'],
    ['Lọc người ít hoạt động', 'Ai vắng nhiều tuần liền', ['Mở Bang, vào Ít hoạt động. App tính theo các tuần đã chốt, chuông cũng báo khi có người mới vướng.', 'Bấm vào một người để nhắc qua Bot, ghi có xin nghỉ, hoặc cho rời bang.', 'Đổi ngưỡng ở Cài đặt, Quản lý bang, chọn bang, Cảnh báo ít hoạt động.'], 'itdi', 'Mở Ít hoạt động'],
    ['Mời cả bang xem phiếu lương', 'Một tin ghim cho cả bang', ['Mở Zalo Bot, bấm Chép lời mời rồi dán vào nhóm Zalo của bang, ghim lại.', 'Người chơi mở Bot, nhắn tên bang. Bot nhận ra tên Zalo thì gửi luôn link xem công, lương.', 'Tên Zalo khác danh sách thì Bot hỏi STT hoặc tên ingame. Bấm Chép tên người chưa nối để nhắc người còn thiếu.'], 'botzalo', 'Mở Zalo Bot'],
    ['Gửi tin qua Bot Zalo', 'Gửi ngay hoặc hẹn giờ', ['Mở Zalo Bot, chọn nội dung rồi bấm Gửi ngay, hoặc + Thêm lịch gửi để hẹn giờ.', 'Người chưa nối Zalo thì mời bằng nút Chép lời mời. Ai nhận nhầm tên người khác thì bấm Gỡ nối.', 'Muốn đổi lời nhắn thì vào Mẫu tin nhắn.'], 'botzalo', 'Mở Zalo Bot']]],
  chu: ['Chủ', [
    ['Chọn công thức lương', 'Tính gộp hoặc Chi tiết', ['Vào Cài đặt, Quản lý bang, chọn bang. Công thức tính lương để chọn gộp hoặc chi tiết, Cách tính lương để bật Tính lương.', 'Bật hoặc tắt nhân hệ số thưởng công, sửa mốc thưởng công.', 'Bấm Xem cách tính để thấy ví dụ bằng số của bang.', 'Đổi công thức chỉ tính lại tuần chưa chốt.'], 'tinh', 'Mở Cách tính lương'],
    ['Thêm bang', 'Mỗi bang dữ liệu riêng', ['Vào Cài đặt, Quản lý bang, bấm Thêm bang mới.', 'Có thể chép lịch và quy tắc từ bang đang có. Thành viên không chép sang.'], 'bang', 'Mở Quản lý bang'],
    ['Cấp quyền cho người khác', 'Theo từng bang', ['Vào Cài đặt, Người dùng và quyền, bấm Thêm người dùng.', 'Tick quyền ở từng bang. Mỗi quyền độc lập, cần quyền nào thì tick quyền đó.', 'Gửi tên đăng nhập và mật khẩu cho người đó, họ tự đổi mật khẩu trong Cài đặt.'], 'user', 'Mở Người dùng']]]
};
/* Câu hỏi hay gặp ở trang Lương của tôi */
const HD_HOI = [
  ['Vì sao chỉ thấy Công tạm tính?', 'Tuần này bang chưa chốt lương. Khi bang nhập thu chi và chốt xong, số kim, Lương chi tiết và Ngân khố bang sẽ hiện đầy đủ.'],
  ['Thiếu công thì làm sao?', 'Chạm tên hoạt động ở mục Điểm danh tuần để xem buổi nào ghi Vắng, rồi nhắn thư ký bang trước khi chốt lương.'],
  ['Kim 1 công tính thế nào?', 'Bấm chữ i cạnh mỗi dòng trong Lương chi tiết. App hiện phép tính bằng số thật của tuần đó.'],
  ['Trả giá trên sàn đấu thế nào?', 'Bấm nút Sàn đấu giá ở đầu phiếu, chọn món, bấm + để tăng giá hoặc gõ thẳng số kim rồi bấm Trả giá. Giá phải chia hết cho bước giá. Đã trả thì không rút lại được.'],
  ['Thắng đấu giá rồi làm gì?', 'Mục Bạn thắng ghi tổng số kim còn phải giao. Giao kim cho Thư ký trong game, Thư ký xác nhận xong thì chuyển thành Đã giao.'],
  ['Quên mật khẩu?', 'Nhắn Thư ký bang để được gửi lại hoặc cấp mã 6 số. Vào bằng mã 6 số thì tạo mật khẩu mới ngay, mã này chỉ dùng được 5 lần.'],
  ['Xem trên máy khác thế nào?', 'Mở link ghim trong nhóm bang, nhập STT rồi nhập mật khẩu của bạn. Máy đó sẽ nhớ cho lần sau.'],
  ['Đổi giao diện ở đâu?', 'Bấm Đổi phong cách, chọn Kiếm hiệp hoặc Cơ bản.']];

const hdTrang = () => S.me ? S.t : 'canhan', hdNhoXem = () => { try { return JSON.parse(nho.doc('vl_hdx') || '{}'); } catch { return {}; } };
const hdXong = (t, het) => { const o = hdNhoXem(); o[t] = 1; if (het) o.het = 1; nho.ghi('vl_hdx', JSON.stringify(o), true); };
const hdBuocCo = t => (HD_BUOC[t] || []).map(b => { const e = [...document.querySelectorAll(b[0])].find(x => x.offsetWidth); return e && [b[3] && e.closest(b[3]) || e, b[1], b[2]]; }).filter(Boolean);
const hdDon = () => document.querySelectorAll('.den,.chan,.chi').forEach(e => e.remove());
/** Tự hiện một lần cho mỗi trang; bấm Bỏ qua thì không tự hiện ở trang nào nữa */
function hdTuDong(t) { const o = hdNhoXem(); if (o.het || o[t] || dlg.open || $('.chi')) return; if (t === 'cham' && nho.doc('vl_hd')) return; if (hdBuocCo(t).length > 1) chiDan(0); }
function chiDan(i = 0) {
  hdDon(); const t = hdTrang(), ds = hdBuocCo(t); if (i >= ds.length) { hdXong(t); return; }
  const [e, ten, noi] = ds[i]; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), k = 6, tren = r.top - 24 > innerHeight - r.bottom, cuoi = i + 1 === ds.length;
  document.body.insertAdjacentHTML('beforeend', out(h`<div class="chan"></div><div class="den" style="left:${Math.max(4, r.left - k)}px;top:${r.top - k}px;width:${Math.min(innerWidth - 8, r.width + 2 * k)}px;height:${r.height + 2 * k}px"></div><section class="chi ${$('.smon') ? 'giay' : ''}" role="dialog" aria-label="Chỉ dẫn, bước ${i + 1} trên ${ds.length}"><div class="chi-cham" aria-hidden="true">${ds.map((_, n) => h`<i class="${n === i ? 'on' : n < i ? 'qua' : ''}"></i>`)}<span>${i + 1}/${ds.length}</span></div><h2>${ten}</h2><p>${noi}</p><div><button class="btn chu" data-a="${i ? 'chiTiep' : 'chiDong'}" data-v="${i - 1}">${i ? 'Quay lại' : 'Bỏ qua'}</button><button class="btn main" data-a="chiTiep" data-v="${i + 1}">${cuoi ? 'Xong' : 'Tiếp'}</button></div></section>`));
  const c = $('.chi'), cao = c.offsetHeight, y = tren ? r.top - k - 16 - cao : r.bottom + k + 16; c.style.top = Math.max(12, Math.min(innerHeight - cao - 12, y)) + 'px'; $('.chi .main').focus({ preventScroll: true });
}
function chiDongDo() { hdXong(hdTrang(), true); hdDon(); }
/* ----- nút dấu hỏi ----- */
const hdMuc = m => h`<details class="xo"><summary><span>${m[0]}<span class="sub" style="font-weight:400">${m[1]}</span></span></summary><ol>${m[2].map(b => h`<li>${b}</li>`)}</ol>${m[3] && m[3] !== S.t && MH[m[3]] && co(MH[m[3]][1]) && h`<a class="btn nhat wide mt14" href="#${m[3]}">${m[4]}</a>`}</details>`;
const hdXemNut = t => HD_BUOC[t] && h`<button class="btn main wide" type="button" data-a="chiLai">Chỉ từng nút trên trang này</button>`;
function troGiup() {
  if (S.me) {
    const t = S.t, ds = Object.values(HD).flatMap(v => v[1]).filter(m => m[3] === t).slice(0, 6);
    tam('Trợ giúp', MH[t] ? MH[t][0] : '', h`${hdXemNut(t)}${ds.length ? h`<div class="tg-ds">${ds.map(hdMuc)}</div>` : ''}<a class="btn wide" href="#huongdan">Tất cả hướng dẫn</a>`);
  } else {
    tam('Trợ giúp', 'Lương của tôi', h`${hdXemNut('canhan')}<div class="tg-ds">${HD_HOI.map(m => h`<details class="xo"><summary><span>${m[0]}</span></summary><p>${m[1]}</p></details>`)}</div>`);
    dlg.classList.toggle('giay', !!$('.smon')); dlg.addEventListener('close', () => dlg.classList.remove('giay'), { once: true });
  }
}
/** Trang Lương của tôi: gắn nút dấu hỏi luôn nổi ở góc dưới */
function hdCaNhan() {
  app.insertAdjacentHTML('beforeend', out(h`<button type="button" id="trogiup" class="${$('.smon') ? 'giay' : ''}" data-a="troGiup" aria-label="Trợ giúp">?</button>`));
  setTimeout(() => { if (!S.me && $('#trogiup')) hdTuDong('canhan'); }, 700);
}
function veHuongDan() {
  const v = S.vt || (chu() ? 'chu' : co('TINH_LUONG') || co('ADMIN_BANG') ? 'ad' : 'tk');
  return ['Chọn vai trò, rồi mở việc cần làm.', h`${seg(Object.keys(HD).map(k => [k, HD[k][0]]), v, 'vt', 'Vai trò')}${HD[v][1].map(hdMuc)}<p class="sub">Ở mỗi trang, bấm dấu ? góc trên để được chỉ từng nút.</p>`];
}
