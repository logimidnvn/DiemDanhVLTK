// Form thu thap thong tin nguoi moi, moi bang mot form rieng (link #moi=<id bang>), va viec thu ky duyet vao danh sach bang.
//  - guilds/{g}/cau_hinh/form : { Mo, Cau } noi dung form. Chua co doc nay thi dung form mau CAU_MAU, nen bang moi tao co form ngay.
//  - guilds/{g}/don_moi/{id}  : 1 don. id la chuoi ngau nhien chi may cua nguoi dien giu. TT: CHO | DANG (dang duyet) | TU_CHOI | DUYET.
//  - guilds/{g}/giu_stt/{stt} : STT dang duoc giu. Cho = da gui don (giu toi khi duyet/tu choi), chua gui thi het han sau 10 phut.
// Nguoi trong don CHUA nam trong thanh_vien nen khong anh huong cham cong va luong cho toi khi duyet.
'use strict';
const crypto = require('crypto');
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const auth = require('./auth');
const zalo = require('./zalo');
const { dauTuanNay } = require('./lich_tuan');

const STT_TOI_DA = 100, GIU = 6e5, KET = 6e4; // giu so 10 phut; don ket o DANG qua 60 giay thi duyet lai duoc
const CO_DINH = ['zalo', 'ingame', 'stt'], KIEU = ['CHU', 'SO', 'MOT', 'NHIEU'];
const c = (id, ten, ghiChu, kieu, lc, khac) => ({ id, ten, ghiChu, kieu, lc: lc || [], khac: !!khac, bat: true });
const CAU_MAU = [
  c('zalo', 'Tên Zalo', 'Viết đúng chính tả, chữ cái viết hoa, có dấu như tên Zalo', 'CHU'),
  c('ingame', 'Tên nhân vật trong game', 'Kiểm tra tên Ingame, viết đúng chính tả, dấu câu, chữ cái hoa để làm bảng lương chính xác', 'CHU'),
  c('stt', 'STT', 'Bấm vào số bạn muốn, bắt buộc chọn', 'STT'),
  c('cap', 'Cấp', '', 'SO'),
  c('phai', 'Môn phái đang chơi', '', 'MOT', ['Thiếu Lâm', 'Thiên Vương', 'Ngũ Độc', 'Đường Môn', 'Nga My', 'Thúy Yên', 'Cái Bang', 'Thiên Nhẫn', 'Võ Đang', 'Côn Lôn']),
  c('he', 'Hệ phái thuộc dạng', '', 'MOT', ['Tay ngắn', 'Tay dài ĐƠN mục tiêu', 'Tay dài ĐA mục tiêu']),
  c('luctay', 'Lực tay hiện tại', 'Nhập lực tay phải, nếu team buff thì số 0', 'SO'),
  c('trangbi', 'Trang bị hiện tại đang ở mức nào', 'Chọn nhiều câu trả lời nếu đồ đạc kết hợp với nhau', 'NHIEU', ['5 Hành cơ bản', '5 Hành trung bình', '5 Hành khá', '5 Hành VIP', 'Hiệp Cốt', 'Định Quốc', 'Nhu Tình', 'An Bang Đại', 'An Bang Tiểu', 'HKMP']),
  c('dautu', 'Mức độ đầu tư nhân vật', 'Kiểm tra NV, lựa chọn ĐÚNG để chia TEAM, được chọn nhiều câu trả lời', 'NHIEU', ['Chưa có gì', 'Đã full tất cả', 'Đã full VLMT & TTK', 'Đã full VLMT & TTK & Bánh các loại', 'Vài VLMT', 'Vài TTK', 'Đã full VLMT', 'Đã full TTK', 'Vài bánh kỹ năng', 'Vài bánh tiềm năng', 'Đã full bánh kỹ năng', 'Đã full bánh tiềm năng', 'Vài Trấn phái linh đan (tiềm)', 'Vài Trấn phái linh đan (kỹ)', 'Đã full Trấn phái linh đan (kỹ)', 'Đã full Trấn phái linh đan (tiềm)'], true),
  c('vaitro', 'Vai trò mong muốn trong bang', '', 'MOT', ['Support (NM Buff, CL Buff, 5 Buff, TL biến thái)', 'Dame phụ lực tay trung bình (chưa có sách vở)', 'Dame chính lực tay VIP (đã có sách, vở...)']),
  c('vitri', 'Nếu bang đang cần các vị trí này, bạn có muốn tham gia không?', 'Có hệ số lương x2... hoặc hỗ trợ thêm. Được chọn nhiều câu trả lời.', 'NHIEU', ['Soái', 'Spy', 'Thư ký chấm công', 'Không'])
];

const goc = g => dbio.db().collection('guilds').doc(g), refForm = g => goc(g).collection('cau_hinh').doc('form');
const refDon = (g, id) => goc(g).collection('don_moi').doc(id), refGiu = (g, s) => goc(g).collection('giu_stt').doc(String(s));
const gonChu = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const idDon = v => (/^[0-9a-f-]{36}$/.test(String(v || '')) ? String(v) : '');
const nay = () => new Date().toISOString();
const linkForm = g => logic.LINK_APP + '#moi=' + g;
const loi = (code, o) => Object.assign({ ok: false, code }, o || {});

/* ----- noi dung form ----- */
async function layForm(g) {
  const s = await refForm(g).get(), d = s.exists ? s.data() : {};
  return { mo: d.Mo !== false, cau: Array.isArray(d.Cau) && d.Cau.length ? d.Cau : CAU_MAU };
}
/** Kiem tra danh sach cau hoi truoc khi luu. Ba cau zalo, ingame, stt luon co, dung dau, luon bat buoc; chi sua duoc ghi chu */
function sachCau(ds) {
  if (!Array.isArray(ds)) throw new Error('Nội dung form không hợp lệ');
  const da = new Set(CO_DINH), ra = CO_DINH.map(id => { const m = CAU_MAU.find(x => x.id === id), x = ds.find(y => y && y.id === id); return Object.assign({}, m, x && x.ghiChu !== undefined ? { ghiChu: gonChu(x.ghiChu, 200) } : {}); });
  for (const x of ds) {
    if (!x || CO_DINH.includes(x.id)) continue;
    const ten = gonChu(x.ten, 150); if (!ten) throw new Error('Có câu hỏi chưa đặt tên');
    if (!KIEU.includes(x.kieu)) throw new Error('Chưa chọn kiểu trả lời cho câu: ' + ten);
    let id = /^[a-z0-9]{1,20}$/.test(String(x.id || '')) ? x.id : ''; while (!id || da.has(id)) id = 'c' + crypto.randomBytes(5).toString('hex'); da.add(id);
    const chon = x.kieu === 'MOT' || x.kieu === 'NHIEU', lc = chon ? Array.from(new Set((x.lc || []).map(v => gonChu(v, 100)).filter(Boolean))) : [];
    if (chon && !lc.length) throw new Error('Câu "' + ten + '" cần ít nhất 1 lựa chọn');
    if (lc.length > 40) throw new Error('Câu "' + ten + '" có quá 40 lựa chọn');
    ra.push({ id, ten, ghiChu: gonChu(x.ghiChu, 200), kieu: x.kieu, lc, khac: chon && !!x.khac, bat: x.bat !== false });
  }
  if (ra.length > 33) throw new Error('Tối đa 30 câu hỏi');
  return ra;
}
async function xemForm(q) { const f = await layForm(q.guild); return { ok: true, mo: f.mo, cau: f.cau, link: linkForm(q.guild) }; }
/** q: { guild, mo?, cau?, tuBang?, macDinh? } */
async function luuForm(u, q) {
  const p = {};
  if (typeof q.mo === 'boolean') p.Mo = q.mo;
  if (q.cau) p.Cau = sachCau(q.cau);
  if (q.macDinh) p.Cau = CAU_MAU;
  if (q.tuBang) { if ((await auth.capCua(u, String(q.tuBang))).indexOf('CHAM_CONG') < 0) throw new Error('Bạn không có quyền ở bang này'); p.Cau = sachCau((await layForm(String(q.tuBang))).cau); }
  if (!Object.keys(p).length) throw new Error('Không có gì để lưu');
  await refForm(q.guild).set(p, { merge: true });
  return xemForm(q);
}

/* ----- don va STT con trong ----- */
/** Don chua xong (cho duyet, bi tu choi). Chi doc lai Firestore khi co don moi */
async function dsDon(g) {
  const s = await nho.doc(g, 'don', 'don_moi', () => goc(g).collection('don_moi').where('TT', 'in', ['CHO', 'DANG', 'TU_CHOI']).get());
  return s.docs.map(d => Object.assign({ id: d.id }, d.data()));
}
const choDuyet = async g => (await dsDon(g)).filter(d => d.TT !== 'TU_CHOI');
const conGiu = (d, don) => !!d && d.Don !== don && (!!d.Cho || Number(d.Het_Han) > Date.now());

/** STT cua nguoi da roi bang chi dung lai khi tuan ho roi da chot, va khong con cong hay kim cua so do trong tuan chua chot */
async function sttRoiDungDuoc(g, r) {
  const T = [0, -7].map(n => logic.tuanCua(logic.congNgay(dauTuanNay(), n), 'END').sheet), col = goc(g).collection.bind(goc(g));
  const chot = async w => { const s = await nho.doc(g, ['cham', 'kim', 'khac'], 'khoa ' + w, () => col('tuan_chot').doc(w).get()); return s.exists && s.data().Status === 'LOCKED'; };
  if (r.Roi_Luc) { const w = logic.tuanCua(new Date(Date.parse(r.Roi_Luc) + 252e5).toISOString().slice(0, 10), 'END').sheet; if (!await chot(w)) return false; }
  for (const w of T) {
    if (await chot(w)) continue;
    const co = async (nhom, ten, cot) => (await nho.doc(g, nhom, ten + cot + ' ' + w + ' ' + r.STT, () => col(ten).where('Week_Sheet', '==', w).where(cot, '==', r.STT).get())).docs.map(d => d.data());
    if ((await co('cham', 'cham_cong', 'STT')).some(x => x.Status === 'OK' || x.Status === 'NEED_REVIEW')) return false;
    if ((await co('kimall', 'kim', 'STT')).concat(await co('kimall', 'kim', 'Mua_STT')).some(x => x.Active !== false)) return false;
  }
  return true;
}
/** Cac STT 1-100 con trong. don: so ma chinh don nay dang giu van tinh la con */
async function sttTrong(g, don) {
  const [roster, giu] = await Promise.all([dbio.layRoster(g), nho.doc(g, 'don', 'giu_stt', () => goc(g).collection('giu_stt').get())]);
  const ban = {}, roi = {}; giu.docs.forEach(d => { if (conGiu(d.data(), don)) ban[d.id] = 1; });
  roster.forEach(r => { if (r.Status !== 'LEFT') ban[r.STT] = 1; else roi[r.STT] = r; });
  const ra = [];
  for (let s = 1; s <= STT_TOI_DA; s++) if (!ban[s] && (!roi[s] || await sttRoiDungDuoc(g, roi[s]))) ra.push(s);
  return ra;
}

/* ----- phan nguoi choi, khong can tai khoan ----- */
async function bangMo(q) {
  const g = String(q.guild || ''); if (!/^\w{1,40}$/.test(g)) return null;
  return (await dbio.moiBang()).find(b => b.id === g && b.active !== false) || null;
}
async function docDon(g, id) { if (!idDon(id)) return null; const s = await refDon(g, id).get(); return s.exists ? Object.assign({ id }, s.data()) : null; }
const donRa = (d, b) => (d ? { id: d.id, tt: d.TT === 'DANG' ? 'CHO' : d.TT, stt: d.STT, tra: d.Tra, dong: d.Dong || [], lyDo: d.Ly_Do || '', ma: d.Ma, daNoi: !!d.Zalo_Chat_ID, bang: b.ten } : null);

/** Mo form: noi dung cau hoi, so con trong va don cu cua may nay (neu co) */
async function moForm(q) {
  const b = await bangMo(q); if (!b) return loi('KHONG_CO_BANG');
  const [f, d] = await Promise.all([layForm(b.id), docDon(b.id, q.don)]);
  if (!f.mo && !d) return loi('DONG', { bang: b.ten });
  return { ok: true, mo: f.mo, bang: b.ten, cau: f.cau, trong: await sttTrong(b.id, d ? d.id : idDon(q.don)), don: donRa(d, b) };
}
async function xemDon(q) {
  const b = await bangMo(q), d = b && await docDon(b.id, q.don);
  return d ? { ok: true, don: donRa(d, b) } : loi('KHONG_CO_DON');
}
/** Ten ingame nay da co ai dung chua. Trung don dang cho ma dung ca ten Zalo thi tra don do de mo lai */
async function tenTrung(g, ingame, zl, don) {
  const k = logic.khoaDau(ingame), r = (await dbio.layRoster(g)).find(x => x.Status !== 'LEFT' && logic.khoaDau(x.Ingame_Canonical) === k);
  if (r) return { kieu: 'BANG', stt: r.STT, ingame: r.Ingame_Canonical };
  const d = (await choDuyet(g)).find(x => x.id !== don && logic.khoaDau(x.Ingame) === k);
  return d ? Object.assign({ kieu: 'CHO', stt: d.STT, ingame: d.Ingame }, logic.khoaDau(d.Zalo) === logic.khoaDau(zl) ? { don: d.id } : {}) : null;
}
async function kiemTenMoi(q) {
  const b = await bangMo(q), ten = gonChu(q.ingame, 60); if (!b || !ten) return loi('THIEU_THONG_TIN');
  return { ok: true, trung: await tenTrung(b.id, ten, q.zalo, idDon(q.don)) };
}
/** Nhu sttTrong nhung dung bo nho dem; giao dich luc ghi van kiem tra lai tren du lieu goc */
const trongNho = (g, don) => nho.trong(() => sttTrong(g, don));
/** Giu 1 so trong 10 phut, tra so cu lai. q: { guild, stt, don? } */
async function giuStt(q) {
  const b = await bangMo(q), stt = Number(q.stt); if (!b || !Number.isInteger(stt)) return loi('THIEU_THONG_TIN');
  const g = b.id, don = idDon(q.don) || crypto.randomUUID(); if (!(await layForm(g)).mo) return loi('DONG', { bang: b.ten });
  const d = await docDon(g, don); if (d && (d.TT === 'DUYET' || d.TT === 'DANG')) return loi('DA_DUYET');
  if (!(await trongNho(g, don)).includes(stt)) return loi('STT_HET', { trong: await trongNho(g, don) });
  const cu = (await goc(g).collection('giu_stt').where('Don', '==', don).get()).docs.map(x => x.id).filter(s => s !== String(stt) && !(d && d.TT === 'CHO' && Number(s) === d.STT));
  const duoc = await nho.ghi([g], ['don'], () => dbio.db().runTransaction(async t => {
    const s = await t.get(refGiu(g, stt)), tv = await t.get(goc(g).collection('thanh_vien').doc(String(stt))); if ((s.exists && conGiu(s.data(), don)) || (tv.exists && tv.data().Status !== 'LEFT')) return false;
    if (!(s.exists && s.data().Don === don && s.data().Cho)) t.set(refGiu(g, stt), { Don: don, Cho: false, Het_Han: Date.now() + GIU });
    cu.forEach(x => t.delete(refGiu(g, x))); return true;
  }));
  return duoc ? { ok: true, don, stt } : loi('STT_HET', { don, trong: await trongNho(g, don) });
}

/** Lam sach cau tra loi. Tra ve { tra, dong, thieu } (thieu: id cau bat buoc con trong, theo thu tu form) */
function docTra(cau, vao) {
  const tra = {}, dong = [], thieu = []; vao = vao && typeof vao === 'object' ? vao : {};
  for (const x of cau) {
    if (x.id === 'stt') continue;
    let v = '';
    if (x.kieu === 'MOT' || x.kieu === 'NHIEU') {
      let ds = [].concat(vao[x.id] == null ? [] : vao[x.id]).map(String).filter(s => x.lc.includes(s)); if (x.kieu === 'MOT') ds = ds.slice(0, 1);
      if (ds.length > 1 && ds.some(s => logic.khoa(s) === 'khong')) ds = ds.filter(s => logic.khoa(s) !== 'khong');
      const k = x.khac ? gonChu(vao[x.id + '_khac'], 200) : ''; if (k && x.kieu === 'MOT') ds = [];
      tra[x.id] = x.kieu === 'MOT' ? ds[0] || '' : ds; if (k) tra[x.id + '_khac'] = k; v = ds.concat(k || []).join(', ');
    } else {
      v = gonChu(vao[x.id], x.id === 'ingame' || x.id === 'zalo' ? 60 : 300); if (x.kieu === 'SO' && !/^\d[\d.,\s]{0,14}$/.test(v)) v = ''; tra[x.id] = v;
    }
    if (!v && (x.bat || CO_DINH.includes(x.id))) thieu.push(x.id);
    if (v && !CO_DINH.includes(x.id)) dong.push({ ten: x.ten, v });
  }
  return { tra, dong, thieu };
}
async function maMoi(stt, ingame, zl, g) {
  for (let i = 0; i < 20; i++) { const m = logic.taoMa(stt, ingame, zl, g, new Set()); if ((await dbio.db().collectionGroup('thanh_vien').where('Activation_Code', '==', m).get()).empty) return m; }
  throw new Error('Không tạo được mã, thử lại');
}
/** Gui don hoac gui lai sau khi sua. q: { guild, don, stt, tra } */
async function guiForm(q) {
  const b = await bangMo(q), don = idDon(q.don), stt = Number(q.stt); if (!b) return loi('KHONG_CO_BANG');
  const g = b.id, f = await layForm(g), cu = await docDon(g, don);
  if (!f.mo && !cu) return loi('DONG', { bang: b.ten });
  if (cu && (cu.TT === 'DUYET' || cu.TT === 'DANG')) return loi('DA_DUYET');
  const { tra, dong, thieu } = docTra(f.cau, q.tra); if (!don || !Number.isInteger(stt) || stt < 1) thieu.push('stt');
  if (thieu.length) return loi('THIEU', { thieu });
  const trung = await nho.trong(() => tenTrung(g, tra.ingame, tra.zalo, don)); if (trung) return loi('TRUNG', { trung });
  if (!(await trongNho(g, don)).includes(stt)) return loi('STT_HET', { trong: await trongNho(g, don) });
  const ma = cu && cu.STT === stt && cu.Ingame === tra.ingame && cu.Zalo === tra.zalo ? cu.Ma : await maMoi(stt, tra.ingame, tra.zalo, g);
  const d = { TT: 'CHO', STT: stt, Ingame: tra.ingame, Zalo: tra.zalo, Tra: tra, Dong: dong, Ma: ma, Ly_Do: '', Gui_Luc: nay(), Zalo_User_ID: (cu && cu.Zalo_User_ID) || '', Zalo_Chat_ID: (cu && cu.Zalo_Chat_ID) || '' };
  const kq = await nho.ghi([g], ['don'], () => dbio.db().runTransaction(async t => {
    const s = await t.get(refGiu(g, stt)), x = await t.get(refDon(g, don)), tv = await t.get(goc(g).collection('thanh_vien').doc(String(stt)));
    const y = x.exists ? x.data() : null; if (y && (y.TT === 'DUYET' || y.TT === 'DANG')) return 'DA_DUYET';
    if ((s.exists && conGiu(s.data(), don)) || (tv.exists && tv.data().Status !== 'LEFT')) return 'STT_HET';
    if (y) { d.Zalo_User_ID = y.Zalo_User_ID || ''; d.Zalo_Chat_ID = y.Zalo_Chat_ID || ''; } // Bot co the vua noi xong
    if (y && y.STT !== stt && y.TT === 'CHO') t.delete(refGiu(g, y.STT));
    t.set(refGiu(g, stt), { Don: don, Cho: true, Het_Han: 0 }); t.set(refDon(g, don), d); return '';
  }));
  if (kq) return loi(kq, kq === 'STT_HET' ? { trong: await trongNho(g, don) } : {});
  return { ok: true, don: donRa(Object.assign({ id: don }, d), b) };
}

/* ----- phan thu ky ----- */
async function xemDonMoi(q) {
  const g = q.guild;
  if (q.xong) { const s = await goc(g).collection('don_moi').where('TT', '==', 'DUYET').limit(200).get(); return { ok: true, list: s.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (a.Duyet_Luc < b.Duyet_Luc ? 1 : -1)).map(d => ({ id: d.id, stt: d.STT, ingame: d.Ingame, zalo: d.Zalo, dong: d.Dong || [], luc: d.Duyet_Luc, by: d.Duyet_Boi })) }; }
  const [ds, roster, f] = await Promise.all([dsDon(g), dbio.layRoster(g), layForm(g)]), on = roster.filter(r => r.Status !== 'LEFT'), giong = (a, b) => !!logic.khoa(a) && logic.khoa(a) === logic.khoa(b);
  const trong = await sttTrong(g);
  const list = ds.filter(d => d.TT !== 'TU_CHOI').sort((a, b) => (a.Gui_Luc < b.Gui_Luc ? -1 : 1)).map(d => {
    const cb = [], z = on.find(r => String(r.Zalo_Name || '').split('/').concat(r.Zalo_Name).some(x => giong(x, d.Zalo))), t = on.find(r => giong(r.Ingame_Canonical, d.Ingame)), cu = roster.find(r => r.Status === 'LEFT' && logic.khoaDau(r.Ingame_Canonical) === logic.khoaDau(d.Ingame));
    if (t) cb.push('Tên ingame gần giống STT ' + t.STT + ' - ' + t.Ingame_Canonical + '. Kiểm tra có phải cùng một người không.');
    if (z && z !== t) cb.push('Tên Zalo trùng với STT ' + z.STT + ' - ' + z.Ingame_Canonical + '. Có thể là acc thứ hai, kiểm tra trước khi duyệt.');
    if (cu) cb.push('Người này từng ở bang, STT ' + cu.STT + ', đã rời.');
    return { id: d.id, stt: d.STT, ingame: d.Ingame, zalo: d.Zalo, dong: d.Dong || [], luc: d.Gui_Luc, daNoi: !!d.Zalo_Chat_ID, canhBao: cb };
  });
  return { ok: true, list, mo: f.mo, soTrong: trong.length };
}

const tinTam = (d, b) => 'Đại hiệp đã tạm kích hoạt Bot.\n\nSTT ' + d.STT + ' - ' + d.Ingame + ', bang ' + b.ten + ' đang chờ Thư ký duyệt.\n\nCó kết quả Bot nhắn ngay tại đây.';
const tinDuyet = (b, stt, ma) => 'Thư ký đã duyệt, chào mừng đại hiệp vào bang ' + b.ten + '!\n\nSTT của bạn: ' + stt + '\n\nTừ nay Chấm công & Lương bạn hãy xem tại trang này mỗi ngày:\n' + logic.LINK_APP + '#xem=' + ma + '\n\nNếu có sai sót hãy liên hệ Thư ký để kiểm tra.';
const tinTuChoi = (d, b) => 'Thông tin của đại hiệp vào bang ' + b.ten + ' chưa được duyệt.' + (d.Ly_Do ? '\n\nLý do: ' + d.Ly_Do : '') + '\n\nBấm link để sửa và gửi lại:\n' + linkForm(b.id);
async function nhan(d, tin) { if (!d.Zalo_Chat_ID) return 'CHUA_NOI'; try { return (await zalo.guiTinZalo(d.Zalo_Chat_ID, tin)).ok ? 'DA_NHAN' : 'LOI'; } catch (e) { return 'LOI'; } }

/** Giu don de xu ly, chong 2 nguoi bam cung luc */
async function layDonDeDuyet(g, id) {
  const ref = refDon(g, idDon(id) || 'x');
  return dbio.db().runTransaction(async t => {
    const s = await t.get(ref), d = s.exists ? s.data() : null;
    if (!d) throw new Error('Không tìm thấy đơn này');
    if (d.TT === 'DUYET') throw new Error('Đơn này đã được duyệt');
    if (d.TT === 'TU_CHOI') throw new Error('Đơn này đã bị từ chối');
    if (d.TT === 'DANG' && Date.now() - Number(d.Dang_Luc) < KET) throw new Error('Đơn này đang được người khác xử lý');
    t.set(ref, { TT: 'DANG', Dang_Luc: Date.now() }, { merge: true }); return Object.assign({ id: s.id }, d);
  });
}
/** Duyet: dua nguoi nay vao danh sach bang, noi Zalo da tam kich hoat va nhan tin ket qua. q: { guild, id, stt? } (stt: doi so khac neu so cu da co nguoi) */
async function duyetDon(q, by) {
  const g = q.guild, b = (await dbio.moiBang()).find(x => x.id === g), d = await layDonDeDuyet(g, q.id), ref = refDon(g, d.id), tra = () => ref.set({ TT: 'CHO' }, { merge: true });
  let ma, stt;
  try {
    stt = q.stt ? Number(q.stt) : d.STT;
    const roster = await dbio.layRoster(g), k = logic.khoaDau(d.Ingame), trung = roster.find(r => r.Status !== 'LEFT' && logic.khoaDau(r.Ingame_Canonical) === k), cho = roster.find(r => r.STT === stt), trong = await sttTrong(g, d.id);
    if (trung && trung.STT === stt && trung.Activation_Code === d.Ma) { ma = d.Ma; } // lan truoc da ghi xong thanh vien roi moi loi
    else {
      if (trung) throw new Error('Tên ' + d.Ingame + ' đã có trong bang ở STT ' + trung.STT);
      if (!trong.includes(stt)) { await tra(); return loi('STT_HET', { stt, trong }); }
      ma = stt === d.STT ? d.Ma : await maMoi(stt, d.Ingame, d.Zalo, g);
      const T = d.Tra || {}, moi = { Discord_Raw: [stt, d.Ingame, d.Zalo].join(' - '), Ingame_Canonical: d.Ingame, Zalo_Name: d.Zalo, Phai: logic.chuanPhai(T.phai || ''), Cap: String(T.cap || ''), Vai_Tro: '', He_So: '', Status: 'ACTIVE', Activation_Code: ma, Vao_Luc: nay() };
      if (d.Zalo_User_ID) { await zalo.goNoiCu(d.Zalo_User_ID); Object.assign(moi, { Zalo_User_ID: d.Zalo_User_ID, Zalo_Chat_ID: d.Zalo_Chat_ID, Activated_At: nay() }); }
      if (cho) { // so cua nguoi da roi: chuyen nguoi cu cung toan bo cong, luong cu sang so luu tru tu 1001 tro len, nguoi moi bat dau trang
        const luu = Math.max(1000, ...roster.map(r => Number(r.STT))) + 1, X = Object.assign({}, cho); delete X.STT;
        await dbio.doiSTT(g, stt, luu, false, [[luu, Object.assign(X, { STT_Cu: stt })], [stt, moi]]);
      } else await dbio.ghiThanhVien(g, stt, moi);
    }
  } catch (e) { await tra(); throw e; }
  await ref.set({ TT: 'DUYET', STT: stt, Ma: ma, Duyet_Luc: nay(), Duyet_Boi: by }, { merge: true });
  await refGiu(g, d.STT).delete(); if (stt !== d.STT) await refGiu(g, stt).delete();
  const moiNhat = (await ref.get()).data(); // kich hoat Bot dung luc dang duyet
  if (moiNhat.Zalo_User_ID && !d.Zalo_User_ID) { await zalo.goNoiCu(moiNhat.Zalo_User_ID); await dbio.suaThanhVien(g, stt, { Zalo_User_ID: moiNhat.Zalo_User_ID, Zalo_Chat_ID: moiNhat.Zalo_Chat_ID, Activated_At: nay() }); }
  return { ok: true, stt, ingame: d.Ingame, tin: await nhan(moiNhat, tinDuyet(b, stt, ma)) };
}
async function tuChoiDon(q, by) {
  const g = q.guild, b = (await dbio.moiBang()).find(x => x.id === g), d = await layDonDeDuyet(g, q.id); d.Ly_Do = gonChu(q.lyDo, 200);
  await refDon(g, d.id).set({ TT: 'TU_CHOI', Ly_Do: d.Ly_Do, Duyet_Luc: nay(), Duyet_Boi: by }, { merge: true }); await refGiu(g, d.STT).delete();
  return { ok: true, ingame: d.Ingame, tin: await nhan((await refDon(g, d.id).get()).data(), tinTuChoi(d, b)) };
}

/* ----- phan Zalo Bot goi ----- */
async function timDonTheoMa(ma, bangs) {
  for (const b of bangs) { const s = await goc(b.id).collection('don_moi').where('Ma', '==', ma).get(); for (const x of s.docs) if (x.data().TT !== 'DUYET') return { b, d: Object.assign({ id: x.id }, x.data()) }; }
  return null;
}
/** Don dang cho cua bang khop voi: uid (Zalo da tam noi) | ten (ten Zalo) | tu (STT, ten ingame hoac ten Zalo) */
async function timDonCho(g, { uid, ten, tu }) {
  const L = await nho.trong(() => choDuyet(g)); if (uid) return L.filter(d => d.Zalo_User_ID === uid);
  const v = String(ten || tu || '').trim(), k = logic.khoa(v), giong = s => (k ? logic.khoa(s) === k : String(s).toLowerCase() === v.toLowerCase()); if (!v) return [];
  const so = tu && /^\d{1,4}$/.test(v) ? L.filter(d => d.STT === Number(v)) : [];
  return so.length ? so : L.filter(d => giong(d.Zalo) || (tu && giong(d.Ingame)));
}
async function tamNoi(b, d, uid, cid) {
  if (d.Zalo_User_ID && String(d.Zalo_User_ID) !== uid) return { st: 'CO_CHU', tin: 'STT ' + d.STT + ' - ' + d.Ingame + '\nNgười này đã được một tài khoản Zalo khác kích hoạt. Nếu đúng là bạn, nhắn thư ký để gỡ.' };
  if (!d.Zalo_User_ID) await nho.ghi([b.id], ['don'], () => refDon(b.id, d.id).set({ Zalo_User_ID: uid, Zalo_Chat_ID: cid }, { merge: true }));
  return d.TT === 'TU_CHOI' ? { st: 'DON_TU_CHOI', tin: tinTuChoi(d, b) } : { st: 'TAM_KICH_HOAT', tin: tinTam(d, b) };
}

/* ----- trang Quan ly bang ----- */
async function dsBangTT(u) {
  const ds = await require('./bang').dsBang(u);
  return { ok: true, list: await Promise.all(ds.map(async b => {
    const o = { id: b.id, ten: b.ten, active: b.active !== false }; if (!o.active) return o;
    const [r, cfg, don] = await Promise.all([dbio.layRoster(b.id), dbio.cauHinh(b.id), b.quyen.indexOf('CHAM_CONG') >= 0 ? choDuyet(b.id) : []]);
    return Object.assign(o, { soNguoi: r.filter(x => x.Status !== 'LEFT').length, coLuong: logic.bat(cfg.Tinh_Luong), cach: cfg.Cach_Chia || 'TONG', cho: don.length });
  })) };
}
async function xemBangCT(q) {
  const g = q.guild, [r, cfg, lich, f, don] = await Promise.all([dbio.layRoster(g), dbio.cauHinh(g), dbio.layLichHoatDong(g), layForm(g), choDuyet(g)]);
  return { ok: true, soNguoi: r.filter(x => x.Status !== 'LEFT').length, hoatDong: Array.from(new Set(lich.filter(e => e.An !== true && logic.bat(e.Active)).map(e => e.Ten_Hoat_Dong).filter(Boolean))), coLuong: logic.bat(cfg.Tinh_Luong), cach: cfg.Cach_Chia || 'TONG', nguoiXem: cfg.Hien_Thi_CT_Nguoi_Choi || 'TONG', thuTu: cfg.Thu_Tu_Ten_Anh || 'INGAME_ZALO', formMo: f.mo, cho: don.length };
}

module.exports = { moForm, xemDon, kiemTenMoi, giuStt, guiForm, xemForm, luuForm, xemDonMoi, duyetDon, tuChoiDon, choDuyet, timDonTheoMa, timDonCho, tamNoi, dsBangTT, xemBangCT, CAU_MAU };
