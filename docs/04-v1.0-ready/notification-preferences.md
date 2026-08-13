# Notification Preferences

## Goal
User เลือกรับแผนเช้า / habit เย็น / สรุปสัปดาห์ ช่องทางและเวลาได้

## User flow
1. LIFF โปรไฟล์ → การตั้งค่าการแจ้งเตือน
2. บันทึก prefs
3. Cron อ่าน prefs ก่อน push

## Data (ร่าง)
```
notification_preferences:
  user_id PK
  daily_plan_enabled, daily_plan_time
  habit_ping_enabled, habit_ping_time
  weekly_summary_enabled
  channel: line_1to1 | (future: group)
  timezone default Asia/Bangkok
```

## In scope
- เปิด/ปิดแต่ละประเภท
- เวลาแผนเช้า / habit (slot จำกัดเพื่อง่ายต่อ cron)

## Out of scope
- Push นอก LINE
- Quiet hours ซับซ้อนรอบแรก

## Test plan
- [ ] ปิด daily plan → cron ข้าม user
- [ ] เปลี่ยนเวลาแล้ว job รอบถัดไปตามค่าใหม่ (หรือเอกสารจำกัดความละเอียดของ cron)

## Acceptance
ดู [acceptance.md](./acceptance.md)
