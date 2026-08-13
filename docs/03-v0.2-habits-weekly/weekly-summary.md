# Weekly Summary

## Goal
ทุกวันอาทิตย์ส่งสรุปสัปดาห์ให้อ่านง่าย (แคลเฉลี่ย, น้ำหนัก, habit ถ้ามี)

## User flow
1. Cron อาทิตย์เช้า (timezone Bangkok)
2. สำหรับแต่ละ user ที่ onboard:
   - รวม food_logs 7 วัน, weight delta, habit compliance
   - สร้างข้อความสรุป (+ ลิงก์ LIFF)
3. Push 1:1

## Content (ร่าง)
- กินเฉลี่ยกี่ kcal vs งบ
- น้ำหนักต้นสัปดาห์ → สิ้นสัปดาห์
- จำนวนมื้อที่「ยืนยันแล้ว」vs ประมาณการ
- Habit: วันที่ตอบครบ

## API / jobs
- `GET /api/cron/weekly-summary` + secret
- อาจเก็บ snapshot ใน `weekly_summaries` (optional)

## UI
- LIFF: การ์ด「สัปดาห์นี้」บนแท็บวันนี้ หรือหน้าแยก `/liff/weekly`

## Test plan
- [ ] ยิง cron มือได้ข้อความ
- [ ] User ไม่มีข้อมูล → ข้อความ empty state ไม่พัง
- [ ] ไม่ส่งเข้ากลุ่มโดยดีฟอลต์

## Acceptance
ดู [acceptance.md](./acceptance.md)
