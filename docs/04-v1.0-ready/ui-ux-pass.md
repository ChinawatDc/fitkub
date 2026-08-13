# UI/UX Pass (V1)

## Goal
LIFF + เว็บ admin ใช้ง่ายสวยขึ้นจาก “functional MVP” โดยยัง mobile-first ใน LINE

## Prerequisites (จาก V0.1.x)
- [cute-ui-thai-date-flex.md](../02-v0.1.x-stabilize/cute-ui-thai-date-flex.md) — โทนน่ารัก, วันที่ พ.ศ., Flex ในแชท
- [adr-001-thai-date-iso.md](../02-v0.1.x-stabilize/adr-001-thai-date-iso.md) — ISO ใน DB

## Principles
- แท็บ / เมนูชัด, `gap-6` ระหว่างบล็อก
- ค่า AI = ประมาณการชัดเจน + ทางแก้
- Empty states บอกขั้นตอนถัดไป
- อย่าใส่การ์ด/สถิติรกใน hero ของแท็บ「วันนี้」
- น่ารักแบบมิ้นต์ + ครีม/พีชอ่อน (ไม่ copy ชมพู wish-flow ทั้งก้อน)
- วันที่ที่คนอ่านเป็น `dd/mm/yyyy` พ.ศ.
- การ์ดในแชทเป็น Flex คู่โทน LIFF

## Surfaces
| พื้นที่ | โฟกัส |
|--------|--------|
| LIFF today / food / weight / profile | ลำดับข้อมูล, loading, error |
| Onboarding wizard | copy ภาษาไทยชัด |
| Food edit | trust + ยืนยัน |
| LINE buttons / copy | สั้น อ่านบนมือถือ |
| `/dashboard` admin | สแกนสถานะระบบเร็ว |

## Input
- รายการจาก [liff-ux-backlog.md](../02-v0.1.x-stabilize/liff-ux-backlog.md)
- Feedback 2–3 กลุ่มแรกหลังเปิดขยาย

## Out of scope
- Native app
- GSAP scroll-pin ใน LIFF (landing ใช้ CSS motion)

## Test plan
- [ ] Walkthrough บน iOS + Android LINE
- [ ] Admin ใช้งานบนเดสก์ท็อป
- [ ] ไม่ regress flow G1/V0.2

## Acceptance
ดู [acceptance.md](./acceptance.md)
