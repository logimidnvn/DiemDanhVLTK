/* Giao diện Tết cho người chơi (phiếu lương và sàn đấu): 2 bộ màu, người chơi tự chọn, nhớ theo máy. Kiểu dáng: tet.css, hình: tet/*.svg.
   Nạp trước app1.js nên chỉ khai báo. Số liệu và cách tính dùng chung với giao diện cổ phong (app5.js, app14.js), ở đây chỉ đổi cách bày. */
const GD_KIEU = [['do', 'Đỏ vàng'], ['ngoc', 'Ngọc bích đỏ'], ['cu', 'Cổ phong (đang dùng)']];
const gdDoc = () => { const v = nho.doc('vl_gd'); return GD_KIEU.some(k => k[0] === v) ? v : ''; }, gdTet = () => (/^(do|ngoc)$/.test(gdDoc()) ? gdDoc() : '');
const gdAnh = f => 'tet/' + f + '.svg?v=1';
/** Chữ Baloo 2 chỉ tải khi cần */
function gdChu() { if ($('#gdchu')) return; const l = document.createElement('link'); l.id = 'gdchu'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&display=swap'; document.head.append(l); }

/* ----- đầu trang: hình khỉ, công tắc Phiếu lương | Đấu giá ----- */
const GD_LX = '<svg aria-hidden="true" viewBox="0 0 18 26" width="16" height="23"><rect width="18" height="26" rx="3" fill="currentColor"/><path d="M0 6q9 9 18 0" fill="none" stroke="var(--ic)" stroke-width="2"/><circle cx="9" cy="17.500" r="3.800" fill="var(--ic)"/></svg>';
const GD_BUA = '<svg aria-hidden="true" viewBox="-15 -17 30 34" width="25" height="28" fill="currentColor"><g transform="rotate(-42 0 -2)"><rect x="-2.500" y="-4" width="5" height="19" rx="2.500"/><rect x="-10" y="-12" width="20" height="10"/><rect x="-12.500" y="-14" width="5" height="14" rx="2"/><rect x="7.500" y="-14" width="5" height="14" rx="2"/></g><rect x="-14" y="12" width="15" height="4.500" rx="2"/></svg>';
const tetDau = san => { gdChu(); return h`<div class="tet-dau"><img class="nen" src="${gdAnh('nen-' + gdTet())}" alt="" width="390" height="452"><img class="khi" src="${gdAnh(san ? 'khi-dau' : 'khi-luong')}" alt="" width="370" height="450">
  <nav class="tet-ct ${san ? 'san' : ''}" aria-label="Chuyển trang"><i></i><button type="button" ${san ? new Raw('data-a="sdVe"') : new Raw('aria-current="page"')}>${new Raw(GD_LX)}Phiếu lương</button><button type="button" ${san ? new Raw('aria-current="page"') : new Raw('data-a="sdVao"')}>${new Raw(GD_BUA)}Đấu giá</button></nav></div>`; };
const tetVo = (san, than) => h`<div class="smon tet ${san ? 'sd' : ''}" data-m="${gdTet()}">${tetDau(san)}<div class="tet-than">${than}</div></div>`;
const tetNhac = t => h`<p class="tet-nhac"><img src="${gdAnh('khi-mat')}" alt="" width="44" height="44"><span>${t}</span></p>`;
const gdNut = () => h`<button type="button" data-a="gdMo">Đổi giao diện</button>`;

/* ----- phiếu lương ----- */
/** Câu nhắc: lời của bang, không có thì các buổi còn vắng trong tuần */
function tetLoi(x, tk) {
  if (x.loi) return tk.greet; if (!tk.tt) return ''; const v = tk.nd.map(n => [n.items.filter(d => !d.co).length, n.ten]).filter(a => a[0]);
  return v.length ? 'Tuần này vắng ' + v.map(a => a[0] + ' buổi ' + a[1]).join(', ') + '.' : 'Tuần này bạn đi đủ ' + tk.tt + ' buổi.';
}
function tetPhieu(x, tk, z) {
  const { dong, tam, hs, dau, cong, t } = z, max = Math.max(...dong.map(d => d.kim), 1), hd = x.hoatDong || [];
  const kho = (ma, ten, v) => h`<button type="button" data-a="piTip" data-v="${ma}"><span>${ten}</span><b>${so(v)}</b></button>`, cho = ten => h`<div><b>${ten}</b><span>Chờ chốt lương</span></div>`;
  const the = (ten, phu, than) => h`<section class="tet-t"><div class="tet-h"><h2>${ten}</h2><span>${phu}</span></div>${than}</section>`, loi = tetLoi(x, tk);
  return tetVo(false, h`<section class="tet-t dau"><strong class="tet-bien">${x.ingame}</strong><p class="tet-ai">Bang <b>${x.bang}</b>, STT <b>${x.stt}</b>${x.roiBang ? ', đã rời bang' : ''}</p>${dongMa()}
  ${smTuan(x, tam)}<div class="sm-lon"><p>${tam ? 'Công tạm tính' : 'Tổng nhận'}</p><div class="tet-so ${(tam ? cong : dau).length > 7 ? 'nho' : (tam ? cong : dau).length > 5 ? 'vua' : ''}">${tam ? cong : dau} <small>${tam ? 'công' : 'kim'}</small></div><p class="tet-the">${x.daChot && !tam ? h`<span class="x">Đã chốt</span>` : ''}<span>${tk.td}/${tk.tt} buổi</span>${hs != null ? h`<span>Hệ số ${so(hs)}</span>` : ''}</p></div></section>
  ${loi && tetNhac(loi)}${sdNut(x)}${theZalo(x)}
  ${x.formula && !tam ? the('Lương chi tiết', 'kim', h`${dong.length ? h`<p class="tet-phu">Bấm vào từng dòng để xem cách tính</p><ol class="sm-ds">${dong.map((d, i) => h`<li><details><summary><span>${d.ten}</span><b>${so(d.kim)}</b><i class="k${/^(Thưởng|Hoàn)/.test(d.ten) ? 1 : i % 2 ? 2 : 0}"><u style="width:${Math.max(0, Math.round(d.kim / max * 100))}%"></u></i></summary><div class="tet-cach">${d.phu || (/^Hoàn/.test(d.ten) ? 'Kim hoàn cho người đi hoạt động này' : 'Kim thưởng bang chia cho bạn')}${d.ma && h`<button type="button" data-a="piTip" data-v="${d.ma}">Vì sao có giá này</button>`}</div></details></li>`)}</ol>` : h`<p class="tet-phu">Tuần này chưa có công.</p>`}
  ${dong.length && x.buTru ? h`<button type="button" class="sm-bu" data-a="piTip" data-v="butru"><span>Bù trừ giữa các hoạt động</span>${ic('phai', 18, 2.4)}</button>` : ''}<div class="tet-tong"><span>Tổng nhận</span><b>${dau} kim</b></div>`) : ''}
  ${the('Điểm danh tuần', tk.td + '/' + tk.tt + ' buổi', h`<div class="sm-ngay">${[2, 3, 4, 5, 6, 7, 8].map(n => { const ds = hd.filter(d => d.thu === n), k = ds.filter(d => d.co).length; return h`<div class="${tk.homNay === n ? 'nay' : ''}"><span>${n === 8 ? 'CN' : 'T' + n}</span><b class="${k ? 'co' : ''}" title="${k}/${ds.length} buổi">${ds.length ? k : '–'}</b></div>`; })}</div>
  ${tk.streak >= 2 ? h`<p class="tet-phu"><b>${tk.streak} ngày liền</b> đi đủ hoạt động</p>` : ''}<div class="sm-hd">${tk.nd.length ? tk.nd.map(n => h`<button type="button" data-a="hdInfo" data-v="${n.loai}">${n.ten} <b>${n.items.filter(d => d.co).length}/${n.items.length}</b></button>`) : h`<p class="tet-phu">Tuần này bang chưa có hoạt động.</p>`}</div>`)}
  ${tam ? h`<section class="tet-t"><div class="sm-cho">${cho('Lương chi tiết')}${cho('Ngân khố bang')}</div><p class="tet-phu">Hai mục này hiện đầy đủ sau khi bang nhập thu chi và chốt lương.</p></section>` : x.tongBang ? the('Ngân khố bang', 'kim', h`<div class="sm-kho">${kho('thu', 'Thu', t.thu)}${kho('chi', 'Chi', t.chi)}${kho('thuong', 'Thưởng', t.thuong)}${kho('conlai', 'Còn lại', t.conLai)}</div>${t.phat > 0 ? h`<button type="button" class="tet-tong" data-a="piTip" data-v="phat"><span>Phát lương</span><b>${so(t.phat)} kim</b></button>` : ''}`) : ''}
  <div class="tet-cuoi">${gdNut()}<button type="button" data-a="doiVaiTro">Đổi mã khác</button></div>`);
}

/* ----- sàn đấu ----- */
/** Đồng hồ lớn: ngày (nếu có), giờ, phút, giây */
const sdHop = t => { const s = Math.max(0, Math.ceil((t - sdNay()) / 1e3)), n = s / 86400 | 0; return h`${[n && [n, 'ngày'], [sdHai((s / 3600 | 0) % 24), 'giờ'], [sdHai((s / 60 | 0) % 60), 'phút'], [sdHai(s % 60), 'giây']].filter(Boolean).map(a => h`<span><b>${a[0]}</b>${a[1]}</span>`)}`; };
function tetDauP(x, dan, vuot) {
  const m = vuot[0], loi = !x.dang ? 'Phiên này đã chốt. Bấm Đã đấu để xem ai trúng.' : m ? 'Có người vượt giá món ' + m.ten + ', trả ' + so(sdKe(m)) + ' kim để giành lại.' : dan.length ? 'Bạn đang dẫn đầu ' + dan.length + ' món, tổng ' + so(dan.reduce((a, d) => a + d.L[0].g, 0)) + ' kim.' : 'Chọn món bạn thích rồi bấm Trả giá.';
  return h`<section class="tet-t dau"><strong class="tet-bien">Sàn Đấu Giá</strong><p class="tet-ai">${x.dang ? 'Phiên chốt' : 'Phiên đã chốt'} <b>${sdHetChu(x.het)}</b></p>${x.dang && h`<div class="tet-gio" data-sdhop="${x.het}" role="timer" aria-label="Thời gian còn lại">${sdHop(x.het)}</div>`}</section>${tetNhac(loi)}`;
}

/* ----- popup kết quả: khi phiên chốt, mỗi món báo 1 lần trên máy này ----- */
const kqDoc = () => { try { const a = JSON.parse(nho.doc('vl_kq') || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
/** Bản của máy chủ lấy lúc nào thì chắc đã đủ lượt trả cuối: máy chủ giữ bản nhớ 2 giây quanh giờ chốt, sau đó 15 giây */
const kqChac = t => (t >= 6e3 && t < 9500) || t > 18e3;
function sdKQ() {
  if (!SP || !SP.list || !sdO() || !S.ca || document.querySelector('dialog[open],.chi')) return;
  const da = kqDoc(), khoa = m => m.id + ':' + S.ca.stt + ':' + (m.L[0].me ? 1 : 0);
  const L = SP.list.filter(m => !sdDang(m) && !m.x && m.L.some(l => l.me) && kqChac(SP.luc - m.het) && SP.luc - m.het < 1296e5 && !da.includes(khoa(m))); if (!L.length) return;
  nho.ghi('vl_kq', JSON.stringify(da.concat(L.map(khoa)).slice(-200)), true);
  const T = L.filter(m => m.L[0].me), H = L.filter(m => !m.L[0].me); kqMo([T.length && [1, T], H.length && [0, H]].filter(Boolean));
}
function kqMo(ds) {
  const [thang, L] = ds[0], m = L[0], mot = L.length === 1, kim = L.reduce((a, d) => a + d.L[0].g, 0); gdChu();
  let d = $('#kqd'); if (!d) { document.body.insertAdjacentHTML('beforeend', '<dialog id="kqd"></dialog>'); d = $('#kqd'); }
  d.className = thang ? 'thang' : 'thua'; d.setAttribute('aria-label', thang ? 'Đấu giá thành công' : 'Đấu giá thất bại');
  d.innerHTML = out(h`<img src="${gdAnh(thang ? 'kq-thang' : 'kq-thua')}" alt="" width="312" height="467"><h2>${thang ? 'Đấu giá thành công' : 'Đấu giá thất bại'}</h2><p class="mon">${mot ? sdTen(m) : L.length + ' món'}</p><p class="kim ${thang || mot ? '' : 'nho'}">${thang || mot ? so(kim) + ' kim' : 'Hẹn phiên sau'}</p><p class="loi">${thang ? 'Giao Thư ký để nhận món' : mot ? m.L[0].s + '. ' + m.L[0].t + ' đã trúng' : 'Đều có người trả cao hơn'}</p><button type="button">Đã rõ</button>`);
  d.onclose = () => { d.onclose = null; if (ds.length > 1) kqMo(ds.slice(1)); }; d.querySelector('button').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
  if (!d.open) d.showModal(); if (thang && navigator.vibrate) navigator.vibrate([40, 60, 40]);
}

/* ----- popup chọn giao diện ----- */
const gdMau = k => (k === 'cu' ? h`<span class="gd-mau cu"><i>${new Raw(SM_MAI.replace(/id="sm-/g, 'id="gd-').replace(/url\(#sm-/g, 'url(#gd-'))}</i><u></u><u></u><u></u></span>` : h`<span class="gd-mau ${k}"><img src="${gdAnh('nen-' + k)}" alt="" width="390" height="452"><img class="khi" src="${gdAnh('khi-luong')}" alt="" width="370" height="450"><u></u><u></u><u></u></span>`);
function gdMo() {
  let d = $('#gdd'); if (!d) { document.body.insertAdjacentHTML('beforeend', '<dialog id="gdd" aria-label="Chọn giao diện"></dialog>'); d = $('#gdd'); } gdChu();
  const dang = gdDoc() || 'cu'; d.innerHTML = out(h`<h2 tabindex="-1" autofocus>Chọn giao diện</h2><p>Bấm vào mẫu bạn thích. Muốn đổi lại thì kéo xuống cuối trang.</p><div>${GD_KIEU.map(([k, t]) => h`<button type="button" data-a="gdChon" data-v="${k}" aria-pressed="${k === dang ? 'true' : 'false'}">${gdMau(k)}<b>${k === 'cu' && dang !== 'cu' ? 'Cổ phong' : t}</b></button>`)}</div><button type="button" class="sau" data-a="gdDong">Để sau</button>`);
  d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => { try { sessionStorage.setItem('vl_gdh', '1'); } catch { /* chế độ riêng tư */ } if (sdO()) sdKQ(); else if (!S.me && $('#trogiup')) hdTuDong('canhan'); }; if (!d.open) d.showModal();
}
/** Chưa chọn lần nào thì mời chọn, mỗi lần mở app hỏi 1 lần */
function gdMoi() { if (gdDoc() || nho.doc('vl_gdh') || S.me) return; setTimeout(() => { if (!gdDoc() && S.ca && $('.smon') && !document.querySelector('dialog[open],.chi')) gdMo(); }, 350); }
Object.assign(CB_A, {
  gdMo, gdDong: () => $('#gdd').close(), gdChon: v => { nho.ghi('vl_gd', v, true); if (sdO()) sdVeNC(); else { vePersonal(); scrollTo(0, 0); } $('#gdd').close(); },
  sdNhom: v => { SP.loc = v; SP.chac = 0; sdVeNC(); }, sdNhanh: (v, d) => { const m = SP.list.find(x => x.id === d.i), o = $('#sdo'); o.value = SP.go[m.id] = so(v); SP.chac = 0; sdBao('', m); sdNhanhVe(m); }
});
