// Man hinh Kiem tra ten: gom cac dong can hoi trong tuan thanh tung cau hoi, va thuc hien cau tra loi cua thu ky.
// Cung 1 dong o nhieu buoi chi hoi 1 lan. Tra loi xong thi sua danh sach bang (neu can), cong cong, nho cach viet, roi tu nhan not cac dong khac da ro.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const nd = require('./nhan_dien');
const nho = require('./nho_dem');

const nguoiRa = r => (r ? { stt: Number(r.STT), ten: r.Ingame_Canonical || '', zalo: r.Zalo_Name || '', so: Number(r.STT_Cu) || Number(r.STT), roi: r.Status === 'LEFT' ? String(r.Roi_Luc || '').slice(0, 10) : '' } : null);

/** rows: dong cham_cong OK + NEED_REVIEW cua tuan. Tra ve { can: [cau hoi chua cong], doi: [cau hoi da cong] } */
function dsKiem(rows, roster) {
  const R = rows.filter(r => r.Status === 'NEED_REVIEW' || r.Hoi); if (!R.length) return { can: [], doi: [] };
  const idx = nd.chuanBi(roster), theo = {}, nhom = new Map(), nho = {}; roster.forEach(r => { theo[r.STT] = r; });
  R.forEach(r => {
    const raw = String(r.Raw_Text || ''), x = nho[raw] || (nho[raw] = nd.nhanDien(raw, idx) || { status: 'NEED_REVIEW', loai: 'LA', ung: [], ten: raw, zalo: '', so: null }), ok = r.Status === 'OK';
    if (ok && !(x.status === 'OK' && x.hoi && x.stt === Number(r.STT))) return; // danh sach da sua, khong con gi de hoi
    let loai = x.loai, ung = x.ung; if (x.status === 'OK') { loai = ok ? x.hoi : 'GAN'; ung = [x.stt]; } if (r.Khong_Phai) { loai = 'LA'; ung = []; }
    const k = (ok ? 'D|' : 'C|') + loai + '|' + (logic.khoa(raw) || raw); let n = nhom.get(k);
    if (!n) nhom.set(k, n = { ok, loai, raw, logs: [], buoi: [], ung: ung.map(s => nguoiRa(theo[s])).filter(Boolean), cu: loai === 'LA' ? null : nguoiRa(theo[x.cu]), chu: x.so != null && theo[x.so] ? nguoiRa(theo[x.so]) : null, ten: x.ten, zalo: x.zalo, so: x.so });
    n.logs.push(r._id); n.buoi.push({ e: r.Event_ID, d: r.Date });
  });
  const ds = Array.from(nhom.values()); return { can: ds.filter(n => !n.ok), doi: ds.filter(n => n.ok) };
}

const cot = g => dbio.db().collection('guilds').doc(g).collection('cham_cong');
/** Sau khi danh sach doi: cac dong cho duyet khac trong tuan nay da ro la ai thi cong luon */
async function tuNhan(g, tuan, by) {
  const { ganCong } = require('./cham_cong'), roster = await dbio.layRoster(g), idx = nd.chuanBi(roster), ngay = new Set(); let n = 0;
  for (const w of tuan) for (const d of (await cot(g).where('Week_Sheet', '==', w).where('Status', '==', 'NEED_REVIEW').get()).docs) {
    const v = d.data(); if (v.Khong_Phai) continue; const x = nd.nhanDien(v.Raw_Text || '', idx);
    if (x && x.status === 'OK' && !x.hoi) { try { await ganCong(g, d.ref, x.stt, by, 'TU_NHAN'); n++; ngay.add(v.Date); } catch (e) { /* vua co nguoi khac duyet */ } }
  }
  if (n) await nho.tang(g, ['cham', 'khac'].concat(Array.from(ngay, d => 'cham_' + d))); // dong vua them luc dang duyet co the nam o ngay chua bao truoc
  return n;
}

/** q: { guild, logs: [id], viec, stt?, cu?, ingame?, zalo?, heSo? }
 * viec: LA (la nguoi stt, chi ghi khac) | DOI_TEN (la nguoi stt, doi sang ten moi) | DOI_HET (doi ca ten va Zalo) | CHUNG | DOI_ZALO | HO | KHONG_PHAI | QUAY_LAI (nguoi cu) | DOI_STT | MOI | BO */
async function chonTen(q, by) {
  const { ganCong, duyetThem } = require('./cham_cong'), members = require('./members'), { ghiTuan } = require('./khoa_tuan'), g = q.guild;
  const ids = Array.from(new Set((Array.isArray(q.logs) ? q.logs : []).map(String))).filter(s => /^[\w-]{1,60}$/.test(s)).slice(0, 60); if (!ids.length) throw new Error('Chưa chọn dòng nào');
  const D = (await Promise.all(ids.map(i => cot(g).doc(i).get()))).filter(s => s.exists && (s.data().Status === 'NEED_REVIEW' || (s.data().Status === 'OK' && s.data().Hoi))); if (!D.length) throw new Error('Dòng này đã được xử lý rồi');
  const tuan = Array.from(new Set(D.map(s => logic.tuanCua(s.data().Date, 'END').sheet))), loi = 'Tuần này đã chốt lương, không thể sửa công'; await ghiTuan(g, tuan, loi, async () => {});
  const raw = String(D[0].data().Raw_Text || ''), roster = await dbio.layRoster(g), idx = nd.chuanBi(roster), x = nd.nhanDien(raw, idx) || { ten: raw, zalo: '', so: null }, tim = s => roster.find(r => Number(r.STT) === Number(s));
  let stt = q.stt == null || q.stt === '' ? null : Number(q.stt), nk = '', doi = false, bao = ''; const v = q.viec, r = stt == null ? null : tim(stt);
  if (['LA', 'DOI_TEN', 'DOI_HET', 'CHUNG', 'DOI_ZALO', 'DOI_STT'].indexOf(v) >= 0 && (!r || r.Status === 'LEFT')) throw new Error('Không có STT ' + q.stt + ' trong bang');
  const ten = r ? 'STT ' + stt + ' ' + r.Ingame_Canonical : '', cong = async s => { for (const d of D) if (d.data().Status === 'NEED_REVIEW') await ganCong(g, d.ref, s, by, 'TAY_DUYET'); }, het = () => ghiTuan(g, tuan, loi, async t => { D.forEach(d => { if (d.data().Status === 'OK') t.update(d.ref, { Hoi: '' }); }); });
  if (v === 'BO') { await cong(null); return { ok: true, _nk: 'Bỏ dòng "' + raw.slice(0, 60) + '"', bao: 'Đã bỏ dòng này' }; }
  if (v === 'HO') { await het(); return { ok: true, _nk: 'Ghi nhận đánh hộ: "' + raw.slice(0, 60) + '"', bao: 'Đã ghi nhận đánh hộ' }; }
  if (v === 'KHONG_PHAI') {
    await ghiTuan(g, tuan, loi, async t => { D.forEach(d => { if (d.data().Status === 'OK') t.update(d.ref, { Status: 'NEED_REVIEW', STT: '', Hoi: '', Khong_Phai: true, Reason: 'Thư ký báo không phải người này' }); }); });
    return { ok: true, _nk: 'Bỏ công nhận nhầm "' + raw.slice(0, 60) + '"', bao: 'Đã gỡ công, chọn đúng người ở mục Cần bạn chọn' };
  }
  if (v === 'LA') {
    const cu = String(r.Aliases || '').split('|').filter(Boolean), dong = raw.replace(/\|/g, '-'), k = nd.nhanDien(raw, idx);
    if (!(k && k.status === 'OK' && k.stt === stt)) { // nho cach viet nay; neu truoc do da nho cho nguoi khac thi bo ben kia
      for (const o of roster) if (o !== r && String(o.Aliases || '').split('|').some(a => a && logic.khoa(a) === logic.khoa(dong))) { await dbio.suaThanhVien(g, o.STT, { Aliases: String(o.Aliases).split('|').filter(a => logic.khoa(a) !== logic.khoa(dong)).join('|') }); doi = true; }
      if (logic.khoa(dong)) { await dbio.suaThanhVien(g, stt, { Aliases: cu.concat(dong).join('|') }); doi = true; }
    }
    bao = 'Đã cộng công cho ' + r.Ingame_Canonical; nk = 'Nhận "' + raw.slice(0, 60) + '" là ' + ten;
  } else if (v === 'DOI_TEN') {
    const moi = String(x.ten || '').trim(); if (!moi) throw new Error('Dòng này không có tên ingame mới');
    await members.suaTV({ guild: g, stt, ingame: moi }); doi = true; bao = 'Đã đổi tên thành ' + moi; nk = 'Đổi tên ' + ten + ' thành ' + moi;
  } else if (v === 'DOI_HET') {
    const moi = String(x.ten || '').trim(), z = String(x.zalo || '').trim(); if (!moi || !z) throw new Error('Dòng này thiếu tên ingame hoặc tên Zalo');
    await members.suaTV({ guild: g, stt, ingame: moi, zalo: z }); doi = true; bao = 'Đã đổi thành ' + moi + ', Zalo ' + z; nk = 'Đổi ' + ten + ' thành ' + moi + ', Zalo ' + z;
  } else if (v === 'CHUNG' || v === 'DOI_ZALO') {
    const z = String(x.zalo || '').trim(); if (!z) throw new Error('Dòng này không có tên Zalo');
    const cu = String(r.Zalo_Name || '').split('/').map(s => s.trim()).filter(Boolean); if (v === 'CHUNG' && cu.length > 3) throw new Error('Acc này đã có 4 tên Zalo, vào Sửa để bỏ bớt');
    const zl = v === 'CHUNG' ? cu.concat(cu.some(s => logic.khoa(s) === logic.khoa(z)) ? [] : z).join(' / ') : z; await members.suaTV({ guild: g, stt, zalo: zl }); doi = true;
    bao = v === 'CHUNG' ? 'Đã ghi chung acc: ' + zl : 'Đã đổi Zalo thành ' + z; nk = (v === 'CHUNG' ? 'Ghi chung acc ' + ten + ': ' : 'Đổi Zalo ' + ten + ' thành ') + zl;
  } else if (v === 'DOI_STT') {
    if (!Number.isInteger(x.so) || x.so < 1) throw new Error('Dòng này không có STT'); const chu = tim(x.so);
    await members.suaTV({ guild: g, stt, sttMoi: x.so, doiCho: true }); doi = true; nk = 'Đổi ' + ten + ' sang STT ' + x.so + (chu ? ', đổi chỗ với ' + chu.Ingame_Canonical : ''); stt = x.so; bao = r.Ingame_Canonical + ' giờ là STT ' + stt;
  } else if (v === 'QUAY_LAI') {
    const c = tim(q.cu); if (!c || c.Status !== 'LEFT') throw new Error('Người này không còn trong danh sách đã rời bang');
    const k = idx.find(o => o.stt === Number(c.STT)), p = { guild: g, stt: Number(c.STT), roiBang: false };
    if (Number.isInteger(x.so) && x.so >= 1 && x.so <= 1000 && !tim(x.so)) stt = x.so;
    else if (Number(c.STT) <= 1000) stt = Number(c.STT);
    else stt = (await require('./form_moi').sttTrong(g)).find(s => !tim(s)) || roster.reduce((a, o) => Math.max(a, Number(o.STT) > 1000 ? 0 : Number(o.STT)), 0) + 1;
    if (x.ten && !nd.dungTen(x.ten, k)) p.ingame = x.ten; else if (roster.some(o => o !== c && o.Status !== 'LEFT' && logic.khoaDau(o.Ingame_Canonical) === logic.khoaDau(c.Ingame_Canonical))) throw new Error('Tên ' + c.Ingame_Canonical + ' đang có người khác trong bang dùng');
    if (x.zalo && !nd.hopZalo(x.zalo, k)) p.zalo = x.zalo;
    if (stt !== p.stt) p.sttMoi = stt; await members.suaTV(p); await dbio.suaThanhVien(g, stt, { STT_Cu: '' }); await members.sinhMa(g, stt);
    doi = true; const t = p.ingame || c.Ingame_Canonical; bao = t + ' đã vào lại, STT ' + stt; nk = 'Người cũ quay lại: ' + c.Ingame_Canonical + (p.ingame ? ', nay là ' + t : '') + ', STT ' + stt;
  } else if (v === 'MOI') {
    const cho = D.find(d => d.data().Status === 'NEED_REVIEW'); if (!cho) throw new Error('Dòng này đã được xử lý rồi');
    const k = await duyetThem({ guild: g, logId: cho.id, stt: stt == null ? undefined : stt, ingame: q.ingame, zalo: q.zalo, heSo: q.heSo }, by); D.splice(D.indexOf(cho), 1);
    stt = k.stt; doi = true; bao = 'Đã thêm STT ' + k.stt + ' ' + k.ingame; nk = 'Thêm STT ' + k.stt + ' ' + k.ingame + ' từ danh sách chấm công';
  } else throw new Error('Lựa chọn không hợp lệ');
  await cong(stt); await het(); const them = doi ? await tuNhan(g, tuan, by) : 0;
  return { ok: true, stt, bao: bao + (them ? ', nhận thêm ' + them + ' dòng khác' : ''), _nk: nk };
}

module.exports = { dsKiem, chonTen, nguoiRa };
