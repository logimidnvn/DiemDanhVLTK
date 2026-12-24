// Xoa du lieu lich hoat dong + cham cong + thu/chi/thuong (+ trang thai chot tuan) cua 1 hoac moi bang. Chi tai khoan CHU.
// Truoc khi xoa luon sao luu sang 'sao_luu/{dau_thoi_gian}/...' de lo tay thi lay lai duoc.
'use strict';
const dbio = require('./db');

const CAC_BANG_XOA = ['lich_hoat_dong', 'cham_cong', 'tuan_chot', 'kim'];
const CHUNK = 400; // batch Firestore toi da 500 thao tac

async function theoLo(ds, fn) {
  for (let i = 0; i < ds.length; i += CHUNK) {
    const batch = dbio.db().batch();
    ds.slice(i, i + CHUNK).forEach(d => fn(batch, d));
    await batch.commit();
  }
}

/** q: { guild?: 'ID' | bo trong = tat ca bang, xemTruoc?: true (chi dem), xacNhan: 'XOA' (bat buoc khi xoa that) } */
async function xoaLichVaCong(nguoiGoi, q) {
  if (!nguoiGoi.chu) throw new Error('Chỉ tài khoản chủ mới xoá được dữ liệu');
  const dsBang = (await dbio.moiBang()).map(b => b.id).filter(id => !q.guild || id === q.guild);
  if (!dsBang.length) throw new Error('Không tìm thấy bang');
  const xemTruoc = q.xemTruoc === true;
  if (!xemTruoc && q.xacNhan !== 'XOA') throw new Error('Cần gõ XOA để xác nhận');
  const dau = new Date().toISOString().replace(/[:.]/g, '-');
  const kq = [];
  for (const g of dsBang) {
    const dem = {}, goc = dbio.db().collection('guilds').doc(g);
    for (const ten of CAC_BANG_XOA) {
      const snap = await goc.collection(ten).get();
      dem[ten] = snap.size;
      if (xemTruoc || !snap.size) continue;
      const luu = dbio.db().collection('sao_luu').doc(dau).collection(g + '__' + ten);
      await theoLo(snap.docs, (b, d) => b.set(luu.doc(d.id), d.data())); // 1) sao luu truoc
      await theoLo(snap.docs, (b, d) => b.delete(d.ref));                  // 2) roi moi xoa
    }
    kq.push({ guild: g, daXoa: dem });
  }
  if (!xemTruoc) await dbio.db().collection('sao_luu').doc(dau).set({ luc: new Date().toISOString(), boi: nguoiGoi.id, bang: dsBang });
  return { ok: true, xemTruoc, saoLuu: xemTruoc ? null : dau, ketQua: kq };
}

module.exports = { xoaLichVaCong, CAC_BANG_XOA };
