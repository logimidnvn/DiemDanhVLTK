// Canh bao ngay chot luong: chu nhat nhan Zalo cho nguoi duoc chon (admin bang, thu ky) khi tuan chua chot.
//  - Cai dat nam trong cau_hinh/config: Canh_Bao = { bat, gio: ['08:00','17:00'], luon }. Nguoi nhan danh dau Nhan_Canh_Bao tren doc thanh vien, nen doi STT van dung nguoi.
//  - chayLich() do ham hen gio 15 phut trong index.js goi: gui lich tuan, giu phieu luong khi chua chot, gui phieu dang giu, gui canh bao.
'use strict';
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const zalo = require('./zalo');
const lichGui = require('./lichgui');
const thongbao = require('./thongbao');
const { raSoat } = require('./ra_soat');

const MAC_DINH = { bat: true, gio: ['08:00', '17:00'], luon: false }, TRE = 30, TOI_DA_GIO = 5;
const caiDat = cfg => Object.assign({}, MAC_DINH, cfg.Canh_Bao || {});
const gioVN = () => new Date(Date.now() + 7 * 36e5);
const phut = g => { const [h, m] = String(g).split(':').map(Number); return h * 60 + m; };
const docGio = g => String(g).replace(/^0/, '').replace(':00', 'h').replace(':', 'h');
const lichCol = g => dbio.db().collection('guilds').doc(g).collection('lich_gui');

/** q: { guild } */
async function xemCanhBao(q) {
  const [cfg, roster] = await Promise.all([dbio.cauHinh(q.guild), dbio.layRoster(q.guild)]), c = caiDat(cfg);
  return { ok: true, bat: !!c.bat, gio: c.gio, luon: !!c.luon, coLuong: logic.bat(cfg.Tinh_Luong),
    nguoi: roster.filter(r => r.Status !== 'LEFT' && r.Nhan_Canh_Bao === true).sort((a, b) => a.STT - b.STT).map(r => ({ stt: Number(r.STT), ten: r.Ingame_Canonical, vaiTro: r.Vai_Tro || '', noi: !!r.Zalo_Chat_ID, ma: r.Activation_Code || '' })) };
}

/** Luu tung phan. q: { guild, bat?, gio?, luon?, stt?, nhan? } */
async function luuCanhBao(q) {
  if (q.stt != null) {
    const r = (await dbio.layRoster(q.guild)).find(x => Number(x.STT) === Number(q.stt)); if (!r || r.Status === 'LEFT') throw new Error('Không có người này');
    await dbio.suaThanhVien(q.guild, Number(q.stt), { Nhan_Canh_Bao: !!q.nhan });
    return { ok: true };
  }
  const c = caiDat(await dbio.cauHinh(q.guild));
  if (q.bat !== undefined) c.bat = !!q.bat;
  if (q.luon !== undefined) c.luon = !!q.luon;
  if (q.gio !== undefined) {
    const g = Array.from(new Set([].concat(q.gio).map(String))).sort();
    if (!g.length || g.length > TOI_DA_GIO || g.some(x => !/^(0[6-9]|1\d|2[0-3]):(00|30)$/.test(x))) throw new Error('Giờ nhắc không hợp lệ');
    c.gio = g;
  }
  await dbio.datCauHinh(q.guild, 'Canh_Bao', { bat: c.bat, gio: c.gio, luon: c.luon });
  return { ok: true };
}

/** Noi dung tin. null = khong co gi de nhac. vn: Date da cong 7 gio */
function soanCanhBao(ten, R, vn, luon) {
  const dong = [];
  if (R.daChot) { if (!luon) return null; dong.push('Đã chốt lương tuần này' + (R.gioGui && phut(R.gioGui) > vn.getUTCHours() * 60 + vn.getUTCMinutes() ? ', phiếu gửi lúc ' + docGio(R.gioGui) + '.' : '.')); } else {
    const viec = R.ds.filter(x => x.muc === 'chan' || x.muc === 'do'), con = R.gioGui ? phut(R.gioGui) - (vn.getUTCHours() * 60 + vn.getUTCMinutes()) : 0;
    const lon = Math.round(con / 30) / 2, dau = !R.gioGui ? 'Tuần này chưa chốt lương' : con <= 0 ? 'Tới giờ gửi phiếu lương mà chưa chốt' : con < 45 ? 'Còn ' + con + ' phút là gửi phiếu lương' : 'Còn ' + String(lon).replace('.', ',') + ' giờ là gửi phiếu lương';
    dong.push(dau + (viec.length ? ', ' + viec.length + ' việc chưa xong:' : ', mọi việc đã xong. Mở app để chốt.'));
    viec.slice(0, 6).forEach(x => dong.push('- ' + x.tieu)); if (viec.length > 6) dong.push('- và ' + (viec.length - 6) + ' việc khác');
    if (R.gioGui) dong.push('', 'Chưa chốt thì phiếu lương được giữ lại.');
  }
  return 'CẢNH BÁO CHỐT LƯƠNG, ' + ten + '\n' + dong.join('\n') + '\n\nMở app: ' + logic.LINK_APP + '#luong';
}

async function nguoiNhan(g) { return (await dbio.layRoster(g)).filter(r => r.Status !== 'LEFT' && r.Nhan_Canh_Bao === true && r.Zalo_Chat_ID); }
const tenBang = async g => { const s = await dbio.db().collection('guilds').doc(g).get(); return String((s.exists && s.data().ten) || g); };
async function gui(g, tin, ds) {
  let duoc = 0; for (const r of ds) { try { if ((await zalo.guiTinZalo(r.Zalo_Chat_ID, tin)).ok) duoc++; } catch (e) { console.error('[canh_bao] gui loi', g, r.STT, e && e.message); } }
  return duoc;
}

/** Gui thu voi so lieu that. q: { guild } */
async function guiThuCanhBao(q) {
  const ds = await nguoiNhan(q.guild); if (!ds.length) throw new Error('Chưa có người nhận nào đã nối Zalo');
  const vn = gioVN(), week = logic.tuanCua(vn.toISOString().slice(0, 10), 'END').sheet, R = await nho.trong(() => raSoat({ guild: q.guild, week }));
  const n = await gui(q.guild, '(Tin thử)\n' + soanCanhBao(await tenBang(q.guild), R, vn, true), ds);
  if (!n) throw new Error('Zalo từ chối tin, thử lại sau');
  return { ok: true, gui: n, tong: ds.length };
}

/** 1 bang, 1 lan chay */
async function nhacBang(g, vn) {
  const nay = vn.toISOString().slice(0, 10); if (logic.thuCua(nay) !== 8) return 0;
  const cfg = await dbio.cauHinh(g), c = caiDat(cfg); if (!c.bat || !logic.bat(cfg.Tinh_Luong)) return 0;
  const p = vn.getUTCHours() * 60 + vn.getUTCMinutes(), toi = c.gio.filter(x => p >= phut(x) && p - phut(x) < TRE), da = [].concat(cfg.Canh_Bao_Da || []), moi = toi.filter(x => da.indexOf(nay + ' ' + x) < 0);
  if (!moi.length) return 0;
  await dbio.datCauHinh(g, 'Canh_Bao_Da', da.filter(x => String(x).indexOf(nay) === 0).concat(moi.map(x => nay + ' ' + x))); // danh dau truoc, khong gui 2 lan
  const ds = await nguoiNhan(g); if (!ds.length) return 0;
  const R = await raSoat({ guild: g, week: logic.tuanCua(nay, 'END').sheet }); if (!R.coCong) return 0; // tuan nay bang khong dung app
  const tin = soanCanhBao(await tenBang(g), R, vn, c.luon);
  return tin ? gui(g, tin, ds) : 0;
}

/** Ham hen gio 15 phut */
async function chayLich(vn) {
  vn = vn || gioVN();
  for (const g of await require('./thuong_mai').bangChay()) {
    const thu = async (ten, fn) => { try { await fn(); } catch (e) { console.error('[lich gui] ' + ten, g, e && e.message); } };
    await thu('lich', async () => {
      for (const d of (await lichCol(g).where('Active', '==', true).get()).docs) {
        const l = d.data(), t = lichGui.toiGio(l, vn); if (!t) continue;
        await d.ref.set({ Last_Sent_Day: t.ngay, Last_Sent_Week: t.week }, { merge: true }); // danh dau truoc de tranh goi 2 lan neu gui cham
        // Phieu luong hen dau tuan (thu 2 den thu 4) la phieu cua tuan vua xong
        const week = l.Loai === 'LUONG' && logic.thuCua(t.ngay) <= 4 ? logic.tuanCua(logic.congNgay(t.ngay, -7), 'END').sheet : t.week;
        await thu(l.Loai, () => nho.ghi([g], ['khac'], () => thongbao.guiNgay({ guild: g, kind: l.Loai, week }, 'he_thong')));
      }
    });
    await thu('phieu giu', async () => {
      const nay = vn.toISOString().slice(0, 10);
      for (const w of [0, -7]) await thongbao.guiPhieuCho({ guild: g, week: logic.tuanCua(logic.congNgay(nay, w), 'END').sheet }, 'he_thong');
    });
    await thu('canh bao', () => nho.trong(() => nhacBang(g, vn)));
  }
}

module.exports = { xemCanhBao, luuCanhBao, guiThuCanhBao, soanCanhBao, nhacBang, chayLich, caiDat };
