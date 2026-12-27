/* Kiểm tra tên: mỗi dòng Discord chưa chắc là ai thành một câu hỏi, thư ký bấm câu trả lời. Máy chủ: nhan_dien.js, kiem_ten.js.
   Nạp trước app1.js nên chỉ khai báo. Kiểu dáng .kt ở form.css. */
let KTL = [];
const haiZalo = z => String(z || '').split('/').map(s => s.trim()).filter(Boolean), tagChung = z => haiZalo(z).length > 1 && h`<em class="tvt chung">Chung acc</em>`, zaloRa = z => haiZalo(z).join(' / ');
const ktNguoi = p => p.stt + '. ' + p.ten + (p.zalo ? ', Zalo ' + zaloRa(p.zalo) : ''), ktCu = p => h`${p.ten}${p.zalo && ', Zalo ' + zaloRa(p.zalo)}<br>STT ${p.so}, ${p.roi ? 'rời bang ' + ngan(p.roi) : 'đã rời bang'}`;
/** Nội dung một câu hỏi: { t: tiêu đề, d: các dòng đối chiếu, l: giải thích, n: [[việc, chữ, stt]] } */
function ktCau(k) {
  const p = k.ung[0], c = k.cu, chu = k.chu && !k.chu.roi ? k.chu : null, n = k.ung.length, ds = k.ung.map((x, i) => [i ? '' : 'Danh sách', ktNguoi(x)]), moi = ['MOI', 'Không, đây là người mới'];
  if (k.loai === 'CHUNG') { const co2 = haiZalo(p.zalo).length > 1; return { t: co2 ? 'Thêm người chung acc?' : '2 người chung 1 acc?', d: ds, l: (k.so != null ? 'Cùng STT, cùng' : 'Cùng') + ' tên ingame, nhưng Zalo khác.', n: [['CHUNG', 'Đúng, chung acc', p.stt], !co2 && ['DOI_ZALO', 'Người này đổi tên Zalo', p.stt], ['HO', k.zalo + (k.logs.length > 1 ? ' chỉ đánh hộ' : ' chỉ đánh hộ hôm đó')]] }; }
  if (k.loai === 'DOI_TEN') return { la: k.ok, t: 'Đổi tên ingame?', d: ds, l: k.ok ? 'Đúng STT, đúng Zalo, chỉ khác tên ingame.' : 'Đúng STT, nhưng tên lạ và không ghi Zalo.', n: [['DOI_TEN', 'Đúng, đổi sang tên mới', p.stt], k.ok ? ['KHONG_PHAI', 'Không phải, là người khác'] : moi] };
  if (k.loai === 'NGUOI_CU' && c) return { t: 'Người cũ quay lại?', d: [['Người cũ', ktCu(c)]], l: 'Giống một người đã rời bang. Chọn đúng thì công và lương cũ vẫn theo họ.', n: [['QUAY_LAI', 'Đúng, người cũ quay lại', '', c.stt], moi] };
  if (k.loai === 'STT_CU' && c && p) return { t: 'Dùng lại STT cũ?', d: [['STT ' + k.so + ' là', p.ten + (p.zalo ? ', Zalo ' + zaloRa(p.zalo) : '')], ['Người cũ', ktCu(c)]], l: 'STT ' + k.so + ' đã cấp cho ' + p.ten + '. ' + c.ten + (c.so === k.so ? ' là chủ cũ của số này.' : ' là người đã rời bang.'), n: [['QUAY_LAI', 'Là ' + c.ten + (c.stt > 1000 ? ', cấp STT mới' : ', cho vào lại'), '', c.stt], ['LA', 'Là ' + p.ten + ', ghi sai tên', p.stt]] };
  if (k.loai === 'DOI_STT' && p) return { t: 'Đổi số STT?', d: chu ? [...ds, ['', ktNguoi(chu)]] : ds, l: chu ? 'Tên của ' + p.ten + ', nhưng STT ' + k.so + ' là của ' + chu.ten + '.' : 'Đúng tên, nhưng khác STT.', n: [['LA', 'Vẫn là STT ' + p.stt + ', ghi sai số', p.stt], ['DOI_STT', chu ? 'Đổi chỗ 2 STT cho nhau' : 'Đổi ' + p.ten + ' sang STT ' + k.so, p.stt], chu && ['LA', 'Là ' + chu.ten + ', ghi sai tên', chu.stt]] };
  if (k.loai === 'HAI' && n > 1) return { t: 'Là ai trong 2 người?', d: ds, l: 'STT và Zalo là của ' + p.ten + ', tên ingame là của ' + k.ung[1].ten + '.', n: k.ung.map(x => ['LA', 'Là ' + x.stt + '. ' + x.ten, x.stt]) };
  if (k.loai === 'TRUNG_TEN' && n > 1) return { t: n + ' người trùng tên ingame', d: ds, l: 'Chọn đúng người được cộng công.', n: k.ung.map(x => ['LA', 'Là ' + x.stt + '. ' + x.ten, x.stt]) };
  if (k.loai === 'TRUNG_ZALO' && n > 1) return { t: n + ' người trùng tên Zalo', d: ds, l: 'Tên ingame lạ, có ' + n + ' người cùng tên Zalo.', n: [...k.ung.map(x => k.so == null || x.stt === k.so ? ['DOI_TEN', 'Là ' + x.stt + '. ' + x.ten + ', mới đổi tên', x.stt] : ['LA', 'Là ' + x.stt + '. ' + x.ten + ', ghi sai số', x.stt]), ['MOI', 'Là người mới']] };
  if (k.loai === 'TRUNG_ZALO' && p) return { t: 'Đổi tên ingame?', d: ds, l: 'Đúng Zalo, tên ingame lạ, ' + (k.so == null ? 'không ghi STT.' : 'STT không khớp.'), n: [['DOI_TEN', 'Đúng, đổi sang tên mới', p.stt], moi] };
  if (k.loai === 'GAN' && p) return { t: 'Có phải người này?', d: ds, l: 'Tên gần giống, hoặc Discord ghi thiếu.', n: [['LA', 'Đúng, chỉ ghi khác', p.stt], k.ten && !/\.{2,}|…/.test(k.raw) && ['DOI_TEN', 'Đúng, và đã đổi tên ingame', p.stt], moi] };
  return { t: 'Chưa nhận ra ai', la: 1, d: [['Danh sách', p ? ktNguoi(p) : 'Không ai giống']], l: p ? 'Đúng STT, nhưng tên và Zalo đều lạ.' : 'Tên và Zalo đều lạ.', n: [['TIM', 'Tìm trong danh sách'], p && k.ten && k.zalo && ['DOI_HET', 'Là ' + p.ten + ', đổi cả tên và Zalo', p.stt], ['MOI', 'Thêm người mới'], ['BO', 'Bỏ dòng này']] };
}
function ktThe(k, i) {
  const c = ktCau(k), E = S.x.events, b = k.buoi[0], ev = E.find(e => e.Event_ID === b.e), noi = k.buoi.length > 1 ? k.buoi.length + ' buổi trong tuần' : (ev ? tenHd(ev) + ', ' : '') + tThu(thu(b.d)) + ' ' + ngan(b.d);
  return h`<section class="box kt"><div class="kt-h"><div><h3>${c.t}</h3><span class="sub">${noi}</span></div><em class="${k.ok ? 'co' : ''}">${k.ok ? 'Đã cộng công' : 'Chưa cộng'}</em></div>
  <dl><div><dt>Discord ghi</dt><dd>${k.raw}</dd></div>${c.d.map(x => h`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`)}</dl><p>${c.l}</p>
  <div class="kt-n">${c.n.filter(Boolean).map((n, j) => h`<button type="button" class="btn ${j ? '' : 'main'}" data-a="ktTra" data-v="${n[0]}" data-i="${i}" data-s="${n[2] || ''}" data-cu="${n[3] || ''}">${n[1]}</button>`)}${!c.la && h`<button type="button" class="btn chu" data-a="ktKhac" data-i="${i}">Không phải các cách trên</button>`}</div></section>`;
}
async function veKiemTen() {
  const x = await taiX(), K = x.kiem || { can: [], doi: [] }, kq = S.ketQua && S.ketQua.g === S.g ? S.ketQua : null; KTL = K.doi.concat(K.can);
  const so1 = (n, t, c) => h`<div class="box"><b class="${c}">${n}</b><span class="sub">${t}</span></div>`, phu = 'Tuần ' + ngan(x.week.start) + ' đến ' + ngan(x.week.end);
  if (!KTL.length) return [phu, h`<div class="box"><b class="ok">Không còn dòng nào cần kiểm tra</b><p class="sub mt6">Mọi tên trong tuần này đã nhận ra người.</p></div><a class="btn wide" href="#cham">Về Chấm công</a>`];
  return [phu, h`<div class="kt3">${kq && so1(kq.granted - (kq.thayDoi || 0), 'Nhận đúng', 'ok')}${so1(K.doi.length, 'Có thay đổi', 'gan')}${so1(K.can.length, 'Cần bạn chọn', 'het')}</div>
  ${K.doi.length > 0 && h`<div class="kt-m"><h2>Có thay đổi (${K.doi.length})</h2><p class="sub">Công đã cộng rồi, bạn chỉ xác nhận.</p></div>${K.doi.map((k, i) => ktThe(k, i))}`}
  ${K.can.length > 0 && h`<div class="kt-m"><h2>Cần bạn chọn (${K.can.length})</h2><p class="sub">Chưa cộng công cho ai tới khi bạn chọn.</p></div>${K.can.map((k, i) => ktThe(k, i + K.doi.length))}`}
  <p class="sub">Chọn xong, app nhớ để lần sau không hỏi lại.</p>`];
}
/** Khung nhắc ở trang Chấm công */
function duyetBlock(x) {
  const K = x.kiem; if (!K || !co('CHAM_CONG') || !(K.can.length + K.doi.length)) return '';
  return h`<div class="box kt-nhac ${K.can.length ? 'can' : ''}" id="duyetwrap"><div><strong>${K.can.length ? K.can.length + ' tên cần bạn chọn' : K.doi.length + ' thay đổi cần xác nhận'}</strong><span class="sub">${K.can.length ? 'Chưa cộng công' + (K.doi.length ? ', và ' + K.doi.length + ' thay đổi cần xác nhận' : '') : 'Công đã cộng rồi'}</span></div><a class="btn sm main" href="#kiemten">Kiểm tra</a></div>`;
}
async function ktGui(k, p) {
  const r = await goi('chonTen', { logs: k.logs, ...p }), y = scrollY; bao(r.bao); await ve(); scrollTo(0, y); chuong();
}
Object.assign(CB_A, {
  ktTra: async (v, d, b) => {
    const k = KTL[+d.i]; if (!k) return; if (dlg.open) dlg.close();
    if (v === 'TIM') { const s = await chonNguoi('"' + k.raw + '" là ai?'); return s ? ktGui(k, { viec: 'LA', stt: s }) : null; }
    if (v === 'MOI') {
      const r = await hoi('Thêm người mới vào bang', h`${o('stt', 'STT (bỏ trống để tự cấp số)', k.so && !k.chu ? k.so : '', 'inputmode="numeric"')}${o('ingame', 'Tên ingame', k.ten, 'required')}${o('zalo', 'Tên Zalo', k.zalo)}${o('heSo', 'Hệ số', '1', 'inputmode="decimal"')}`, 'Thêm');
      return r ? ktGui(k, { viec: 'MOI', ...(r.stt.trim() && { stt: +r.stt }), ingame: r.ingame, zalo: r.zalo, heSo: r.heSo.trim() }) : null;
    }
    if (v === 'DOI_STT' && k.chu) { const p = k.ung[0]; if (!await hoi('Đổi chỗ 2 STT?', h`<p><b>${p.ten}</b> thành STT ${k.chu.stt}, <b>${k.chu.ten}</b> thành STT ${p.stt}.</p><p class="sub">Công và lương vẫn theo đúng người.</p>`, 'Đổi chỗ')) return; }
    b.disabled = true; try { await ktGui(k, { viec: v, ...(d.s && { stt: +d.s }), ...(d.cu && { cu: +d.cu }) }); } finally { b.disabled = false; }
  },
  ktKhac: (v, d) => {
    const k = KTL[+d.i], nut = (a, t, s, c) => h`<button type="button" class="row cdr" data-a="ktTra" data-v="${a}" data-i="${d.i}"><span><strong class="${c || ''}">${t}</strong><span class="sub">${s}</span></span>${ic('phai', 20, 2.2)}</button>`;
    tam('Dòng này là ai?', k.raw, h`<div class="ds">${k.ok ? nut('KHONG_PHAI', 'Gỡ công, chọn lại người', 'Dòng này chuyển xuống mục Cần bạn chọn') : h`${nut('TIM', 'Tìm trong danh sách', 'Chọn đúng người đang ở bang')}${nut('MOI', 'Thêm người mới', 'Người này chưa có trong bang')}${nut('BO', 'Bỏ dòng này', 'Không cộng công cho ai', 'bad')}`}</div>`);
  }
});
