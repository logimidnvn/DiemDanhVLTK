// Port cua cac ham quan ly danh sach thanh vien + vai tro (section "Danh sach thanh vien theo bang" va "Mã kích hoạt") trong Code.gs.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const { tienPhat } = require('./dau_gia');
const { layKimTuan } = require('./luong');
const nd = require('./nhan_dien');

/** Moi ma kich hoat dang co o moi bang. Bang khac cung doc qua bo nho, nen cap 1 ma khong phai doc lai het danh sach */
async function maDaDung(guildId) {
  const bang = new Set((await dbio.moiBang()).map(b => b.id).concat(String(guildId))), used = new Set();
  (await Promise.all(Array.from(bang, g => dbio.layRoster(g)))).forEach(R => R.forEach(r => { if (r.Activation_Code) used.add(r.Activation_Code); }));
  return used;
}

/** Sinh ma kich hoat cho nguoi chua co, hoac dang cam ma sai cu phap cu (truoc khi bo doan "bang" cho gon),
 * trong 1 bang (hoac 1 stt neu truyen vao + reset). Ma khong trung giua moi bang.
 * Ma dang: stt_teningame_tenzalo_XXX (xem logic.taoMa). Khong truyen stt -> cap/lam moi cho TAT CA ai dang
 * thieu ma hoac dang cam ma cu phap cu trong bang (khong dong ma dang dung dung cu phap moi). */
async function sinhMa(guildId, stt, reset) {
  const used = await maDaDung(guildId);

  const roster = await dbio.layRoster(guildId);
  const out = [];
  for (const r of roster.filter(r => r.Status !== 'LEFT' && (stt ? Number(r.STT) === Number(stt) : true))) {
    const hopLe = r.Activation_Code && logic.RE_MA.test(r.Activation_Code);
    if (hopLe && !(stt && reset)) continue;
    const c = logic.taoMa(r.STT, r.Ingame_Canonical, r.Zalo_Name, guildId, used);
    await dbio.suaThanhVien(guildId, r.STT, { Activation_Code: c, Zalo_User_ID: '', Zalo_Chat_ID: '', Activated_At: '' });
    out.push({ stt: r.STT, code: c });
  }
  return out;
}

/** Danh sach thanh vien de hien thi. Co truyen q.week -> ghep them kim (tongKim tuan do) + daPhat (theo STT),
 * dung cho man hinh Phat luong (port cua dsThanhVien cu, ban day du co doc tien luong tuan).
 * Tu bo sung/lam moi ma kich hoat moi lan xem danh sach: ai con thieu ma (vd danh sach cu duoc migrate sang
 * Firestore ma chua tung qua themTV/napDanhSach nen chua co Activation_Code), hoac dang cam ma theo cu phap
 * cu (co doan "bang" o giua, truoc khi bo di cho gon) deu duoc cap lai mã moi tu dong - khong anh huong ai
 * dang dung dung ma theo cu phap moi. */
async function dsThanhVien(guildId, week, coTra) {
  let roster = await dbio.layRoster(guildId);
  if (roster.some(r => r.Status !== 'LEFT' && !(r.Activation_Code && logic.RE_MA.test(r.Activation_Code)))) {
    roster = await nho.ngoai(async () => { await nho.ghi([guildId], ['khac'], () => sinhMa(guildId)); return dbio.layRoster(guildId); }); // lenh xem nhung co ghi ma moi
  }
  const list = roster.sort((a, b) => a.STT - b.STT).map(r => ({
    stt: Number(r.STT), ingame: r.Ingame_Canonical, zalo: r.Zalo_Name, phai: r.Phai, vaiTro: r.Vai_Tro, heSo: r.He_So, cap: r.Cap, lucTay: r.Luc_Tay || '', ...(r.Form_Luc ? { formLuc: r.Form_Luc, ...(coTra && r.Tra_Form ? { tra: r.Tra_Form } : {}) } : {}),
    aliases: r.Aliases, roiBang: r.Status === 'LEFT', ...(r.Status === 'LEFT' ? { roiLuc: r.Roi_Luc || '', sttCu: Number(r.STT_Cu) || Number(r.STT) } : {}), daKetNoiZalo: !!r.Zalo_Chat_ID, vaoLuc: r.Vao_Luc || '', ma: r.Activation_Code || ''
  }));
  const on = list.filter(x => !x.roiBang);
  const ketQua = { ok: true, list, tong: { thanhVien: on.length, ketNoi: on.filter(x => x.daKetNoiZalo).length } };
  if (!week) return ketQua;

  const chot = await dbio.layTuanChot(guildId, week);
  const daChot = !!(chot && chot.Status === 'LOCKED');
  const phatMap = (chot && chot.Da_Phat_STT) || {};
  const kimTheoStt = {};
  if (daChot && chot.payroll && chot.payroll.rows) chot.payroll.rows.forEach(r => { kimTheoStt[r.stt] = r.tongKim; });
  list.forEach(x => { x.kim = kimTheoStt[x.stt] || 0; x.daPhat = !!phatMap[x.stt]; });
  if (daChot && chot.payroll && chot.payroll.on) ketQua.tien = tienPhat(await layKimTuan(guildId, week), chot.payroll.tong.canPhat, chot.payroll);
  return Object.assign(ketQua, { week, daChot });
}

/** q.list: [{stt?, ingame, zalo?, phai?, vaiTro?, heSo?}] hoac q.text dan nhieu dong. xacNhan=false chi xem truoc. */
async function themTV(q) {
  const roster = await dbio.layRoster(q.guild);
  const so = {}, ten = {};
  const roi = {}; roster.forEach(r => { if (r.Status === 'LEFT') roi[r.STT] = r; else so[r.STT] = 1; if (r.Status !== 'LEFT') ten[logic.khoaDau(r.Ingame_Canonical)] = r.STT; });
  let ke = soMoi(roster) - 1; const sau = () => { ke++; while (so[ke] || roi[ke] || (ke > 100 && ke <= 120)) ke++; return ke; };
  const loi = [], moi = [];
  const vao = q.list || String(q.text || '').split(/\r?\n/).filter(l => l.trim()).map(l => { const d = logic.tachDong(l); return { stt: d.stt, ingame: d.ingame, zalo: d.zalo, phai: d.phai, cut: d.cut }; });
  vao.forEach((v, i) => {
    const nhan = 'Dòng ' + (i + 1) + ' (' + (v.ingame || 'trống') + '): ', name = String(v.ingame || '').trim(), kt = logic.khoaDau(name);
    if (!name) return loi.push(nhan + 'thiếu tên ingame');
    if (v.cut) return loi.push(nhan + 'tên bị cắt "..."');
    const stt = v.stt ? Number(v.stt) : sau();
    if (!Number.isInteger(stt) || stt < 1 || stt > 9999) return loi.push(nhan + 'STT không hợp lệ');
    if (so[stt]) return loi.push(nhan + 'STT ' + stt + ' đã có');
    if (ten[kt]) return loi.push(nhan + 'tên đã có ở STT ' + ten[kt]);
    if (roi[stt] && logic.khoaDau(roi[stt].Ingame_Canonical) === kt) return loi.push(nhan + 'người này đã rời bang. Mở mục Rời bang, bấm Cho vào lại để giữ công và lương cũ');
    so[stt] = 1; ten[kt] = stt;
    moi.push({ STT: stt, Discord_Raw: [stt, name].concat(v.zalo || []).join(' - '), Ingame_Canonical: name, Zalo_Name: v.zalo || '', Phai: v.phai || '', Cap: v.cap ? String(v.cap).trim() : '', Vai_Tro: v.vaiTro || '', He_So: v.heSo ? logic.heSoHopLe(v.heSo) : '', Status: 'ACTIVE', Vao_Luc: new Date().toISOString() });
  });
  const xem = moi.map(m => ({ stt: m.STT, ingame: m.Ingame_Canonical, zalo: m.Zalo_Name }));
  if (loi.length || !moi.length || q.xacNhan === false) return { ok: !loi.length && moi.length > 0, xemTruoc: true, loi, list: xem };
  for (const m of moi) { // so cua nguoi da roi bang: nguoi cu cung cong, luong chuyen sang so luu tru truoc
    const stt = m.STT; delete m.STT; if (roi[stt]) await dbio.thayNguoi(q.guild, stt, await dbio.layRoster(q.guild), roi[stt], m); else await dbio.ghiThanhVien(q.guild, stt, m);
  }
  const ma = await sinhMa(q.guild);
  return { ok: true, list: xem, codes: ma };
}

/** Nap danh sach tu file da doc san (Excel/PDF/anh): q.list=[{stt,ingame,zalo,heSo?,phai?,cap?}].
 * STT da co thi ghi de (cot trong trong file thi giu nguyen du lieu cu); STT chua co thi them moi;
 * neu 1 nguoi dang co trong bang nhung doi sang STT khac trong file (vi du nguoi khac roi bang lam don so) thi doi STT theo, giu nguyen cong/luong da cham truoc do. */
async function napDanhSach(q) {
  const roster = await dbio.layRoster(q.guild);
  const bySTT = {}; roster.forEach(r => { bySTT[Number(r.STT)] = r; });
  const tenDaDung = {}; roster.forEach(r => { if (r.Status !== 'LEFT') tenDaDung[logic.khoaDau(r.Ingame_Canonical)] = Number(r.STT); });
  const dangNhuong = {};
  (q.list || []).forEach(v => { const name = String(v.ingame || '').trim(), stt = Number(v.stt); if (!name || !Number.isInteger(stt)) return;
    const sttCu = tenDaDung[logic.khoaDau(name)]; if (sttCu != null && sttCu !== stt && !bySTT[stt]) dangNhuong[sttCu] = true; });

  const loi = [], capNhat = [], moi = [], doiStt = [], sttDung = {}, thay = [], quayLai = [], daVe = new Set();
  const idx = nd.chuanBi(roster), cua = s => idx.find(x => x.stt === Number(s)), gan = (a, b) => logic.giong(logic.khoa(a), logic.khoa(b)) >= 0.75;
  /** Nguoi da roi bang trung ten ingame, hoac trung ten Zalo khong ai dang dung */
  const nguoiCu = (name, zl) => { const roi = idx.filter(x => !x.active && !daVe.has(x.stt)), a = roi.filter(x => nd.dungTen(name, x)), b = zl && !idx.some(x => x.active && nd.dungZalo(zl, x)) ? roi.filter(x => nd.dungZalo(zl, x)) : [], c = a.find(x => b.indexOf(x) >= 0) || a[a.length - 1] || b[b.length - 1]; return c ? bySTT[c.stt] : null; };
  const moiVao = (stt, name, v, heSo, phai, capDo) => ({ STT: stt, Discord_Raw: [stt, name].concat(v.zalo || []).join(' - '), Ingame_Canonical: name, Zalo_Name: v.zalo || '', He_So: heSo, Phai: phai, Cap: capDo, Status: 'ACTIVE', Vao_Luc: new Date().toISOString() });
  (q.list || []).forEach((v, i) => {
    const nhan = 'Dòng ' + (i + 1) + ' (' + (v.ingame || 'trống') + '): ', name = String(v.ingame || '').trim();
    if (!name) return loi.push(nhan + 'thiếu tên ingame');
    const stt = Number(v.stt);
    if (!Number.isInteger(stt) || stt < 1 || stt > 9999) return loi.push(nhan + 'STT không hợp lệ');
    if (sttDung[stt]) return loi.push(nhan + 'STT ' + stt + ' bị lặp trong file'); sttDung[stt] = 1;
    let heSo; try { heSo = v.heSo ? logic.heSoHopLe(v.heSo) : ''; } catch (e) { return loi.push(nhan + 'hệ số không hợp lệ'); }
    const phai = String(v.phai || '').trim(), capDo = String(v.cap || '').trim();
    const cu = bySTT[stt];
    if (cu && dangNhuong[stt]) return loi.push(nhan + 'số ' + stt + ' vừa có người khác nhường lại trong file này, cần nạp lại lần 2 để xử lý tiếp');
    const cungTen = cu && (nd.dungTen(name, cua(stt)) || gan(name, cu.Ingame_Canonical)), cungZalo = cu && !!v.zalo && !!cu.Zalo_Name && nd.hopZalo(v.zalo, cua(stt));
    if (cu && !cungTen && !cungZalo && cu.Ingame_Canonical && (cu.Status === 'LEFT' || (v.zalo && cu.Zalo_Name)) && tenDaDung[logic.khoaDau(name)] == null) { // khac ca ten lan Zalo: so nay da sang nguoi khac
      thay.push({ stt, cuTen: cu.Ingame_Canonical, moi: moiVao(stt, name, v, heSo, phai, capDo) }); tenDaDung[logic.khoaDau(name)] = stt;
    } else if (cu && cu.Status === 'LEFT') { quayLai.push({ stt, cu: stt, tenCu: cu.Ingame_Canonical, ingame: name, zalo: v.zalo || cu.Zalo_Name || '', heSo: heSo !== '' ? heSo : cu.He_So, phai: phai || cu.Phai || '', cap: capDo || cu.Cap || '' }); daVe.add(stt); tenDaDung[logic.khoaDau(name)] = stt;
    } else if (cu) {
      capNhat.push({ cungZalo, stt, ingameCu: cu.Ingame_Canonical, ingame: name, zalo: v.zalo || cu.Zalo_Name || '', heSo: heSo !== '' ? heSo : cu.He_So, phai: phai || cu.Phai || '', cap: capDo || cu.Cap || '' });
    } else {
      const sttCu = tenDaDung[logic.khoaDau(name)];
      if (sttCu != null && sttCu !== stt) {
        const r0 = bySTT[sttCu];
        doiStt.push({ sttCu, sttMoi: stt, ingame: name, zalo: v.zalo || r0.Zalo_Name || '', heSo: heSo !== '' ? heSo : r0.He_So, phai: phai || r0.Phai || '', cap: capDo || r0.Cap || '' });
      } else if (sttCu != null) { return loi.push(nhan + 'tên đã có ở STT ' + sttCu); }
      else {
        const r0 = nguoiCu(name, v.zalo);
        if (r0) { quayLai.push({ stt, cu: Number(r0.STT), tenCu: r0.Ingame_Canonical, ingame: name, zalo: v.zalo || r0.Zalo_Name || '', heSo: heSo !== '' ? heSo : r0.He_So, phai: phai || r0.Phai || '', cap: capDo || r0.Cap || '' }); daVe.add(Number(r0.STT)); }
        else moi.push(moiVao(stt, name, v, heSo, phai, capDo));
      }
      tenDaDung[logic.khoaDau(name)] = stt;
    }
  });
  const xem = {
    capNhat: capNhat.map(c => ({ stt: c.stt, ingameCu: c.ingameCu, ingame: c.ingame, zalo: c.zalo, heSo: c.heSo, phai: c.phai, cap: c.cap })),
    doiStt: doiStt.map(c => ({ sttCu: c.sttCu, sttMoi: c.sttMoi, ingame: c.ingame })),
    thay: thay.map(c => ({ stt: c.stt, ten: c.cuTen, ingame: c.moi.Ingame_Canonical })), quayLai: quayLai.map(c => ({ stt: c.stt, ten: c.tenCu, ingame: c.ingame })),
    moi: moi.map(m => ({ stt: m.STT, ingame: m.Ingame_Canonical, zalo: m.Zalo_Name, heSo: m.He_So, phai: m.Phai, cap: m.Cap }))
  };
  if (q.xacNhan === false) return { ok: !loi.length && (capNhat.length + moi.length + doiStt.length + thay.length + quayLai.length > 0), xemTruoc: true, loi, list: xem };

  for (const c of capNhat) await dbio.suaThanhVien(q.guild, c.stt, Object.assign({ Ingame_Canonical: c.ingame, Zalo_Name: c.zalo, He_So: c.heSo, Phai: c.phai, Cap: c.cap }, logic.khoaDau(c.ingame) !== logic.khoaDau(c.ingameCu) ? Object.assign(c.cungZalo ? { Aliases: [bySTT[c.stt].Aliases, c.ingameCu].filter(Boolean).join('|') } : { MK: null }, dauTen({ Ingame_Canonical: c.ingameCu })) : {}));
  for (const c of doiStt) {
    const ban = await snapshotThanhVien(q.guild, c.sttCu);
    await dbio.doiSTT(q.guild, c.sttCu, c.sttMoi, false, [[c.sttMoi, Object.assign({}, ban, { Ingame_Canonical: c.ingame, Zalo_Name: c.zalo, He_So: c.heSo, Phai: c.phai, Cap: c.cap })], [c.sttCu, null]]);
  }
  for (const c of quayLai) { // nguoi cu vao lai: giu cong, luong, mat khau cu
    const ban = Object.assign(await snapshotThanhVien(q.guild, c.cu), { Ingame_Canonical: c.ingame, Zalo_Name: c.zalo, He_So: c.heSo, Phai: c.phai, Cap: c.cap, Status: 'ACTIVE', Roi_Luc: '', STT_Cu: '', Vao_Luc: new Date().toISOString(), Discord_Raw: [c.stt, c.ingame].concat(c.zalo || []).join(' - ') });
    if (logic.khoaDau(c.tenCu) !== logic.khoaDau(c.ingame)) ban.Aliases = [ban.Aliases, c.tenCu].filter(Boolean).join('|');
    if (c.cu === c.stt) await dbio.ghiThanhVien(q.guild, c.stt, ban); else await dbio.doiSTT(q.guild, c.cu, c.stt, false, [[c.stt, ban], [c.cu, null]]);
  }
  for (const c of thay) { const m = c.moi; delete m.STT; const R = await dbio.layRoster(q.guild); await dbio.thayNguoi(q.guild, c.stt, R, R.find(r => Number(r.STT) === c.stt), m); }
  for (const m of moi) { const stt = m.STT; delete m.STT; await dbio.ghiThanhVien(q.guild, stt, m); }
  const ma = await sinhMa(q.guild);
  return { ok: true, thay: thay.length, quayLai: quayLai.length, capNhat: capNhat.length, doiStt: doiStt.length, them: moi.length, loi, list: xem, codes: ma };
}

/** Xoa toan bo danh sach thanh vien cua 1 bang */
async function xoaDanhSach(q) {
  const n = await dbio.xoaCaCollection(q.guild, 'thanh_vien');
  return { ok: true, soLuong: n };
}

/** Nho ten cu va luc doi, de ra soat nhac khi 1 STT da co cong ma sang ten nguoi khac */
const dauTen = r => ({ Ten_Cu: r.Ingame_Canonical || '', Doi_Ten_Luc: new Date().toISOString() });

/** So cho nguoi da roi bang vao lai: so cu neu chua ai giu, het thi so du bi 101-120, het nua thi so trong 1-100 */
async function soVeLai(g, r, roster, don) {
  const fm = require('./form_moi'), [trong, duBi] = await Promise.all([fm.sttTrong(g, don), fm.sttDuBi(g, don)]), cu = Number(r.STT_Cu) || Number(r.STT);
  if (trong.concat(duBi).indexOf(cu) >= 0 || (cu === Number(r.STT) && cu > 120 && cu <= 1000)) return cu;
  return duBi[0] || trong[0] || soMoi(roster);
}
/** So tu cap cho nguoi moi: tiep sau so lon nhat, khong lan vao so du bi 101-120 */
function soMoi(roster) {
  const o = roster.filter(r => !(Number(r.STT) > 1000 && r.Status === 'LEFT')), co = new Set(o.map(r => Number(r.STT))), ke = o.reduce((a, r) => Math.max(a, Number(r.STT)), 0) + 1; if (ke <= 100) return ke;
  for (let s = 1; s <= 100; s++) if (!co.has(s)) return s; return Math.max(ke, 121);
}

/** Sua thong tin 1 thanh vien / cho roi bang / vao lai / doi STT */
async function suaTV(q) {
  const roster = await dbio.layRoster(q.guild);
  const r = roster.find(x => Number(x.STT) === Number(q.stt));
  if (!r) throw new Error('Không có STT ' + q.stt);
  const p = {};
  let m = q.sttMoi == null || String(q.sttMoi).trim() === '' ? Number(q.stt) : Number(q.sttMoi);
  if (q.roiBang === false && r.Status === 'LEFT' && m === Number(r.STT)) m = await soVeLai(q.guild, r, roster);
  if (!Number.isInteger(m) || m < 1 || m > 9999) throw new Error('STT phải là số từ 1 đến 9999');
  const chuCho = m !== Number(q.stt) && roster.find(x => Number(x.STT) === m);
  const choRoi = !!chuCho && chuCho.Status === 'LEFT'; // so cua nguoi da roi bang coi nhu so trong
  if (chuCho && !choRoi && !q.doiCho) return { ok: false, code: 'STT_DA_CO', stt: m, ten: chuCho.Ingame_Canonical };

  if (q.ingame != null) {
    const n = String(q.ingame).trim(); if (!n) throw new Error('Thiếu tên ingame');
    if (roster.some(x => x !== r && x.Status !== 'LEFT' && logic.khoaDau(x.Ingame_Canonical) === logic.khoaDau(n))) throw new Error('Tên đã có người khác dùng');
    if (n !== r.Ingame_Canonical) { p.Ingame_Canonical = n; Object.assign(p, dauTen(r)); p.Aliases = [r.Aliases, r.Ingame_Canonical].filter(String).join('|'); }
  }
  if (q.zalo != null) p.Zalo_Name = String(q.zalo).trim();
  if (q.phai != null) p.Phai = String(q.phai).trim();
  if (q.vaiTro != null) p.Vai_Tro = String(q.vaiTro).trim();
  if (q.cap != null) p.Cap = String(q.cap).trim();
  if (q.lucTay != null) { const l = String(q.lucTay).trim(); if (l && !/^\d[\d.,\s]{0,14}$/.test(l)) throw new Error('Lực tay chỉ nhập số'); p.Luc_Tay = l; }
  if (q.heSo != null) p.He_So = q.heSo === '' ? '' : logic.heSoHopLe(q.heSo);
  if (typeof q.roiBang === 'boolean') { p.Status = q.roiBang ? 'LEFT' : 'ACTIVE'; if (!q.roiBang) { p.Roi_Luc = ''; p.STT_Cu = ''; if (r.Status === 'LEFT') p.Vao_Luc = new Date().toISOString(); } else if (r.Status !== 'LEFT') p.Roi_Luc = new Date().toISOString(); } // Roi_Luc: de biet khi nao STT nay dung lai duoc
  if (p.Ingame_Canonical || p.Zalo_Name != null) p.Discord_Raw = [r.STT, p.Ingame_Canonical || r.Ingame_Canonical].concat((p.Zalo_Name != null ? p.Zalo_Name : r.Zalo_Name) || []).join(' - ');

  await dbio.suaThanhVien(q.guild, r.STT, p);

  if (m !== Number(q.stt)) {
    // Doi STT: neu so moi dang co nguoi (doiCho=true) thi hoan doi 2 doc; neu khong, chi doi ten doc + cap nhat tham chieu noi khac
    if (choRoi) await dbio.thayNguoi(q.guild, m, roster, chuCho, null);
    const doiCho = !!chuCho && !choRoi, cu = Number(q.stt), A = await snapshotThanhVien(q.guild, cu), B = doiCho ? await snapshotThanhVien(q.guild, m) : null;
    await dbio.doiSTT(q.guild, cu, m, doiCho, [[m, A], [cu, B]]);
    const bc = (await dbio.cauHinh(q.guild)).Bang_Chu, moi = bc && bc.user ? (Number(bc.stt) === cu ? m : doiCho && Number(bc.stt) === m ? cu : 0) : 0; // Bang chu di theo nguoi, khong theo so
    if (moi) await dbio.datCauHinh(q.guild, 'Bang_Chu', Object.assign({}, bc, { stt: moi }));
  }
  return { ok: true, stt: m, _nk: nhatKySua(r, p, m) };
}
/** Mo ta ngan cho nhat ky: chi ghi nhung muc that su doi */
function nhatKySua(r, p, m) {
  const ai = 'STT ' + r.STT + ' ' + r.Ingame_Canonical, d = [], t = v => (v === '' || v == null ? 'trống' : String(v).replace('.', ','));
  if (p.Status && p.Status !== r.Status) return p.Status === 'LEFT' ? 'Cho ' + ai + ' rời bang' : 'Cho ' + ai + ' vào lại bang';
  if (m !== Number(r.STT)) d.push('đổi sang STT ' + m);
  [['Ingame_Canonical', 'tên'], ['Zalo_Name', 'Zalo'], ['Phai', 'môn phái'], ['Cap', 'cấp'], ['Luc_Tay', 'lực tay'], ['Vai_Tro', 'vai trò'], ['He_So', 'hệ số']].forEach(([k, n]) => { if (p[k] !== undefined && String(p[k]) !== String(r[k] == null ? '' : r[k])) d.push(n + ' ' + t(r[k]) + ' thành ' + t(p[k])); });
  return d.length ? 'Sửa ' + ai + ': ' + d.join(', ') : 'Lưu ' + ai + ', không đổi gì';
}
async function snapshotThanhVien(guildId, stt) {
  const d = await dbio.db().collection('guilds').doc(guildId).collection('thanh_vien').doc(String(stt)).get();
  return d.exists ? d.data() : null;
}

/* ----- Vai tro ----- */
async function dsVaiTro(guildId) {
  const [heSo, cfg, roster] = await Promise.all([layHeSoCong(guildId), dbio.cauHinh(guildId), dbio.layRoster(guildId)]);
  const hs = {};
  heSo.filter(h => h.Loai === 'VAI_TRO' && logic.bat(h.Active)).forEach(h => { hs[String(h.Khoa).toLowerCase()] = Number(h.He_So); });
  const macDinh = 'BQT|Soái|Spy|Buff|Spy & Buff|Thư ký';
  const L = String(cfg.Vai_Tro_DS == null ? macDinh : cfg.Vai_Tro_DS).split('|').concat(roster.map(r => r.Vai_Tro)).map(logic.sachVaiTro).filter(String);
  return L.filter((x, i) => L.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i).map(x => ({ ten: x, heSo: hs[x.toLowerCase()] || '' }));
}
async function layHeSoCong(guildId) {
  const snap = await dbio.db().collection('guilds').doc(guildId).collection('he_so_cong').get();
  return snap.docs.map(d => Object.assign({ _id: d.id }, d.data()));
}
async function themVaiTro(q) {
  const ten = logic.sachVaiTro(q.ten), hs = q.heSo == null || String(q.heSo).trim() === '' ? 0 : logic.heSoHopLe(q.heSo);
  if (!ten) throw new Error('Thiếu tên vai trò');
  const cu = await dsVaiTro(q.guild);
  const t = (cu.find(x => x.ten.toLowerCase() === ten.toLowerCase()) || { ten }).ten;
  if (!cu.some(x => x.ten === t)) await dbio.datCauHinh(q.guild, 'Vai_Tro_DS', cu.map(x => x.ten).concat(t).join('|'));
  if (hs) {
    const heSo = await layHeSoCong(q.guild), h = heSo.find(x => x.Loai === 'VAI_TRO' && String(x.Khoa).toLowerCase() === t.toLowerCase());
    const col = dbio.db().collection('guilds').doc(q.guild).collection('he_so_cong');
    if (h) await col.doc(h._id).set({ He_So: hs, Active: true }, { merge: true });
    else await col.doc().set({ Loai: 'VAI_TRO', Khoa: t, He_So: hs, Active: true });
  }
  return { ok: true, ten: t, vaiTro: await dsVaiTro(q.guild) };
}
async function suaVaiTro(q) {
  const cu = logic.sachVaiTro(q.cu), moi = logic.sachVaiTro(q.moi);
  if (!cu || !moi) throw new Error('Thiếu tên vai trò');
  const hs = q.heSo == null || String(q.heSo).trim() === '' ? 0 : logic.heSoHopLe(q.heSo);
  const ds = await dsVaiTro(q.guild);
  if (!ds.some(x => x.ten.toLowerCase() === cu.toLowerCase())) throw new Error('Không có vai trò này');
  if (cu.toLowerCase() !== moi.toLowerCase() && ds.some(x => x.ten.toLowerCase() === moi.toLowerCase())) throw new Error('Tên vai trò mới đã có');
  await dbio.datCauHinh(q.guild, 'Vai_Tro_DS', ds.map(x => x.ten.toLowerCase() === cu.toLowerCase() ? moi : x.ten).join('|'));
  if (cu.toLowerCase() !== moi.toLowerCase()) {
    const roster = await dbio.layRoster(q.guild);
    for (const r of roster.filter(r => String(r.Vai_Tro).toLowerCase() === cu.toLowerCase())) await dbio.suaThanhVien(q.guild, r.STT, { Vai_Tro: moi });
  }
  const heSo = await layHeSoCong(q.guild), h = heSo.find(x => x.Loai === 'VAI_TRO' && String(x.Khoa).toLowerCase() === cu.toLowerCase());
  const col = dbio.db().collection('guilds').doc(q.guild).collection('he_so_cong');
  if (h) await col.doc(h._id).set(Object.assign({ Khoa: moi }, hs ? { He_So: hs, Active: true } : {}), { merge: true });
  else if (hs) await col.doc().set({ Loai: 'VAI_TRO', Khoa: moi, He_So: hs, Active: true });
  return { ok: true, vaiTro: await dsVaiTro(q.guild) };
}
async function xoaVaiTro(q) {
  const ten = logic.sachVaiTro(q.ten); if (!ten) throw new Error('Thiếu tên vai trò');
  const ds = await dsVaiTro(q.guild);
  await dbio.datCauHinh(q.guild, 'Vai_Tro_DS', ds.filter(x => x.ten.toLowerCase() !== ten.toLowerCase()).map(x => x.ten).join('|'));
  const roster = await dbio.layRoster(q.guild);
  for (const r of roster.filter(r => String(r.Vai_Tro).toLowerCase() === ten.toLowerCase())) await dbio.suaThanhVien(q.guild, r.STT, { Vai_Tro: '' });
  const heSo = await layHeSoCong(q.guild), h = heSo.find(x => x.Loai === 'VAI_TRO' && String(x.Khoa).toLowerCase() === ten.toLowerCase());
  if (h) await dbio.db().collection('guilds').doc(q.guild).collection('he_so_cong').doc(h._id).set({ Active: false }, { merge: true });
  return { ok: true, vaiTro: await dsVaiTro(q.guild) };
}

/** Cap/cap lai 1 ma kich hoat cho 1 nguoi (port cua capMa, man hinh Danh sach thanh vien).
 * q.stt co: cap/reset ma cho dung 1 nguoi. q.stt khong co: cap ma cho TAT CA ai trong bang dang thieu ma (khong dong ma da co). */
/** Khoi phuc lai dung gia tri mã cu (dung cho nut "Hủy, dùng lại mã cũ" sau khi vua "Cấp mã mới"
 * - khong sinh ngau nhien, dat lai dung chuoi ma da luu truoc do, mien la khong bi ai khac dung trung. */
async function khoiPhucMa(guildId, stt, maCu) {
  const used = await maDaDung(guildId);
  if (used.has(maCu)) throw new Error('Mã cũ đã được dùng cho người khác, không khôi phục được');
  await dbio.suaThanhVien(guildId, stt, { Activation_Code: maCu });
  return { ok: true, stt: Number(stt), ma: maCu };
}

async function capMa(q) {
  if (q.stt && q.restore) return khoiPhucMa(q.guild, q.stt, q.restore);
  if (!q.stt) {
    const out = await sinhMa(q.guild);
    return { ok: true, soLuong: out.length, list: out };
  }
  const out = await sinhMa(q.guild, q.stt, q.reset !== false);
  if (!out.length) throw new Error('Không tạo được mã (có thể STT đã rời bang)');
  return { ok: true, stt: out[0].stt, ma: out[0].code };
}

/** Go lien ket Zalo cua 1 nguoi (khi co nguoi nhan nham ma). Giu nguyen ma, cong va luong. */
async function goNoi(q) {
  const stt = Number(q.stt), r = (await dbio.layRoster(q.guild)).find(x => x.STT === stt);
  if (!r) throw new Error('Không tìm thấy STT ' + q.stt);
  await dbio.suaThanhVien(q.guild, stt, { Zalo_User_ID: '', Zalo_Chat_ID: '', Activated_At: '' });
  return { ok: true, stt };
}

/** Go lien ket Zalo cua ca bang: nguoi dang o, nguoi da roi va don dang cho. Giu nguyen ma, cong, luong */
async function goHetNoi(q) {
  const goc = dbio.db().collection('guilds').doc(q.guild), co = s => s.docs.filter(d => d.data().Zalo_User_ID || d.data().Zalo_Chat_ID);
  const tv = co(await goc.collection('thanh_vien').get()), don = co(await goc.collection('don_moi').get()), ds = tv.concat(don);
  for (let i = 0; i < ds.length; i += 400) {
    const b = dbio.db().batch();
    ds.slice(i, i + 400).forEach(d => b.set(d.ref, tv.includes(d) ? { Zalo_User_ID: '', Zalo_Chat_ID: '', Activated_At: '' } : { Zalo_User_ID: '', Zalo_Chat_ID: '' }, { merge: true }));
    await b.commit();
  }
  return { ok: true, so: tv.filter(d => d.data().Status !== 'LEFT').length, roi: tv.filter(d => d.data().Status === 'LEFT').length, don: don.length };
}

module.exports = { layHeSoCong, soVeLai, soMoi, goNoi, goHetNoi, sinhMa, dsThanhVien, themTV, napDanhSach, xoaDanhSach, suaTV, dsVaiTro, themVaiTro, suaVaiTro, xoaVaiTro, capMa };
