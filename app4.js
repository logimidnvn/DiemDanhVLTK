'use strict';
function batJs(v) { return v !== false; }
function oNghi(x, gan) {
  if (!x.events.length) return h`<div class="box"><h2 style="font-size:19px;font-weight:800">Chưa có lịch hoạt động</h2>${co('TINH_LUONG') && h`<button class="btn wide" style="margin-top:10px" data-a="nhomPLQL">Cài đặt ngay</button>`}</div>`;
  return h`<div class="box"><h2 style="font-size:19px;font-weight:800">${thuDai(S.ngay)} bang nghỉ</h2>${gan && h`<p class="sub" style="font-size:15px;margin:6px 0 14px">Ngày gần nhất có hoạt động là ${thuDai(gan)}, ${ngan(gan)}.</p><button class="btn wide" data-a="toi" data-v="${gan}">Xem ${thuDai(gan)}, ${ngan(gan)}</button>`}</div>`;
}
function ngayTuanHD(hd, homT) { return [2, 3, 4, 5, 6, 7, 8].map(t => { const ds = hd.filter(d => d.thu === t), n = ds.length, xg = ds.filter(d => d.co).length; return { t, st: !n ? 'none' : xg === n ? 'full' : xg === 0 ? 'miss' : 'half', today: t === homT }; }); }
function nhomTheoLoai(hd) { const nhom = {}; hd.forEach(d => { const k = d.loai || 'KHAC'; (nhom[k] = nhom[k] || { loai: k, ten: d.ten, items: [] }).items.push(d); }); return Object.values(nhom); }
function luongChiTietTongHtml(x) {
  const f = x.formula;
  return h`<p class="sub" style="font-weight:700;margin:14px 0 2px;display:flex;align-items:center;gap:5px">Kim 1 công quy đổi: <b>${so(lamTronCong(f.donGia))} kim</b><button type="button" class="ibtn" data-a="piTip" data-v="giadc" aria-label="Vì sao">i</button></p>
  <p class="sub" style="font-weight:700;margin:10px 0 2px">Lương chi tiết</p>
  <p class="sub" style="margin:0 0 8px">Hệ số: ${so(f.heSo)}</p>
  <div class="formula-box">
  <div class="ln"><span>Công gốc</span><b>${so(f.congGoc)} công</b></div>
  <div class="ln"><span>Công thưởng</span><b>${so(f.thuong)}</b></div>
  <div class="ln"><span>Tổng công</span><b>${so(f.tong)}</b></div>
  <div class="ln" style="margin-top:4px;border-top:1px solid var(--l);padding-top:6px"><span>${so(f.tong)} công × ${so(giaLe(f.donGia))}</span><b style="color:var(--i)">${so(f.luong)} kim</b></div>
  ${dongThuong(x).map(r => h`<div class="ln"><span>${r.ten}${r.phu ? ': ' + r.phu : ''}</span><b>${so(r.kim)}</b></div>`)}
  <div class="ln" style="margin-top:4px;border-top:1px solid var(--l);padding-top:6px"><span>Tổng nhận (đã làm tròn)</span><b>${so(x.tongKim)} kim</b></div>
  </div>`;
}
// Số lẻ trước khi làm tròn, vd "14,7 kim = ". Cắt bớt (không làm tròn) để 14,498 không hiện thành 14,5 rồi lại ra 14.
const giaLe = v => Math.floor((+v || 0) * 100 + 1e-6) / 100;
const kimLe = v => { const n = giaLe(v); return Number.isInteger(n) ? '' : so(n) + ' kim = '; };
function piTipCaNhan(v) {
  const x = S.ca, p = v.split('|'), k = p[0]; let tieu, than, t = x.tongBang || {}; const tru = Math.round(((+t.thu || 0) - (+t.chi || 0) - (+t.conLai || 0)) * 100) / 100;
  if (k === 'thu') return dsInfoPopup(x, 'THU');
  else if (k === 'chi') return dsInfoPopup(x, 'CHI');
  else if (k === 'thuong') return dsInfoPopup(x, 'RIENG');
  else if (k === 'conlai') { tieu = 'Còn lại'; than = h`<p>Còn lại = Thu − Chi${tru ? ' − Thưởng trừ quỹ' : ''}.</p><p class="calc-eq">${so(t.thu)} − ${so(t.chi)}${tru ? ' − ' + so(tru) : ''} = <b style="color:var(--ok)">${so(t.conLai)} kim</b></p>`; }
  else if (k === 'giadc') { tieu = 'Kim 1 công quy đổi'; than = h`<p>(Thu − Chi) / Tổng công quy đổi cả bang, làm tròn đến số nguyên gần nhất (từ 0,5 trở lên thì làm tròn lên):</p><p class="calc-eq">${kimLe((x.formula || {}).donGia)}<b style="color:var(--ok)">${so(lamTronCong((x.formula || {}).donGia || 0))} kim/công</b></p>`; }
  else {
    const g = (x.giaChips || []).find(g => g.ma === p[1]), ma = g ? g.ma : p[1];
    const thuN = (x.kim || []).filter(k => k.Loai === 'THU' && k.Quy === ma).reduce((a, k) => a + (Number(k.So_Kim) || 0), 0);
    const chiN = (x.kim || []).filter(k => k.Loai === 'CHI' && k.Quy === ma).reduce((a, k) => a + (Number(k.So_Kim) || 0), 0);
    const quyN = g && g.quy != null ? g.quy : thuN - chiN, bu = Math.round((thuN - chiN - quyN) * 100) / 100; // phần quỹ bị trừ để bù khoản chi chung
    tieu = 'Kim 1 công ' + (g ? g.ten : '');
    than = g && g.tongCong > 0 ? h`<p>(Thu − Chi hoạt động) / Tổng công hoạt động, làm tròn đến số nguyên gần nhất (từ 0,5 trở lên thì làm tròn lên):</p>${chiN > 0 ? h`<p class="calc-eq">${so(thuN)} − ${so(chiN)} = ${so(thuN - chiN)} kim</p>` : ''}${bu > 0 ? h`<p class="calc-eq">Bù khoản chi chung ${so(bu)} kim, còn ${so(quyN)} kim</p>` : ''}<p class="calc-eq">${so(quyN)} / ${so(g.tongCong)} công = ${kimLe(g.gia)}<b style="color:var(--ok)">${so(lamTronCong(g.gia))} kim/công</b></p>` : h`<p>Hoạt động này tuần này chưa có công, nên tạm tính 0 kim/công.</p>`;
  }
  tip(tieu, than);
}
function luongChiTietCaNhanHtml(x) {
  const f = x.formula, chips = (x.giaChips || []).filter(g => f.dong.some(d => d.ten === g.ten)); // chỉ hoạt động người chơi có đi
  return h`${chips.length ? h`<p class="sub" style="font-weight:700;margin:14px 0 8px">Kim 1 công theo loại hoạt động</p>
  <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:9px;margin-bottom:6px">${chips.map(g => h`<span class="${lop(g.ma)}" style="background:var(--cn);color:var(--ct);border-radius:999px;padding:4px 10px;font-size:12.5px;white-space:nowrap;display:inline-flex;align-items:center;gap:4px">${g.ten} <b>${so(lamTronCong(g.gia))}</b><button type="button" class="ibtn" data-a="piTip" data-v="gia|${g.ma}" aria-label="Vì sao">i</button></span>`)}</div>
  <p class="sub" style="font-size:12px;margin:0 0 10px">Bấm vào i để kiểm tra chi tiết</p>` : ''}
  <p class="sub" style="font-weight:700;margin:10px 0 2px">Lương chi tiết</p>
  <p class="sub" style="margin:0 0 8px">Hệ số: ${so(f.heSo)}</p>
  <div class="formula-box">${f.dong.map(d => h`<div class="ln"><span>${d.ten}: ${d.bonusCong ? '(' + so(d.cong) + ' + ' + so(d.bonusCong) + ')' : so(d.cong)} công × ${so(giaLe(d.gia))} × hệ số ${so(f.heSo)}</span><b style="color:${d.gia ? 'var(--i)' : 'var(--m)'}">${so(d.kim)}</b></div>`)}
  ${dongThuong(x).map(r => h`<div class="ln"><span>${r.ten}${r.phu ? ': ' + r.phu : ''}</span><b>${so(r.kim)}</b></div>`)}
  <div class="ln" style="margin-top:4px;border-top:1px solid var(--l);padding-top:6px"><span>Tổng nhận (đã làm tròn)</span><b>${so(x.tongKim)} kim</b></div>
  </div>`;
}
function hdChipsGonHtml(nd) {
  if (!nd.length) return h`<p class="sub">Tuần này bang chưa có hoạt động.</p>`;
  return h`<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:2px">${nd.map(n => { const dn = n.items.filter(d => d.co).length, tt2 = n.items.length; return h`<span class="${lop(n.loai)}" role="button" tabindex="0" data-a="hdInfo" data-v="${n.loai}" style="background:var(--cn);color:var(--ct);border-radius:999px;padding:6px 8px 6px 12px;font-size:13px;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;gap:4px;cursor:pointer">${n.ten} <b>${dn}/${tt2}</b>${ic('phai', 14, 2.6)}</span>`; })}</div>
  <p class="sub" style="font-size:12px;margin:8px 0 0">Bấm vào ${ic('phai', 13, 2.6)} để kiểm tra chi tiết công</p>`;
}
function hdInfoPopup(ma) {
  const nd = nhomTheoLoai((S.ca || {}).hoatDong || []), n = nd.find(x => x.loai === ma);
  if (!n) return;
  tip(n.ten, h`<div class="iplist">${n.items.map(d => h`<div class="irow ${lop(ma)}"><span class="ichip ${lop(ma)}">${tThu(d.thu)}</span><span class="isub">${d.gio}</span><b style="color:${d.co ? 'var(--ok)' : 'var(--r)'}">${d.co ? '✓ Có đi' : '✗ Vắng'}</b></div>`)}</div>`);
}
const demThamGia = (x, ma) => { const k = x.loai.indexOf(ma); return k < 0 ? new Set() : new Set(x.rows.filter(r => +(r.theoLoai || [])[k] > 0).map(r => r.stt)); };
const nhomChiaDeu = x => h`<fieldset class="nhomq"><legend>Chia đều theo loại hoạt động?</legend>${x.dsLoai.filter(q => q.ma !== 'BOSS' && !q.an).sort((a, b) => (b.ma === 'PLD') - (a.ma === 'PLD')).map(q => {
  const n = demThamGia(x, q.ma).size, rieng = !LOP.includes(q.ma);
  return h`<label class="${lop(q.ma)}" ${new Raw(rieng ? `style="${mauNhomRieng(q.mau)}"` : '')}><input type="radio" name="quy" value="${q.ma}" data-ten="${q.ten}"><b>${q.ten}</b><small>${q.ma === 'PLD' ? 'Boss, PLD, BHTA, Lục Đại · ' : ''}${n} người tham gia</small></label>`;
})}<label class="c-KHAC"><input type="radio" name="quy" value="CHUNG" checked><b>Thưởng riêng</b><small>chọn người thủ công</small></label></fieldset>`;
function locThuong(raw) {
  const k = khoa(raw || ''), r = (raw || '').trim();
  document.querySelectorAll('#dsTh .row').forEach(e => { e.hidden = !(!k || khoa(e.dataset.n).includes(k) || khoa(e.dataset.z).includes(k) || e.dataset.stt === r); });
}
function dsInfoPopup(x, v) {
  if (v === 'cong') {
    const rows = x.loai.map((ma, i) => ({ ma, n: +x.congLoai[i] || 0 })).filter(r => r.n > 0).sort((a, b) => b.n - a.n);
    return tip('Tổng công', rows.length ? h`<div class="iplist">${rows.map(r => h`<div class="irow ${lop(r.ma)}"><span class="ichip ${lop(r.ma)}">${tenL(r.ma)}</span><span class="isub"></span><b>${so(r.n)} công</b></div>`)}</div>` : h`<p class="none">Chưa có công.</p>`);
  }
  const ds = (x.kim || []).filter(k => k.Loai === v), tieu = { THU: 'Thu', CHI: 'Chi', RIENG: 'Thưởng' }[v];
  if (!ds.length) return tip(tieu, h`<p class="none">Chưa có khoản nào.</p>`);
  // Gom theo nguồn: các món đấu giá cùng hoạt động thành một dòng, bấm để xem từng món; thưởng thì gom theo lần ghi
  const nhom = [], dau = v === 'CHI' ? '-' : '+', lopSo = v === 'CHI' ? 'chi' : 'thu', cuaToi = !S.me && S.ca && v === 'RIENG' ? ds.filter(k => +k.STT === +S.ca.stt) : [];
  ds.forEach(k => {
    const quy = k.Quy || 'CHUNG', key = k.Nguon ? k.Nguon + k.Nguon_Ma : v !== 'RIENG' ? k.Kim_ID : quy !== 'CHUNG' ? 'q:' + quy : k.Ma_Lenh || 'gc:' + (k.Ghi_Chu || '');
    let n = nhom.find(y => y.key === key); if (!n) nhom.push(n = { key, k, quy, tong: 0, goc: 0, ds: [] }); n.tong += Number(k.So_Kim) || 0; n.goc += Number(k.Tong_Goc || k.So_Kim) || 0; n.ds.push(k);
  });
  const tron2 = a => Math.round(a * 100) / 100, dong = n => {
    const rieng = n.quy === 'CHUNG' && !n.k.Nguon, cl = rieng ? 'c-KHAC' : lop(n.quy), nhan = n.k.Nguon ? n.k.Nguon_Ten : rieng ? 'Riêng' : tenL(n.quy) || n.quy, giai = +n.k.Ty_Le > 0;
    const phu = v === 'RIENG' ? n.ds.length + ' người' + (n.k.Nguon === 'HOAN' ? '' : n.k.Nguon ? ' · kim đánh giải' : n.k.Ghi_Chu ? ' · ' + n.k.Ghi_Chu : '') : giai ? so(tron2(n.tong / n.goc * 100)) + '% của ' + so(n.goc) : n.k.Nguon === 'HOAN' ? 'cho người đi' : n.k.Nguon ? n.ds.length + ' khoản đấu giá' : n.k.Ghi_Chu || '';
    const d = h`<span class="ichip ${cl}">${nhan}</span><span class="isub">${phu}</span><b class="${lopSo}">${dau}${so(tron2(n.tong))} kim</b>`;
    return n.k.Nguon && v === 'THU' ? h`<details class="imo ${cl}" open><summary class="irow ${cl}">${d}${ic('phai', 14, 2.6)}</summary>${n.ds.map(k => h`<div class="imon"><span>${k.Vat_Pham}${+k.So_Luong > 1 ? ' ×' + so(k.So_Luong) : ''}${k.Ghi_Chu ? h`<small>${k.Ghi_Chu}</small>` : ''}</span><b>${so(k.Tong_Goc || k.So_Kim)}</b></div>`)}</details>` : h`<div class="irow ${cl}">${d}</div>`;
  };
  return tip(tieu, h`${cuaToi.length ? h`<p class="itoi">Của bạn: <b>${so(tron2(cuaToi.reduce((a, k) => a + +k.So_Kim, 0)))} kim</b></p>` : ''}<div class="iplist">${nhom.map(dong)}</div><p class="itong"><span>Tổng ${tieu.toLowerCase()}</span><b class="${lopSo}">${so(tron2(ds.reduce((a, k) => a + (Number(k.So_Kim) || 0), 0)))} kim</b></p>`);
}
/** Từng dòng thưởng của một người trên phiếu lương: Thưởng BHTA, Hoàn MB, Thưởng VTT... */
function dongThuong(x) {
  const m = new Map(); (x.kim || []).filter(k => k.Loai === 'RIENG' && +k.STT === +x.stt).forEach(k => {
    const quy = k.Quy && k.Quy !== 'CHUNG' ? (x.dsLoai || []).find(l => l.ma === k.Quy) : null, hoan = k.Nguon === 'HOAN';
    const ten = hoan ? k.Nguon_Ten : k.Nguon === 'GIAI' ? 'Thưởng ' + k.Nguon_Ten : 'Thưởng' + (quy ? ' ' + quy.ten : ' riêng'), phu = hoan ? '' : k.Nguon === 'GIAI' ? (k.Team ? 'Team ' + k.Team : '') : [k.Bang_Chu && 'Bang chủ tài trợ', k.Ghi_Chu].filter(Boolean).join(', ');
    const r = m.get(ten + '|' + phu); if (r) r.kim += +k.So_Kim || 0; else m.set(ten + '|' + phu, { ten, phu, kim: +k.So_Kim || 0 });
  });
  const L = [...m.values()].map(r => ({ ...r, kim: Math.round(r.kim * 100) / 100 })); return L.length || !(+x.kimRieng > 0) ? L : [{ ten: 'Thưởng kim', phu: '', kim: +x.kimRieng }];
}
const pgI = (lb, v, ma, cls, unit) => h`<div class="pg-cell" data-a="dsInfo" data-v="${ma}"><span class="pg-label">${lb}${ic('phai', 15, 2.6)}</span><b class="pg-val ${cls || ''}">${so(v)}</b>${unit ? h`<span class="pg-unit">${unit}</span>` : ''}</div>`;

const formQ = u => h`${S.dsb.length > 1 ? h`<label class="f">Áp dụng nhanh nhiều bang</label><div class="g2" role="group" aria-label="Quyền để áp dụng nhanh">${QOPT.map(q => h`<label class="ck"><input type="checkbox" class="qNhanh" value="${q[0]}">${q[1].split(':')[0]}</label>`)}</div><button class="btn sm" type="button" data-a="apDungQuyen" style="align-self:start">Áp dụng cho các bang đã tick "Quyền ở..." bên dưới</button>` : ''}
${S.dsb.map(b => { const hien = quyenHienCua((u.quyen || {})[b.id]); return h`<label class="f"><span class="bar"><input type="checkbox" class="pickBang" value="${b.id}">Quyền ở ${b.ten}</span><div class="g2" role="group" aria-label="Quyền ở ${b.ten}">${QOPT.map(q => h`<label class="ck"><input type="checkbox" name="q_${b.id}_${q[0]}" ${hien.indexOf(q[0]) >= 0 ? 'checked' : ''}>${q[1]}</label>`)}</div></label>`; })}`;


async function xoaLichCongDo() {
  const dem = await goi('xoaLichVaCong', { xemTruoc: true });
  const d = (dem.ketQua || [])[0] || { daXoa: {} }, dx = d.daXoa || {};
  const tong = (dx.lich_hoat_dong || 0) + (dx.cham_cong || 0) + (dx.tuan_chot || 0) + (dx.kim || 0);
  if (!tong) { bao('Bang này chưa có dữ liệu để xoá'); return; }
  const r = await hoi('Xoá lịch hoạt động, chấm công và thu/chi/thưởng của ' + tenBang() + '?', h`<p class="bad">Sẽ xoá ${dx.lich_hoat_dong || 0} lịch hoạt động, ${dx.cham_cong || 0} lượt chấm công, ${dx.kim || 0} khoản thu/chi/thưởng, ${dx.tuan_chot || 0} tuần đã chốt. Có sao lưu trước khi xoá nhưng không xem/khôi phục lại được qua app. Không hoàn tác được.</p>${o('xacNhan', 'Gõ chính xác XOA để xác nhận', '', 'required autocomplete="off"')}`, 'Xoá vĩnh viễn', 'red');
  if (!r) return;
  if (r.xacNhan.trim() !== 'XOA') { bao('Chưa gõ đúng XOA, chưa xoá gì'); return; }
  await goi('xoaLichVaCong', { xacNhan: 'XOA' });
  bao('Đã xoá dữ liệu của ' + tenBang()); S.x = null; ve();
}

async function xoaBangHangDo(v, d) {
  const dem = await goi('xoaBang', { id: v, xemTruoc: true });
  const dx = dem.daXoa || {}, tong = Object.values(dx).reduce((a, b) => a + (b || 0), 0);
  const r = await hoi('Xoá hẳn bang "' + d.ten + '"?', h`<p class="bad">Xoá toàn bộ dữ liệu của bang này: lịch hoạt động, chấm công, thu/chi/thưởng, thành viên, cấu hình... (tổng ${tong} mục). Có sao lưu trước khi xoá nhưng không xem/khôi phục lại được qua app. Không hoàn tác được.</p>${o('xacNhan', 'Gõ chính xác XOA để xác nhận', '', 'required autocomplete="off"')}`, 'Xoá vĩnh viễn', 'red');
  if (!r) return;
  if (r.xacNhan.trim() !== 'XOA') { bao('Chưa gõ đúng XOA, chưa xoá gì'); return; }
  await goi('xoaBang', { id: v, xacNhan: 'XOA' });
  bao('Đã xoá bang ' + d.ten);
  S.bang = (await goi('toi')).bang;
  if (S.g === v) S.g = (S.bang[0] || {}).id;
  den('bang');
}
async function xoaCongNguoiDo(v, d) {
  if (!await hoi('Xoá công của ' + d.ten + ' hoạt động này?', h`<p>Không hoàn tác được.</p>`, 'Xoá', 'red')) return;
  await goi('suaCong', { stt: +v, doi: [{ eventId: d.eid, date: d.ngay, co: false }] });
  bao('Đã xoá công của ' + d.ten); ve();
}
/* ----- Tick phát lương: chạm là lưu. Đang gửi thì các lần chạm sau gom lại, gửi chung một lượt -----
 * S.plTick: dấu đang chờ máy chủ nhận, gắn với đúng bang và tuần (PL.k). Chỉ ghi "Đã phát" khi máy chủ đã nhận. */
const PL = { k: '', cho: [], ban: false, vua: new Set(), hien: [], luc: 0, truoc: null };
async function plDuLieu(week) {
  const g = S.g, k = g + '|' + week;
  if (PL.k === k && S.pl && Date.now() - PL.luc < 60000) return S.pl; // vừa tick xong: dùng số đang có, khỏi đọc lại
  const d = await goi('dsThanhVien', { guild: g, week }); if (g !== S.g) return d;
  if (PL.k !== k) { PL.k = k; S.plTick = {}; PL.vua.clear(); PL.truoc = null; }
  return S.pl = d;
}
function plGhi(stts, on) {
  const d = S.pl; if (!d || !d.daChot) return; const co = new Map(d.list.map(t => [t.stt, t.daPhat]));
  const doi = stts.filter(s => (s in S.plTick ? S.plTick[s] : !!co.get(s)) !== on); if (!doi.length) return;
  doi.forEach(s => { S.plTick[s] = on; PL.vua.add(s); }); PL.luc = Date.now(); PL.cho.push({ k: PL.k, g: S.g, week: d.week, d, stts: doi, on });
  ve(); plGui(); return doi;
}
async function plGui() {
  if (PL.ban) return; PL.ban = true; let xong = 0;
  while (PL.cho.length) {
    const c = PL.cho.shift(); while (PL.cho.length && PL.cho[0].k === c.k && PL.cho[0].on === c.on) c.stts.push(...PL.cho.shift().stts);
    let loi = ''; try { await goi('tickPhat', { guild: c.g, week: c.week, stts: c.stts, daPhat: c.on }, 1); } catch (e) { loi = e.message || 'mất mạng'; }
    const sau = new Set(PL.cho.filter(x => x.k === c.k).flatMap(x => x.stts)); if (!loi) { const m = new Set(c.stts); c.d.list.forEach(t => { if (m.has(t.stt)) t.daPhat = c.on; }); xong++; }
    if (PL.k === c.k) { c.stts.forEach(s => { if (!sau.has(s)) delete S.plTick[s]; }); PL.luc = S.pl === c.d ? Date.now() : 0; if ($('#timPL')) ve(); }
    if (loi) bao('Chưa lưu được ' + c.stts.length + ' người, chạm lại giúp: ' + loi);
  }
  PL.ban = false; if (xong) { clearTimeout(PL.hen); PL.hen = setTimeout(chuong, 2500); }
}
async function noidungPhatLuong() {
  let week = S.wpl; if (!week) { const x0 = S.x && S.x.week ? S.x : await taiX(); week = x0.week.sheet; }
  const d = await plDuLieu(week); S.plLoc = S.plLoc || 'all';
  const all = d.list.filter(t => !t.roiBang && t.kim > 0);
  const tick = stt => stt in S.plTick ? S.plTick[stt] : all.find(t => t.stt === stt).daPhat;
  const daPhat = all.filter(t => tick(t.stt)), chuaPhat = all.filter(t => !tick(t.stt));
  const kimDaPhat = daPhat.reduce((a, t) => a + t.kim, 0), kimChuaPhat = chuaPhat.reduce((a, t) => a + t.kim, 0);
  const theoLoc = S.plLoc === 'all' ? all : all.filter(t => tick(t.stt) === (S.plLoc === 'co') || PL.vua.has(t.stt)); // người vừa chạm vẫn đứng yên, dòng dưới không nhảy lên
  const k = khoa(S.timPL || ''), loc = k ? theoLoc.filter(t => khoa(String(t.stt)).includes(k) || khoa(t.ingame).includes(k) || khoa(t.zalo || '').includes(k)) : theoLoc;
  PL.hien = loc.map(t => t.stt);
  const o = (ten, kim, n, cls, v) => h`<button type="button" class="pg-cell" data-a="plNhay" data-v="${v}"><span class="pg-label">${ten}${ic('phai', 12, 2.8)}</span><span class="h2p"><b class="pg-val ${cls}">${so(kim)}</b><small>${n} người</small></span></button>`;
  return [`Tuần ${d.week.slice(0, 2)}/${d.week.slice(2, 4)}: ${daPhat.length}/${all.length} đã phát`,
  h`<div class="box" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>${d.daChot ? 'Chạm vào ô là lưu ngay' : 'Tuần chưa chốt nên chưa tick được'}</span><button class="btn sm nhat" data-a="doiTuanPL">Đổi tuần</button></div>${plKim(d, daPhat, chuaPhat, kimDaPhat, kimChuaPhat)}
  <div class="moc" id="moc"></div><div class="ghim"><div class="so4 hai4">${o('Đã phát', kimDaPhat, daPhat.length, 'ok', 'co')}${o('Chưa phát', kimChuaPhat, chuaPhat.length, 'bad', 'khong')}</div>
  <div class="loc demp" role="group" aria-label="Lọc">${[['all', 'Tất cả', all], ['khong', 'Chưa phát', chuaPhat], ['co', 'Đã phát', daPhat]].map(([v, t, L]) => h`<button type="button" data-a="plLoc" data-v="${v}" aria-pressed="${S.plLoc === v ? 'true' : 'false'}">${t} <i>${L.length}</i></button>`)}</div>
  <input id="timPL" type="search" autocomplete="off" placeholder="Tìm STT, ingame, Zalo" aria-label="Tìm thành viên" value="${S.timPL || ''}"></div><div class="ds-loc">
  ${d.daChot && all.length > 0 && h`<label class="ck g10"><input type="checkbox" id="plAll" ${loc.length && loc.every(t => tick(t.stt)) ? 'checked' : ''}><span>Chọn tất cả (đang lọc)</span></label>`}
  ${loc.length ? h`<div class="ds">${loc.map(t => h`<div class="row"><div><strong>${t.stt}. ${t.ingame}${tagChung(t.zalo)}</strong>${t.zalo && h`<span class="sub">Zalo: ${zaloRa(t.zalo)}</span>`}<span class="sub"><b>${so(t.kim)}</b> kim</span></div>${d.daChot ? h`<label class="ck"><span class="sub">${t.stt in S.plTick ? 'Đang lưu' : t.daPhat ? 'Đã phát' : 'Chưa phát'}</span><input type="checkbox" data-c="plTick" value="${t.stt}" ${tick(t.stt) ? 'checked' : ''} aria-label="Đã phát cho ${t.ingame}"></label>` : h`<span class="sub">${t.daPhat ? 'Đã phát' : 'Chưa phát'}</span>`}</div>`)}</div>` : h`<p class="none">Không có ai khớp bộ lọc.</p>`}</div>`,
  false];
}
/* ---------- vuốt dòng đã chấm công để hiện Xem/Xoá (xem app3.js) ---------- */
let swRow = null, swX = 0, swY = 0, swBase = 0, swAxis = null, swMoved = false, swOpen = null;
const SW_MAX = 140;
function swShut(hdg, anim = true) { if (!hdg) return; hdg.classList.toggle('settling', anim); hdg.style.transform = 'translateX(0px)'; if (swOpen === hdg) swOpen = null; }
function swClickGuard(e) {
  const hdg = e.target.closest('.swipe-row > .hdg');
  if (hdg) {
    if (swMoved) { swMoved = false; return true; }
    if (parseFloat((hdg.style.transform || '').match(/-?\d+/)?.[0] || 0) < -5) { swShut(hdg); return true; }
    return false;
  }
  if (swOpen && !e.target.closest('.actions')) swShut(swOpen);
  return false;
}
document.addEventListener('pointerdown', e => {
  const hdg = e.target.closest('.swipe-row > .hdg'); if (!hdg) return;
  if (swOpen && swOpen !== hdg) swShut(swOpen);
  swRow = hdg; swX = e.clientX; swY = e.clientY; swAxis = null; swMoved = false; swBase = swOpen === hdg ? -SW_MAX : 0;
  hdg.classList.remove('settling'); hdg.classList.add('dragging');
  try { hdg.setPointerCapture(e.pointerId); } catch { /* bỏ qua */ }
});
document.addEventListener('pointermove', e => {
  if (!swRow) return;
  const dx = e.clientX - swX, dy = e.clientY - swY;
  if (swAxis === null) { if (Math.hypot(dx, dy) < 6) return; swAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; }
  if (swAxis !== 'x') return;
  swMoved = true;
  swRow.style.transform = `translateX(${Math.max(-SW_MAX - 16, Math.min(0, swBase + dx))}px)`;
});
function swFinish() {
  if (!swRow) return; const hdg = swRow; swRow = null;
  hdg.classList.remove('dragging'); hdg.classList.add('settling');
  if (!swMoved) return;
  const now = parseFloat((hdg.style.transform || '').match(/-?\d+/)?.[0] || 0);
  if (now < -SW_MAX * 0.4) { hdg.style.transform = `translateX(-${SW_MAX}px)`; swOpen = hdg; } else swShut(hdg);
}
document.addEventListener('pointerup', swFinish);
document.addEventListener('pointercancel', swFinish);
