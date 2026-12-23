'use strict';
const assert = require('assert');
const dbio = require('./db');
const members = require('./members');

let chamCongLuuTru = [], roster = [];

dbio.layTuanChot = async (g, w) => null;
dbio.layRoster = async (g) => roster;
dbio.ghiThanhVien = async (g, stt, data) => { roster.push(Object.assign({ STT: stt }, data)); };
dbio.db = () => ({
  collection: () => ({
    doc: () => ({
      collection: () => ({
        doc(id) {
          return {
            async get() {
              const row = chamCongLuuTru.find(r => r._id === id);
              return { exists: !!row, data: () => { const c = Object.assign({}, row); delete c._id; return c; } };
            },
            async update(patch) { const row = chamCongLuuTru.find(r => r._id === id); if (row) Object.assign(row, patch); }
          };
        }
      })
    })
  })
});

members.sinhMa = async (g, stt) => [{ stt, code: stt + '_test_001' }];

const { duyetThem } = require('./cham_cong');

function reset() {
  chamCongLuuTru = [{ _id: 'log1', Guild_ID: 'G1', Date: '2026-12-02', Status: 'NEED_REVIEW', Raw_Text: '9 - Người Mới - Zalo Phụ' }];
  roster = [{ STT: 1, Ingame_Canonical: 'Long Kiếm', Status: 'ACTIVE' }, { STT: 3, Ingame_Canonical: 'Hai', Status: 'ACTIVE' }];
}

async function test_them_moi_tu_dong_doc_raw_text() {
  reset();
  const r = await duyetThem({ guild: 'G1', logId: 'log1' }, 'tester');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.stt, 9); // lay tu "9 -" dau Raw_Text
  assert.strictEqual(r.ingame, 'Người Mới');
  assert.strictEqual(r.zalo, 'Zalo Phụ');
  assert.strictEqual(chamCongLuuTru[0].Status, 'OK');
  assert.strictEqual(chamCongLuuTru[0].STT, 9);
  assert.strictEqual(roster.find(x => x.STT === 9).Ingame_Canonical, 'Người Mới');
  assert.ok(r.ma, 'phai tra ve ma kich hoat');
  console.log('test_them_moi_tu_dong_doc_raw_text: PASS');
}

async function test_them_moi_ghi_de_ten_va_tu_cap_stt() {
  reset();
  chamCongLuuTru[0].Raw_Text = 'chu linh tinh khong co so';
  const r = await duyetThem({ guild: 'G1', logId: 'log1', ingame: 'Tên Tự Gõ', zalo: 'Zalo Tự Gõ' }, 'tester');
  assert.strictEqual(r.stt, 4); // max(1,3)+1
  assert.strictEqual(r.ingame, 'Tên Tự Gõ');
  console.log('test_them_moi_ghi_de_ten_va_tu_cap_stt: PASS');
}

async function test_tu_choi_neu_ten_da_co() {
  reset();
  chamCongLuuTru[0].Raw_Text = '9 - Long Kiếm';
  let err = null;
  try { await duyetThem({ guild: 'G1', logId: 'log1' }, 'tester'); } catch (e) { err = e; }
  assert(err && /đã có trong danh sách/.test(err.message));
  console.log('test_tu_choi_neu_ten_da_co: PASS');
}

async function test_tu_choi_neu_stt_da_co() {
  reset();
  let err = null;
  try { await duyetThem({ guild: 'G1', logId: 'log1', stt: 3 }, 'tester'); } catch (e) { err = e; }
  assert(err && /đã có/.test(err.message));
  console.log('test_tu_choi_neu_stt_da_co: PASS');
}

async function test_tu_choi_neu_thieu_ten() {
  reset();
  chamCongLuuTru[0].Raw_Text = '99';
  let err = null;
  try { await duyetThem({ guild: 'G1', logId: 'log1' }, 'tester'); } catch (e) { err = e; }
  assert(err && /Thiếu tên ingame/.test(err.message));
  console.log('test_tu_choi_neu_thieu_ten: PASS');
}

async function test_tu_choi_neu_khong_con_cho_duyet() {
  reset();
  chamCongLuuTru[0].Status = 'OK';
  let err = null;
  try { await duyetThem({ guild: 'G1', logId: 'log1' }, 'tester'); } catch (e) { err = e; }
  assert(err && /không còn chờ duyệt/.test(err.message));
  console.log('test_tu_choi_neu_khong_con_cho_duyet: PASS');
}

(async () => {
  await test_them_moi_tu_dong_doc_raw_text();
  await test_them_moi_ghi_de_ten_va_tu_cap_stt();
  await test_tu_choi_neu_ten_da_co();
  await test_tu_choi_neu_stt_da_co();
  await test_tu_choi_neu_thieu_ten();
  await test_tu_choi_neu_khong_con_cho_duyet();
  console.log('test_duyet_them.js: TAT CA PASS');
})().catch(e => { console.error(e); process.exit(1); });
