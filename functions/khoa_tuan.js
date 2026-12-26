// Khoa tuan luong. Moi lenh ghi cong / kim cua 1 tuan di qua ghiTuan(): doc trang thai khoa va ghi trong CUNG 1 giao dich,
// nen khong co khoan nao bao "da luu" ma lai nam ngoai so vua chot. Chot luong dat co Dang_Chot truoc khi tinh, tinh xong moi LOCKED.
'use strict';
const dbio = require('./db');

const HAN = 9e4; // co Dang_Chot het tac dung sau 90 giay, de may chu hong giua chung khong lam ket tuan
const ref = (g, week) => dbio.db().collection('guilds').doc(g).collection('tuan_chot').doc(String(week));
const dangChot = d => !!(d && d.Status !== 'LOCKED' && d.Dang_Chot && Date.now() - Date.parse(d.Dang_Chot) < HAN);

/** fn(t): doc bang t.get truoc, ghi bang t.set / t.update sau. Co the chay lai neu dung nhau, nen fn khong duoc doi bien ben ngoai kieu cong don. */
function ghiTuan(g, weeks, loi, fn) {
  const ds = Array.from(new Set([].concat(weeks)));
  return dbio.db().runTransaction(async t => {
    for (const w of ds) {
      const s = await t.get(ref(g, w)), d = s.exists ? s.data() : null;
      if (d && d.Status === 'LOCKED') throw new Error(loi || 'Tuần đã chốt lương, không sửa được');
      if (dangChot(d)) throw new Error('Đang chốt lương tuần này, thử lại sau ít giây');
    }
    return fn(t);
  });
}

/** Giu cho de chot. Tra ve 'LOCKED' | 'DANG_CHOT' | '' (giu duoc) */
function giuCho(g, week) {
  return dbio.db().runTransaction(async t => {
    const s = await t.get(ref(g, week)), d = s.exists ? s.data() : null;
    if (d && d.Status === 'LOCKED') return 'LOCKED';
    if (dangChot(d)) return 'DANG_CHOT';
    t.set(ref(g, week), { Dang_Chot: new Date().toISOString() }, { merge: true });
    return '';
  });
}
const nhaCho = (g, week) => ref(g, week).set({ Dang_Chot: null }, { merge: true });

module.exports = { ghiTuan, giuCho, nhaCho };
