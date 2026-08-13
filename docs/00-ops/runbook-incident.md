# Ops — Incident Runbook

## บอทเข้ากลุ่มแล้วเงียบ
1. เปิด `https://<app>/api/health` — ดู checks ที่เป็น `false`
2. LINE Developers → Messaging API → Use webhook On, URL = `https://<app>/api/line/webhook`, กด Verify
3. Vercel → Logs ตอนเชิญบอท: `Invalid signature` = secret ผิด; `LINE event error` / DB = env หรือ schema
4. เทียบ `LINE_CHANNEL_SECRET` / token บน Vercel กับ Console แล้ว **Redeploy**
5. Allow bot to join group chats = Enabled

## Webhook 401
- Signature ไม่ตรง → rotate/ sync secret
- Rate limit 429 → ลด spam หรือขยาย limit ในโค้ด

## Verify แล้วไม่มีปุ่มตั้งโปรไฟล์
- ดู logs `post-verify push failed`
- ตรวจ `LINE_CHANNEL_ACCESS_TOKEN` และสิทธิ์ push กลุ่ม
- ตรวจ `NEXT_PUBLIC_APP_URL`

## LIFF เปิดไม่ได้ / login loop
- `NEXT_PUBLIC_LIFF_ID` บน Vercel + redeploy (ค่า public ฝังตอน build)
- Endpoint URL ใน LINE Login LIFF ชี้โดเมน production
- Endpoint path อนุญาต `/liff/*`

## Cron ไม่ยิง / ไม่ได้แผนเช้า
- Vercel Cron + `CRON_SECRET`
- ยิงมือ: `Authorization: Bearer $CRON_SECRET` → `/api/cron/daily-plan`
- หรือจาก Admin `/liff/admin` (ต้องมี `users.is_admin = true`)
- User ต้อง `onboarding_completed = true`

## รูปอาหารไม่ตอบ / ค้าง
- กลุ่มต้อง `status = active`
- ดู logs vision (`OPENAI_API_KEY` / Anthropic)
- R2 credentials + bucket private

## กลุ่มค้าง pending
- Cron `/api/cron/verify-expiry` ทุก ~5 นาที
- ยิงมือหรือจาก Admin
