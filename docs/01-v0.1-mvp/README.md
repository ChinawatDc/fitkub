# V0.1.0 MVP — Close G1

## Goal
ใช้กับคู่รัก **2 คน** ผ่าน LINE Group + LIFF ต่อเนื่อง **≥ 2 สัปดาห์** โดยไม่ต้อง manual fix จาก dev

อ้างอิง: [goal.md](../../goal.md), [FitKub-spec.md](../FitKub-spec.md) §10 V0.1.0, [DEPLOY.md](../DEPLOY.md)

## In scope (ปิดงาน)
- Deploy production + env ครบ
- E2E ตาม matrix
- Go-live กลุ่มคู่ + evidence log

## Out of scope
- Habit / weekly / queue → V0.2
- Multi-tenant / billing / Sentry → V1

## Documents in this folder
| ไฟล์ | ใช้เมื่อ |
|------|---------|
| [go-live-checklist.md](./go-live-checklist.md) | วัน deploy + วันแรก |
| [e2e-test-matrix.md](./e2e-test-matrix.md) | ก่อนบอกว่าพร้อมใช้จริง |
| [evidence-log.md](./evidence-log.md) | บันทึก 2 สัปดาห์ |
| [known-issues.md](./known-issues.md) | บั๊กที่ยอมรับชั่วคราว / จะแก้ใน 0.1.x |

## Done when
- [ ] `goal.md` G1 checkbox สุดท้ายติ๊กได้
- [ ] Evidence ครบใน `evidence-log.md`
- [ ] ไม่มี P0 ใน `known-issues.md` ที่บล็อกการใช้รายวัน
