"use strict";
// Diem vao cua Cloud Functions. Chi dua len 4 ham dang dung: api (toan bo app), zaloRelay (Make goi), giuNong, guiTinTheoLich.
// Cac ham cu con lai trong index.js deu da co trong api, KHONG dua len nua: moi ham la 1 lan dong goi + 1 dia chi cong khai, vua ton phut dong goi vua them cho de bi pha.
// Bo hen gio gui tin Zalo dung ban moi trong canh_bao.js
// (gui lich tuan, giu phieu luong khi chua chot, gui phieu dang giu, nhac chot luong). index.js phai nap truoc vi no goi initializeApp().
require("./tai_nguyen"); // gan bo dem luot doc ghi truoc khi co lenh nao chay
const { api, zaloRelay, giuNong } = require("./index");
Object.assign(exports, { api, zaloRelay, giuNong });
const { onSchedule } = require("firebase-functions/v2/scheduler");
exports.guiTinTheoLich = onSchedule({ schedule: "every 15 minutes", timeZone: "Asia/Ho_Chi_Minh", timeoutSeconds: 540, secrets: ["ZALO_BOT_TOKEN"] }, async () => {
  const tn = require("./tai_nguyen"); await tn.theo("_nen", () => require("./canh_bao").chayLich());
  const vn = new Date(Date.now() + 7 * 36e5); // 3 gio sang moi ngay: don nhat ky, so dem tai nguyen, luot xem qua 2 tuan
  if (vn.getUTCHours() === 3 && vn.getUTCMinutes() < 15) {
    await Promise.all([require("./nhat_ky").donCu(), tn.donCu()]);
    if (vn.getUTCDay() === 1) await require("./luot_xem").donCu();
  }
  if ([3, 4, 5].indexOf(vn.getUTCHours()) >= 0 && vn.getUTCMinutes() < 15) { // sao luu luc 3 gio; hong thi 4 gio, 5 gio thu lai
    const nk = require("./nhat_ky"), r = await tn.theo("_saoLuu", () => require("./sao_luu_dem").chay()).catch(e => { console.error("[sao_luu_dem]", e); return { ok: false, loi: ["cả hệ thống"] }; });
    if (r.ok) await nk.tuDong("Sao lưu dữ liệu " + r.soBang + " bang, " + r.dong.toLocaleString("vi-VN") + " dòng"); else if (!r.daCo) await nk.tuDong("Sao lưu chưa xong: " + r.loi.join(", "));
  }
  await tn.xa(60);
});
