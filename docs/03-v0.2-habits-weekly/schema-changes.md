# V0.2 — Schema Changes Checklist

ทำผ่าน **Drizzle migration เท่านั้น** — อัปเดตให้ตรง FitKub-spec เมื่อลงมือ

## Candidate tables / columns
| Change | Why | Migration |
|--------|-----|-----------|
| `habit_logs` | evening ping | [ ] |
| `user_profiles.habit_ping_enabled` (หรือ prefs JSON) | ปิดเปิด ping | [ ] |
| `weekly_summaries` (optional) | เก็บข้อความสรุป | [ ] |
| `food_logs.analysis_status` / `attempts` | queue retry | [ ] |
| index บน `(user_id, logged_at)` เพิ่มถ้าช้า | performance | [ ] |

## Process
1. ร่างในไฟล์นี้ให้ชัด
2. `drizzle-kit generate` → รีวิว SQL
3. apply บน Neon staging/uat ก่อน prod
4. อัปเดต FitKub-spec §4 ให้ตรง

## Rollback
- Migration down หรือ forward-fix column ใหม่เป็น nullable ก่อนบังคับใช้
