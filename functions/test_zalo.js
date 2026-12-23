'use strict';
const assert = require('assert');

const dbio = require('./db');
const calls = { sua: [], add: [] };
let rlStore = {}, roster = {}, cfg = {}, guildsActive = [];

dbio.db = () => ({
  collection: (name) => {
    if (name === '_zalo_rl') return {
      doc: (id) => ({
        get: async () => ({ exists: id in rlStore, data: () => rlStore[id] }),
        set: async (v) => { rlStore[id] = v; }
      })
    };
    if (name === 'guilds') return {
      doc: (g) => ({
        collection: (sub) => {
          if (sub === 'thong_bao_log') return {
            add: async (v) => { calls.add.push(Object.assign({ guild: g }, v)); },
            orderBy: () => ({ limit: () => ({ get: async () => ({ docs: (calls.add.filter(x => x.guild === g)).map((x, i) => ({ id: 'tb' + i, data: () => x })) }) }) })
          };
        }
      })
    };
    throw new Error('collection khong duoc mock: ' + name);
  }
});
dbio.dsBangActive = async () => guildsActive;
dbio.layRoster = async (g) => roster[g] || [];
dbio.suaThanhVien = async (g, stt, patch) => { calls.sua.push({ g, stt, patch }); const r = (roster[g] || []).find(x => x.STT === stt); if (r) Object.assign(r, patch); };
dbio.cauHinh = async (g) => cfg[g] || {};

const zalo = require('./zalo');
let sentLog = [];
zalo.zaloGoi = async (method, body) => { sentLog.push({ method, body }); return { http: 200, ok: true, body: {} }; };

function reset() {
  rlStore = {}; calls.sua = []; calls.add = []; sentLog = [];
  guildsActive = ['bkt'];
  roster = { bkt: [{ STT: 5, Ingame_Canonical: 'Long Kiếm', Zalo_Name: 'Long', Activation_Code: '5_longkiem_482', Status: 'ACTIVE', Zalo_User_ID: '', Zalo_Chat_ID: '' }] };
  cfg = { bkt: { GUILD_NAME: 'Bang Không Thích' } };
}

async function test_kich_hoat_thanh_cong() {
  reset();
  const st = await zalo.xuLyTin({ event_name: 'message.text.received', message: { message_id: 1, text: '5_longkiem_482', from: { id: 'u1' }, chat: { id: 'c1', chat_type: 'PRIVATE' } } });
  assert.strictEqual(st, 'KICH_HOAT');
  assert.strictEqual(calls.sua.length, 1);
  assert.strictEqual(calls.sua[0].patch.Zalo_User_ID, 'u1');
  assert.strictEqual(calls.sua[0].patch.Zalo_Chat_ID, 'c1');
  assert.strictEqual(sentLog.length, 1);
  assert.ok(sentLog[0].body.text.indexOf('Kích hoạt thành công') === 0);
  console.log('test_kich_hoat_thanh_cong: PASS');
}

async function test_ma_da_kich_hoat_cho_chinh_minh() {
  reset();
  roster.bkt[0].Zalo_User_ID = 'u1'; roster.bkt[0].Zalo_Chat_ID = 'c1';
  const st = await zalo.xuLyTin({ event_name: 'message.text.received', message: { message_id: 2, text: '5_longkiem_482', from: { id: 'u1' }, chat: { id: 'c1', chat_type: 'PRIVATE' } } });
  assert.strictEqual(st, 'DA_KICH_HOAT');
  assert.strictEqual(calls.sua.length, 0);
  console.log('test_ma_da_kich_hoat_cho_chinh_minh: PASS');
}

async function test_ma_sai() {
  reset();
  const st = await zalo.xuLyTin({ event_name: 'message.text.received', message: { message_id: 3, text: '9_khongtontai_999', from: { id: 'u2' }, chat: { id: 'c2', chat_type: 'PRIVATE' } } });
  assert.strictEqual(st, 'MA_SAI');
  assert.strictEqual(sentLog.length, 0);
  const d = await dbio.db().collection('_zalo_rl').doc('sai_u2').get();
  assert.strictEqual(d.data().n, 1);
  console.log('test_ma_sai: PASS');
}

async function test_khoa_tam_sau_5_lan_sai() {
  reset();
  rlStore['sai_u3'] = { n: 5, het_han: Date.now() + 1000 };
  const st = await zalo.xuLyTin({ event_name: 'message.text.received', message: { message_id: 4, text: '9_khongtontai_999', from: { id: 'u3' }, chat: { id: 'c3', chat_type: 'PRIVATE' } } });
  assert.strictEqual(st, 'KHOA_TAM');
  console.log('test_khoa_tam_sau_5_lan_sai: PASS');
}

async function test_bo_qua_tin_nhom() {
  reset();
  const st = await zalo.xuLyTin({ event_name: 'message.text.received', message: { message_id: 5, text: '5_longkiem_482', from: { id: 'u1' }, chat: { id: 'g1', chat_type: 'GROUP' } } });
  assert.strictEqual(st, 'BO_QUA');
  assert.strictEqual(calls.sua.length, 0);
  console.log('test_bo_qua_tin_nhom: PASS');
}

async function test_tin_nhan_trung_khong_xu_ly_lai() {
  reset();
  const payload = { event_name: 'message.text.received', message: { message_id: 7, text: '5_longkiem_482', from: { id: 'u1' }, chat: { id: 'c1', chat_type: 'PRIVATE' } } };
  const st1 = await zalo.xuLyTin(payload);
  const st2 = await zalo.xuLyTin(payload);
  assert.strictEqual(st1, 'KICH_HOAT');
  assert.strictEqual(st2, 'LAP');
  assert.strictEqual(calls.sua.length, 1);
  console.log('test_tin_nhan_trung_khong_xu_ly_lai: PASS');
}

async function test_dinh_danh_lai_go_lien_ket_cu() {
  reset();
  roster.bt2 = [{ STT: 9, Ingame_Canonical: 'Cu', Zalo_Name: '', Activation_Code: '', Status: 'ACTIVE', Zalo_User_ID: 'u1', Zalo_Chat_ID: 'c_cu' }];
  guildsActive = ['bkt', 'bt2'];
  const st = await zalo.xuLyTin({ event_name: 'message.text.received', message: { message_id: 8, text: '5_longkiem_482', from: { id: 'u1' }, chat: { id: 'c1', chat_type: 'PRIVATE' } } });
  assert.strictEqual(st, 'DINH_DANH_LAI');
  assert.strictEqual(roster.bt2[0].Zalo_User_ID, '');
  assert.strictEqual(roster.bkt[0].Zalo_User_ID, 'u1');
  console.log('test_dinh_danh_lai_go_lien_ket_cu: PASS');
}

async function test_gui_thong_bao_ca_bang() {
  reset();
  roster.bkt.push({ STT: 6, Ingame_Canonical: 'Hai', Status: 'ACTIVE', Zalo_Chat_ID: 'c6' });
  const kq = await zalo.guiThongBao({ guild: 'bkt', noiDung: 'Nghỉ bảo trì tối nay' }, 'long');
  assert.strictEqual(kq.ok, true);
  assert.strictEqual(kq.tongNhan, 1); // chi STT 6 co Zalo_Chat_ID
  assert.strictEqual(kq.gui, 1);
  assert.strictEqual(calls.add.length, 1);
  console.log('test_gui_thong_bao_ca_bang: PASS');
}

async function test_gui_thong_bao_khong_ai_nhan() {
  reset();
  const kq = await zalo.guiThongBao({ guild: 'bkt', noiDung: 'test' }, 'long');
  assert.strictEqual(kq.ok, false);
  assert.strictEqual(kq.code, 'KHONG_CO_NGUOI_NHAN');
  console.log('test_gui_thong_bao_khong_ai_nhan: PASS');
}

(async () => {
  await test_kich_hoat_thanh_cong();
  await test_ma_da_kich_hoat_cho_chinh_minh();
  await test_ma_sai();
  await test_khoa_tam_sau_5_lan_sai();
  await test_bo_qua_tin_nhom();
  await test_tin_nhan_trung_khong_xu_ly_lai();
  await test_dinh_danh_lai_go_lien_ket_cu();
  await test_gui_thong_bao_ca_bang();
  await test_gui_thong_bao_khong_ai_nhan();
  console.log('test_zalo.js: TAT CA PASS');
})().catch(e => { console.error(e); process.exit(1); });
