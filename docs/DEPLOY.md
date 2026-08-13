# FitKub Deploy & Go-Live Checklist

ทำตามลำดับนี้จนใช้กับกลุ่มคู่รักได้จริง

## 1) สร้างบัญชี / ทรัพยากร
- [ ] Neon project → คัดลอก `DATABASE_URL`
- [ ] Cloudflare R2 bucket **private** + API token → `R2_*`
- [ ] Anthropic API key → `ANTHROPIC_API_KEY`
- [ ] สร้าง `CRON_SECRET` (สุ่มยาว ๆ)

## 2) LINE Developers
- [ ] สร้าง Messaging API channel → `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`
- [ ] เปิด webhook, ปิด "Aggregate messages" ถ้ามี, ใส่ URL หลัง deploy: `https://<app>/api/line/webhook`
- [ ] สร้าง LIFF app (ขนาด Full) endpoint: `https://<app>/liff/dashboard` (หรือ root LIFF path ที่ใช้)
- [ ] ตั้ง `LIFF_ID` + `NEXT_PUBLIC_LIFF_ID` ให้ตรงกัน
- [ ] ใส่ `LINE_LOGIN_CHANNEL_ID` = Channel ID ตัวเลขของ LINE Login (หรือปล่อยว่างให้ระบบตัดจาก LIFF_ID)
- [ ] เพิ่ม LIFF endpoints ที่ใช้จริง: `/liff/verify`, `/liff/onboarding`, `/liff/dashboard`, `/liff/food/*/edit` (Endpoint หลัก + อนุญาตโดเมน)

## 3) Vercel
```bash
npm i -g vercel
vercel link
vercel env add DATABASE_URL
# … ใส่ env ทุกตัวจาก .env.example
vercel --prod
```
- [ ] ตั้ง `NEXT_PUBLIC_APP_URL=https://<your-domain>`
- [ ] ตั้ง `CRON_SECRET` (Vercel จะส่ง `Authorization: Bearer <CRON_SECRET>` ให้ cron)
- [ ] ตรวจ `vercel.json` crons: daily-plan `23:30 UTC` (= 06:30 Asia/Bangkok), verify-expiry ทุก 5 นาที

## 4) Database
บนเครื่องที่มี `DATABASE_URL`:
```bash
npm run db:push
# หรือรัน SQL ใน drizzle/0000_init.sql บน Neon console
```

## 5) E2E กลุ่มทดสอบ
- [ ] เชิญบอทเข้ากลุ่มทดสอบ → ได้ปุ่มยืนยัน
- [ ] กดยืนยันใน LIFF → กลุ่ม `active`
- [ ] เชิญบอทกลุ่มอื่นแล้วไม่กดยืนยัน → บอทออกเองภายใน ~15 นาที
- [ ] ส่งรูปอาหาร ≥3 ครั้ง → ได้ข้อความประมาณการ + ลิงก์แก้
- [ ] แก้ค่าใน `/liff/food/[id]/edit` สำเร็จ
- [ ] Onboarding ทั้ง 2 คน
- [ ] ยิง cron มือ: `curl -H "Authorization: Bearer $CRON_SECRET" https://<app>/api/cron/daily-plan`
- [ ] `/น้ำหนัก 65.5` และ `/สรุปวันนี้` ในกลุ่ม
- [ ] เปิด `/liff/dashboard` เห็นสรุป + กราฟน้ำหนัก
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
