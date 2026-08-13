# FitKub Deploy & Go-Live Checklist

ทำตามลำดับนี้จนใช้กับกลุ่มคู่รักได้จริง

## 1) สร้างบัญชี / ทรัพยากร
- [ ] Neon project → คัดลอก `DATABASE_URL`
- [ ] Cloudflare R2 bucket **private** + API token → `R2_*`
- [ ] Anthropic API key → `ANTHROPIC_API_KEY` (หรือ `OPENAI_API_KEY`)
- [ ] สร้าง `CRON_SECRET` (สุ่มยาว ๆ)
- [ ] ตั้ง `ADMIN_LINE_USER_IDS` (LINE user id ของแอดมิน เช่น `U8ff1c6f…`)

## 2) LINE Developers
- [ ] สร้าง Messaging API channel → `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`
- [ ] Webhook URL: `https://fitkub.vercel.app/api/line/webhook` (หรือโดเมนของคุณ)
- [ ] **Use webhook = On** → กด **Verify** ให้ผ่าน
- [ ] Allow bot to join group chats = Enabled
- [ ] สร้าง LINE Login channel + LIFF app (ขนาด Full) endpoint: `https://<app>/liff/dashboard`
- [ ] ตั้ง `LIFF_ID` + `NEXT_PUBLIC_LIFF_ID` ให้ตรงกัน
- [ ] ใส่ `LINE_LOGIN_CHANNEL_ID` = Channel ID ของ LINE Login
- [ ] อนุญาต path: `/liff/verify`, `/liff/onboarding`, `/liff/dashboard`, `/liff/food`, `/liff/weight`, `/liff/profile`, `/liff/food/*/edit`, **`/liff/admin`**, `/liff/report/monthly`, `/liff/billing`, `/liff/report/monthly`, `/liff/billing`
- [ ] อย่า login ที่ `/dashboard` (LINE 400 invalid url) — Admin ใช้ `/liff/admin`; `/dashboard` redirect ไปที่นั่นแล้ว
- [ ] ก่อน UAT: ตาม [05-test-uat/wave0-ops.md](./05-test-uat/wave0-ops.md)

## 3) Vercel
```bash
npm i -g vercel
vercel link
# ใส่ env ทุกตัวจาก .env.example (รวม ADMIN_LINE_USER_IDS)
vercel --prod
```
- [ ] ตั้ง `NEXT_PUBLIC_APP_URL=https://fitkub.vercel.app`
- [ ] ตั้ง `CRON_SECRET` (Vercel Cron ส่ง `Authorization: Bearer <CRON_SECRET>`)
- [ ] หลังใส่ env แล้ว **Redeploy**
- [ ] เปิด `https://fitkub.vercel.app/api/health` — `ok: true` และ checks เป็น true ก่อนเทสบอท
- [ ] ตรวจ `vercel.json` crons: daily-plan `23:30 UTC` (= 06:30 Asia/Bangkok; รวม verify-expiry; **ส่ง Flex แผนวันนี้ 1:1** ต่อคนที่ onboard), habit-evening `13:00 UTC` (= 20:00 Bangkok; อาทิตย์รัน weekly ด้วย)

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
- [ ] ส่งรูปในกลุ่ม → ack ในกลุ่ม + Flex ผลแคล (ไทย + รูป) กลับกลุ่ม
- [ ] เชิญบอทกลุ่มอื่นแล้วไม่กดยืนยัน → บอทออกเองภายใน ~15 นาที
- [ ] ส่งรูปอาหาร ≥3 ครั้ง → ได้ข้อความประมาณการ + ลิงก์แก้
- [ ] แก้ค่าใน `/liff/food/[id]/edit` สำเร็จ
- [ ] ยิง cron จาก Admin `/liff/admin` หรือ: `curl -H "Authorization: Bearer $CRON_SECRET" https://<app>/api/cron/daily-plan`
- [ ] `/น้ำหนัก 65.5` และ `/สรุปวันนี้` ในกลุ่ม
- [ ] เปิด `/liff/dashboard` เห็นสรุป
- [ ] เปิด `/liff/admin` ด้วย LINE admin → เห็นข้อมูล; LINE อื่นเข้าไม่ได้
- [ ] `/dashboard` redirect ไป `/liff/admin` (ไม่ login ที่ path `/dashboard`)
- [ ] ยืนยันว่า R2 object ไม่เปิด public โดยตรง

## 6) Go-live กับคู่
- [ ] สร้างกลุ่ม LINE จริงของคู่
- [ ] เชิญบอท → verify → onboard ทั้งคู่
- [ ] เริ่มใช้จริง (ส่งรูปมื้ออาหาร)
- [ ] อัปเดต Evidence ใน `goal.md`

## Manual cron (ถ้าต้องการ)
```bash
curl -X GET "https://<app>/api/cron/verify-expiry" -H "Authorization: Bearer $CRON_SECRET"
curl -X GET "https://<app>/api/cron/daily-plan" -H "Authorization: Bearer $CRON_SECRET"
```
