# Manual plans (free / go / plus / pro)

ชำระเงิน: โอนมือ → อัปโหลดสลิปใน `/liff/billing` → Admin ตรวจใน `/liff/admin` แท็บ Slips → ตั้ง `line_groups.plan` (+30 วัน)

| แผน | สมาชิก | PDF | อัปโหลดออกกำลัง | แผนมื้อ AI |
|-----|--------|-----|-----------------|------------|
| free | 2 | ไม่มี | ทดลอง 7 วัน | ทดลอง 7 วัน |
| go | 4 | มี | ทดลอง 7 วัน | ทดลอง 7 วัน |
| plus | 10 | มี | มี | มี |
| pro | 20 | มี | มี | มี |

ทดลอง 7 วันนับจาก `verified_at` ของกลุ่ม (ถ้าไม่มีใช้ `created_at`)

ตาราง `payment_slips` (migration `0009_payment_slips`): status `pending|approved|rejected` · รูป private บน R2

Env หน้า billing: `NEXT_PUBLIC_BILLING_PROMPTPAY`, `NEXT_PUBLIC_BILLING_BANK_TEXT`, `NEXT_PUBLIC_BILLING_CONTACT_LINE` (ลิงก์สำรอง)
