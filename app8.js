/* Đấu giá, chia kim đánh giải và rà soát trước khi chốt lương. Kiểu dáng ở daugia.css. Nạp trước app1.js nên chỉ khai báo hàm. */
let DG = { loc: '', xem: 'ban', no: false }, DGF = null, DGC = null, DGM = null, dgTV = [];
const l2 = n => so(Math.round((+n || 0) * 100) / 100), dgMa = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
/** Đọc số kim người dùng gõ: 1.000, 1,000, 1 000 đều là một nghìn; 12,5 là số lẻ */
function soNhap(v) {
  const s = String(v == null ? '' : v).replace(/\s+/g, '');
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''));
  return Number(s.replace(',', '.')) || 0;
}
const boDau = t => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
/** Nguồn thu: loại hoạt động của bang, rồi tới các hoạt động đánh giải (có tl = % bang nhận) */
const dgNguon = () => S.x.dsLoai.filter(q => q.ma !== 'BOSS' && !q.an).map(q => ({ ma: q.ma, ten: q.ten, cl: lop(q.ma) })).concat(DG.d.giai.map(g => ({ ma: g.ma, ten: g.ten, tl: g.tl, cl: 'c-m' + (g.mau % 8) })));
const dgGc = k => k.gc ? h`<span class="tl gc">${k.gc}</span>` : '';
const dgLop = k => (dgNguon().find(n => n.ma === k.n) || { cl: 'c-KHAC' }).cl;
const dgTim = t => { const k = boDau(t).trim(), c = k ? dgTV.filter(x => boDau(x.ingame) === k || boDau(x.zalo) === k || haiZalo(x.zalo).some(z => boDau(z) === k)) : []; return c.length === 1 ? c[0] : null; };
const dgGoiY = (vp, sl) => { const g = DG.d.gia[khoa(vp)]; return g ? Math.round(g.don * (sl || 1)) : 0; }, dgGia = t => t.kim || dgGoiY(t.vp, t.sl);
/** Đóng tấm trượt và đợi đóng hẳn, để tấm mở ngay sau đó không bị dọn nhầm */
const dgDong = () => new Promise(ok => { if (!dlg.open) return ok(); dlg.addEventListener('close', () => setTimeout(ok), { once: true }); dlg.close(); });
async function dgTai() {
  const x = S.x, r = await Promise.all([goi('xemDauGia', { week: x.week.sheet }), goi('dsThanhVien', {})]);
  DG.d = r[0]; dgTV = r[1].list.filter(t => !t.roiBang && t.ingame).map(t => ({ stt: t.stt, ingame: t.ingame, zalo: t.zalo || '' })); return DG.d;
}

/* ----- tab Đấu giá ----- */
async function veDauGia() {
  const x = await taiX(), dau = tabBarLuong('daugia'); if (!co('TINH_LUONG')) return ['', h`${tuan(x)}${dau}<p class="none">Tài khoản này chưa có quyền tính lương nên không xem được đấu giá.</p>`]; if (!x.tinhLuong) return ['', h`${tuan(x)}${dau}<p class="none">Bang này đang tắt tính lương. Tài khoản chủ bật trong Cài đặt, Quản lý bang, Cách tính lương.</p>`];
  if (dgPhan() === 'san') return veSanQT(h`${dau}${sdThanh()}`);
  const d = await dgTai(), N = dgNguon(), ban = DG.xem === 'ban', sua = !d.daChot; if (DG.loc && !N.some(n => n.ma === DG.loc)) DG.loc = '';
  const no = d.khoan.filter(k => !k.nhan).reduce((a, k) => a + k.kim, 0); if (!no) DG.no = false;
  const L = (ban ? d.khoan : d.ton).filter(k => (!DG.loc || k.n === DG.loc) && (!ban || !DG.no || !k.nhan)), cho = d.cho.filter(c => c.cho > 0), lc = N.find(n => n.ma === DG.loc);
  const than = (k, phu, phai) => sua ? lvDong(h`${phu}${phai}`, k.vp, ['dgSua', k.id], ['dgXoa', k.id]) : h`<div class="vh"><div class="dg-tinh">${phu}${phai}</div></div>`;
  const ten = (k, phu) => h`<span class="lv-ten"><strong>${k.vp}${k.sl > 1 ? h` <i>×${so(k.sl)}</i>` : ''}</strong><span class="tom"><span class="nh ${dgLop(k)}">${k.ten}</span> ${phu}</span></span>`;
  const dong = k => ban ? than(k, ten(k, h`${k.knb ? 'thu thẳng' : k.ai}${k.tl != null ? h`<span class="tl">Bang ${l2(k.bang)}, người chơi ${l2(k.kim - k.bang)}</span>` : ''}${dgGc(k)}`), h`<span class="gia-dg"><b>${so(k.kim)}</b>${!k.nhan ? h`<button type="button" class="st-dg" data-a="dgNhan" data-v="${k.id}" aria-label="Chưa nhận kim, bấm khi đã nhận">Chưa nhận</button>` : ''}</span>`)
    : than(k, ten(k, dgGia(k) ? h`${(k.kim ? 'giá ' : 'gợi ý ') + so(dgGia(k)) + ' kim'}${dgGc(k)}` : h`chưa có giá${dgGc(k)}`), sua ? h`<button type="button" class="ban-dg" data-a="dgBan" data-v="${k.id}">Bán</button>` : '');
  return [d.daChot ? 'Tuần đã chốt.' : 'Tuần đang mở, số còn thay đổi.', h`${dau}${sdThanh()}${tuan(x)}
  <section class="the-dg"><div><span>Thu vào quỹ bang tuần này</span><strong>${l2(d.khoan.reduce((a, k) => a + k.bang, 0))} <small>kim</small></strong></div>${no ? h`<button type="button" class="no-dg" data-a="dgNo" aria-pressed="${DG.no ? 'true' : 'false'}">Chưa nhận<b>${so(no)} kim</b></button>` : ''}</section>
  ${cho.length ? h`<button type="button" class="cho-dg" data-a="luongTab" data-v="thuong"><span><strong>Người đánh giải chờ chia ${l2(cho.reduce((a, c) => a + c.cho, 0))} kim</strong><span class="sub">${cho.map(c => c.ten + ' ' + l2(c.cho)).join(', ')}. Chia ở tab Thưởng</span></span>${ic('phai', 17, 2.4)}</button>` : ''}
  <div class="loc dem-dg" role="group" aria-label="Danh mục">${[['ban', 'Khoản thu', d.khoan.length], ['ton', 'Hàng tồn', d.ton.length]].map(([k, t, n]) => h`<button type="button" data-a="dgXem" data-v="${k}" aria-pressed="${DG.xem === k ? 'true' : 'false'}">${t} <i>${n}</i></button>`)}</div>
  <div class="ch-dg" role="group" aria-label="Lọc theo hoạt động"><button type="button" data-a="dgLoc" data-v="" aria-pressed="${DG.loc ? 'false' : 'true'}">Tất cả</button>${N.map(n => h`<button type="button" class="${n.cl}" data-a="dgLoc" data-v="${n.ma}" aria-pressed="${DG.loc === n.ma ? 'true' : 'false'}">${n.ten} <b>${so(ban ? d.khoan.filter(k => k.n === n.ma).reduce((a, k) => a + k.kim, 0) : d.ton.filter(k => k.n === n.ma).length)}</b></button>`)}<button type="button" class="them" data-a="dgGiai" data-v="" aria-label="Thêm hoạt động đánh giải">+</button></div>
  ${lc && lc.tl != null ? h`<div class="tlb"><span>${lc.ten}: bang <b>${so(lc.tl)}%</b>, người chơi <b>${so(100 - lc.tl)}%</b></span><button type="button" class="btn chu" data-a="dgGiai" data-v="${lc.ma}">Sửa</button></div>` : ''}
  ${!ban && d.ton.length ? h`<p class="sub">Dự kiến ${so(d.ton.reduce((a, k) => a + dgGia(k), 0))} kim, chưa cộng vào quỹ. ${sua ? 'Chưa bán thì tự chuyển sang tuần sau.' : 'Sang tuần đang mở để bán.'}</p>` : ''}
  ${L.length ? h`<div class="vds">${L.map(dong)}</div>${sua ? lvNhac() : ''}` : h`<div class="ds"><p class="none">${ban ? 'Chưa có khoản thu nào.' : 'Không có hàng tồn.'}</p></div>`}${ban && x.cachChia === 'THEO_LOAI' ? dgQuy(d) : ''}`, false, () => { const c = $('.ch-dg'); if (c) { c.scrollLeft = DG.cuon || 0; c.onscroll = () => { DG.cuon = c.scrollLeft; }; } },
  sua && h`<button class="btn main big" type="button" data-a="dgThem">+ Thêm khoản thu</button>`];
}

/* ----- tab Thu Chi: Chi, Thu từ Đấu giá (tự lấy), Thu khác, Thưởng ----- */
const TC_LY = { THU: ['Góp quỹ', 'Dư tuần trước', 'Bang bù thêm'], CHI: ['Đăng ký', 'Mua vật phẩm', 'Thuê người', 'Chi sự kiện'] };
/** Gom khoản đấu giá hoặc chia giải theo hoạt động */
const tcGom = kim => Object.values(kim.reduce((o, k) => { const r = o[k.Nguon_Ma] = o[k.Nguon_Ma] || { ten: k.Nguon_Ten, n: 0, t: 0, tl: k.Ty_Le }; r.n++; r.t += +k.So_Kim || 0; return o; }, {}));
async function veLuongThuChi() {
  const x = await taiX(), dau = h`${tuan(x)}${tabBarLuong('thuchi')}`, phu = x.daChot ? 'Tuần đã chốt.' : 'Tuần đang mở, số còn thay đổi.';
  if (!x.coSheet) return ['Chưa có bảng công', h`${dau}<p class="none">Tuần này chưa có bảng công.</p>`];
  if (!co('TINH_LUONG') || !x.tinhLuong) return [phu, h`${dau}<p class="none">Bang này đang tắt tính lương. Tài khoản chủ bật trong Cài đặt, Quản lý bang, Cách tính lương.</p>`];
  const T = x.tong, kim = x.kim || [], sua = !x.daChot, loc = (l, n) => kim.filter(k => k.Loai === l && (k.Nguon || '') === n), chi = loc('CHI', ''), dgia = loc('THU', 'DAU_GIA'), khac = loc('THU', ''), giai = loc('RIENG', 'GIAI'), riengT = loc('RIENG', ''), rieng = riengT.filter(k => !k.Tu_Chia), chiaR = [...riengT.filter(k => k.Tu_Chia).reduce((m, k) => { const r = m.get(k.Ma_Lenh) || { k, n: 0, t: 0 }; r.n++; r.t += +k.So_Kim || 0; return m.set(k.Ma_Lenh, r); }, new Map()).values()], hoanC = loc('CHI', 'HOAN'), hoanR = loc('RIENG', 'HOAN');
  const tong = L => L.reduce((a, k) => a + (+k.So_Kim || 0), 0), so2 = (n, am) => (am ? '−' : '+') + l2(n), nh = q => h`<span class="nh ${lop(q)}">${q === 'CHUNG' ? 'Thưởng riêng' : tenL(q)}</span>`, nhK = k => (k.Muc ? h`<span class="nh ${tcLop(k.Muc)}">${tcTen(x, k)}</span>` : nh(k.Quy));
  const tu = (ten, phu, t, toi, am) => h`<button type="button" class="tu-tc" data-a="luongTab" data-v="${toi}"><span class="lv-ten"><strong>${ten}</strong><span class="tom">${phu}</span></span><b class="so-tc">${so2(t, am)}</b>${ic('phai', 16, 2.4)}</button>`;
  const tay = (k, ten, phu, am, coSua) => { const than = h`<span class="lv-ten"><strong>${ten}</strong><span class="tom">${phu}</span></span><b class="so-tc">${so2(k.So_Kim, am)}</b>`; return sua ? lvDong(than, ten, coSua && ['tcSua', k.Kim_ID], ['boKim', k.Kim_ID]) : h`<div class="vh"><div class="dg-tinh">${than}<i class="cho-mui"></i></div></div>`; };
  const nhom = (ten, t, am, L) => L.length > 0 && h`<section class="nh-tc"><div class="dau-tc"><h2>${ten}</h2><b class="${am ? 'bad' : 'ok'}">${so2(t, am)}</b></div><div class="vds">${L}</div></section>`, nguoi = s => (x.rows.find(r => r.stt === +s) || { ten: 'STT ' + s }).ten;
  const L = S.tcLoc || '', hien = v => !L || L === v, o = (t, v, c, l) => h`<button type="button" class="pg-cell" ${l ? new Raw(`data-a="tcNhay" data-v="${l}"`) : new Raw('disabled')}><span class="pg-label">${t}${l && ic('phai', 12, 2.8)}</span><b class="pg-val ${c} ${so(v).length > 7 ? 'dai' : ''}">${so(v)}</b></button>`;
  const trai = hien('thu') ? [nhom('Thu từ Đấu giá', tong(dgia), false, tcGom(dgia).map(r => tu(r.ten, r.n + ' khoản' + (r.tl != null ? ', bang nhận ' + so(r.tl) + '%' : ''), r.t, 'daugia'))), nhom('Thu khác', tong(khac), false, khac.map(k => tay(k, k.Ghi_Chu || 'Thu', k.Bo_Sung ? 'Bổ sung sau khi chốt' : nhK(k), false, true)))] : [];
  const phai = [hien('thuong') && nhom('Thưởng', tong(giai) + tong(hoanR) + tong(riengT), false, tcGom(giai).map(r => tu('Thưởng ' + r.ten, r.n + ' người', r.t, 'thuong')).concat(tcGom(hoanR).map(r => tu(r.ten, r.n + ' người', r.t, 'thuong')), chiaR.map(r => tu('Thưởng ' + tenL(r.k.Quy), r.n + ' người' + (r.k.Bang_Chu ? ', Bang chủ tài trợ' : ''), r.t, 'thuong')), rieng.map(k => tay(k, nguoi(k.STT), h`${nh(k.Quy)}${k.Ghi_Chu ? ' ' + k.Ghi_Chu : ''}${k.Bang_Chu ? ' Bang chủ tài trợ' : ''}`, false, false)))), hien('chi') && nhom('Chi', tong(chi) + tong(hoanC), true, hoanC.map(k => tu(k.Nguon_Ten, 'Tự tính, sửa ở Thưởng', +k.So_Kim, 'thuong', true)).concat(chi.map(k => tay(k, k.Ghi_Chu || 'Chi', h`${nhK(k)}${k.Bang_Chu ? ' Bang chủ đã ứng' : ''}`, true, true))))];
  const co1 = trai.some(Boolean), co2 = phai.some(Boolean), vuot = sua && ((hien('thu') && khac.length) || (hien('chi') && chi.length) || (hien('thuong') && rieng.length));
  return [phu, h`${dau}${sua && h`<div class="nut-tc"><button class="btn main" type="button" data-a="tcThem" data-v="CHI">+ Khoản chi</button><button class="btn" type="button" data-a="tcThem" data-v="THU">+ Thu khác</button></div>`}${x.daChot && chu() && x.cachChia !== 'THEO_LOAI' && h`<button class="btn wide" type="button" data-a="gopMo">Góp thêm kim cho tuần đã chốt</button>`}
  <div class="moc" id="moc"></div><div class="ghim"><div class="so4">${o('Thu', T.thu, 'ok', 'thu')}${o('Thưởng', T.tongThuong, 'ok', 'thuong')}${o('Chi', T.chi, 'bad', 'chi')}${o('Còn lại', T.conLai, '')}</div>
  <div class="loc" role="group" aria-label="Lọc">${[['', 'Tất cả'], ['thu', 'Thu'], ['thuong', 'Thưởng'], ['chi', 'Chi']].map(([v, t]) => h`<button type="button" data-a="tcLoc" data-v="${v}" aria-pressed="${L === v ? 'true' : 'false'}">${t}</button>`)}</div></div>
  <div class="ds-loc">${co1 || co2 ? h`<div class="cot-tc">${co1 && h`<div>${trai}</div>`}${co2 && h`<div>${phai}</div>`}</div>${vuot ? lvNhac() : ''}` : h`<div class="ds"><p class="none">Chưa có khoản nào.</p></div>`}</div>`];
}
/* Góp thêm kim vào tuần đã chốt: xem trước từng người rồi mới ghi */
let GOP = null;
function gopMo() {
  GOP = { lenh: Math.random().toString(36).slice(2, 12) + Date.now().toString(36) };
  tam('Góp thêm kim', 'Chia theo công của tuần đã chốt', h`<label class="kimto"><input id="gkim" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Số kim">kim</label><label class="f">Tên khoản<input id="gten" maxlength="60" autocomplete="off" value="Bang góp thêm"></label><p class="bad" id="dloi" role="alert" hidden></p><div class="luu"><button class="btn" type="button" data-a="dong">Huỷ</button><button class="btn main" type="button" data-a="gopXem">Xem trước</button></div>`);
}
async function gopXem(v, d, nut) {
  const kim = soNhap(dgV('#gkim')), ten = dgV('#gten'); if (!(kim > 0)) return dgLoi('Nhập số kim'); if (!ten) return dgLoi('Nhập tên khoản'); let r;
  if (!await dgGuiNut(nut, async () => { r = await goi('xemGopChot', { week: S.x.week.sheet, soKim: kim }); return r; })) return;
  Object.assign(GOP, { kim, ten, cu: r.cu.canPhat, moi: r.moi.canPhat }); const doi = (t, a, b) => h`<div class="dg-q"><span>${t}</span><span class="sub">${so(a)} thành <b>${so(b)}</b></span></div>`, tenN = s => (S.x.rows.find(z => z.stt === s) || {}).ten || '';
  tam('Xem trước', ten + ', ' + so(kim) + ' kim', h`<div>${doi('Thu', r.cu.thu, r.moi.thu)}${doi('Còn lại', r.cu.conLai, r.moi.conLai)}${doi('Kim 1 công', Math.round(r.cu.donGia * 100) / 100, Math.round(r.moi.donGia * 100) / 100)}${doi('Lương phát', r.cu.canPhat, r.moi.canPhat)}</div><details class="xo"><summary><span>${r.list.length} người, xem từng người</span></summary>${r.list.map(z => doi(z.stt + '. ' + tenN(z.stt), z.cu, z.moi))}</details><p class="bad" id="dloi" role="alert" hidden></p><div class="luu"><button class="btn" type="button" data-a="dong">Huỷ</button><button class="btn main" type="button" data-a="gopGhi">Ghi vào lương</button></div>`);
}
async function gopGhi(v, d, nut) {
  const G = GOP; if (await dgGuiNut(nut, () => goi('gopChot', { week: S.x.week.sheet, soKim: G.kim, ghiChu: G.ten, maLenh: G.lenh, cu: G.cu, moi: G.moi }))) { await dgXong('Đã góp ' + so(G.kim) + ' kim, lương phát ' + so(G.moi)); chuong(); }
}
let TCF = null;
const tcLop = ma => (ma === 'KHAC' ? 'c-KHAC' : 'c-m' + (((S.x.giai || []).find(g => g.ma === ma) || {}).mau || 0) % 8);
const tcTen = (x, k) => ((x.giai || []).find(g => g.ma === k.Muc) || {}).ten || k.Muc_Ten;
/** Kim đang có của từng ô. Khoản của đánh giải và Mục khác nằm trong quỹ PLD khi tính lương, ở đây tách ra để số của PLD chỉ là của PLD */
function tcCo(x) {
  const o = {}, t2 = v => Math.round(v * 100) / 100, m = {}; let tach = 0; x.loai.forEach((ma, i) => { o[ma] = +(x.quy || [])[i] || 0; });
  (x.kim || []).forEach(k => { if (k.Loai !== 'THU' && k.Loai !== 'CHI') return; const ma = k.Muc || (k.Nguon === 'DAU_GIA' && k.Ty_Le != null ? k.Nguon_Ma : ''); if (!ma || k.Quy !== x.quyGiai) return; const v = (k.Loai === 'CHI' ? -1 : 1) * (+k.So_Kim || 0); m[ma] = (m[ma] || 0) + v; tach += v; });
  if (o[x.quyGiai] != null) o[x.quyGiai] = t2(o[x.quyGiai] - tach); Object.keys(m).forEach(ma => { o['muc:' + ma] = t2(m[ma]); }); return o;
}
/** Chọn hoạt động cho khoản thu, chi: loại có điểm danh, đánh giải, Mục khác */
function tcChon(x, thu, k, chon) {
  const co = tcCo(x), sel = chon || (k ? (k.Muc ? 'muc:' + k.Muc : k.Quy) : ''), G = (x.giai || []).slice(); if (k && k.Muc && k.Muc !== 'KHAC' && !G.some(g => g.ma === k.Muc)) G.push({ ma: k.Muc, ten: k.Muc_Ten });
  const L = x.dsLoai.filter(q => q.ma !== 'BOSS' && (!q.an || q.ma === sel)).sort((a, b) => (b.ma === 'PLD') - (a.ma === 'PLD')).map(q => ({ v: q.ma, ten: q.ten, cl: lop(q.ma), st: LOP.includes(q.ma) ? '' : `style="${mauNhomRieng(q.mau)}"` })).concat(G.map(g => ({ v: 'muc:' + g.ma, ten: g.ten, cl: tcLop(g.ma) })));
  const o = (v, ten, phu, cl, st, i) => h`<label class="${cl}" ${new Raw(st || '')}><input type="radio" name="quy" value="${v}" ${(sel ? sel === v : i === 0) ? 'checked' : ''}><b>${ten}</b><small>${phu}</small></label>`;
  return h`<fieldset class="nhomq tc-q"><legend>${thu ? 'Thu từ hoạt động nào?' : 'Chi cho hoạt động nào?'}</legend>${L.map((q, i) => o(q.v, q.ten, co[q.v] ? 'đang có ' + so(co[q.v]) : 'chưa có', q.cl, q.st, i))}${o('muc:KHAC', 'Mục khác', 'ghi rõ ở Lý do', 'c-KHAC')}${(thu || sel === 'CHUNG') && o('CHUNG', 'Thưởng riêng', 'không chia theo công', 'c-KHAC')}<button type="button" class="them-hd" data-a="tcThemHD">+ Thêm hoạt động</button></fieldset>`;
}
/** Thêm hoạt động ngay trong form thu chi, lưu hoặc huỷ đều quay lại với số đang gõ */
function tcThemHDDo() {
  const F = TCF, nhap = { kim: dgV('#tcKim'), ly: dgV('#tcLy'), bc: $('#tcBC') ? $('#tcBC').checked : null, chon: (dlg.querySelector('[name=quy]:checked') || {}).value }, ve2 = chon => tcForm(F.l, F.k, { ...nhap, chon: chon || nhap.chon });
  giaiForm('', [], async ma => { await taiX(); ve2('muc:' + ma); }, () => ve2());
}
function tcForm(loai, k, nhap) {
  const l = k ? k.Loai : loai, thu = l === 'THU'; TCF = { l, k }; dlg.classList.remove('giua');
  tam((k ? 'Sửa ' : 'Thêm ') + (thu ? 'thu khác' : 'khoản chi'), thu ? 'Tiền bán đồ nhập ở Đấu giá' : '', h`<label class="kimto"><input id="tcKim" inputmode="decimal" autocomplete="off" placeholder="0" value="${k ? so(k.So_Kim) : ''}" aria-label="Số kim">kim</label><p class="nhac-tc" id="tcTr" hidden></p>
  <div class="ly-tc"><label class="f"><b class="gk">Lý do</b><input id="tcLy" maxlength="100" autocomplete="off" value="${k ? k.Ghi_Chu || '' : ''}" placeholder="Chọn nhanh hoặc tự gõ"></label><div>${TC_LY[l].map(t => h`<button type="button" data-a="tcLy" data-v="${t}">${t}</button>`)}</div></div>
  ${tcChon(S.x, thu, k, nhap && nhap.chon)}<p class="sub" id="tcCon" role="status"></p>${!thu && h`<label class="ck box-ck"><input type="checkbox" id="tcBC" ${k && k.Bang_Chu ? 'checked' : ''}>Bang chủ đã ứng<span class="sub">hoàn lại từ thu của bang</span></label>`}<p class="bad" id="dloi" role="alert" hidden></p><div class="luu"><button class="btn" type="button" data-a="dong">Huỷ</button><button class="btn main" type="button" data-a="tcLuu">Lưu</button></div>`); if (nhap) { $('#tcKim').value = nhap.kim; $('#tcLy').value = nhap.ly; if ($('#tcBC') && nhap.bc != null) $('#tcBC').checked = nhap.bc; } tcVe(); $('#tcKim').focus({ preventScroll: true });
}
function tcVe() {
  const kim = soNhap(dgV('#tcKim')), ly = dgV('#tcLy'), dg = (S.x.kim || []).filter(k => k.Nguon === 'DAU_GIA'), t = dg.reduce((a, k) => a + +k.So_Kim, 0), g = TCF.l === 'THU' && kim > 0 && (tcGom(dg).find(r => r.t === kim) || (t === kim && { ten: 'tuần này' })), p = $('#tcTr');
  dlg.querySelectorAll('[data-a=tcLy]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === ly))); p.hidden = !g; if (g) p.textContent = 'Bằng đúng tiền Đấu giá ' + g.ten + ' đã có, coi chừng nhập trùng.'; $('#dloi').hidden = true;
  const r = dlg.querySelector('[name=quy]:checked'), c = $('#tcCon'), F = TCF; if (!r || !c) return; const v = r.value, ten = r.parentNode.querySelector('b').textContent, thu = F.l === 'THU', goc = F.k ? (F.k.Muc ? 'muc:' + F.k.Muc : F.k.Quy) : '', dau = thu ? 1 : -1;
  if (v === 'CHUNG') c.textContent = ''; else if (v === 'muc:KHAC') c.textContent = thu ? 'Mục khác: vào tổng thu của bang, cần ghi lý do.' : 'Mục khác: trừ vào tổng thu của bang, cần ghi lý do.';
  else { const co = (tcCo(S.x)[v] || 0) - (goc === v ? dau * +F.k.So_Kim : 0); c.textContent = kim > 0 ? ten + ': đang có ' + l2(co) + (thu ? ', thu ' : ', chi ') + l2(kim) + ', còn ' + l2(co + dau * kim) + ' kim' : ''; }
}
async function tcLuuDo(v, d, nut) {
  const F = TCF, kim = soNhap(dgV('#tcKim')), ly = dgV('#tcLy'), quy = (dlg.querySelector('[name=quy]:checked') || {}).value || 'CHUNG'; if (!(kim > 0)) return dgLoi('Nhập số kim'); if (!ly && F.l === 'THU' && !F.k) return dgLoi('Nhập lý do thu'); const muc = quy.startsWith('muc:') ? quy.slice(4) : ''; if (muc === 'KHAC' && !ly) return dgLoi('Mục khác cần ghi lý do');
  const bc = $('#tcBC') ? { bangChu: $('#tcBC').checked } : {};
  if (await dgGuiNut(nut, () => F.k ? goi('suaKim', { id: F.k.Kim_ID, soKim: kim, quy: muc ? S.x.quyGiai : quy, muc, ghiChu: ly, ...bc }) : goi('themKim', { week: S.x.week.sheet, loai: F.l, soKim: kim, quy: muc ? S.x.quyGiai : quy, muc, ghiChu: ly, ...bc }))) { await dgXong('Đã lưu ' + (F.l === 'THU' ? 'thu ' : 'chi ') + l2(kim) + ' kim'); chuong(); }
}
/** Bang tính Chi tiết: cho biết kim đấu giá vào quỹ nhóm nào */
function dgQuy(d) {
  const o = {}; d.khoan.forEach(k => { const q = k.tl != null ? d.quyGiai.ma : k.n; o[q] = (o[q] || 0) + k.bang; }); const L = Object.entries(o); if (!L.length) return '';
  return h`<details class="xo-dg"><summary>Kim vào quỹ lương nào?${ic('phai', 16, 2.4)}</summary>${L.map(([m, t]) => h`<div class="dg-q"><span><strong>${m === d.quyGiai.ma ? d.quyGiai.ten : tenL(m)}</strong></span><b>${l2(t)}</b></div>`)}<p class="sub" style="padding:6px 0 12px">Phần bang của đánh giải vào quỹ ${d.quyGiai.ten}.</p></details>`;
}

/* ----- gõ nhanh: "200 lệnh bài st vtt chè 225" ----- */
function dgDoc(t) {
  let s = ' ' + t.trim().replace(/\s+/g, ' ') + ' ', k = boDau(s); const r = { n: '', vp: '', sl: 1, ai: '', stt: 0, kim: 0, nhan: true }, cat = (i, n) => { s = s.slice(0, i) + ' ' + s.slice(i + n); k = boDau(s); };
  const tim = ds => { for (const v of ds) { const c = boDau(v[0]).trim(); if (!c) continue; const i = k.indexOf(' ' + c + ' '); if (i >= 0) { cat(i, c.length + 2); return v; } } return null; }, dai = (a, b) => b[0].length - a[0].length;
  const mk = k.match(/ (kim nguyen bao|knb) /); if (mk) { r.knb = true; r.vp = 'Kim nguyên bảo'; cat(mk.index, mk[0].length); }
  else { const mon = tim(Object.values(DG.d.gia).map(g => [g.ten]).concat(DG.d.ton.map(x => [x.vp])).sort(dai)); if (mon) r.vp = mon[0]; }
  const n = tim(dgNguon().map(q => [q.ten, q.ma]).sort(dai)); if (n) r.n = n[1];
  if (!r.knb) { const a = tim(dgTV.flatMap(x => [[x.ingame, x], [x.zalo, x], ...haiZalo(x.zalo).map(z => [z, x])]).filter(a => a[0] && a[0].length > 1).sort(dai)); if (a) { r.ai = a[1].ingame; r.stt = a[1].stt; } }
  const p = s.trim().split(' ').filter(Boolean), la = z => /^x?\d[\d.,]*k?$/i.test(z), gt = z => soNhap(z.replace(/^x|k$/gi, '')) * (/k$/i.test(z) ? 1000 : 1);
  if (r.knb) { const m = p.find(la); r.kim = m ? gt(m) : 0; return r; }
  if (p.length && la(p[0]) && t.trim().startsWith(p[0]) && (r.vp || p.slice(1).some(la))) r.sl = gt(p.shift()) || 1; // số đứng đầu dòng là số lượng
  for (let i = p.length - 1; i >= 0; i--) if (la(p[i])) { if (/^x/i.test(p[i])) r.sl = gt(p[i]) || 1; else r.kim = gt(p[i]); p.splice(i, 1); }
  const con = p.filter(z => !/^kim$/i.test(z)).join(' '); if (!r.vp) r.vp = con.charAt(0).toUpperCase() + con.slice(1); else if (!r.ai && con) { const v = dgTim(con); r.ai = v ? v.ingame : con; r.stt = v ? v.stt : 0; }
  return r;
}
/** che: '' thêm, 'sua', 'ban' (bán từ hàng tồn) */
function dgForm(x, che) {
  const ban = che === 'ban', N = dgNguon(), v = x ? { ...x, ai: x.ai || '', kim: ban ? dgGia(x) : x.kim } : { n: DG.loc, vp: '', sl: 1, ai: '', kim: 0, nhan: true };
  if (x && !N.some(n => n.ma === x.n)) N.push({ ma: x.n, ten: x.ten, cl: 'c-KHAC' });
  DGF = { x, che, ds: null, knb: !!(x && x.knb), stt: v.stt || 0, lenh: dgMa(), laTon: !!x && DG.d.ton.some(k => k.id === x.id) }; dlg.classList.remove('giua');
  tam(ban ? 'Bán ' + x.vp : x ? 'Sửa ' + (DGF.laTon ? 'hàng tồn' : 'khoản thu') : 'Thêm khoản thu', ban ? x.ten + ', đang tồn ' + so(x.sl) : x ? '' : 'Gõ một dòng, app tự tách từng ô', h`${!x ? h`<textarea id="gn" rows="2" aria-label="Gõ nhanh" placeholder="200 lệnh bài st vtt chè 225"></textarea><p class="sub gn-s">Hoặc: 450 kim nguyên bảo pld. Dán nhiều dòng để thêm cả loạt.</p><div id="nhieu" hidden></div><div class="loc" id="loaiT"><button type="button" data-a="dgKieu" data-v="">Vật phẩm</button><button type="button" data-a="dgKieu" data-v="1">Kim nguyên bảo</button></div>` : ''}
  <div id="dgo" class="o-f">${!ban ? h`<fieldset class="cn-dg"><legend>Hoạt động</legend><div>${N.map(k => h`<label class="${k.cl}"><input type="radio" name="n" value="${k.ma}" ${v.n === k.ma ? 'checked' : ''}>${k.ten}</label>`)}</div></fieldset>` : ''}
  ${ban ? h`<div class="hai-o deu"><label class="f">Số lượng bán<input id="dsl" inputmode="numeric" value="${v.sl}"></label><label class="f"><b class="gk">Giá (kim)</b><input id="dkim" inputmode="decimal" value="${v.kim ? so(v.kim) : ''}"></label></div>` : h`<div class="hai-o vpo"><label class="f">Vật phẩm<input id="dvp" list="lvp" autocomplete="off" maxlength="60" value="${v.knb ? '' : v.vp}"></label><label class="f">SL<input id="dsl" inputmode="numeric" value="${v.sl}"></label></div>`}
  <div class="${ban ? '' : 'hai-o'}" id="hmua"><div class="f vpo"><b class="nh-o">Người mua</b><input type="hidden" id="dai" value="${v.ai}"><button type="button" class="chon-dg" id="aib" data-a="dgMoNguoi"></button></div>${!ban ? h`<label class="f"><b class="gk">Giá (kim)</b><input id="dkim" inputmode="decimal" value="${v.kim ? so(v.kim) : ''}"></label>` : ''}</div>
  <p class="sub" id="gy" hidden></p><label class="f">Ghi chú<input id="dgc" maxlength="100" autocomplete="off" placeholder="Không bắt buộc" value="${v.gc || ''}"></label><label class="ck" id="ckt"><input type="checkbox" id="dnhan" ${v.nhan === false ? '' : 'checked'}><span>Đã nhận kim<span class="sub" style="display:block">Chưa nhận vẫn tính vào tuần đấu giá này</span></span></label></div>
  <datalist id="lvp">${Object.values(DG.d.gia).map(g => h`<option value="${g.ten}"></option>`)}</datalist><p class="bad" id="dloi" role="alert" hidden></p><div class="luu"><button class="btn" type="button" data-a="dong">Huỷ</button><button class="btn main" type="button" data-a="dgLuu" id="dluu">Lưu</button></div>`); dgVe();
}
const dgV = q => { const e = $(q); return e ? e.value.trim() : ''; }, dgLoi = t => { const p = $('#dloi'); if (!p) return bao(t); p.textContent = t; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); };
function dgVe() {
  const nut = $('#dluu'); if (!nut || !DGF) return; const m = DGF.ds, ai = dgV('#dai'); $('#dgo').hidden = !!m; $('#dloi').hidden = true;
  if ($('#loaiT')) { $('#loaiT').hidden = !!m; [...$('#loaiT').children].forEach(b => b.setAttribute('aria-pressed', String(!!b.dataset.v === DGF.knb))); const q = $('#nhieu'); q.hidden = !m; if (m) q.innerHTML = out(h`${m.map(r => h`<div class="dg-q"><span><strong>${r.vp || 'Thiếu tên món'}${r.sl > 1 ? ' ×' + so(r.sl) : ''}</strong><span class="sub">${r.n ? (dgNguon().find(n => n.ma === r.n) || {}).ten : h`<b class="bad">Thiếu hoạt động</b>`}, ${r.knb ? 'thu thẳng' : r.ai || 'hàng tồn'}</span></span><b>${r.kim ? so(r.kim) : r.ai || r.knb ? h`<span class="bad">Thiếu số kim</span>` : ''}</b></div>`)}`); }
  if (m) { nut.textContent = 'Lưu ' + m.length + ' món'; return; }
  $('#dgo').classList.toggle('knb', DGF.knb); dlg.querySelector('.gk').textContent = DGF.knb ? 'Số kim' : 'Giá (kim)';
  const t = DGF.stt ? dgTV.find(y => y.stt === DGF.stt) : null; $('#aib').innerHTML = out(h`${ai ? h`<span><b>${ai}</b><i>${t ? t.zalo || 'STT ' + t.stt : 'Ngoài bang'}</i></span>` : h`<span class="mo2">${DGF.che === 'ban' ? 'Tìm Zalo, ingame' : 'Chưa bán'}</span>`}${ic('phai', 16, 2.4)}`);
  if (DGF.knb) { $('#ckt').hidden = $('#gy').hidden = true; nut.textContent = 'Lưu vào Thu'; return; }
  const ban = DGF.che === 'ban', g = dgGoiY(ban ? DGF.x.vp : dgV('#dvp'), soNhap(dgV('#dsl')) || 1), p = $('#gy'); $('#ckt').hidden = !ai; nut.textContent = ai || ban ? 'Lưu đã bán' : 'Cho vào hàng tồn';
  p.hidden = !g || g === soNhap(dgV('#dkim')); if (!p.hidden) p.innerHTML = out(h`Lần trước bán tương đương <button type="button" class="lk" data-a="dgDung" data-v="${g}">${so(g)} kim, dùng giá này</button>`);
}
async function dgGuiNut(nut, f) { nut.disabled = true; try { await f(); } catch (e) { dgLoi(e.message); if (nut.isConnected) nut.disabled = false; return false; } return true; }
async function dgLuuDo(v, d, nut) {
  const F = DGF, week = S.x.week.sheet; let ds, tin;
  if (F.ds) { if (F.ds.some(r => !r.n || !r.vp || ((r.ai || r.knb) && !r.kim))) return dgLoi('Còn dòng thiếu thông tin, sửa ở ô phía trên'); ds = F.ds; }
  else {
    const ban = F.che === 'ban', r = { n: ban ? F.x.n : (dlg.querySelector('[name=n]:checked') || {}).value, vp: ban ? F.x.vp : dgV('#dvp'), sl: soNhap(dgV('#dsl')) || 1, ai: F.knb ? '' : dgV('#dai'), stt: F.stt, kim: soNhap(dgV('#dkim')), nhan: $('#dnhan').checked, knb: F.knb, ghiChu: dgV('#dgc') };
    if (!r.n) return dgLoi('Chọn hoạt động'); if (!F.knb && !r.vp) return dgLoi('Nhập tên vật phẩm'); if (ban && !r.ai) return dgLoi('Chọn người mua'); if ((r.ai || F.knb) && !(r.kim > 0)) return dgLoi(F.knb ? 'Nhập số kim' : 'Nhập giá bán');
    if (ban) { if (r.sl > F.x.sl) return dgLoi('Chỉ còn tồn ' + so(F.x.sl)); if (await dgGuiNut(nut, async () => { const k = await goi('banTon', { week, id: F.x.id, ...r }); tin = k.con ? 'Đã bán ' + so(r.sl) + ', còn tồn ' + so(k.con) : 'Đã bán ' + F.x.vp; })) await dgXong(tin); return; }
    if (F.x) r.id = F.x.id; ds = [r];
  }
  if (await dgGuiNut(nut, async () => { const k = await goi('luuDauGia', { week, maLenh: F.x ? '' : F.lenh, ds }); DG.xem = k.ton === ds.length ? 'ton' : 'ban'; tin = ds.length > 1 ? 'Đã lưu ' + ds.length + ' món' + (k.ton ? ', ' + k.ton + ' vào hàng tồn' : '') : k.ton ? 'Đã cho vào hàng tồn' : 'Đã lưu ' + (ds[0].vp || 'khoản thu'); if (DG.loc && !ds.some(r => r.n === DG.loc)) DG.loc = ''; })) await dgXong(tin);
}
async function dgXong(tin) { await dgDong(); bao(tin); await ve(); }
const dgCua = id => DG.d.khoan.concat(DG.d.ton).find(k => k.id === id);
async function dgXoaDo(id) {
  const k = dgCua(id); if (!k) return ve(); const ton = DG.d.ton.includes(k), con = k.tl != null && !ton ? (DG.d.cho.find(c => c.ma === k.n) || {}).da > 0 : false;
  if (!await hoi('Xoá ' + k.vp + '?', h`<p>${ton ? 'Bỏ khỏi hàng tồn.' : 'Thu của tuần giảm ' + l2(k.bang) + ' kim.'}</p>${con ? h`<p>${k.ten} đã chia kim cho người chơi, nhớ kiểm tra lại ở tab Thưởng.</p>` : ''}`, 'Xoá', 'red')) return;
  await goi('xoaDauGia', { id }); await dgXong('Đã xoá ' + k.vp);
}

/* ----- chọn người mua từ danh sách bang ----- */
function dgMoNguoi() {
  let d = $('#ngd'); if (!d) { document.body.insertAdjacentHTML('beforeend', '<dialog id="ngd" aria-label="Chọn người mua"></dialog>'); d = $('#ngd'); d.onclick = e => { if (e.target === d) d.close(); }; }
  d.innerHTML = out(h`<div class="tam"><header><h2>Chọn người mua</h2><button class="tron" type="button" data-a="dgDongNguoi" aria-label="Đóng">${ic('dong', 22, 2.2)}</button></header><label class="timo">${svgTim}<input id="timng" type="search" autocomplete="off" placeholder="Tìm tên Zalo, ingame hoặc STT" aria-label="Tìm người mua">${nutXoa}</label><div class="ngl" id="ngl"></div></div>`); d.showModal(); $('#timng').focus(); dgVeNguoi();
}
const dgLocNguoi = t => { const k = boDau(t).trim(); return dgTV.filter(x => !k || boDau(x.ingame).includes(k) || boDau(x.zalo).includes(k) || String(x.stt) === k); };
function dgVeNguoi() {
  const t = $('#timng').value.trim(), k = boDau(t), gan = new Set(DG.d.khoan.map(x => x.stt).filter(Boolean)), L = dgLocNguoi(t).sort((a, b) => gan.has(b.stt) - gan.has(a.stt) || a.stt - b.stt), dung = dgV('#dai');
  $('#ngl').innerHTML = out(h`${dung && DGF.che !== 'ban' ? h`<button type="button" class="ngr" data-a="dgChon" data-v=""><span><b>Bỏ chọn, để vào hàng tồn</b></span></button>` : ''}${L.slice(0, 150).map(x => h`<button type="button" class="ngr" data-a="dgChon" data-v="${x.ingame}" data-s="${x.stt}" aria-pressed="${x.stt === DGF.stt ? 'true' : 'false'}"><em>${x.stt}</em><span><b>${x.ingame}</b><i>${x.zalo ? 'Zalo: ' + x.zalo : 'Chưa có tên Zalo'}</i></span></button>`)}${t && !L.some(x => boDau(x.ingame) === k || boDau(x.zalo) === k || haiZalo(x.zalo).some(z => boDau(z) === k)) ? h`<button type="button" class="ngr ngoai" data-a="dgChon" data-v="${t}"><span><b>Dùng tên "${t}"</b><i>Người ngoài bang</i></span></button>` : ''}`);
}

/* ----- hoạt động đánh giải ----- */
const giaiO = tl => h`<div id="gia-o"><div class="tl2"><label class="f"><b>Bang nhận</b><span class="pt"><input id="tl" inputmode="decimal" maxlength="5" value="${so(tl)}" aria-label="Phần trăm bang nhận">%</span></label><div class="f"><b>Người chơi</b><span class="pt" id="nc"></span></div></div><div class="vdu" id="vdu"></div></div>`;
const giaiDoc = () => { const v = dgV('#tl'), n = Number(v.replace(',', '.')); return v !== '' && n >= 0 && n <= 100 ? n : null; };
function giaiVe() { const t = giaiDoc(); if (!$('#vdu')) return; $('#nc').textContent = t == null ? '' : so(Math.round((100 - t) * 100) / 100) + '%'; $('#vdu').innerHTML = out(t == null ? h`<b class="bad">Tỷ lệ từ 0 đến 100</b>` : h`<b>Ví dụ giải được 1.000 kim</b><span><i>Thu của bang</i><b class="ok">${l2(t * 10)} kim</b></span><span><i>Chờ chia ở Thưởng</i><b>${l2(1000 - t * 10)} kim</b></span>`); }
/** ds: danh sách giải; xong: việc làm sau khi lưu */
function giaiForm(ma, ds, xong, lui, xoa) {
  const g = ma ? ds.find(x => x.ma === ma) : null; DGM = { ma: g ? g.ma : '', xong, lui }; dlg.classList.remove('giua');
  tam(g ? 'Sửa hoạt động' : 'Thêm hoạt động', '', h`<label class="f">Tên hoạt động<input id="gt" maxlength="30" autocomplete="off" value="${g ? g.ten : ''}" placeholder="Ví dụ: Lục Đại"></label>${oGiai(true, true)}${giaiO(g ? g.tl : 50)}${g ? h`<p class="sub">Tỷ lệ mới áp dụng cho khoản nhập từ sau.</p>` : ''}<p class="bad" id="dloi" role="alert" hidden></p><div class="luu"><button class="btn" type="button" data-a="giaiHuy">Huỷ</button><button class="btn main" type="button" data-a="giaiLuu">Lưu</button></div>${g && xoa ? h`<button class="btn chu xoa-hd" type="button" data-a="giaiXoa" data-v="${g.ma}">Xoá hoạt động này</button>` : ''}`); giaiVe();
}
async function giaiLuuDo(v, d, nut) { const ten = dgV('#gt'), tl = giaiDoc(); if (!ten) return dgLoi('Nhập tên hoạt động'); if (tl == null) return dgLoi('Tỷ lệ từ 0 đến 100'); const M = DGM; let r; if (await dgGuiNut(nut, async () => { r = await goi('luuGiai', { ma: M.ma, ten, tl }); })) { await dgDong(); bao('Đã lưu ' + ten + ', bang ' + so(tl) + '%'); await M.xong(r.ma); } }

/* ----- chia kim cho người đánh giải (tab Thưởng) ----- */
const gcNhom = ds => [...new Set(ds.map(x => x.team || 0))].sort((a, b) => a - b).map(t => { const d = ds.filter(x => (x.team || 0) === t); return { t, p: d[0].p, ds: d }; });
async function giaiThuong() {
  if (!co('TINH_LUONG')) return '';
  const d = await dgTai(); if (!d.cho.length) return ''; const ten = s => (dgTV.find(t => t.stt === s) || { ingame: 'STT ' + s }).ingame;
  return h`${d.cho.filter(c => c.cho).map(c => h`<div class="dg-q"><span><strong>${c.ten}</strong><span class="sub ${c.cho < 0 ? 'bad' : ''}">${c.cho > 0 ? 'Còn chờ chia ' + l2(c.cho) + ' kim' : 'Chia lố ' + l2(-c.cho) + ' kim'}${c.da ? ', đã chia ' + l2(c.da) : ''}</span></span>${c.cho > 0 ? h`<button type="button" class="ban-dg" data-a="gcMo" data-v="${c.ma}">Chia</button>` : ''}</div>`)}${d.chia.map(r => h`<div class="dg-q"><span><strong>Thưởng ${r.ten}</strong><span class="sub ok da-luu">✓ Đã chia và đã lưu ${l2(r.ds.reduce((a, x) => a + x.kim, 0))} kim</span>${gcNhom(r.ds).map(n => h`<span class="sub">${n.t ? h`<b>Team ${n.t} (${so(n.p)}%):</b> ` : ''}${n.ds.map(x => ten(x.stt) + ' ' + l2(x.kim)).join(', ')}</span>`)}</span><button type="button" class="btn chu" data-a="gcGo" data-v="${r.lenh}">Gỡ</button></div>`)}`;
}
/** Kiểu 'team': t = [{ p: tỷ lệ %, ds: Set STT }], mo = số thứ tự team đang chọn người, -1 là không chọn */
function gcForm(ma) {
  const c = DG.d.cho.find(x => x.ma === ma); if (!c) return ve(); const con = L => (L || []).filter(s => dgTV.some(t => t.stt === s)), nho = con(DG.d.nho[ma]), T = (DG.d.nhoTeam || {})[ma];
  DGC = { c, kieu: 'team', chon: new Set(nho), tien: {}, dau: new Set(nho), lenh: dgMa(), tong: c.cho, mo: -1, nho: nho.length, t: T && T.length > 1 ? T.map(x => ({ p: x.p, ds: new Set(con(x.ds)) })) : [65, 35].map(p => ({ p, ds: new Set() })) }; dlg.classList.remove('giua');
  tam('Chia kim ' + c.ten, 'Còn chờ ' + l2(c.cho) + ' kim cho người đánh giải', h`<div class="loc" id="kc"><button type="button" data-a="gcKieu" data-v="deu">Chia đều</button><button type="button" data-a="gcKieu" data-v="rieng">Từng người</button><button type="button" data-a="gcKieu" data-v="team">Theo team</button></div><div id="gct"></div><div id="gcn"><h3 id="gch" tabindex="-1"></h3><label class="timo">${svgTim}<input id="timc" type="search" autocomplete="off" placeholder="Tìm tên Zalo, ingame hoặc STT" aria-label="Tìm người chơi">${nutXoa}</label><p class="sub" id="gcs"></p><div class="ngl thap" id="cl"></div></div><p class="kq" id="kq" role="status"></p><p class="bad" id="dloi" role="alert" hidden></p><button class="btn main" type="button" data-a="gcMoTeam" data-v="-1" id="gcx">Xong</button><div class="luu" id="gcb"><button class="btn" type="button" data-a="dong">Huỷ</button><button class="btn main" type="button" data-a="gcLuu" id="gcl">Ghi thưởng</button></div>`); gcVe();
}
/** Chia team tính bằng xu (0,01 kim): team cuối nhận phần còn lại, phần lẻ trong team dồn cho người đầu, nên tổng luôn đúng số đã nhập */
function gcTeam() {
  const T = Math.round((DGC.tong || 0) * 100); let con = T;
  return DGC.t.map((t, i) => { const x = i === DGC.t.length - 1 ? con : Math.min(con, Math.round(T * (t.p || 0) / 100)), n = t.ds.size, moi = n ? Math.floor(x / n) : 0; con -= x; return { kim: x / 100, moi: moi / 100, ds: [...t.ds].map((stt, j) => ({ stt, team: i + 1, kim: (moi + (j ? 0 : x - moi * n)) / 100 })) }; });
}
const gcTinh = () => { if (DGC.kieu === 'team') return gcTeam().flatMap(t => t.ds); const a = [...DGC.chon]; return a.map(s => ({ stt: s, kim: DGC.kieu === 'deu' ? Math.floor(DGC.c.cho / a.length * 100 + 1e-6) / 100 : DGC.tien[s] || 0 })); };
function gcSai() {
  const D = DGC, tl = Math.round(D.t.reduce((a, t) => a + (t.p || 0), 0) * 100) / 100, k = D.t.findIndex(t => !(t.p > 0)), r = D.t.findIndex(t => !t.ds.size);
  return !(D.tong > 0) ? 'Nhập tổng kim cần chia' : D.tong > D.c.cho ? 'Vượt ' + l2(D.tong - D.c.cho) + ' kim, chỉ còn chờ ' + l2(D.c.cho) : k >= 0 ? 'Team ' + (k + 1) + ' chưa có tỷ lệ' : tl !== 100 ? 'Tỷ lệ các team đang là ' + so(tl) + '%, cần đủ 100%' : r >= 0 ? 'Team ' + (r + 1) + ' chưa chọn ai' : '';
}
function gcKQ() {
  const d = gcTinh(), t = DGC.c.cho, q = $('#kq');
  if (DGC.kieu === 'team') {
    const K = gcTeam(), loi = gcSai(), i = DGC.mo;
    K.forEach((x, j) => { const a = $('#gk' + j); if (!a) return; a.textContent = l2(x.kim) + ' kim'; $('#gm' + j).textContent = x.ds.length ? x.ds.length + ' người, mỗi người ' + l2(x.moi) : 'Chưa chọn ai'; x.ds.forEach(y => { const e = $('#gp' + y.stt); if (e) e.textContent = l2(y.kim) + ' kim'; }); });
    q.className = 'kq' + (i < 0 && loi ? ' bad' : ''); q.textContent = i >= 0 ? (K[i].ds.length ? K[i].ds.length + ' người, mỗi người ' + l2(K[i].moi) + ' kim' : 'Chưa chọn ai') : loi || 'Đủ 100%, chia ' + l2(DGC.tong) + ' kim cho ' + d.length + ' người'; $('#gcl').disabled = !!loi; return;
  }
  const s = Math.round(d.reduce((a, x) => a + x.kim, 0) * 100) / 100; q.className = 'kq' + (s > t ? ' bad' : ''); q.textContent = !d.length ? 'Chưa chọn ai' : DGC.kieu === 'deu' ? d.length + ' người, mỗi người ' + l2(d[0].kim) + ' kim' : s > t ? 'Vượt ' + l2(s - t) + ' kim' : 'Đã nhập ' + l2(s) + ' / ' + l2(t) + ' kim'; $('#gcl').disabled = !s || s > t;
}
/** Danh sách người để tích; dùng chung cho 3 kiểu chia */
function gcDs() {
  const D = DGC, i = D.mo, tm = D.kieu === 'team', co = tm ? D.t[i].ds : D.chon;
  $('#cl').innerHTML = out(h`${dgLocNguoi($('#timc').value).sort((a, b) => D.dau.has(b.stt) - D.dau.has(a.stt) || a.stt - b.stt).map(x => { const o = tm ? D.t.findIndex(t => t.ds.has(x.stt)) : -1; return h`<div class="ngr hc"><label><input type="checkbox" data-gc="${x.stt}" ${co.has(x.stt) ? 'checked' : ''}><span><b>${x.ingame}</b><i>STT ${x.stt}${x.zalo ? ', Zalo: ' + x.zalo : ''}</i></span></label>${o >= 0 && o !== i ? h`<span class="sub">Đang ở team ${o + 1}</span>` : ''}${D.kieu === 'rieng' && D.chon.has(x.stt) ? h`<input class="tien" inputmode="decimal" data-gt="${x.stt}" value="${D.tien[x.stt] ? so(D.tien[x.stt]) : ''}" placeholder="0" aria-label="Số kim của ${x.ingame}">` : ''}</div>`; })}`);
}
function gcVe() {
  const D = DGC, tm = D.kieu === 'team', chon = !tm || D.mo >= 0, ten = s => (dgTV.find(t => t.stt === s) || { ingame: 'STT ' + s }).ingame;
  [...$('#kc').children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === D.kieu)));
  $('#kc').hidden = tm && chon; $('#gct').hidden = chon; $('#gcn').hidden = !chon; $('#gch').hidden = $('#gcx').hidden = !tm || !chon; $('#gcb').hidden = tm && chon;
  if (chon) { $('#gch').textContent = tm ? 'Chọn người team ' + (D.mo + 1) : ''; $('#gcs').textContent = tm ? 'Chọn người đang ở team khác thì người đó chuyển sang team này' : D.nho ? 'Đã chọn sẵn ' + D.nho + ' người như lần trước' : 'Chọn người đã đánh giải'; gcDs(); }
  else $('#gct').innerHTML = out(h`<div class="gct-d"><label for="gctong"><b>Tổng kim chia</b></label><span class="gct-o"><input id="gctong" inputmode="decimal" autocomplete="off" value="${D.tong > 0 ? so(D.tong) : ''}"> kim</span></div>
  ${D.t.map((t, i) => h`<section class="gct-t"><div class="gct-d"><b>Team ${i + 1}</b><span class="gct-o"><input class="ptr" id="gptl${i}" data-gp="${i}" inputmode="decimal" autocomplete="off" maxlength="5" value="${t.p > 0 ? so(t.p) : ''}" aria-label="Tỷ lệ team ${i + 1}, phần trăm"> %</span></div><div class="gct-d"><span class="sub" id="gm${i}"></span><b class="ok" id="gk${i}"></b></div>
  ${[...t.ds].map(s => h`<div class="gct-n"><span>${s}. ${ten(s)}</span><span class="sub" id="gp${s}"></span></div>`)}<div class="gct-b"><button type="button" class="btn nhat" data-a="gcMoTeam" data-v="${i}">Chọn người</button>${i > 1 && h`<button type="button" class="btn" data-a="gcBoTeam" data-v="${i}">Bỏ team</button>`}</div></section>`)}
  ${D.t.length < 3 && h`<button type="button" class="btn nhat gct-them" data-a="gcThemTeam">+ Thêm team ${D.t.length + 1}</button>`}`);
  gcKQ();
}
/** Mở phần chọn người của 1 team, hoặc quay lại (v = -1) */
function gcMoTeam(v) { const cu = DGC.mo; DGC.mo = +v; $('#dloi').hidden = true; if (DGC.mo >= 0) { $('#timc').value = ''; DGC.dau = new Set(DGC.t[DGC.mo].ds); } gcVe(); const e = DGC.mo >= 0 ? $('#gch') : dlg.querySelector('[data-a=gcMoTeam][data-v="' + cu + '"]'); if (e) { e.focus({ preventScroll: true }); if (DGC.mo < 0) e.scrollIntoView({ block: 'center' }); else dlg.scrollTop = 0; } }
function gcNhap(t) {
  if (t.id === 'gctong') DGC.tong = soNhap(t.value) || 0;
  else { const i = +t.dataset.gp, v = Number(t.value.trim().replace(',', '.')), p = v > 0 && v <= 100 ? Math.round(v * 100) / 100 : 0; DGC.t[i].p = p; if (DGC.t.length === 2 && p && p < 100) { const k = 1 - i; DGC.t[k].p = Math.round((100 - p) * 100) / 100; $('#gptl' + k).value = so(DGC.t[k].p); } }
  gcKQ();
}
function gcTich(stt, on) {
  if (DGC.kieu !== 'team') { if (on) DGC.chon.add(stt); else DGC.chon.delete(stt); }
  else { DGC.t.forEach(t => t.ds.delete(stt)); if (on) DGC.t[DGC.mo].ds.add(stt); }
  const y = $('#cl').scrollTop; gcDs(); gcKQ(); $('#cl').scrollTop = y; const o = $('#cl [data-gc="' + stt + '"]'); if (o) o.focus({ preventScroll: true });
}
async function gcLuuDo(v, d, nut) {
  const ds = gcTinh().filter(x => x.kim > 0), q = { week: S.x.week.sheet, ma: DGC.c.ma, maLenh: DGC.lenh, ds }; if (DGC.kieu === 'team') { const l = gcSai(); if (l) return dgLoi(l); q.tl = DGC.t.map(t => t.p); }
  if (await dgGuiNut(nut, () => goi('chiaGiai', q))) await dgXong('Đã ghi thưởng cho ' + ds.length + ' người');
}

/* ----- thanh ghim: đổi bộ lọc thì đưa danh sách lên ngay dưới thanh ----- */
function cuonGhim(ep) { const m = $('#moc'), g = $('.g1'); if (!m) return; const y = m.getBoundingClientRect().top + scrollY - (g ? g.offsetHeight : 0); if (ep || scrollY > y) scrollTo({ top: y, behavior: ep && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto' }); }
async function veGhim(ep) { const c = $('.hang-l .ch-dg'), l = c ? c.scrollLeft : 0; await ve(); const m = $('.hang-l .ch-dg'); if (m) m.scrollLeft = l; cuonGhim(ep); }

/* ----- trang Lương: số liệu thu gọn và hàng lọc ----- */
function lgSoLieu(x, T, cong, chi) {
  const i = v => h`<button type="button" class="ibtn" data-a="infoTip" data-v="${v}" aria-label="Vì sao">i</button>`, m = ic('phai', 12, 2.8), so1 = (t, v, c) => h`<b class="pg-val ${c} ${so(v).length > 7 ? 'dai' : ''}">${so(v)}</b>`;
  const o = (t, v, ma, c) => h`<button type="button" class="pg-cell" data-a="dsInfo" data-v="${ma}"><span class="pg-label">${t}${m}</span>${so1(t, v, c)}</button>`;
  return h`<div class="tren-l"><div class="phat-l"><span>Lương phát${i(`lp|${T.canPhat}|${T.conLai}|${T.tongThuong}`)}</span><b>${so(T.canPhat)} <small>kim</small></b></div><button type="button" class="cong-l" data-a="dsInfo" data-v="cong"><span>Tổng công${m}</span><b>${so(cong)}</b></button></div>
  <div class="ghim g1"><div class="so4">${o('Thu', T.thu, 'THU', 'ok')}${o('Thưởng', T.tongThuong, 'RIENG', 'ok')}${o('Chi', T.chi, 'CHI', 'bad')}<div class="pg-cell"><span class="pg-label">Còn lại${i(`cl|${T.thu}|${T.chi}|${T.thuongTru || 0}`)}</span>${so1('', T.conLai, '')}</div></div></div>
  ${chi ? h`<div class="gia-l" role="group" aria-label="Kim 1 công">${x.loai.map((l, k) => l !== 'BOSS' && h`<span class="${lop(l)}"><i>${tenL(l)}</i><b>${so(x.gia[k])}</b></span>`)}</div>` : h`<div class="k1-l"><span>Kim 1 công${i(`k1c|${T.conLai}|${cong}|${T.donGia}`)}</span><b>${so(lamTronCong(T.donGia))} kim</b></div>`}`;
}
const lgKhop = (cv, stt, zalo, cong) => cv === 'all' || (cv === 'co' ? !!cong : cv === 'khong' ? !cong : cv === 'chung' ? haiZalo(zalo).length > 1 : itKhop(stt));
function lgLoc(on, theoBuoi, cv, L) {
  const n = (v, t) => h`<button type="button" data-a="locBo" data-v="${v}" aria-pressed="${cv === v ? 'true' : 'false'}">${t} <b>${L.filter(r => (v === 'it' ? itSo(r.stt) : lgKhop(v, r.stt, r.zalo, +r.goc || +r.tongKim))).length}</b></button>`;
  return h`<div class="moc" id="moc"></div><div class="ghim g2l ${on ? '' : 'mot'}"><div class="hang-l ${S.timMo || S.timL ? 'mo' : ''}"><button type="button" class="tron kinh" data-a="timMo" aria-label="Tìm người">${svgTim}</button>
  <label class="timo">${svgTim}<input id="timL" type="search" placeholder="Tìm ingame, Zalo, STT" aria-label="Tìm theo tên ingame, tên zalo hoặc số thứ tự" autocomplete="off" value="${S.timL || ''}">${nutXoa}</label><button type="button" class="tron tat" data-a="timMo" aria-label="Đóng ô tìm">${ic('dong', 20, 2.2)}</button>
  ${!theoBuoi && h`<div class="ch-dg" role="group" aria-label="Lọc danh sách">${n('all', 'Tất cả')}${n('co', 'Đã chấm')}${n('khong', 'Chưa chấm')}${n('chung', 'Chung acc')}${co('CHAM_CONG') && n('it', 'Ít hoạt động')}</div>`}</div>${!theoBuoi && cv === 'it' && itHang(L.map(r => r.stt))}
  <p class="sub" id="demL" role="status" hidden></p></div>`;
}
function lgSau() { locLuong(); cbTai(); if (S.moRaSoat) { S.moRaSoat = 0; if (co('TINH_LUONG') && !S.x.daChot) raSoatMo(true).catch(e => bao(e.message)); } }
function timMoDo() { const g = $('.hang-l'); S.timMo = !g.classList.contains('mo'); g.classList.toggle('mo', S.timMo); if (S.timMo) return $('#timL').focus({ preventScroll: true }); S.timL = ''; $('#timL').value = ''; locLuong(); }

/* ----- chấm công: số người, số công (công = tổng hệ số người có mặt) ----- */
const congCua = (r, i) => (+r.cham[i] || 0) * (+r.heSo || 1), soCong = (x, i) => i < 0 ? 0 : Math.round(x.rows.reduce((a, r) => a + congCua(r, i), 0) * 100) / 100;
function dsCham(v) {
  const x = S.x, i = x.cot.indexOf(v + '@' + S.ngay), L = i < 0 ? [] : x.rows.filter(r => +r.cham[i] > 0).sort((a, b) => a.stt - b.stt); dlg.classList.remove('giua');
  tam('Đã chấm "' + ((x.events.find(e => e.Event_ID === v) || {}).Ten_Hoat_Dong || '') + '"', L.length + ' người, ' + so(soCong(x, i)) + ' công', h`<div class="plist">${L.map(r => { const c = congCua(r, i); return h`<div class="prow dc"><span>${r.stt}. ${r.ten}</span>${c === 1 ? h`<i>1 công</i>` : h`<b>${so(c)} công</b>`}</div>`; })}${!L.length && h`<p class="none">Chưa có ai.</p>`}</div>`);
}

/* ----- việc cần làm (nút chuông) ----- */
const soGap = () => S.viec.filter(v => v.gap).length;
async function veViec() {
  const L = S.viec, n = soGap(), nut = { Duyet: 'Chọn', ChamCong: 'Chấm' };
  const nhom = (t, c, ds) => ds.length > 0 && h`<section class="nh-tc"><div class="dau-tc"><h2 class="${c}">${t}</h2></div><div class="ds">${ds.map(v => h`<div class="dg-q viec"><span><strong>${v.noiDung}</strong><span class="sub">${v.phu || ''}</span></span><button type="button" class="btn sm ${v.gap ? 'main' : 'nhat'}" data-a="viec" data-v="${L.indexOf(v)}">${v.nut || nut[v.toi] || 'Xem'}</button></div>`)}</div></section>`;
  return [(S.bang.length > 1 ? 'Bang ' + tenBang() + ': ' : '') + (n ? n + ' việc cần làm ngay.' : L.length ? 'không có việc gấp.' : 'đã xong hết.'), h`${nhom('Cần làm ngay', 'bad', L.filter(v => v.gap))}${nhom('Khi rảnh', '', L.filter(v => !v.gap))}${!L.length && h`<p class="none">Không còn việc nào.</p>`}<button class="btn wide" data-a="chuong">Kiểm tra lại</button>`];
}
async function viecMo(v) {
  const w = S.viec[+v]; if (!w) return ve(); if (w.loai === 'TAI_NGUYEN') return MK_A.tnMo(); if (w.toi === 'ThuongMai') return den(w.loai === 'TIEN_XEM' ? 'giatien' : 'thuongmai'); if (w.toi === 'GiaHan') return den('giahan');
  if (w.loai === 'TIN_LOI') { if (!await hoi('Gửi lại ' + w.soLuong + ' tin lỗi?', h`<p>${w.bang}, ${w.phu.toLowerCase()}.</p>`, 'Gửi lại')) return; const r = await goi('guiLaiLoi', { guild: w.guild, week: w.week }); bao(r.gui ? 'Đã gửi lại ' + r.gui + ' tin' + (r.loi ? ', còn ' + r.loi + ' tin lỗi' : '') : 'Chưa gửi được, thử lại sau'); await chuong(); return; }
  if (S.g !== w.guild) { S.g = w.guild; nho.ghi('vl_g', S.g, true); S.tvN = null; S.files = []; } S.wtv = ''; S.tg = ''; S.nb = {};
  if (w.week) { const s = w.week; S.ngay = w.ngay || '20' + s.slice(4, 6) + '-' + s.slice(2, 4) + '-' + s.slice(0, 2); if (S.ngay > homNay()) S.ngay = homNay(); S.x = null; } if (w.ev) S.ev = w.ev;
  if (w.loai === 'CHUA_PHAT') { S.wpl = w.week; PL.vua.clear(); S.plLoc = 'khong'; S.timPL = ''; } if (w.loai === 'CHUA_CHOT') S.moRaSoat = 1; if (w.loai === 'CHUA_NOI_ZALO') { S.loc = 'khong'; S.tim = ''; }
  if (w.tab === 'daugia') nho.ghi('vl_dgp', w.san ? 'san' : 'tay', true); if (w.san) SD.loc = w.loai === 'SAN_CHO' ? 'cho' : '';
  if (w.loai === 'CHUA_NHAN' || w.loai === 'TON_LAU') DG = { loc: '', xem: w.loai === 'TON_LAU' ? 'ton' : 'ban', no: w.loai === 'CHUA_NHAN' };
  if (w.loai === 'DON_MOI') S.dmXong = ''; if (w.tab) S.luongTab = w.tab; den({ Duyet: 'kiemten', ChamCong: 'cham', Luong: 'luong', ThanhVien: 'tv', DuyetMoi: 'duyetmoi', ItDi: 'itdi' }[w.toi] || 'cham');
}

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'tcKim' || t.id === 'tcLy') tcVe(); else if (t.id === 'gn') { const L = t.value.split('\n').filter(x => x.trim()); DGF.ds = L.length > 1 ? L.map(dgDoc) : null; if (L.length === 1) { const r = dgDoc(L[0]); DGF.knb = !!r.knb; DGF.stt = r.stt; dlg.querySelectorAll('[name=n]').forEach(i => { i.checked = i.value === (r.n || DG.loc); }); $('#dvp').value = r.knb ? '' : r.vp; $('#dsl').value = r.sl; $('#dai').value = r.ai; $('#dkim').value = r.kim ? so(r.kim) : ''; } dgVe(); }
  else if (['dvp', 'dsl', 'dkim'].includes(t.id)) dgVe(); else if (t.id === 'timng') dgVeNguoi(); else if (t.id === 'tl') giaiVe(); else if (t.id === 'timc') gcDs(); else if (t.id === 'gctong' || t.dataset.gp) gcNhap(t);
  else if (t.dataset.gt) { DGC.tien[+t.dataset.gt] = soNhap(t.value); gcKQ(); }
});
document.addEventListener('change', e => { if (e.target.name === 'quy' && $('#tcCon')) tcVe(); const v = e.target.dataset && e.target.dataset.gc; if (v == null || !DGC) return; gcTich(+v, e.target.checked); });
const DG_A = {
  lai2: () => moLinkXem(),
  tcLoc: v => { S.tcLoc = v; return veGhim(); }, tcNhay: v => { S.tcLoc = v; return veGhim(true); }, plNhay: v => { S.plLoc = v; PL.vua.clear(); return veGhim(true); }, timMo: timMoDo,
  dgXem: v => { DG.xem = v; DG.no = false; return ve(); }, dgLoc: v => { DG.loc = v === DG.loc ? '' : v; return ve(); }, dgNo: () => { DG.xem = 'ban'; DG.no = !DG.no; return ve(); }, dgThem: () => dgForm(), dgSua: v => dgForm(dgCua(v), 'sua'), dgBan: v => dgForm(dgCua(v), 'ban'), dgXoa: dgXoaDo,
  dgNhan: async v => { const k = dgCua(v); if (!await hoi('Đã nhận ' + so(k.kim) + ' kim?', h`<p>${k.ai} trả tiền ${k.vp}. Lương không đổi, chỉ ghi nhận đã thu.</p>`, 'Đã nhận')) return; await goi('nhanKim', { id: v, nhan: true }); await dgXong('Đã nhận ' + so(k.kim) + ' kim từ ' + k.ai); },
  dgKieu: v => { DGF.knb = !!v; dgVe(); }, dgDung: v => { $('#dkim').value = so(+v); dgVe(); }, dgLuu: dgLuuDo, dgMoNguoi, dgDongNguoi: () => $('#ngd').close(), dgChon: (v, d) => { $('#dai').value = v; DGF.stt = +d.s || 0; $('#ngd').close(); dgVe(); },
  dgGiai: v => giaiForm(v, DG.d.giai, ve), giaiSua: v => giaiForm(v, lvDs.giai, async () => { await ve(); await lvDanhSach(); }, lvDanhSach, true), giaiXoa: v => giaiXoaDo(v), giaiLuu: giaiLuuDo, gcMo: gcForm, gcKieu: v => { DGC.kieu = v; DGC.mo = -1; gcVe(); }, gcLuu: gcLuuDo, gcMoTeam, gcThemTeam: () => { DGC.t.push({ p: Math.max(0, Math.round((100 - DGC.t.reduce((a, t) => a + (t.p || 0), 0)) * 100) / 100), ds: new Set() }); gcVe(); $('#gptl' + (DGC.t.length - 1)).focus(); }, gcBoTeam: v => { const x = DGC.t.splice(+v, 1)[0], c = DGC.t[DGC.t.length - 1]; c.p = Math.round(((c.p || 0) + (x.p || 0)) * 100) / 100; gcVe(); }, gcGo: async v => { if (!await hoi('Gỡ lần chia này?', h`<p>Kim quay lại mục chờ chia.</p>`, 'Gỡ', 'red')) return; await goi('goChiaGiai', { week: S.x.week.sheet, lenh: v }); await dgXong('Đã gỡ, kim quay lại chờ chia'); }
};

/* ----- link riêng trong phiếu Zalo: #xem=<mã>.<ngày chủ nhật ddmmyy>. Chỉ xem, không lưu mã vào máy, không đụng tới tài khoản quản trị đang đăng nhập ----- */
const linkXem = () => location.hash.match(/^#xem=(\d{1,4}_[a-z0-9]{1,24}_[a-z0-9]{1,24}_\d{3})(?:\.(\d\d)(\d\d)(\d\d))?$/i);
const veAppChinh = () => { history.replaceState(null, '', location.pathname); location.reload(); };
async function moLinkXem() {
  const m = linkXem(); if (!m) return veAppChinh();
  S.xemLink = m[0]; if (dlg.open) dlg.close();
  const cn = d => { const t = Date.parse(d + 'T00:00Z'); return t + (7 - (new Date(t).getUTCDay() || 7)) * 864e5; };
  const doi = m[2] ? Math.round((cn('20' + m[4] + '-' + m[3] + '-' + m[2]) - cn(homNay())) / 6048e5) || 0 : null; // link không ghi ngày: máy chủ chọn tuần lương gần nhất
  app.innerHTML = out(h`<div class="login"><p class="sub">Đang mở phiếu...</p></div>`);
  await moPhieu({ ma: m[1].toLowerCase() }, { doi });
}
