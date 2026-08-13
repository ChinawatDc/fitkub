# Cute UI + Thai Date (พ.ศ.) + Flex Chat

## Goal
LIFF + admin ดูนุ่ม น่ารักขึ้น, วันที่ที่ผู้ใช้เห็นเป็น `dd/mm/yyyy` พ.ศ., และการ์ดในแชท LINE เป็น Flex Message — โดยไม่บล็อก G1 go-live

อ้างอิงภาพลักษณ์: **wish-flow** (การ์ดมน, copy อบอุ่น) + **travel-flow** (tokens foam/peach, ฟอนต์ไทย) — คงแบรนด์มิ้นต์ของ FitKub ไม่ copy ชมพูจัด

## When
V0.1.x polish — ทำคู่ขนานหลัง/ระหว่าง go-live ได้  
V1 [ui-ux-pass.md](../04-v1.0-ready/ui-ux-pass.md) ถือว่างานนี้เป็น prerequisite

## In scope
- Soft UI: CSS tokens, ฟอนต์ไทย, การ์ด `rounded-2xl/3xl`
- วันที่แสดง `13/08/2569`; DB/API เป็น ISO ค.ศ. (ดู [adr-001](./adr-001-thai-date-iso.md))
- ThaiDatePicker ใน onboarding (วันเกิด / วันเป้าหมาย)
- Flex Message: verify, welcome, group-ready, menu, ผลวิเคราะห์อาหาร

## Out of scope
- Rich Menu รูปเต็มจอ
- เก็บ พ.ศ. ใน Postgres
- Habit / weekly (V0.2)
- Redesign IA แท็บ

## Implement checklist
- [x] `lib/thai-date.ts` + `components/ui/thai-date-picker.tsx`
- [x] แสดง พ.ศ. ใน LIFF วันนี้ / อาหาร / น้ำหนัก + admin
- [x] `app/globals.css` + layout fonts
- [x] `lib/line/flex-messages.ts` แทน Buttons template
- [x] `npm run build` ผ่าน

## Acceptance
- [x] Onboarding เลือกวันเป็นปฏิทิน พ.ศ.; ค่า API ยัง ISO
- [x] น้ำหนัก / สรุปวันนี้ แสดง `dd/mm/yyyy` พ.ศ.
- [x] LIFF/admin โทนนุ่มขึ้นบนมือถือ
- [x] แชท: verify / เมนู / ผลอาหารเป็น Flex (มี altText ไทย)
