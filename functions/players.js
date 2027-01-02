// Tra cuu cong/luong ca nhan bang Ma kich hoat rieng (man hinh nguoi choi, khong can tai khoan quan tri).
// Action 'xemMa' duoc goi dac biet trong api.js (bo qua xac thuc user/key - tu xac thuc bang chinh ma nay).
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const { xemLuongTuan } = require('./luong');
const { chayTuan } = require('./lich_tuan');
const { loi } = require('./loi_giang_ho');
const mk = require('./mat_khau');

function homNayVN() {
  const vn = new Date(Date.now() + 7 * 3600 * 1000); // quy doi UTC -> gio VN (UTC+7)
  return vn.toISOString().slice(0, 10);
}

/** Chon tuan cho phieu luong. Tuan luong gan nhat: tuan nay da chot thi la tuan nay, chua thi la tuan vua roi (chua chot cung tinh, de xem cong va cho luong).
 * Khong gui doi (vua mo trang): thu 2, thu 3 vao tuan luong gan nhat; tu thu 4 toi chu nhat vao cong tuan nay, tuan nay chot roi thi van la phieu luong tuan nay.
 * Nguoi moi vao tuan nay, hoac tuan truoc bang chua cham cong thi vao tuan nay. Chi xem duoc cac tuan co ngay nam trong thang nay (va tuan luong gan nhat), khong xem tuan chua toi.
 * Tra { doi, luong: { doi, start, end }, nay: { start, end }, lui, toi } (lui/toi: con bam duoc tuan truoc/tuan sau khong) */
async function chonTuan(g, r, xin, nay) {
  const tuan = d => logic.tuanCua(logic.congNgay(nay, d * 7), 'END'), W0 = tuan(0), W1 = tuan(-1), khoa = async w => { const c = await dbio.layTuanChot(g, w.sheet); return !!(c && c.Status === 'LOCKED'); };
  const vao = r.Vao_Luc ? new Date(Date.parse(r.Vao_Luc) + 252e5).toISOString().slice(0, 10) : ''; let L = 0;
  if (!(vao && vao > W1.end) && !await khoa(W0) && (await khoa(W1) || (await dbio.layChamCongTuan(g, W1.sheet)).length)) L = -1;
  const dau = nay.slice(0, 8) + '01'; let min = L; while (tuan(min - 1).end >= dau) min--;
  const t = new Date(nay + 'T00:00:00Z').getUTCDay(), dauTuan = t === 1 || t === 2; // 1, 2: thu 2, thu 3
  const n = xin == null || xin === '' ? (dauTuan ? L : 0) : Math.trunc(Number(xin)) || 0, doi = Math.max(min, Math.min(0, n)), wL = tuan(L);
  return { doi, luong: { doi: L, start: wL.start, end: wL.end }, nay: { start: W0.start, end: W0.end }, lui: doi > min, toi: doi < 0 };
}

/** Hoat dong chi nhieu hon thu duoc cac hoat dong con du bu: { thieu: [{ ten, kim, thu, chi, hoan }], bu: [{ ten, kim }], tongThieu, tongBu }, khong co bu tru thi null. Chi doc lai so da tinh trong logic_thuan.tinhLuong */
function buTruCua(d) {
  const bu = d.buNhom || [], ten = d.dsLoai.map(l => l.ten), cong = (loai, quy, hoan) => logic.tron((d.kim || []).filter(k => k.Loai === loai && k.Active !== false && (k.Quy || 'CHUNG') === quy && (hoan == null || (k.Nguon === 'HOAN') === hoan)).reduce((a, k) => a + (Number(k.So_Kim) || 0), 0), 2);
  const gop = bu.map((b, i) => ({ ten: ten[i], kim: logic.tron(Number(b) || 0, 2) })).filter(x => x.kim > 0); if (!gop.length) return null;
  const dong = (t, ma, q) => ({ ten: t, kim: logic.tron(-q, 2), thu: cong('THU', ma), chi: cong('CHI', ma, false), hoan: cong('CHI', ma, true) });
  const thieu = d.dsLoai.map((l, i) => [l, Number((d.quy || [])[i]) || 0]).filter(x => x[1] < 0).map(([l, q]) => dong(l.ten, l.ma, q)); if (Number(d.quyChung) < 0) thieu.push(dong('Chi chung', 'CHUNG', Number(d.quyChung)));
  const tongThieu = logic.tron(thieu.reduce((a, x) => a + x.kim, 0), 2);
  return { thieu, bu: gop, tongThieu, tongBu: logic.tron(tongThieu - (Number(d.thieu) || 0), 2) };
}

/** Xem cong/luong 1 nguoi, khong can tai khoan. q: { ma | guild+stt, may, doi? } (may: khoa may da nho, doi: -1|1 lui/toi 1 tuan)
 * May chua duoc nho thi tra ma loi TAO_MK / CAN_MK / DA_ROI (mat_khau.js). quanTri(guild) = true: thu ky dang dang nhap xem ho. */
async function xemCaNhan(q, quanTri) {
  const found = await mk.tim(q);
  if (!found) return { ok: false, code: 'MA_SAI' };
  const { g: guildId, stt, r } = found, chan = mk.chan(q, r);
  if (chan && !(quanTri && await quanTri(guildId))) {
    const b = (await dbio.db().collection('guilds').doc(guildId).get()).data() || {};
    return chan === 'DA_ROI' ? { ok: false, code: chan } : { ok: false, code: chan, guild: guildId, stt, ingame: r.Ingame_Canonical, bang: b.ten || '' };
  }

  const [bangDoc, cfg] = await Promise.all([
    dbio.db().collection('guilds').doc(guildId).get(),
    dbio.cauHinh(guildId)
  ]);
  const tenBang = (bangDoc.data() || {}).ten || '';

  const nay = homNayVN(), tuan = await chonTuan(guildId, r, q.doi, nay), doi = tuan.doi, week = logic.tuanCua(logic.congNgay(nay, doi * 7), 'END');

  // Tuan da chot -> dung so da dong bang trong tuan_chot (giong trangchu.js); chua chot -> tinh truc tiep.
  const chot = await dbio.layTuanChot(guildId, week.sheet), daChot = !!(chot && chot.Status === 'LOCKED');
  const data = (daChot && chot.payroll) ? chot.payroll : await xemLuongTuan(guildId, week.sheet);
  const row = data.rows.find(x => x.stt === stt) || null;

  const [lich, cham] = await Promise.all([dbio.layLichHoatDong(guildId), dbio.layChamCongTuan(guildId, week.sheet)]);
  const events = lich.map(e => Object.assign({ _id: e.Event_ID }, e));
  const chamCuaToi = cham.filter(c => Number(c.STT) === stt);
  // Lich cua dung tuan dang xem; khung da bo/tat giua chung ma tuan do da co nguoi cham thi van la 1 buoi da dien ra
  const coCham = new Set(cham.filter(c => c.Status === 'OK').map(c => c.Event_ID));
  const hoatDong = events.filter(e => chayTuan(e, week.start) || ((e.An || e.Tat_Tu) && coCham.has(e._id))).map(e => {
    const c = chamCuaToi.find(x => x.Event_ID === e._id && x.Status === 'OK');
    return { ten: e.Ten_Hoat_Dong, thu: Number(e.Thu), gio: e.Gio, co: !!c, loai: e.Loai_Cong || '' };
  }).sort((a, b) => a.thu - b.thu || (a.gio || '').localeCompare(b.gio || ''));

  // Chua chot: may chu khong dua so kim nao ra ngoai, nguoi choi chi thay cong tam tinh
  const mode = daChot ? cfg.Hien_Thi_CT_Nguoi_Choi || 'TONG' : 'TAT';
  let formula = null;
  if (row && mode !== 'TAT') {
    if (data.theoLoai) {
      const hs = Number(row.heSo) || 1, nhan = logic.nhanThuong(cfg);
      const nhanT = Number(row.bac) > 0 && Math.abs((row.thuong || 0) - row.bac * hs) < .001;
      const bacHs = nhanT ? Number(row.bac) : 0;
      const dong = data.dsLoai.map((l, i) => {
        const g = (row.theoLoai[i] || 0) / hs, b = l.ma === data.vao ? bacHs : 0, p = Number(data.gia[i]) || 0;
        if (g + b <= 0) return null;
        return { ten: l.ten, cong: logic.tron(g, 2), bonusCong: b ? logic.tron(b, 2) : 0, gia: p, kim: p > 0 ? logic.tron((g + b) * hs * p, 2) : 0 };
      }).filter(Boolean);
      const thg = Number(row.thuong) || 0;
      if (thg > 0 && !nhanT) {
        const idx = data.loai.indexOf(data.vao), p = idx >= 0 ? Number(data.gia[idx]) || 0 : 0;
        dong.push({ ten: 'Thưởng công', cong: logic.tron(thg, 2), bonusCong: 0, gia: p, kim: p > 0 ? logic.tron(thg * p, 2) : 0, isBonus: true });
      }
      formula = { kieu: 'THEO_LOAI', heSo: hs, thuong: row.thuong, dong, luong: row.luong };
    } else {
      formula = { kieu: 'TONG', congGoc: row.goc, heSo: row.heSo, quyDoi: row.quyDoi, thuong: row.thuong, tong: row.tong, donGia: data.tong.donGia, luong: row.luong };
    }
  }
  const giaChips = data.theoLoai && daChot ? data.dsLoai.map((l, i) => ({ ma: l.ma, ten: l.ten, gia: Number(data.gia[i]) || 0, tongCong: Number((data.congLoai || [])[i]) || 0, quy: logic.tron((Number((data.quy || [])[i]) || 0) - (Number((data.buNhom || [])[i]) || 0), 2), bu: Number((data.buNhom || [])[i]) || 0 })) : [];
  const buTru = data.theoLoai && daChot ? buTruCua(data) : null;

  // Loi giang ho tren trang: chi tinh cac buoi bang da cham, buoi chua toi khong tinh la vang
  const loaiCua = {}; events.forEach(e => { loaiCua[e._id] = e.Loai_Cong; });
  const dem = ds => new Set(ds.filter(c => c.Status === 'OK' && loaiCua[c.Event_ID]).map(c => c.Date + '|' + c.Event_ID)).size;
  const loiGH = loi({ kind: daChot ? 'LUONG' : week.end <= homNayVN() ? 'CONG7' : 'TRANG', ten: r.Ingame_Canonical, stt, start: week.start, x: dem(chamCuaToi), y: dem(cham),
    nghi: !!r.Nghi_Den && r.Nghi_Den >= week.start && (r.Nghi_Tu || '') <= week.end, kim: row ? row.tongKim : 0, ngau: Math.random() });

  const san = doi < tuan.luong.doi || r.Status === 'LEFT' ? null : await require('./san_dau').tomNguoi(guildId, r).catch(() => null); // nut San dau tren phieu

  return {
    san, ok: true, ma: r.Activation_Code || '', daChot, stt, loi: loiGH, ingame: r.Ingame_Canonical, zalo: r.Zalo_Name, bang: tenBang, roiBang: r.Status === 'LEFT', daNoi: !!r.Zalo_Chat_ID,
    week: { start: week.start, end: week.end, sheet: week.sheet }, tuan,
    luong: row && daChot ? row.luong : 0, tongKim: row && daChot ? row.tongKim : 0, kimRieng: row && daChot ? row.kimRieng : 0, congGoc: row ? row.goc : 0,
    heSo: row ? row.heSo : (r.He_So !== '' && r.He_So != null ? Number(r.He_So) : null),
    mode, formula, giaChips, tongBang: daChot ? { thu: data.tong.thu, chi: data.tong.chi, thuong: data.tong.tongThuong, conLai: data.tong.conLai, phat: Number(data.tong.canPhat) || 0, luong: logic.tron(data.rows.reduce((a, x) => a + (Number(x.luong) || 0), 0), 2) } : null, buTru,
    hoatDong, dsLoai: data.dsLoai || [], kim: (daChot ? data.kim || [] : []).map(({ Nguoi_Mua, Mua_STT, Da_Nhan, By, Bang_Chu, ...k }) => (Bang_Chu && k.Loai === 'RIENG' ? Object.assign(k, { Bang_Chu }) : k)), // nguoi choi thay mon va gia, khong thay ai mua
    loai: data.loai || []
  };
}

/** Danh sach Bang cong khai (chi id + ten, khong du lieu nhay cam) de hien thi o man "Tu tim ma" - khong can
 * tai khoan nen khong qua auth.xacThuc, giong xemMa (xem thucThi() trong api.js). */
async function dsBangCongKhai() {
  const ds = await dbio.bangGan();
  return { ok: true, list: ds.filter(b => b.active !== false && !b.Tm).map(b => ({ id: b.id, ten: b.ten })) }; // bang khach thue khong hien ra, nguoi choi cua ho vao bang link rieng
}

/** Tim nguoi theo STT, ten ingame hoac ten Zalo trong danh sach. So khop STT thi lay STT, con lai phai dung du ten. chiZalo: chi so ten Zalo */
function khopNguoi(roster, tu, chiZalo) {
  const k = logic.khoa(tu), tho = String(tu).trim().toLowerCase(), giong = s => { const t = String(s || '').trim(); return !!t && (k ? logic.khoa(t) === k : t.toLowerCase() === tho); };
  const ds = roster.filter(r => r.Status !== 'LEFT' && r.Ingame_Canonical && r.Activation_Code), so = !chiZalo && /^\d{1,4}$/.test(String(tu).trim()) ? ds.filter(r => r.STT === Number(tu)) : [];
  return so.length ? { ra: so, theoStt: true } : { ra: tho ? ds.filter(r => (chiZalo ? [] : [r.Ingame_Canonical]).concat(r.Zalo_Name, String(r.Zalo_Name || '').split('/')).some(giong)) : [], theoStt: false };
}

/** Link chung cua bang (#bang=<id>): nguoi choi go 1 trong 3 thu: STT, ten ingame hoac ten Zalo (phai du ten, khong goi y ten gan giong).
 * Bo dau, hoa thuong, khoang trang. Trung nhieu nguoi thi tra danh sach de ho tu chon, lan sau gui kem stt. q: { guild, tu, stt? } */
async function timNguoi(q) {
  const guild = String(q.guild || '').trim(), tu = String(q.tu || '').trim().slice(0, 80), sai = { ok: false, code: 'KHONG_KHOP' };
  if (!/^\w{1,40}$/.test(guild) || !tu) return { ok: false, code: 'THIEU_THONG_TIN' };
  const bang = (await dbio.bangGan()).find(b => b.id === guild && b.active !== false);
  if (!bang) return sai;
  const { ra: tim, theoStt } = khopNguoi(await dbio.layRoster(guild), tu); let ra = tim;
  if (q.stt) ra = ra.filter(r => r.STT === Number(q.stt));
  if (!ra.length) return sai;
  const ten = r => ({ stt: r.STT, ingame: r.Ingame_Canonical, zalo: r.Zalo_Name || '' });
  if (ra.length > 1) return { ok: false, code: 'NHIEU_NGUOI', list: ra.slice(0, 20).map(ten) };
  if (!q.mk) return { ok: false, code: 'LOI', message: 'App vừa có bản mới. Tải lại trang rồi thử lại.' }; // trang ban cu con mo
  return Object.assign({ ok: true, theoStt }, ten(ra[0])); // khong tra ma: go STT cua nguoi khac khong con mo duoc phieu cua ho
}

module.exports = { xemCaNhan, dsBangCongKhai, timNguoi, khopNguoi };
