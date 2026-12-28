// Soan va gui tin Zalo theo tuan (CONG4/CONG7/LUONG) cho tung thanh vien: xem thu mau, gui ngay, gui lai tin loi.
// Dung chung logic.soanTin() (chu thuan, da co san) + du lieu luong tu luong.js. Ghi log moi lan gui vao
// collection "tin_log" de guiLaiLoi() biet duoc tin nao gui that bai can gui lai.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');
const { xemLuongTuan } = require('./luong');
const mauTin = require('./mau_tin');
const zalo = require('./zalo');
const nho = require('./nho_dem');

/** Ten bang hien trong tin: ten dang dat o Cai dat (doc guilds/{id}) */
async function tenBang(guildId, cfg) {
  const s = await nho.doc(guildId, 'khac', 'ten bang', () => dbio.db().collection('guilds').doc(guildId).get(), { col: '_bang' });
  return String((s.exists && s.data().ten) || cfg.GUILD_NAME || guildId);
}

/** Gom du lieu de soan 3 tin (CONG4/CONG7/LUONG) cho 1 STT trong 1 tuan. Dung chung cho xem thu mau va gui that. */
async function chuanBiTin(guildId, week, stt) {
  const [events, chamRows, roster, cfg, mau] = await Promise.all([
    dbio.layLichHoatDong(guildId),
    dbio.layChamCongTuan(guildId, week),
    dbio.layRoster(guildId),
    dbio.cauHinh(guildId),
    mauTin.mauCua(guildId)
  ]);
  const r = roster.find(x => Number(x.STT) === Number(stt));
  if (!r) throw new Error('Không có STT ' + stt);

  const daChot = await payroll.daKhoaTuan(guildId, week);
  const chot = daChot ? await dbio.layTuanChot(guildId, week) : null;
  const info = (daChot && chot && chot.payroll) ? chot.payroll : await xemLuongTuan(guildId, week);
  const hang = (info.rows || []).find(x => x.stt === Number(stt)) ||
    { stt: Number(stt), goc: 0, heSo: 1, thuong: 0, tong: 0, bac: 0, luong: 0, kimRieng: 0, tongKim: 0, theoLoai: (info.loai || []).map(() => 0) };

  const w = logic.tuanTuTen(week, 'END');
  const eventMap = {}; events.forEach(e => { eventMap[e.Event_ID] = e; });
  const cham = chamRows.filter(c => c.Status === 'OK' && Number(c.STT) === Number(stt)).map(c => {
    const e = eventMap[c.Event_ID] || {};
    return { ngay: c.Date, gio: e.Gio || '', ten: e.Ten_Hoat_Dong || '' };
  }).map(c => Object.assign(c, { co: true }));

  // So buoi bang da cham (co it nhat 1 nguoi di) va so buoi nguoi nay di: dem tu dong cham cong da doc san, khong doc them
  const t4 = logic.congNgay(w.start, 2), bang = new Set(), minh = new Set();
  chamRows.forEach(c => { if (c.Status !== 'OK' || !(eventMap[c.Event_ID] || {}).Loai_Cong) return; const k = c.Date + '|' + c.Event_ID; bang.add(k); if (Number(c.STT) === Number(stt)) minh.add(k); });
  const dau = S => Array.from(S).filter(k => k.slice(0, 10) <= t4).length, buoi = { x: minh.size, y: bang.size, x4: dau(minh), y4: dau(bang) };
  const nghi = !!r.Nghi_Den && r.Nghi_Den >= w.start && (r.Nghi_Tu || '') <= w.end;

  const loai = (info.loai || []).map((ma, i) => ({
    ma, ten: ((info.dsLoai || []).find(d => d.ma === ma) || {}).ten || ma,
    cong: hang.heSo ? (hang.theoLoai || [])[i] / hang.heSo || 0 : 0
  }));

  return {
    bang: await tenBang(guildId, cfg), dv: cfg.Don_Vi_Kim || 'kim', week: w, ten: r.Ingame_Canonical, zalo: r.Zalo_Name,
    ma: r.Activation_Code || '', r: hang, bac: hang.bac || 0, cach: info.theoLoai ? 'THEO_LOAI' : 'TONG', vao: info.vao,
    loai, cham, buoi, nghi, coLuong: !!info.on, mau, gioLuong: cfg.Gio_Gui_Luong, donGia: (info.tong || {}).donGia || 0
  };
}

/** Xem thu 1 mau tin voi so lieu that (man hinh sua mau tin). q: { guild, kind, text, week, stt } */
async function xemThuMau(q) {
  const kind = String(q.kind || '');
  if (!logic.MAU_GOC[kind]) throw new Error('Loại tin không hợp lệ');
  const text = mauTin.mauHopLe(kind, q.text);
  if (kind === 'NOI') {
    const cfg = await dbio.cauHinh(q.guild);
    return { ok: true, tin: logic.dienMau(text, { Bang: await tenBang(q.guild, cfg) }) };
  }
  const roster = await dbio.layRoster(q.guild);
  const stt = Number(q.stt) || 0;
  const r = stt ? roster.find(x => Number(x.STT) === stt) : roster.find(x => x.Status !== 'LEFT');
  if (!r) return { ok: true, tin: '(chưa có thành viên nào để thử)' };
  const o = await chuanBiTin(q.guild, q.week, r.STT);
  o.mau = Object.assign({}, o.mau, { [kind]: text });
  const tin = logic.soanTin(o);
  return { ok: true, stt: r.STT, ten: r.Ingame_Canonical, tin: tin[kind] || '(dòng trống, không có gì để gửi)' };
}

async function ghiLogGuiTin(guildId, week, kind, stt, ok, by) {
  await dbio.db().collection('guilds').doc(guildId).collection('tin_log').add({
    Week_Sheet: week, Kind: kind, STT: stt, Ok: !!ok, Luc: new Date().toISOString(), By: by || ''
  });
}

/** Gui that 1 loai tin (CONG4/CONG7/LUONG) cho ca bang hoac danh sach STT da chon, cho 1 tuan. by: ten nguoi gui (hoac 'he_thong').
 * q: { guild, week, kind, stts?: [so,...] } */
async function guiNgay(q, by) {
  const kind = String(q.kind || '');
  if (['CONG4', 'CONG7', 'LUONG'].indexOf(kind) < 0) throw new Error('Loại tin không hợp lệ');
  if (kind === 'LUONG' && !(await payroll.daKhoaTuan(q.guild, q.week))) { // chua chot thi so con doi: khong gui ban tam tinh cho nguoi choi
    if (by !== 'he_thong') throw new Error('Tuần này chưa chốt lương. Chốt xong mới gửi được phiếu lương.');
    await dbio.ghiTuanChot(q.guild, q.week, { Phieu_Cho: true }); // toi gio hen: giu lai, chot xong tu gui
    return { ok: true, giu: true, gui: 0, loi: 0, boQua: 0, tong: 0 };
  }
  const roster = await dbio.layRoster(q.guild);
  const target = (q.stts && q.stts.length) ? roster.filter(r => q.stts.map(Number).indexOf(Number(r.STT)) >= 0) : roster.filter(r => r.Status !== 'LEFT');
  const ds = target.filter(r => r.Zalo_Chat_ID);
  let gui = 0, loi = 0, boQua = 0;
  await nho.rieng(async () => { for (const r of ds) { // du lieu tuan chi doc 1 lan cho ca dot gui, khong doc lai cho tung nguoi
    try {
      const o = await chuanBiTin(q.guild, q.week, r.STT);
      const tin = logic.soanTin(o)[kind];
      if (!tin) { boQua++; continue; }
      const res = await zalo.guiTinZalo(r.Zalo_Chat_ID, tin);
      await ghiLogGuiTin(q.guild, q.week, kind, r.STT, res.ok, by);
      if (res.ok) gui++; else loi++;
    } catch (e) { loi++; }
  } });
  return { ok: true, gui, loi, boQua, tong: ds.length };
}

/** Gui ngay bay gio cho ca bang, tuan hien tai (nut "Gửi luôn tin này" trong cai dat Bot Zalo). q: { guild, kind } */
async function guiTinGiu(q, by) {
  const today = new Date().toISOString().slice(0, 10);
  const week = logic.tuanCua(today, 'END').sheet;
  return guiNgay({ guild: q.guild, kind: q.kind, week }, by);
}

/** Gui lai cac tin bi tu choi/loi cua 1 tuan (nut "Gửi lại các tin bị từ chối"). q: { guild, week } */
async function guiLaiLoi(q, by) {
  const snap = await dbio.db().collection('guilds').doc(q.guild).collection('tin_log')
    .where('Week_Sheet', '==', q.week).where('Ok', '==', false).get();
  const roster = await dbio.layRoster(q.guild);
  let gui = 0, loi = 0;
  await nho.rieng(async () => { for (const d of snap.docs) {
    const x = d.data(), r = roster.find(rr => Number(rr.STT) === Number(x.STT));
    if (!r || !r.Zalo_Chat_ID) { loi++; continue; }
    try {
      const o = await chuanBiTin(q.guild, x.Week_Sheet, r.STT);
      const tin = logic.soanTin(o)[x.Kind];
      if (!tin) { loi++; continue; }
      const res = await zalo.guiTinZalo(r.Zalo_Chat_ID, tin);
      await d.ref.set({ Ok: !!res.ok, Luc: new Date().toISOString(), By: by || '' }, { merge: true });
      if (res.ok) gui++; else loi++;
    } catch (e) { loi++; }
  } });
  return { ok: true, gui, loi };
}

/** Gui phieu luong dang giu cua 1 tuan, neu tuan da chot. Nhan viec trong 1 giao dich nen app va lich tu dong khong gui trung. q: { guild, week } */
async function guiPhieuCho(q, by) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('tuan_chot').doc(String(q.week));
  const nhan = await dbio.db().runTransaction(async t => {
    const s = await t.get(ref), d = s.exists ? s.data() : {}; if (d.Status !== 'LOCKED' || !d.Phieu_Cho) return false;
    t.set(ref, { Phieu_Cho: false }, { merge: true }); return true;
  });
  return nhan ? nho.ghi([q.guild], ['khac'], () => guiNgay({ guild: q.guild, kind: 'LUONG', week: q.week }, by)) : { ok: true, gui: 0, loi: 0, boQua: 0, tong: 0 };
}

module.exports = { guiPhieuCho, chuanBiTin, xemThuMau, guiNgay, guiTinGiu, guiLaiLoi };
