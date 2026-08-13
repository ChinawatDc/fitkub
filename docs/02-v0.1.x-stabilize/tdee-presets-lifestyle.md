# TDEE presets + lifestyle prefs + fonts

## What
- Onboarding: พรีเซ็ตเป้าแคล (% TDEE), แบบกิน (คลีน / IF / คุมปกติ), ความถี่ + ประเภทออกกำลัง
- IF 16:8 / 18:6 + เวลาเริ่มหน้าต่างกิน (Bangkok) — แสดงใน Flex แผนเช้า; เตือนปิดหน้าต่างใน habit-evening ถ้าจบใกล้ ~20:00
- Plan engine deterministic จาก prefs → `suggestedMeals` JSON
- ฟอนต์: **Mali** หัวข้อ, **Sarabun** เนื้อหา

## Migrate
```bash
npx drizzle-kit migrate
# หรือ apply drizzle/0003_profile_goals_lifestyle.sql
```

## Notes
- มี `calorie_goal_preset` แล้วไม่ใช้ `targetDate` คำนวณงบ
- คนเก่าไม่มี prefs ยัง generate ได้ (fallback มื้อปกติ + workout จาก activityLevel)
- ไม่เพิ่ม cron ใหม่ (Hobby จำกัด 2)
