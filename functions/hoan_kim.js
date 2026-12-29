// Hoan kim cho nguoi di hoat dong (vd Man Bac: moi nguoi di 5 kim) va cac khoan cua Bang chu.
// Khoan hoan KHONG ghi xuong collection "kim": moi lan tinh luong thi dem nguoi di roi sinh ra (Nguon = 'HOAN'), nen sua cong la so tu doi theo.
// Chot luong thi cac khoan nay nam trong payroll da dong bang, doi cai dat sau do khong dung toi.
//   cau_hinh.Hoan = { MB: [{ tu: '2026-12-21', bat, kim, khi, nguon }] }: moi lan sua them 1 moc tinh tu tuan dang mo, tuan truoc giu so cu
//   cau_hinh.Hoan_Tuan = { '271226_Lương': { MB: { bo: true } | { kim: 7 } } }: rieng 1 tuan
//   cau_hinh.Bang_Chu = { user, stt, ten }: moi bang 1 Bang chu
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const { ghiTuan } = require('./khoa_tuan');
const { dauTuanNay } = require('./lich_tuan');

const KHI = ['KHONG_THU', 'MOI_TUAN'], NGUON = ['THU', 'BC'], KHOA = 'Tuần đã chốt lương, không sửa được';
const tron = v => logic.tron(v, 2), chay = k => logic.bat(k.Active);

/** Cai dat dang ap dung cho tuan bat dau tu `start` */
function moc(cfg, ma, start) {
  return ((cfg.Hoan || {})[ma] || []).filter(m => m.tu <= start).sort((a, b) => (a.tu < b.tu ? 1 : -1))[0] || null;
}

/** Sinh khoan hoan cua 1 tuan. cong: { stt: { MB: 1 } }; kim: khoan da nhap cua tuan. Tra ve { khoan, hoan } (hoan: de hien o tab Thuong) */
function tinhHoan(cfg, week, loai, cong, kim) {
  const khoan = [], hoan = [];
  if (!cfg.Hoan || !logic.bat(cfg.Tinh_Luong)) return { khoan, hoan };
  const start = logic.tuanTuTen(week, 'END').start, rieng = (cfg.Hoan_Tuan || {})[week] || {};
  loai.forEach(ma => {
    const m = moc(cfg, ma, start); if (!m || !m.bat) return;
    const nguoi = Object.keys(cong).filter(s => cong[s][ma] > 0).map(Number).sort((a, b) => a - b); if (!nguoi.length) return;
    const r = rieng[ma] || {}, gia = tron(Number(r.kim) > 0 ? Number(r.kim) : Number(m.kim)), ten = cfg['Ten_Loai_' + ma] || ma, tong = tron(gia * nguoi.length);
    const coThu = kim.some(k => k.Loai === 'THU' && k.Quy === ma && k.Week_Sheet === week && chay(k) && Number(k.So_Kim) > 0), het = m.khi === 'KHONG_THU' && coThu;
    hoan.push({ ma, ten, kim: gia, goc: Number(m.kim), nguoi: nguoi.length, tong, nguon: m.nguon, khi: m.khi, bo: !!r.bo, coThu: het });
    if (r.bo || het) return;
    const chung = { Week_Sheet: week, Quy: ma, Nguon: 'HOAN', Nguon_Ma: ma, Nguon_Ten: 'Hoàn ' + ten, Ghi_Chu: 'Hoàn ' + ten, Active: true };
    if (m.nguon === 'THU') khoan.push(Object.assign({ _id: 'hoan_' + ma }, chung, { Loai: 'CHI', So_Kim: tong }));
    nguoi.forEach(stt => khoan.push(Object.assign({ _id: 'hoan_' + ma + '_' + stt }, chung, { Loai: 'RIENG', STT: stt, So_Kim: gia }, m.nguon === 'BC' ? { Bang_Chu: true } : {})));
  });
  return { khoan, hoan };
}

/** Thuong chia deu theo loai hoat dong: collection kim chi giu 1 dong Loai 'CHIA' (So_Kim = tong). Nguoi nhan = nguoi co cong loai do trong tuan,
 *  tru Bo (admin bo tick) va them Them (admin tick nguoi khong di), nen bo sung hay go cong thi tu chia lai. Chot luong thi nam trong so dong bang. */
function boChia(kim, cong) {
  if (!kim.some(k => k.Loai === 'CHIA')) return kim;
  const ra = [];
  kim.forEach(k => {
    if (k.Loai !== 'CHIA') return ra.push(k); if (!chay(k)) return;
    const bo = new Set((k.Bo || []).map(Number)), ds = Array.from(new Set(Object.keys(cong).filter(s => cong[s][k.Quy] > 0).map(Number).filter(s => !bo.has(s)).concat((k.Them || []).map(Number)))).sort((a, b) => a - b);
    const { Bo, Them, ...chung } = k; ds.forEach(stt => ra.push(Object.assign({}, chung, { _id: k._id + '_' + stt, Loai: 'RIENG', STT: stt, So_Kim: Number(k.So_Kim) / ds.length, Tu_Chia: true })));
  });
  return ra;
}

/** Luu cai dat hoan kim cua 1 loai hoat dong, ap dung tu tuan dang xem ve sau. q: { guild, week, ma, bat, kim, khi, nguon } */
async function luuHoan(q) {
  const cfg = await dbio.cauHinh(q.guild), ma = String(q.ma || ''), ds = cfg.Danh_Sach_Loai !== undefined ? cfg.Danh_Sach_Loai : require('./luong').MA_LOAI_MAC_DINH;
  if (ds.indexOf(ma) < 0) throw new Error('Không có loại hoạt động này');
  const cu = (cfg.Hoan || {})[ma] || [], tu = q.week ? logic.tuanTuTen(q.week, 'END').start : dauTuanNay(), bat = !!q.bat, kim = bat ? tron(logic.soNhap(q.kim)) : Number((moc(cfg, ma, tu) || {}).kim) || 0;
  if (bat && !(kim > 0 && kim <= 1e5)) throw new Error('Nhập số kim hoàn cho mỗi người');
  const khi = KHI.indexOf(q.khi) >= 0 ? q.khi : KHI[0], nguon = NGUON.indexOf(q.nguon) >= 0 ? q.nguon : NGUON[0];
  // Luu moc moi thi bo so rieng cua dung tuan nay, neu khong so rieng cu se che mat so vua luu
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('cau_hinh').doc('config'), w = q.week || logic.tuanCua(tu, 'END').sheet;
  await ghiTuan(q.guild, w, KHOA, async t => t.set(ref, { Hoan: { [ma]: cu.filter(m => m.tu !== tu).concat({ tu, bat, kim, khi, nguon }).slice(-60) }, Hoan_Tuan: { [w]: { [ma]: { bo: false, kim: 0 } } } }, { merge: true }));
  return { ok: true, ten: cfg['Ten_Loai_' + ma] || ma, kim, bat };
}

/** Doi rieng 1 tuan: bo hoan, hoan lai, hoac so kim khac. q: { guild, week, ma, bo } | { guild, week, ma, kim } */
async function luuHoanTuan(q) {
  if (!/^\d{6}_/.test(String(q.week || ''))) throw new Error('Thiếu tuần');
  const cfg = await dbio.cauHinh(q.guild), ma = String(q.ma || ''), start = logic.tuanTuTen(q.week, 'END').start, m = moc(cfg, ma, start); if (!m || !m.bat) throw new Error('Loại này chưa bật hoàn kim');
  const cu = ((cfg.Hoan_Tuan || {})[q.week] || {})[ma] || {}, moi = { bo: q.bo === undefined ? false : !!q.bo, kim: Number(cu.kim) || 0 };
  if (q.kim !== undefined) { const k = tron(logic.soNhap(q.kim)); if (!(k > 0 && k <= 1e5)) throw new Error('Nhập số kim hoàn cho mỗi người'); moi.kim = k === Number(m.kim) ? 0 : k; }
  const ref = dbio.db().collection('guilds').doc(q.guild).collection('cau_hinh').doc('config');
  await ghiTuan(q.guild, q.week, KHOA, async t => t.set(ref, { Hoan_Tuan: { [q.week]: { [ma]: moi } } }, { merge: true }));
  return { ok: true, ten: cfg['Ten_Loai_' + ma] || ma, bo: moi.bo, kim: moi.kim || Number(m.kim) };
}

/* ----- cac lan thuong nhap tay (moi lan 1 Ma_Lenh) ----- */
async function lanThuong(q) {
  const lenh = String(q.lenh || ''); if (!lenh) throw new Error('Thiếu mã lần thưởng');
  const s = await dbio.db().collection('guilds').doc(q.guild).collection('kim').where('Ma_Lenh', '==', lenh).get();
  const ds = s.docs.filter(d => { const k = d.data(); return (k.Loai === 'RIENG' || k.Loai === 'CHIA') && !k.Nguon && k.Week_Sheet === q.week && k.Active !== false; });
  if (!ds.length) throw new Error('Không tìm thấy lần thưởng này'); return ds;
}
/** Go ca 1 lan thuong. q: { guild, week, lenh } */
async function goThuong(q) {
  const ds = await lanThuong(q); await ghiTuan(q.guild, q.week, KHOA, async t => ds.forEach(d => t.set(d.ref, { Active: false }, { merge: true })));
  return { ok: true, so: ds.length, chia: ds[0].data().Loai === 'CHIA', tong: tron(ds.reduce((a, d) => a + Number(d.data().So_Kim), 0)) };
}
/** Danh dau ca 1 lan thuong la Bang chu tai tro. q: { guild, week, lenh, bat } */
async function thuongBangChu(q) {
  const ds = await lanThuong(q); await ghiTuan(q.guild, q.week, KHOA, async t => ds.forEach(d => t.set(d.ref, { Bang_Chu: !!q.bat }, { merge: true })));
  return { ok: true, so: ds.length, chia: ds[0].data().Loai === 'CHIA', bat: !!q.bat };
}

/* ----- Bang chu ----- */
/** Chi tai khoan chu he thong dat. q: { guild, user, stt } (stt trong: bo vai tro cua user nay) */
async function datBangChu(u, q) {
  if (!u.chu) throw new Error('Chỉ tài khoản chủ mới đặt được Bang chủ');
  const id = String(q.user || '').toLowerCase().trim(), stt = Number(q.stt) || 0, cu = (await dbio.cauHinh(q.guild)).Bang_Chu || null;
  if (!stt) { if (cu && cu.user === id) await dbio.datCauHinh(q.guild, 'Bang_Chu', { user: '', stt: 0, ten: '' }); return { ok: true }; }
  if (!await dbio.layUser(id)) throw new Error('Không tìm thấy tài khoản ' + id);
  const r = (await dbio.layRoster(q.guild)).find(x => Number(x.STT) === stt && x.Status !== 'LEFT'); if (!r) throw new Error('STT ' + stt + ' không có trong bang');
  await dbio.datCauHinh(q.guild, 'Bang_Chu', { user: id, stt, ten: r.Ingame_Canonical || '' });
  return { ok: true, ten: r.Ingame_Canonical || '' };
}
async function dsBangChu() {
  const o = {}; await Promise.all((await dbio.moiBang()).map(async b => { const c = (await dbio.cauHinh(b.id)).Bang_Chu; if (c && c.user) o[b.id] = { user: c.user, stt: Number(c.stt), ten: c.ten || '' }; }));
  return o;
}
/** Phan cua Bang chu trong 1 tuan. P: payroll. Tien da ung duoc hoan tu thu cua bang, tien tai tro thi khong hoan. */
function phanBangChu(cfg, u, P) {
  const c = cfg.Bang_Chu; if (!c || !c.user || c.user !== u.id || !P.on) return null;
  const kim = (P.kim || []).filter(k => k.Active !== false && k.Bang_Chu), ten = ma => (P.dsLoai.find(l => l.ma === ma) || {}).ten || '', r = P.rows.find(x => Number(x.stt) === Number(c.stt));
  const ung = kim.filter(k => k.Loai === 'CHI').map(k => { const g = String(k.Ghi_Chu || 'chi').trim(); return { ten: ('Hoàn ' + g.charAt(0).toLowerCase() + g.slice(1) + ' ' + (k.Muc ? (k.Muc === 'KHAC' ? '' : k.Muc_Ten) : ten(k.Quy))).trim(), kim: Number(k.So_Kim) }; });
  const taiTro = tron(kim.filter(k => k.Loai === 'RIENG').reduce((a, k) => a + Number(k.So_Kim), 0)), luong = r ? r.tongKim : 0;
  return { stt: Number(c.stt), ung, luong, taiTro, nhan: tron(ung.reduce((a, x) => a + x.kim, 0) + luong - taiTro) };
}

/** Cai dat dang ap dung cua moi loai trong 1 tuan, de man Thuong mo ra sua */
function caiHoan(cfg, start) { const o = {}; Object.keys(cfg.Hoan || {}).forEach(ma => { const m = moc(cfg, ma, start); if (m) o[ma] = { bat: !!m.bat, kim: Number(m.kim), khi: m.khi, nguon: m.nguon }; }); return o; }

module.exports = { moc, caiHoan, tinhHoan, boChia, luuHoan, luuHoanTuan, goThuong, thuongBangChu, datBangChu, dsBangChu, phanBangChu };
