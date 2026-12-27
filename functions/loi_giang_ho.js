// Loi mo dau kieu kiem hiep cho 3 tin Zalo. Cau viet san, khong goi AI, khong doc them du lieu.
// Muc theo so buoi da di / so buoi bang da cham: DU 100%, KHA tu 60%, IT duoi 60%, KHONG chua di buoi nao, NGHI dang xin nghi.
// Moi cau chon theo STT + tuan: 2 tuan lien nhau cua cung mot nguoi khong trung cau, xem thu va gui that ra cung mot cau.
// {ten} ten ingame, {x}/{y} so buoi bang chu thuong, {X}/{Y} viet hoa dau cau.
'use strict';
const LOI = {
  CONG4: {
    DU: [
      '⚔️ Ba ngày {y} trận, trận nào cũng thấy bóng {ten}.\nKiếm chưa vào vỏ, danh đã vang khắp bổn bang. Bội phục! 🔥',
      '🥁 Trống trận vừa điểm, {ten} đã đứng đầu hàng.\n{Y} trận đủ cả {y}, phong thái bậc cao thủ là đây. 👑',
      '🐎 Gió sớm chưa tan, vó ngựa {ten} đã tới.\nBa ngày không lỡ một trận, bổn bang xin nâng chén kính đại hiệp. 🍶',
      '🥁 Đầu tuần {y} hồi trống, {ten} đáp đủ {y} lần.\nLời hứa nặng tựa Thái Sơn, người như đại hiệp thật đáng nể. ⛰️',
      '🗡️ Người chưa tới, kiếm khí đã tới. {ten} góp mặt trọn {y} trận.\nNửa tuần còn lại, bổn bang vững dạ vì có đại hiệp. 🏯'
    ],
    KHA: [
      '🔥 {Y} trận góp mặt {x}, đường kiếm của {ten} vẫn còn nóng.\nNửa tuần phía trước, bổn bang chờ đại hiệp tái xuất. ⚔️',
      '🗡️ {X} lần xuất thủ, lần nào cũng ra dáng cao nhân.\n{ten} giữ vững nhịp này, cuối tuần ắt lập đại công. 🏆',
      '🐎 Đường xa mới biết sức ngựa. {ten} đã qua {x} trận, khí thế chưa vơi.\nPhía trước còn dài, hẹn đại hiệp cùng phi ngựa. 🌄',
      '🚩 Cờ bang phấp phới, dưới cờ {x} lần có {ten}.\nThêm vài trận nữa, sổ công ắt rạng danh đại hiệp. 📜',
      '🍶 Rượu mới nửa vò, trận mới nửa tuần, {ten} đã góp {x} phần công.\nNửa vò còn lại, để dành uống mừng cùng đại hiệp. 🏮'
    ],
    IT: [
      '🍃 Giang hồ mấy bận gió nổi, mới thấy {ten} {x} lần xuất thủ.\nHẳn đại hiệp đang dưỡng kiếm. Kiếm dưỡng càng lâu, xuất vỏ càng kinh người. 🗡️',
      '🐉 Cao thủ không cần ra tay nhiều, nhưng bổn bang vẫn nhớ {ten}.\nTuần còn dài, mong sớm được kề vai cùng đại hiệp. 🤝',
      '🐎 {X} trận đã qua, dấu ngựa của {ten} vẫn còn trên cát.\nTrận tới trống vang, chỗ của đại hiệp bổn bang vẫn giữ. 🥁',
      '☁️ Mây tụ rồi tan, người đi rồi lại. {ten} đã góp {x} phần công.\nNửa tuần sau, bổn bang lại ngóng tin đại hiệp. 🕊️',
      '👣 Đường xa bắt đầu từ một bước, {ten} đã bước {x} bước.\nPhía trước có huynh đệ chờ, mời đại hiệp đi tiếp. 🤝'
    ],
    KHONG: [
      '🍵 Trà đã pha, ghế vẫn để trống, chỉ thiếu một người là {ten}.\nViệc nhà xong xuôi, mời đại hiệp về bang uống chén trà nóng. 🏮',
      '🌙 Bến cũ thuyền neo, trăng lên mấy độ, chưa thấy {ten} qua sông.\nNửa tuần còn dài, bổn bang vẫn để đèn chờ. 🏮',
      '🗡️ Kiếm của {ten} còn treo trên vách, ánh thép chưa hề phai.\nKhi nào rảnh rang, mời đại hiệp rút kiếm cùng huynh đệ. 🤝',
      '🍃 Hỏi gió, gió bảo {ten} đang ngao du sơn thủy.\nNgắm đủ non xanh nước biếc, nhớ ghé về bổn bang. ⛰️',
      '🐎 Ngựa đã thắng yên, cương đã buộc sẵn, chỉ đợi {ten} lên đường.\nTrận tới, mong được thấy bóng đại hiệp. ⚔️'
    ]
  },
  CONG7: {
    DU: [
      '🏆 {Y} trận, không vắng một trận.\nNgười giữ chữ tín trong giang hồ xưa nay hiếm, bổn bang may mắn có {ten}. 🙏',
      '🌬️ Bảy ngày sương gió, {y} trận vẹn toàn.\nBảng công tuần này, tên {ten} xin được khắc ở hàng đầu. 📜',
      '⚔️ Trận mở màn có {ten}, trận hạ màn vẫn có {ten}.\n{Y} trận một lòng, bổn bang cúi đầu bái phục. 🙇',
      '⛰️ Núi cao không ngại, đường xa không nề, {ten} đi trọn {y} trận.\nCó đại hiệp trấn giữ, cờ bang ngày càng cao. 🚩',
      '👑 Danh không cần xưng, công đã tự nói: {y} trận đủ cả {y}.\nBổn bang rót rượu quý, kính {ten} một chén. 🍶'
    ],
    KHA: [
      '🤝 {X} phen kề vai, gió sương không lùi bước.\nBổn bang vững như núi, có một phần công của {ten}. ⛰️',
      '🥁 Tuần qua {y} hồi trống trận, {x} lần có tiếng kiếm của {ten}.\nCông này bổn bang ghi lòng, tuần sau lại hẹn chiến trường. ⚔️',
      '🔥 {X} trận đi qua, áo còn vương bụi, mắt vẫn sáng ngời.\n{ten} đã vượt quá nửa chặng đường, tuần sau ta cùng đi cho trọn. 🐎',
      '🌊 Sát cánh {x} trận, tình nghĩa đã sâu tựa biển.\nCảm tạ {ten} đã cùng bổn bang giữ vững ngọn cờ. 🚩',
      '🐉 Cao thủ đi qua ắt để lại dấu. Tuần này {ten} để lại {x} dấu son.\nTuần sau, bổn bang chờ thêm vài nét bút nữa. 🖌️'
    ],
    IT: [
      '🗡️ {X} lần xuất thủ, {x} lần nghĩa khí, bổn bang đều ghi vào sổ.\nTuần sau trống trận lại vang, mong được thấy bóng cờ {ten}. 🚩',
      '🍃 Giang hồ rộng lớn, ai cũng có việc riêng. {ten} vẫn ghé {x} trận, bổn bang trân quý.\nTuần mới, mong duyên hội ngộ dày hơn. 🍶',
      '🌊 Sông có khúc, người có lúc. Tuần này {ten} góp {x} phần công.\nTuần sau trời quang mây tạnh, lại cùng nhau xông trận. ⚔️',
      '🐅 Hổ ngồi vẫn là hổ. {ten} ra tay {x} lần cũng đủ để huynh đệ nhớ.\nTuần tới, mời đại hiệp xuống núi thường hơn. ⛰️',
      '🔥 Ngọn lửa nhỏ vẫn ấm một góc trời. {X} trận của {ten}, bổn bang không quên.\nTuần sau cùng nhóm lửa lớn hơn nhé đại hiệp. 🏮'
    ],
    KHONG: [
      '🍃 Tuần này gió lặng, chưa thấy {ten} ghé sơn trang.\nCổng bang vẫn mở, tuần sau mời đại hiệp về hội ngộ. 🏯',
      '🍶 Chén rượu rót sẵn cho {ten}, qua một tuần vẫn còn thơm.\nTuần mới, mong được cùng đại hiệp cạn chén. 🏮',
      '🐉 Bậc cao nhân ẩn mình, bổn bang nào dám trách.\nChỉ mong tuần sau, {ten} vì huynh đệ mà xuất sơn một chuyến. ⛰️',
      '🌙 Trăng tròn rồi khuyết, người đi rồi về.\nBổn bang tin tuần tới sẽ lại nghe tiếng vó ngựa của {ten}. 🐎',
      '📜 Sổ công tuần này, dòng của {ten} còn để trắng.\nTrang mới đã mở, mời đại hiệp hạ bút. 🖌️'
    ]
  },
  LUONG: {
    DU: [
      '📜 Công lao đã khắc vào bia, kim lượng nay trao tận tay.\nMột tuần chinh chiến trọn vẹn, đại hiệp nhận phần này không thẹn với ai. ⚔️',
      '🏯 Ngân khố mở cửa, người đầu tiên được xướng tên là bậc đại công.\nĐi trọn từng trận, phần thưởng này vô cùng xứng đáng. 🏆',
      '💰 Mồ hôi rơi nơi chiến địa, nay hóa thành kim trong túi gấm.\nBổn bang đa tạ đại hiệp một tuần không vắng trận nào. 🙏',
      '⛰️ Có công ắt có thưởng, luật của bổn bang nghiêm như núi.\nNgười đi đủ mọi trận, xin nhận phần của mình. 🎁',
      '🗡️ Kiếm về vỏ, ngựa về chuồng, kim về tay người có công.\nTuần này nghỉ ngơi cho khỏe, tuần sau lại cùng tung hoành. 🐎'
    ],
    KHA: [
      '📜 Luận công ban thưởng, bổn bang không quên người có công.\nMời đại hiệp mở túi gấm, nhận kim tuần này. 🎁',
      '🐎 Tiêu cục vừa tới, trao tận tay đại hiệp một túi kim.\nTừng đồng trong đó đều đổi bằng nghĩa khí nơi chiến trường. 💰',
      '⚔️ Trận mạc tạm yên, đã tới giờ chia kim.\nCảm tạ đại hiệp một tuần sát cánh cùng bổn bang. 🙏',
      '📜 Bang có kỷ cương, công có sổ sách, thưởng có phần người.\nPhần của đại hiệp đây, xin nhận lấy. 💰',
      '🏮 Đêm nay ngân khố sáng đèn, bổn bang luận công đãi khách quý.\nChút kim lượng này, kính trao đại hiệp. 🎁'
    ],
    IT: [
      '💰 Kim không nhiều, nghĩa không nhẹ.\nChút lộ phí gửi đại hiệp, hẹn tuần sau cùng nhau lập công lớn. ⚔️',
      '🌊 Suối nhỏ góp mãi cũng thành sông.\nPhần kim tuần này gửi đại hiệp, tuần sau mong dòng nước đầy hơn. ⛵',
      '💰 Một phần công, một phần kim, bổn bang không để ai thiệt.\nTuần tới đại hiệp ghé nhiều hơn, túi gấm ắt nặng hơn. 🎁',
      '🍶 Chút kim này đủ mua vò rượu ngon, nhấp cho ấm bụng.\nTuần sau trống trận vang lên, mời đại hiệp trở lại. 🥁',
      '🎁 Của ít lòng nhiều, bổn bang gửi đại hiệp phần đã góp.\nĐường giang hồ còn dài, hẹn gặp ở trận tới. 🐎'
    ],
    KHONG: [
      '📜 Sổ lương đã khép, tuần này túi gấm còn nhẹ.\nBổn bang vẫn giữ chỗ, hẹn đại hiệp lập công tuần sau. ⚔️',
      '🏯 Ngân khố đã chia xong, phần của đại hiệp xin hẹn lại tuần tới.\nTrống trận sắp vang, mong được gặp đại hiệp. 🥁',
      '🔥 Túi gấm chưa đầy, chí lớn chưa cạn.\nTuần mới đã sang, mời đại hiệp cùng huynh đệ lên đường. 🐎',
      '⛵ Tuần này gió chưa thuận buồm, kim chưa về bến.\nTuần sau đổi gió, bổn bang chờ tin vui của đại hiệp. 🕊️',
      '🐉 Bậc trượng nghĩa không nặng chuyện kim ngân, nhưng bổn bang vẫn mong trao tận tay.\nHẹn đại hiệp ở trận tới. 🍶'
    ]
  },
  // Trang Luong cua toi khi tuan dang chay: xem duoc bat cu ngay nao nen khong nhac "nua tuan" hay "ca tuan"
  TRANG: {
    DU: [
      '⚔️ Trận nào có trống, trận ấy có {ten}.\nChưa lỡ một hồi nào, phong thái cao thủ là đây. 👑',
      '🐎 Vó ngựa {ten} đi tới đâu, cờ bang bay tới đó.\nĐã qua {x} trận vẹn toàn, bổn bang xin bái phục. 🚩',
      '🗡️ {X} lần trống điểm, {x} lần kiếm tuốt khỏi vỏ.\nĐại hiệp {ten} giữ lời như đinh đóng cột. ⛰️',
      '🏯 Có {ten} trấn giữ, sơn môn vững tựa bàn thạch.\nBổn bang rót sẵn chén rượu, chờ đại hiệp cạn cùng. 🍶',
      '🔥 Kiếm khí của {ten} còn chưa nguội từ trận trước.\nTrận tới, bổn bang lại trông vào đại hiệp. ⚔️'
    ],
    KHA: [
      '🚩 Dưới cờ bổn bang, {x} trận có bóng {ten}.\nThêm vài trận nữa, danh đại hiệp ắt vang xa. 🏆',
      '🐉 {ten} ra tay {x} lần, lần nào cũng đáng ghi sổ.\nTrống trận sắp vang, mời đại hiệp giữ vững nhịp này. 🥁',
      '🌊 Sóng trước vừa yên, sóng sau đã dậy.\n{ten} đã góp {x} phần công, phía trước còn chờ đại hiệp. ⛵',
      '🍶 {X} trận kề vai, rượu đã thấm tình huynh đệ.\nHẹn {ten} ở trận tới, ta lại cùng tung hoành. 🐎',
      '⛰️ Đường lên đỉnh đã qua quá nửa, {ten} chớ dừng chân.\nBổn bang vẫn sánh bước cùng đại hiệp. 🤝'
    ],
    IT: [
      '🍃 {ten} mới xuất thủ {x} lần, hẳn đang giấu tuyệt chiêu.\nTrận tới, mong được thấy đại hiệp thi triển. 🗡️',
      '🌙 Trăng còn sáng, đường còn dài, sổ công còn nhiều trang trống.\nMời {ten} cùng bổn bang viết tiếp. 🖌️',
      '🐅 Mãnh hổ thong thả xuống núi, {ten} đã qua {x} trận.\nBổn bang chờ nghe tiếng gầm của đại hiệp. ⛰️',
      '🏮 Đèn sơn môn vẫn thắp, chỗ của {ten} vẫn còn đó.\nTrống trận vang lên, mời đại hiệp về cùng huynh đệ. 🥁',
      '🕊️ {X} phần công của {ten}, bổn bang đã ghi vào sổ.\nRảnh rang thêm chút, mời đại hiệp ghé thêm vài trận. 🍵'
    ],
    KHONG: [
      '🍵 Trà mới pha còn nóng, chỉ thiếu {ten} là đủ mâm.\nTrận tới, mời đại hiệp ghé qua một chuyến. 🏮',
      '🗡️ Kiếm báu nằm lâu cũng nhớ chủ.\n{ten} khi nào rảnh, mời rút kiếm cùng huynh đệ. 🤝',
      '🐎 Tuấn mã của {ten} đã ăn no, đang gõ móng ngoài sân.\nChỉ chờ đại hiệp lên yên xuất trận. ⚔️',
      '📜 Sổ công đã mở, trang của {ten} giấy còn thơm.\nMời đại hiệp đặt nét bút đầu tiên. 🖌️',
      '🌙 Cao nhân thường xuất hiện sau cùng.\nBổn bang tin {ten} sắp hạ sơn. ⛰️'
    ]
  },
  NGHI: [
    '🗡️ Nghe tin {ten} tạm gác kiếm, bổn bang xin giữ chỗ.\nĐại hiệp cứ an lòng lo việc, khi về vẫn còn huynh đệ. 🏯',
    '🚩 {ten} tạm rời giang hồ ít hôm, cờ bang vẫn có tên đại hiệp.\nViệc xong thong thả trở lại, rượu vẫn còn ấm. 🍶',
    '🍃 Đường ai cũng có lúc cần nghỉ chân, {ten} cứ thong dong.\nNgày tái ngộ, bổn bang mở cổng nghênh đón. 🏮'
  ],
  CHUNG: ['🕊️ Gió giang hồ vừa đưa tin tới, mời {ten} xem qua sổ công.\nBổn bang chúc đại hiệp kiếm sắc, ngựa khỏe, lòng an. ⚔️']
};
const SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
/** So buoi bang chu, 0 den 99 */
function chu(n) {
  n = Math.round(Number(n) || 0); if (n < 10) return SO[Math.max(0, n)]; if (n > 99) return String(n);
  const c = Math.floor(n / 10), d = n % 10; return (c === 1 ? 'mười' : SO[c] + ' mươi') + (d ? ' ' + (d === 5 ? 'lăm' : d === 1 && c > 1 ? 'mốt' : SO[d]) : '');
}
const hoa = s => s.charAt(0).toUpperCase() + s.slice(1);
function muc(x, y) { return !y ? '' : !x ? 'KHONG' : x >= y ? 'DU' : x / y >= .6 ? 'KHA' : 'IT'; }
/** o: { kind, ten, stt, start (thu 2 cua tuan), x, y, nghi, kim, ngau } ngau (0-1): lay cau ngau nhien, dung cho trang web; tin Zalo khong truyen */
function loi(o) {
  let m = muc(o.x, o.y), ds;
  if (o.kind === 'LUONG') { m = !(Number(o.kim) > 0) ? 'KHONG' : m === 'DU' || m === 'KHA' ? m : 'IT'; ds = LOI.LUONG[m]; }
  else ds = !m ? LOI.CHUNG : o.nghi && m !== 'DU' ? LOI.NGHI : LOI[o.kind][m];
  const tuan = o.ngau != null ? Math.floor(o.ngau * ds.length) - Number(o.stt) % ds.length + ds.length : Math.round(Date.parse(o.start) / 6048e5), v = { ten: String(o.ten), x: chu(o.x), y: chu(o.y) }; v.X = hoa(v.x); v.Y = hoa(v.y);
  return ds[(Number(o.stt) + tuan) % ds.length].replace(/\{(ten|x|y|X|Y)\}/g, (a, k) => v[k]);
}
module.exports = { LOI, chu, muc, loi };
