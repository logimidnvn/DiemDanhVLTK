const { setGlobalOptions } = require("firebase-functions/v2");
const { onRequest: onRequestGoc } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
// Dat vung chay cung khu vuc voi Firestore (asia-southeast1) de giam do tre, thay vi mac dinh us-central1
// maxInstances: chan tran de su co hay bi goi don dap khong lam tang tien; 10 may x 80 luot cung luc la du cho 2 bang
setGlobalOptions({ region: "asia-southeast1", maxInstances: 10 });
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { chamBangTay, xoaCongHD, suaCong, duyet, congTen } = require("./cham_cong");
const { xemLuongTuan } = require("./luong");
const members = require("./members");
const payroll = require("./payroll");
const mauTin = require("./mau_tin");
const auth = require("./auth");
const bang = require("./bang");
const api = require("./api");
const zalo = require("./zalo");
const dbio = require("./db");
const logic = require("./logic_thuan");
const thongbao = require("./thongbao");
const nho = require("./nho_dem");
const lichGui = require("./lichgui");

initializeApp();
const db = getFirestore();

/** Boc onRequest de tu dong cho phep goi tu trinh duyet (CORS) - frontend (GitHub Pages / artifact test) goi API khac domain nen can cai nay.
 * opts (tuy chon): { secrets: [...] } - ten cac Secret Manager secret can duoc bom vao process.env.<TEN> luc chay (vd ZALO_BOT_TOKEN, RELAY_SECRET).
 * Tao bang: firebase functions:secrets:set TEN (nhap gia tri khi duoc hoi, KHONG dua vao file/commit). */
function onRequest(handler, opts) {
  const { tuLo, ...cai } = opts || {};
  return onRequestGoc(cai, (req, res) => {
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.set("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") { res.status(204).send(""); return; }
    // Cac cong cu (ngoai 'api'): co the ghi du lieu nen bao bo nho dem doc lai truoc khi tra loi
    const g = req.method === "POST" && req.body && typeof req.body === "object" && req.body.guild;
    if (!tuLo && typeof g === "string" && g) {
      const tra = res.json.bind(res);
      res.json = o => nho.tang(g).catch(e => console.error("[nho_dem]", e && e.message)).then(() => tra(o));
    }
    return handler(req, res);
  });
}

/** Xac thuc + kiem tra quyen cho 1 request API. q phai co {user, key}. Tra ve { user } neu OK, hoac gui loi JSON va tra ve null neu khong du quyen. */
async function kiemTraQuyen(q, res, hanhDong, guild) {
  const u = await auth.xacThuc({ user: q.user, key: q.key });
  if (!u) { res.status(401).json({ ok: false, code: "SAI_DANG_NHAP" }); return null; }
  const cap = await auth.capCua(u, guild);
  if (cap.indexOf(auth.QUYEN[hanhDong]) < 0) { res.status(403).json({ ok: false, code: "KHONG_CO_QUYEN" }); return null; }
  return { user: u };
}

// Function test: ghi 1 dong vao Firestore va doc lai, de xac nhan duong day thong suot
// Khoi tao tai khoan CHU dau tien (chi chay duoc 1 lan, khong can dang nhap truoc)
// POST { user, ten, matKhau }
exports.khoiTaoChu = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    res.json(await auth.khoiTaoChu(req.body || {}));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Tao tai khoan moi (chi tai khoan chu goi duoc) - POST { user, key, tenDangNhap, ten, matKhau, quyen }
exports.taoTK = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    const nguoiGoi = await auth.xacThuc({ user: q.user, key: q.key });
    if (!nguoiGoi) return res.status(401).json({ ok: false, code: "SAI_DANG_NHAP" });
    res.json(await auth.taoTK(nguoiGoi, { user: q.tenDangNhap, ten: q.ten, matKhau: q.matKhau, quyen: q.quyen }));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Kiem tra dang nhap dung khong, tra ve thong tin user (khong tra mat khau) - GET/POST { user, key }
exports.dangNhap = onRequest(async (req, res) => {
  try {
    const q = req.method === "POST" ? (req.body || {}) : (req.query || {});
    const u = await auth.xacThuc({ user: q.user, key: q.key });
    if (!u) return res.status(401).json({ ok: false, code: "SAI_DANG_NHAP" });
    res.json({ ok: true, user: auth.lo(u) });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Tao bang hoi moi (chi tai khoan CHU) - POST { user, key, id, ten }
exports.taoBangHoi = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    const nguoiGoi = await auth.xacThuc({ user: q.user, key: q.key });
    if (!nguoiGoi) return res.status(401).json({ ok: false, code: "SAI_DANG_NHAP" });
    res.json(await bang.taoBangHoi(nguoiGoi, q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Sua bang hoi da co (chi tai khoan CHU) - POST { user, key, id, ten?, active? }
exports.suaBangHoi = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    const nguoiGoi = await auth.xacThuc({ user: q.user, key: q.key });
    if (!nguoiGoi) return res.status(401).json({ ok: false, code: "SAI_DANG_NHAP" });
    res.json(await bang.suaBangHoi(nguoiGoi, q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Danh sach bang hoi ma nguoi goi duoc thay - GET/POST { user, key }
exports.dsBang = onRequest(async (req, res) => {
  try {
    const q = req.method === "POST" ? (req.body || {}) : (req.query || {});
    const nguoiGoi = await auth.xacThuc({ user: q.user, key: q.key });
    if (!nguoiGoi) return res.status(401).json({ ok: false, code: "SAI_DANG_NHAP" });
    res.json({ ok: true, ds: await bang.dsBang(nguoiGoi) });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Dispatcher duy nhat cho frontend cu (index.html): tro S.url ve URL cua ham nay
exports.api = onRequest(async (req, res) => {
  try {
    await api.xuLy(req, res);
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
}, { secrets: ["ZALO_BOT_TOKEN"], memory: "512MiB", timeoutSeconds: 300, tuLo: true });

exports.hello = onRequest(async (req, res) => {
  try {
    const ref = db.collection("_test").doc("hello");
    await ref.set({ at: new Date().toISOString(), from: "Cloud Functions" });
    const snap = await ref.get();
    res.json({ ok: true, data: snap.data() });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Giai doan 2: cham cong bang dan danh sach (POST { user, key, guild, eventId, date, text })
exports.chamCong = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.eventId || !q.date) return res.status(400).json({ ok: false, error: "Thiếu guild/eventId/date" });
    const phien = await kiemTraQuyen(q, res, "chamBangTay", q.guild);
    if (!phien) return; // kiemTraQuyen da tra loi 401/403
    const ketQua = await chamBangTay(q, phien.user.ten || phien.user.id);
    res.json(ketQua);
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Xem bang luong 1 tuan (chua chot/khoa) - dung tam quyen xemTongKet (CAP.TINH_LUONG) cho toi khi co quyen rieng
exports.xemLuong = onRequest(async (req, res) => {
  try {
    const q = req.method === "POST" ? (req.body || {}) : (req.query || {});
    if (!q.guild || !q.week) return res.status(400).json({ ok: false, error: "Thiếu guild/week" });
    const phien = await kiemTraQuyen(q, res, "xemTongKet", q.guild);
    if (!phien) return;
    res.json(Object.assign({ ok: true }, await xemLuongTuan(q.guild, q.week)));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Xoa toan bo cong da cham cua 1 hoat dong + 1 ngay (POST { user, key, guild, eventId, date })
exports.xoaCong = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.eventId || !q.date) return res.status(400).json({ ok: false, error: "Thiếu guild/eventId/date" });
    const phien = await kiemTraQuyen(q, res, "xoaCongHD", q.guild);
    if (!phien) return;
    res.json(await xoaCongHD(q, phien.user.ten || phien.user.id));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Sua cong tung o (POST { user, key, guild, doi: [{eventId,date,stt,co}], stt? })
exports.suaCong = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "suaCong", q.guild);
    if (!phien) return;
    res.json(await suaCong(q, phien.user.ten || phien.user.id));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Duyet 1 dong cham_cong dang cho duyet (POST { user, key, guild, logId, stt?, hocAlias? })
exports.duyet = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.logId) return res.status(400).json({ ok: false, error: "Thiếu guild/logId" });
    const phien = await kiemTraQuyen(q, res, "duyet", q.guild);
    if (!phien) return;
    res.json(await duyet(q, phien.user.ten || phien.user.id));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Cham cong nhanh theo danh sach STT da biet (POST { user, key, guild, eventId, date, stts: [] })
exports.congTen = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.eventId || !q.date) return res.status(400).json({ ok: false, error: "Thiếu guild/eventId/date" });
    const phien = await kiemTraQuyen(q, res, "congTen", q.guild);
    if (!phien) return;
    res.json(await congTen(q, phien.user.ten || phien.user.id));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Danh sach thanh vien (GET { guild } hoac POST)
exports.dsThanhVien = onRequest(async (req, res) => {
  try {
    const q = req.method === "POST" ? (req.body || {}) : (req.query || {});
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "dsThanhVien", q.guild);
    if (!phien) return;
    res.json(await members.dsThanhVien(q.guild, q.week));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Them thanh vien (POST { user, key, guild, list?, text?, xacNhan? })
exports.themTV = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "themTV", q.guild);
    if (!phien) return;
    res.json(await members.themTV(q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Nap danh sach tu file da doc san (POST { user, key, guild, list, xacNhan? })
exports.napDanhSach = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "napDanhSach", q.guild);
    if (!phien) return;
    res.json(await members.napDanhSach(q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Xoa toan bo danh sach thanh vien (POST { user, key, guild })
exports.xoaDanhSach = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "xoaDanhSach", q.guild);
    if (!phien) return;
    res.json(await members.xoaDanhSach(q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Sua 1 thanh vien / doi STT / cho roi bang (POST { user, key, guild, stt, ... })
exports.suaTV = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || q.stt == null) return res.status(400).json({ ok: false, error: "Thiếu guild/stt" });
    const phien = await kiemTraQuyen(q, res, "suaTV", q.guild);
    if (!phien) return;
    res.json(await members.suaTV(q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Danh sach vai tro (GET { guild })
exports.dsVaiTro = onRequest(async (req, res) => {
  try {
    const q = req.method === "POST" ? (req.body || {}) : (req.query || {});
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "dsThanhVien", q.guild);
    if (!phien) return;
    res.json({ ok: true, vaiTro: await members.dsVaiTro(q.guild) });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Them/sua/xoa vai tro (POST { user, key, guild, hanhDong: 'them'|'sua'|'xoa', ten, moi?, heSo? })
exports.vaiTro = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.hanhDong) return res.status(400).json({ ok: false, error: "Thiếu guild/hanhDong" });
    const phien = await kiemTraQuyen(q, res, "themVaiTro", q.guild);
    if (!phien) return;
    if (q.hanhDong === "them") return res.json(await members.themVaiTro(q));
    if (q.hanhDong === "sua") return res.json(await members.suaVaiTro(q));
    if (q.hanhDong === "xoa") return res.json(await members.xoaVaiTro(q));
    res.status(400).json({ ok: false, error: "hanhDong không hợp lệ" });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Sinh ma kich hoat cho nguoi chua co (POST { user, key, guild, stt?, reset? })
exports.capMa = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "capMa", q.guild);
    if (!phien) return;
    res.json({ ok: true, codes: await members.sinhMa(q.guild, q.stt, q.reset) });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Chot luong 1 tuan (POST { user, key, guild, week, xacNhanTrong? })
exports.chotLuong = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.week) return res.status(400).json({ ok: false, error: "Thiếu guild/week" });
    const phien = await kiemTraQuyen(q, res, "chotLuong", q.guild);
    if (!phien) return;
    res.json(await payroll.chotLuong(q, phien.user.ten || phien.user.id));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Xem bang luong da chot (khoa) cua 1 tuan (GET { guild, week })
exports.xemDaChot = onRequest(async (req, res) => {
  try {
    const q = req.method === "POST" ? (req.body || {}) : (req.query || {});
    if (!q.guild || !q.week) return res.status(400).json({ ok: false, error: "Thiếu guild/week" });
    const phien = await kiemTraQuyen(q, res, "xemTongKet", q.guild);
    if (!phien) return;
    res.json(await payroll.xemDaChot(q.guild, q.week));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Danh dau da phat luong 1 tuan da chot (POST { user, key, guild, week })
exports.tickPhat = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.week) return res.status(400).json({ ok: false, error: "Thiếu guild/week" });
    const phien = await kiemTraQuyen(q, res, "tickPhat", q.guild);
    if (!phien) return;
    res.json(await payroll.tickPhat(Object.assign({}, q, { by: phien.user.ten || phien.user.id })));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Xem mau tin dang dung (API cu, 1 mau/loai) (GET { guild })
exports.xemMau = onRequest(async (req, res) => {
  try {
    const q = req.method === "POST" ? (req.body || {}) : (req.query || {});
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "xemMau", q.guild);
    if (!phien) return;
    res.json(await mauTin.xemMau(q.guild));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Danh sach mau tin kieu moi, nhieu mau/loai (GET { guild })
exports.dsMauTin = onRequest(async (req, res) => {
  try {
    const q = req.method === "POST" ? (req.body || {}) : (req.query || {});
    if (!q.guild) return res.status(400).json({ ok: false, error: "Thiếu guild" });
    const phien = await kiemTraQuyen(q, res, "dsMauTin", q.guild);
    if (!phien) return;
    res.json(await mauTin.dsMauTin(q.guild));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Them/sua 1 mau tin (POST { user, key, guild, kind, noiDung, ten?, id?, macDinh? })
exports.luuMauTin = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.kind) return res.status(400).json({ ok: false, error: "Thiếu guild/kind" });
    const phien = await kiemTraQuyen(q, res, "luuMauTin", q.guild);
    if (!phien) return;
    res.json(await mauTin.luuMauTin(q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Xoa 1 mau tin (POST { user, key, guild, id })
exports.xoaMauTin = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.id) return res.status(400).json({ ok: false, error: "Thiếu guild/id" });
    const phien = await kiemTraQuyen(q, res, "xoaMauTin", q.guild);
    if (!phien) return;
    res.json(await mauTin.xoaMauTin(q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Luu mau tin API cu, 1 mau/loai (POST { user, key, guild, kind, text })
exports.luuMau = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (!q.guild || !q.kind) return res.status(400).json({ ok: false, error: "Thiếu guild/kind" });
    const phien = await kiemTraQuyen(q, res, "luuMau", q.guild);
    if (!phien) return;
    res.json(await mauTin.luuMau(q));
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Make goi vao day thay vi URL Apps Script cu, giu NGUYEN dang body Make dang gui:
// POST { action: 'zaloUpdate', relaySecret, update }. relaySecret phai khop RELAY_SECRET (Firebase secret),
// khong lien quan den dang nhap user thuong (khong can user/key).
exports.zaloRelay = onRequest(async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Chỉ nhận POST" });
    const q = req.body || {};
    if (q.action !== "zaloUpdate") return res.status(400).json({ ok: false, code: "SAI_HANH_DONG" });
    const s = process.env.RELAY_SECRET;
    if (!s || q.relaySecret !== s) return res.status(403).json({ ok: false, code: "KHONG_CO_QUYEN" });
    const st = await zalo.xuLyTin(q.update);
    res.json({ ok: true, st });
  } catch (e) {
    res.json({ ok: false, code: "LOI", message: String(e.message) });
  }
}, { secrets: ["ZALO_BOT_TOKEN", "RELAY_SECRET"] });

// Gui tin Zalo tu dong theo lich da cai (guilds/{g}/lich_gui): chay moi 15 phut, kiem tra cac lich dang bat
// khop dung thu + khung gio hien tai (gio Viet Nam), gui 1 lan/ngay cho moi lich (danh dau Last_Sent_Day de
// tranh gui trung neu ham chay lai trong cung khung gio). Khong chan tien trinh neu 1 bang/1 lich bi loi.
exports.guiTinTheoLich = onSchedule({ schedule: "every 15 minutes", timeZone: "Asia/Ho_Chi_Minh", timeoutSeconds: 540, secrets: ["ZALO_BOT_TOKEN"] }, async () => {
  const vn = new Date(Date.now() + 7 * 3600 * 1000); // quy doi gio UTC -> gio VN (UTC+7)
  for (const g of await dbio.dsBangActive()) {
    try {
      const snap = await dbio.db().collection("guilds").doc(g).collection("lich_gui").where("Active", "==", true).get();
      for (const d of snap.docs) {
        const l = d.data(), t = lichGui.toiGio(l, vn);
        if (!t) continue;
        await d.ref.set({ Last_Sent_Day: t.ngay, Last_Sent_Week: t.week }, { merge: true }); // danh dau truoc de tranh goi 2 lan neu gui cham
        try {
          await nho.ghi([g], ["khac"], () => thongbao.guiNgay({ guild: g, kind: l.Loai, week: t.week }, "he_thong"));
        } catch (e) {
          console.error("[guiTinTheoLich] loi gui", g, l.Loai, e && e.message);
        }
      }
    } catch (e) {
      console.error("[guiTinTheoLich] loi bang", g, e && e.message);
    }
  }
});

// Giu "am" ham dispatcher 'api' (gui 1 request vo hai moi 5 phut) de tranh cold-start lam cham trang,
// khong can tra tien minInstances. Chay mien phi trong han muc Cloud Scheduler + Cloud Functions.
exports.giuNong = onSchedule("*/5 * * * *", async () => {
  try {
    await fetch("https://asia-southeast1-diemdanhvltk-909a8.cloudfunctions.net/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toi", user: "_giu_nong_", key: "_giu_nong_" })
    });
  } catch (e) {
    console.log("giuNong: khong goi duoc (khong sao, chi la ping giu am)", e.message);
  }
});
