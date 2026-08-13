# Habit Evening Ping

## Goal
ถามและบันทึกนิสัยตอนเย็น (น้ำ / นอน / ออกกำลัง) ผ่าน LINE โดยไม่ spam กลุ่ม

## User flow
1. Cron เย็น (เช่น 20:00 Asia/Bangkok) เลือก user ที่ onboard แล้ว + เปิดรับ habit
2. Push **1:1** ข้อความถาม (ปุ่มหรือคำสั่งตอบ)
3. User ตอบ → บันทึก `habit_logs`
4. (ทางเลือก) สรุปสั้นใน LIFF แท็บใหม่หรือใน「วันนี้」

## In scope
- น้ำ (แก้ว/มล.), นอน (ชม. หรือคุณภาพ), ออกกำลัง (นาที/ประเภทสั้น)
- Prefer 1:1 ไม่เข้ากลุ่มโดยดีฟอลต์

## Out of scope
- Wearable sync
- แผนออกกำลังแบบโค้ชเต็มรูป

## Data (ร่าง)
```
habit_logs:
  id, user_id, logged_on (date Bangkok),
  water_ml?, sleep_hours?, workout_minutes?,
  workout_note?, raw_reply?, created_at
```
(รายละเอียดสุดท้ายใน schema-changes.md)

## API / jobs
- `GET/POST /api/cron/habit-evening` + `CRON_SECRET`
- Webhook text handlers สำหรับคำตอบ (หรือ LIFF form)

## Security
- ไม่ log medical notes เกินจำเป็น
- Cron secret บังคับ

## Test plan
- [ ] User onboard ได้ ping 1:1
- [ ] ตอบแล้วมีแถวใน DB
- [ ] ปิด preference แล้วไม่ถูก ping (ถ้ามี flag ใน V0.2; เต็มรูปที่ V1 prefs)

## Acceptance
ดู [acceptance.md](./acceptance.md)
