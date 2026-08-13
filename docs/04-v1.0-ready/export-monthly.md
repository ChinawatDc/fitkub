# Monthly Export

## Goal
User ส่งออกสรุปรายเดือนเป็น **PDF** (TH/EN) เปิดใน LIFF และดาวน์โหลดได้

## User flow
1. LIFF โปรไฟล์ → multi-button: เปิด/ดาวน์โหลด × ไทย/EN + เลือกเดือน
2. `POST /api/export/monthly` `{ year, month, locale, format: "pdf" }`
3. สร้าง PDF (`@react-pdf/renderer`) → R2 private → presigned URL
4. Preview: `/liff/report/monthly?…&url=`

## Layout
- บนขวา: โลโก้ FK
- บนกลาง: หัวข้อ
- ล่างขวา: เวลา gen (Asia/Bangkok) + ฟิตกับ / FitKub

## Security / privacy
- `requireLineUser` เท่านั้น; ไม่ใส่ medical notes; URL สั้น

## Acceptance
ดู [acceptance.md](./acceptance.md) และ [../05-test-uat/qa-test.md](../05-test-uat/qa-test.md)
