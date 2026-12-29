/* Lịch hoạt động: giờ riêng cho từng thứ, dòng vuốt ngang để Sửa/Xoá. Kiểu dáng ở lich.css. Nạp trước app1.js nên chỉ khai báo hàm, không gọi gì ngay. */
const LV_T = [2, 3, 4, 5, 6, 7, 8], LV_W = 148, lvThu = t => +t === 8 ? 'Chủ nhật' : 'Thứ ' + t, lvNut = t => +t === 8 ? 'CN' : 'Thứ ' + t;
let LV = null, lvDs = null, lvMo = null, lvK = null, lvVuaKeo = false;
const lvSvg = (d, z = 19, w = 2.2) => new Raw(`<svg aria-hidden="true" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`);
/** Một dòng có dấu ‹: chạm hoặc vuốt trái để hiện Sửa + Xoá */
const lvDong = (than, ten, sua, xoa) => h`<div class="vh"><div class="vm" tabindex="0" role="button" aria-label="${ten}, mở ${sua ? 'Sửa và Xoá' : 'Xoá'}">${than}<span class="mui">${lvSvg('M15 5l-7 7 7 7', 20, 2.6)}</span></div><div class="vn">${sua && h`<button class="s" type="button" data-a="${sua[0]}" data-v="${sua[1]}">${lvSvg('M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4')}Sửa</button>`}<button class="x" type="button" data-a="${xoa[0]}" data-v="${xoa[1]}">${lvSvg('M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13')}Xoá</button></div></div>`;
const lvNhac = () => h`<p class="lv-nhac">Bấm ‹ hoặc vuốt sang trái để sửa, xoá</p>`;
/** Gộp các thứ liền nhau có cùng giờ: "T2–T6: 21:00" */
function lvTom(khung) {
  const r = []; for (const t of LV_T) { const k = khung.filter(e => e.thu === t).map(e => e.gio).join(', '); if (!k) continue; const c = r[r.length - 1]; if (c && c.k === k && c.b === t - 1) c.b = t; else r.push({ a: t, b: t, k }); }
  return r.length ? r.map((c, i) => h`<span>${tThu(c.a)}${c.b > c.a ? '–' + tThu(c.b) : ''}: ${c.k}${i < r.length - 1 ? ' · ' : ''}</span> `) : 'Chưa có lịch';
}
async function lvTai() { lvMo = null; return lvDs = await goi('xemLichTuan'); }

/* ----- trang Lịch hoạt động ----- */
async function veLich() {
  const x = await lvTai(), t = S.thu || thu(homNay()); S.thu = t;
  const ds = x.nhom.flatMap(n => n.khung.map(e => ({ ...e, ten: e.ten || n.ten, ma: n.ma }))).concat(x.roi.map(e => ({ ...e, roi: true }))).filter(e => e.thu === +t).sort((a, b) => a.gio < b.gio ? -1 : a.gio > b.gio ? 1 : 0);
  return [(S.bang.find(b => b.id === S.g) || {}).ten, h`${seg(LV_T.map(n => [String(n), tThu(n)]), String(t), 'thu7', 'Thứ trong tuần')}
  ${ds.length ? h`<div class="vds">${ds.map(e => lvDong(h`<span class="lv-ten ${e.bat ? '' : 'mo'}"><strong>${gio(e.gio)} ${e.ten}</strong><span class="tom">${e.roi ? 'Loại này đã xoá trước đây' : e.bat ? 'Đang bật' : 'Đang tắt'}</span></span><button class="sw" type="button" role="switch" aria-checked="${e.bat ? 'true' : 'false'}" aria-label="Bật ${gio(e.gio)} ${e.ten}" data-a="tatEv" data-v="${e.id}"></button>`, gio(e.gio) + ' ' + e.ten, e.roi ? ['suaEv', e.id] : ['lvSuaTrang', e.ma], ['xoaLichHang', e.id]))}</div>${lvNhac()}` : h`<div class="ds"><p class="none">${lvThu(t)} chưa có hoạt động.</p></div>`}
  <button class="btn main wide" data-a="nhomPLQL">Cài đặt lịch hoạt động</button><p class="sub">Tắt hoặc xoá khung giờ không làm mất công và lương đã chấm.</p>`];
}

/* ----- danh sách loại hoạt động ----- */
/** Ô tích chung cho mọi form hoạt động. khoa: hoạt động đã tạo thì không đổi kiểu, tránh lẫn công và kim đã nhập */
const oGiai = (co, khoa) => h`<label class="o-giai ${khoa ? 'khoa' : ''}"><input type="checkbox" ${khoa ? 'disabled' : new Raw('id="lvGiai"')} ${co ? 'checked' : ''}><span>Hoạt động đánh giải, không điểm danh<small>${khoa ? (co ? 'Không có trong Chấm công, không tính công' : 'Đang là hoạt động có điểm danh') + '. Đã tạo thì không đổi kiểu.' : 'Không có trong Chấm công, không tính công'}</small></span></label>`;
async function lvDanhSach() {
  const x = await lvTai(), L = x.nhom, gi = x.giai || []; dlg.classList.remove('giua');
  tam('Loại hoạt động', L.length + gi.length + ' loại', h`${L.length || gi.length ? h`<div class="vds vien">${L.map(g => h`<div class="lo-hd"><span class="lv-ten"><strong>${g.ten}</strong><span class="tom">${lvTom(g.khung)}</span></span><button class="btn sm nhat" type="button" data-a="suaNhomPLHang" data-v="${g.ma}" aria-label="Sửa ${g.ten}">Sửa</button></div>`)}${gi.map(g => h`<div class="lo-hd"><span class="lv-ten"><strong>${g.ten}</strong><em class="nh-g">Đánh giải, không điểm danh</em><span class="tom">Bang ${so(g.tl)}%, người chơi ${so(100 - g.tl)}%</span></span><button class="btn sm nhat" type="button" data-a="giaiSua" data-v="${g.ma}" aria-label="Sửa ${g.ten}">Sửa</button></div>`)}</div>` : h`<p class="none">Chưa có loại nào.</p>`}<button class="btn main wide" data-a="themNhomPLHang">+ Thêm loại hoạt động</button>`);
}
/** Sau khi lưu/xoá: vẽ lại trang phía sau rồi mở lại danh sách nếu xuất phát từ đó */
async function lvXong(tin, ds) { bao(tin); await ve(); if (ds) await lvDanhSach(); }
const lvGiu = n => n ? n + ' công đã chấm vẫn giữ nguyên và vẫn tính lương. ' : '';
async function xoaLoaiDo(ma) {
  const cu = ((lvDs || await lvTai()).nhom.find(x => x.ma === ma)) || { ten: ma }, n = (await goi('demCongLich', { ma })).cong;
  if (!await hoi('Xoá loại "' + cu.ten + '"?', h`<p>${lvGiu(n)}Các khoản thu chi đã nhập cũng giữ nguyên. Loại này chỉ bỏ khỏi lịch từ tuần này và khỏi danh sách chọn khi nhập mới.</p>`, 'Xoá', 'red')) return lvDanhSach();
  await goi('xoaNhomPL', { ma }); await lvXong('Đã xoá loại ' + cu.ten, true);
}
async function xoaLichHangDo(id) {
  const x = lvDs || await lvTai(), e = x.nhom.flatMap(n => n.khung).concat(x.roi).find(k => k.id === id); if (!e) return ve();
  const n = (await goi('demCongLich', { ids: [id] })).cong;
  if (!await hoi('Bỏ ' + gio(e.gio) + ' ' + e.ten + ' vào ' + lvThu(e.thu) + '?', h`<p>${lvGiu(n)}Chỉ bỏ khung giờ này từ tuần này, các thứ khác giữ nguyên.</p>`, 'Xoá', 'red')) return;
  await goi('xoaLich', { eventId: id }); await lvXong('Đã bỏ ' + gio(e.gio) + ' ' + e.ten);
}

/* ----- form Thêm/Sửa: tên + khung giờ riêng từng thứ ----- */
function lvForm(ma, tuDs) {
  const n = ma ? lvDs.nhom.find(x => x.ma === ma) : null; if (ma && !n) return bao('Không tìm thấy loại này');
  LV = { ma: n ? n.ma : '', ten: n ? n.ten : '', tuDs, k: n ? n.khung.map(e => ({ id: e.id, thu: e.thu, gio: e.gio, goc: e.gio })) : [], bo: [], cong: null };
  tam(n ? 'Sửa hoạt động' : 'Thêm hoạt động', 'Mỗi thứ đặt giờ riêng, bấm + để thêm khung giờ', h`<label class="f">Tên hoạt động<input id="lvTen" maxlength="30" autocomplete="off" value="${LV.ten}"></label>${n ? oGiai(false, true) : h`${oGiai(false)}<div id="lvG" hidden>${giaiO(50)}</div>`}<div id="lvK"><div class="lv-lt"><b>Khung giờ từng thứ</b><span id="lvTong"></span></div><div id="lvTuan"></div></div><button class="btn sm nhat wide" type="button" data-a="lvChep" id="lvChep"></button><p class="lv-ghi" id="lvGhi" role="status" hidden></p><div class="luu"><button class="btn" type="button" data-a="${tuDs ? 'nhomPLQL' : 'dong'}">Huỷ</button><button class="btn main" type="button" data-a="lvLuu" id="lvLuu">Lưu lịch</button></div>${n && tuDs ? h`<button class="btn chu xoa-hd" type="button" data-a="xoaNhomPLHang" data-v="${n.ma}">Xoá hoạt động này</button>` : ''}`);
  lvVe(); dlg.scrollTop = 0;
}
const lvNgay = t => LV.k.filter(k => k.thu === t).sort((a, b) => a.gio < b.gio ? -1 : a.gio > b.gio ? 1 : 0);
const lvTrung = t => { const g = lvNgay(t).map(k => k.gio); return new Set(g).size !== g.length; };
function lvVe() {
  const khac = [...new Set(LV.k.map(k => k.gio))].sort(), dau = LV_T.find(t => lvNgay(t).length), n = LV.k.length;
  $('#lvTong').textContent = n ? n + ' buổi mỗi tuần' : 'Chưa có buổi nào';
  $('#lvTuan').innerHTML = out(h`${LV_T.map(t => { const v = lvNgay(t), tr = lvTrung(t); return h`<div class="lv-hang ${v.length ? '' : 'nghi'}"><b>${lvNut(t)}</b><div class="lv-gios">${v.length ? v.map(k => { const c = String.fromCharCode(65 + khac.indexOf(k.gio) % 26), i = LV.k.indexOf(k); return h`<span class="lv-gio ${tr && v.filter(z => z.gio === k.gio).length > 1 ? 'trung' : ''}"><label><i>${c}</i><b>${k.gio}</b><input type="time" data-lv="${i}" value="${k.gio}" aria-label="${lvThu(t)}, khung giờ ${c}"></label><button type="button" data-a="lvBo" data-v="${i}" aria-label="Bỏ giờ ${k.gio} của ${lvThu(t)}">${lvSvg('M6 6l12 12M18 6L6 18', 13, 3)}</button></span>`; }) : h`<span class="lv-khong">Không có</span>`}<button type="button" class="lv-them" data-a="lvThem" data-v="${t}" aria-label="Thêm khung giờ cho ${lvThu(t)}">${v.length ? '+' : '+ Thêm giờ'}</button>${tr && h`<p class="lv-loi">Trùng giờ trong cùng một ngày</p>`}</div></div>`; })}`);
  const c = $('#lvChep'); c.hidden = !dau; if (dau) c.textContent = 'Chép giờ ' + lvThu(dau) + ' cho cả tuần';
  $('#lvLuu').disabled = LV_T.some(lvTrung);
  const g = $('#lvGhi'), b = LV.bo.length; g.hidden = !b; if (b) g.textContent = 'Bỏ ' + b + ' khung giờ khỏi lịch từ tuần này. ' + (LV.cong ? LV.cong + ' công đã chấm ở đó vẫn giữ nguyên và vẫn tính lương.' : 'Công đã chấm nếu có vẫn giữ nguyên.');
}
/** Bỏ khung có sẵn thì hỏi máy chủ xem đang gắn bao nhiêu công để báo ngay trong form */
function lvBoKhung(ds) {
  LV.k = LV.k.filter(k => !ds.includes(k)); const co = ds.filter(k => k.id); LV.bo.push(...co); LV.cong = null; lvVe(); if (!co.length) return;
  const cua = LV, so = LV.bo.length; goi('demCongLich', { ids: LV.bo.map(k => k.id) }, true).then(r => { if (LV === cua && LV.bo.length === so && $('#lvGhi')) { LV.cong = r.cong; lvVe(); } }, () => { });
}
/** Thêm giờ; nếu trùng khung vừa bỏ trong form này thì lấy lại khung đó để nối với công cũ */
function lvThemKhung(t, g) { const i = LV.bo.findIndex(k => k.thu === t && k.goc === g); LV.k.push(i >= 0 ? { ...LV.bo.splice(i, 1)[0], gio: g } : { thu: t, gio: g }); }
function lvThemNut(v) {
  const t = +v, co = lvNgay(t).map(k => k.gio), khac = [...new Set(LV.k.map(k => k.gio))].sort(); let g = khac.find(x => !co.includes(x));
  if (!g) { let z = co.length ? co[co.length - 1] : '19:00'; do z = String((+z.slice(0, 2) + 2) % 24).padStart(2, '0') + z.slice(2); while (co.includes(z)); g = z; }
  lvThemKhung(t, g); lvVe();
}
function lvChepDo() {
  const d = LV_T.find(t => lvNgay(t).length), mau = lvNgay(d).map(k => k.gio), bo = LV.k.filter(k => k.thu !== d && !mau.includes(k.gio));
  LV_T.filter(t => t !== d).forEach(t => { const co = lvNgay(t).map(k => k.gio); mau.filter(g => !co.includes(g)).forEach(g => lvThemKhung(t, g)); }); lvBoKhung(bo);
}
async function lvLuuDo() {
  const ten = $('#lvTen').value.trim(), nut = $('#lvLuu'); if (!ten) { $('#lvTen').focus(); return bao('Nhập tên hoạt động'); }
  if ($('#lvGiai') && $('#lvGiai').checked) {
    const tl = giaiDoc(), ds = LV.tuDs; if (tl == null) return bao('Tỷ lệ từ 0 đến 100'); nut.disabled = true;
    try { await goi('luuGiai', { ten, tl }); } catch (e) { if ($('#lvLuu')) $('#lvLuu').disabled = false; throw e; }
    await dgDong(); return lvXong('Đã thêm ' + ten + ', bang ' + so(tl) + '%', ds);
  }
  // Khung có sẵn mà không đổi giờ thì không gửi, tránh ghi đè lên chỗ người khác vừa sửa
  const khung = LV.k.filter(k => !k.id || k.gio !== k.goc).map(k => ({ id: k.id, thu: k.thu, gio: k.gio })), tuDs = LV.tuDs;
  nut.disabled = true;
  try { await goi('luuLichTuan', { ma: LV.ma, ten, khung, bo: LV.bo.map(k => k.id) }); } catch (e) { if ($('#lvLuu')) $('#lvLuu').disabled = false; throw e; }
  await dgDong(); await lvXong('Đã lưu lịch ' + ten, tuDs);
}
/** Đánh giải không điểm danh nên không có khung giờ, chỉ cần tỷ lệ chia */
function lvDoiGiai() { const g = $('#lvGiai').checked; $('#lvG').hidden = !g; $('#lvK').hidden = g; dlg.querySelector('header .sub').hidden = g; $('#lvChep').hidden = g || !LV.k.length; $('#lvLuu').textContent = g ? 'Lưu' : 'Lưu lịch'; if (g) giaiVe(); }
async function giaiXoaDo(ma) {
  const g = lvDs.giai.find(x => x.ma === ma); if (!g) return lvDanhSach();
  if (!await hoi('Xoá "' + g.ten + '"?', h`<p>Các khoản đã nhập vẫn giữ nguyên. Hoạt động này chỉ bỏ khỏi danh sách chọn.</p>`, 'Xoá', 'red')) return lvDanhSach();
  await goi('xoaGiai', { ma }); await lvXong('Đã xoá ' + g.ten, true);
}
document.addEventListener('change', e => { if (e.target.id === 'lvGiai') return lvDoiGiai(); const i = e.target.dataset && e.target.dataset.lv; if (i == null || !LV) return; if (e.target.value) LV.k[+i].gio = e.target.value.slice(0, 5); lvVe(); });

/* ----- vuốt ngang ----- */
function lvDongVuot() { if (!lvMo) return; const o = lvMo; lvMo = null; o.classList.remove('mo'); o.firstElementChild.style.transform = ''; }
function lvMoVuot(o) { if (lvMo !== o) lvDongVuot(); lvMo = o; o.classList.add('mo'); o.firstElementChild.style.transform = `translateX(-${LV_W}px)`; }
document.addEventListener('pointerdown', e => {
  const m = e.target.closest('.vh>.vm'); lvVuaKeo = false; if (!m) { if (lvMo && !e.target.closest('.vn')) lvDongVuot(); return; }
  lvK = { m, o: m.parentNode, x: e.clientX, y: e.clientY, b: lvMo === m.parentNode ? -LV_W : 0, truc: null, dx: 0, gat: !!e.target.closest('.vm button') };
});
document.addEventListener('pointermove', e => {
  const k = lvK; if (!k) return; const a = e.clientX - k.x, c = e.clientY - k.y;
  if (!k.truc) { if (Math.hypot(a, c) < 7) return; k.truc = Math.abs(a) > Math.abs(c) ? 'x' : 'y'; if (k.truc === 'x') { try { k.m.setPointerCapture(e.pointerId); } catch { /* bỏ qua */ } k.m.classList.add('keo'); k.o.classList.add('dangkeo'); } }
  if (k.truc === 'x') { k.dx = a; k.m.style.transform = `translateX(${Math.max(-LV_W - 14, Math.min(0, k.b + a))}px)`; }
});
function lvHet(huy) {
  const k = lvK; if (!k) return; lvK = null; k.m.classList.remove('keo');
  if (k.truc === 'x') { lvVuaKeo = true; if (k.b + k.dx < -LV_W / 2 + (k.b ? 30 : 20)) lvMoVuot(k.o); else { k.o.classList.remove('mo'); k.m.style.transform = ''; if (lvMo === k.o) lvMo = null; } setTimeout(() => k.o.classList.remove('dangkeo'), 200); }
  else if (!k.truc && !huy && !k.gat) lvMo === k.o ? lvDongVuot() : lvMoVuot(k.o);
}
document.addEventListener('pointerup', () => lvHet()); document.addEventListener('pointercancel', () => lvHet(true));
document.addEventListener('click', e => { if (lvVuaKeo && e.target.closest('.vh')) { e.stopPropagation(); e.preventDefault(); } lvVuaKeo = false; }, true); // vuốt xong thả tay lên công tắc thì không bật/tắt nhầm
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.vh>.vm')) { e.preventDefault(); lvMo === e.target.parentNode ? lvDongVuot() : lvMoVuot(e.target.parentNode); } });
