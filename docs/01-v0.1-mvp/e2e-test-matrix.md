# V0.1 — E2E Test Matrix

| # | เคส | ขั้นตอน | คาดหวัง | ผ่าน |
|---|------|---------|---------|------|
| 1 | Join verify | เชิญบอทเข้ากลุ่มใหม่ | ปุ่ม「ยืนยันกลุ่ม」 | [ ] |
| 2 | Verify success | กดยืนยันใน LIFF | `active` + ไป onboarding + push ปุ่มโปรไฟล์/แดชบอร์ด | [ ] |
| 3 | Verify expiry | เชิญแล้วไม่กด 15 นาที | บอท leave, status rejected | [ ] |
| 4 | Food image | ส่งรูปในกลุ่ม active | ข้อความกำลังวิเคราะห์ → สรุปประมาณการ + ลิงก์แก้ | [ ] |
| 5 | Food edit | แก้แคลใน LIFF | `is_confirmed`, Badge ยืนยันแล้ว | [ ] |
| 6 | Onboarding | กรอก wizard 3 สเต็ป | `onboarding_completed` | [ ] |
| 7 | Weight | `/น้ำหนัก 65.5` | บันทึก + ขึ้นแท็บน้ำหนัก | [ ] |
| 8 | Summary | `/สรุปวันนี้` | แคล vs งบ | [ ] |
| 9 | Menu | `/เมนู` | ปุ่ม 4 แท็บ LIFF | [ ] |
| 10 | Plan | `/แผน` หรือ `แผนวันนี้` | Flex แผนมื้อวันนี้ | [ ] |
| 11 | Food group | ส่งรูปในกลุ่ม active | ack + Flex ไทย+รูปในกลุ่ม | [ ] |
| 10 | Member join | เชิญคนใหม่เข้า active | ปุ่มตั้งโปรไฟล์+แดชบอร์ด ไม่มี verify | [ ] |
| 11 | Daily plan | cron หรือ Admin | push 1:1 หลัง onboard | [ ] |
| 12 | Admin | `/dashboard` ด้วย LINE admin | เห็น overview | [ ] |
| 13 | Admin deny | LINE อื่นเปิด `/dashboard` | 403 / ห้ามเข้า | [ ] |
| 14 | R2 private | เปิด object URL ตรงๆ | ไม่ public | [ ] |
| 15 | Inactive group image | ส่งรูปกลุ่มยังไม่ active | ข้อความบอกให้ยืนยัน | [ ] |

วันที่ทดสอบ: ________  ผู้ทดสอบ: ________  URL: ________
