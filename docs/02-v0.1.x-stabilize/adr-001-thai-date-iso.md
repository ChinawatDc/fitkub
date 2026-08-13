# ADR-001: วันที่ ISO ใน DB, พ.ศ. เฉพาะ UI

- **Status:** Accepted
- **Date:** 2026-08-13
- **Deciders:** FitKub

## Context
ผู้ใช้ไทยอ่านวันที่แบบ `วว/ดด/ปปปป` พ.ศ.  
ระบบ (Postgres, cron, LINE API, ISO date inputs) ใช้ Gregorian ค.ศ.

## Decision
- **DB / API / cron** เก็บ `YYYY-MM-DD` ค.ศ. เสมอ (`bangkokDateString()` ไม่เปลี่ยนความหมาย)
- **UI และข้อความที่คนอ่าน** แปลงผ่าน `lib/thai-date.ts` เป็น `dd/mm/yyyy` พ.ศ. เช่น `13/08/2569`
- พ.ศ. = ค.ศ. + 543 เป็น presentation concern เท่านั้น
- ปฏิทินเลือกวันใช้ ThaiDatePicker ไม่ใช้ native `<input type="date">` สำหรับฟิลด์ที่ผู้ใช้เห็นปี พ.ศ.

## Consequences
- ห้ามเก็บปี พ.ศ. ใน Postgres — จะพังตอน cron / integrate
- ทุกหน้าใหม่ที่โชว์วันที่ต้องเรียก helper ไม่ format เอง
- เรียนแบบ wish-flow ADR เดียวกัน (ISO ใน DB, พ.ศ. ตอนแสดง)
