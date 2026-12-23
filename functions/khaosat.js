// Khao sat thanh vien tu Google Form (cau tra loi luu trong 1 Google Sheets).
// caiKhaoSat: luu link+tab. xemKhaoSat: doc sheet + doi soat voi roster (logic da co san trong logic_thuan.js).
// ghiKhaoSat: ap dung cac lua chon admin da duyet vao danh sach thanh vien.
'use strict';
const { google } = require('googleapis');
const dbio = require('./db');
const logic = require('./logic_thuan');

function idTuLink(link) {
  const m = String(link || '').match(/\/d\/([a-zA-Z0-9_-]+)/) || String(link || '').match(/^([a-zA-Z0-9_-]{20,})$/);
  if (!m) throw new Error('Link Google Sheets không hợp lệ');
  return m[1];
}

/** Luu link + ten tab chua cau tra loi khao sat cua 1 bang. q: { guild, link, tab? } */
async function caiKhaoSat(q) {
  if (!String(q.link || '').trim()) throw new Error('Thiếu link Google Sheets');
  idTuLink(q.link); // nem loi ngay neu link sai dang, de admin biet luon
  await dbio.datCauHinh(q.guild, 'Khao_Sat_Link', String(q.link).trim());
  await dbio.datCauHinh(q.guild, 'Khao_Sat_Tab', String(q.tab || '').trim());
  return { ok: true };
}

/** Doc toan bo gia tri 1 tab Google Sheets (hang dau la tieu de cot), dang mang 2 chieu nhu doc(ss,tab) cu. */
async function docSheet(spreadsheetId, tab) {
  const auth = new google.auth.GoogleAuth({ scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'] });
  const sheets = google.sheets({ version: 'v4', auth });
  const range = tab ? `'${String(tab).replace(/'/g, "''")}'` : undefined;
  let r;
  try {
    r = await sheets.spreadsheets.values.get({ spreadsheetId, range: range || 'A:ZZ' });
  } catch (e) {
    throw new Error('Không đọc được Google Sheets (kiểm tra link, tên tab, và đã chia sẻ cho tài khoản hệ thống chưa): ' + e.message);
  }
  return r.data.values || [];
}

/** Xem ket qua doi soat khao sat voi danh sach hien tai (khong ghi gi ca). q: { guild } */
async function xemKhaoSat(q) {
  const cfg = await dbio.cauHinh(q.guild);
  if (!cfg.Khao_Sat_Link) return { ok: true, list: [], chuaKhaoSat: [], chuaCaiDat: true };
  const id = idTuLink(cfg.Khao_Sat_Link);
  const bang = await module.exports.docSheet(id, cfg.Khao_Sat_Tab);
  if (bang.length < 2) return { ok: true, list: [], chuaKhaoSat: [] };
  const ds = logic.locKhaoSat(bang);
  const roster = await dbio.layRoster(q.guild);
  const kq = logic.soKhaoSat(ds, roster);
  return Object.assign({ ok: true }, kq);
}

/** Ap dung cac lua chon admin da duyet (tu man hinh xem khao sat) vao danh sach thanh vien.
 * q: { guild, chon: [{ dong, ingame, stt? }] }. stt co -> cap nhat nguoi da co; stt khong co -> them nguoi moi (tu sinh STT). */
async function ghiKhaoSat(q) {
  const chon = q.chon || [];
  if (!chon.length) throw new Error('Chưa chọn dòng nào để lưu');
  const cfg = await dbio.cauHinh(q.guild);
  if (!cfg.Khao_Sat_Link) throw new Error('Bang này chưa cài đặt link khảo sát');
  const id = idTuLink(cfg.Khao_Sat_Link);
  const bang = await module.exports.docSheet(id, cfg.Khao_Sat_Tab);
  const ds = logic.locKhaoSat(bang);
  const theoDong = {}; ds.forEach(d => { theoDong[d.dong] = d; });

  const roster = await dbio.layRoster(q.guild);
  let ke = roster.reduce((a, r) => Math.max(a, Number(r.STT)), 0);
  const them = [];
  let capNhat = 0;

  for (const c of chon) {
    const d = theoDong[c.dong];
    if (!d) continue; // dong khong con trong sheet (vd sheet da doi) - bo qua, khong nem loi ca lo
    const ingame = String(c.ingame || d.ingame || '').trim();
    if (!ingame) continue;

    if (c.stt) {
      const stt = Number(c.stt);
      const r = roster.find(x => Number(x.STT) === stt);
      if (!r) continue;
      const patch = {};
      if (ingame && ingame !== r.Ingame_Canonical) patch.Ingame_Canonical = ingame;
      if (d.zalo && !r.Zalo_Name) patch.Zalo_Name = d.zalo;
      if (d.phai && d.phai !== r.Phai) patch.Phai = d.phai;
      if (d.vaiTro && d.vaiTro !== r.Vai_Tro) patch.Vai_Tro = d.vaiTro;
      if (d.cap && Number(d.cap) !== Number(r.Cap || 0)) patch.Cap = d.cap;
      if (Object.keys(patch).length) { await dbio.suaThanhVien(q.guild, stt, patch); capNhat++; }
    } else {
      const stt = ++ke;
      await dbio.ghiThanhVien(q.guild, stt, {
        Ingame_Canonical: ingame, Zalo_Name: d.zalo || '', Phai: d.phai || '', Vai_Tro: d.vaiTro || '',
        Cap: d.cap || '', He_So: 1, Status: 'ACTIVE', Aliases: ''
      });
      roster.push({ STT: stt, Ingame_Canonical: ingame, Status: 'ACTIVE' });
      them.push(stt);
    }
  }
  return { ok: true, capNhat, them };
}

module.exports = { caiKhaoSat, xemKhaoSat, ghiKhaoSat, idTuLink };
