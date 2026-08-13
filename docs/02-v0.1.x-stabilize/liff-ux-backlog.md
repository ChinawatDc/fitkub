# LIFF UX Backlog (post-MVP)

รายการที่**ไม่บล็อก** G1 แต่ควรเก็บตอนใช้จริง

## Priority guide
- **A** — สับสน/กดผิดบ่อย
- **B** — น่ารำคาญ
- **C** — สวยงาม

| ID | Priority | หน้า | ปัญหา | ไอเดียแก้ | สถานะ |
|----|----------|------|--------|-----------|--------|
| UX-01 | | verify | | | |
| UX-02 | | onboarding | | | |
| UX-03 | | dashboard/today | | | |
| UX-04 | | food list/edit | | | |
| UX-05 | | weight | | | |
| UX-06 | | profile | | | |
| UX-07 | A | LINE buttons | Buttons template เรียบ | Flex Message มิ้นต์ | ทำแล้ว — [cute-ui-thai-date-flex.md](./cute-ui-thai-date-flex.md) |
| UX-08 | A | ทั้งระบบ | วันที่เป็น ISO ค.ศ. | แสดง `dd/mm/yyyy` พ.ศ. | ทำแล้ว — [adr-001](./adr-001-thai-date-iso.md) |
| UX-09 | B | LIFF/admin | ดู functional เกินไป | soft mint + foam/peach | ทำแล้ว (V0.1.x polish) |
| UX-10 | A | ทุกหน้า | ว่างเงียบตอนโหลด คิดว่าระบบค้าง | skeleton `PageLoading` | ทำแล้ว |
| UX-11 | A | อาหาร | ลบมื้อผิดไม่ได้ | DELETE + ปุ่มลบใน edit | ทำแล้ว |
| UX-12 | A | Admin | `/dashboard` LINE 400 | ย้าย `/liff/admin` | ทำแล้ว |

## Constraints
- Mobile-first ใน LINE
- ใช้ Tailwind + components ที่มี (`Card`, `Badge`, bottom nav)
- อย่า redesign ทั้งก้อนก่อน e2e เสถียร

รายการใหญ่เรื่อง UI ทั้งระบบ → รวมใน V1 [ui-ux-pass.md](../04-v1.0-ready/ui-ux-pass.md)
