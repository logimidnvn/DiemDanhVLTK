"use strict";
// Diem vao cua Cloud Functions: moi ham o index.js, rieng bo hen gio gui tin Zalo dung ban moi trong canh_bao.js
// (gui lich tuan, giu phieu luong khi chua chot, gui phieu dang giu, nhac chot luong). index.js phai nap truoc vi no goi initializeApp().
Object.assign(exports, require("./index"));
const { onSchedule } = require("firebase-functions/v2/scheduler");
exports.guiTinTheoLich = onSchedule({ schedule: "every 15 minutes", timeZone: "Asia/Ho_Chi_Minh", timeoutSeconds: 540, secrets: ["ZALO_BOT_TOKEN"] }, () => require("./canh_bao").chayLich());
