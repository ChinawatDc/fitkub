# V0.2 — Acceptance

## Must
- [x] Habit evening ping 1:1 ทำงานกับ user ที่เปิดใช้ (`/api/cron/habit-evening`)
- [x] บันทึก habit เข้า DB และดูย้อนหลังได้อย่างน้อยใน admin หรือ LIFF (โปรไฟล์)
- [x] Weekly summary อาทิตย์ส่งได้ (manual cron / admin ผ่าน; auto อาทิตย์ใน habit-evening)
- [x] ถ้าทำ queue: **เลื่อน** — คง `after()`; ดู webhook-timeout-notes
- [ ] Schema migrate บน prod สำเร็จตาม checklist — **งานคน** หลัง promote `release/0.2.0`
- [x] ไม่ regress G1 flows (verify, food, weight, daily plan) — build + handlers คงเดิม
- [x] `npm run build` ผ่าน; e2e smoke จาก matrix V0.1 ยังเป็นงานคน

## Nice
- [x] LIFF แสดง habit สัปดาห์นี้ (โปรไฟล์ 14 วัน)
- [ ] สรุปสัปดาห์มีลิงก์เปิด LIFF — มีในข้อความสรุปแล้ว

## Release
- Branch: `release/0.2.0` ตาม BRANCHING.md
- Tag เมื่อขึ้น prod: `v0.2.0`
- Human gates: [human-release-gates.md](../00-ops/human-release-gates.md)
