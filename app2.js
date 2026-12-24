'use strict';

function xemTruocKS() {
  $('#ksxem').innerHTML = out(h`<p class="sub">Đọc được ${S.ksList.length} dòng. Sửa lại chỗ sai rồi bấm Kiểm tra. Cột trống thì bỏ qua.</p>
  <div id="ksRows" style="display:flex;flex-direction:column;gap:6px">${S.ksList.map((r, i) => h`<div class="row" style="gap:6px;flex-wrap:wrap"><input data-i="${i}" data-c="stt" value="${r.stt || ''}" style="width:48px" aria-label="STT dòng ${i + 1}"><input data-i="${i}" data-c="zalo" value="${r.zalo || ''}" style="flex:1;min-width:90px" aria-label="Tên Zalo dòng ${i + 1}" placeholder="Tên Zalo"><input data-i="${i}" data-c="ingame" value="${r.ingame || ''}" style="flex:1;min-width:90px" aria-label="Tên Ingame dòng ${i + 1}" placeholder="Tên Ingame"><input data-i="${i}" data-c="phai" value="${r.phai || ''}" style="width:90px" aria-label="Môn phái dòng ${i + 1}" placeholder="Môn phái"><input data-i="${i}" data-c="cap" value="${r.cap || ''}" style="width:54px" aria-label="Cấp độ dòng ${i + 1}" placeholder="Cấp"><input data-i="${i}" data-c="heso" value="${r.heso || ''}" style="width:54px" aria-label="Hệ số dòng ${i + 1}" placeholder="HS"></div>`)}</div>
  <button class="btn main big" style="margin-top:10px" id="ksKt">Kiểm tra</button>`);
  $('#ksRows').oninput = e => { const i = +e.target.dataset.i, c = e.target.dataset.c; if (S.ksList[i]) S.ksList[i][c] = e.target.value; };
  $('#ksKt').onclick = () => xacNhanKS(false);
}
async function xacNhanKS(xacNhan) {
  const nut = $(xacNhan ? '#ksXn' : '#ksKt'); if (nut) nut.disabled = true;
  try {
    const list = S.ksList.filter(r => String(r.stt || '').trim() || String(r.ingame || '').trim()).map(r => ({ stt: Number(r.stt), ingame: r.ingame, zalo: r.zalo, heSo: r.heso, phai: r.phai, cap: r.cap }));
    if (!list.length) { bao('Chưa có dòng nào để kiểm tra'); return; }
    const r = await goi('napDanhSach', { list: list, xacNhan: xacNhan });
    if (!xacNhan) {
      const ls = r.list || { capNhat: [], doiStt: [], moi: [] }, loi = r.loi || [], tong = ls.capNhat.length + (ls.doiStt || []).length + ls.moi.length;
      $('#ksxem').insertAdjacentHTML('beforeend', out(h`<div class="box" style="margin-top:10px">${loi.length > 0 && h`<div>${loi.map(l => h`<p class="bad">${l}</p>`)}</div>`}
      ${ls.capNhat.length > 0 && h`<p class="sub">Cập nhật ${ls.capNhat.length} người đã có: ${ls.capNhat.slice(0, 6).map(c => c.stt + '.' + c.ingame).join(', ')}${ls.capNhat.length > 6 ? '…' : ''}</p>`}
      ${ls.doiStt && ls.doiStt.length > 0 && h`<p class="sub">Đổi số thứ tự ${ls.doiStt.length} người (do dồn số): ${ls.doiStt.slice(0, 6).map(c => c.ingame + ' (' + c.sttCu + '→' + c.sttMoi + ')').join(', ')}${ls.doiStt.length > 6 ? '…' : ''}</p>`}
      ${ls.moi.length > 0 && h`<p class="sub">Thêm mới ${ls.moi.length} người: ${ls.moi.slice(0, 6).map(c => c.stt + '.' + c.ingame).join(', ')}${ls.moi.length > 6 ? '…' : ''}</p>`}
      ${!loi.length && !tong && h`<p class="sub">Không có gì khác với danh sách hiện tại, không cần ghi lại.</p>`}
      ${tong > 0 && h`<button class="btn main big" id="ksXn" style="margin-top:8px">Xác nhận ghi ${tong} người</button>`}</div>`));
      const b = $('#ksXn'); if (b) b.onclick = () => xacNhanKS(true);
    } else {
      bao('Đã cập nhật ' + (r.capNhat || 0) + ', đổi số ' + (r.doiStt || 0) + ', thêm ' + (r.them || 0) + ' người'); S.ksList = null; den('tv'); chuong();
    }
  } catch (e) { bao(e.message || 'Có lỗi, chưa ghi gì'); } finally { if (nut) nut.disabled = false; }
}
function toTen(t, k) { let s = ''; const c = [...String(t).normalize('NFC')], m = []; c.forEach((x, i) => { for (const q of khoa(x)) { s += q; m.push(i); } }); const i = k ? s.indexOf(k) : -1; if (i < 0) return t; const a = m[i], z = m[i + k.length - 1] + 1; return h`${c.slice(0, a).join('')}<mark>${c.slice(a, z).join('')}</mark>${c.slice(z).join('')}`; }
function locLuong() {
  const k = khoa(S.timL || ''), raw = (S.timL || '').trim(), cv = S.locCV || 'co', z = S.locZalo || 'all';
  const L = [...document.querySelectorAll('main [data-n]')]; let n = 0;
  L.forEach(e => {
    const khopTim = !k || khoa(e.dataset.n).includes(k) || khoa(e.dataset.z || '').includes(k) || e.dataset.v === raw;
    const khopCong = cv === 'all' || (cv === 'co' ? e.dataset.cong === '1' : e.dataset.cong === '0');
    const khopZalo = z === 'all' || (z === 'co' ? e.dataset.zalo === '1' : e.dataset.zalo === '0');
    const co = khopTim && khopCong && khopZalo;
    e.hidden = !co; if (co) n++;
    const c = e.querySelector('.tnn'); if (c) c.innerHTML = out(h`${e.dataset.v}. ${toTen(e.dataset.n, k)}`);
  });
  const d = $('#demL'), kh = $('#kcong');
  if (d) { d.hidden = !k && cv === 'all' && z === 'all'; d.textContent = n ? n + ' trên ' + L.length + ' người' : 'Không có ai khớp bộ lọc'; }
  if (kh && (k || cv !== 'all' || z !== 'all')) kh.open = [...kh.querySelectorAll('[data-n]')].some(e => !e.hidden);
}
const tabBarLuong = tab => seg([['luong', 'Lương'], ['thuchi', 'Thu Chi'], ['thuong', 'Thưởng riêng'], ['phatluong', 'Phát lương']], tab, 'luongTab', 'Chức năng');
async function veLuong() {
  const tab = S.luongTab || 'luong';
  if (tab === 'thuong') { const r = await noidungThuong(); return [r[0], h`${tabBarLuong(tab)}${r[1]}`, r[2], r[3], r[4]]; }
  if (tab === 'phatluong') { const r = await noidungPhatLuong(); return [r[0], h`${tabBarLuong(tab)}${r[1]}`, r[2], r[3], r[4]]; }
  if (tab === 'thuchi') return veLuongThuChi();
  return veLuongChinh();
}
async function veLuongThuChi() {
  const x = await taiX(); if (!x.coSheet) return ['Chưa có bảng công', h`${tabBarLuong('thuchi')}<p class="none">Tuần này chưa có bảng công.</p>`];
  const ql = co('TINH_LUONG'), on = ql && x.tinhLuong;
  if (!on) return ['Tuần ' + ngan(x.week.start) + ' đến ' + ngan(x.week.end) + '.', h`${tabBarLuong('thuchi')}<p class="none mt12">Bang này đang tắt tính lương. Tài khoản chủ bật trong Cài đặt, Cách tính lương.</p>`];
  const K = l => (x.kim || []).filter(k => k.Loai === l), kho = K('THU').concat(K('CHI'), K('RIENG'));
  const T = x.tong;
  return ['Tuần ' + ngan(x.week.start) + ' đến ' + ngan(x.week.end) + '.', h`${tabBarLuong('thuchi')}
  <section class="box mt14">
  <div class="paygrid">${pg('Thu', T.thu, '', 'ok', 'kim')}${pg('Chi', T.chi, '', 'bad', 'kim')}${pg('Thưởng', T.tongThuong, '', 'ok', 'kim')}${pg('Còn lại', T.conLai, '', '', 'kim')}</div>
  ${!x.daChot && h`<button class="btn main wide" data-a="thuChi">+ Nhập thu chi</button>`}
  ${kho.length ? h`<div style="margin-top:${x.daChot ? '0' : '12px'}">${kho.map(k => h`<div class="row2" id="kh-${k.Kim_ID}"><div class="row2-top" ${!x.daChot ? new Raw(`data-a="kebabKim" data-v="${k.Kim_ID}"`) : ''}><span><strong>${{ THU: 'Thu', CHI: 'Chi', RIENG: 'Thưởng STT ' + k.STT }[k.Loai]}</strong><span class="sub">${[k.Quy === 'CHUNG' ? 'Quỹ thưởng riêng' : 'Nhóm ' + tenL(k.Quy), k.Ghi_Chu].filter(Boolean).join(' · ')}</span></span><span class="right"><b class="amt ${k.Loai === 'CHI' ? 'amchi' : 'thu'}">${k.Loai === 'CHI' ? '-' : '+'}${so(k.So_Kim)} kim</b>${!x.daChot && h`<span class="kebab">⋮</span>`}</span></div>${!x.daChot && h`<div class="row2-actions">${(k.Loai === 'THU' || k.Loai === 'CHI') && h`<button class="minibtn" data-a="suaKimHang" data-v="${k.Kim_ID}">Sửa</button>`}<button class="minibtn del" data-a="boKim" data-v="${k.Kim_ID}">Xoá</button></div>`}</div>`)}</div>` : h`<p class="none mt12">Chưa có khoản thu, chi, thưởng nào.</p>`}
  </section>`, false];
}
async function veLuongChinh() {
  const tabBar = tabBarLuong('luong');
  const x = await taiX(), ql = co('TINH_LUONG'), E = id => x.events.find(e => e.Event_ID === id) || { Gio: '', Ten_Hoat_Dong: id }, on = ql && x.tinhLuong, sua = co('CHAM_CONG') && !x.daChot; x.dsLoai.forEach(l => { TENL[l.ma] = l.ten; });
  if (!x.coSheet) return ['Chưa có bảng công', h`${tuan(x)}${tabBar}<p class="none">Tuần này chưa có bảng công.</p>`];
  const nbT = S.g + x.week.sheet; if (S.nbT !== nbT) { S.nbT = nbT; S.nb = {}; } const kl = S.kl || (innerWidth >= 1000 ? 'bang' : 'ds'), K = l => (x.kim || []).filter(k => k.Loai === l), kho = K('THU').concat(K('CHI'), K('RIENG')), daCo = x.rows.filter(r => +r.goc || +r.tongKim), khong = x.rows.filter(r => !daCo.includes(r)), chi = x.cachChia === 'THEO_LOAI';
  const tongCongBang = x.sumCong || daCo.reduce((a, r) => a + +r.goc, 0), T = x.tong;
  if (S.locCV == null) S.locCV = kl === 'ds' ? 'co' : 'all';
  const dau = x.cot.map((c, i) => { const [id, d] = c.split('@'), e = E(id); return h`<th class="c ${lop(x.evLoai[i])}" scope="col">${e.Ten_Hoat_Dong}<br>${gio(e.Gio)}</th>`; });
  const nhomNgay = []; x.cot.forEach(c => { const d = c.split('@')[1], ok = nhomNgay[nhomNgay.length - 1]; if (ok && ok.d === d) ok.n++; else nhomNgay.push({ d, n: 1 }); });
  const ngayRow = nhomNgay.map(g => h`<th colspan="${g.n}" scope="colgroup" class="ngayTh"><span class="th">${+thu(g.d) === 8 ? 'Chủ Nhật' : 'Thứ ' + thu(g.d)}</span><span class="tn">${ngan(g.d)}</span></th>`);
  const dauTinh = h`<th rowspan="2" scope="col">STT</th><th rowspan="2" scope="col">Ingame</th><th rowspan="2" scope="col">Công đi</th>${ql && h`<th rowspan="2" scope="col">Hệ số</th>${x.loai.map(l => h`<th rowspan="2" scope="col" class="m ${lop(l)}">${tenL(l)}</th>`)}<th rowspan="2" scope="col">Thưởng<br>công</th><th rowspan="2" scope="col">Tổng<br>công</th>${on && h`<th rowspan="2" scope="col">Lương</th><th rowspan="2" scope="col">Thưởng<br>kim</th><th rowspan="2" scope="col">Tổng<br>nhận</th>`}`}`;
  const bangRong = () => h`<div class="scroll"><table><thead><tr>${dauTinh}${ngayRow}</tr><tr>${dau}</tr></thead>
  <tbody>${x.rows.map(r => h`<tr data-n="${r.ten}" data-v="${r.stt}" data-z="${r.zalo || ''}" data-cong="${(+r.goc || +r.tongKim) ? 1 : 0}" data-zalo="${r.zaloLinked ? 1 : 0}"><td>${r.stt}</td><th scope="row">${r.ten}</th><td>${so(r.goc)}</td>${ql && h`<td>${so(r.heSo)}</td>${r.theoLoai.map(v => h`<td>${so(v)}</td>`)}<td>${so(r.thuong)}</td><td class="hot">${so(r.tong)}</td>${on && h`<td>${so(r.luong)}</td><td>${so(r.kimRieng)}</td><td class="hot">${so(r.tongKim)}</td>`}`}${r.cham.map((c, i) => { const nk = r.stt + '|' + x.cot[i], goc = +c > 0, co = nk in S.nb ? S.nb[nk] : goc; return h`<td class="c ${lop(x.evLoai[i])} ${co ? 'd' : 'xam'} ${co !== goc ? 'moi' : ''}">${sua ? h`<button data-a="o" data-v="${x.cot[i]}" data-s="${r.stt}" data-c="${goc ? 1 : ''}" aria-pressed="${co ? 'true' : 'false'}" aria-label="${r.ten}, ${E(x.cot[i].split('@')[0]).Ten_Hoat_Dong} ${ngan(x.cot[i].split('@')[1])}: ${goc ? 'có công' : 'chưa có'}">${co ? (goc ? c : 1) : h`<span class="k">—</span>`}</button>` : goc ? c : h`<span class="k">—</span>`}</td>`; })}</tr>`)}</tbody></table></div>`;
  return [x.daChot ? 'Tuần đã chốt.' : 'Tuần đang mở, số còn thay đổi.', h`${tuan(x)}${tabBar}
  <section class="box mt14">${on ? h`<div class="paygrid">${h`<div class="pg-cell pg-main"><span class="pg-label">Lương phát<button type="button" class="ibtn" data-a="infoTip" data-v="lp|${T.canPhat}|${T.conLai}|${T.tongThuong}" aria-label="Vì sao lệch">i</button></span><b class="pg-val">${so(T.canPhat)}</b><span class="pg-unit">kim</span></div>`}${pg('Tổng công', tongCongBang)}${pg('Thu', T.thu, 'thuchi', 'ok', 'kim')}${pg('Thưởng', T.tongThuong, 'thuong', 'ok', 'kim')}${pg('Chi', T.chi, 'thuchi', 'bad', 'kim')}${h`<div class="pg-cell" data-a="luongTab" data-v="thuchi"><span class="pg-label">Còn lại<button type="button" class="ibtn" data-a="infoTip" data-v="cl|${T.thu}|${T.chi}" aria-label="Vì sao">i</button></span><b class="pg-val">${so(T.conLai)}</b><span class="pg-unit">kim</span></div>`}</div>
  ${chi ? h`<div class="gia mt12">${x.loai.map((l, i) => l !== 'BOSS' && h`<span class="${lop(l)}">${tenL(l)}<b>${so(x.gia[i])}</b></span>`)}</div>` : h`<div class="price-row"><span class="lbl">Kim 1 công<button type="button" class="ibtn" data-a="infoTip" data-v="k1c|${T.conLai}|${tongCongBang}|${T.donGia}" aria-label="Vì sao">i</button></span><b>${so(lamTronCong(T.donGia))} kim</b></div>`}` : h`<h2 class="cp-h2">Tổng công</h2><p class="to">${so(daCo.reduce((a, r) => a + +r.goc, 0))} <small>công</small></p><p class="sub" style="margin-top:6px">${daCo.length} người có công.</p>`}</section>
  ${x.trong.length > 0 && !x.daChot && h`<div class="alert"><p><b class="bad">Chưa có công nào:</b> ${x.trong.slice(0, 4).join(', ')}${x.trong.length > 4 && ' và ' + (x.trong.length - 4) + ' hoạt động khác'}.</p></div>`}
  ${(() => {
    const iLK = S.locLK ? x.cot.indexOf(S.locLK) : -1, locLKOn = kl === 'ds' && iLK >= 0;
    const cv = S.locCV || 'co', z = S.locZalo || 'all';
    const demCv = v => x.rows.filter(r => { const c = +r.goc || +r.tongKim; return v === 'all' || (v === 'co' ? c : !c); }).length;
    const demZ = v => x.rows.filter(r => v === 'all' || (v === 'co' ? r.zaloLinked : !r.zaloLinked)).length;
    const chip = (f, v, ten, dem) => h`<button class="lchip ${(f === 'cv' ? cv : z) === v ? 'on' : ''}" aria-pressed="${(f === 'cv' ? cv : z) === v ? 'true' : 'false'}" data-a="locBo" data-f="${f}" data-v="${v}">${ten}<span class="n">${dem}</span></button>`;
    const tatCaOn = cv === 'all' && z === 'all';
    return h`<div class="timo-wrap">
    <label class="timo"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.500 15.500l5 5"/></svg><input id="timL" type="search" placeholder="Nhập tên ingame/zalo/stt" aria-label="Tìm theo tên ingame, tên zalo hoặc số thứ tự" autocomplete="off" value="${S.timL || ''}"><button type="button" class="xoa" data-a="xoaTimL" aria-label="Xoá tìm kiếm">✕</button></label>
    ${!locLKOn && h`<div class="chips" role="group" aria-label="Lọc danh sách">
      <button class="lchip ${tatCaOn ? 'on' : ''}" aria-pressed="${tatCaOn ? 'true' : 'false'}" data-a="locBo" data-f="all" data-v="all">Tất cả<span class="n">${x.rows.length}</span></button>
      <span class="lchip-sep"></span>
      ${chip('cv', 'co', 'Đã chấm công', demCv('co'))}${chip('cv', 'khong', 'Chưa công', demCv('khong'))}
      <span class="lchip-sep"></span>
      ${chip('z', 'co', 'Đã nối Zalo', demZ('co'))}${chip('z', 'chua', 'Chưa nối Zalo', demZ('chua'))}
    </div>`}
    <p class="sub" id="demL" role="status" hidden></p>
    </div>`;
  })()}
  ${seg([['ds', 'Danh sách'], ['bang', 'Chi Tiết']], kl, 'kl', 'Kiểu xem')}
  ${(() => { const iLK = S.locLK ? x.cot.indexOf(S.locLK) : -1, locLKOn = kl === 'ds' && iLK >= 0; if (!locLKOn) return ''; const coF = daCo.filter(r => +r.cham[iLK] > 0), [idLK, dLK] = S.locLK.split('@'); return h`<div class="row" style="justify-content:space-between;padding:0 0 4px"><span class="sub">Đang lọc: ${E(idLK).Ten_Hoat_Dong}, ${ngan(dLK)} (${coF.length} người)</span><button class="btn sm" data-a="boLocLK">Bỏ lọc</button></div>`; })()}
  ${(() => {
    const iLK = S.locLK ? x.cot.indexOf(S.locLK) : -1, locLKOn = kl === 'ds' && iLK >= 0;
    const cv = S.locCV || 'co', z = S.locZalo || 'all';
    const dsHien = locLKOn ? daCo.filter(r => +r.cham[iLK] > 0) : x.rows.filter(r => {
      const coCong = +r.goc || +r.tongKim;
      return (cv === 'all' || (cv === 'co' ? coCong : !coCong)) && (z === 'all' || (z === 'co' ? r.zaloLinked : !r.zaloLinked));
    });
    const than = kl === 'bang' ? bangRong() : (dsHien.length ? h`<div class="ds hai" id="kcong">${dsHien.map(r => { const chuaCoR = !locLKOn && !(+r.goc || +r.tongKim); return chuaCoR
      ? h`<button class="nguoi" data-a="nguoi" data-v="${r.stt}" data-n="${r.ten}" data-z="${r.zalo || ''}" data-cong="0" data-zalo="${r.zaloLinked ? 1 : 0}"><span><span class="tnn">${r.stt}. ${r.ten}</span>${r.zalo && h`<span class="sub">Zalo: ${r.zalo}</span>`}</span></button>`
      : h`<button class="nguoi" data-a="nguoi" data-v="${r.stt}" data-n="${r.ten}" data-z="${r.zalo || ''}" data-cong="1" data-zalo="${r.zaloLinked ? 1 : 0}"><span><span class="tnn">${r.stt}. ${r.ten}</span><b>${on ? so(r.tongKim) : so(r.goc)} <small>${on ? 'kim' : 'công'}</small></b></span><span class="sub">${r.zalo ? 'Zalo: ' + r.zalo + ' · ' : ''}${so(r.goc)} công${ql && +r.bac ? ', thưởng ' + so(r.bac) : ''}${ql ? ', hệ số ' + so(r.heSo) : ''}${on && r.daPhat ? ', đã phát' : ''}</span>${demMau(x, r)}</button>`; })}</div>`
      : h`<p class="none">Không có ai khớp bộ lọc hiện tại.</p>`);
    const tongKimHien = on && kl === 'ds' && !locLKOn ? dsHien.reduce((a, r) => a + (+r.tongKim || 0), 0) : 0;
    return h`<div class="list-head"><h3>${kl === 'bang' ? x.rows.length : dsHien.length} người${tongKimHien > 0 ? h` · <span class="sub">Lương phát: ${so(tongKimHien)} kim</span>` : ''}</h3><button type="button" class="thugon ${S.dsGon ? 'dong' : ''}" data-a="dsThuGon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg><span class="tlabel">${S.dsGon ? 'Mở rộng' : 'Thu gọn'}</span></button></div>
    <div class="list-body ${S.dsGon ? 'dong' : ''}" id="dsBody">${than}</div>`;
  })()}
  ${kl === 'bang' && sua && h`<p class="sub">Bấm vào ô để thêm hoặc gỡ công, rồi bấm Lưu ở dưới. Ô xám là chưa có công. Mọi lần sửa đều có lưu người sửa.</p>`}
  <div class="ds">${ql && di('tongket', 'Bảng tổng kết và tin Zalo', 'Xem tin của từng người')}${ql && nutRieng(x)}</div>`, kl === 'bang', locLuong,
  soNB() ? thanhNB() : (S.hdL = ql && (x.daChot ? on && h`<button class="btn main big" data-a="luongTab" data-v="phatluong">Tick người đã nhận lương</button>` : x.review.length ? h`<a class="btn red big" href="#duyet">Duyệt ${x.review.length} tên trước khi chốt</a>` : (() => { const mo = Date.now() >= gioSo(cong(x.week.start, 5), '23:00') || S.me.ten === 'Long'; return h`<button class="btn main big" data-a="chot" ${mo ? '' : new Raw('disabled aria-disabled="true"')}>${x.tinhLuong ? 'Chốt lương tuần này' : 'Chốt công tuần này'}</button>${!mo && h`<p class="sub" style="text-align:center;margin-top:8px">Mở khoá từ 23:00 thứ 7, để tránh bấm nhầm chốt sớm</p>`}`; })()))];
}
function veNguoi(stt) {
  const x = S.x, r = x.rows.find(v => v.stt === +stt), E = id => x.events.find(e => e.Event_ID === id) || { Gio: '', Ten_Hoat_Dong: id }, ql = co('TINH_LUONG'), on = ql && x.tinhLuong, sua = co('CHAM_CONG') && !x.daChot, ng = [];
  x.cot.forEach((c, i) => { const [id, d] = c.split('@'); let n = ng.find(v => v.d === d); if (!n) ng.push(n = { d, k: [] }); const goc = +r.cham[i] > 0; n.k.push({ i, c, e: E(id), goc, co: c in S.nhap ? S.nhap[c] : goc }); }); const doi = Object.keys(S.nhap).length, tong = ng.reduce((a, n) => a + n.k.filter(k => k.co).length, 0);
  const dong = (a, b) => h`<div><span>${a}</span><b>${b}</b></div>`, hs = +r.heSo, chi = x.cachChia === 'THEO_LOAI', thg = +r.thuong || 0, nhanT = ql && +r.bac > 0 && Math.abs(thg - r.bac * hs) < .001, bac = ql && chi && nhanT ? +r.bac : 0, rieng = ql && chi && thg > 0 && !nhanT, m = (S.tvN || {})[stt];
  const tinh = on && h`<div class="ke">${chi ? x.loai.map((l, i) => { const g = r.theoLoai[i] / hs, b = l === x.vao ? bac : 0, p = +x.gia[i]; return g + b > 0 && (p > 0 ? dong(tenL(l) + ': ' + (b ? '(' + so(g) + ' + ' + so(b) + ')' : so(g)) + ' × ' + so(p) + ' × ' + so(hs), so((g + b) * hs * p)) : dong(tenL(l) + ': ' + so(g) + ' công', l === 'BOSS' ? 'trong giá PLD' : 'chưa có quỹ')); }).concat(rieng ? dong('Thưởng công: ' + so(thg) + (x.vao ? ' × ' + so(x.gia[x.loai.indexOf(x.vao)]) : ''), x.vao ? so(thg * x.gia[x.loai.indexOf(x.vao)]) : 'chưa có quỹ') : []) : dong('Lương: ' + so(r.tong) + ' công × ' + so(x.tong.donGia, 4), so(r.luong))}${+r.kimRieng > 0 && dong('Thưởng kim', so(r.kimRieng))}${dong('Tổng nhận (đã làm tròn)', so(r.tongKim) + ' kim')}</div>`;
  tam(r.ten, 'STT ' + stt + (m ? ', Zalo ' + (m.zalo || 'chưa có') : '') + (ql ? ', hệ số ' + so(hs) : ''), h`<p class="sub fs15"><b style="color:var(--i)">${doi ? so(tong) + ' công' : so(r.goc) + ' công'}</b>${doi ? ' (đang là ' + so(r.goc) + '). Bấm Lưu để xác nhận.' : (ql && +r.thuong > 0 ? ', thưởng ' + so(+r.bac || thg) : '') + '.' + (sua ? ' Ô xám là chưa có công, chạm để thêm.' : ' Ô xám là chưa có công.')}</p>
  <div class="luoi" style="grid-template-columns:repeat(${ng.length || 1},minmax(0,1fr))">${ng.map(n => h`<div><span class="d"><b>${tThu(thu(n.d))}</b></span>${n.k.map(k => h`<button class="o ${lop(x.evLoai[k.i])} ${k.co ? 'd' : 'xam'} ${k.co !== k.goc ? 'moi' : ''}" aria-pressed="${k.co ? 'true' : 'false'}" ${sua ? '' : new Raw('disabled')} data-a="oCong" data-v="${k.c}" data-s="${stt}" aria-label="${tenHd(k.e)} ${thuDai(n.d)}">${k.e.Ten_Hoat_Dong}<span>${gio(k.e.Gio)}</span></button>`)}</div>`)}</div>${!doi && tinh}
  ${doi ? h`<div class="luu"><button class="btn big" data-a="boNhap">${ic('dong', 20, 2.4)}Hủy</button><button class="btn main big" data-a="luuCong" data-v="${stt}">${ic('xong', 22, 2.6)}Lưu ${doi} thay đổi</button></div>` : ql && h`<div class="${on && x.daChot ? 'g2' : ''}" style="display:grid"><button class="btn" data-a="tinNguoi" data-v="${stt}">Xem tin Zalo</button>${on && x.daChot && h`<button class="btn ${r.daPhat ? '' : 'main'}" data-a="phatNguoi" data-v="${stt}">${r.daPhat ? 'Bỏ đánh dấu đã phát' : 'Đã phát'}</button>`}</div>`}`, () => { if (S.doi) { S.doi = 0; ve(); chuong(); } });
}
async function veXoaCong() {
  const x = await taiX();
  if (!S.xcNgay || S.xcNgay < x.week.start || S.xcNgay > x.week.end) { S.xcNgay = S.ngay >= x.week.start && S.ngay <= x.week.end ? S.ngay : x.week.start; S.xcEv = ''; }
  const ds = hoatDong(x, S.xcNgay).filter(k => k.n || k.r);
  if (S.xcEv && !ds.some(k => k.e.Event_ID === S.xcEv)) S.xcEv = '';
  if (!S.xcEv && ds.length) S.xcEv = ds[0].e.Event_ID;
  const chon = ds.find(k => k.e.Event_ID === S.xcEv), ngay7 = Array.from({ length: 7 }, (_, i) => cong(x.week.start, i));
  return [x.daChot ? 'Tuần đã chốt, không xoá được.' : 'Chọn ngày và hoạt động cần xoá công', h`
  <div role="group" aria-label="Chọn ngày" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;padding:4px;border-radius:16px;background:var(--l)">${ngay7.map(d => h`<button class="btn sm ${d === S.xcNgay ? 'main' : ''}" style="background:${d === S.xcNgay ? '' : 'transparent'};border:0;flex-direction:column;gap:2px;padding:6px 0" aria-pressed="${d === S.xcNgay ? 'true' : 'false'}" data-a="xcNgay" data-v="${d}"><b>${tThu(thu(d))}</b><small style="font-weight:500;opacity:.85">${ngan(d)}</small></button>`)}</div>
  ${x.daChot ? h`<p class="none">Tuần này đã chốt lương, không xoá công được nữa.</p>` : ds.length ? h`<div class="ds">${ds.map(k => h`<label class="row" style="cursor:pointer"><span><input type="radio" name="xcEv" ${k.e.Event_ID === S.xcEv ? 'checked' : ''} data-a="xcEv" data-v="${k.e.Event_ID}"></span><span><strong>${k.e.Ten_Hoat_Dong}</strong><span class="sub">${gio(k.e.Gio)} · ${k.n} người đã chấm${k.r ? ', ' + k.r + ' tên chờ duyệt' : ''}</span></span></label>`)}</div>`
  : h`<p class="none">${thuDai(S.xcNgay)} ${ngan(S.xcNgay)} chưa có hoạt động nào đã chấm công.</p>`}
  ${chon && h`<div class="box" style="background:#fdecea4d"><p class="bad">Sẽ xoá công của <b>${chon.n} người</b> đã chấm cho "${chon.e.Ten_Hoat_Dong}" ngày ${ngan(S.xcNgay)}${chon.r ? ', và loại bỏ ' + chon.r + ' tên đang chờ duyệt của hoạt động này' : ''}. Bảng công, lương tính lại ngay. Không huỷ lại được.</p></div>`}`,
  false, null, chon && h`<button class="btn big red" data-a="xoaCongTheoNgay" data-v="${chon.e.Event_ID}">Xoá công đã chấm của ${chon.n} người</button>`];
}
async function veThuong() { return noidungThuong(); }
async function noidungThuong() {
  const x = await taiX(); if (x.daChot) return ['Tuần ' + ngan(x.week.start) + ' đến ' + ngan(x.week.end) + '.', h`<p class="none">Tuần này đã chốt.</p>`]; if (!x.tinhLuong) return ['Tuần ' + ngan(x.week.start) + ' đến ' + ngan(x.week.end) + '.', h`<p class="none">Bang này đang tắt tính lương. Tài khoản chủ bật trong Cài đặt, Cách tính lương.</p>`];
  S.tv = await goi('dsThanhVien', { week: x.week.sheet }); const dan = S.kieu === 'dan'; S.ma = Math.random().toString(36).slice(2, 12);
  return ['Tuần ' + ngan(x.week.start) + ' đến ' + ngan(x.week.end) + '.', h`${seg([['', 'Chia đều'], ['dan', 'Riêng']], S.kieu || '', 'kieu', 'Cách thưởng')}
  <form id="ft" style="display:flex;flex-direction:column;gap:14px">${dan ? h`${o('tongR', 'Tổng kim thưởng (tự cộng)', '0', 'disabled class="tr-auto"')}${o('ly', 'Ghi chú', '', 'maxlength="100"')}` : h`<div class="g2">${o('kim', 'Tổng kim thưởng', '', 'inputmode="decimal" required')}${o('ly', 'Ghi chú', '', 'maxlength="100"')}</div>`}
  ${nhomQ(x, 'Lấy từ nhóm nào?')}
  <label class="timo"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.500 15.500l5 5"/></svg><input id="timTh" placeholder="Nhập tên ingame/zalo/stt" aria-label="Tìm người" autocomplete="off"><button type="button" class="xoa" data-a="xoaTimTh" aria-label="Xoá tìm kiếm">✕</button></label>
  <div class="ds" id="dsTh">${S.tv.list.filter(t => !t.roiBang && t.ingame).map(t => dan
    ? h`<div class="row" data-n="${t.ingame}" data-z="${t.zalo || ''}" data-stt="${t.stt}"><span><strong>${t.stt}. ${t.ingame}</strong>${t.zalo && h`<span class="sub">Zalo: ${t.zalo}</span>`}</span><input type="number" class="krin" inputmode="decimal" placeholder="0"></div>`
    : h`<label class="row" data-n="${t.ingame}" data-z="${t.zalo || ''}" data-stt="${t.stt}"><span><strong>${t.stt}. ${t.ingame}</strong><span class="sub">${t.zalo ? 'Zalo: ' + t.zalo + ' · ' : ''}${so(t.cong)} công</span></span><input type="checkbox" name="stt" value="${t.stt}"></label>`)}</div>
  </form>`, false, () => {
    const f = $('#ft'), tinhRieng = () => { const vs = [...f.querySelectorAll('.krin')].map(i => Number(String(i.value).replace(',', '.')) || 0), n = vs.filter(v => v > 0).length, tong = vs.reduce((a, b) => a + b, 0); const tr = $('#tongR'); if (tr) tr.value = so(tong); $('#tt').textContent = n ? n + ' người có kim' : 'Chưa nhập kim'; $('#tk').textContent = n ? so(tong) + ' kim' : ''; },
    t = () => { if (dan) return tinhRieng(); const n = f.querySelectorAll('[name=stt]:checked').length, k = Number(String(f.kim.value).replace(',', '.')) || 0; $('#tt').textContent = n ? n + ' người được chọn' : 'Chưa chọn ai'; $('#tk').textContent = n && k ? so(k / n) + ' kim/người' : ''; }; f.oninput = t; t();
    const timTh = $('#timTh'); if (timTh) timTh.oninput = () => locThuong(timTh.value);
    f.onsubmit = async e => {
      e.preventDefault(); const d = new FormData(f), bs = { week: x.week.sheet, ghiChu: d.get('ly'), quy: d.get('quy') || 'CHUNG', maLenh: S.ma };
      let q;
      if (dan) {
        const tx = [...f.querySelectorAll('.krin')].map(i => { const v = Number(String(i.value).replace(',', '.')) || 0; return v > 0 ? i.closest('.row').dataset.stt + ': ' + v : ''; }).filter(Boolean).join('\n');
        if (!tx) return bao('Chưa nhập kim');
        q = { ...bs, soKim: '', stts: [], text: tx };
      } else {
        const n = f.querySelectorAll('[name=stt]:checked').length, k = Number(String(d.get('kim')).replace(',', '.')) || 0;
        if (!n) return bao('Chưa chọn ai');
        q = { ...bs, soKim: String(k / n), stts: d.getAll('stt').map(Number), text: '' };
      }
      lam(async () => { const r = await goi('themThuong', { ...q, xacNhan: false }); if (!r.ok) return hoi('Cần sửa danh sách', h`<div>${(r.loi || []).map(l => h`<p class="bad">${l}</p>`)}</div><p class="sub">Chưa ghi khoản nào.</p>`, ''); if (!await hoi('Thưởng ' + so(r.tong) + ' kim?', h`<div style="max-height:40vh;overflow:auto">${r.list.map(l => h`<div class="row"><span>${l.stt}. ${l.ten}</span><b>${so(l.kim)} kim</b></div>`)}</div>`, 'Thưởng ' + r.list.length + ' người')) return; const y = await goi('themThuong', q); bao('Đã thưởng ' + so(y.tong) + ' kim cho ' + y.list.length + ' người'); chuong(); den('luong'); }); };
  }, h`<div class="box" style="display:flex;justify-content:space-between;align-items:baseline"><span id="tt">Chưa chọn ai</span><b id="tk" class="ok" style="font-size:22px"></b></div><button class="btn main big" type="submit" form="ft">Xác nhận</button>`];
}
function locThuong(raw) {
  const k = khoa(raw || ''), r = (raw || '').trim();
  document.querySelectorAll('#dsTh .row').forEach(e => { e.hidden = !(!k || khoa(e.dataset.n).includes(k) || khoa(e.dataset.z).includes(k) || e.dataset.stt === r); });
}
async function veCaiDat() {
  const ct = co('TINH_LUONG') ? await goi('xemCongThuc', {}) : null, tt = co('ADMIN_BANG') ? await goi('xemThuTuAnh', {}) : null, ctnc = co('TINH_LUONG') ? await goi('xemCheDoCTNguoiChoi', {}) : null;
  const tenQ = chu() ? 'tài khoản chủ' : (quyenCua().map(k => TENQ[k]).filter(Boolean).join(', ') || 'Không có quyền');
  return [S.me.ten + ', ' + tenQ, h`<div class="ds"><div class="row"><span><span class="sub">Tên hiển thị của bạn</span><strong style="font-size:18px">${S.me.ten}</strong>${!ART && h`<span class="sub">Tên đăng nhập: ${S.me.id}</span>`}</span><div class="g2">${!ART && h`<button class="btn sm nhat" data-a="doiMatKhau">Đổi mật khẩu</button>`}<button class="btn sm nhat" data-a="doiTen">Đổi tên</button></div></div>${di('huongdan', 'Hướng dẫn', 'Các bước cho từng việc')}${co('TINH_LUONG') && di('lich', 'Lịch hoạt động', 'Thứ, giờ, loại hoạt động')}</div>
  ${ct && h`<section class="dsev"><h2>Công thức tính lương</h2><div class="g2" role="group" aria-label="Công thức tính lương">${[['TONG', 'Tính gộp', 'một giá mọi công'], ['THEO_LOAI', 'Chi tiết', 'mỗi nhóm một giá']].map(x => h`<button class="chip ${ct.Cach_Chia === x[0] ? 'on' : ''}" aria-pressed="${ct.Cach_Chia === x[0] ? 'true' : 'false'}" data-a="doiCongThuc" data-v="${x[0]}"><b>${x[1]}</b><small>${x[2]}</small></button>`)}</div><p class="sub">Chỉ đổi công thức tuần chưa chốt. Các cài đặt khác của lương (bật/tắt tính lương, hệ số thưởng công, mốc thưởng…) vẫn chỉ tài khoản chủ sửa được.</p></section>`}
  ${ctnc && h`<section class="dsev"><h2>Công thức hiện cho người chơi tự xem</h2><div class="g3" role="group" aria-label="Công thức hiện cho người chơi tự xem">${[['TAT', 'Tắt', 'chỉ số tiền'], ['TONG', 'Tổng', 'gộp 1 công thức'], ['CHI_TIET', 'Chi tiết', 'theo từng loại']].map(x => h`<button class="chip ${ctnc.che_do === x[0] ? 'on' : ''}" aria-pressed="${ctnc.che_do === x[0] ? 'true' : 'false'}" data-a="doiCheDoCTNguoiChoi" data-v="${x[0]}"><b>${x[1]}</b><small>${x[2]}</small></button>`)}</div><p class="sub">Áp dụng cho trang "Người trong Bang" (xem bằng mã riêng, không cần tài khoản).</p></section>`}
  ${tt && h`<section class="dsev"><h2>Thứ tự tên trong ảnh chấm công</h2><div class="g2" role="group" aria-label="Thứ tự tên trong ảnh chấm công">${[['INGAME_ZALO', 'Ingame trước', 'VD: 12 - Tên Game - Tên Zalo'], ['ZALO_INGAME', 'Zalo trước', 'VD: 12 - Tên Zalo - Tên Game']].map(x => h`<button class="chip ${tt.Thu_Tu_Ten_Anh === x[0] ? 'on' : ''}" aria-pressed="${tt.Thu_Tu_Ten_Anh === x[0] ? 'true' : 'false'}" data-a="doiThuTuAnh" data-v="${x[0]}"><b>${x[1]}</b><small>${x[2]}</small></button>`)}</div><p class="sub">Chọn đúng theo cách bang dán danh sách Discord, để app đọc tên trong ảnh chính xác hơn.</p></section>`}
  <section class="dsev"><h2>Màu nền</h2>${seg([['auto', 'Theo máy'], ['sang', 'Sáng'], ['toi', 'Tối']], nho.doc('vl_mau') || 'auto', 'mau', 'Màu nền')}</section>
  ${chu() && h`<section class="dsev"><h2>Trang quản trị</h2><div class="ds">${di('tinh', 'Cách tính lương', 'Công thức, mốc thưởng, bật tắt')}${di('bang', 'Quản lý bang', S.bang.length + ' bang')}${di('ketnoi', MH.ketnoi[0], ART ? 'Khảo sát, tải Excel, ảnh Drive' : 'Khảo sát, Zalo, Make, Sheets')}${!ART && di('user', 'Người dùng và quyền', 'Thêm, sửa, khóa')}</div></section>`}${!ART && h`<button class="btn wide" data-a="ra">Đăng xuất</button>`}`];
}
async function veLich() {
  const x = await taiX(), t = S.thu || thu(homNay()), ds = x.events.filter(e => +e.Thu === t).sort((a, b) => a.Gio < b.Gio ? -1 : 1); S.thu = t;
  return [(S.bang.find(b => b.id === S.g) || {}).ten, h`${seg([2, 3, 4, 5, 6, 7, 8].map(n => [String(n), tThu(n)]), String(t), 'thu7', 'Thứ trong tuần')}
  <div class="ds">${ds.map(e => { const on = batJs(e.Active); return h`<div class="row"><button data-a="suaEv" data-v="${e.Event_ID}" style="border:0;background:none;text-align:left;cursor:pointer;min-height:44px;padding:0;${on ? '' : 'opacity:.55'}"><strong>${gio(e.Gio)} ${e.Ten_Hoat_Dong}</strong><span class="sub">${(x.dsLoai.find(l => l.ma === e.Loai_Cong) || {}).ten || e.Loai_Cong} · ${so(e.Cong)} công${on ? '' : ' · đang tắt'} · chạm để sửa</span></button><button class="sw" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="Bật ${e.Gio} ${e.Ten_Hoat_Dong}" data-a="tatEv" data-v="${e.Event_ID}"></button></div>`; })}${!ds.length && h`<p class="none">Chưa có hoạt động.</p>`}</div><button class="btn nhat wide" data-a="nhomPLQL">Quản lý Loại hoạt động</button><button class="btn main wide" data-a="themEv">Thêm hoạt động ${tThu(t)}</button><p class="sub">Tắt hoạt động không làm mất công đã chấm.</p>`];
}
async function veBang() {
  const r = await goi('dsBang'); S.dsb = r.list; return [ART ? 'Mỗi bang có dữ liệu riêng.' : 'Mỗi bang có folder và Sheets riêng.', h`${r.list.map(b => h`<div class="card" style="flex-direction:row;justify-content:space-between;align-items:center"><span><strong style="font-size:17px">${b.ten}</strong><span class="sub">${b.active ? 'Đang dùng' : 'Đang ẩn, dữ liệu vẫn còn'}</span></span><button class="btn sm" data-a="suaBang" data-v="${b.id}">Sửa</button></div>`)}<button class="btn main big" data-a="themBang">Thêm bang mới</button>`];
}
async function veKetNoi() {
  const k = await goi('xemKetNoi'); S.kn = k; const t = S.thuKn, dong = (a, st, ok, sub, nut) => h`<div class="row"><span><strong>${a}</strong><span class="sub ${ok ? 'ok' : 'bad'}">${st}</span>${sub && h`<span class="sub">${sub}</span>`}</span>${nut}</div>`;
  return ['Chỉ tài khoản chủ cấu hình được', h`${k.bang.map(b => { const r = t && t.bang.find(y => y.id === b.id); return h`<div class="ds"><h2 style="padding-top:12px">${b.ten}${!b.active && ' (đang ẩn)'}</h2>${dong('Google Sheets và Drive', r ? r.sheets.ok ? 'Đang chạy' : r.sheets.loi : 'Đã nối', !r || r.sheets.ok, '', h`<a class="btn sm" href="${b.sheets}" target="_blank" rel="noopener">Mở</a>`)}${dong('Khảo sát Google Form', !b.khaoSat ? 'Chưa có link' : r ? r.khaoSat.ok ? 'Đang chạy, ' + r.khaoSat.soCau + ' câu trả lời' : r.khaoSat.loi : 'Đã có link', b.khaoSat && (!r || r.khaoSat.ok), b.khaoSatTab ? 'Tab ' + b.khaoSatTab : '', h`<button class="btn sm ${b.khaoSat ? '' : 'main'}" data-a="linkKs" data-v="${b.id}">${b.khaoSat ? 'Sửa link' : 'Dán link'}</button>`)}</div>`; })}
  <div class="ds"><h2 style="padding-top:12px">Dùng chung</h2>${dong('Zalo Bot', !k.zalo.daCo ? 'Chưa có token' : t ? t.zalo.ok ? 'Đang chạy ' + (t.zalo.ten || '') : t.zalo.loi : 'Đã có token', k.zalo.daCo && (!t || t.zalo.ok), 'Token đã lưu không hiện lại', h`<button class="btn sm ${k.zalo.daCo ? '' : 'main'}" data-a="token">${k.zalo.daCo ? 'Đổi token' : 'Nhập token'}</button>`)}
  ${dong('Gửi qua Make', { ZALO: 'Đang tắt, chỉ gửi bằng Zalo Bot', MAKE: 'Đang gửi tin sang Make', CA_HAI: 'Gửi cả Zalo Bot và Make' }[k.make.qua], true, '', h`<a class="btn sm" href="#make">Mở</a>`)}${dong('Nhận mã kích hoạt', k.zalo.cach === 'WEBHOOK' ? 'Qua webhook, gần như ngay' : 'Tự hỏi Zalo, 5 phút một lần', true, '', h`<button class="btn sm" data-a="relay">Đổi</button>`)}</div><button class="btn main big" data-a="thuKn">Kiểm tra tất cả kết nối</button>`];
}
async function veUser() {
  const r = await goi('dsUser'), B = await goi('dsBang'); S.us = r.list; S.dsb = B.list;
  return [r.list.length + ' tài khoản', h`${r.list.sort((a, b) => b.chu - a.chu).map(u => h`<button class="card" style="border:0;text-align:left;cursor:pointer;gap:5px" data-a="suaUser" data-v="${u.id}"><span class="bar"><strong style="font-size:17px">${u.ten}</strong><span class="sub ${u.active ? '' : 'bad'}">${u.active ? u.id : 'Đã khóa'}</span></span>${B.list.map(b => h`<span class="bar" style="font-size:14px"><span class="sub">${b.ten}</span><span>${u.chu ? 'Toàn quyền' : (quyenHienCua((u.quyen || {})[b.id]).map(k => TENQ[k]).join(', ') || 'Không vào được')}</span></span>`)}</button>`)}<button class="btn main big" data-a="themUser">Thêm người dùng</button><button class="btn sm chu" data-a="datLaiTatCaMK">Đặt lại mật khẩu 123456 cho tất cả</button>`];
}
async function veGui() {
  const m = await goi('xemMau'), t = m.mau.NOI.text.replaceAll('{Bang}', m.bang);
  return ['Gửi tin này vào nhóm bang, rồi gửi mã riêng cho từng người.', h`<div class="box" style="white-space:pre-line">${t}</div>`, false, null, h`<button class="btn main big" data-a="chep" data-v="${t}">Chép tin gửi nhóm</button>${co('TINH_LUONG') && h`<button class="btn wide" data-a="chepMa2">Chép danh sách mã của bang</button>`}`];
}
async function veMake() {
  const c = (await goi('xemKetNoi')).make; if (!S.mk) S.mk = { qua: c.qua, tin: { ...c.tin }, url: '' }; const M = S.mk, d = (k, a, s) => h`<div class="row"><span><strong>${a}</strong><span class="sub">${s}</span></span>${sw('mkTin', M.tin[k], a).s ? new Raw(sw('mkTin', M.tin[k], a).s.replace('<button ', '<button data-v="' + k + '" ')) : ''}</div>`;
  return ['Chọn nơi gửi tin công và phiếu lương.', h`<h2 class="fs15">Gửi qua đâu</h2>${seg([['ZALO', 'Zalo Bot'], ['MAKE', 'Make'], ['CA_HAI', 'Cả hai']], M.qua, 'mkQua', 'Kênh gửi')}
  <div class="card"><label class="f">Link webhook của Make<input id="mkUrl" type="url" inputmode="url" autocomplete="off" value="${M.url}" placeholder="${c.duoi ? 'Đã lưu, kết thúc bằng ' + c.duoi : 'https://hook.eu1.make.com/...'}"></label><div class="sbw"><span class="${M.thu ? M.thuOk ? 'ok' : 'bad' : 'sub'}">${M.thu || (c.duoi ? 'Đã có link' : 'Chưa có link')}</span><button class="btn sm nhat" data-a="mkThu">Lưu và gửi thử</button></div>${c.duoi && h`<button class="btn sm chu" data-a="mkGo" style="color:var(--r)">Gỡ link này</button>`}</div>
  <h2 class="fs15">Tin nào gửi sang Make</h2><div class="ds">${d('CONG4', 'Công thứ 2, 3, 4', 'Tối Thứ 4')}${d('CONG7', 'Công cả tuần', 'Sáng Chủ nhật')}${d('LUONG', 'Phiếu lương', 'Tối Chủ nhật, sau khi chốt')}${di('mau', 'Mẫu tin nhắn', 'Sửa nội dung từng loại tin')}</div>
  <details class="xo"><summary>Dữ liệu gửi kèm</summary><p>Mỗi bang, mỗi loại tin là một lượt webhook. Trường <b>danh_sach</b> chứa từng người có công trong tuần:</p><p class="sub" style="margin-top:6px">stt, ten_ingame, ten_zalo, ma_dinh_danh, zalo_chat_id, cong_t2_t4, so_cong, thuong_cong, he_so, luong, thuong_kim, tong_nhan, noi_dung</p></details>
  <p class="sub">Link chỉ tài khoản chủ xem và sửa được. Sau khi lưu, app chỉ hiện 4 ký tự cuối.</p>`, false, null, h`<button class="btn main big" data-a="mkLuu">Lưu kết nối</button>`];
}
async function veTinh() {
  const c = await goi('xemCachTinh', { date: S.ngay }); S.ct = c; const d = (a, t, s, on) => h`<div class="row"><span><strong>${t}</strong><span class="sub">${s}</span></span>${sw(a, on, t)}</div>`, gop = c.Cach_Chia === 'TONG', t = c.tuan, v = c.viDu, dg = (a, b, k) => h`<tr><th scope="row">${a}${b && h`<span class="sub">${b}</span>`}</th><td class="ok">${k}</td></tr>`, kn = gop ? 'Bonus_Multiply_By_Factor' : 'Chi_Tiet_Nhan_He_So', mx = t ? Math.max(1, ...t.nhom.map(n => +n.kim)) : 1;
  const bang = t && t.cach === c.Cach_Chia && (gop ? h`<div class="box" style="padding:4px 16px"><table class="full"><tbody>${dg('Kim còn lại', 'tổng thu − tổng chi', so(t.conLai) + ' kim')}${dg('Tổng công cả bang', 'đã nhân hệ số, gồm thưởng công', so(t.tongCong) + ' công')}${dg('Giá 1 công', 'kim còn lại ÷ tổng công', so(t.donGia, 4) + ' kim')}</tbody></table></div>`
    : h`<div class="box" style="padding:10px 16px 4px"><div class="sub" style="display:flex;justify-content:space-between"><span>Quỹ từng nhóm</span><span>1 công</span></div>${t.nhom.map(n => h`<div class="qn ${lop(n.ma)}"><b>${n.ten}</b><div><span aria-hidden="true"><i style="width:${Math.max(0, n.kim / mx * 100)}%"></i></span><span class="sub">${so(n.kim)} kim ÷ ${so(n.cong)} công</span></div><b>${so(n.gia)}</b></div>`)}</div>`);
  const nhan = v && v.bac && Math.abs(v.thuong - v.bac) > 0.001, vd = bang && v && h`<table class="full"><thead><tr><th scope="col">Ví dụ: ${v.ten}, hệ số ${so(v.heSo)}</th><th scope="col">Kim</th></tr></thead><tbody>${gop ? h`${dg('Công tính lương', v.bac ? nhan ? '(đi ' + so(v.goc) + ' + thưởng ' + so(v.bac) + ') × ' + so(v.heSo) : 'đi ' + so(v.goc) + ' × ' + so(v.heSo) + ' + thưởng ' + so(v.bac) : 'đi ' + so(v.goc) + ' × ' + so(v.heSo), so(v.tong) + ' công')}${dg('Lương', so(v.tong) + ' × ' + so(t.donGia, 4), so(v.luong))}`
    : t.nhom.map(n => { const g = v.theoLoai[v.loai.indexOf(n.ma)] / v.heSo, b = n.ma === t.vao && (nhan || v.heSo === 1) ? v.bac : 0; return g + b > 0 && dg(n.ten, (b ? '(đi ' + so(g) + ' + thưởng ' + so(b) + ')' : so(g)) + ' × ' + so(n.gia) + ' × ' + so(v.heSo), so((g + b) * n.gia * v.heSo)); })}${!gop && v.bac > 0 && !nhan && v.heSo !== 1 && t.vao && dg('Thưởng công', so(v.bac) + ' × ' + so(t.nhom.find(n => n.ma === t.vao).gia), so(v.bac * t.nhom.find(n => n.ma === t.vao).gia))}${dg('Tổng nhận (đã làm tròn)', 'gồm thưởng kim ' + so(v.kimRieng), so(v.tongKim))}</tbody></table>`;
  const giai = gop ? [['Ví dụ nhỏ', 'Thu 10 kim, chi 2 kim, còn 8. Cả bang 80 công thì 1 công = 0,1 kim. Ai có 20 công nhận 2 kim.'], ['Hoạt động', 'Giá như nhau, kể cả Boss.'], ['Thưởng công', c.Bonus_Multiply_By_Factor ? 'Đang nhân hệ số.' : 'Đang không nhân hệ số.']]
    : [['Nhóm PLD', 'Gộp thu Boss, PLD, BHTA, Lục Đại rồi trừ hết chi.'], ['Nhóm khác', 'Không trừ chi nữa.'], ['Boss', 'Không có lương riêng. Công Boss chỉ đếm để xét thưởng công.'], ['Thưởng công', 'Tính theo giá CTC. CTC không có thu thì theo giá VTT. Cả hai không có thu thì bằng 0 và hệ thống nhắc admin.'], ['Hệ số', c.Chi_Tiet_Nhan_He_So ? 'Nhân cả công đi và thưởng công.' : 'Chỉ nhân công đi, thưởng công không nhân.']];
  return [tenBang() + '. Đổi công thức chỉ tính lại tuần chưa chốt.', h`<div class="ds">${d('ct_Tinh_Luong', 'Tính lương', c.Tinh_Luong ? 'Đang bật' : 'Đang tắt, chỉ chấm công', c.Tinh_Luong)}</div>
  <div class="g2" role="group" aria-label="Công thức tính lương">${[['TONG', 'Tính gộp', 'một giá mọi công'], ['THEO_LOAI', 'Chi tiết', 'mỗi nhóm một giá']].map(x => h`<button class="chip ${c.Cach_Chia === x[0] ? 'on' : ''}" aria-pressed="${c.Cach_Chia === x[0] ? 'true' : 'false'}" data-a="cachChia" data-v="${x[0]}"><b>${x[1]}</b><small>${x[2]}</small></button>`)}</div>
  <div class="ds">${d('ct_' + kn, 'Nhân hệ số thưởng công', c[kn] ? 'Đang bật: hệ số 2, thưởng 4 thành 8' : 'Đang tắt: hệ số 2, thưởng 4 vẫn là 4', c[kn])}${d('ct_Thuong_Tru_Quy', 'Thưởng riêng trừ vào quỹ', c.Thuong_Tru_Quy ? 'Lấy từ tổng thu, như bảng cũ' : 'Từ nguồn khác, không trừ quỹ', c.Thuong_Tru_Quy)}<div class="row"><span><strong>Mốc thưởng công</strong><span class="sub">${c.mocs.length ? c.mocs.map(m => so(m[0]) + ' công thêm ' + so(m[1])).join(', ') : 'Chưa có mốc'}</span></span><button class="btn sm nhat" data-a="moc">Sửa</button></div></div>
  ${bang || (c.Tinh_Luong && h`<p class="sub">${t ? 'Tuần đang xem đã chốt bằng công thức kia. Công thức mới áp dụng cho tuần chưa chốt.' : 'Chưa có bảng công tuần này.'}</p>`)}
  <details class="xo"><summary>Xem cách tính</summary><p style="margin-bottom:8px"><b>Tổng nhận</b> = ${gop ? 'công × giá 1 công + thưởng kim' : 'cộng (công × giá × hệ số) từng nhóm + thưởng kim'}</p>${vd}<table class="full giai"><tbody>${giai.map(g => h`<tr><th scope="row">${g[0]}</th><td>${g[1]}</td></tr>`)}</tbody></table></details>
  <p class="sub">Mỗi công thức nhớ công tắc nhân hệ số riêng.</p>`];
}
async function veTongKet() {
  if (!S.x) await taiX(); const k = await goi('xemTongKet', { week: S.x.week.sheet }); S.tk = k; const co = k.rows.filter(r => +r.cong || +r.tong);
  return ['Tuần ' + ngan(S.x.week.start) + ' đến ' + ngan(S.x.week.end) + (k.daChot ? ', đã chốt.' : ', số còn có thể thay đổi.'), h`${dauTongKet(k)}<p class="sub">Bấm tên để xem hoặc chép tin từng người. Tin là chữ thuần, lấy đúng số trong bảng này.</p>
  ${co.length ? h`<div class="ds hai">${co.map(r => h`<button class="nguoi" data-a="xemTin" data-v="${r.stt}"><span><span>${r.stt}. ${r.ten}</span>${k.coLuong && h`<b>${so(r.tong)}</b>`}</span><span class="sub">${so(r.cong)} công${r.thuong > 0 && ', thưởng ' + so(r.thuong)}, hệ số ${so(r.heSo)}</span></button>`)}</div>` : h`<p class="none">Chưa ai có công trong tuần này.</p>`}`];
}
async function veMauDS() {
  const r = await goi('dsMauTin'), nhom = {}; r.list.forEach(m => (nhom[m.kind] = nhom[m.kind] || []).push(m));
  return ['Tự đặt tên, không cố định theo thứ 4/chủ nhật/lương. Chạm vào mẫu để sửa, chọn mẫu khi Gửi ngay hoặc đặt Lịch gửi.',
  h`${Object.keys(KINDTEN).filter(k => nhom[k]).map(k => h`<h2 class="fs15">${KINDTEN[k]}</h2><div class="ds">${nhom[k].map(m => h`<a class="row" href="#mau?kind=${k}&id=${m.id}"><span><strong>${m.ten}</strong>${m.macDinh && nhom[k].length > 1 && h`<span class="sub">Mặc định</span>`}</span>${ic('phai', 22, 2.2)}</a>`)}</div><button class="btn sm nhat" data-a="mtMoi" data-v="${k}">+ Thêm mẫu</button>`)}`];
}
async function canhMau() {
  const e = $('#mtben'), M = S.mt; if (!e) return; const t = $('#mt').value, k = M.kind; let r, loi = ''; try { if (k !== 'NOI' && !S.x) await taiX(); r = await goi('xemThuMau', { kind: k, text: t, week: S.x ? S.x.week.sheet : '', stt: M.stt || 0 }, 1); } catch (x) { loi = x.message; }
  if (!$('#mtben') || M.kind !== k || $('#mt').value !== t) return; M.tin = r ? r.tin : ''; $('#mtben').innerHTML = out(loi ? h`<div class="alert"><p>${loi}</p></div>` : h`${r.ten && h`<div class="sbw"><span>Số của <b>${r.stt}. ${r.ten}</b></span><button class="btn sm nhat" data-a="mtNguoi">Đổi người</button></div>`}<p class="bong">${r.tin}</p><div style="display:flex;justify-content:space-between;align-items:center"><span class="sub">${so(r.tin.length)} ký tự, tối đa 2.000</span><button class="btn sm" data-a="mtChep">Chép tin</button></div>`);
}
async function veMau() {
  const qs = new URLSearchParams(location.hash.split('?')[1] || ''), kind = qs.get('kind'), id = qs.get('id') || '', rong = innerWidth >= 1000, khoa = id || ('moi:' + kind);
  if (!S.mt || S.mt.g !== S.g || S.mt.khoa !== khoa) {
    const r = await goi('dsMauTin'), m = id ? r.list.find(x => x.id === id) : null, cung = r.list.filter(x => x.kind === kind), mau0 = cung[0] || {};
    S.mt = { g: S.g, khoa: khoa, kind: kind, id: id, ten: m ? m.ten : '', noiDung: m ? m.noiDung : '', macDinh: m ? m.macDinh : !cung.length, muc: mau0.muc || [], soCungLoai: cung.length, xem: '' };
  }
  const M = S.mt; if (rong) M.xem = '';
  const dau = !rong && seg([['', 'Soạn'], ['1', 'Xem thử']], M.xem || '', 'mtXem', 'Soạn hoặc xem thử'), tt = tenBang() + '. ' + KINDTEN[M.kind] + (id ? '' : ' · mẫu mới');
  if (M.xem) {
    if (M.kind !== 'NOI' && !S.x) await taiX(); let r, loi = ''; try { r = await goi('xemThuMau', { kind: M.kind, text: M.noiDung, week: S.x ? S.x.week.sheet : '', stt: M.stt || 0 }); M.tin = r.tin; } catch (e) { loi = e.message; M.tin = ''; }
    return [tt, h`${dau}${loi ? h`<div class="alert"><p>${loi}</p></div>` : h`${r.ten && h`<div class="sbw"><span>Số của <b>${r.stt}. ${r.ten}</b></span><button class="btn sm nhat" data-a="mtNguoi">Đổi người</button></div>`}<p class="bong">${r.tin}</p><p class="sub ${r.tin.length > 2000 ? 'bad' : ''}">${so(r.tin.length)} ký tự, tối đa 2.000.</p>`}`, false, null, h`<div class="g2"><button class="btn big" data-a="mtChep">Chép tin</button><button class="btn main big" data-a="mtLuu">Lưu mẫu</button></div>`];
  }
  const muc = M.them ? M.muc : M.muc.filter(x => ['Tên ingame', 'Tên Zalo', 'STT', 'Bang', 'Tuần', 'Số công', 'Công T2-T4', 'Chi tiết T2-T4', 'Công từng loại', 'Tổng nhận', 'Cách tính'].includes(x));
  return [tt, h`${dau}<label class="f">Tên mẫu (tự đặt)<input id="mtTen" value="${M.ten}" maxlength="60"></label>
  <div class="doi"><div><label class="f">Nội dung<textarea id="mt" style="min-height:${M.kind === 'LUONG' ? 380 : 330}px" maxlength="1500">${M.noiDung}</textarea></label><h2 class="fs15">Chạm để chèn vào chỗ con trỏ</h2><div class="muc">${muc.map(x => h`<button class="btn sm nhat" data-a="mtChen" data-v="${x}">${x}</button>`)}${muc.length < M.muc.length && h`<button class="btn sm nhat" data-a="mtThem">Xem thêm</button>`}</div><p class="sub">Phần trong ngoặc nhọn được thay bằng số của từng người. Các chữ còn lại sửa tùy ý.</p>
  ${M.soCungLoai > 1 && h`<label class="ck" style="justify-content:flex-start;gap:10px"><input type="checkbox" id="mtMacDinh" ${M.macDinh ? 'checked' : ''}><span>Đặt làm mặc định, dùng khi Gửi ngay/Lịch gửi không chọn mẫu khác</span></label>`}</div>${rong && h`<div><h2 class="fs15">Xem thử</h2><div id="mtben" class="dsev"></div></div>`}</div>`, false, rong && canhMau,
  h`<div class="g2"><button class="btn big" data-a="mtChep">Chép tin</button><button class="btn main big" data-a="mtLuu">Lưu mẫu</button></div>${id && M.soCungLoai > 1 && h`<button class="btn big" style="color:var(--r);margin-top:8px" data-a="mtXoa" data-v="${id}">Xoá mẫu này</button>`}`];
}
async function veViec() {
  const L = S.viec, nut = { Duyet: 'Duyệt', ChamCong: 'Gửi ảnh', KetNoi: 'Sửa' }, d = v => h`<div class="row"><span><strong>${v.noiDung}</strong><span class="sub">${v.bang}</span></span><button class="btn sm ${v.gap ? 'main' : ''}" data-a="viec" data-v="${L.indexOf(v)}">${nut[v.toi] || 'Xem'}</button></div>`, g = L.filter(v => v.gap), r = L.filter(v => !v.gap);
  return [L.length ? L.length + ' việc, làm xong tự biến mất.' : 'Đã xong hết.', h`${g.length > 0 && h`<h2 class="bad">Cần làm ngay</h2><div class="ds">${g.map(d)}</div>`}${r.length > 0 && h`<h2>Khi rảnh</h2><div class="ds">${r.map(d)}</div>`}${!L.length && h`<p class="none">Không còn việc nào.</p>`}<button class="btn wide" data-a="chuong">Kiểm tra lại</button>`];
}
function veHuongDan() {
  const v = S.vt || (chu() ? 'chu' : co('TINH_LUONG') ? 'ad' : 'tk');
  return ['Chọn vai trò, rồi mở việc cần làm.', h`${seg(Object.keys(HD).map(k => [k, HD[k][0]]), v, 'vt', 'Vai trò')}${HD[v][1].map(m => m[2] ? h`<details class="xo"><summary><span>${m[0]}<span class="sub" style="font-weight:400">${m[1]}</span></span></summary><ol>${m[2].map(b => h`<li>${b}</li>`)}</ol>${m[3] && MH[m[3]] && co(MH[m[3]][1]) && h`<a class="btn nhat wide mt14" href="#${m[3]}">${m[4]}</a>`}</details>` : co('CHAM_CONG') && h`<div class="ds">${di(m[3], m[0], m[1])}</div>`)}${co('CHAM_CONG') && h`<button class="btn chu" data-a="chiLai">Xem lại chỉ dẫn từ đầu</button>`}`];
}
function chiDan(i = 0, lai) {
  if (!lai && (nho.doc('vl_hd') || !co('CHAM_CONG') || dlg.open)) return; document.querySelectorAll('.den,.chan,.chi').forEach(e => e.remove());
  const tim = s => [...document.querySelectorAll(s.replace(':not(.an)', ''))].find(e => e.offsetWidth); while (i < BUOC.length && !tim(BUOC[i][0])) i++;
  if (i >= BUOC.length) { nho.ghi('vl_hd', '1', true); return; }
  const b = BUOC[i], e = tim(b[0]); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), tren = r.top > innerHeight / 2, k = 6;
  document.body.insertAdjacentHTML('beforeend', out(h`<div class="chan"></div><div class="den" style="left:${r.left - k}px;top:${r.top - k}px;width:${r.width + 2 * k}px;height:${r.height + 2 * k}px"></div><section class="chi" role="dialog" aria-label="Chỉ dẫn, bước ${i + 1} trên ${BUOC.length}" style="${tren ? 'bottom:' + (innerHeight - r.top + 22) : 'top:' + (r.bottom + 22)}px"><p class="sub" style="color:var(--p);font-weight:700">Bước ${i + 1} trên ${BUOC.length}</p><h2>${b[1]}</h2><p style="color:var(--m)">${b[2]}</p><div><button class="btn chu" style="color:var(--m);padding:0" data-a="chiDong">Bỏ qua</button><button class="btn main" data-a="chiTiep" data-v="${i + 1}">${i + 1 < BUOC.length ? 'Tiếp' : 'Bắt đầu dùng'}</button></div></section>`)); $('.chi .main').focus({ preventScroll: true });
}
async function lam(f) { if (ban) return; ban = true; try { await f(); } catch (e) { bao(e.message); } finally { ban = false; } }
async function chot(them) {
  const r = await goi('chotLuong', { week: S.x.week.sheet, ...them });
  if (r.ok) { bao(r.already ? 'Tuần này đã chốt từ trước' : ART || !r.coLuong ? 'Đã chốt tuần này' : r.guiNgay ? 'Đã chốt. Phiếu lương đang được gửi.' : 'Đã chốt. Phiếu lương gửi lúc ' + r.guiLuc + '.'); chuong(); return ve(); }
  if (r.code === 'CHUA_CHAM_DU') { if (await hoi('Còn hoạt động chưa có công', h`<p>${r.list.join(', ')}</p><p>Nếu các hoạt động này không diễn ra thì chốt được.</p>`, 'Vẫn chốt', 'red')) return chot({ xacNhanTrong: true }); return; }
  await hoi('Chưa chốt được', h`<p style="white-space:pre-line">${r.message}</p>`, '');
}

'use strict';
const API_URL = 'https://asia-southeast1-diemdanhvltk-909a8.cloudfunctions.net/api';
const ART = false, MH_RIENG = { ketnoi: ['Kết nối dữ liệu', 'ADMIN_BANG', veKetNoi], user: ['Người dùng', 'ADMIN_BANG', veUser], make: ['Kết nối Make', 'ADMIN_BANG', veMake] };

const S = { url: '', user: '', key: '', me: null, bang: [], g: '', ngay: '', tg: '', x: null, viec: [], files: [], tv: null, loc: 'all', tim: '', di: 0, kl: '', nb: {}, nhap: {}, ca: null, caDoi: 0, duyetChon: {}, duyetHoc: {} };
const TENQ = { XEM: 'Chỉ xem', CHAM_CONG: 'Chấm công', TINH_LUONG: 'Tính lương', ADMIN_BANG: 'Admin bang', CHU: 'Toàn quyền' };
const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');

const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
class Raw { constructor(s) { this.s = s; } }
const out = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : v === false || v == null ? '' : esc(v);
const h = (t, ...v) => new Raw(t.reduce((a, s, i) => a + s + (i < v.length ? out(v[i]) : ''), ''));
const so = (n, d = 2) => Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: d });
const homNay = () => new Date(Date.now() + 252e5).toISOString().slice(0, 10);
const cong = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const thu = d => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return w ? w + 1 : 8; }, tThu = t => +t === 8 ? 'CN' : 'T' + t, ngan = d => d.slice(8) + '/' + d.slice(5, 7);
const gio = g => g.replace(':00', 'h').replace(':', 'h');
const khoa = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
const lamTronCong = x => { const le = x - Math.floor(x); return le < 0.5 ? Math.floor(x) : Math.ceil(x); };
const pg = (lb, v, go, cls, unit, main) => h`<button class="pg-cell${main ? ' pg-main' : ''}"${go ? ` data-a="luongTab" data-v="${go}"` : ' disabled'}><span class="pg-label">${lb}</span><b class="pg-val ${cls || ''}">${so(v)}</b>${unit ? h`<span class="pg-unit">${unit}</span>` : ''}</button>`;
const quyenCua = (g = S.g) => (S.bang.find(b => b.id === g) || {}).quyen || [], co = (q, g) => quyenCua(g).indexOf(q) >= 0, chu = () => !!(S.me && S.me.chu);
const nho = { doc(k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch { return ''; } }, ghi(k, v, lau) { try { (lau ? localStorage : sessionStorage).setItem(k, v); } catch { /* chế độ riêng tư */ } }, xoa(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch { /* bỏ qua */ } } };
let tm; 


let dang = 0; const bz = document.createElement('div'); bz.className = 'busy';
const DOC = ['toi', 'nhacViec', 'xem', 'xemThang', 'dsThanhVien', 'xemTongKet', 'xemCachTinh', 'xemKhaoSat', 'dsBang', 'dsUser', 'xemKetNoi', 'xemMau', 'dsLichGui'], CHI_DOC = ['kiemTen', 'xemThuMau', 'doiChieu', 'thuMake'];
const NHO = ['toi', 'nhacViec', 'xem', 'dsThanhVien'], TUOI = 20000; let dem = new Map(), hangDoc = [], doi = 0;
const khoDem = () => { try { return localStorage.getItem('vl_key') ? localStorage : sessionStorage; } catch { return null; } };


let hen; 


const docChung = q => new Promise((ok, ko) => { hangDoc.push({ q, ok, ko }); if (hangDoc.length === 1) setTimeout(() => { const ds = hangDoc; hangDoc = []; (ds.length === 1 ? gui(ds[0].q).then(j => [j]) : gui({ action: 'nhieu', ds: ds.map(x => x.q) }).then(j => soat(j).list)).then(l => ds.forEach((x, i) => x.ok(l[i])), e => ds.forEach(x => x.ko(e))); }, 8); });


const tienDoc = () => setTimeout(() => { if (!S.me || document.hidden) return; const w = S.x && S.x.week ? [['dsThanhVien', { week: S.x.week.sheet }]] : []; [['dsThanhVien', {}], ...w].forEach(x => goi(x[0], x[1], 1).catch(() => {})); }, 600);

const toiMay = matchMedia('(prefers-color-scheme: dark)'), apMau = () => { const v = nho.doc('vl_mau') || 'auto'; document.documentElement.dataset.mau = v === 'auto' ? toiMay.matches ? 'toi' : 'sang' : v; }; apMau(); toiMay.addEventListener('change', apMau);
const LOP = ['PLD', 'QUA', 'BOSS', 'MB', 'VTT', 'CTC'], lop = m => 'c-' + (LOP.includes(m) ? m : 'KHAC');
const BANG_MAU_NHOM = [
  ['#1872c2', '#e3f0fc', '#0d4f8b', '#fff', '#17375c', '#a9d3fb'], ['#c12d86', '#fce6f3', '#8f1c63', '#fff', '#4d1c3c', '#fbb4de'],
  ['#e2a400', '#fdf1cc', '#6b4a00', '#2b1e00', '#47380c', '#ffdf85'], ['#c4500f', '#fde8dc', '#8a370a', '#fff', '#4f2712', '#ffc3a0'],
  ['#127c54', '#dcf4ea', '#0b5a3b', '#fff', '#123f31', '#97e6c4'], ['#7b59d4', '#ebe5fb', '#472a96', '#fff', '#33275f', '#cdbdff'],
  ['#0e8f8f', '#dcf6f6', '#0a5f5f', '#fff', '#0e3636', '#8fe6e6'], ['#9b7a1f', '#f8edd3', '#6b5414', '#fff', '#3a2e0b', '#edd38c'],
  ['#d4457a', '#fbe1ea', '#8f2d52', '#fff', '#511e33', '#f6a9c6'], ['#3d6ad1', '#e1e9fb', '#28459b', '#fff', '#1c2c56', '#aec0f7']
];
const mauNhomRieng = mau => { const b = BANG_MAU_NHOM[((+mau || 0) % BANG_MAU_NHOM.length + BANG_MAU_NHOM.length) % BANG_MAU_NHOM.length], toi = document.documentElement.dataset.mau === 'toi'; return `--c:${b[0]};--cn:${toi ? b[4] : b[1]};--ct:${toi ? b[5] : b[2]};--cc:${b[3]}`; };
const IC = { cham: 'M6.5 5h11a3 3 0 0 1 3 3v9.500a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM8 3v4M16 3v4M8.500 13.500l2.500 2.500 4.500-4.500', duyet: 'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM3 20.500c.6-4 3.400-6 7-6 1.300 0 2.500.3 3.500.8M15.500 18.500l2 2 4-4', luong: 'M19.500 6.500c0 1.700-3.400 3-7.500 3s-7.500-1.300-7.500-3 3.400-3 7.500-3 7.500 1.300 7.500 3zM4.500 6.500v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6.500M4.500 12v5.500c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V12', tv: 'M12.500 8.500a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0zM2.500 19.500c.4-3.500 3-5.500 6.500-5.500s6.100 2 6.500 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .8 3.200 2.500 3.500 5', caidat: 'M4 7h9M18 7h2M4 17h2M11 17h9M18 7a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM11 17a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z', chuong: 'M6 9.500a6 6 0 0 1 12 0c0 5.500 2.500 7 2.500 7h-17s2.500-1.500 2.500-7M10 20.300a2.200 2.200 0 0 0 4 0', anh: 'M6 5h12a3 3 0 0 1 3 3v8.500a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM10.100 10a1.600 1.600 0 1 1-3.200 0 1.600 1.600 0 0 1 3.200 0zM4 17.500l5-4.500 3.500 3 3-2.500 5 4', xong: 'M5 12.500l4.500 4.500L19 7.500', xuong: 'M6 9.500l6 6 6-6', trai: 'M14.500 6l-6 6 6 6', phai: 'M9.500 6l6 6-6 6', dong: 'M6.500 6.500l11 11M17.500 6.500l-11 11',
  botzalo: 'M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9l-4.500 3.500V17H7a3 3 0 0 1-3-3V6zM8 8.500h8M8 12h5',
  chep: 'M11 9h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' };
const ic = (k, z = 24, w = 1.9) => new Raw(`<svg aria-hidden="true" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[k]}"/></svg>`);



const o = (n, l, v = '', a = '') => h`<label class="f">${l}<input name="${n}" value="${v}" ${new Raw(a)}></label>`;
const sw = (a, on, l, v) => h`<button class="sw" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${l}" data-a="${a}" ${new Raw(v != null ? `data-v="${esc(v)}"` : '')}></button>`;
const seg = (ds, on, a, nhan) => h`<div class="loc" role="group" aria-label="${nhan}">${ds.map(d => h`<button aria-pressed="${d[0] === on ? 'true' : 'false'}" data-a="${a}" data-v="${d[0]}">${d[1]}</button>`)}</div>`;

const MH = {
  cham: ['Chấm công', 'CHAM_CONG', veCham], tv: ['Thành viên', 'XEM', veTV], luong: ['Công và lương', 'XEM', veLuong], caidat: ['Cài đặt', 'XEM', veCaiDat],
  viec: ['Việc cần làm', 'XEM', veViec], thuong: ['Thưởng riêng', 'TINH_LUONG', veThuong], khaosat: ['Nhập danh sách từ file', 'TINH_LUONG', veKhaoSat], lich: ['Lịch hoạt động', 'TINH_LUONG', veLich], tongket: ['Bảng tổng kết', 'TINH_LUONG', veTongKet],
  kiemten: ['Kiểm tra tên', 'CHAM_CONG', veKiemTen], mauds: ['Mẫu tin nhắn', 'TINH_LUONG', veMauDS], mau: ['Sửa mẫu', 'TINH_LUONG', veMau],
  bang: ['Quản lý bang', 'ADMIN_BANG', veBang], tinh: ['Cách tính lương', 'ADMIN_BANG', veTinh], huongdan: ['Hướng dẫn', 'XEM', veHuongDan], gui: [ART ? 'Gửi tin qua Zalo' : 'Nối Zalo', 'CHAM_CONG', veGui],
  phatluong: ['Phát lương', 'TINH_LUONG', vePhatLuong], botzalo: ['Bot Zalo', 'TINH_LUONG', veBotZalo], lichgui: ['Lịch gửi', 'TINH_LUONG', veLichGui], thongbao: ['Thông báo', 'XEM', veThongBao], thongbaols: ['Lịch sử thông báo', 'XEM', veThongBaoLS], xoacong: ['Xoá công', 'CHAM_CONG', veXoaCong], ...MH_RIENG
};
const CHA = { kiemten: 'cham', mauds: 'botzalo', mau: 'mauds', make: 'ketnoi', thuong: 'luong', tongket: 'luong', khaosat: 'tv', lich: 'caidat', ketnoi: 'caidat', bang: 'caidat', user: 'caidat', tinh: 'caidat', viec: '', huongdan: '', gui: 'huongdan', phatluong: 'tv', lichgui: 'botzalo', thongbao: 'caidat', thongbaols: 'thongbao', xoacong: 'luong' };
const trang = () => { const t = location.hash.slice(1).split('?')[0]; return MH[t] && co(MH[t][1]) ? t : co('CHAM_CONG') ? 'cham' : 'luong'; };
const den = t => { if (location.hash === '#' + t) ve(); else location.hash = t; };
const choDuyet = () => S.viec.filter(v => v.guild === S.g && v.loai === 'DUYET_TEN').reduce((a, v) => a + v.soLuong, 0);

const XUONG = h`<div class="xuong" role="status" aria-label="Đang tải dữ liệu"><i></i><i></i><i></i><i></i></div>`;

let luot = 0;


const taiX = async () => { S.x = await goi('xem', { date: S.ngay }); return S.x; };
const tenBang = () => (S.bang.find(b => b.id === S.g) || {}).ten, gioSo = (d, g) => Date.parse(d + 'T' + g + ':00+07:00'), thuDai = d => { const t = thu(d); return t === 8 ? 'Chủ nhật' : 'Thứ ' + t; };
const di = (t, a, b) => h`<a class="row" href="#${t}"><span><strong>${a}</strong><span class="sub">${b}</span></span>${ic('phai', 22, 2.2)}</a>`;





const MO = [['nay', 'Hôm nay'], ['qua', 'Hôm qua'], ['tuan', 'Tuần này'], ['thang', 'Tháng này']];
const boLoc = () => seg(MO, S.tg || (S.ngay === homNay() ? 'nay' : S.ngay === cong(homNay(), -1) ? 'qua' : ''), 'tg', 'Lọc theo thời gian');

const batJs = v => v === true || String(v).toUpperCase() === 'TRUE';