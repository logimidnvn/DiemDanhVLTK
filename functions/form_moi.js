// Form thu thap thong tin nguoi moi, moi bang mot form rieng (link #moi=<id bang>), va viec thu ky duyet vao danh sach bang.
//  - guilds/{g}/cau_hinh/form : { Mo, Cau } noi dung form. Chua co doc nay thi dung form mau CAU_MAU, nen bang moi tao co form ngay.
//  - guilds/{g}/don_moi/{id}  : 1 don. id la chuoi ngau nhien chi may cua nguoi dien giu. TT: CHO | DANG (dang duyet) | TU_CHOI | DUYET.
//  - guilds/{g}/giu_stt/{stt} : STT da cap ngau nhien cho 1 don, giu toi khi don do duoc duyet hoac tu choi.
// Nguoi trong don CHUA nam trong thanh_vien nen khong anh huong cham cong va luong cho toi khi duyet.
'use strict';
const crypto = require('crypto');
const logic = require('./logic_thuan');
const dbio = require('./db');
const nho = require('./nho_dem');
const auth = require('./auth');
const zalo = require('./zalo');
const nd = require('./nhan_dien');

const STT_TOI_DA = 100, DU_BI = 20, /* so du bi 101-120, danh cho nguoi roi bang vao lai */ KET = 6e4; // don ket o DANG qua 60 giay thi duyet lai duoc
const CO_DINH = ['zalo', 'ingame'], KIEU = ['CHU', 'SO', 'MOT', 'NHIEU'];
const c = (id, ten, ghiChu, kieu, lc, khac) => ({ id, ten, ghiChu, kieu, lc: lc || [], khac: !!khac, bat: true });
const CAU_MAU = [
  c('zalo', 'Tên Zalo', 'Viết đúng chính tả, chữ cái viết hoa, có dấu như tên Zalo', 'CHU'),
  c('ingame', 'Tên nhân vật trong game', 'Kiểm tra tên Ingame, viết đúng chính tả, dấu câu, chữ cái hoa để làm bảng lương chính xác', 'CHU'),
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
/** Kiem tra danh sach cau hoi truoc khi luu. Hai cau zalo, ingame luon co, dung dau, luon bat buoc; chi sua duoc ghi chu */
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
  if (ra.length > 32) throw new Error('Tối đa 30 câu hỏi');
  return ra;
}
/* ----- cau tra loi cua form nam tren thanh vien: Tra_Form, Form_Luc. Cap, mon phai, luc tay, ten, Zalo co o rieng nen khong chep vao day ----- */
const O_RIENG = ['zalo', 'ingame', 'cap', 'phai', 'luctay'];
const hoSo = tra => Object.fromEntries(Object.entries(tra || {}).filter(([k, v]) => O_RIENG.indexOf(k.replace(/_khac$/, '')) < 0 && (Array.isArray(v) ? v.length : v)));
/** Bo loc cua trang Thanh vien: tra noi dung cau hoi. Lan dau o moi bang thi chep cau tra loi cua cac form da duyet truoc day sang thanh vien */
async function xemLoc(q) {
  const g = q.guild, s = await refForm(g).get(), d = s.exists ? s.data() : {}, cau = Array.isArray(d.Cau) && d.Cau.length ? d.Cau : CAU_MAU; if (d.Da_Nap) return { ok: true, cau, nap: 0 };
  const [don, R] = await Promise.all([goc(g).collection('don_moi').where('TT', '==', 'DUYET').get(), dbio.layRoster(g)]), viec = new Map(), ten = x => [x.Ingame_Canonical].concat(String(x.Aliases || '').split('|')).filter(Boolean).map(logic.khoaDau);
  don.docs.map(x => x.data()).filter(x => !x.Loai && x.Tra).sort((a, b) => (a.Duyet_Luc < b.Duyet_Luc ? -1 : 1)).forEach(x => {
    const k = logic.khoaDau(x.Ingame), L = R.filter(r => ten(r).indexOf(k) >= 0), r = L.find(y => Number(y.STT) === Number(x.STT)) || (L.length === 1 ? L[0] : null); if (!r || r.Form_Luc) return;
    viec.set(Number(r.STT), { Tra_Form: hoSo(x.Tra), Form_Luc: x.Gui_Luc || x.Duyet_Luc || nay(), ...(!r.Luc_Tay && /^\d/.test(x.Tra.luctay || '') ? { Luc_Tay: String(x.Tra.luctay) } : {}) });
  });
  if (viec.size) await nho.ghi([g], ['khac'], () => Promise.all(Array.from(viec, ([stt, p]) => dbio.suaThanhVien(g, stt, p))));
  await refForm(g).set({ Da_Nap: true }, { merge: true }); return { ok: true, cau, nap: viec.size };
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
  const s = await nho.doc(g, 'don', 'don_moi', () => goc(g).collection('don_moi').where('TT', 'in', ['CHO', 'DANG', 'TU_CHOI']).get(), { col: 'don_moi', loc: d => ['CHO', 'DANG', 'TU_CHOI'].indexOf(d.TT) >= 0 });
  return s.docs.map(d => Object.assign({ id: d.id }, d.data()));
}
const choDuyet = async g => (await dsDon(g)).filter(d => d.TT !== 'TU_CHOI');
const conGiu = (d, don) => !!d && d.Don !== don;

/** Cac STT 1-100 con trong. Nguoi roi bang tra so ngay: ai nhan so thi cong, luong cua nguoi cu (ca tuan chua chot) chuyen sang so luu tru (db.thayNguoi). don: so ma chinh don nay dang giu van tinh la con */
async function sttTrong(g, don, tu = 1, den = STT_TOI_DA) {
  const [roster, giu] = await Promise.all([dbio.layRoster(g), nho.doc(g, 'don', 'giu_stt', () => goc(g).collection('giu_stt').get(), { col: 'giu_stt', loc: () => true })]);
  const ban = {}; giu.docs.forEach(d => { if (conGiu(d.data(), don)) ban[d.id] = 1; });
  roster.forEach(r => { if (r.Status !== 'LEFT') ban[r.STT] = 1; });
  const ra = [];
  for (let s = tu; s <= den; s++) if (!ban[s]) ra.push(s);
  return ra;
}

const sttDuBi = (g, don) => sttTrong(g, don, STT_TOI_DA + 1, STT_TOI_DA + DU_BI);

/* ----- phan nguoi choi, khong can tai khoan ----- */
async function bangMo(q) {
  const g = String(q.guild || ''); if (!/^\w{1,40}$/.test(g)) return null;
  return (await dbio.bangGan()).find(b => b.id === g && b.active !== false) || null;
}
async function docDon(g, id) { if (!idDon(id)) return null; const s = await refDon(g, id).get(); return s.exists ? Object.assign({ id }, s.data()) : null; }
const donRa = (d, b) => (d ? { id: d.id, tt: d.TT === 'DANG' ? 'CHO' : d.TT, stt: d.STT, tra: d.Tra, dong: d.Dong || [], lyDo: d.Ly_Do || '', ma: d.Ma, daNoi: !!d.Zalo_Chat_ID, bang: b.ten, ...(d.Loai ? { loai: d.Loai, nguoi: { k: d.Nguoi.s, so: d.Nguoi.so, ten: d.Nguoi.t, zalo: d.Nguoi.z } } : {}) } : null);

/** Mo form: noi dung cau hoi, so con trong va don cu cua may nay (neu co) */
async function moForm(q) {
  const b = await bangMo(q); if (!b) return loi('KHONG_CO_BANG');
  const [f, d] = await Promise.all([layForm(b.id), docDon(b.id, q.don)]);
  if (!f.mo && !d) return loi('DONG', { bang: b.ten, cau: f.cau }); // nguoi cu van gui duoc khi bang ngung nhan nguoi moi
  return { ok: true, mo: f.mo, bang: b.ten, cau: f.cau, het: !d && !(await sttTrong(b.id)).length, don: donRa(d, b) };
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
/** Lam sach cau tra loi. Tra ve { tra, dong, thieu } (thieu: id cau bat buoc con trong, theo thu tu form) */
function docTra(cau, vao) {
  const tra = {}, dong = [], thieu = []; vao = vao && typeof vao === 'object' ? vao : {};
  for (const x of cau) {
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
/** Gui don hoac gui lai sau khi sua. STT tu cap ngau nhien trong cac so con trong; sua don thi giu so cu neu con. q: { guild, don?, tra } */
async function guiForm(q) {
  const b = await bangMo(q); if (!b) return loi('KHONG_CO_BANG');
  const g = b.id, f = await layForm(g), cu = await docDon(g, q.don), don = cu ? cu.id : crypto.randomUUID();
  if (!f.mo && !cu) return loi('DONG', { bang: b.ten });
  if (cu && cu.Loai) return loi('DA_DUYET'); if (cu && (cu.TT === 'DUYET' || cu.TT === 'DANG')) return loi('DA_DUYET');
  const { tra, dong, thieu } = docTra(f.cau, q.tra); if (thieu.length) return loi('THIEU', { thieu });
  const trung = await nho.trong(() => tenTrung(g, tra.ingame, tra.zalo, don)); if (trung) return loi('TRUNG', { trung });
  for (let lan = 0; lan < 8; lan++) {
    const trong = await trongNho(g, don); if (!trong.length) return loi('HET_SO');
    const stt = cu && trong.includes(cu.STT) && !lan ? cu.STT : trong[crypto.randomInt(trong.length)];
    const ma = cu && cu.STT === stt && cu.Ingame === tra.ingame && cu.Zalo === tra.zalo ? cu.Ma : await maMoi(stt, tra.ingame, tra.zalo, g);
    const kq = await nho.ghi([g], ['don'], () => dbio.db().runTransaction(async t => {
      const s = await t.get(refGiu(g, stt)), x = await t.get(refDon(g, don)), tv = await t.get(goc(g).collection('thanh_vien').doc(String(stt)));
      const y = x.exists ? x.data() : null; if (y && (y.TT === 'DUYET' || y.TT === 'DANG')) return 'DA_DUYET';
      if ((s.exists && conGiu(s.data(), don)) || (tv.exists && tv.data().Status !== 'LEFT')) return 'STT_HET';
      const d = { TT: 'CHO', STT: stt, Ingame: tra.ingame, Zalo: tra.zalo, Tra: tra, Dong: dong, Ma: ma, Ly_Do: '', Gui_Luc: nay(), Zalo_User_ID: (y && y.Zalo_User_ID) || '', Zalo_Chat_ID: (y && y.Zalo_Chat_ID) || '' };
      if (y && y.STT !== stt && y.TT === 'CHO') t.delete(refGiu(g, y.STT));
      t.set(refGiu(g, stt), { Don: don }); t.set(refDon(g, don), d); return d;
    }));
    if (kq === 'STT_HET') continue; // nguoi khac vua nhan dung so nay: boc so khac
    return typeof kq === 'string' ? loi(kq) : { ok: true, don: donRa(Object.assign({ id: don }, kq), b) };
  }
  throw new Error('Đang có nhiều người gửi cùng lúc, thử lại sau ít giây');
}

/* ----- phan thu ky ----- */
/** Nguoi da roi bang giong nguoi gui don: trung ten ingame, hoac trung ten Zalo (khi Zalo do khong phai cua ai dang o bang) */
function nguoiCu(roster, d, dangCo) {
  const roi = roster.filter(r => r.Status === 'LEFT'); if (!roi.length) return null; const idx = nd.chuanBi(roi), a = idx.filter(r => nd.dungTen(d.Ingame, r)), b = dangCo ? [] : idx.filter(r => nd.dungZalo(d.Zalo, r)), c = a.find(r => b.indexOf(r) >= 0) || a[a.length - 1] || b[b.length - 1];
  return c ? roi.find(r => Number(r.STT) === c.stt) : null;
}
async function xemDonMoi(q) {
  const g = q.guild;
  if (q.xong) { const s = await goc(g).collection('don_moi').where('TT', '==', 'DUYET').limit(200).get(); return { ok: true, list: s.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (a.Duyet_Luc < b.Duyet_Luc ? 1 : -1)).map(d => ({ id: d.id, loai: d.Loai || '', stt: d.STT, ingame: d.Ingame, zalo: d.Zalo, dong: d.Dong || [], luc: d.Duyet_Luc, by: d.Duyet_Boi })) }; }
  const [ds, roster, f] = await Promise.all([dsDon(g), dbio.layRoster(g), layForm(g)]), on = roster.filter(r => r.Status !== 'LEFT'), giong = (a, b) => !!logic.khoa(a) && logic.khoa(a) === logic.khoa(b);
  const trong = await sttTrong(g);
  const coCu = ds.some(d => d.Loai && d.TT !== 'TU_CHOI'), hs = coCu ? await require('./form_cu').dsHeSo(g) : [], cauTen = Object.fromEntries(f.cau.map(c => [c.id, c.ten]));
  const list = ds.filter(d => d.TT !== 'TU_CHOI').sort((a, b) => (a.Gui_Luc < b.Gui_Luc ? -1 : 1)).map(d => {
    if (d.Loai) return Object.assign({ id: d.id, stt: d.STT, ingame: d.Ingame, zalo: d.Zalo, dong: d.Dong || [], luc: d.Gui_Luc, daNoi: false }, require('./form_cu').theDuyet(roster, d, hs, cauTen), { gop: !!d.Doi });
    const cb = [], z = on.find(r => String(r.Zalo_Name || '').split('/').concat(r.Zalo_Name).some(x => giong(x, d.Zalo))), t = on.find(r => giong(r.Ingame_Canonical, d.Ingame)), cu = nguoiCu(roster, d, z);
    if (t) cb.push('Tên ingame gần giống STT ' + t.STT + ' - ' + t.Ingame_Canonical + '. Kiểm tra có phải cùng một người không.');
    if (z && z !== t) cb.push('Tên Zalo trùng với STT ' + z.STT + ' - ' + z.Ingame_Canonical + '. Có thể là acc thứ hai, kiểm tra trước khi duyệt.');
    if (cu) cb.push('Giống người cũ ' + cu.Ingame_Canonical + (cu.Zalo_Name ? ', Zalo ' + cu.Zalo_Name : '') + ', STT ' + (cu.STT_Cu || cu.STT) + ', đã rời bang.');
    return { id: d.id, stt: d.STT, ingame: d.Ingame, zalo: d.Zalo, dong: d.Dong || [], luc: d.Gui_Luc, daNoi: !!d.Zalo_Chat_ID, canhBao: cb, cu: cu ? Number(cu.STT) : 0 };
  });
  return { ok: true, list, mo: f.mo, soTrong: trong.length, duBi: (await sttDuBi(g)).length };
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
/** Duyet: dua nguoi nay vao danh sach bang, noi Zalo da tam kich hoat va nhan tin ket qua. q: { guild, id, stt?, cu? } (stt: doi so khac neu so cu da co nguoi; cu: STT cua nguoi cu quay lai, cong luong cu di theo) */
async function duyetDon(q, by) {
  const g = q.guild, b = (await dbio.moiBang()).find(x => x.id === g), d = await layDonDeDuyet(g, q.id), ref = refDon(g, d.id), tra = () => ref.set({ TT: 'CHO' }, { merge: true });
  if (d.Loai) return require('./form_cu').duyetCu(q, by, d, b, tra);
  let ma, stt;
  try {
    stt = q.stt ? Number(q.stt) : d.STT;
    const roster = await dbio.layRoster(g), k = logic.khoaDau(d.Ingame), trung = roster.find(r => r.Status !== 'LEFT' && logic.khoaDau(r.Ingame_Canonical) === k), cho = roster.find(r => r.STT === stt), trong = await sttTrong(g, d.id);
    if (trung && trung.STT === stt && trung.Activation_Code === d.Ma) { ma = d.Ma; } // lan truoc da ghi xong thanh vien roi moi loi
    else {
      if (trung) throw new Error('Tên ' + d.Ingame + ' đã có trong bang ở STT ' + trung.STT);
      const cu = q.cu ? roster.find(r => Number(r.STT) === Number(q.cu)) : null; if (q.cu && (!cu || cu.Status !== 'LEFT')) throw new Error('Người cũ này không còn trong danh sách đã rời bang');
      if (!trong.includes(stt) && !(cu && Number(cu.STT) === stt)) { await tra(); return loi('STT_HET', { stt, trong }); }
      ma = stt === d.STT ? d.Ma : await maMoi(stt, d.Ingame, d.Zalo, g);
      const T = d.Tra || {}, moi = { Discord_Raw: [stt, d.Ingame, d.Zalo].join(' - '), Ingame_Canonical: d.Ingame, Zalo_Name: d.Zalo, Phai: logic.chuanPhai(T.phai || ''), Cap: String(T.cap || ''), Vai_Tro: '', He_So: 1, Status: 'ACTIVE', Activation_Code: ma, Vao_Luc: nay(), Tra_Form: hoSo(T), Form_Luc: d.Gui_Luc || nay(), ...(/^\d/.test(T.luctay || '') ? { Luc_Tay: String(T.luctay) } : {}) };
      if (d.Zalo_User_ID) { await zalo.goNoiCu(d.Zalo_User_ID); Object.assign(moi, { Zalo_User_ID: d.Zalo_User_ID, Zalo_Chat_ID: d.Zalo_Chat_ID, Activated_At: nay() }); }
      if (cu) { // nguoi cu quay lai: giu cong, luong, mat khau, he so cu; ten cu thanh cach goi khac
        const X = Object.assign({}, cu); delete X.STT; const ten = logic.khoaDau(cu.Ingame_Canonical) === k ? cu.Aliases || '' : [cu.Aliases, cu.Ingame_Canonical].filter(Boolean).join('|');
        const gop = Object.assign(X, moi, { Aliases: ten, STT_Cu: '', Roi_Luc: '', Vai_Tro: cu.Vai_Tro || '', He_So: cu.He_So == null || cu.He_So === '' ? 1 : cu.He_So });
        if (Number(cu.STT) === stt) await dbio.ghiThanhVien(g, stt, gop);
        else { if (cho) await dbio.thayNguoi(g, stt, roster, cho, null); await dbio.doiSTT(g, Number(cu.STT), stt, false, [[stt, gop], [Number(cu.STT), null]]); }
      } else if (cho) await dbio.thayNguoi(g, stt, roster, cho, moi);
      else await dbio.ghiThanhVien(g, stt, moi);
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
  await refDon(g, d.id).set({ TT: 'TU_CHOI', Ly_Do: d.Ly_Do, Duyet_Luc: nay(), Duyet_Boi: by }, { merge: true }); if (d.Loai !== 'DOI_TEN' && d.Loai !== 'DOI_ACC' && d.Loai !== 'CAP_NHAT') await refGiu(g, d.STT).delete();
  if (d.Loai) return require('./form_cu').tuChoiCu(d, b, await dbio.layRoster(g));
  return { ok: true, ingame: d.Ingame, tin: await nhan((await refDon(g, d.id).get()).data(), tinTuChoi(d, b)) };
}

/* ----- phan Zalo Bot goi ----- */
async function timDonTheoMa(ma, bangs) {
  for (const b of bangs) { const s = await goc(b.id).collection('don_moi').where('Ma', '==', ma).get(); for (const x of s.docs) if (x.data().TT !== 'DUYET') return { b, d: Object.assign({ id: x.id }, x.data()) }; }
  return null;
}
/** Don dang cho cua bang khop voi: uid (Zalo da tam noi) | ten (ten Zalo) | tu (STT, ten ingame hoac ten Zalo) */
async function timDonCho(g, { uid, ten, tu }) {
  const L = (await nho.trong(() => choDuyet(g))).filter(d => !d.Loai); if (uid) return L.filter(d => d.Zalo_User_ID === uid);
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
  const g = q.guild, [r, cfg, lich, f, don, it] = await Promise.all([dbio.layRoster(g), dbio.cauHinh(g), dbio.layLichHoatDong(g), layForm(g), choDuyet(g), require('./it_di').layCai(g)]);
  return { ok: true, itDi: it.bat, soNguoi: r.filter(x => x.Status !== 'LEFT').length, hoatDong: Array.from(new Set(lich.filter(e => e.An !== true && logic.bat(e.Active)).map(e => e.Ten_Hoat_Dong).filter(Boolean))), coLuong: logic.bat(cfg.Tinh_Luong), cach: cfg.Cach_Chia || 'TONG', nguoiXem: cfg.Hien_Thi_CT_Nguoi_Choi || 'TONG', thuTu: cfg.Thu_Tu_Ten_Anh || 'INGAME_ZALO', formMo: f.mo, cho: don.length };
}

module.exports = { bangMo, docDon, donRa, refDon, refGiu, linkForm, sttTrong, sttDuBi, moForm, xemDon, kiemTenMoi, guiForm, xemForm, xemLoc, hoSo, layForm, docTra, O_RIENG, layDonDeDuyet, luuForm, xemDonMoi, duyetDon, tuChoiDon, choDuyet, timDonTheoMa, timDonCho, tamNoi, dsBangTT, xemBangCT, CAU_MAU };
