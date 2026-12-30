/* Mật khẩu xem lương của người chơi (tạo, nhập, đổi từ mật khẩu tạm), phần mật khẩu trong Sửa thành viên, và trang Nhật ký thao tác.
   Nạp trước app1.js nên chỉ khai báo, không gọi gì ngay. Kiểu dáng: cuối form.css. */

const matIc = mo => new Raw(`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>${mo ? '' : '<path d="M4 4l16 16"/>'}</svg>`);
/** Ô mật khẩu có con mắt để hiện hoặc ẩn */
const oMat = (ten, a, v = '', hien = false) => h`<span class="mk-o"><input name="${ten}" type="${hien ? 'text' : 'password'}" value="${v}" ${new Raw(a)}><button type="button" data-a="mkHien" aria-label="${hien ? 'Ẩn' : 'Hiện'} mật khẩu">${matIc(hien)}</button></span>`;

/* ----- máy đã nhớ: khoá máy theo mã định danh, và STT nào ứng với mã nào ----- */
const mayDoc = () => { try { return JSON.parse(nho.doc('vl_may') || '{}'); } catch { return {}; } };
const mayCua = q => { const o = mayDoc(); return o[q.ma || o[q.guild + '|' + q.stt]] || ''; };
function mayNho(ma, may, q) { const o = mayDoc(); o[ma] = may; if (q.guild) o[q.guild + '|' + q.stt] = ma; nho.ghi('vl_may', JSON.stringify(o), true); }

/** Mở phiếu lương. q: { ma } hoặc { guild, stt }; t: { doi, luu: nhớ là người của máy này, may: khoá tạm khi còn dùng mật khẩu tạm } */
async function moPhieu(q, t = {}) {
  const doi = t.doi; let r; try { r = await gui({ action: 'xemMa', ...q, ...(doi != null && { doi }), may: t.may || mayCua(q) }); } catch (e) { return mkKhung('Chưa mở được', '', h`<p class="kh-giua">${e.message}</p><button type="button" class="kh-nut" data-mk="lai">Thử lại</button>`, () => moPhieu(q, t)); }
  if (r.code === 'TAO_MK' || r.code === 'CAN_MK') return mkVao(r.code === 'TAO_MK' ? 'tao' : 'vao', q, { ...t, ai: r });
  if (r.code === 'DA_ROI') return mkKhung('Không vào được', '', h`<p class="kh-giua">Bạn không còn trong danh sách bang nên không xem được trang lương.</p><p class="kh-phu giua">Nếu có nhầm lẫn, liên hệ Thư ký bang.</p>`);
  if (r.code === 'MA_SAI' && q.ma) { const o1 = mayDoc(), k = Object.keys(o1).find(x => x.includes('|') && o1[x] === q.ma); if (k) { const [guild, stt] = k.split('|'); return moPhieu({ guild, stt: +stt }, t); } } // thư ký cấp mã định danh mới: máy đã nhớ vẫn nhận ra người
  if (r.code === 'MA_SAI' && !S.xemLink && linkBang() && q.ma && q.ma === nho.doc('vl_ma')) { nho.xoa('vl_ma'); return veTimMa('Mã cũ trên máy này đã được cấp lại. Gõ STT hoặc tên để vào.'); } // mở link chung của bang bằng máy nhớ mã cũ: cho tìm lại, không báo mã sai
  if (!r.ok) return S.xemLink || q.guild ? mkKhung('Chưa mở được', '', h`<p class="kh-giua">Link hoặc mã này không còn dùng được, có thể mã đã được cấp lại.</p><p class="kh-phu giua">Liên hệ Thư ký bang để lấy link mới.</p>`) : veNhapMa('Mã không đúng. Liên hệ thư ký bang để được cấp lại mã.');
  if (q.guild && r.ma && !t.may && mayCua(q) && mayDoc()[q.guild + '|' + q.stt] !== r.ma) mayNho(r.ma, mayCua(q), q);
  S.ca = r; S.maRieng = r.ma || q.ma; S.mayTam = t.may || ''; S.caDoi = r.tuan ? r.tuan.doi : doi || 0;
  if (t.luu) { nho.ghi('vl_vt', 'player', true); nho.ghi('vl_ma', S.maRieng, true); }
  if (S.vaoSan) return sdVao(); scrollTo(0, 0); vePersonal(); lxMo(); gdMoi();
}
function mkKhung(tieu, phu, than, lai) {
  document.title = 'Xem công và lương - Điểm Danh Jx1'; hdDon();
  app.innerHTML = out(h`<div class="smon"><h1 class="sm-an-chu">Sổ Lương Bang</h1>${new Raw(SM_MAI)}<div class="sm-giay"><div class="kh-dau"><h2>${tieu}</h2>${phu && h`<p>${phu}</p>`}</div>${new Raw(SM_VACH)}${than}<div class="sm-nut"><button type="button" data-a="doiVaiTro">${lai || !phu ? 'Về trang đầu' : 'Không phải tôi, nhập lại'}</button></div></div><div class="sm-mep"></div></div>`);
  const n = app.querySelector('[data-mk=lai]'); if (n) n.onclick = lai; scrollTo(0, 0);
}
const MK_GOI = { tao: 'taoMK', vao: 'vaoMK', doi: 'doiMK' }, MK_NUT = { tao: 'Tạo và xem lương', vao: 'Xem lương', doi: 'Đổi và xem lương' }, mkNut = k => (S.vaoSan ? MK_NUT[k].replace(/xem lương/i, m => (m[0] === 'X' ? 'Vào sàn đấu' : 'vào sàn đấu')) : MK_NUT[k]), MK_NHO = 'Liên hệ Thư ký bang để được cấp lại mật khẩu.';
/** kieu: tao (lần đầu) | vao (máy lạ) | doi (đang dùng mật khẩu tạm). t.con: số lần mật khẩu tạm còn dùng được */
function mkVao(kieu, q, t) {
  const x = t.ai, moi = kieu !== 'vao', ten = h`<div class="sm-ai mk-ai"><strong>Đại Hiệp ${x.ingame}</strong><span>Bang <b>${x.bang}</b> · STT <b>${x.stt}</b></span></div>`;
  mkKhung(kieu === 'tao' ? 'Tạo mật khẩu' : kieu === 'vao' ? 'Nhập mật khẩu' : 'Đổi mật khẩu', kieu === 'tao' ? 'Chỉ làm 1 lần' : kieu === 'vao' ? mayCua(q) ? 'Mật khẩu của bạn đã được cấp lại' : 'Máy này chưa được nhớ' : 'Đại Hiệp ' + x.ingame,
    h`${kieu === 'doi' ? h`<div class="mk-cb" role="status"><b>${t.con ? 'Bạn đang dùng mật khẩu tạm' : 'Đây là lần dùng cuối'}</b>${t.con ? 'Còn dùng được ' + t.con + ' lần. Tạo mật khẩu mới ngay để không bị khoá.' : 'Tạo mật khẩu mới thì mới xem tiếp được lương.'}</div>` : ten}
    <form id="fmk" class="kh-form"><label>${moi ? 'Mật khẩu mới' : 'Mật khẩu của bạn'}${oMat('mk', `required maxlength="40" autocapitalize="none" spellcheck="false" autocomplete="${moi ? 'new' : 'current'}-password" enterkeyhint="${moi ? 'next' : 'go'}"`)}</label>
    ${moi && h`<label>Nhập lại mật khẩu${oMat('mk2', 'required maxlength="40" autocapitalize="none" spellcheck="false" autocomplete="new-password" enterkeyhint="go"')}</label>`}
    ${moi && h`<p class="kh-phu">${kieu === 'tao' ? 'Từ 6 ký tự.' : 'Từ 6 ký tự, khác mật khẩu tạm.'}</p>`}<p class="kh-loi" role="alert" hidden></p><button class="kh-nut">${mkNut(kieu)}</button>
    ${kieu === 'vao' && h`<p class="kh-phu giua">Quên mật khẩu? Liên hệ Thư ký bang để được cấp lại.</p>`}</form>${kieu === 'doi' && t.con > 0 && h`<div class="sm-nut"><button type="button" data-mk="sau">Để sau, ${S.vaoSan ? 'vào sàn' : 'xem lương'} trước</button></div>`}`);
  const f = $('#fmk'), loi = f.querySelector('.kh-loi'), nut = f.querySelector('.kh-nut'), bao1 = s => { loi.hidden = !s; loi.textContent = s; }, sau = app.querySelector('[data-mk=sau]');
  if (sau) sau.onclick = () => { sau.disabled = true; moPhieu(q, { ...t, luu: t.luu }); };
  f.onsubmit = async e => {
    e.preventDefault(); if (nut.disabled) return; const d = Object.fromEntries(new FormData(f)), mk = d.mk.trim(); bao1('');
    if (moi && mk.length < 6) return bao1('Mật khẩu cần từ 6 ký tự.'); if (moi && mk !== d.mk2.trim()) return bao1('Hai ô mật khẩu chưa giống nhau.'); if (!mk) return;
    nut.disabled = true; nut.textContent = 'Đang mở...'; let r;
    try { r = await gui({ action: MK_GOI[kieu], ...q, mk, ...(kieu === 'doi' && { may: t.may }) }); } catch (er) { r = { code: 'LOI', message: er.message }; }
    if (r.ok) {
      if (r.tam) return mkVao('doi', q, { ...t, may: r.may, con: r.con });
      mayNho(r.ma, r.may, q); await moPhieu(q, { doi: t.doi, luu: t.luu }); return bao(kieu === 'vao' ? 'Đã nhớ máy này' : 'Đã lưu mật khẩu, máy này sẽ nhớ bạn');
    }
    if (r.code === 'DA_ROI' || r.code === 'MA_SAI') return moPhieu(q, t);
    if (kieu === 'tao' && r.code === 'CAN_MK') { mkVao('vao', q, t); const l = $('#fmk .kh-loi'); l.hidden = false; l.textContent = 'Tên này vừa được tạo mật khẩu trên máy khác. Không phải bạn thì liên hệ Thư ký bang.'; return; }
    if (kieu === 'doi' && r.code === 'CAN_MK') { mkVao('vao', q, { ...t, may: '' }); const l = $('#fmk .kh-loi'); l.hidden = false; l.textContent = 'Đã quá 30 phút. Nhập lại mật khẩu tạm.'; return; }
    nut.disabled = false; nut.textContent = mkNut(kieu);
    bao1(r.code === 'SAI_MK' ? 'Mật khẩu chưa đúng. Còn ' + r.con + ' lần thử. ' + MK_NHO : r.code === 'KHOA' ? 'Sai quá nhiều lần, đợi ' + r.phut + ' phút rồi thử lại. ' + MK_NHO : r.code === 'TAM_HET' ? 'Mật khẩu tạm đã dùng đủ 5 lần. ' + MK_NHO : r.message || 'Chưa vào được, thử lại.');
  };
}

/* ----- Sửa thành viên: xem, chép gửi lại, cấp mã 6 số ----- */
let MKT = null;
async function mkTai(v) { const e = $('#mkb'); if (!e) return; MKT = null; try { const r = await goi('xemMK', { stt: +v }, 1); MKT = { ...r, stt: +v, hien: false }; } catch (er) { MKT = { stt: +v, loi: er.message }; } mkVe(); }
function mkVe() {
  const e = $('#mkb'), x = MKT; if (!e || !x) return; const luc = x.luc && fmLuc(x.luc);
  e.innerHTML = out(h`<div><b>Mật khẩu xem lương</b><span class="sub">${x.loi || (!x.co ? 'Người chơi chưa tạo' : x.tam ? 'Mật khẩu tạm, đã dùng ' + x.dung + '/' + x.toiDa + ' lần' : 'Tự tạo lúc ' + luc)}${x.khoa && ', đang khoá do nhập sai'}</span></div>
  ${x.co && (x.mk ? oMat('_xem', 'readonly data-nf aria-label="Mật khẩu xem lương"', x.mk, x.hien) : h`<p class="sub">Không đọc lại được mật khẩu này, cấp mã 6 số nếu người chơi quên.</p>`)}
  ${x.hoi ? h`<p class="sub">Mật khẩu đang dùng sẽ hết hiệu lực, các máy đã nhớ phải nhập lại. Vẫn cấp mã mới?</p><div class="g2"><button type="button" class="btn" data-a="mkCap" data-v="thoi">Thôi</button><button type="button" class="btn main" data-a="mkCap" data-v="ok">Cấp mã 6 số</button></div>`
    : !x.loi && h`<div class="${x.co && x.mk ? 'g2' : ''}">${x.co && x.mk && h`<button type="button" class="btn main" data-a="mkChep">Chép gửi lại</button>`}<button type="button" class="btn ${x.co ? '' : 'wide'}" data-a="mkCap">Cấp mã 6 số</button></div>`}
  ${x.tam && h`<p class="sub">Người chơi phải tự đổi mật khẩu mới. Đủ ${x.toiDa} lần chưa đổi thì mật khẩu tạm bị khoá.</p>`}`);
}

/* ----- lọc Mới: đang chờ duyệt, và mới vào bang trong 7 ngày ----- */
const TV_MOI = 7 * 864e5, tvMoi = t => !t.roiBang && !!t.vaoLuc && Date.now() - Date.parse(t.vaoLuc) < TV_MOI;
const tvCon = t => Math.max(1, Math.ceil((Date.parse(t.vaoLuc) + TV_MOI - Date.now()) / 864e5));
const ROI_GIU = 30 * 864e5, roiCon = t => (t.roiLuc ? Math.ceil((Date.parse(t.roiLuc) + ROI_GIU - Date.now()) / 864e5) : 30); // người rời bang còn hiện 30 ngày, sau đó chỉ ẩn khỏi danh sách, không xoá dữ liệu
const roiLoi = s => 'Số ' + s + ' được trả lại ngay để cấp cho người mới. Người này còn ở mục Rời bang 30 ngày để cho vào lại, lúc đó lấy số cũ hoặc số dự bị 101 đến 120. Công và lương cũ vẫn giữ.';
const roiPhu = t => 'Số cũ ' + t.sttCu + (t.roiLuc ? ', rời ' + ngan(new Date(Date.parse(t.roiLuc) + 252e5).toISOString().slice(0, 10)) + ', còn lưu ' + roiCon(t) + ' ngày' : '');
const tvTag = (t, cho) => h`<em class="tvt ${cho ? 'cho' : ''}">${t}</em>`;
const tvCho = d => h`<div class="row" data-k="${khoa(d.ingame) + ' ' + khoa(d.zalo)}"><div><strong>${d.ingame}${tvTag('Chờ', 1)}</strong><span class="sub">Zalo: ${d.zalo}</span><span class="sub">Gửi form ${fmLuc(d.luc)}</span>${d.canhBao.length > 0 && h`<span class="sub bad">Có tên gần trùng, xem kỹ trước khi duyệt</span>`}</div>${d.canhBao.length ? h`<a class="btn sm nhat" href="#duyetmoi">Xem</a>` : h`<button type="button" class="btn sm main" data-a="dmDuyet" data-v="${d.id}" aria-label="Duyệt ${d.ingame}">Duyệt</button>`}</div>`;

/* ----- Sao lưu mỗi đêm (chỉ tài khoản chủ) ----- */
let SLU = null;
const slLuc = t => { const v = new Date(t + 252e5).toISOString(); return v.slice(11, 16) + ', ' + ngan(v.slice(0, 10)); };
const slLay = async () => (SLU = await goi('xemSaoLuu', {}, 1));
/** Dòng phụ ở Cài đặt: hiện bản gần nhất, lấy số mới ở nền */
function slGan() {
  const chu2 = () => { const x = SLU && SLU.list.find(y => y.du); return x ? 'Bản gần nhất ' + slLuc(x.luc) : SLU ? 'Chưa có bản nào, tự chạy lúc 3 giờ sáng' : 'Giữ 7 đêm gần nhất'; };
  slLay().then(() => { const e = $('#slg'); if (e) e.textContent = chu2(); }).catch(() => {}); return chu2();
}
async function veSaoLuu() {
  if (!chu()) return ['', h`<p class="none">Chỉ tài khoản chủ xem được.</p>`]; const r = await slLay();
  return ['Tự chạy 3 giờ sáng, giữ ' + r.giu + ' đêm gần nhất', h`${S.bang.length > 1 && h`<p class="sub">Khôi phục cho bang đang chọn: <b>${tenBang()}</b></p>`}<div class="ds">${r.list.map(x => { const n = Object.keys(x.bang).length, co1 = x.bang[S.g] != null; return h`<div class="row"><div><strong>${tThu(thu(x.ngay))} ${ngan(x.ngay)}</strong><span class="sub ${x.du ? '' : 'bad'}">${x.du ? n + ' bang, đủ' : 'Chưa đủ, chỉ có ' + n + ' bang'}</span></div>${co1 && h`<button type="button" class="btn sm nhat" data-a="slXem" data-v="${x.ngay}" aria-label="Khôi phục đêm ${ngan(x.ngay)}">Khôi phục</button>`}</div>`; })}${!r.list.length && h`<p class="none">Chưa có bản nào. Bản đầu tiên chạy lúc 3 giờ sáng.</p>`}</div>`];
}
async function slXem(v) {
  const r = await goi('khoiPhuc', { ngay: v, xemTruoc: true, xacNhan: false }), L = r.list.filter(x => x.mat || x.doi), t = 'Bang ' + tenBang() + ', đêm ' + ngan(v), khac = x => [x.mat && 'thiếu ' + so(x.mat), x.doi && 'khác ' + so(x.doi)].filter(Boolean).join(', ');
  if (!L.length) return tam(t, 'So với hiện tại', h`<p class="none">Dữ liệu hiện tại giống hệt đêm đó, không cần khôi phục.</p>`);
  const k = await hoi('Đêm ' + ngan(v), h`<p>${t}. Chọn phần muốn đưa về như đêm đó:</p><div class="ds">${r.list.map(x => { const co1 = x.mat || x.doi; return h`<label class="ck slc"><input type="checkbox" name="p_${x.ma}" ${co1 ? '' : 'disabled'}><span><strong>${x.ten}</strong><span class="sub">${co1 ? 'So với đêm đó: ' + khac(x) : 'Không khác'}</span></span></label>`; })}</div><p class="sub">Những gì đã sửa sau đêm đó ở phần được chọn sẽ mất. Thứ mới thêm vẫn giữ nguyên.</p>${o('xacNhan', 'Gõ KHOI PHUC để xác nhận', '', 'required autocomplete="off" autocapitalize="characters" data-nf')}`, 'Khôi phục', 'red');
  if (!k) return; const phan = r.list.filter(x => k['p_' + x.ma]).map(x => x.ma); if (!phan.length) return bao('Chưa chọn phần nào, chưa đổi gì'); if (k.xacNhan.trim().toUpperCase() !== 'KHOI PHUC') return bao('Chưa gõ đúng KHOI PHUC, chưa đổi gì');
  const z = await goi('khoiPhuc', { ngay: v, phan, xacNhan: 'KHOI PHUC' }); bao('Đã khôi phục ' + so(z.so) + ' dòng'); S.x = null; S.tvN = null; await ve(); chuong();
}

/* ----- Nhật ký thao tác ----- */
const NK_LOAI = [['', 'Tất cả'], ['CONG', 'Chấm công'], ['LUONG', 'Lương'], ['TV', 'Thành viên'], ['CAI', 'Cài đặt']]; let NK = null, nkLuc = 0;
async function veNhatKy() {
  if (!NK || !NK.giu) { const [r, tn] = await Promise.all([goi('xemNhatKy', {}), goi('xemTaiNguyen', {}).catch(() => null)]); TN = tn; NK = { list: r.list, tiep: r.tiep, ngay: r.giu, loai: '', g: Date.now() - nkLuc < 9000 ? S.g : '', u: '' }; } NK.giu = false;
  const L = NK.list.filter(x => (!NK.loai || x.l === NK.loai) && (!NK.g || x.g === NK.g) && (!NK.u || x.u === NK.u)), ai = Array.from(new Set(NK.list.map(x => x.u))).sort(), tenG = g => (S.bang.find(b => b.id === g) || {}).ten || g, vn = t => new Date(t + 252e5).toISOString(), nhom = [];
  L.forEach(x => { const d = vn(x.t).slice(0, 10); if (!nhom.length || nhom[nhom.length - 1][0] !== d) nhom.push([d, []]); nhom[nhom.length - 1][1].push(x); });
  const chon = (k, nhan, ds) => h`<select data-nk="${k}" aria-label="${nhan}"><option value="">${nhan}</option>${ds.map(([v, t]) => h`<option value="${v}" ${NK[k] === v ? 'selected' : ''}>${t}</option>`)}</select>`, nay = homNay();
  return ['Lưu ' + NK.ngay + ' ngày gần nhất', h`${tnHop()}<div class="chips" role="group" aria-label="Lọc loại việc">${NK_LOAI.map(([v, t]) => h`<button class="lchip ${NK.loai === v ? 'on' : ''}" aria-pressed="${NK.loai === v ? 'true' : 'false'}" data-a="nkLoai" data-v="${v}">${t}</button>`)}</div><div class="g2 nkl">${chon('g', 'Mọi bang', S.bang.map(b => [b.id, b.ten]))}${chon('u', 'Mọi người', ai.map(a => [a, a]))}</div>
  ${nhom.map(([d, l]) => h`<section class="dsev"><h2 class="cdh">${d === nay ? 'Hôm nay, ' : d === cong(nay, -1) ? 'Hôm qua, ' : ''}${ngan(d)}</h2><div class="ds">${l.map(x => h`<div class="row nkr"><time>${vn(x.t).slice(11, 16)}</time><div><strong>${x.v}</strong><span class="sub">${x.u}${x.g && ' · ' + tenG(x.g)}</span></div></div>`)}</div></section>`)}
  ${!L.length && h`<p class="none">${NK.list.length ? 'Không có thao tác nào khớp bộ lọc.' : 'Chưa có thao tác nào trong những ngày này.'}</p>`}
  ${NK.tiep && h`<button type="button" class="btn wide" data-a="nkCu">Xem 7 ngày trước đó</button>`}`];
}
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.nk; if (k && NK) { NK[k] = e.target.value; NK.giu = true; ve(); } });

/* ----- tài nguyên máy chủ, đầu trang Nhật ký (chỉ tài khoản chủ) ----- */
let TN = null; const TN_DAU = '2026-12-27';
const tnMuc = p => p >= 100 ? 'het' : p >= 80 ? 'gan' : '', thanhV = (p, c) => h`<i class="tvh ${c || ''}"><i style="width:${Math.min(100, Math.max(p > 0 ? 1 : 0, p))}%"></i></i>`;
const TN_TEN = { xemMa: 'Người chơi mở phiếu', vaoMK: 'Người chơi đăng nhập', taoMK: 'Tạo mật khẩu', sanNC: 'Người chơi xem sàn đấu', traGia: 'Trả giá', ghiXem: 'Đếm lượt xem', timNguoi: 'Tìm tên', nhacViec: 'Nút chuông', xem: 'Trang Chấm công, Lương', dsThanhVien: 'Danh sách, Phát lương', xemThang: 'Xem theo tháng', xemTongKet: 'Bảng tổng kết', xemDauGia: 'Thu chi, đấu giá', xemSan: 'Sàn đấu (thư ký)', raSoat: 'Rà soát', chotLuong: 'Chốt lương', tickPhat: 'Đánh dấu đã phát', chamBangTay: 'Chấm công', suaCong: 'Sửa công', chonTen: 'Chọn tên', suaTV: 'Sửa thành viên', guiNgay: 'Gửi tin Zalo', xemNhatKy: 'Nhật ký', toi: 'Mở app', docAnh: 'Đọc ảnh', capMa: 'Cấp mã định danh', _saoLuu: 'Sao lưu mỗi đêm', khoiPhuc: 'Khôi phục',  _nen: 'Hẹn giờ tự chạy', _zalo: 'Zalo Bot' };
/** Các chức năng tốn nhiều lượt đọc nhất hôm nay; chức năng lẻ gom vào Việc khác */
function tnTheo() {
  const D = {}; (TN.theo || []).forEach(x => { const t = TN_TEN[x.t] || 'Việc khác', o = D[t] = D[t] || { t, d: 0, n: 0 }; o.d += x.d; o.n += x.n; }); const L = Object.values(D).filter(x => x.d).sort((a, b) => b.d - a.d).slice(0, 6);
  return L.length ? h`<strong>Tốn lượt đọc nhất hôm nay</strong><div class="ds">${L.map(x => h`<div class="row"><span><strong>${x.t}</strong><span class="sub">${so(x.n)} lần, mỗi lần khoảng ${so(Math.round(x.d / Math.max(1, x.n)))}</span></span><b>${so(x.d)}</b></div>`)}</div>` : '';
}
const tnPt = x => Math.max(x.d / TN.doc, x.g / TN.ghi) * 100;
function tnHop() {
  if (!TN) return ''; const x = TN.homNay, m = tnMuc(tnPt(x)), dong = (t, a, b) => h`<span class="tnd"><span>${t}</span><span><b>${so(a)}</b> / ${so(b)}</span>${thanhV(a / b * 100, tnMuc(a / b * 100) || 'ok')}</span>`;
  return h`<button type="button" class="box tnb" data-a="tnMo"><span class="tnh"><strong>Tài nguyên hôm nay</strong><b class="${m || 'ok'}">${m === 'het' ? 'Vượt mức miễn phí' : m ? 'Sắp hết mức miễn phí' : 'Miễn phí'}</b></span>${dong('Lượt đọc', x.d, TN.doc)}${dong('Lượt ghi', x.g, TN.ghi)}<span class="sub">Tính lại lúc ${TN.gio}:00 mỗi ngày. Bấm để xem ${TN.giu} ngày.</span></button>`;
}

/* ----- Lượt xem công và lương ----- */
const LX_NUT = [['DD', 'Công từng hoạt động', 'Công từng hoạt động'], ['CT', 'Cách tính kim', 'Cách tính kim'], ['TT', 'Xem tuần trước', 'Xem tuần trước'], ['NK', 'Ngân khố bang', 'Ngân khố bang']];
// phía người chơi: báo đã mở (30 phút gộp 1 lần), đã xem tuần đã chốt, đã bấm nút nào (mỗi nút 1 lần mỗi tuần). Báo hỏng thì bỏ qua, không làm phiền người xem
let lxCho = new Set(), lxHen = 0;
const lxDoc = () => { try { return JSON.parse(nho.doc('vl_lx') || '{}'); } catch { return {}; } }, lxTuan = () => cong(homNay(), 2 - thu(homNay()));
async function lxGui(p) {
  const ma = S.maRieng, may = S.mayTam || mayCua({ ma }); if (!ma || !may) return false;
  try { return !!(await gui({ action: 'ghiXem', ma, may, ...p })).ok; } catch { return false; }
}
function lxLuu(ma, f) { const o = lxDoc(), w = lxTuan(), x = o[ma] && o[ma].w === w ? o[ma] : { w, t: o[ma] ? o[ma].t : 0, c: o[ma] ? o[ma].c : '', k: [] }; f(x); o[ma] = x; nho.ghi('vl_lx', JSON.stringify(o), true); }
async function lxMo() {
  const x = S.ca, ma = S.maRieng, cu = lxDoc()[ma] || {}, p = {}; if (!x || S.caDoi > 0) return;
  if (!(Date.now() - (cu.t || 0) < 18e5)) p.mo = 1; if (x.daChot && S.caDoi >= -1 && cu.c !== x.week.sheet) p.chot = x.week.sheet;
  if ((p.mo || p.chot) && await lxGui(p)) lxLuu(ma, o => { if (p.mo) o.t = Date.now(); if (p.chot) o.c = p.chot; });
}
function lxBam(k) { const cu = lxDoc()[S.maRieng]; if (lxCho.has(k) || (cu && cu.w === lxTuan() && cu.k.includes(k))) return; lxCho.add(k); clearTimeout(lxHen); lxHen = setTimeout(lxXa, 3000); }
async function lxXa() { const k = [...lxCho], ma = S.maRieng; lxCho = new Set(); clearTimeout(lxHen); if (k.length && await lxGui({ k })) lxLuu(ma, o => { o.k = o.k.concat(k); }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) lxXa(); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-a=piTip],[data-a=hdInfo]'); if (b && S.ca && b.closest('.smon')) lxBam(b.dataset.a === 'hdInfo' ? 'DD' : /^(thu|chi|thuong|conlai|phat)$/.test(b.dataset.v) ? 'NK' : 'CT'); });

// phía quản trị
let LX = null, lxTab = 'chua', lxLui = '0'; const lxDa = x => x.n > 0 || x.c > 0;
function lxDong() { if (!co('ADMIN_BANG')) return ''; const g = S.g; goi('xemLuotXem', { lui: 0 }, 1).then(r => { const e = $('#lxd'); if (e && S.g === g) e.textContent = r.list.filter(lxDa).length + '/' + r.list.length + ' người đã mở tuần này'; }, () => {}); return di('luotxem', 'Lượt xem công và lương', h`<span id="lxd">Ai đã mở, hay bấm vào đâu</span>`); }
const lxLuc = t => { const v = new Date(t + 252e5).toISOString(), d = v.slice(0, 10), n = homNay(), g = v.slice(11, 16); return d === n ? g + ' hôm nay' : d === cong(n, -1) ? g + ' hôm qua' : d > cong(n, -7) ? g + ' ' + thuDai(d).toLowerCase() : ngan(d); };
async function veLuotXem() {
  const r = LX = await goi('xemLuotXem', { lui: +lxLui }), da = r.list.filter(lxDa).sort((a, b) => Math.max(b.l, b.c) - Math.max(a.l, a.c)), chua = r.list.filter(x => !lxDa(x)), chot = r.list.filter(x => x.c).length, ten = r.lui ? 'tuần trước' : 'tuần này';
  const hang = (x, p) => h`<button type="button" class="row cdr" data-a="lxNguoi" data-v="${x.stt}"><span><strong>${x.stt}. ${x.ten}</strong><span class="sub">${p}</span></span>${ic('phai', 22, 2.2)}</button>`;
  return ['Tuần ' + ngan(r.start) + ' đến ' + ngan(r.end), h`${seg([['0', 'Tuần này'], ['1', 'Tuần trước']], lxLui, 'lxTuanChon', 'Chọn tuần')}
  <div class="box lxh">${[['Đã xem chấm công', da.length, 1], ['Đã xem phiếu lương', chot, r.daChot]].map(([t, n, co1]) => h`<div><span class="tnh"><strong>${t}</strong>${co1 ? h`<span><b>${n}</b> / ${r.list.length} người</span>` : h`<span>Chưa chốt</span>`}</span>${thanhV(co1 && r.list.length ? n / r.list.length * 100 : 0)}</div>`)}${r.start <= TN_DAU && h`<span class="sub">App bắt đầu đếm từ trưa ${ngan(TN_DAU)}, lượt mở trước đó không tính.</span>`}</div>
  ${seg([['chua', 'Chưa mở ' + chua.length], ['da', 'Đã mở ' + da.length], ['nut', 'Hay bấm']], lxTab, 'lxTabChon', 'Lọc')}
  ${lxTab === 'chua' ? chua.length ? h`<button type="button" class="btn main wide" data-a="lxChep">Chép tên ${chua.length} người chưa mở</button><div class="ds">${chua.map(x => hang(x, x.cu ? 'Mở gần nhất ' + lxLuc(x.cu) : 'Chưa mở lần nào'))}</div>` : h`<p class="none">Cả bang đã mở.</p>`
    : lxTab === 'da' ? da.length ? h`<div class="ds">${da.map(x => hang(x, x.n ? 'Xem ' + x.n + ' lần, gần nhất ' + lxLuc(Math.max(x.l, x.c)) : 'Xem phiếu lương ' + lxLuc(x.c)))}</div>` : h`<p class="none">Chưa có ai mở.</p>`
    : h`<div class="box lxn">${LX_NUT.map(([k, t]) => [t, da.filter(x => x.k.includes(k)).length]).sort((a, b) => b[1] - a[1]).map(([t, n]) => h`<span class="tnd"><span>${t}</span><b>${n} người</b>${thanhV(da.length ? n / da.length * 100 : 0)}</span>`)}</div><p class="sub">Tính trên ${da.length} người đã mở ${ten}.</p>`}`];
}

const MK_A = {
  slXem: v => slXem(v),
  tnMo: async () => { try { TN = await goi('xemTaiNguyen', {}, 1); const b = $('.tnb'); if (b) b.outerHTML = out(tnHop()); } catch { /* mất mạng: dùng số đang có */ }
    if (!TN) return bao('Chưa tải được, thử lại sau');
    tam('Tài nguyên ' + TN.giu + ' ngày', 'Phần trăm mức miễn phí đã dùng', h`<div class="tnl">${TN.list.map(x => { const p = tnPt(x); return h`<span class="sub">${tThu(thu(x.ngay))} ${ngan(x.ngay)}</span>${thanhV(p, tnMuc(p) || 'ok')}<b>${p > 0 && p < 1 ? '<1' : Math.round(p)}%</b>`; })}</div>${!TN.list.length && h`<p class="none">Chưa có số liệu.</p>`}${tnTheo()}<p class="sub">Mỗi ngày tính từ ${TN.gio}:00 tới ${TN.gio}:00 hôm sau, lấy số cao hơn giữa lượt đọc và lượt ghi. App bắt đầu đếm từ trưa ${ngan(TN_DAU)}.</p>`); },
  nkBang: () => { NK = null; nkLuc = Date.now(); return den('nhatky'); },
  lxTuanChon: v => { lxLui = v; return ve(); }, lxTabChon: v => { lxTab = v; return ve(); },
  lxChep: () => chep(LX.list.filter(x => !lxDa(x)).map(x => x.stt + '. ' + x.ten).join('\n')),
  lxNguoi: v => { const x = LX.list.find(y => y.stt === +v), co1 = k => x.k.includes(k) ? 'Có xem' : 'Chưa xem', l = Math.max(x.l, x.c, x.cu), d = (a, b) => h`<div class="row"><span class="sub">${a}</span><b>${b}</b></div>`;
    tam(x.stt + '. ' + x.ten, 'Tuần ' + ngan(LX.start) + ' đến ' + ngan(LX.end), h`<div class="ds lxc">${d('Xem trong tuần', x.n + ' lần')}${d('Xem gần nhất', l ? lxLuc(l) : 'Chưa mở')}${d('Phiếu lương', !LX.daChot ? 'Chưa chốt' : x.c ? 'Có xem' : 'Chưa xem')}${LX_NUT.map(([k, , t]) => d(t, co1(k)))}</div>`); },
  mkHien: (v, d, b) => { const o1 = b.previousElementSibling, hien = o1.type === 'password'; o1.type = hien ? 'text' : 'password'; b.innerHTML = out(matIc(hien)); b.setAttribute('aria-label', (hien ? 'Ẩn' : 'Hiện') + ' mật khẩu'); if (MKT && b.closest('#mkb')) MKT.hien = hien; },
  mkCap: async (v, d, b) => { if (!MKT) return; if (v === 'thoi') { MKT.hoi = false; return mkVe(); } if (!v && MKT.co) { MKT.hoi = true; return mkVe(); } b.disabled = true; const s = MKT.stt; try { const r = await goi('capMK', { stt: s }); MKT = { ...r, stt: s, hien: true }; mkVe(); bao('Đã cấp, chép gửi cho người chơi'); } catch (e) { b.disabled = false; bao(e.message); } },
  mkChep: () => { const t = S.tv.list.find(x => x.stt === MKT.stt); return chep('Đại hiệp ' + t.ingame + ', mật khẩu xem lương của bạn là: ' + MKT.mk + (MKT.tam ? '\nĐây là mật khẩu tạm, vào xong bạn tạo mật khẩu mới nhé.' : '') + '\nXem tại: ' + linkCua('bang')); },
  nkLoai: v => { NK.loai = v; NK.giu = true; return ve(); },
  nkCu: async (v, d, b) => { b.disabled = true; const r = await goi('xemNhatKy', { den: NK.tiep }), y = scrollY; NK.list = NK.list.concat(r.list); NK.tiep = r.tiep; NK.giu = true; await ve(); scrollTo(0, y); }
};
Object.assign(CB_A, MK_A);
