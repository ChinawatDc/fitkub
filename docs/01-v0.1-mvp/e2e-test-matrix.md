# V0.1 — E2E Test Matrix

Privacy: กลุ่มเงียบ · แผน/วิเคราะห์รูป/คำสั่งหลักอยู่ที่แชทส่วนตัว (1:1) — ดู [group-vs-dm-privacy](../02-v0.1.x-stabilize/group-vs-dm-privacy.md)

| # | เคส | ขั้นตอน | คาดหวัง | ผ่าน |
|---|------|---------|---------|------|
| 1 | Join verify | เชิญบอทเข้ากลุ่มใหม่ | ปุ่ม「ยืนยันกลุ่ม」 | [ ] |
| 2 | Verify success | กดยืนยันใน LIFF | `active` + ชี้ไปแอด OA / ตั้งโปรไฟล์ใน DM | [ ] |
| 3 | Verify expiry | เชิญแล้วไม่กด 15 นาที | บอท leave แล้ว status rejected | [ ] |
| 4 | Food image DM | ส่งรูปอาหารใน **1:1** | กำลังวิเคราะห์ → Flex ประมาณการ + ลิงก์แก้ | [ ] |
| 5 | Food edit | แก้แคลใน LIFF | `is_confirmed`, Badge ยืนยันแล้ว | [ ] |
| 6 | Onboarding | กรอก wizard ใน DM/LIFF | `onboarding_completed` + แผนวันนี้ push 1:1 | [ ] |
| 7 | Weight | ใน 1:1 `/น้ำหนัก 65.5` | บันทึก + ขึ้นแท็บน้ำหนัก | [ ] |
| 8 | Summary | ใน 1:1 `/สรุปวันนี้` | กิน / เผา / net vs งบ | [ ] |
| 9 | Menu | ใน 1:1 `/เมนู` | ข้อความสั้น + Quick Reply LIFF | [ ] |
| 10 | Plan | ใน 1:1 `/แผน` | Flex แผนมื้อวันนี้ | [ ] |
| 11 | Food in group | ส่งรูปในกลุ่ม active | ชี้ไปแชทส่วนตัว (ไม่วิเคราะห์ในกลุ่ม) | [ ] |
| 12 | Slash in group | พิมพ์ `/แผน` ในกลุ่ม | ชี้ไป DM (ไม่ตอบแผนในกลุ่ม) | [ ] |
| 13 | Member join | เชิญคนใหม่เข้า active | ปุ่มเพิ่มเพื่อน OA ไม่มี verify ซ้ำ | [ ] |
| 14 | Daily plan | cron หรือ Admin | push **1:1** หลัง onboard | [ ] |
| 15 | Dashboard | เปิด `/liff/dashboard` | เห็นสรุปวันนี้ | [ ] |
| 16 | Admin | `/liff/admin` ด้วย LINE admin | เห็น overview | [ ] |
| 17 | Admin deny | LINE อื่นเปิด `/liff/admin` | 403 / ห้ามเข้า | [ ] |
| 18 | Web redirect | เปิด `/dashboard` | redirect → `/liff/dashboard` | [ ] |
| 19 | R2 private | เปิด object URL ตรงๆ | ไม่ public | [ ] |
| 20 | Inactive group image | ส่งรูปกลุ่มยังไม่ active | ข้อความบอกให้ยืนยัน | [ ] |

วันที่ทดสอบ: ________  ผู้ทดสอบ: ________  URL: ________
