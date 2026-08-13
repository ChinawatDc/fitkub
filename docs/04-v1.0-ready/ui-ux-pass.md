# UI/UX Pass (V1)

## Goal
LIFF + เว็บ admin ใช้ง่ายสวยขึ้นจาก “functional MVP” โดยยัง mobile-first ใน LINE

## Principles
- แท็บ / เมนูชัด, `gap-6` ระหว่างบล็อก
- ค่า AI = ประมาณการชัดเจน + ทางแก้
- Empty states บอกขั้นตอนถัดไป
- อย่าใส่การ์ด/สถิติรกใน hero ของแท็บ「วันนี้」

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
- Design system ใหญ่แยกแพ็กเกจ
- Dark mode บังคับ
- Native app

## Test plan
- [ ] Walkthrough บน iOS + Android LINE
- [ ] Admin ใช้งานบนเดสก์ท็อป
- [ ] ไม่ regress flow G1/V0.2

## Acceptance
ดู [acceptance.md](./acceptance.md)
