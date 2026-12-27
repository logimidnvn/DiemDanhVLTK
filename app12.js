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
  const doi = t.doi || 0; let r; try { r = await gui({ action: 'xemMa', ...q, doi, may: t.may || mayCua(q) }); } catch (e) { return mkKhung('Chưa mở được', '', h`<p class="kh-giua">${e.message}</p><button type="button" class="kh-nut" data-mk="lai">Thử lại</button>`, () => moPhieu(q, t)); }
  if (r.code === 'TAO_MK' || r.code === 'CAN_MK') return mkVao(r.code === 'TAO_MK' ? 'tao' : 'vao', q, { ...t, ai: r });
  if (r.code === 'DA_ROI') return mkKhung('Không vào được', '', h`<p class="kh-giua">Bạn không còn trong danh sách bang nên không xem được trang lương.</p><p class="kh-phu giua">Nếu có nhầm lẫn, liên hệ Thư ký bang.</p>`);
  if (r.code === 'MA_SAI' && q.ma) { const o1 = mayDoc(), k = Object.keys(o1).find(x => x.includes('|') && o1[x] === q.ma); if (k) { const [guild, stt] = k.split('|'); return moPhieu({ guild, stt: +stt }, t); } } // thư ký cấp mã định danh mới: máy đã nhớ vẫn nhận ra người
  if (!r.ok) return S.xemLink || q.guild ? mkKhung('Chưa mở được', '', h`<p class="kh-giua">Link hoặc mã này không còn dùng được, có thể mã đã được cấp lại.</p><p class="kh-phu giua">Liên hệ Thư ký bang để lấy link mới.</p>`) : veNhapMa('Mã không đúng. Liên hệ thư ký bang để được cấp lại mã.');
  if (q.guild && r.ma && !t.may && mayCua(q) && mayDoc()[q.guild + '|' + q.stt] !== r.ma) mayNho(r.ma, mayCua(q), q);
  S.ca = r; S.maRieng = r.ma || q.ma; S.mayTam = t.may || ''; S.caDoi = doi;
  if (t.luu) { nho.ghi('vl_vt', 'player', true); nho.ghi('vl_ma', S.maRieng, true); }
  scrollTo(0, 0); vePersonal();
}
function mkKhung(tieu, phu, than, lai) {
  document.title = 'Xem công và lương - Điểm Danh Jx1'; hdDon();
  app.innerHTML = out(h`<div class="smon"><h1 class="sm-an-chu">Sổ Lương Bang</h1>${new Raw(SM_MAI)}<div class="sm-giay"><div class="kh-dau"><h2>${tieu}</h2>${phu && h`<p>${phu}</p>`}</div>${new Raw(SM_VACH)}${than}<div class="sm-nut"><button type="button" data-a="doiVaiTro">${lai || !phu ? 'Về trang đầu' : 'Không phải tôi, nhập lại'}</button></div></div><div class="sm-mep"></div></div>`);
  const n = app.querySelector('[data-mk=lai]'); if (n) n.onclick = lai; scrollTo(0, 0);
}
const MK_GOI = { tao: 'taoMK', vao: 'vaoMK', doi: 'doiMK' }, MK_NUT = { tao: 'Tạo và xem lương', vao: 'Xem lương', doi: 'Đổi và xem lương' }, MK_NHO = 'Liên hệ Thư ký bang để được cấp lại mật khẩu.';
/** kieu: tao (lần đầu) | vao (máy lạ) | doi (đang dùng mật khẩu tạm). t.con: số lần mật khẩu tạm còn dùng được */
function mkVao(kieu, q, t) {
  const x = t.ai, moi = kieu !== 'vao', ten = h`<div class="sm-ai mk-ai"><strong>Đại Hiệp ${x.ingame}</strong><span>Bang <b>${x.bang}</b> · STT <b>${x.stt}</b></span></div>`;
  mkKhung(kieu === 'tao' ? 'Tạo mật khẩu' : kieu === 'vao' ? 'Nhập mật khẩu' : 'Đổi mật khẩu', kieu === 'tao' ? 'Chỉ làm 1 lần' : kieu === 'vao' ? mayCua(q) ? 'Mật khẩu của bạn đã được cấp lại' : 'Máy này chưa được nhớ' : 'Đại Hiệp ' + x.ingame,
    h`${kieu === 'doi' ? h`<div class="mk-cb" role="status"><b>${t.con ? 'Bạn đang dùng mật khẩu tạm' : 'Đây là lần dùng cuối'}</b>${t.con ? 'Còn dùng được ' + t.con + ' lần. Tạo mật khẩu mới ngay để không bị khoá.' : 'Tạo mật khẩu mới thì mới xem tiếp được lương.'}</div>` : ten}
    <form id="fmk" class="kh-form"><label>${moi ? 'Mật khẩu mới' : 'Mật khẩu của bạn'}${oMat('mk', `required maxlength="40" autocapitalize="none" spellcheck="false" autocomplete="${moi ? 'new' : 'current'}-password" enterkeyhint="${moi ? 'next' : 'go'}"`)}</label>
    ${moi && h`<label>Nhập lại mật khẩu${oMat('mk2', 'required maxlength="40" autocapitalize="none" spellcheck="false" autocomplete="new-password" enterkeyhint="go"')}</label>`}
    ${moi && h`<p class="kh-phu">${kieu === 'tao' ? 'Từ 6 ký tự.' : 'Từ 6 ký tự, khác mật khẩu tạm.'}</p>`}<p class="kh-loi" role="alert" hidden></p><button class="kh-nut">${MK_NUT[kieu]}</button>
    ${kieu === 'vao' && h`<p class="kh-phu giua">Quên mật khẩu? Liên hệ Thư ký bang để được cấp lại.</p>`}</form>${kieu === 'doi' && t.con > 0 && h`<div class="sm-nut"><button type="button" data-mk="sau">Để sau, xem lương trước</button></div>`}`);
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
    nut.disabled = false; nut.textContent = MK_NUT[kieu];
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
const tvTag = (t, cho) => h`<em class="tvt ${cho ? 'cho' : ''}">${t}</em>`;
const tvCho = d => h`<div class="row" data-k="${khoa(d.ingame) + ' ' + khoa(d.zalo)}"><div><strong>${d.ingame}${tvTag('Chờ', 1)}</strong><span class="sub">Zalo: ${d.zalo}</span><span class="sub">Gửi form ${fmLuc(d.luc)}</span>${d.canhBao.length > 0 && h`<span class="sub bad">Có tên gần trùng, xem kỹ trước khi duyệt</span>`}</div>${d.canhBao.length ? h`<a class="btn sm nhat" href="#duyetmoi">Xem</a>` : h`<button type="button" class="btn sm main" data-a="dmDuyet" data-v="${d.id}" aria-label="Duyệt ${d.ingame}">Duyệt</button>`}</div>`;

/* ----- Nhật ký thao tác ----- */
const NK_LOAI = [['', 'Tất cả'], ['CONG', 'Chấm công'], ['LUONG', 'Lương'], ['TV', 'Thành viên'], ['CAI', 'Cài đặt']]; let NK = null;
async function veNhatKy() {
  if (!NK || !NK.giu) { const r = await goi('xemNhatKy', {}); NK = { list: r.list, tiep: r.tiep, ngay: r.giu, loai: '', g: '', u: '' }; } NK.giu = false;
  const L = NK.list.filter(x => (!NK.loai || x.l === NK.loai) && (!NK.g || x.g === NK.g) && (!NK.u || x.u === NK.u)), ai = Array.from(new Set(NK.list.map(x => x.u))).sort(), tenG = g => (S.bang.find(b => b.id === g) || {}).ten || g, vn = t => new Date(t + 252e5).toISOString(), nhom = [];
  L.forEach(x => { const d = vn(x.t).slice(0, 10); if (!nhom.length || nhom[nhom.length - 1][0] !== d) nhom.push([d, []]); nhom[nhom.length - 1][1].push(x); });
  const chon = (k, nhan, ds) => h`<select data-nk="${k}" aria-label="${nhan}"><option value="">${nhan}</option>${ds.map(([v, t]) => h`<option value="${v}" ${NK[k] === v ? 'selected' : ''}>${t}</option>`)}</select>`, nay = homNay();
  return ['Lưu ' + NK.ngay + ' ngày gần nhất', h`<div class="chips" role="group" aria-label="Lọc loại việc">${NK_LOAI.map(([v, t]) => h`<button class="lchip ${NK.loai === v ? 'on' : ''}" aria-pressed="${NK.loai === v ? 'true' : 'false'}" data-a="nkLoai" data-v="${v}">${t}</button>`)}</div><div class="g2 nkl">${chon('g', 'Mọi bang', S.bang.map(b => [b.id, b.ten]))}${chon('u', 'Mọi người', ai.map(a => [a, a]))}</div>
  ${nhom.map(([d, l]) => h`<section class="dsev"><h2 class="cdh">${d === nay ? 'Hôm nay, ' : d === cong(nay, -1) ? 'Hôm qua, ' : ''}${ngan(d)}</h2><div class="ds">${l.map(x => h`<div class="row nkr"><time>${vn(x.t).slice(11, 16)}</time><div><strong>${x.v}</strong><span class="sub">${x.u}${x.g && ' · ' + tenG(x.g)}</span></div></div>`)}</div></section>`)}
  ${!L.length && h`<p class="none">${NK.list.length ? 'Không có thao tác nào khớp bộ lọc.' : 'Chưa có thao tác nào trong những ngày này.'}</p>`}
  ${NK.tiep && h`<button type="button" class="btn wide" data-a="nkCu">Xem 7 ngày trước đó</button>`}`];
}
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.nk; if (k && NK) { NK[k] = e.target.value; NK.giu = true; ve(); } });

const MK_A = {
  mkHien: (v, d, b) => { const o1 = b.previousElementSibling, hien = o1.type === 'password'; o1.type = hien ? 'text' : 'password'; b.innerHTML = out(matIc(hien)); b.setAttribute('aria-label', (hien ? 'Ẩn' : 'Hiện') + ' mật khẩu'); if (MKT && b.closest('#mkb')) MKT.hien = hien; },
  mkCap: async (v, d, b) => { if (!MKT) return; if (v === 'thoi') { MKT.hoi = false; return mkVe(); } if (!v && MKT.co) { MKT.hoi = true; return mkVe(); } b.disabled = true; const s = MKT.stt; try { const r = await goi('capMK', { stt: s }); MKT = { ...r, stt: s, hien: true }; mkVe(); bao('Đã cấp, chép gửi cho người chơi'); } catch (e) { b.disabled = false; bao(e.message); } },
  mkChep: () => { const t = S.tv.list.find(x => x.stt === MKT.stt); return chep('Đại hiệp ' + t.ingame + ', mật khẩu xem lương của bạn là: ' + MKT.mk + (MKT.tam ? '\nĐây là mật khẩu tạm, vào xong bạn tạo mật khẩu mới nhé.' : '') + '\nXem tại: ' + location.href.split(/[?#]/)[0] + '#bang=' + S.g); },
  nkLoai: v => { NK.loai = v; NK.giu = true; return ve(); },
  nkCu: async (v, d, b) => { b.disabled = true; const r = await goi('xemNhatKy', { den: NK.tiep }), y = scrollY; NK.list = NK.list.concat(r.list); NK.tiep = r.tiep; NK.giu = true; await ve(); scrollTo(0, y); }
};
Object.assign(CB_A, MK_A);
