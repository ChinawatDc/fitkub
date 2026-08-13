# V0.2 — Schema Changes Checklist

ทำผ่าน **Drizzle migration เท่านั้น** — อัปเดตให้ตรง FitKub-spec เมื่อลงมือ

## Candidate tables / columns
| Change | Why | Migration |
|--------|-----|-----------|
| `habit_logs.note` + unique `(user_id, habit_type, logged_at)` | evening ping upsert | [x] `0001_v02_habits` |
| `user_profiles.habit_ping_enabled` | ปิดเปิด ping | [x] |
| `weekly_summaries` | เก็บข้อความสรุป | [x] |
| `food_logs.analysis_status` / `attempts` | queue retry | [ ] **เลื่อน** — ดู webhook-timeout-notes |
| index บน `(user_id, logged_at)` เพิ่มถ้าช้า | performance | [x] habit_logs |

## Process
1. ร่างในไฟล์นี้ให้ชัด
2. `drizzle-kit generate` → รีวิว SQL (หรือเขียน `0001_v02_habits.sql`)
3. apply บน Neon staging/uat ก่อน prod: `npm run db:migrate` หรือ `db:push`
4. อัปเดต FitKub-spec §4 ให้ตรง

## Rollback
- Migration down หรือ forward-fix column ใหม่เป็น nullable ก่อนบังคับใช้
