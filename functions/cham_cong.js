// Port cua chamBangTay() trong Code.gs - cham cong bang dan danh sach, chay tren Firestore.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const payroll = require('./payroll');
const members = require('./members');
const nd = require('./nhan_dien');
const { ghiTuan } = require('./khoa_tuan');

const loiKhoa = week => 'Tuần ' + week + ' đã chốt lương, không thể sửa công';
/** Gan 1 dong cho duyet cho stt (null = tu choi). Nguoi do da co cong buoi nay roi thi bo dong thua, khong cong 2 lan. Tra ve true neu da co san. */
async function ganCong(g, ref, stt, by, cach) {
  const col = dbio.db().collection('guilds').doc(g).collection('cham_cong'), week = logic.tuanCua((await ref.get()).data().Date, 'END').sheet;
  return ghiTuan(g, week, loiKhoa(week), async t => {
    const s = await t.get(ref), d = s.exists ? s.data() : null, luc = { Reviewed_By: by, Reviewed_At: new Date().toISOString() };
    if (!d || d.Status !== 'NEED_REVIEW') throw new Error('Dòng này không còn chờ duyệt');
    const co = stt != null && (await t.get(col.where('Event_ID', '==', d.Event_ID).where('Date', '==', d.Date).where('Status', '==', 'OK').where('STT', '==', stt))).docs.some(x => Number(x.data().STT) === stt);
    t.update(ref, stt == null ? Object.assign({ Status: 'REJECTED' }, luc) : co ? Object.assign({ STT: stt, Status: 'VOID', Reason: 'Đã có công buổi này' }, luc) : Object.assign({ STT: stt, Status: 'OK', Match_Method: cach }, luc));
    return co;
  });
}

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

  const roster = await dbio.layRoster(q.guild);
  const idx = nd.chuanBi(roster), thay = {}, rows = [];
  const week = logic.tuanCua(q.date, 'END');
  lines.forEach(l => {
    const r = nd.nhanDien(l, idx); if (!r) return;
    const k = r.status === 'OK' ? 'S' + r.stt : 'R' + logic.khoa(l); const cu = thay[k]; if (cu) { if (r.hoi && !cu.Hoi) Object.assign(cu, { Hoi: r.hoi, Raw_Text: l.slice(0, 200) }); return; } // 2 nguoi chung acc cung vao 1 buoi: 1 cong, van hoi lai nguoi thu 2
    rows.push(thay[k] = { Created_At: new Date().toISOString(), Guild_ID: q.guild, Week_Sheet: week.sheet, Event_ID: q.eventId, Date: q.date, Source: 'MANUAL',
      Raw_Text: l.slice(0, 200), STT: r.stt, Match_Method: r.method, Confidence: r.conf, Status: r.status, Reason: r.status === 'OK' ? '' : r.reason, Suggest_STT: (r.status !== 'OK' && r.ung[0]) || '', Hoi: r.hoi });
  });
  await dbio.thayChamCong(q.guild, q.eventId, q.date, rows, by, week.sheet);
  const ok = rows.filter(r => r.Status === 'OK');
  return {
    ok: true, ten: ev.Ten_Hoat_Dong, week: week.sheet, granted: ok.length, review: rows.length - ok.length, thayDoi: ok.filter(r => r.Hoi).length, total: lines.length,
    review_list: rows.filter(r => r.Status !== 'OK').map(r => ({ raw: r.Raw_Text, reason: r.Reason, suggest: r.Suggest_STT }))
  };
}

/** Xoa toan bo cong da cham cua 1 hoat dong + 1 ngay (port cua xoaCongHD) */
async function xoaCongHD(q, by) {
  const ev = await dbio.layHoatDong(q.guild, q.eventId);
  if (!ev) throw new Error('Không có hoạt động');
  if (!/^\d{4}-\d\d-\d\d$/.test(q.date)) throw new Error('Ngày phải dạng YYYY-MM-DD');
  await kiemTraChuaKhoa(q.guild, q.date);
  const col = dbio.db().collection('guilds').doc(q.guild).collection('cham_cong'), week = logic.tuanCua(q.date, 'END').sheet, luc = new Date().toISOString();
  const count = await ghiTuan(q.guild, week, loiKhoa(week), async t => {
    const snap = await t.get(col.where('Event_ID', '==', q.eventId).where('Date', '==', q.date).where('Status', 'in', ['OK', 'NEED_REVIEW']));
    snap.docs.forEach(d => t.update(d.ref, { Status: d.data().Status === 'OK' ? 'VOID' : 'REJECTED', Reviewed_By: by, Reviewed_At: luc }));
    return snap.size;
  });
  return { ok: true, count, ten: ev.Ten_Hoat_Dong };
}

/** Sua cong nhieu o 1 luc (port cua suaCong). q.doi = [{eventId, date, co, stt?}], q.stt = stt mac dinh neu 1 dong thieu stt */
async function suaCong(q, by) {
  const ds = q.doi || [];
  if (!ds.length || ds.length > 300) throw new Error('Chưa có thay đổi nào');
  const roster = await dbio.layRoster(q.guild);
  const co1 = {}; roster.forEach(r => { co1[r.STT] = 1; });

  // Kiem tra hop le truoc, roi ghi trong 1 giao dich: hoac ghi het, hoac khong ghi gi
  const buoi = new Map(), hd = {}; // "eventId@date" -> { stt: co/khong }
  for (const d of ds) {
    const stt = Number(d.stt == null ? q.stt : d.stt);
    if (!co1[stt]) throw new Error('Không có STT ' + stt);
    const ev = hd[d.eventId] = hd[d.eventId] || await dbio.layHoatDong(q.guild, d.eventId);
    if (!ev || Number(ev.Thu) !== logic.thuCua(d.date)) throw new Error('Hoạt động không khớp ngày');
    if (typeof d.co !== 'boolean') throw new Error('Thiếu trạng thái công');
    const k = d.eventId + '@' + d.date; if (!buoi.has(k)) buoi.set(k, { eventId: d.eventId, date: d.date, week: logic.tuanCua(d.date, 'END').sheet, stt: new Map() });
    buoi.get(k).stt.set(stt, d.co);
  }
  const col = dbio.db().collection('guilds').doc(q.guild).collection('cham_cong'), B = Array.from(buoi.values()), tuan = Array.from(new Set(B.map(b => b.week)));
  return ghiTuan(q.guild, tuan, loiKhoa(tuan.join(', ')), async t => {
    let them = 0, go = 0; const luc = new Date().toISOString(), doc = [];
    for (const b of B) { const c = col.where('Event_ID', '==', b.eventId).where('Date', '==', b.date).where('Status', '==', 'OK'), s = Array.from(b.stt.keys()); doc.push(await t.get(s.length === 1 ? c.where('STT', '==', s[0]) : c)); } // sua 1 nguoi thi chi hoi cong cua nguoi do
    B.forEach((b, i) => b.stt.forEach((co, stt) => {
      const cu = doc[i].docs.filter(d => Number(d.data().STT) === stt);
      if (!co) { cu.forEach(d => t.update(d.ref, { Status: 'VOID', Reviewed_By: by, Reviewed_At: luc })); if (cu.length) go++; }
      else if (!cu.length) { t.set(col.doc(), { Created_At: luc, Guild_ID: q.guild, Week_Sheet: b.week, Event_ID: b.eventId, Date: b.date, Source: 'MANUAL', STT: stt, Match_Method: 'TAY', Confidence: 1, Status: 'OK', Reviewed_By: by, Reviewed_At: luc }); them++; }
    }));
    return { ok: true, them, go };
  });
}

/** Duyet 1 dong cham_cong dang NEED_REVIEW (port cua duyet() cu).
 * q.logId bat buoc (id cua doc trong collection cham_cong).
 * Co q.stt -> duyet nhan (gan STT, Status=OK); khong co q.stt -> tu choi (Status=REJECTED).
 * q.hocAlias=true + co q.stt -> ghi them Raw_Text lam alias cho thanh vien do, de lan sau tu nhan dung. */
async function duyet(q, by) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('cham_cong').doc(String(q.logId));
  const snap = await ref.get();
  if (!snap.exists) throw new Error('Không tìm thấy dòng chấm công này');
  const d = snap.data();
  if (d.Status !== 'NEED_REVIEW') throw new Error('Dòng này không còn chờ duyệt');
  await kiemTraChuaKhoa(q.guild, d.Date);

  if (q.stt == null) {
    await ganCong(q.guild, ref, null, by, '');
    return { ok: true, status: 'REJECTED' };
  }

  const stt = Number(q.stt);
  const roster = await dbio.layRoster(q.guild);
  const tv = roster.find(r => r.STT === stt);
  if (!tv) throw new Error('Không có STT ' + stt);
  const daCo = await ganCong(q.guild, ref, stt, by, 'TAY_DUYET');

  if (q.hocAlias && d.Raw_Text) {
    const cu = String(tv.Aliases || '').split('|').filter(Boolean), dong = String(d.Raw_Text).replace(/\|/g, '-');
    const aliasMoi = (cu.some(a => logic.khoa(a) === logic.khoa(dong)) ? cu : cu.concat(dong)).join('|');
    await dbio.suaThanhVien(q.guild, stt, { Aliases: aliasMoi });
  }
  return Object.assign({ ok: true, status: 'OK', stt }, daCo ? { daCo: true } : {});
}

/** Man hinh Duyet, truong hop doi soat KHONG tim ra ai khop (khong co goi y STT san): them nhanh 1 thanh vien
 * moi vao danh sach bang luon tu dong Raw_Text dang cho duyet (STT/ten ingame/ten Zalo), roi gan luon dong
 * cham_cong nay cho nguoi moi do (Status=OK). Khac voi duyet() thuong (chi gan vao nguoi DA CO san trong bang).
 * q: { guild, logId, stt?, ingame?, zalo?, phai?, heSo? }.
 * - stt/ingame/zalo/phai bo trong thi tu dong doc ra tu Raw_Text (logic.tachDong), cho FE prefill san de admin sua truoc khi bam "Thêm".
 * - stt bo trong thi tu dong cap so tiep theo (STT lon nhat hien co + 1), giong themTV(). */
async function duyetThem(q, by) {
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('cham_cong').doc(String(q.logId));
  const snap = await ref.get();
  if (!snap.exists) throw new Error('Không tìm thấy dòng chấm công này');
  const d = snap.data();
  if (d.Status !== 'NEED_REVIEW') throw new Error('Dòng này không còn chờ duyệt');
  await kiemTraChuaKhoa(q.guild, d.Date);

  const goi = logic.tachDong(d.Raw_Text || '');
  const name = String(q.ingame != null ? q.ingame : goi.ingame || '').trim();
  if (!name) throw new Error('Thiếu tên ingame');
  const zalo = String(q.zalo != null ? q.zalo : goi.zalo || '').trim();
  const phai = String(q.phai != null ? q.phai : goi.phai || '').trim();
  let heSo = ''; if (q.heSo) heSo = logic.heSoHopLe(q.heSo);

  const roster = await dbio.layRoster(q.guild);
  const kt = logic.khoaDau(name);
  if (roster.some(r => r.Status !== 'LEFT' && logic.khoaDau(r.Ingame_Canonical) === kt)) {
    throw new Error('Tên "' + name + '" đã có trong danh sách bang - hãy duyệt gán vào người đó thay vì thêm mới');
  }
  const sttChon = q.stt != null ? Number(q.stt) : goi.stt;
  let stt;
  if (sttChon != null && !roster.some(r => Number(r.STT) === Number(sttChon))) {
    stt = Number(sttChon);
    if (!Number.isInteger(stt) || stt < 1 || stt > 9999) throw new Error('STT không hợp lệ');
  } else if (q.stt != null) {
    throw new Error('STT ' + q.stt + ' đã có'); // nguoi dung tu chon STT, STT do da co thi bao loi ro rang thay vi tu doi so khac
  } else {
    stt = roster.reduce((a, r) => Math.max(a, (Number(r.STT) > 1000 && r.Status === 'LEFT' ? 0 : Number(r.STT))), 0) + 1; // STT doc duoc tu Raw_Text da bi trung, tu cap so moi
  }

  await dbio.ghiThanhVien(q.guild, stt, {
    Discord_Raw: [stt, name].concat(zalo || []).join(' - '), Ingame_Canonical: name, Zalo_Name: zalo,
    Phai: phai, Vai_Tro: '', He_So: heSo, Status: 'ACTIVE', Vao_Luc: new Date().toISOString()
  });
  await ganCong(q.guild, ref, stt, by, 'TAY_THEM_MOI');
  const ma = await members.sinhMa(q.guild, stt);
  return { ok: true, stt, ingame: name, zalo, ma: (ma[0] || {}).code || '' };
}

/** Cong cong nhanh theo danh sach STT da biet truoc, khong can doi soat van ban (port cua congTen() cu).
 * q: { eventId, date, stts: [so,...] }. Tra ve { granted, daCo }. */
async function congTen(q, by) {
  const ev = await dbio.layHoatDong(q.guild, q.eventId);
  if (!ev) throw new Error('Không có hoạt động');
  if (Number(ev.Thu) !== logic.thuCua(q.date)) throw new Error('Ngày không khớp thứ của hoạt động');
  await kiemTraChuaKhoa(q.guild, q.date);
  const stts = Array.from(new Set((q.stts || []).map(Number))).filter(n => Number.isFinite(n));
  if (!stts.length) throw new Error('Chưa chọn thành viên nào');

  const roster = await dbio.layRoster(q.guild);
  const co1 = {}; roster.forEach(r => { co1[r.STT] = 1; });
  stts.forEach(stt => { if (!co1[stt]) throw new Error('Không có STT ' + stt); });

  const col = dbio.db().collection('guilds').doc(q.guild).collection('cham_cong');
  const week = logic.tuanCua(q.date, 'END');
  return ghiTuan(q.guild, week.sheet, loiKhoa(week.sheet), async t => { // doc va ghi trong 1 giao dich: 2 nguoi cham cung luc khong sinh 2 cong
    const co2 = new Set((await t.get(col.where('Event_ID', '==', q.eventId).where('Date', '==', q.date).where('Status', '==', 'OK'))).docs.map(d => Number(d.data().STT)));
    const moi = stts.filter(s => !co2.has(s)), luc = new Date().toISOString();
    moi.forEach(stt => t.set(col.doc(), { Created_At: luc, Guild_ID: q.guild, Week_Sheet: week.sheet, Event_ID: q.eventId, Date: q.date, Source: 'MANUAL', STT: stt, Match_Method: 'TEN', Confidence: 1, Status: 'OK', Reviewed_By: by, Reviewed_At: luc }));
    return { ok: true, ten: ev.Ten_Hoat_Dong, granted: moi.length, daCo: stts.length - moi.length };
  });
}

module.exports = { ganCong, chamBangTay, xoaCongHD, suaCong, duyet, duyetThem, congTen };
