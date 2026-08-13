# V0.2.0 — Habits, Weekly Summary, Queue

## Goal
เสถียรขึ้นจาก feedback จริง + habit ตอนเย็น + สรุปสัปดาห์ และ queue vision **ถ้า**จำเป็น

อ้างอิง: FitKub-spec §10 V0.2.0

## Prerequisites
- [ ] G1 ผ่านหรือใกล้ผ่าน (ใช้จริงแล้ว)
- [ ] P0 จาก 0.1.x ปิด

## In scope
- Habit tracking: น้ำ / นอน / ออกกำลัง — evening ping ผ่าน LINE
- Weekly summary (อาทิตย์)
- Vision retry/queue เมื่อตัดสินใจแล้วจาก 0.1.x notes

## Out of scope
- Multi-tenant จริงจัง, billing, Sentry, wearable, i18n → V1

## Documents
| ไฟล์ | เนื้อหา |
|------|---------|
| [habit-evening-ping.md](./habit-evening-ping.md) | Flow + schema habits |
| [weekly-summary.md](./weekly-summary.md) | Cron + เนื้อหาสรุป |
| [queue-vision.md](./queue-vision.md) | Queue design |
| [schema-changes.md](./schema-changes.md) | Migration checklist |
| [acceptance.md](./acceptance.md) | เกณฑ์ปิด V0.2 |

## Suggested order
1. schema-changes  
2. habit-evening-ping  
3. weekly-summary  
4. queue-vision (ถ้าต้องทำ)  
5. acceptance  

ประมาณการ: เดือน 2–3 หลังเริ่มโปรเจกต์ (ตาม spec) — ปรับตาม feedback จริง
