# Ops — Monitoring

## ตอนนี้ (V0.1)
| สัญญาณ | ที่ดู |
|--------|------|
| Health | `GET /api/health` |
| Webhook / cron | Vercel Runtime Logs |
| DB | Neon dashboard |
| R2 | Cloudflare R2 metrics |
| Admin overview | `/dashboard` (admin only) |

## เป้าหมาย V1.0 (`04-v1.0-ready/sentry-analytics.md`)
- [ ] Sentry (errors + webhook failures)
- [ ] Basic product analytics (food log count, onboard funnel) — ไม่เก็บ PII เกินจำเป็น
- [ ] Alert เมื่อ health fail หรือ cron fail ติดต่อกัน

## สิ่งที่ห้าม
- Log access token / medical notes / raw ID token
- Public R2 object URL ถาวรใน log
