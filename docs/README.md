# FitKub Docs Index

แหล่งเอกสารแผนงานจาก **G1 (V0.1 MVP)** จนถึง **V1.0.0**

## อ่านก่อน
| ไฟล์ | หน้าที่ |
|------|---------|
| [FitKub-spec.md](./FitKub-spec.md) | Product / schema / security (แหล่งความจริง) |
| [DEPLOY.md](./DEPLOY.md) | Go-live G1 บน Vercel + LINE |
| [BRANCHING.md](./BRANCHING.md) | `develop` → `uat` → `prod` |
| [../goal.md](../goal.md) | Focus goal + checklist ปัจจุบัน |
| [../flow.md](../flow.md) | User flows + implementation order |

## ลำดับ milestone
1. **[01-v0.1-mvp](./01-v0.1-mvp/)** — ปิด G1: deploy + e2e + ใช้จริง 2 สัปดาห์  
2. **[02-v0.1.x-stabilize](./02-v0.1.x-stabilize/)** — patch จาก feedback จริง + [UI น่ารัก / พ.ศ. / Flex](./02-v0.1.x-stabilize/cute-ui-thai-date-flex.md)  
3. **[03-v0.2-habits-weekly](./03-v0.2-habits-weekly/)** — habit เย็น, weekly summary, queue ถ้าจำเป็น  
4. **[04-v1.0-ready](./04-v1.0-ready/)** — multi-tenant, prefs, billing ขั้นต่ำ, export, Sentry, UI polish  
5. **[05-test-uat](./05-test-uat/)** — Dev / QA / UAT checklists หลัง expand (PDF, soft-delete, dark, Stripe) 
5. **[05-test-uat](./05-test-uat/)** — Dev / QA / UAT checklists (หลัง polish + PDF + billing)  

Ops ร่วมทุกเวอร์ชัน: **[00-ops](./00-ops/)** — รวม [human-release-gates.md](./00-ops/human-release-gates.md)  
แผนแก้ให้ agent ก่อน/คู่ go-live: **[00-ops/agent-remediation-plan.md](./00-ops/agent-remediation-plan.md)** (P0 security·perf → P1 harden → P2 maintain)  
แม่แบบเอกสาร: **[templates](./templates/)**

## กฎทำงาน
- อย่าเริ่มโค้ด V0.2/V1 ก่อน G1 ใน `goal.md` ผ่าน (ใช้จริง 2 สัปดาห์)
- แผนฟีเจอร์ใหม่คัดลอกจาก `templates/plan-feature.md`
- ตัดสินใจสถาปัตย์สำคัญ → `templates/adr.md` เก็บในโฟลเดอร์ milestone ที่เกี่ยวข้อง
- โค้ด: `feature/*` จาก `develop` ตาม BRANCHING.md

## สถานะปัจจุบัน (อัปเดตเมื่อจบรอบ)
| Milestone | สถานะ |
|-----------|--------|
| V0.1.0 code | shipped บน `release/0.1.0` — ค้าง human go-live evidence |
| V0.1.x | Cute UI / พ.ศ. / Flex shipped (โค้ด) |
| V0.2.0 | โค้ดบน `release/0.2.0` — ค้าง human migrate/UAT |
| V1.0.0 | โค้ดบน `release/1.0.0` — ค้าง human UAT/prod/tag |
