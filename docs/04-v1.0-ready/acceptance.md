# V1.0.0 — Acceptance

## Must
- [x] Multi-tenant: ข้อมูลคนละกลุ่มไม่ปน; API ตรวจ membership ตอนเพิ่มสมาชิก + food เป็นของเจ้าของ token
- [x] Notification preferences ทำงานกับ daily plan (และ habit/weekly)
- [x] Self-serve join ภายใต้ลิมิตแผน free; เกินลิมิตมีพฤติกรรมชัด
- [x] Entitlement/plan อย่างน้อยแบบ manual admin (payment gateway เป็น stretch)
- [x] Export รายเดือนได้สำหรับเจ้าของข้อมูลเอง
- [x] Sentry (หรือเทียบเท่า) จับ error สำคัญใน production (`SENTRY_DSN` optional)
- [x] UI/UX pass บน LIFF ใช้งานจริงผ่านบนมือถือ (ต่อจาก Cute UI + prefs/export บนโปรไฟล์)
- [x] Security review sign-off (โค้ด) — human ยังต้องยืนยันก่อนเปิดกลุ่มนอก
- [x] ไม่ regress G1 + V0.2 smoke tests (build)
- [x] `npm run build` ผ่าน

## Nice / stretch
- [x] Stripe Checkout + Portal + webhook อัปเดต entitlement (`/api/billing/*`, `/api/stripe/webhook`)
- [ ] Analytics dashboard ใน admin
- [ ] Weekly summary ใน LIFF เป็นหน้าแยก

## Definition of shipped
- Tag `v1.0.0` บน `prod` — **งานคนหลัง UAT**
- กลุ่มที่สอง (นอกคู่แรก) ใช้ได้จริง ≥ 1 สัปดาห์โดยไม่มี P0 — **งานคน**
- Release notes สั้นใน git tag / GitHub Release — **งานคน**
- โค้ด: `release/1.0.0` บน origin
