# Webhook Timeout — Decision Notes

## Context
LINE webhook ต้องตอบเร็ว Vision ช้าอาจทำให้ timeout / reply ไม่ครบ

## สัญญาณว่าต้องทำ queue (V0.2)
- [x] Vercel log เคยเห็น execution ~13s / response ~5s เมื่อโหลดรูปบน path หลัก (2026-08-13)
- [ ] logs แสดง vision > ~8–10s เป็นประจำหลังย้าย download เข้า `after()`
- [ ] user รายงานว่ารูปแล้วไม่มีสรุปใน **1:1** แม้ส่งรูปถูกต้อง

## Options
| Option | Pros | Cons |
|--------|------|------|
| Sync + ack เร็ว (สถานะปัจจุบันแนวนี้) | ง่าย | เสี่ยง timeout ถ้างานหนัก |
| QStash / similar | เหมาะ Vercel | เพิ่ม vendor |
| BullMQ + Redis | ควบคุมได้ | ops มากขึ้น |

## Decision (2026-08-13, อัปเดต privacy 2026-08-14)
- เลือก: **ack เร็ว + `after()`** — reply “กำลังวิเคราะห์” + insert food_log บน path หลัก; **download + vision + push Flex ในแชทส่วนตัว (1:1)** ใน `after()`
- ผลวิเคราะห์: ภาษาไทย + hero รูป (R2 presigned, TTL สั้น ~1 ชม.); push **1:1 เท่านั้น**
- กลุ่ม: เงียบ — ไม่รับรูปอาหาร; ถ้าส่งรูปในกลุ่ม → ชี้ไป DM
- แผนเช้า cron/onboard: **1:1**; on-demand `/แผน` ใน 1:1 เท่านั้น
- Verify-expiry: พึ่ง cron (`daily-plan` / `verify-expiry`) — **ไม่** expire ทุก webhook POST
- **ยังไม่ขึ้น QStash/BullMQ** จนกว่า checklist ด้านบนจะมีสัญญาณ P0 หลังแพตช์นี้
- ADR: ไม่จำเป็นจนกว่าจะเปลี่ยนไปใช้ queue

รายละเอียด implement ถ้ากลับมาทำ → [03-v0.2-habits-weekly/queue-vision.md](../03-v0.2-habits-weekly/queue-vision.md)
