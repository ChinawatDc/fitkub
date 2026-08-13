# V1.0.0 — Acceptance

## Must
- [ ] Multi-tenant: ข้อมูลคนละกลุ่มไม่ปน; API ตรวจ membership
- [ ] Notification preferences ทำงานกับ daily plan (และ habit/weekly ถ้ามีจาก V0.2)
- [ ] Self-serve join ภายใต้ลิมิตแผน free; เกินลิมิตมีพฤติกรรมชัด
- [ ] Entitlement/plan อย่างน้อยแบบ manual admin (payment gateway เป็น stretch)
- [ ] Export รายเดือนได้สำหรับเจ้าของข้อมูลเอง
- [ ] Sentry (หรือเทียบเท่า) จับ error สำคัญใน production
- [ ] UI/UX pass บน LIFF ใช้งานจริงผ่านบนมือถือ
- [ ] Security review sign-off
- [ ] ไม่ regress G1 + V0.2 smoke tests
- [ ] `npm run build` ผ่าน

## Nice / stretch
- [ ] Stripe หรือ PromptPay จริง
- [ ] Analytics dashboard ใน admin
- [ ] Weekly summary ใน LIFF เป็นหน้าแยก

## Definition of shipped
- Tag `v1.0.0` บน `prod`
- กลุ่มที่สอง (นอกคู่แรก) ใช้ได้จริง ≥ 1 สัปดาห์โดยไม่มี P0
- Release notes สั้นใน git tag / GitHub Release
