# Dev test — FitKub UAT expand

วันที่: ________  ผู้ทดสอบ: ________  URL / branch: ________

## Setup
- [ ] คัดลอก `.env.example` → `.env.local` ครบ (LINE, R2, DB, AI, CRON)
- [ ] `npm install`
- [ ] `npm run db:push` หรือรัน `drizzle/0004_soft_delete_llm_stripe.sql` บน Neon
- [ ] `npm run build` ผ่าน
- [ ] `npm run dev` ขึ้นที่ localhost

## API smoke
- [ ] `POST /api/line/webhook` ไม่มี signature → 401/invalid
- [ ] `GET /api/cron/daily-plan` ไม่มี Bearer → 401
- [ ] `POST /api/export/monthly` ด้วย token user A ขอข้อมูล — ได้ PDF; token ปลอม → 401
- [ ] Soft-delete: DELETE food log → ยังอยู่ใน DB (`deleted_at`) แต่ไม่ขึ้น list / ไม่รวมแคล
- [ ] Admin PATCH restore food log → กลับมาใน list
- [ ] `POST /api/stripe/webhook` signature ผิด → 400
- [ ] Checkout โดยไม่ตั้ง `STRIPE_*` → 503 ข้อความชัด

## UI / motion
- [ ] Landing `/` มี hero + how + CTA; Admin เฉพาะ `/?admin=1`
- [ ] `/liff/dashboard` แสดงกิน/งบ/เหลือ + ตารางมื้อ/ออกกำลัง
- [ ] `prefers-reduced-motion`: ไม่กระตุก layout
- [ ] Theme toggle ในโปรไฟล์ สลับ light/dark/system

## LLM plan
- [ ] Gen plan วันนี้: ได้มื้อ (LLM หรือ template fallback)
- [ ] `daily_plans.ai_raw_response` มีค่าหลัง gen
