/* Hoàn kim cho người đi, danh sách thưởng đã ghi (tab Thưởng) và vai trò Bang chủ. Kiểu dáng ở canhbao.css. Nạp trước app1.js nên chỉ khai báo, không gọi gì ngay. */
const HK_KHI = [['KHONG_THU', 'Có đi nhưng không có thu vào'], ['MOI_TUAN', 'Có đi có hoàn mỗi tuần']], HK_NG = [['THU', 'Thu của bang'], ['BC', 'Bang chủ tài trợ']];
let HK = null; // đang sửa hoàn kim của 1 hoạt động: { ma, sua }

/* ----- danh sách hoàn kim và thưởng của tuần ----- */
async function thDaCo(x) {
  const giai = await giaiThuong();
  const H = x.hoan || [], lan = new Map(); (x.kim || []).filter(k => k.Loai === 'RIENG' && !k.Nguon && k.Ma_Lenh).forEach(k => { const r = lan.get(k.Ma_Lenh) || { lenh: k.Ma_Lenh, k, n: 0, t: 0 }; r.n++; r.t += +k.So_Kim || 0; lan.set(k.Ma_Lenh, r); });
  const L = [...lan.values()], trong = x.chiaTrong || [], nut = (a, v, t, m) => h`<button type="button" class="btn chu sm" data-a="${a}" data-v="${v}" ${m ? new Raw('data-m="' + m + '"') : ''}>${t}</button>`; if (!H.length && !L.length && !trong.length && !giai) return h`<p class="none">Tuần này chưa có khoản thưởng hay hoàn kim nào.</p>`;
  return h`<section class="gt-dg"><div class="dau-dg"><h2>Thưởng và hoàn kim</h2></div><div class="ds">${giai}${H.map(r => h`<div class="dg-q th-q"><span><strong>Hoàn ${r.ten}${!r.bo && !r.coThu ? ': ' + l2(r.tong) + ' kim' : ''}</strong><span class="sub">${r.bo ? 'Tuần này không hoàn' : r.coThu ? 'Tuần này ' + r.ten + ' có thu nên không hoàn' : r.nguoi + ' người đi, mỗi người ' + l2(r.kim) + ' kim. ' + HK_NG.find(n => n[0] === r.nguon)[1]}</span></span><span class="th-n">${!r.coThu && nut('hkBo', r.ma, r.bo ? 'Hoàn lại' : 'Bỏ', r.bo ? '' : '1')}${nut('hkSua', r.ma, 'Sửa')}</span></div>`)}
  ${L.map(r => h`<div class="dg-q th-q"><span><strong>Thưởng ${r.k.Quy && r.k.Quy !== 'CHUNG' ? tenL(r.k.Quy) : 'riêng'}: ${l2(r.t)} kim</strong><span class="sub">${r.n} người${r.k.Ghi_Chu ? ', ' + r.k.Ghi_Chu : ''}. ${r.k.Bang_Chu ? 'Bang chủ tài trợ' : 'Chưa ghi nguồn kim'}${r.k.Tu_Chia ? '. Tự chia lại khi đổi công' : ''}</span></span><span class="th-n">${nut('thBC', r.lenh, r.k.Bang_Chu ? 'Bỏ tài trợ' : 'Bang chủ tài trợ', r.k.Bang_Chu ? '' : '1')}${nut('thGo', r.lenh, 'Gỡ')}</span></div>`)}${trong.map(r => h`<div class="dg-q th-q"><span><strong>Thưởng ${tenL(r.quy)}: ${l2(r.kim)} kim</strong><span class="sub bad">Chưa ai có công ${tenL(r.quy)} nên chưa chia. Chấm công thì app tự chia.</span></span><span class="th-n">${nut('thGo', r.lenh, 'Gỡ')}</span></div>`)}</div></section>`;
}

/* ----- form hoàn kim ----- */
function hkForm(x) {
  const L = x.dsLoai.filter(l => !l.an); if (!HK) HK = { ma: (L.find(l => !(x.hoanCai[l.ma] || {}).bat && demThamGia(x, l.ma).size) || L[0] || {}).ma }; if (!L.length) return h`<p class="none">Bang chưa có loại hoạt động nào.</p>`;
  const c = (x.hoanCai || {})[HK.ma] || {}, r = (x.hoan || []).find(z => z.ma === HK.ma), chon = (n, ds, v) => h`<div class="ds">${ds.map(d => h`<label><input type="radio" name="${n}" value="${d[0]}" ${d[0] === v ? 'checked' : ''}>${d[1]}</label>`)}</div>`;
  return h`<form id="hk" class="hk"><label class="f">Hoạt động<select id="hkMa" ${HK.sua ? new Raw('disabled') : ''}>${L.map(l => h`<option value="${l.ma}" ${l.ma === HK.ma ? 'selected' : ''}>${l.ten}</option>`)}</select></label>
  <div class="gct-d"><label for="hkKim"><b>Mỗi người đi</b></label><span class="gct-o"><input id="hkKim" inputmode="decimal" autocomplete="off" value="${r ? so(r.kim) : c.kim ? so(c.kim) : ''}"> kim</span></div><p class="sub" id="hkT" role="status"></p>
  <fieldset><legend>Khi nào hoàn?</legend>${chon('khi', HK_KHI, c.khi || 'KHONG_THU')}</fieldset><fieldset><legend>Lấy kim từ đâu?</legend>${chon('nguon', HK_NG, c.nguon || 'THU')}</fieldset>
  ${HK.sua && h`<fieldset><legend>Áp dụng số kim này</legend>${chon('pv', [['TUAN', 'Chỉ tuần này'], ['SAU', 'Từ tuần này về sau']], 'TUAN')}</fieldset>`}<p class="sub">Các tuần trước giữ nguyên số cũ.</p>${HK.sua && h`<button class="btn chu" type="button" data-a="hkTat" style="color:var(--r)">Tắt hẳn hoàn kim này</button>`}</form>`;
}
function hkVe() {
  const f = $('#hk'); if (!f) return; const x = S.x, n = demThamGia(x, HK.ma).size, k = soNhap($('#hkKim').value);
  $('#hkT').textContent = n ? n + ' người đi tuần này' + (k > 0 ? ', tổng hoàn ' + l2(n * k) + ' kim' : '') : 'Tuần này chưa có ai đi hoạt động này';
  if (HK.sua) { const tuan = f.pv.value === 'TUAN'; f.querySelectorAll('[name=khi],[name=nguon]').forEach(i => { i.disabled = tuan; }); f.querySelectorAll('fieldset').forEach((o, i) => { if (i < 2) o.hidden = tuan; }); }
}
async function hkLuuDo(v, d, nut) {
  const f = $('#hk'), x = S.x, kim = soNhap($('#hkKim').value), ten = tenL(HK.ma); if (!(kim > 0)) { $('#hkKim').focus(); return bao('Nhập số kim hoàn cho mỗi người'); }
  nut.disabled = true; try { if (HK.sua && f.pv.value === 'TUAN') await goi('luuHoanTuan', { week: x.week.sheet, ma: HK.ma, kim }); else await goi('luuHoan', { week: x.week.sheet, ma: HK.ma, bat: true, kim, khi: f.khi.value, nguon: f.nguon.value }); } catch (e) { nut.disabled = false; throw e; }
  HK = null; S.thMo = ''; bao('Đã lưu hoàn ' + ten + ' ' + l2(kim) + ' kim mỗi người'); await ve(); scrollTo(0, 0); chuong();
}
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#hk') && HK) { if (e.target.id === 'hkMa') return; hkVe(); } });
document.addEventListener('change', e => { if (e.target.id === 'hkMa' && HK) { HK = { ma: e.target.value }; ve(); } });

const A_TH = {
  thMo: async v => { S.thMo = v; HK = null; if (v) S.kieu = ''; await ve(); const e = $('#thF'); if (v && e) e.scrollIntoView({ block: 'start' }); },
  hkSua: async v => { HK = { ma: v, sua: true }; S.thMo = '1'; S.kieu = 'hoan'; await ve(); const e = $('#thF'); if (e) e.scrollIntoView({ block: 'start' }); },
  hkBo: async (v, d) => { await goi('luuHoanTuan', { week: S.x.week.sheet, ma: v, bo: !!d.m }); bao(d.m ? 'Tuần này không hoàn ' + tenL(v) : 'Đã hoàn lại ' + tenL(v)); await ve(); chuong(); },
  hkTat: async () => { const ma = HK.ma, c = S.x.hoanCai[ma] || {}; if (!await hoi('Tắt hoàn ' + tenL(ma) + '?', h`<p>Từ tuần này về sau không tự hoàn nữa. Các tuần trước giữ nguyên.</p>`, 'Tắt', 'red')) return; await goi('luuHoan', { week: S.x.week.sheet, ma, bat: false, khi: c.khi, nguon: c.nguon }); HK = null; S.thMo = ''; bao('Đã tắt hoàn ' + tenL(ma)); await ve(); chuong(); },
  hkLuu: hkLuuDo,
  thBC: async (v, d) => { await goi('thuongBangChu', { week: S.x.week.sheet, lenh: v, bat: !!d.m }); bao(d.m ? 'Đã ghi Bang chủ tài trợ' : 'Đã bỏ ghi tài trợ'); await ve(); },
  thGo: async v => { const L = (S.x.kim || []).filter(k => k.Ma_Lenh === v && !k.Nguon), t = L.length ? L.reduce((a, k) => a + +k.So_Kim, 0) : ((S.x.chiaTrong || []).find(r => r.lenh === v) || {}).kim || 0; if (!await hoi('Gỡ lần thưởng ' + l2(t) + ' kim?', h`<p>${L.length ? L.length + ' người sẽ không còn khoản này trong lương tuần này.' : 'Khoản này chưa có ai nhận.'}</p>`, 'Gỡ', 'red')) return; await goi('goThuong', { week: S.x.week.sheet, lenh: v }); bao('Đã gỡ'); await ve(); chuong(); }
};

Object.assign(CB_A, A_TH);

/* ----- vai trò Bang chủ (phiếu thành viên ở menu Bang, chỉ tài khoản chủ thấy) ----- */
let BCT = null;
async function bcTai(v) {
  const e = $('#bcb'); if (!e) return; BCT = null;
  try { const r = await goi('dsUser', {}, 1), c = (r.bangChu || {})[S.g] || {}, la = c.stt === +v; if (e !== $('#bcb')) return; BCT = { ...c, la };
    e.innerHTML = out(h`<label class="ck"><input type="checkbox" name="bc" id="bcC" ${la ? 'checked' : ''}><span>Bang chủ<span class="sub">${la || !c.user ? 'Thấy thêm Phần của Bang chủ ở trang Lương' : 'Đang là ' + c.stt + '. ' + c.ten + ', lưu sẽ đổi sang người này'}</span></span></label><label class="f" id="bcT" ${la ? '' : 'hidden'}>Tài khoản đăng nhập của Bang chủ<select name="bcU">${r.list.filter(u => u.active).map(u => h`<option value="${u.id}" ${u.id === (la ? c.user : S.me.id) ? 'selected' : ''}>${u.ten} (${u.id})</option>`)}</select></label>`);
    $('#bcC').onchange = x => { $('#bcT').hidden = !x.target.checked; };
  } catch (er) { if (e === $('#bcb')) e.innerHTML = out(h`<p class="sub">Chưa tải được vai trò Bang chủ: ${er.message}</p>`); }
}
async function bcLuu(c, r, stt) {
  if (!c) return;
  if (r.bc && (!c.la || r.bcU !== c.user)) await goi('datBangChu', { user: r.bcU, stt }); else if (!r.bc && c.la) await goi('datBangChu', { user: c.user, stt: 0 });
}
