// Port cua chamBangTay() trong Code.gs - cham cong bang dan danh sach, chay tren Firestore.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');

async function kiemTraChuaKhoa(guildId, date) {
  const week = logic.tuanCua(date, 'END').sheet;
  if (await payroll.daKhoaTuan(guildId, week)) throw new Error('Tuần ' + week + ' đã chốt lương, không thể sửa công');
}

/** q: { guild, eventId, date, text }, by: ten nguoi cham. Tra ve giong het ket qua chamBangTay cu. */
async function chamBangTay(q, by) {
  const ev = await dbio.layHoatDong(q.guild, q.eventId);
  if (!ev) throw new Error('Không có hoạt động');
  if (Number(ev.Thu) !== logic.thuCua(q.date)) throw new Error('Ngày không khớp thứ của hoạt động');
  await kiemTraChuaKhoa(q.guild, q.date);
  const lines = String(q.text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Chưa có danh sách');
  if (lines.length > 300) throw new Error('Mỗi lần dán tối đa 300 dòng');

  await dbio.voHieuChamCongCu(q.guild, q.eventId, q.date, by);

  const roster = await dbio.layRoster(q.guild);
  const idx = logic.chuanBiRoster(roster), thay = {}, rows = [];
  const week = logic.tuanCua(q.date, 'END');
  lines.forEach(l => {
    const r = logic.doiSoatCapDoi(l, idx); if (!r) return;
    const k = r.status === 'OK' ? 'S' + r.stt : 'R' + logic.khoa(l); if (thay[k]) return; thay[k] = 1;
    rows.push({ Created_At: new Date().toISOString(), Guild_ID: q.guild, Week_Sheet: week.sheet, Event_ID: q.eventId, Date: q.date, Source: 'MANUAL',
      Raw_Text: l.slice(0, 200), STT: r.stt, Match_Method: r.method, Confidence: r.conf, Status: r.status, Reason: r.reason, Suggest_STT: r.suggest });
  });
  await dbio.ghiChamCong(q.guild, rows);
  const ok = rows.filter(r => r.Status === 'OK');
  return {
    ok: true, week: week.sheet, granted: ok.length, review: rows.length - ok.length, total: lines.length,
    review_list: rows.filter(r => r.Status !== 'OK').map(r => ({ raw: r.Raw_Text, reason: r.Reason, suggest: r.Suggest_STT }))
  };
}

/** Xoa toan bo cong da cham cua 1 hoat dong + 1 ngay (port cua xoaCongHD) */
async function xoaCongHD(q, by) {
  const ev = await dbio.layHoatDong(q.guild, q.eventId);
  if (!ev) throw new Error('Không có hoạt động');
  if (!/^\d{4}-\d\d-\d\d$/.test(q.date)) throw new Error('Ngày phải dạng YYYY-MM-DD');
  await kiemTraChuaKhoa(q.guild, q.date);
  const count = await dbio.voHieuChamCongCu(q.guild, q.eventId, q.date, by);
  return { ok: true, count, ten: ev.Ten_Hoat_Dong };
}

/** Sua cong nhieu o 1 luc (port cua suaCong). q.doi = [{eventId, date, co, stt?}], q.stt = stt mac dinh neu 1 dong thieu stt */
async function suaCong(q, by) {
  const ds = q.doi || [];
  if (!ds.length || ds.length > 300) throw new Error('Chưa có thay đổi nào');
  const roster = await dbio.layRoster(q.guild);
  const co1 = {}; roster.forEach(r => { co1[r.STT] = 1; });

  // Kiem tra hop le truoc, chua ghi gi (giong tinh chat "hoac ghi het, hoac khong ghi gi" cua ban goc)
  const viecLam = [];
  for (const d of ds) {
    const stt = Number(d.stt == null ? q.stt : d.stt);
    if (!co1[stt]) throw new Error('Không có STT ' + stt);
    const ev = await dbio.layHoatDong(q.guild, d.eventId);
    if (!ev || Number(ev.Thu) !== logic.thuCua(d.date)) throw new Error('Hoạt động không khớp ngày');
    if (typeof d.co !== 'boolean') throw new Error('Thiếu trạng thái công');
    await kiemTraChuaKhoa(q.guild, d.date);
    viecLam.push({ stt, eventId: d.eventId, date: d.date, co: d.co });
  }

  let them = 0, go = 0;
  for (const v of viecLam) {
    const col = dbio.db().collection('guilds').doc(q.guild).collection('cham_cong');
    const snap = await col.where('Event_ID', '==', v.eventId).where('Date', '==', v.date).where('STT', '==', v.stt).where('Status', '==', 'OK').get();
    if (!v.co) {
      const batch = dbio.db().batch();
      snap.docs.forEach(d2 => batch.update(d2.ref, { Status: 'VOID', Reviewed_By: by, Reviewed_At: new Date().toISOString() }));
      if (snap.size) await batch.commit();
      go += snap.size;
    } else if (snap.empty) {
      const week = logic.tuanCua(v.date, 'END');
      await dbio.ghiChamCong(q.guild, [{ Created_At: new Date().toISOString(), Guild_ID: q.guild, Week_Sheet: week.sheet, Event_ID: v.eventId, Date: v.date, Source: 'MANUAL', STT: v.stt, Match_Method: 'TAY', Confidence: 1, Status: 'OK', Reviewed_By: by, Reviewed_At: new Date().toISOString() }]);
      them++;
    }
  }
  return { ok: true, them, go };
}

module.exports = { chamBangTay, xoaCongHD, suaCong };
