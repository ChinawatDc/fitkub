# V0.1.x — Stabilize after real use

## Goal
เก็บ feedback จาก 2 สัปดาห์แรก แก้บั๊กและปรับความแม่นของ vision / LIFF โดย**ไม่**เพิ่มฟีเจอร์ใหญ่

## When to start
หลัง G1 เริ่มใช้จริงแล้ว (ไม่ต้องรอครบ 14 วันถ้ามี P0/P1 ชัด)

## In scope
- Vision prompt จากที่ user แก้บ่อย
- LIFF UX backlog เล็ก
- Soft UI น่ารัก + วันที่ พ.ศ. + Flex ในแชท (ดู [cute-ui-thai-date-flex.md](./cute-ui-thai-date-flex.md))
- บันทึก/ตัดสินใจ webhook timeout → queue หรือยัง

## Out of scope
- Habit evening ping, weekly summary → V0.2
- Multi-tenant / billing → V1

## Documents
| ไฟล์ | เนื้อหา |
|------|---------|
| [vision-prompt-tuning.md](./vision-prompt-tuning.md) | วิธีเก็บข้อมูลแก้ + ปรับ prompt |
| [liff-ux-backlog.md](./liff-ux-backlog.md) | รายการ UX ที่ยังไม่บล็อก G1 |
| [webhook-timeout-notes.md](./webhook-timeout-notes.md) | เกณฑ์ขึ้น queue ใน V0.2 |
| [cute-ui-thai-date-flex.md](./cute-ui-thai-date-flex.md) | UI น่ารัก, วันที่ พ.ศ., Flex แชท |
| [tdee-presets-lifestyle.md](./tdee-presets-lifestyle.md) | พรีเซ็ตแคล, IF/แบบกิน, ออกกำลัง, Mali |
| [adr-001-thai-date-iso.md](./adr-001-thai-date-iso.md) | ISO ใน DB / พ.ศ. เฉพาะ UI |

## Acceptance
- [ ] P0 จาก known-issues ปิด
- [ ] Prompt อัปเดตอย่างน้อย 1 รอบจากข้อมูลแก้จริง
- [ ] ตัดสินใจ queue: ทำใน V0.2 หรือเลื่อน
