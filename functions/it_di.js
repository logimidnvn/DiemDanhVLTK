// Canh bao thanh vien it di hoat dong nhieu tuan lien, de thu ky nhac, ghi xin nghi hoac cho roi bang. App chi de xuat, khong tu loai ai.
//  - Chi dua vao tuan DA CHOT (cong khong con doi). Lan dau can toi, dem so buoi tung nguoi roi ghi gon vao tuan_chot: Buoi (so buoi co nguoi di),
//    Di { stt: [so buoi, ngay cuoi, ten hoat dong] }. Tu do moi tuan chi doc 1 dong, khong doc lai ca nghin dong cham cong.
//  - Khong dung toi cong, kim, luong.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const zalo = require('./zalo');
const { dauTuanNay } = require('./lich_tuan');

const XET = 6, MAC_DINH = { bat: true, nguong: 30, nhac: 2, roi: 3 }, CHON = { nguong: [20, 30, 50], nhac: [1, 2, 3], roi: [3, 4, 5] };
const goc = g => dbio.db().collection('guilds').doc(g), refCai = g => goc(g).collection('cau_hinh').doc('it_di');
const homNay = () => new Date(Date.now() + 252e5).toISOString().slice(0, 10), ngayVN = iso => new Date(Date.parse(iso) + 252e5).toISOString().slice(0, 10);

async function layCai(g) { const s = await refCai(g).get(); return Object.assign({}, MAC_DINH, s.exists ? s.data() : {}); }
async function luuItDi(q) {
  const p = {}; if (typeof q.bat === 'boolean') p.bat = q.bat;
  Object.keys(CHON).forEach(k => { if (q[k] === undefined) return; if (!CHON[k].includes(Number(q[k]))) throw new Error('Mức chọn không hợp lệ'); p[k] = Number(q[k]); });
  if (!Object.keys(p).length) throw new Error('Không có gì để lưu');
  await refCai(q.guild).set(p, { merge: true }); return Object.assign({ ok: true }, await layCai(q.guild));
}

/** So buoi cua 1 tuan da qua: { start, buoi, di } hoac null neu tuan chua chot / khong co cong */
async function tomTat(g, w) {
  const s = await nho.doc(g, 'chot', 'tuan ' + w.sheet, () => goc(g).collection('tuan_chot').doc(w.sheet).get(), { col: 'tuan_chot', id: w.sheet }), t = s.exists ? s.data() : null;
  if (!t || t.Status !== 'LOCKED') return null;
  if (t.Di) return t.Buoi ? { start: w.start, end: w.end, buoi: t.Buoi, di: t.Di } : null;
  const [cham, lich] = await Promise.all([dbio.layChamCongTuan(g, w.sheet), dbio.layLichHoatDong(g)]), ten = {}, buoi = new Set(), di = {};
  lich.forEach(e => { ten[e.Event_ID] = e.Ten_Hoat_Dong || ''; });
  cham.filter(r => r.Status === 'OK').forEach(r => { buoi.add(r.Event_ID + '@' + r.Date); const x = di[r.STT] = di[r.STT] || [0, '', '']; x[0]++; if (r.Date >= x[1]) { x[1] = r.Date; x[2] = ten[r.Event_ID] || ''; } });
  await nho.ghi([g], ['chot'], () => goc(g).collection('tuan_chot').doc(w.sheet).set({ Buoi: buoi.size, Di: di }, { merge: true }));
  return buoi.size ? { start: w.start, end: w.end, buoi: buoi.size, di } : null;
}

/** Danh sach nguoi it di, xep nguoi vang lau truoc. Tuan khong tinh (chua vao bang, dang xin nghi) khong cong vao cung khong lam dut chuoi */
async function dsItDi(g, tu) {
  const c = await layCai(g), nay = homNay(), dau = dauTuanNay(); if (!c.bat) return { cai: c, tuan: [], list: [] }; const it = tu || c.nhac; // it: so tuan lien toi thieu moi dua vao danh sach
  const W = Array.from({ length: XET }, (_, i) => logic.tuanCua(logic.congNgay(dau, -7 * (i + 1)), 'END')), tuan = (await Promise.all(W.map(w => tomTat(g, w)))).filter(Boolean); // moi nhat truoc
  if (tuan.length < it) return { cai: c, tuan, list: [] };
  const list = [];
  (await dbio.layRoster(g)).forEach(r => {
    if (r.Status === 'LEFT' || !r.Ingame_Canonical || (r.Nghi_Den && r.Nghi_Den >= nay)) return;
    const vao = r.Vao_Luc ? ngayVN(r.Vao_Luc) : ''; if (vao && logic.congNgay(vao, 14) > nay) return;
    const tinh = tuan.filter(t => !(vao && vao > t.start) && !(r.Nghi_Den && t.end >= (r.Nghi_Tu || '') && t.start <= r.Nghi_Den)); let n = 0;
    while (n < tinh.length && ((tinh[n].di[r.STT] || [0])[0] / tinh[n].buoi) * 100 < c.nguong) n++;
    if (n < it) return;
    const cuoi = tuan.map(t => t.di[r.STT]).find(Boolean), so = L => [L.reduce((a, t) => a + (t.di[r.STT] || [0])[0], 0), L.reduce((a, t) => a + t.buoi, 0)];
    list.push({ stt: r.STT, ingame: r.Ingame_Canonical, zalo: r.Zalo_Name || '', noi: !!r.Zalo_Chat_ID, chat: r.Zalo_Chat_ID || '', ma: r.Activation_Code || '', n, tu: tinh[n - 1].start, dem: so(tinh.slice(0, n)),
      tuan: tuan.slice(0, 4).reverse().map(t => (tinh.includes(t) ? { d: t.start, co: (t.di[r.STT] || [0])[0], buoi: t.buoi, it: ((t.di[r.STT] || [0])[0] / t.buoi) * 100 < c.nguong } : { d: t.start, nghi: true })), cuoi: cuoi ? { ngay: cuoi[1], ten: cuoi[2] } : null, nhacLuc: r.Nhac_Luc || '' });
  });
  return { cai: c, tuan, list: list.sort((a, b) => b.n - a.n || a.dem[0] / a.dem[1] - b.dem[0] / b.dem[1] || a.stt - b.stt) };
}
const tinNhac = x => 'Đại hiệp ' + x.ingame + ', ' + x.n + ' tuần nay đại hiệp mới đi ' + x.dem[0] + '/' + x.dem[1] + ' buổi.\n\nĐại hiệp bận thì nhắn Thư ký để xin nghỉ, còn không thì vào cùng anh em nhé.' + (x.ma ? '\n\nXem công của bạn:\n' + logic.LINK_APP + '#xem=' + x.ma : '');

async function xemItDi(q) {
  const r = await dsItDi(q.guild, 1); // dem: [stt, so tuan lien] cua moi nguoi it di tu 1 tuan, cho the va bo loc o trang Luong, Bang
  return { ok: true, cai: r.cai, soTuan: r.tuan.length, dem: r.list.map(x => [x.stt, x.n]), list: r.list.filter(x => x.n >= r.cai.nhac).map(x => { const o = Object.assign({}, x, { tin: tinNhac(x) }); delete o.chat; delete o.ma; return o; }) };
}
/** Cho nut chuong: chi dem nguoi chua duoc nhac trong tuan nay */
async function demItDi(g) { const r = await dsItDi(g), dau = Date.parse(dauTuanNay() + 'T00:00:00+07:00'), L = r.list.filter(x => !(Date.parse(x.nhacLuc) >= dau)); return { n: L.length, lau: L.filter(x => x.n >= r.cai.roi).length, roi: r.cai.roi }; }

/** Bot nhan rieng tung nguoi. Bo qua nguoi chua noi Zalo va nguoi vua nhac trong 24 gio. q: { guild, stts } */
async function nhacItDi(q) {
  const chon = new Set((q.stts || []).map(Number)), L = (await dsItDi(q.guild)).list.filter(x => chon.has(x.stt)), kq = { ok: true, gui: 0, loi: 0, vuaNhac: 0, chuaNoi: 0 };
  for (const x of L) {
    if (!x.chat) { kq.chuaNoi++; continue; } if (Date.now() - Date.parse(x.nhacLuc || 0) < 864e5) { kq.vuaNhac++; continue; }
    let ok = false; try { ok = (await zalo.guiTinZalo(x.chat, tinNhac(x))).ok; } catch (e) { /* tinh la loi */ }
    if (ok) { kq.gui++; await dbio.suaThanhVien(q.guild, x.stt, { Nhac_Luc: new Date().toISOString() }); } else kq.loi++;
  }
  return kq;
}
/** Ghi xin nghi toi het ngay q.den. Bo qua luon chuoi vang truoc do, di lai thi dem tu dau. q: { guild, stt, den } */
async function xinNghi(q) {
  const den = String(q.den || ''), stt = Number(q.stt), nay = homNay(); if (!/^\d{4}-\d{2}-\d{2}$/.test(den) || den < nay || den > logic.congNgay(nay, 180)) throw new Error('Chọn ngày từ hôm nay tới tối đa 6 tháng');
  const r = (await dbio.layRoster(q.guild)).find(x => x.STT === stt && x.Status !== 'LEFT'); if (!r) throw new Error('Không có STT ' + q.stt);
  const x = (await dsItDi(q.guild)).list.find(y => y.stt === stt);
  await dbio.suaThanhVien(q.guild, stt, { Nghi_Tu: x ? x.tu : nay, Nghi_Den: den }); return { ok: true, ingame: r.Ingame_Canonical, den };
}

module.exports = { layCai, luuItDi, xemItDi, demItDi, nhacItDi, xinNghi };
