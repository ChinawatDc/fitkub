# FitKub Deploy & Go-Live Checklist

ทำตามลำดับนี้จนใช้กับกลุ่มคู่รักได้จริง

## 1) สร้างบัญชี / ทรัพยากร
- [ ] Neon project → คัดลอก `DATABASE_URL`
- [ ] Cloudflare R2 bucket **private** + API token → `R2_*`
- [ ] Anthropic API key → `ANTHROPIC_API_KEY` (หรือ `OPENAI_API_KEY`)
- [ ] สร้าง `CRON_SECRET` (สุ่มยาว ๆ)
- [ ] Promote admin คนแรก: `UPDATE users SET is_admin = true WHERE line_user_id = 'U…';` (หลัง migrate + user login อย่างน้อย 1 ครั้ง)

## 2) LINE Developers
- [ ] สร้าง Messaging API channel → `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`
- [ ] Webhook URL: `https://fitkub.vercel.app/api/line/webhook` (หรือโดเมนของคุณ)
- [ ] **Use webhook = On** → กด **Verify** ให้ผ่าน
- [ ] Allow bot to join group chats = Enabled
- [ ] สร้าง LINE Login channel + LIFF app (ขนาด Full) endpoint: `https://<app>/liff/dashboard`
- [ ] ตั้ง `LIFF_ID` + `NEXT_PUBLIC_LIFF_ID` ให้ตรงกัน
- [ ] ใส่ `LINE_LOGIN_CHANNEL_ID` = Channel ID ของ LINE Login
- [ ] อนุญาต path: `/liff/verify`, `/liff/onboarding`, `/liff/dashboard`, `/liff/plans`, `/liff/plans/*`, `/liff/food`, `/liff/food/*/edit`, `/liff/exercise`, `/liff/exercise/*/edit`, `/liff/weight`, `/liff/profile`, **`/liff/admin`**, `/liff/report/monthly`, `/liff/billing`
- [ ] ตั้ง `LINE_OA_ADD_FRIEND_URL` (เช่น `https://line.me/R/ti/p/@xxxx`) สำหรับปุ่มเพิ่มเพื่อนเมื่อมีสมาชิกใหม่ — ดู [group-vs-dm-privacy](./02-v0.1.x-stabilize/group-vs-dm-privacy.md)
- [ ] อย่า login ที่ `/dashboard` (LINE 400 invalid url) — LIFF ใช้ `/liff/dashboard`; Admin ใช้ `/liff/admin`; `/dashboard` redirect → `/liff/dashboard`
- [ ] ก่อน UAT: ตาม [05-test-uat/wave0-ops.md](./05-test-uat/wave0-ops.md)

## 3) Vercel
```bash
npm i -g vercel
vercel link
# ใส่ env ทุกตัวจาก .env.example (admin ใช้ users.is_admin ไม่ใช่ env)
vercel --prod
```
- [ ] **Production branch = `prod`** (อย่าชี้ Production ที่ `main` เป็นที่ push งานวันต่อวัน) — Preview จาก `develop`
- [ ] ตั้ง `NEXT_PUBLIC_APP_URL=https://fitkub.vercel.app`
- [ ] ตั้ง `NEXT_PUBLIC_BILLING_PROMPTPAY` / `NEXT_PUBLIC_BILLING_BANK_TEXT` / `NEXT_PUBLIC_BILLING_CONTACT_LINE` สำหรับ `/liff/billing` (โอนมือ + อัปโหลดสลิป; Admin แท็บ Slips อนุมัติแผน)
- [ ] รัน migrate รวม `0009_payment_slips`
- [ ] ตั้ง `CRON_SECRET` (Vercel Cron ส่ง `Authorization: Bearer <CRON_SECRET>`)
- [ ] หลังใส่ env แล้ว **Redeploy**
- [ ] เปิด `https://fitkub.vercel.app/api/health` — `ok: true` และ checks เป็น true ก่อนเทสบอท
- [ ] ตรวจ `vercel.json` crons (path หลัก — อย่าสับสน endpoint ย่อย):
  - **`/api/cron/daily-plan`** — `23:30 UTC` (= 06:30 Asia/Bangkok): สร้าง/push แผนวันนี้ 1:1 **และรวม verify-expiry** (กลุ่ม pending ที่หมดเวลา → leave)
  - **`/api/cron/habit-evening`** — `13:00 UTC` (= 20:00 Bangkok): **habit ping เท่านั้น** (ไม่รัน weekly)
  - **`/api/cron/weekly-summary`** — `13:15 UTC` วันอาทิตย์ (= 20:15 Bangkok): สรุปสัปดาห์แยกจาก habit-evening
  - Endpoint `/api/cron/verify-expiry` ยังเรียก manual ได้ แต่ production ใช้ผ่าน daily-plan

ถ้าเชิญบอทแล้วเงียบ: ดู Vercel Logs หา `Invalid signature` / `LINE event error` / DB error แล้วเทียบ secret/token บน Vercel กับ LINE Console

## 4) Database
บนเครื่องที่มี `DATABASE_URL`:
```bash
npm run db:push
# หรือรัน SQL ใน drizzle/0000_init.sql บน Neon console
```

## 5) E2E กลุ่มทดสอบ
- [ ] เชิญบอทเข้ากลุ่มทดสอบ → ได้ปุ่มยืนยัน (ภายใน 15 นาที)
- [ ] กดยืนยันใน LIFF → กลุ่ม `active` + ในกลุ่มมีปุ่มตั้งโปรไฟล์ / แดชบอร์ด
- [ ] Onboarding คนที่ยืนยัน → `/liff/onboarding`
- [ ] เชิญคนใหม่เข้ากลุ่ม active → ได้ปุ่มตั้งโปรไฟล์/แดชบอร์ด (**ไม่มี** ปุ่มยืนยันกลุ่มซ้ำ)
- [ ] พิมพ์ `/เมนู` → ได้ปุ่ม LIFF
- [ ] พิมพ์ `/แผน` หรือ `แผนวันนี้` → Flex แผนมื้อวันนี้
- [ ] ส่งรูปในกลุ่ม → บอทชี้ให้ไปแชทส่วนตัว (ไม่วิเคราะห์ในกลุ่ม)
- [ ] ส่งรูปอาหาร/ออกกำลังใน **1:1** → ได้ผลในแชทส่วนตัว
- [ ] สมาชิกใหม่เข้ากลุ่ม active → ปุ่มเพิ่มเพื่อน OA
- [ ] ในกลุ่มพิมพ์ `/แผน` → ชี้ไป DM (ไม่ตอบแผนในกลุ่ม)
- [ ] ใน 1:1: `/แผน` `/สรุปวันนี้` `/น้ำหนัก` `/เมนู` ใช้ได้
- [ ] แอดมิน (`users.is_admin=true`) พิมพ์ `/แอดมิน` หรือ `/admin` ใน 1:1 → ได้ปุ่มเปิด `/liff/admin`; คนอื่นได้「ไม่มีสิทธิ์แอดมิน」
- [ ] แท็บ「ออกกำลัง」+ อัปโหลดรูปใน LIFF
- [ ] แท็บ「น้ำหนัก」: บันทึกได้ + เห็นลด/เพิ่ม + กราฟ
- [ ] เปิด `/liff/dashboard` เห็นสรุป
- [ ] เปิด `/liff/admin` ด้วย LINE admin → เห็นข้อมูล; LINE อื่นเข้าไม่ได้
- [ ] `/dashboard` redirect ไป `/liff/dashboard` (ไม่ login ที่ path `/dashboard`; admin แยกที่ `/liff/admin`)
- [ ] ยืนยันว่า R2 object ไม่เปิด public โดยตรง

## 6) Go-live กับคู่
- [ ] สร้างกลุ่ม LINE จริงของคู่
- [ ] เชิญบอท → verify → onboard ทั้งคู่
- [ ] เริ่มใช้จริง (ส่งรูปมื้ออาหาร)
- [ ] อัปเดต Evidence ใน `goal.md`

## Manual cron (ถ้าต้องการ)
```bash
# Primary paths (ตรง vercel.json)
curl -X GET "https://<app>/api/cron/daily-plan" -H "Authorization: Bearer $CRON_SECRET"
curl -X GET "https://<app>/api/cron/habit-evening" -H "Authorization: Bearer $CRON_SECRET"
curl -X GET "https://<app>/api/cron/weekly-summary" -H "Authorization: Bearer $CRON_SECRET"
# Optional: verify-expiry แยก (ปกติรวมใน daily-plan แล้ว)
curl -X GET "https://<app>/api/cron/verify-expiry" -H "Authorization: Bearer $CRON_SECRET"
```
