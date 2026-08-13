# Webhook Timeout — Decision Notes

## Context
LINE webhook ต้องตอบเร็ว Vision ช้าอาจทำให้ timeout / reply ไม่ครบ

## สัญญาณว่าต้องทำ queue (V0.2)
- [ ] Vercel function timeout / client เห็น reply ค้างบ่อย
- [ ] logs แสดง vision > ~8–10s เป็นประจำ
- [ ] user รายงานว่ารูปแล้วไม่มีสรุปแม้กลุ่ม active

## Options
| Option | Pros | Cons |
|--------|------|------|
| Sync + ack เร็ว (สถานะปัจจุบันแนวนี้) | ง่าย | เสี่ยง timeout ถ้างานหนัก |
| QStash / similar | เหมาะ Vercel | เพิ่ม vendor |
| BullMQ + Redis | ควบคุมได้ | ops มากขึ้น |

## Decision (กรอกตอนพร้อม)
- เลือก: ________
- เหตุผล: ________
- เลื่อนไป V0.2 หรือทำใน 0.1.x: ________
- ADR: คัดลอก [templates/adr.md](../templates/adr.md) ถ้าตัดสินใจแล้ว

รายละเอียด implement → [03-v0.2-habits-weekly/queue-vision.md](../03-v0.2-habits-weekly/queue-vision.md)
