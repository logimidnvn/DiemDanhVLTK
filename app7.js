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
    ['[data-a=blMo]', 'Lọc người chơi', 'Lọc theo cấp, lực tay, môn phái, trang bị, vai trò, tình trạng.'],
    ['[data-a=tvHoSo]', 'Xem, sửa hoặc cho rời bang', 'Bấm vào một người để xem hồ sơ. Bấm Sửa thông tin để đổi STT, tên, vai trò, hệ số, chép mã định danh hoặc cho rời bang.']],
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
    ['a[href="#bang"],a[href="#bangct"]', 'Quản lý bang', 'Mọi cài đặt của bang nằm ở đây: lịch, lương, chấm công, form của bang.'],
    ['a[href="#user"]', 'Cấp quyền cho người khác', 'Tạo tài khoản và chọn quyền riêng ở từng bang.']],
  bangct: [
    ['a[href="#lich"]', 'Lịch hoạt động', 'Đặt tên hoạt động và giờ riêng cho từng thứ.'],
    ['[data-v=cach]', 'Công thức tính lương', 'Bấm vào để đổi. Chữ bên phải là lựa chọn đang dùng.'],
    ['a[href="#formmoi"]', 'Form của bang', 'Lấy link gửi người chơi, duyệt người mới và người cũ, sửa câu hỏi.']],
  formmoi: [
    ['main [data-a=chep]', 'Link gửi cho người chơi', 'Chép link này dán vào nhóm Zalo. Mỗi bang có link riêng.'],
    ['a[href="#duyetmoi"]', 'Duyệt form', 'Người mới duyệt xong là vào danh sách bang. Người cũ duyệt xong thì tên, số, thông tin đổi theo.'],
    ['a[href="#formsua"]', 'Sửa câu hỏi', 'Thêm, sửa, xoá câu hỏi và lựa chọn, chỉ áp dụng cho bang này.']],
  canhan: [
    ['.sm-tuan', 'Chọn tuần', 'Bấm mũi tên để xem các tuần khác trong tháng.'],
    ['.sm-doi', 'Lương và công tuần này', 'Mở trang là thấy phiếu lương gần nhất. Bấm nút này để xem công tuần đang chạy, bấm lần nữa để quay về.'],
    ['.kh-the', 'Nhận tin qua Zalo', 'Bấm Kích hoạt Bot rồi nhắn tên bang hoặc mã của bạn cho Bot, chỉ làm 1 lần.'],
    ['.sm-lon', 'Số kim bạn nhận', 'Tuần chưa chốt thì hiện Công tạm tính. Có dấu Đã Chốt là số kim chính thức.'],
    ['.sm-ds li,.sm-cho', 'Lương tính từ đâu', 'Bấm vào dòng hoặc chữ i để xem cách tính từng dòng. Tuần chưa chốt thì mục này chưa có số.'],
    ['.sm-ngay', 'Điểm danh trong tuần', 'Số trong ô là số buổi bạn đã đi. Chạm tên hoạt động bên dưới để xem có đi hay vắng.'],
    ['.sm-kho', 'Ngân khố bang', 'Thu, chi, thưởng và số còn lại để chia lương của cả bang.'],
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
    ['Sàn đấu giá', 'Người chơi tự trả giá trên web', ['Mở Lương, mục Đấu giá, phần Sàn đấu. Bấm Mở phiên đấu, chọn ngày và giờ chốt.', 'Bấm + Thêm để chọn vật phẩm, gõ số lượng, khởi điểm, bước giá ngay trong bảng rồi bấm Tạo phiên.', 'Xem trước tin nhắn, bấm Sao chép tin và link rồi dán vào nhóm bang. Hết giờ app tự khoá phiên.', 'Ở mục Chờ nhận, nhận kim xong bấm Đã nhận kim, tiền tự vào Khoản thu. Người thắng không lấy thì bấm Không lấy để giao người thứ 2 hoặc cho vào hàng tồn.', 'Chữ đỏ trong thẻ là điều cần kiểm tra trước khi nhận kim.'], 'luong', 'Mở Lương'],
    ['Nhập đấu giá bằng tay', 'Vật phẩm, kim nguyên bảo, hàng tồn', ['Mở Lương, vào mục Đấu giá, phần Thủ công, bấm + Thêm khoản thu.', 'Gõ một dòng như "200 lệnh bài st vtt chè 225", app tự tách món, hoạt động, người mua, giá.', 'Không có người mua thì món vào Hàng tồn, bán lúc nào bấm Bán lúc đó.', 'Chưa nhận kim vẫn tính vào tuần đấu giá. Nhận rồi thì bấm Chưa nhận để đổi.', 'Lục Đại, BHTA: bấm + ở hàng hoạt động, đặt tỷ lệ bang nhận. Phần người chơi chia ở mục Thưởng: bấm Chia, chọn Theo team, đặt tỷ lệ và chọn người từng team.'], 'luong', 'Mở Lương'],
    ['Thưởng và hoàn kim', 'Chia đều, từng người, hoàn kim người đi', ['Mở Lương, vào mục Thưởng, bấm + Thêm thưởng hoặc hoàn kim.', 'Chia đều: gõ tổng kim, chọn loại hoạt động để thưởng những người đã tham gia, hoặc tự chọn người. Trước khi chốt lương, ai được bổ sung công thì app tự chia lại.', 'Riêng: nhập số kim cho từng người. App hỏi lại trước khi ghi.', 'Hoàn kim: chọn hoạt động, gõ số kim mỗi người đi. Đặt một lần, các tuần sau app tự tính. Muốn khác thì bấm Sửa ở tuần đó, các tuần trước không đổi.', 'Kim lấy từ tiền túi Bang chủ thì đánh dấu Bang chủ tài trợ.'], 'luong', 'Mở Lương'],
    ['Chốt lương cuối tuần', 'Sau khi đủ công và thu chi', ['Bấm chuông xem còn việc nào ở mục Cần làm ngay.', 'Mở Lương, bấm Rà soát trước khi chốt, sửa các mục Cần xử lý.', 'Bấm Chốt lương tuần này. Chốt được từ 23h Thứ 7.', 'Chốt xong thì công và lương tuần đó khoá lại, người chơi thấy dấu Đã Chốt.'], 'luong', 'Mở Lương'],
    ['Phát lương và đánh dấu', 'Để không phát hai lần', ['Mở Lương, vào mục Phát (tuần đã chốt).', 'Đưa kim cho ai thì chạm vào ô của người đó, lưu ngay. Lọc Chưa phát để biết còn ai.'], 'luong', 'Mở Lương'],
    ['Thêm, sửa thành viên', 'STT, tên, vai trò, hệ số', ['Mở Bang, bấm + Thêm thành viên, hoặc Nhập danh sách từ file để thêm cả loạt.', 'Bấm vào một người, bấm Sửa thông tin để đổi thông tin, cấp mã mới hoặc cho rời bang.', 'Hệ số để trống thì lấy theo vai trò, rồi tới môn phái.'], 'tv', 'Mở Bang'],
    ['Lọc người chơi', 'Theo cấp, lực tay, trang bị, vai trò', ['Mở Bang, bấm Bộ lọc cạnh ô tìm kiếm.', 'Nhập cấp, lực tay từ đến, chọn môn phái, hệ phái, trang bị, mức độ đầu tư, vai trò hoặc tình trạng.', 'Bấm Xem để ra danh sách. Bấm dấu x ở từng thẻ để bỏ điều kiện đó.', 'Kéo xuống cuối, bấm Chép danh sách đang lọc để dán vào nhóm.'], 'tv', 'Mở Bang'],
    ['Form người mới, người cũ', 'Người chơi tự điền, thư ký duyệt', ['Vào Cài đặt, Quản lý bang, chọn bang, mở Form của bang, bấm Chép link form rồi gửi vào nhóm.', 'Người cũ đổi tên, đổi acc, mới quay lại hoặc cập nhật cấp, Zalo cũng bấm link đó, chọn Tôi là người cũ.', 'Cập nhật cấp, môn phái, lực tay, trang bị thì vào thẳng danh sách, xem lại ở Nhật ký. Đổi Zalo vẫn chờ duyệt.', 'Đơn cần duyệt thì chuông báo. Mở Duyệt form, kiểm tra rồi bấm Duyệt.', 'Duyệt xong app thêm vào danh sách bang, Bot nhắn kết quả kèm link xem lương cho người đã kích hoạt Bot.', 'Người rời bang là trả số ngay, người đăng ký sau sẽ được cấp lại số đó. Công và lương cũ vẫn đi theo người cũ.', 'Người cũ vào lại mà số cũ đã có người thì được cấp số dự bị từ 101 đến 120.'], 'formmoi', 'Mở Form người mới'],
    ['Người chơi quên mật khẩu', 'Gửi lại hoặc cấp mã 6 số', ['Mở Bang, bấm vào người đó, bấm Sửa thông tin.', 'Ở mục Mật khẩu xem lương, bấm Chép gửi lại rồi dán vào Zalo của người đó.', 'Nghi bị lộ hoặc có người lấy nhầm tên thì bấm Cấp mã 6 số. Người chơi phải tạo mật khẩu mới, mã này dùng tối đa 5 lần.'], 'tv', 'Mở Bang'],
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
  ['Xem công tuần này ở đâu?', 'Mở trang là thấy phiếu lương gần nhất. Bấm nút Xem công tuần này ở đầu phiếu để xem công tuần đang chạy. Chỉ xem lại được các tuần trong tháng.'],
  ['Bù trừ giữa các hoạt động là gì?', 'Hoạt động nào chi nhiều hơn thu thì các hoạt động còn dư góp bù theo tỷ lệ. Bấm Bù trừ giữa các hoạt động ngay trên Tổng nhận để xem từng khoản.'],
  ['Thiếu công thì làm sao?', 'Chạm tên hoạt động ở mục Điểm danh tuần để xem buổi nào ghi Vắng, rồi nhắn thư ký bang trước khi chốt lương.'],
  ['Kim 1 công tính thế nào?', 'Bấm chữ i cạnh mỗi dòng trong Lương chi tiết. App hiện phép tính bằng số thật của tuần đó.'],
  ['Trả giá trên sàn đấu thế nào?', 'Bấm nút Sàn đấu giá ở đầu phiếu, chọn món, bấm + để tăng giá hoặc gõ thẳng số kim rồi bấm Trả giá. Giá phải chia hết cho bước giá. Đã trả thì không rút lại được.'],
  ['Thắng đấu giá rồi làm gì?', 'Mục Bạn thắng ghi tổng số kim còn phải giao. Giao kim cho Thư ký trong game, Thư ký xác nhận xong thì chuyển thành Đã giao.'],
  ['Quên mật khẩu?', 'Nhắn Thư ký bang để được gửi lại hoặc cấp mã 6 số. Vào bằng mã 6 số thì tạo mật khẩu mới ngay, mã này chỉ dùng được 5 lần.'],
  ['Xem trên máy khác thế nào?', 'Mở link ghim trong nhóm bang, nhập STT rồi nhập mật khẩu của bạn. Máy đó sẽ nhớ cho lần sau.'],
  ['Bang chủ tài trợ, Hoàn kim là gì?', 'Thưởng ghi Bang chủ tài trợ là kim Bang chủ tặng riêng. Hoàn kim là tiền trả lại cho người có đi hoạt động đó, ví dụ Hoàn MB. Không đi thì không có dòng này.']];

/* Câu hỏi nhanh của quản lý: [câu hỏi, trả lời, trang, chữ nút, từ hay gõ khác]. Tìm ngay trên máy, không gọi máy chủ */
const HD_NHANH = [
  ['Có người báo thiếu công, làm sao?', 'Mở Lương, tìm tên người đó rồi chạm vào. Ô xám là chưa có công, chạm để thêm rồi bấm Lưu. App tự tính lại lương, thưởng chia đều và hoàn kim. Tuần đã chốt thì không sửa được.', 'luong', 'Mở Lương', 'bổ sung bù quên chấm sót không có công thêm công'],
  ['Chấm nhầm công, gỡ thế nào?', 'Một người: mở Lương, chạm vào người đó, chạm ô có màu để gỡ rồi bấm Lưu. Cả hoạt động: ở Chấm công, vuốt hoạt động sang trái rồi bấm Xoá.', 'cham', 'Mở Chấm công', 'xoá công sai sửa công bỏ công'],
  ['Vì sao chưa chốt lương được?', 'Tuần chỉ chốt được từ 23h Thứ 7. Bấm Rà soát trước khi chốt để xem mục Cần xử lý, sửa xong rồi chốt.', 'luong', 'Mở Lương', 'không chốt được khoá nút chốt mấy giờ khi nào'],
  ['Chốt lương rồi có sửa được không?', 'Không. Công và lương tuần đã chốt bị khoá. Vì vậy bấm Rà soát và sửa hết trước khi chốt.', 'luong', 'Mở Lương', 'mở khoá huỷ chốt chốt nhầm sửa sau khi chốt'],
  ['Người mua chưa trả kim thì ghi sao?', 'Vẫn nhập khoản thu, để trạng thái Chưa nhận. Khi nhận kim xong, bấm chữ Chưa nhận ở món đó để đổi. Tiền vẫn tính vào tuần đấu giá.', 'luong', 'Mở Lương', 'nợ thiếu kim chưa trả tiền chưa đưa'],
  ['Món đấu giá không ai mua?', 'Trên Sàn đấu: hết giờ không ai trả giá thì cho vào Hàng tồn. Thủ công: để trống người mua, món tự vào Hàng tồn. Bán được lúc nào thì bấm Bán lúc đó.', 'luong', 'Mở Lương', 'ế tồn kho không bán được hàng tồn'],
  ['Trả giá nhầm trên sàn thì xoá thế nào?', 'Người chơi không tự rút được. Thư ký mở món đó ở Sàn đấu, bấm Xoá ở lượt trả nhầm. App ghi lại trong nhật ký.', 'luong', 'Mở Lương', 'sai giá huỷ lượt đặt nhầm bid rút lại'],
  ['Người thắng đấu giá không lấy đồ?', 'Mở Sàn đấu, mục Chờ nhận, bấm Không lấy. Sau đó giao cho người trả giá thứ 2 hoặc cho vào Hàng tồn.', 'luong', 'Mở Lương', 'bùng bỏ không nhận người thứ hai xù'],
  ['Người chơi đổi tên ingame hoặc tên Zalo?', 'Chấm công bình thường, app hỏi lại ở Kiểm tra tên. Muốn sửa ngay thì mở Bang, bấm vào người đó, bấm Sửa thông tin.', 'tv', 'Mở Bang', 'đổi nhân vật tên mới sai tên không nhận ra'],
  ['Hai người chơi chung 1 acc tính sao?', 'Tính 1 công và 1 phần lương. App ghi đủ 2 tên Zalo ở danh sách bang.', 'kiemten', 'Mở Kiểm tra tên', 'dùng chung tài khoản 2 người share'],
  ['Cho một người rời bang?', 'Mở Bang, bấm vào người đó, bấm Sửa thông tin rồi cho rời bang. Số được trả lại ngay cho người mới. Người đã rời còn hiện ở mục Rời bang 30 ngày để cho vào lại, công và lương cũ vẫn còn.', 'tv', 'Mở Bang', 'kick xoá thành viên nghỉ game out đuổi'],
  ['Người chơi xem lương ở đâu?', 'Gửi link của bang vào nhóm Zalo: mở Zalo Bot, bấm Chép lời mời. Người chơi bấm link, nhập STT, tạo mật khẩu một lần là xem được.', 'botzalo', 'Mở Zalo Bot', 'link phiếu lương gửi link xem công đường dẫn'],
  ['Đổi hệ số cho một người hoặc cả vai trò?', 'Một người: mở Bang, bấm vào người đó, bấm Sửa thông tin rồi nhập hệ số, để trống thì lấy theo vai trò. Cả vai trò: vào Cài đặt, Quản lý bang, chọn bang, Cách tính lương.', 'tv', 'Mở Bang', 'hệ số thư ký bang chủ buff nhân lương'],
  ['Kim 1 công tính ra sao?', 'Ở trang Lương, bấm chữ i cạnh Lương phát. App hiện phép tính bằng số thật của tuần.', 'luong', 'Mở Lương', 'công thức cách tính lương giá trị một công'],
  ['Nhập khoản chi cho BHTA, Lục Đại?', 'Mở Lương, mục Thu Chi, bấm + Khoản chi, chọn BHTA hoặc Lục Đại. Khoản không thuộc hoạt động nào thì chọn Mục khác và ghi lý do. Chưa có hoạt động thì bấm + Thêm hoạt động.', 'luong', 'Mở Lương', 'chi bhta luc dai muc khac danh giai khong diem danh'],
  ['Chia tiền Lục Đại, BHTA cho người đánh giải?', 'Nhập khoản thu ở hoạt động đó, phần người chơi tự tách ra chờ chia. Sang mục Thưởng, bấm Chia, chọn Theo team, đặt tỷ lệ rồi chọn người từng team.', 'luong', 'Mở Lương', 'giải thưởng người chơi chờ chia'],
  ['Chuông báo gì, sao chỉ thấy một bang?', 'Chuông báo việc còn thiếu của bang đang chọn. Muốn xem bang kia thì đổi bang ở góc trên bên trái.', 'viec', 'Mở Việc cần làm', 'thông báo cảnh báo số đỏ'],
  ['Lỡ xoá nhầm, sửa nhầm thì lấy lại sao?', 'Chủ hệ thống vào Cài đặt, Sao lưu mỗi đêm, chọn đêm cần lấy lại rồi bấm Khôi phục. App cho xem trước sẽ đổi những gì, thứ thêm vào sau đêm đó vẫn giữ nguyên.', 'saoluu', 'Mở Sao lưu', 'khôi phục backup phục hồi mất dữ liệu hoàn tác'],
  ['Xem ai đã sửa gì?', 'Chủ hệ thống vào Cài đặt, Nhật ký thao tác, hoặc xem riêng từng bang ở Quản lý bang.', 'nhatky', 'Mở Nhật ký', 'lịch sử ai làm log thay đổi'],
  ['Dán danh sách mà nhiều dòng không khớp?', 'Xem Thứ tự tên chấm công có đúng cách bang ghi trên Discord không: Cài đặt, Quản lý bang, chọn bang, mục Chấm công. Dòng còn lạ thì chọn ở Kiểm tra tên.', 'bangct', 'Mở Quản lý bang', 'không nhận tên sai thứ tự lỗi dán discord'],
  ['Tôi muốn đổi mật khẩu đăng nhập?', 'Vào Cài đặt, bấm Đổi mật khẩu.', 'caidat', 'Mở Cài đặt', 'pass tài khoản admin quản lý']];
const HD_NHANH2 = [
  ['Phát nhầm người, bỏ đánh dấu sao?', 'Mở Lương, vào mục Phát, chạm lại vào ô của người đó để bỏ dấu đã phát. Lưu ngay, không phải bấm thêm.', 'luong', 'Mở Lương', 'trả lương nhầm người tick nhầm bỏ tick đã phát'],
  ['Lấy link gửi cho người chơi ở đâu?', 'Vào Cài đặt, Link của bang. Có đủ link đăng ký mới, xem lương, đấu giá và trang quản trị, bấm Chép link hoặc Chép kèm lời nhắn rồi dán vào nhóm Zalo.', 'linkbang', 'Mở Link của bang', 'link dang ky xem luong dau gia chep sao chep gui nhom'],
  ['Chấm bù sau khi đã nhập kim?', 'Cứ chấm bù khi tuần chưa chốt. App tự tính lại lương, thưởng chia đều và hoàn kim theo công mới, không phải nhập lại. Thưởng Riêng, BHTA, Lục Đại do bạn tự chọn người nên không tự đổi.', 'cham', 'Mở Chấm công', 'chia lại tính lại tự động công bù nhập rồi thu chi thưởng'],
  ['Hoàn kim cho người đi mà hoạt động không có thu?', 'Mở Lương, mục Thưởng, bấm + Thêm thưởng hoặc hoàn kim, chọn Hoàn kim. Chọn hoạt động, số kim mỗi người, và Có đi nhưng không có thu vào. Đặt một lần, các tuần sau app tự tính.', 'luong', 'Mở Lương', 'hoàn mb mạn bắc trả lại kim'],
  ['Bang chủ bỏ tiền túi thưởng thì nhập sao?', 'Ở mục Thưởng, khi chia thì đánh dấu Bang chủ tài trợ. Khoản này không trừ lương và không hoàn lại.', 'luong', 'Mở Lương', 'tài trợ tiền túi tặng kim bang chủ'],
  ['Bang chủ ứng trước tiền đăng ký?', 'Mở Lương, mục Thu Chi, bấm + Khoản chi, nhập số kim rồi đánh dấu Bang chủ đã ứng. Quỹ bang trả lại phần này cho Bang chủ.', 'luong', 'Mở Lương', 'ứng tiền đăng ký pld vtt hoàn cho bang chủ'],
  ['Đặt ai là Bang chủ?', 'Chủ hệ thống mở Bang, bấm vào người đó, bấm Sửa thông tin rồi đặt Bang chủ. Người này thấy thêm Phần của Bang chủ ở trang Lương.', 'tv', 'Mở Bang', 'vai trò bang chủ phần của bang chủ']];
HD_NHANH.push(...HD_NHANH2);
const HD_GOI = ['Thiếu công', 'Chưa chốt được lương', 'Người mua chưa trả kim', 'Quên mật khẩu', 'Trả giá nhầm', 'Đổi tên'];
/* Chữ viết tắt và chữ đệm hay gặp khi gõ nhanh */
const HD_TAT = { ko: 'khong', k: 'khong', hok: 'khong', mk: 'mat khau', pass: 'mat khau', dg: 'dau gia', tv: 'thanh vien', ng: 'nguoi', nc: 'nguoi choi', dc: 'duoc', dk: 'duoc', tk: 'tai khoan', acc: 'tai khoan', xoa: 'xoa', del: 'xoa', bot: 'bot zalo', tien: 'kim', kick: 'roi bang', out: 'roi bang', lich: 'lich', bid: 'tra gia', sua: 'sua' };
const HD_DEM = new Set('lam sao the nao cach de thi la co khong duoc cho toi minh muon can bi va cua o dau gi a nhi vay ay nay khi hay voi mot nhu phai roi nhung cac may ta bao nhieu tai vi trong ra vao cai the'.split(' '));
let hdKho = null;
const hdChu = t => boDau(t).split(/[^a-z0-9]+/).filter(Boolean);
/** Mỗi mục có 3 bậc chữ: tên và từ khoá (nặng nhất), tóm tắt, nội dung */
function hdKhoCo() {
  if (hdKho) return hdKho;
  const ds = HD_NHANH.map(m => ({ n: m, a: [m[0], m[4]], b: '', c: m[1] })).concat(Object.values(HD).flatMap(v => v[1]).map(m => ({ m, a: [m[0]], b: m[1], c: m[2].join(' ') })));
  ds.forEach(d => { d.A = new Set(hdChu(d.a.join(' '))); d.B = new Set(hdChu(d.b)); d.C = new Set(hdChu(d.c)); d.cum = ' ' + hdChu(d.a.join(' . ') + ' ' + d.b).join(' ') + ' '; });
  const n = {}; ds.forEach(d => new Set([...d.A, ...d.B, ...d.C]).forEach(w => { n[w] = (n[w] || 0) + 1; }));
  return hdKho = { ds, nang: w => Math.log(1 + ds.length / (n[w] || 1)) };
}
function hdTim(q) {
  const K = hdKhoCo(), goc = hdChu(q).flatMap(w => (HD_TAT[w] || w).split(' ')), tu = [...new Set(goc.filter(w => !HD_DEM.has(w) && !/^\d$/.test(w)))]; if (!tu.length) return [];
  const co1 = (s, w) => s.has(w) || (w.length > 2 && [...s].some(x => x.startsWith(w))), tong = tu.reduce((a, w) => a + K.nang(w), 0);
  return K.ds.map(d => {
    let diem = 0, phu = 0; tu.forEach(w => { const h1 = co1(d.A, w) ? 3 : co1(d.B, w) ? 2 : co1(d.C, w) ? 1 : 0; if (h1) { phu += K.nang(w); diem += h1 * K.nang(w); } });
    for (let i = 1; i < goc.length; i++) if (d.cum.includes(' ' + goc[i - 1] + ' ' + goc[i] + ' ')) diem += 1.5;
    return { d, diem: diem * (phu / tong), phu: phu / tong };
  }).filter(x => x.phu >= .5 && x.diem > 2).sort((a, b) => b.diem - a.diem).filter((x, i, l) => x.diem >= l[0].diem * .35).slice(0, 5).map(x => x.d);
}
const hdNut = (t, chu2) => t && t !== S.t && MH[t] && co(MH[t][1]) && h`<a class="btn nhat wide mt14" href="#${t}">${chu2}</a>`;
const hdMucNhanh = (m, mo) => h`<details class="xo" ${mo ? new Raw('open') : ''}><summary><span>${m[0]}</span></summary><p class="tg-tl">${m[1]}</p>${hdNut(m[2], m[3])}</details>`;
const hdKq = q => { const ds = hdTim(q); return ds.length ? h`${ds.map((d, i) => d.n ? hdMucNhanh(d.n, !i) : hdMuc(d.m, !i))}` : h`<p class="sub tg-trong">Chưa có hướng dẫn cho câu này. Thử gõ ngắn hơn, ví dụ “chốt lương”.</p>`; };
const hdO = goi => h`<div class="tg-o"><label class="timo">${svgTim}<input id="tgq" type="search" enterkeyhint="search" autocomplete="off" placeholder="Gõ điều cần hỏi" aria-label="Gõ điều cần hỏi">${nutXoa}</label></div>${goi && h`<div class="tg-goi">${HD_GOI.map(g => h`<button type="button" data-a="hdGoi" data-v="${g}">${g}</button>`)}</div>`}<div id="tgkq" class="tg-ds" aria-live="polite" hidden></div>`;
/** Gõ tới đâu hiện tới đó; xoá hết chữ thì trở lại danh sách ban đầu */
function hdGo() {
  const q = $('#tgq').value.trim(), k = $('#tgkq'), hien = hdChu(q).join('').length > 1; k.hidden = !hien; k.innerHTML = hien ? out(hdKq(q)) : '';
  const c = $('#tgcon'), g = $('.tg-goi'); if (c) c.hidden = hien; if (g) g.hidden = hien;
}
const hdGan = () => { const e = $('#tgq'); if (e) e.oninput = hdGo; };
const hdGoi = v => { $('#tgq').value = v; hdGo(); };

const hdTrang = () => S.me ? S.t : 'canhan', hdNhoXem = () => { try { return JSON.parse(nho.doc('vl_hdx') || '{}'); } catch { return {}; } };
const hdXong = (t, het) => { const o = hdNhoXem(); o[t] = 1; if (het) o.het = 1; nho.ghi('vl_hdx', JSON.stringify(o), true); };
const hdBuocCo = t => (HD_BUOC[t] || []).map(b => { const e = [...document.querySelectorAll(b[0])].find(x => x.offsetWidth); return e && [b[3] && e.closest(b[3]) || e, b[1], b[2]]; }).filter(Boolean);
const hdDon = () => document.querySelectorAll('.den,.chan,.chi').forEach(e => e.remove());
/** Tự hiện một lần cho mỗi trang; bấm Bỏ qua thì không tự hiện ở trang nào nữa */
function hdTuDong(t) { const o = hdNhoXem(); if (o.het || o[t] || document.querySelector('dialog[open]') || $('.chi')) return; if (t === 'cham' && nho.doc('vl_hd')) return; if (hdBuocCo(t).length > 1) chiDan(0); }
function chiDan(i = 0) {
  hdDon(); const t = hdTrang(), ds = hdBuocCo(t); if (i >= ds.length) { hdXong(t); return; }
  const [e, ten, noi] = ds[i]; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), k = 6, tren = r.top - 24 > innerHeight - r.bottom, cuoi = i + 1 === ds.length;
  document.body.insertAdjacentHTML('beforeend', out(h`<div class="chan"></div><div class="den" style="left:${Math.max(4, r.left - k)}px;top:${r.top - k}px;width:${Math.min(innerWidth - 8, r.width + 2 * k)}px;height:${r.height + 2 * k}px"></div><section class="chi ${$('.smon') ? 'giay' : ''}" role="dialog" aria-label="Chỉ dẫn, bước ${i + 1} trên ${ds.length}"><div class="chi-cham" aria-hidden="true">${ds.map((_, n) => h`<i class="${n === i ? 'on' : n < i ? 'qua' : ''}"></i>`)}<span>${i + 1}/${ds.length}</span></div><h2>${ten}</h2><p>${noi}</p><div><button class="btn chu" data-a="${i ? 'chiTiep' : 'chiDong'}" data-v="${i - 1}">${i ? 'Quay lại' : 'Bỏ qua'}</button><button class="btn main" data-a="chiTiep" data-v="${i + 1}">${cuoi ? 'Xong' : 'Tiếp'}</button></div></section>`));
  const c = $('.chi'), cao = c.offsetHeight, y = tren ? r.top - k - 16 - cao : r.bottom + k + 16; c.style.top = Math.max(12, Math.min(innerHeight - cao - 12, y)) + 'px'; $('.chi .main').focus({ preventScroll: true });
}
function chiDongDo() { hdXong(hdTrang(), true); hdDon(); }
/* ----- nút dấu hỏi ----- */
const hdMuc = (m, mo) => h`<details class="xo" ${mo === true ? new Raw('open') : ''}><summary><span>${m[0]}<span class="sub" style="font-weight:400">${m[1]}</span></span></summary><ol>${m[2].map(b => h`<li>${b}</li>`)}</ol>${hdNut(m[3], m[4])}</details>`;
const hdXemNut = t => HD_BUOC[t] && h`<button class="btn main wide" type="button" data-a="chiLai">Hướng dẫn chi tiết hệ thống</button>`;
function troGiup() {
  if (S.me) {
    const t = S.t, ds = Object.values(HD).flatMap(v => v[1]).filter(m => m[3] === t).slice(0, 6);
    tam('Trợ giúp', MH[t] ? MH[t][0] : '', h`${hdO()}<div id="tgcon" class="tg-ds">${hdXemNut(t)}${ds.map(m => hdMuc(m))}<a class="btn wide" href="#huongdan">Mở Trung tâm trợ giúp</a></div>`); hdGan();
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
  return ['Gõ câu hỏi, app chỉ cách làm.', h`${hdO(true)}<div id="tgcon" class="tg-ds"><h2 class="cdh">Hướng dẫn theo vai trò</h2>${seg(Object.keys(HD).map(k => [k, HD[k][0]]), v, 'vt', 'Vai trò')}${HD[v][1].map(m => hdMuc(m))}<h2 class="cdh">Câu hỏi hay gặp</h2>${HD_NHANH.map(m => hdMucNhanh(m))}<p class="sub">Ở mỗi trang, bấm dấu ? góc trên rồi chọn Hướng dẫn chi tiết hệ thống để được chỉ từng nút.</p></div>`, false, hdGan];
}
