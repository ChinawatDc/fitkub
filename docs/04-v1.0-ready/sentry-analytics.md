# Sentry & Analytics

## Goal
รู้เมื่อระบบพังใน production และเห็นภาพการใช้แบบรวม (ไม่เก็บ PII เกินจำเป็น)

## Error monitoring (Sentry)
- จับ unhandled errors ใน Route Handlers + LIFF client (เลือก)
- Tag: `route`, `cron_job`, ไม่ใส่ token / medical raw
- Alert เมื่อ error rate พุ่ง หรือ cron fail

## Product analytics (basic)
เหตุการณ์ตัวอย่าง (ชื่อเท่านั้น ไม่ใส่เนื้อหาอาหารดิบถ้าเลี่ยงได้):
- `group_verified`
- `onboarding_completed`
- `food_logged` / `food_confirmed`
- `daily_plan_sent`
- `export_monthly`

เครื่องมือ: Vercel Analytics และ/หรือ privacy-friendly events ใน DB `analytics_events`

## In scope
- Sentry project + DSN ใน env
- Dashboard นับ event รายสัปดาห์ใน admin (optional)

## Out of scope
- Full session replay ที่มีข้อความสุขภาพ
- Ads / third-party trackers ที่ไม่จำเป็น

## Security
- `SENTRY_DSN` ใน env, ไม่ commit
- Scrub Authorization headers

## Test plan
- [ ] โยน error ทดสอบขึ้น Sentry
- [ ] Cron fail แล้วมี event
- [ ] ไม่มี secret ใน event payload

## Acceptance
ดู [acceptance.md](./acceptance.md)
