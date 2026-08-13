# Human release gates (AI ไม่ทำแทน)

ใช้คู่กับ `release/x.y.z` ทุกครั้ง — โค้ดอาจอยู่บน origin แล้ว แต่ **ยังไม่ถือว่า ship จริง** จนกว่าขั้นด้านล่างจะผ่าน

## ทุก release (`0.1.0` / `0.2.0` / `1.0.0`)
1. Merge `release/x.y.z` → `uat` → เทส smoke
2. Promote `uat` → `prod` (+ sync `main` ตาม BRANCHING)
3. Tag บน `prod`: `vX.Y.Z` + GitHub Release สั้นๆ
4. ตรวจ Vercel env / redeploy ถ้ามี env ใหม่
5. เปิด `/api/health` บน production

## G1 / V0.1.0 เพิ่มเติม
- ตาม [DEPLOY.md](../DEPLOY.md) + [e2e-test-matrix.md](../01-v0.1-mvp/e2e-test-matrix.md)
- เติม [evidence-log.md](../01-v0.1-mvp/evidence-log.md) หลังเทส LINE จริง
- ใช้จริง 2 คน ≥ 14 วันแล้วค่อยติ๊กปิดใน `goal.md` — **ห้ามติ๊กล่วงหน้า**

## V0.2 / V1
- รัน migration บน Neon uat ก่อน prod
- Smoke: verify / food / weight / daily plan ยังผ่านหลังฟีเจอร์ใหม่
- V1: กลุ่มที่สองใช้ ≥ 1 สัปดาห์ไม่มี P0 ตาม `04-v1.0-ready/acceptance.md`
