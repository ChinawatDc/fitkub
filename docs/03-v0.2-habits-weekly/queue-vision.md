# Vision Queue / Retry

## Goal
วิเคราะห์รูปไม่ทำให้ webhook timeout และมี retry เมื่อ AI/R2 พังชั่วคราว

## Prerequisites
ตัดสินใจจาก [webhook-timeout-notes.md](../02-v0.1.x-stabilize/webhook-timeout-notes.md) ว่า**ต้องทำ**

## Proposed flow
1. Webhook รับรูป → ตรวจกลุ่ม active → สร้าง `food_logs` draft → reply「กำลังวิเคราะห์…」
2. Enqueue job `{ foodLogId, messageId or r2Key }`
3. Worker: download/R2 → vision → อัปเดต DB → push ผลลัพธ์
4. Retry ด้วย backoff (เช่น 3 ครั้ง) แล้ว mark failed + แจ้ง user

## Options (เลือกหนึ่งใน ADR)
- Upstash QStash
- BullMQ + Redis
- Vercel background ตามที่รองรับในเวอร์ชันนั้น

## Security
- Queue payload ไม่ใส่ access token
- Worker auth ด้วย secret ภายใน

## Test plan
- [ ] จำลอง vision ช้า → ยังได้ ack เร็ว
- [ ] fail แล้ว retry สำเร็จ
- [ ] fail หมด → user ได้ข้อความให้ลองใหม่

## Rollout
- Feature flag หรือเปิดเฉพาะ production เมื่อพร้อม
- Rollback: กลับโหมด sync เดิมได้
