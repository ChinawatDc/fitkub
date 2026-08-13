# Wave 0 — Human ops ก่อน UAT

เช็คลิสต์นี้ทำโดยคน (ไม่ใช่โค้ด) ก่อนให้ลูกค้าลอง

## LINE
- [ ] Callback / Endpoint allowlist รวม `https://fitkub.vercel.app/liff/*`
- [ ] มี `/liff/admin` และ `/liff/report/monthly` (หลัง ship Wave 1)
- [ ] มี `/liff/billing` (หลัง ship Wave 4)
- [ ] อย่า login ที่ `/dashboard`

## Database
- [ ] Neon `db:push` หรือ migrate รวม `0003` lifestyle และ `0004+` จากรอบนี้

## Production
- [ ] Vercel = commit ล่าสุดบน `main`
- [ ] `/api/health` → `ok: true`
- [ ] R2 bucket private
- [ ] `CRON_SECRET` / LINE signature ตรงกับ console

## Smoke 2 คน
- [ ] verify → onboard → ส่งรูป (Flex กลุ่ม) → แก้/ลบมื้อ → `/แผน` → แผนเช้า 1:1

รายละเอียดเต็ม: [docs/DEPLOY.md](../DEPLOY.md)
