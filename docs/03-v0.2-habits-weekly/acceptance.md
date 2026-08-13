# V0.2 — Acceptance

## Must
- [ ] Habit evening ping 1:1 ทำงานกับ user ที่เปิดใช้
- [ ] บันทึก habit เข้า DB และดูย้อนหลังได้อย่างน้อยใน admin หรือ LIFF
- [ ] Weekly summary อาทิตย์ส่งได้ (manual cron ผ่าน)
- [ ] ถ้าทำ queue: รูปไม่ทำให้ webhook ล้มเป็นประจำ; มี retry/fail path
- [ ] Schema migrate บน prod สำเร็จตาม checklist
- [ ] ไม่ regress G1 flows (verify, food, weight, daily plan)
- [ ] `npm run build` ผ่าน; e2e smoke จาก matrix V0.1 ยังผ่าน

## Nice
- [ ] LIFF แสดง habit สัปดาห์นี้
- [ ] สรุปสัปดาห์มีลิงก์เปิด LIFF

## Release
- Branch: `release/0.2.0` ตาม BRANCHING.md
- Tag เมื่อขึ้น prod: `v0.2.0`
