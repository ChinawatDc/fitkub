# V1.0.0 — Ready to expand beyond 2 users

## Goal
เวอร์ชันเสถียรพอ **ชวนกลุ่มอื่น** มาใช้ได้ โดยมี multi-tenant พื้นฐาน, prefs, onboarding/billing ขั้นต่ำ, export, monitoring, UI polish

อ้างอิง: FitKub-spec §10 V1.0.0

## Prerequisites
- [ ] V0.2 acceptance ผ่าน (หรือตัดสินใจตัด queue ออกอย่างเป็นทางการ)
- [ ] ไม่มี P0 จาก production คู่แรก

## Documents
| ไฟล์ | เนื้อหา |
|------|---------|
| [multi-tenant.md](./multi-tenant.md) | หลายกลุ่ม / isolation |
| [notification-preferences.md](./notification-preferences.md) | เวลา/ช่องทางแจ้งเตือน |
| [auth-subscription.md](./auth-subscription.md) | self-serve + billing ขั้นต่ำ |
| [export-monthly.md](./export-monthly.md) | PDF/รูปสรุปรายเดือน |
| [sentry-analytics.md](./sentry-analytics.md) | Error + analytics |
| [ui-ux-pass.md](./ui-ux-pass.md) | Polish LIFF + web |
| [security-review.md](./security-review.md) | ก่อนเปิดกลุ่มอื่น |
| [acceptance.md](./acceptance.md) | เกณฑ์ ship |
| [release-checklist.md](./release-checklist.md) | tag / migrate / rollback |

## Suggested order
1. security-review (baseline)  
2. multi-tenant  
3. notification-preferences  
4. auth-subscription  
5. sentry-analytics  
6. export-monthly  
7. ui-ux-pass  
8. acceptance + release-checklist  

## Out of scope (ปี 1+ ตาม spec)
- Wearable, i18n เต็มรูป, meal planning AI หนัก, native app แยก
