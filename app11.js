/* Chấm công từ ảnh Discord: chọn ảnh, máy chủ nhờ Gemini đọc tên, điền vào ô Danh sách để thư ký xem lại. Ảnh chỉ thu nhỏ trên máy rồi gửi đọc, không lưu.
   Kiểu dáng .ga ở form.css. Nạp trước app1.js nên chỉ khai báo. */
let GA = null;
const gaHtml = () => h`<p class="sub fs15" id="gaMo">Chụp kênh thoại Discord rồi chọn ảnh, app tự điền danh sách.</p><input class="an" type="file" id="gaTep" accept="image/*" multiple tabindex="-1" aria-hidden="true"><div id="ga" class="ga" aria-live="polite"></div>`;
const gaNut = (chu, viec) => h`<button type="button" class="ga-nut" data-a="${viec}">${ic('anh', 22, 2.1)}${chu}</button>`;
function gaMo() { GA = { anh: [], cho: [], tt: '', url: [] }; gaVe(); }
function gaDong() { if (GA) GA.url.forEach(u => URL.revokeObjectURL(u)); GA = null; }
function gaVe() {
  const o1 = $('#ga'); if (!o1 || !GA) return; const G = GA, t = dlg.querySelector('textarea'), nut = dlg.querySelector('button[value=ok]'), dang = G.tt === 'doc', xong = G.tt === 'xong', L = G.la || [];
  const hinh = h`${G.anh.slice(-3).map(u => h`<img src="${u}" alt="">`)}${G.anh.length > 3 ? h`<span class="ga-n">+${G.anh.length - 3}</span>` : ''}`;
  $('#gaMo').hidden = dang || xong; nut.disabled = dang; t.readOnly = dang; dlg.querySelector('#gaNhan').textContent = xong ? 'Danh sách đọc từ ảnh' : 'Hoặc dán danh sách, mỗi dòng một người'; t.closest('label').classList.toggle('ga-mo', dang); $('#gaDan').hidden = dang || xong;
  o1.innerHTML = out(dang ? h`<div class="ga-anh">${hinh}<div class="ga-t"><b>Đang đọc ${G.anh.length} ảnh</b>Thường dưới nửa phút</div></div><div class="ga-ch"><i></i></div>`
    : xong ? h`<div class="ga-anh">${hinh}<button type="button" class="ga-them" data-a="gaChon" aria-label="Thêm ảnh">+</button><div class="ga-t"><b>${G.n} người</b>Từ ${G.anh.length} ảnh, xem lại trước khi chấm</div></div>`
    : G.loi ? h`<div class="ga-loi" role="alert"><b>${G.loi[0]}</b>${G.loi[1]}</div>${G.cho.length ? gaNut('Thử lại', 'gaLai') : ''}${gaNut('Chọn ảnh khác', 'gaChon')}` : gaNut('Chọn ảnh Discord', 'gaChon'));
  const x = $('#gaXem'); x.hidden = !(xong && L.length); if (!x.hidden) x.innerHTML = out(h`<b>${L.length} dòng chưa khớp tên trong bang</b>${L.slice(0, 5).map(l => h`<span>${l.dong}<i>${l.ly}</i></span>`)}${L.length > 5 ? h`<span>và ${L.length - 5} dòng nữa</span>` : ''}<p>Sửa lại ở ô trên, hoặc cứ chấm rồi chọn người sau.</p>`);
}
/** Khung Chấm Công khi đã bật đọc ảnh. Trả về { t } như khung dán tay */
async function gaKhung(e) {
  const p = hoi('Chấm ' + tenHd(e), h`${gaHtml()}<label class="f"><span id="gaNhan"></span><textarea name="t" required data-nf class="ga-o" placeholder="001 - ALongSayHi - Long&#10;002 - Trẻ Khỏe Đẹp - Bảo Đinh"></textarea></label><div class="ga-xem" id="gaXem" hidden></div><button class="btn sm nhat" type="button" data-a="danBN" id="gaDan" style="align-self:start">Dán từ bộ nhớ</button>`, 'Chấm Công');
  gaMo(); try { return await p; } finally { gaDong(); }
}
/** Thu ảnh về rộng tối đa 1200, cắt ảnh quá dài thành nhiều khúc chồng mép để chữ vẫn rõ. Trả về [{ m, d }] */
async function gaNen(f) {
  const i = await taiAnh(f), tl = Math.min(1, 1200 / i.naturalWidth), W = Math.max(1, Math.round(i.naturalWidth * tl)), H = Math.max(1, Math.round(i.naturalHeight * tl)), CAO = 2600, CHONG = 160, kq = [];
  for (let y = 0; ; y += CAO - CHONG) {
    const hh = Math.min(CAO, H - y), c = document.createElement('canvas'); c.width = W; c.height = hh;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, hh); g.drawImage(i, 0, y / tl, i.naturalWidth, hh / tl, 0, 0, W, hh);
    kq.push({ m: 'image/jpeg', d: await doc64(await canvasBlob(c, .85)) }); c.width = 0; if (y + hh >= H) break;
  }
  return { u: i.u, kq };
}
async function gaNhan(tep) {
  const G = GA, ds = [...tep]; if (!G || !ds.length || G.tt === 'doc') return;
  G.loi = null; let moi;
  try { moi = await Promise.all(ds.slice(0, 12).map(gaNen)); } catch (e) { if (GA !== G) return; G.tt = ''; G.loi = ['Chưa mở được ảnh', e.message + '. Chọn lại ảnh chụp màn hình.']; return gaVe(); }
  if (GA !== G) return moi.forEach(m => URL.revokeObjectURL(m.u));
  G.url.push(...moi.map(m => m.u)); G.truoc = G.cho.length ? G.truoc : G.anh; G.anh = G.truoc.concat(moi.map(m => m.u)); G.cho = moi.flatMap(m => m.kq); return gaDoc();
}
async function gaDoc() {
  const G = GA, t = dlg.querySelector('textarea'); if (!G || !G.cho.length || G.tt === 'doc') return; G.tt = 'doc'; G.loi = null; gaVe();
  try {
    const r = await goi('docAnh', { anh: G.cho, cu: t.value }, true); if (GA !== G) return;
    G.cho = []; if (!r.doc) { G.tt = ''; G.anh = G.truoc; G.loi = ['Không thấy tên nào trong ảnh', 'Chụp rõ danh sách người trong kênh thoại rồi chọn lại.']; return gaVe(); }
    G.tt = 'xong'; G.n = r.ds.length; G.la = r.la; t.value = r.ds.join('\n');
  } catch (e) { if (GA !== G) return; G.tt = ''; G.loi = ['Chưa đọc được ảnh', e.message + '. Thử lại, hoặc dán danh sách vào ô dưới.']; }
  gaVe();
}
/** Thư ký sửa tay: đếm lại số dòng, bỏ khỏi cảnh báo các dòng không còn trong ô */
function gaSua() { const G = GA; if (!G || G.tt !== 'xong') return; const d = dlg.querySelector('textarea').value.split('\n').map(s => s.trim()).filter(Boolean); G.n = d.length; G.la = G.la.filter(l => d.includes(l.dong)); gaVe(); }

/* ----- khoá Gemini, chỉ tài khoản chủ ----- */
const gmDong = () => h`<button type="button" class="row cdr" data-a="gmMo"><span><strong>Đọc ảnh chấm công</strong><span class="sub">Gemini đọc tên từ ảnh Discord</span></span><em class="cdv">${S.me.docAnh ? 'Đang bật' : 'Đang tắt'}</em>${ic('phai', 22, 2.2)}</button>`;
async function gmMoDo() {
  const g = await goi('xemGemini', {}), r = await hoi('Đọc ảnh chấm công', h`<ol class="gm-b"><li>Mở <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>, đăng nhập Google.</li><li>Tạo khoá API trong một dự án mới, không gắn thanh toán.</li><li>Chép khoá, dán vào ô dưới rồi bấm Lưu.</li></ol>
  <label class="f">Khoá Gemini<input name="khoa" autocomplete="off" autocapitalize="off" spellcheck="false" data-nf placeholder="${g.co ? 'Đã lưu, kết thúc bằng ' + g.duoi : 'Dán khoá vào đây'}"></label><p class="sub">Khoá nằm ở máy chủ, lưu xong chỉ hiện 4 ký tự cuối. Đừng gửi khoá cho ai.</p>${g.co ? h`<button class="btn sm" value="go" style="color:var(--r);justify-self:start">Tắt và gỡ khoá</button>` : ''}`); if (!r) return;
  const go = r._nut === 'go'; if (!go && !r.khoa.trim()) return; const k = await goi('luuGemini', { khoa: go ? '' : r.khoa.trim() }); S.me.docAnh = k.co; bao(k.co ? 'Đã bật đọc ảnh chấm công' : 'Đã tắt đọc ảnh'); await ve();
}
document.addEventListener('change', e => { if (e.target.id !== 'gaTep') return; const f = [...e.target.files]; e.target.value = ''; gaNhan(f); });
document.addEventListener('input', e => { if (GA && e.target.name === 't' && dlg.contains(e.target)) gaSua(); });
Object.assign(CB_A, { gaChon: () => $('#gaTep').click(), gaLai: () => gaDoc(), gmMo: () => gmMoDo() });
