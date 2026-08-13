# Auth & Subscription (self-serve)

## Goal
รับ user/กลุ่มใหม่ได้โดยไม่ต้องให้ dev เพิ่มมือทุกครั้ง พร้อมแนว billing ขั้นต่ำ

## Phases inside V1
### A — Self-serve join (must)
- ใครก็เชิญบอทได้ → verify → onboard (มีแล้ว)
- เอกสาร/LIFF อธิบายกติกา + ลิมิตฟรี (เช่น 1 กลุ่ม / N คน)

### B — Entitlements (must for “ขยายผู้ใช้”)
- ตาราง `subscriptions` หรือ flag บน group: `plan = free|pro`, `expires_at`
- เกินลิมิต → ข้อความในกลุ่มบอกติดต่อ/อัปเกรด (ยังไม่ต้อง payment gateway เต็มถ้าใช้ manual invoice ชั่วคราว)

### C — Payment (stretch ใน V1 หรือทันทีหลัง)
- Stripe / PromptPay — ตัดสินด้วย ADR
- Webhook อัปเดต entitlement

## Security
- ไม่เชื่อ client เรื่อง plan
- Admin เปลี่ยน plan ได้

## Test plan
- [ ] กลุ่ม free ภายใต้ลิมิตใช้ได้
- [ ] เกินลิมิตถูกบล็อกฟีเจอร์ที่กำหนด (เช่น vision หรือสมาชิกเพิ่ม)
- [ ] Admin ปรับ plan แล้วปลดบล็อก

## Acceptance
ดู [acceptance.md](./acceptance.md)
