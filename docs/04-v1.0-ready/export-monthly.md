# Monthly Export

## Goal
User ส่งออกสรุปรายเดือนเป็น PDF หรือรูป ใช้แชร์/เก็บเอง

## User flow
1. LIFF → ส่งออก / เดือนที่เลือก
2. Server รวม food + weight + habit (ถ้ามี) ของเดือนนั้น
3. สร้าง PDF หรือ PNG สรุป
4. ส่งลิงก์ดาวน์โหลดชั่วคราว (presigned) หรือเปิดใน LIFF

## In scope
- สรุปแคลเฉลี่ย, น้ำหนักต้น–ปลายเดือน, จำนวนมื้อที่ยืนยัน
- ไฟล์ชั่วคราวใน R2 private + expiry

## Out of scope
- Export CSV เต็มทุกคอลัมน์ medical (เลื่อนถ้าต้องการ privacy review)
- ส่งอีเมลอัตโนมัติ

## Security / privacy
- ตรวจว่าเป็นข้อมูลของ `user_id` จาก ID token เท่านั้น
- ไม่ใส่โรคประจำตัวใน PDF เว้นแต่ user เปิดเอง
- Presigned URL อายุสั้น

## API (ร่าง)
- `POST /api/export/monthly` `{ year, month }` → `{ url, expiresAt }`

## Test plan
- [ ] User A ขอเดือนที่มีข้อมูลได้ไฟล์
- [ ] User A ขอข้อมูล user อื่น → 403
- [ ] URL หมดอายุแล้วเปิดไม่ได้

## Acceptance
ดู [acceptance.md](./acceptance.md)
