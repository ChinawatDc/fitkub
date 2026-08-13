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

## Decision (2026-08-13)
- เลือก: **คง sync + ack เร็ว** (`reply` กำลังวิเคราะห์ → `after()` process vision) — **ไม่ขึ้น QStash/BullMQ ใน V0.2**
- เหตุผล: ยังไม่มีสัญญาณ P0 timeout จาก production; infra queue เพิ่ม ops โดยไม่จำเป็น
- เลื่อนไป: ทำเมื่อมีสัญญาณใน checklist ด้านบน (หรือ V0.2+ patch)
- ADR: ไม่จำเป็นจนกว่าจะเปลี่ยนไปใช้ queue

รายละเอียด implement ถ้ากลับมาทำ → [03-v0.2-habits-weekly/queue-vision.md](../03-v0.2-habits-weekly/queue-vision.md)
