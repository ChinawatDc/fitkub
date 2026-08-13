# V1.0.0 — Release Checklist

ตาม [BRANCHING.md](../BRANCHING.md)

## Before cut
- [ ] [acceptance.md](./acceptance.md) must ผ่านบน `develop` / UAT
- [ ] [security-review.md](./security-review.md) sign-off
- [ ] Migrations รีวิวแล้ว; มี rollback แผน
- [ ] Env production ครบ ([env-checklist.md](../00-ops/env-checklist.md)) รวม Sentry ถ้าใช้
- [ ] `/api/health` ok บน staging/uat

## Cut release
```bash
git checkout develop
git pull
git checkout -b release/1.0.0
# บักไฟต์บน release ถ้ามี
git checkout uat && git merge release/1.0.0
# ทดสอบ UAT
git checkout prod && git merge release/1.0.0
git tag v1.0.0
git push origin prod --tags
# merge กลับ develop
```

## After prod
- [ ] Smoke: verify, food image, daily plan, admin
- [ ] ดู Sentry 15–30 นาทีแรก
- [ ] อัปเดต [docs/README.md](../README.md) สถานะ milestone
- [ ] อัปเดต `goal.md` ถ้ามีเป้าหมายถัดไป

## Rollback
- [ ] Revert deploy บน Vercel ไป deployment ก่อนหน้า
- [ ] ถ้า migrate แล้ว: รัน forward-fix หรือ restore ตามแผน — **ห้าม** สมมติว่า down migration ปลอดภัยโดยไม่เทส
- [ ] ปิดฟีเจอร์ที่พังด้วย flag ถ้ามี

## Communication
- โน้ตสั้นถึงผู้ใช้กลุ่มทดสอบ: สิ่งที่เปลี่ยน / สิ่งที่ต้องทำใหม่ (เช่น ตั้งค่าแจ้งเตือน)
