/* Link #moi=<bang>: hỏi người mới hay người cũ. Người cũ tìm tên mình rồi gửi yêu cầu (mới quay lại, đổi tên, đổi acc, cập nhật), thư ký duyệt mới có hiệu lực.
   Phần người mới ở app10.js. Nạp trước app1.js nên chỉ khai báo. */
const FC_VIEC = { QUAY_LAI: ['Mới quay lại bang', 'Đã rời, nay vào lại'], DOI_TEN: ['Đổi tên nhân vật', 'Vẫn acc đó, tên trong game mới'], DOI_ACC: ['Đổi acc', 'Chơi nhân vật khác, giữ số cũ'], CAP_NHAT: ['Cập nhật thông tin', 'Cấp, môn phái, lực tay, trang bị, vai trò'] };
const FC_PHAI = ['Thiếu Lâm', 'Thiên Vương', 'Ngũ Độc', 'Đường Môn', 'Nga My', 'Thúy Yên', 'Cái Bang', 'Thiên Nhẫn', 'Võ Đang', 'Côn Lôn'];
let FC = null; // { tu, list, n: người đang chọn, viec, t: câu trả lời, loi: { ô: câu báo }, bao }
const fcMui = () => ic('phai', 20, 2.4), fcDi = () => scrollTo(0, 0);
function fcChon() {
  FM.buoc = 0; FM.loi.clear(); FM.tt = null; FC = null; const the = (a, k, ten, phu, c) => h`<button type="button" class="fc-ai ${c}" data-a="${a}">${ic(k, 32, 1.9)}<span><b>${ten}</b><span>${phu}</span></span>${fcMui()}</button>`;
  fmKhung('Bạn là ai?', h`<div class="fc-ds">${the('fcMoi', 'tvm', 'Tôi là người mới', 'Lần đầu vào bang. Điền form đăng ký.', 'x')}${the('fcTimMo', 'tvc', 'Tôi là người cũ', 'Đổi tên, đổi acc, mới quay lại, cập nhật thông tin.', '')}</div><p class="fm-giua">Cập nhật thông tin thì có hiệu lực ngay. Các việc khác chờ Thư ký duyệt.</p>`); fcDi();
}
const fcThe = n => h`<div class="fm-the trai fc-the"><div><small>STT</small><b>${n.so}</b></div><div><b>${n.ten}</b>${n.zalo && h`<span>Zalo ${n.zalo}${n.zalo2 ? ' / ' + n.zalo2 : ''}</span>`}<span class="${n.roi ? 'bad' : 'ok'}">${n.roi ? 'Đã rời bang' + (n.roi.length > 5 ? ' ' + ngan(n.roi) : '') : 'Đang ở bang'}</span></div></div>`;
function fcTimVe() {
  const L = FC.list, n = FC.n, viec = n ? (n.roi ? ['QUAY_LAI'] : ['DOI_TEN', 'DOI_ACC', 'CAP_NHAT']) : [];
  fmKhung('Người cũ cập nhật', h`<form id="fcf" class="fm-q"><label><span class="fm-l">Tìm tên bạn trong bang</span><small class="fm-g">Gõ đúng STT, tên trong game hoặc tên Zalo</small><input name="tu" value="${FC.tu}" maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"></label><button class="kh-nut ${n ? 'nhe' : ''}">Tìm</button></form><div role="status">${FC.bao && h`<p class="fm-bao">${FC.bao}</p>`}
  ${L && !L.length && h`<div class="fm-the trai"><b>Không thấy tên này</b><span>Xem lại chính tả, hoặc gõ STT. Vẫn không thấy thì nhắn Thư ký.</span></div>`}</div>
  ${L && L.length > 1 && !n && h`<h3 class="fc-h">Bạn là ai trong số này?</h3><div class="kh-ds">${L.map((x, i) => h`<button type="button" data-a="fcLay" data-v="${i}"><b>${x.so}. ${x.ten}</b><span>${[x.zalo && 'Zalo ' + x.zalo, x.roi && 'đã rời bang'].filter(Boolean).join(', ')}</span></button>`)}</div>`}
  ${n && h`${fcThe(n)}<h3 class="fc-h">Bạn cần làm gì?</h3><div class="fc-ds">${viec.map(v => h`<button type="button" class="fc-v" data-a="fcViec" data-v="${v}"><span><b>${FC_VIEC[v][0]}</b><span>${FC_VIEC[v][1]}</span></span>${fcMui()}</button>`)}</div>`}
  <button type="button" class="kh-nut nhe" data-a="${n && L && L.length > 1 ? 'fcKhac' : 'fcVe'}">${n ? 'Không phải tôi' : 'Lùi'}</button>`);
  const f = $('#fcf'); f.onsubmit = async e => {
    e.preventDefault(); FC.tu = f.tu.value.trim(); FC.bao = ''; if (!FC.tu) return f.tu.focus(); const nut = f.querySelector('button'); nut.disabled = true; nut.textContent = 'Đang tìm...'; f.tu.blur();
    try { const r = await gui({ action: 'timCu', guild: FM.g, tu: FC.tu }); if (!r.ok) throw new Error(r.message || 'Chưa tìm được, thử lại'); FC.list = r.list; FC.n = r.list.length === 1 ? r.list[0] : null; } catch (x) { FC.list = FC.n = null; FC.bao = x.message; } fcTimVe();
  };
}
/** Mở phần người cũ: tìm từ đầu */
function fcTimMo() { FC = { tu: '', list: null, n: null, bao: '' }; FM.sua = true; fcTimVe(); fcDi(); }
const fcO = (id, ten, ghi, them) => h`<div class="fm-q ${FC.loi[id] ? 'thieu' : ''}"><label><span class="fm-l">${ten}</span>${ghi && h`<small class="fm-g">${ghi}</small>`}<input data-fc="${id}" value="${FC.t[id] || ''}" autocomplete="off" ${new Raw(them || 'maxlength="60" autocapitalize="none" spellcheck="false"')} ${FC.loi[id] ? new Raw('aria-invalid="true"') : ''}></label>${FC.loi[id] && h`<p class="fm-loi" role="alert">${FC.loi[id]}</p>`}</div>`;
const fcPhai = () => h`<div class="fm-q ${FC.loi.phai ? 'thieu' : ''}"><span class="fm-l" id="l-fcp">Môn phái</span><div class="fm-ds hai2" role="group" aria-labelledby="l-fcp">${FC_PHAI.map(p => h`<button type="button" class="fm-c" aria-pressed="${FC.t.phai === p ? 'true' : 'false'}" data-a="fcPhai" data-v="${p}">${p}</button>`)}</div>${FC.loi.phai && h`<p class="fm-loi" role="alert">${FC.loi.phai}</p>`}</div>`;
const fcSo = () => h`<div class="fc-2">${fcO('cap', 'Cấp', '', 'inputmode="numeric" maxlength="3"')}${fcO('luctay', 'Lực tay', '', 'inputmode="decimal" maxlength="15"')}</div>`;
function fcViecVe() {
  const n = FC.n, v = FC.viec, giu = 'Giữ nguyên STT ' + n.so;
  const than = v === 'QUAY_LAI' ? h`<div class="fm-the trai fc-so"><b>${n.k > 1000 ? 'Số cũ ' + n.so + ' đã có người mới' : 'Số cũ ' + n.so + ' đang trống'}</b><span>${n.k > 1000 ? 'Bạn được cấp số dự bị, từ 101 đến 120.' : 'Gửi sớm để giữ lại số này.'} Công và lương cũ vẫn theo bạn.</span></div>${fcO('ingame', 'Tên nhân vật hiện tại', 'Đổi tên rồi thì sửa lại')}${fcO('zalo', 'Tên Zalo')}${fcSo()}`
    : v === 'DOI_TEN' ? h`${fcO('ingame', 'Tên mới trong game', 'Viết đúng chính tả, dấu câu, chữ cái hoa')}<p class="fc-n">${giu}, công và lương. Ảnh chấm công ghi tên cũ vẫn nhận ra bạn.</p>`
      : v === 'DOI_ACC' ? h`${fcO('ingame', 'Tên nhân vật mới', 'Acc bạn sẽ chơi từ nay')}${fcPhai()}${fcSo()}<p class="fc-n">${giu} và công cũ. Từ lúc duyệt, công chấm theo tên mới.</p>`
        : h`${fcSo()}${fcPhai()}${fcCau().map(c => fmO(c.id))}${fcO('zalo', 'Tên Zalo', 'Đổi Zalo thì chờ Thư ký duyệt')}${fcO('zalo2', 'Zalo người chơi chung', 'Bỏ trống nếu chơi một mình')}`;
  fmKhung(FC_VIEC[v][0], h`${fcThe(n)}${FC.bao && h`<p class="fm-bao" role="alert">${FC.bao}</p>`}${than}<div class="fm-nut"><button type="button" class="kh-nut nhe" data-a="fcLui">Lùi</button><button type="button" class="kh-nut" data-a="fcGui">${v === 'CAP_NHAT' ? 'Lưu thông tin' : 'Gửi thông tin'}</button></div>`);
}
const fcCau = () => FM.cau.filter(c => c.lc.length && (c.kieu === 'MOT' || c.kieu === 'NHIEU') && !['cap', 'phai', 'luctay'].includes(c.id));
const FC_TRONG = { ingame: 'Nhập tên nhân vật', zalo: 'Nhập tên Zalo', phai: 'Chọn 1 môn phái', cap: 'Chỉ nhập số', luctay: 'Chỉ nhập số' };
async function fcGuiDo(v, d, b) {
  b.disabled = true; b.textContent = 'Đang gửi...'; FC.bao = ''; FC.loi = {}; FM.loi.clear(); const cn = FC.viec === 'CAP_NHAT';
  try {
    const r = await gui({ action: 'guiCu', guild: FM.g, don: FM.don, viec: FC.viec, k: FC.n.k, ten: FC.n.ten, tra: cn ? { ...FM.tra, ...FC.t } : FC.t, ...(cn && { du: 1 }) });
    if (r.ok && !r.don) { if (FC.sua) { nho.xoa('vl_don_' + FM.g); FM.don = ''; FM.dau = null; } FM.sua = true; FC = null; return fcXong(r); }
    if (r.ok) { fmGhiDon(r.don.id); FM.tt = r.don; FM.sua = false; FC = null; return fmTrangThai(); }
    if (r.code === 'DA_DUYET') return veMoi();
    if (r.code === 'THIEU') r.thieu.forEach(k => { if (FC_TRONG[k]) FC.loi[k] = FC_TRONG[k]; else FM.loi.add(k); });
    else if (r.code === 'TRUNG') FC.loi.ingame = r.trung.cho ? 'Tên này đang có người khác chờ duyệt' : 'Tên này đang là của STT ' + r.trung.stt;
    else FC.bao = { KHONG_DOI: 'Chưa thấy gì thay đổi so với thông tin đang có.', DANG_CHO: 'Bạn đã gửi một yêu cầu rồi, đang chờ Thư ký duyệt.', KHONG_THAY: 'Thông tin của bạn trong bang vừa thay đổi. Lùi lại và tìm lại tên.', SAI_VIEC: 'Tình trạng của bạn trong bang vừa thay đổi. Lùi lại và tìm lại tên.' }[r.code] || r.message || 'Chưa gửi được, thử lại';
  } catch (x) { FC.bao = x.message; }
  fcViecVe(); const e = document.querySelector('.fm-q.thieu input,.fm-q.thieu button'); if (e) { e.focus({ preventScroll: true }); e.closest('.fm-q').scrollIntoView({ block: 'center' }); } else fcDi();
}
/** Cập nhật xong, đã vào thẳng danh sách bang */
function fcXong(r) { fmKhung('Đã cập nhật xong', h`<div class="fm-the"><b>Thông tin đã vào danh sách bang</b><span>Không cần chờ duyệt</span></div>${r.doi.length > 0 && h`<dl class="fm-xem">${r.doi.map(x => h`<div><dt>${x[0]}</dt><dd>${x[2] || 'Bỏ trống'}</dd></div>`)}</dl>`}<button type="button" class="kh-nut nhe" data-a="fcTimMo">Cập nhật thông tin khác</button>`); fcDi(); }
/** Trang sau khi gửi của người cũ. d: đơn máy chủ trả về, có d.loai */
function fcTrangThai(d) {
  const ten = FC_VIEC[d.loai][0], ds = h`<dl class="fm-xem">${d.dong.map(x => h`<div><dt>${x.ten}</dt><dd>${x.v}</dd></div>`)}</dl>`;
  if (d.tt === 'DUYET') fmKhung('Đã duyệt xong', h`<div class="fm-the"><span>STT của bạn</span><b class="so">${d.stt}</b><span>${ten}, Thư ký đã duyệt</span></div><button type="button" class="kh-nut" data-a="fcXem">Xem công và lương</button><button type="button" class="kh-nut nhe" data-a="fcTimMo">Cập nhật thông tin khác</button>`);
  else if (d.tt === 'TU_CHOI') fmKhung('Chưa được duyệt', h`<div class="fm-the trai"><b>${d.lyDo ? 'Lý do: ' + d.lyDo : 'Thông tin cần sửa lại'}</b><span>${ten}. Bạn sửa rồi gửi lại, Thư ký sẽ duyệt lần nữa.</span></div>${ds}<button type="button" class="kh-nut" data-a="fcSua">Sửa và gửi lại</button>`);
  else fmKhung('Đã gửi thông tin', h`<div class="fm-the"><span>STT của bạn</span><b class="so">${d.stt}</b><span>${d.loai === 'QUAY_LAI' && d.stt > 100 ? 'Số dự bị, đang chờ Thư ký duyệt' : d.loai === 'CAP_NHAT' && !d.tra.cap && !d.tra.phai ? 'Đổi Zalo chờ Thư ký duyệt. Cấp, môn phái, trang bị đã vào danh sách bang' : 'Đang chờ Thư ký duyệt'}</span></div>${ds}<button type="button" class="kh-nut nhe" data-a="fcSua">Sửa thông tin</button>`);
  fcDi();
}

/* ----- thẻ duyệt của thư ký ----- */
const FC_NHAN = { QUAY_LAI: ['Quay lại', 'c'], DOI_TEN: ['Đổi tên', 'p'], DOI_ACC: ['Đổi acc', 'p'], CAP_NHAT: ['Cập nhật', 'g'], '': ['Người mới', 'x'] }, fcNhan = l => { const x = FC_NHAN[l || '']; return h`<em class="tm-n ${x[1]}">${x[0]}</em>`; };
const fcDuyet = d => h`<section class="card"><div class="tm-ct"><span><h2 class="fs17">${d.nguoi.ten}</h2><span class="sub">${d.loai === 'QUAY_LAI' ? 'Số cũ ' + d.nguoi.so + (d.nguoi.roi.length > 5 ? ', rời ' + ngan(d.nguoi.roi) : '') : 'STT ' + d.nguoi.so}${d.nguoi.zalo && ', Zalo ' + d.nguoi.zalo}</span><span class="sub">Gửi ${fmLuc(d.luc)}</span></span>${fcNhan(d.loai)}</div>${d.canhBao.map(c => h`<p class="fmc">${c}</p>`)}
  <dl class="fmk">${d.loai === 'QUAY_LAI' && h`<div><dt>Cấp số</dt><dd>${d.stt}${d.stt > 100 && ' (dự bị)'}</dd></div>`}${d.doi.map(x => h`<div><dt>${x[0]}</dt><dd>${x[1] && h`<span class="fc-cu">${x[1]}</span> → `}${x[2]}</dd></div>`)}</dl><div class="g2 tk-n"><button type="button" class="btn" data-a="dmTuChoi" data-v="${d.id}">Từ chối</button><button type="button" class="btn main" data-a="dmDuyet" data-v="${d.id}">Duyệt</button></div></section>`;

document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.fc; if (!k || !FC || !FC.t) return; FC.t[k] = e.target.value; if (FC.loi[k]) { delete FC.loi[k]; const q = e.target.closest('.fm-q'); q.classList.remove('thieu'); q.querySelector('.fm-loi')?.remove(); e.target.removeAttribute('aria-invalid'); } });
Object.assign(CB_A, {
  fcVe: () => (FM.dau ? fmTrangThaiCu() : fcChon()), fcTimMo, fcLay: v => { FC.n = FC.list[+v]; fcTimVe(); fcDi(); }, fcKhac: () => { FC.n = null; fcTimVe(); },
  fcMoi: () => { FC = null; FM.sua = false; try { FM.tra = JSON.parse(nho.doc('vl_nhap_' + FM.g) || '{}'); } catch { FM.tra = {}; } if (FM.dong) return fmKhung('Đang tạm ngưng nhận', h`<p class="fm-giua">Bang chưa nhận người mới lúc này. Bạn nhắn Thư ký để biết thêm.</p><button type="button" class="kh-nut nhe" data-a="fcVe">Lùi</button>`); if (FM.het) return fmHetSo(); fmBuocVe(); },
  fcViec: v => { const n = FC.n; FC.viec = v; FC.loi = {}; FC.bao = ''; const acc = v === 'DOI_ACC'; FC.t = { ingame: v === 'QUAY_LAI' ? n.ten : '', zalo: n.zalo, zalo2: n.zalo2, phai: acc ? '' : n.phai, cap: acc || !/^\d/.test(n.cap) ? '' : n.cap, luctay: acc ? '' : n.lucTay }; FM.loi.clear(); FM.tra = JSON.parse(JSON.stringify(n.tra || {})); fcViecVe(); fcDi(); },
  fcPhai: (v, d, b) => { FC.t.phai = v; delete FC.loi.phai; const q = b.closest('.fm-q'); q.classList.remove('thieu'); q.querySelector('.fm-loi')?.remove(); q.querySelectorAll('.fm-c').forEach(n => n.setAttribute('aria-pressed', n === b ? 'true' : 'false')); },
  fcLui: () => { if (FC.sua) { const d = FC.sua; FC = null; FM.sua = false; FM.tt = d; return fmTrangThai(); } FC.bao = ''; fcTimVe(); fcDi(); }, fcGui: fcGuiDo,
  fcSua: async () => { const d = FM.tt; let m = null; if (d.loai === 'CAP_NHAT') { const r = await gui({ action: 'timCu', guild: FM.g, tu: d.nguoi.ten }); m = r.ok && r.list.find(x => x.k === d.nguoi.k); if (!m) return bao('Chưa mở được, thử lại'); } FC = { sua: d, tu: d.nguoi.ten, list: null, viec: d.loai, loi: {}, bao: '', t: { ...d.tra }, n: { k: d.nguoi.k, so: d.nguoi.so, ten: d.nguoi.ten, zalo: d.nguoi.zalo, zalo2: '', roi: d.loai === 'QUAY_LAI' ? 'x' : '' } }; FM.loi.clear(); if (m) { Object.assign(FC.t, { phai: m.phai, cap: /^\d/.test(m.cap) ? m.cap : '', luctay: m.lucTay }); FM.tra = m.tra || {}; } FM.sua = true; fcViecVe(); fcDi(); },
  fcXem: async () => { const d = FM.tt, r = await gui({ action: 'timNguoi', mk: 1, guild: FM.g, tu: d.tra.ingame }); if (!r.ok) return bao('Chưa mở được phiếu, nhắn Thư ký để lấy link'); await moPhieu({ guild: FM.g, stt: r.stt }, { luu: true }); }
});
function fmTrangThaiCu() { FM.tt = FM.dau; FM.sua = false; FC = null; fmTrangThai(); }
