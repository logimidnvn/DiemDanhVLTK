"use strict";
// Diem vao cua Cloud Functions. Chi dua len 4 ham dang dung: api (toan bo app), zaloRelay (Make goi), giuNong, guiTinTheoLich.
// Cac ham cu con lai trong index.js deu da co trong api, KHONG dua len nua: moi ham la 1 lan dong goi + 1 dia chi cong khai, vua ton phut dong goi vua them cho de bi pha.
// Bo hen gio gui tin Zalo dung ban moi trong canh_bao.js
// (gui lich tuan, giu phieu luong khi chua chot, gui phieu dang giu, nhac chot luong). index.js phai nap truoc vi no goi initializeApp().
const { api, zaloRelay, giuNong } = require("./index");
Object.assign(exports, { api, zaloRelay, giuNong });
const { onSchedule } = require("firebase-functions/v2/scheduler");
exports.guiTinTheoLich = onSchedule({ schedule: "every 15 minutes", timeZone: "Asia/Ho_Chi_Minh", timeoutSeconds: 540, secrets: ["ZALO_BOT_TOKEN"] }, () => require("./canh_bao").chayLich());
