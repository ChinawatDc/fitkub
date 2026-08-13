# Security Review (before expanding users)

ทำก่อนชวนกลุ่มนอกคู่แรก — อ้างอิง FitKub-spec §9

## Checklist
### Webhook & cron
- [x] `x-line-signature` ทุก request
- [x] Cron / admin cron ตรวจ secret หรือ admin token
- [x] Rate limit webhook

### Groups & data
- [x] Pending verify expiry → leave
- [x] Membership ตรวจบน API ที่เกี่ยวกับกลุ่ม (verify add-member + food scoped by user id)
- [x] R2 private + presigned เท่านั้น

### Auth
- [x] LIFF ID token verify ฝั่ง server
- [x] ไม่เชื่อ `userId` / `groupId` จาก body โดยไม่ verify
- [x] Admin allowlist หรือ role ใน DB

### Privacy
- [x] ไม่ log secrets / access token / medical raw
- [x] Export และ analytics ไม่รั่ว PII (export เป็นสรุปของเจ้าของ; analytics ชื่อเหตุการณ์อย่างเดียว)
- [ ] นโยบายความเป็นส่วนตัว URL (LINE Login / OA) อัปเดตแล้ว — **งานคน**

### Dependency & deploy
- [x] ไม่มี `.env` ใน git
- [ ] Production env ตรง checklist — **งานคน**
- [ ] Review สิทธิ์ Neon / R2 / LINE tokens (rotate ถ้าเคยโผล่แชท) — **งานคน**

## Findings log
| ID | Severity | Finding | Fix | Done |
|----|----------|---------|-----|------|
| SEC-01 | med | verify-expiry cron ถูกย้ายเข้า daily-plan (Hobby 2-cron) | ยังมี `/api/cron/verify-expiry` + webhook `after()` backup | [x] |
| SEC-02 | low | Sentry เป็น lightweight bridge ไม่ใช่ full SDK | ตั้ง `SENTRY_DSN` เมื่อพร้อม; scrub token แล้ว | [x] |

## Sign-off
- Reviewer: AI code pass 2026-08-13 — **human must confirm before inviting external groups**
- พร้อมเปิดกลุ่มเพิ่ม: [ ] ใช่ [ ] ยังไม่
