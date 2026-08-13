# Multi-tenant

## Goal
รองรับหลาย LINE groups / หลายคู่ โดยข้อมูลไม่ปน และ admin จัดการได้

## User / tenant model (ร่าง)
- **Tenant** ≈ `line_groups` ที่ `active` (หรือตาราง `tenants` แยกถ้าต้อง billing)
- User เป็นสมาชิกได้หลายกลุ่มผ่าน `group_members`
- Query อาหาร/แผนต้อง scope ด้วย `user_id` และถ้าเกี่ยวกับกลุ่มต้องเช็ค membership

## In scope
- Enforce membership บน API ทุกเส้นที่อ่าน/เขียนข้อมูลกลุ่ม
- Admin: รายกลุ่ม, สถานะ, จำนวนสมาชิก
- กัน verify/join abuse (rate limit, expiry — มีบางส่วนแล้ว)

## Out of scope
- Org hierarchy ซับซ้อน
- White-label

## Security
- ห้ามเชื่อ `groupId` จาก client โดยไม่ตรวจสมาชิก + auth LINE
- Admin แยกจาก member (`ADMIN_LINE_USER_IDS` หรือ role ใน DB)

## Test plan
- [ ] User A มองไม่เห็น food ของ user B คนละกลุ่ม
- [ ] สมาชิกกลุ่ม X เรียก API ด้วย group ของ Y → 403
- [ ] กลุ่ม pending ไม่รับรูป

## Acceptance
รวมใน [acceptance.md](./acceptance.md)
