// Nhan dien 1 dong Discord la ai, them tren logic.doiSoatCapDoi: dong nao co chu cung phai co ket qua, khong bo qua trong im lang.
//  status OK, hoi ''        : chac chan, tu cong
//  status OK, hoi CHUNG     : dung STT/ten, khac Zalo (2 nguoi chung acc, hoac doi ten Zalo, hoac danh ho). Da cong, chi hoi lai
//  status OK, hoi DOI_TEN   : dung STT va Zalo, ten ingame la. Da cong, chi hoi lai
//  status NEED_REVIEW, loai : NGUOI_CU | STT_CU | DOI_STT | HAI (STT/Zalo cua nguoi nay, ten cua nguoi kia) | TRUNG_TEN | TRUNG_ZALO | DOI_TEN | GAN | LA
// Ham thuan, khong doc ghi gi. nguoi: danh sach thanh vien ca bang (ke ca nguoi da roi).
'use strict';
const L = require('./logic_thuan');

const phan = s => { const g = String(s || '').replace(/\([^)]*\)/g, ' '); return [g].concat(g.split('/')).map(L.khoa).filter((k, i, a) => k.length >= 2 && a.indexOf(k) === i); };
const tu = s => String(s || '').split(/\s+/).map(L.khoa).filter(String);
/** Ten Zalo nay co phai cua nguoi r khong: trung, goi tat ("Cat" / "Hoang Cat"), dao thu tu, hoac doc sai 1-2 chu */
function hopZalo(z, r) {
  const k = phan(z), t = tu(z), kz = L.khoa(z); if (!k.length) return false;
  if (k.some(x => r.zl.indexOf(x) >= 0)) return true;
  if (kz.length >= 3 && r.zt.some(w => w.length && ((w.length > 1 && t.every(x => w.indexOf(x) >= 0)) || (w.join('').length >= 3 && w.every(x => t.indexOf(x) >= 0))))) return true;
  return r.zl.some(x => (Math.min(x.length, kz.length) >= 4 && (x.indexOf(kz) >= 0 || kz.indexOf(x) >= 0)) || L.giong(kz, x) >= 0.75);
}
const dungTen = (t, r) => phan(t).some(x => r.ds.indexOf(x) >= 0), dungZalo = (z, r) => phan(z).some(x => x.length >= 3 && r.zl.indexOf(x) >= 0);
const chuanBi = nguoi => L.chuanBiRoster(nguoi);

function nhanDien(raw, idx) {
  const d = L.tachDong(raw), b = L.doiSoatCapDoi(raw, idx), so = d.stt;
  const co = x => Object.assign({ raw: String(raw), hoi: '', loai: '', ung: [], cu: '', ten: d.ingame, zalo: d.zalo, so, method: b ? b.method : 'LA', conf: b ? b.conf : 0, reason: b ? b.reason : '' }, x);
  if (b && b.status === 'OK') {
    const r = idx.find(x => x.stt === b.stt), ok = x => co(Object.assign({ status: 'OK', stt: b.stt }, x));
    if (b.method === 'DA_NHO' || d.cut) return ok();
    if (b.method === 'STT+ZALO') { // ten ingame la
      const xuoi = hopZalo(d.zalo, r), ten = xuoi ? d.ingame : d.zalo, zalo = xuoi ? d.zalo : d.ingame, cung = idx.filter(x => x.active && x !== r && dungZalo(zalo, x));
      if (cung.length) return co({ status: 'NEED_REVIEW', stt: '', loai: 'TRUNG_ZALO', ung: [r.stt].concat(cung.map(x => x.stt)).slice(0, 4), ten, zalo, reason: 'Tên ingame lạ, nhiều người cùng tên Zalo' });
      return ok({ hoi: 'DOI_TEN', ten, zalo });
    }
    const xuoi = dungTen(d.ingame, r), z = xuoi ? d.zalo : d.ingame;
    if ((xuoi || dungTen(d.zalo, r)) && z && r.zl.length && !hopZalo(z, r) && !dungTen(z, r) && L.khoa(z).length >= 2) return ok({ hoi: 'CHUNG', ten: xuoi ? d.ingame : d.zalo, zalo: z });
    return ok();
  }
  if (!b && !/[^\d\s\p{P}]/u.test(d.raw)) return null; // chi co so, gio, dau cau: chu rac tren anh
  const on = idx.filter(r => r.active), roi = idx.filter(r => !r.active), me = so == null ? null : idx.find(r => r.stt === so), chu = me && me.active ? me : null;
  const huong = d.zalo ? [[d.ingame, d.zalo], [d.zalo, d.ingame]] : [[d.ingame, '']], xem = (loai, ung, x, reason) => co(Object.assign({ status: 'NEED_REVIEW', stt: '', loai, ung: ung.map(r => r.stt).slice(0, 4), reason }, x));
  if (!d.cut) {
    for (const [ten, zalo] of huong) {
      const c = on.filter(r => dungTen(ten, r));
      if (c.length > 1) return xem('TRUNG_TEN', c, { ten, zalo }, 'Nhiều người trùng tên: STT ' + c.map(r => r.stt).join(', '));
      if (c.length === 1 && so != null && c[0].stt !== so) return chu && zalo && hopZalo(zalo, chu) ? xem('HAI', [chu, c[0]], { ten, zalo }, 'STT ' + so + ' nhưng tên là của STT ' + c[0].stt) : xem('DOI_STT', [c[0]], { ten, zalo }, 'Đúng tên nhưng khác STT');
    }
    const cu = (r, x) => xem(chu ? 'STT_CU' : 'NGUOI_CU', chu ? [chu] : [], Object.assign({ cu: r.stt }, x), 'Giống một người đã rời bang');
    const moiNhat = a => a[a.length - 1]; // so luu tru cao nhat = roi gan day nhat
    for (const [ten, zalo] of huong) { const c = roi.filter(r => dungTen(ten, r)); if (c.length) return cu(c.find(r => zalo && hopZalo(zalo, r)) || (me && !me.active && c.indexOf(me) >= 0 ? me : moiNhat(c)), { ten, zalo }); }
    for (const [ten, zalo] of huong) { const c = on.filter(r => dungZalo(zalo, r)); if (c.length) return xem('TRUNG_ZALO', c, { ten, zalo }, 'Trùng tên Zalo, tên ingame lạ'); }
    for (const [ten, zalo] of huong) { const c = roi.filter(r => dungZalo(zalo, r)); if (c.length) return cu(me && c.indexOf(me) >= 0 ? me : moiNhat(c), { ten, zalo }); }
  }
  const gan = b && b.suggest ? on.find(r => r.stt === Number(b.suggest)) : null;
  if (gan) return xem('GAN', [gan], {}, b.reason);
  if (chu && d.ingame && !d.zalo && !d.cut) return xem('DOI_TEN', [chu], {}, 'Đúng STT, tên ingame lạ, không ghi Zalo');
  return xem('LA', chu ? [chu] : [], {}, (b && b.reason) || 'Không ai có tên gần giống');
}

module.exports = { nhanDien, chuanBi, hopZalo, dungTen, dungZalo };
