# V0.1 — Go-live Checklist (วันต่อวัน)

ใช้คู่กับ [DEPLOY.md](../DEPLOY.md) และ [00-ops/env-checklist.md](../00-ops/env-checklist.md)

## วัน D0 — Infra
- [ ] Neon `DATABASE_URL` บน Vercel Production
- [ ] R2 private + keys บน Vercel
- [ ] LINE Messaging + Login + LIFF ตั้ง endpoint production
- [ ] `NEXT_PUBLIC_*` ครบ → **Redeploy**
- [ ] `npm run db:push` (หรือ SQL init) บน Neon
- [ ] `/api/health` → `ok: true`
- [ ] Webhook Verify ผ่าน

## วัน D1 — กลุ่มทดสอบ
- [ ] เชิญบอท → ปุ่มยืนยันภายใน 15 นาที
- [ ] Verify → active + ปุ่มตั้งโปรไฟล์/แดชบอร์ด
- [ ] Onboard 1 คน
- [ ] ส่งรูป ≥ 3 → reply + แก้ค่าได้
- [ ] `/น้ำหนัก`, `/สรุปวันนี้`, `/เมนู`, `/แผน`
- [ ] กลุ่มที่ไม่ verify → บอทออก ~15 นาที
- [ ] `memberJoined` คนใหม่ → ไม่มีปุ่ม verify ซ้ำ

## วัน D2 — กลุ่มคู่จริง
- [ ] สร้างกลุ่ม LINE ของคู่
- [ ] เชิญบอท → verify → onboard ทั้งคู่
- [ ] ตั้งเตือนในปฏิทิน: ส่งรูปมื้อหลัก + ชั่งน้ำหนัก
- [ ] บันทึกใน [evidence-log.md](./evidence-log.md)

## สัปดาห์ 1–2 — สังเกตการณ์
- [ ] ไม่มี manual SQL / redeploy ฉุกเฉินจากบั๊ก P0
- [ ] เก็บ feedback ใน [known-issues.md](./known-issues.md)
- [ ] ครบ 14 วัน → ปิด G1 ใน `goal.md`
