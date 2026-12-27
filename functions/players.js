// Tra cuu cong/luong ca nhan bang Ma kich hoat rieng (man hinh nguoi choi, khong can tai khoan quan tri).
// Action 'xemMa' duoc goi dac biet trong api.js (bo qua xac thuc user/key - tu xac thuc bang chinh ma nay).
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const { xemLuongTuan } = require('./luong');
const { chayTuan } = require('./lich_tuan');
const { loi } = require('./loi_giang_ho');

function homNayVN() {
  const vn = new Date(Date.now() + 7 * 3600 * 1000); // quy doi UTC -> gio VN (UTC+7)
  return vn.toISOString().slice(0, 10);
}

async function timTheoMa(ma) {
  const snap = await dbio.db().collectionGroup('thanh_vien').where('Activation_Code', '==', ma).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { guildId: doc.ref.parent.parent.id, stt: Number(doc.id), r: doc.data() };
}

/** Xem cong/luong 1 nguoi theo Ma kich hoat rieng, khong can tai khoan. q: { ma, doi? } (doi: -1|1 lui/toi 1 tuan) */
async function xemCaNhan(q) {
  const ma = String(q.ma || '').trim();
  if (!ma) return { ok: false, code: 'MA_SAI' };
  const found = await timTheoMa(ma);
  if (!found) return { ok: false, code: 'MA_SAI' };
  const { guildId, stt, r } = found;

  const [bangDoc, cfg] = await Promise.all([
    dbio.db().collection('guilds').doc(guildId).get(),
    dbio.cauHinh(guildId)
  ]);
  const tenBang = (bangDoc.data() || {}).ten || '';

  let ngay = homNayVN();
  if (q.doi) ngay = logic.congNgay(ngay, Number(q.doi) * 7);
  const week = logic.tuanCua(ngay, 'END');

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
  const giaChips = data.theoLoai && daChot ? data.dsLoai.map((l, i) => ({ ma: l.ma, ten: l.ten, gia: Number(data.gia[i]) || 0, tongCong: Number((data.congLoai || [])[i]) || 0, quy: logic.tron((Number((data.quy || [])[i]) || 0) - (Number((data.buNhom || [])[i]) || 0), 2) })) : [];

  // Loi giang ho tren trang: chi tinh cac buoi bang da cham, buoi chua toi khong tinh la vang
  const loaiCua = {}; events.forEach(e => { loaiCua[e._id] = e.Loai_Cong; });
  const dem = ds => new Set(ds.filter(c => c.Status === 'OK' && loaiCua[c.Event_ID]).map(c => c.Date + '|' + c.Event_ID)).size;
  const loiGH = loi({ kind: daChot ? 'LUONG' : week.end <= homNayVN() ? 'CONG7' : 'TRANG', ten: r.Ingame_Canonical, stt, start: week.start, x: dem(chamCuaToi), y: dem(cham),
    nghi: !!r.Nghi_Den && r.Nghi_Den >= week.start && (r.Nghi_Tu || '') <= week.end, kim: row ? row.tongKim : 0, ngau: Math.random() });

  return {
    ok: true, daChot, stt, loi: loiGH, ingame: r.Ingame_Canonical, zalo: r.Zalo_Name, bang: tenBang, roiBang: r.Status === 'LEFT', daNoi: !!r.Zalo_Chat_ID,
    week: { start: week.start, end: week.end, sheet: week.sheet },
    luong: row && daChot ? row.luong : 0, tongKim: row && daChot ? row.tongKim : 0, kimRieng: row && daChot ? row.kimRieng : 0, congGoc: row ? row.goc : 0,
    heSo: row ? row.heSo : (r.He_So !== '' && r.He_So != null ? Number(r.He_So) : null),
    mode, formula, giaChips, tongBang: daChot ? { thu: data.tong.thu, chi: data.tong.chi, thuong: data.tong.tongThuong, conLai: data.tong.conLai } : null,
    hoatDong, dsLoai: data.dsLoai || [], kim: (daChot ? data.kim || [] : []).map(({ Nguoi_Mua, Mua_STT, Da_Nhan, By, ...k }) => k), // nguoi choi thay mon va gia, khong thay ai mua
    loai: data.loai || []
  };
}

/** Danh sach Bang cong khai (chi id + ten, khong du lieu nhay cam) de hien thi o man "Tu tim ma" - khong can
 * tai khoan nen khong qua auth.xacThuc, giong xemMa (xem thucThi() trong api.js). */
async function dsBangCongKhai() {
  const ds = await dbio.moiBang();
  return { ok: true, list: ds.filter(b => b.active !== false).map(b => ({ id: b.id, ten: b.ten })) };
}

/** Nguoi choi tu tim lai Ma kich hoat rieng bang 3 thong tin da co san trong du lieu Bang (khong can admin cap
 * tay): STT + Ten ingame + Bang. STT+Bang da du de tra ra dung 1 nguoi (STT la id rieng trong tung Bang);
 * Ten ingame chi dung de XAC THUC (khong dung de tim) - tranh truong hop do STT la so de doan (1,2,3...) ma
 * khong co lop xac thuc nao thi ai cung do duoc ra ma cua nguoi khac. So sanh ten bo dau/hoa-thuong/khoang
 * trang (logic.khoa) de khong bat nguoi dung phai go dau/hoa-thuong y het du lieu admin da nhap.
 * q: { guild, stt, ingame }. Khong tiet lo rieng STT sai hay ten sai (deu tra KHONG_KHOP) de tranh do ngươc. */
async function timMaTuDong(q) {
  const guildId = String(q.guild || '').trim();
  const stt = Number(q.stt);
  const ingame = String(q.ingame || '').trim();
  if (!guildId || !Number.isInteger(stt) || stt < 1 || !ingame) return { ok: false, code: 'THIEU_THONG_TIN' };

  const doc = await dbio.db().collection('guilds').doc(guildId).collection('thanh_vien').doc(String(stt)).get();
  if (!doc.exists) return { ok: false, code: 'KHONG_KHOP' };
  const r = doc.data();
  if (r.Status === 'LEFT') return { ok: false, code: 'KHONG_KHOP' };
  if (logic.khoa(r.Ingame_Canonical) !== logic.khoa(ingame)) return { ok: false, code: 'KHONG_KHOP' };
  if (!r.Activation_Code) return { ok: false, code: 'KHONG_KHOP' };

  const bangDoc = await dbio.db().collection('guilds').doc(guildId).get();
  return { ok: true, ma: r.Activation_Code, ingame: r.Ingame_Canonical, bang: (bangDoc.data() || {}).ten || '' };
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
  const bang = (await dbio.moiBang()).find(b => b.id === guild && b.active !== false);
  if (!bang) return sai;
  const { ra: tim, theoStt } = khopNguoi(await dbio.layRoster(guild), tu); let ra = tim;
  if (q.stt) ra = ra.filter(r => r.STT === Number(q.stt));
  if (!ra.length) return sai;
  const ten = r => ({ stt: r.STT, ingame: r.Ingame_Canonical, zalo: r.Zalo_Name || '' });
  if (ra.length > 1) return { ok: false, code: 'NHIEU_NGUOI', list: ra.slice(0, 20).map(ten) };
  return Object.assign({ ok: true, ma: ra[0].Activation_Code, theoStt }, ten(ra[0]));
}

module.exports = { xemCaNhan, dsBangCongKhai, timMaTuDong, timNguoi, khopNguoi };
