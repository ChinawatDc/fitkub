# FitKub — Goal

## Focus
สร้าง MVP ที่**ใช้จริงกับคู่รัก 2 คน** ผ่าน LINE Group + LIFF โดยไม่ต้องแก้ด้วยมือจากฝั่ง dev ต่อเนื่องอย่างน้อย 2 สัปดาห์

## Current Target: G1 — V0.1.0 MVP

### Done when
- [x] Phase 0: repo + env + DB schema (Drizzle) + LINE/R2/Anthropic skeleton (deploy ตาม `docs/DEPLOY.md`)
- [x] LINE webhook: `join` → pending verify + ลิงก์ LIFF; หมดเวลา → leave อัตโนมัติ
- [x] กลุ่ม `active` เป็นสมาชิกภาพ; รูปอาหาร/แผน/คำสั่งหลักอยู่ที่ **1:1** (กลุ่มเงียบหลัง verify)
- [x] คำสั่งข้อความ: `/น้ำหนัก <kg>`, `/สรุปวันนี้`
- [x] LIFF onboarding: โปรไฟล์ + เป้าแคลพรีเซ็ต + แบบกิน/IF + ออกกำลัง → `onboarding_completed`
- [x] TDEE (Mifflin-St Jeor) + calorie budget (preset %) + plan engine (มื้อ/ออกกำลังจาก prefs)
- [x] Cron เช้า: push แผน **1:1** เป็น Flex (มี `CRON_SECRET`) — หลัง onboard สร้างแผนวันนี้ทันที; ผลรูปละเอียดไป **1:1**; กลุ่มได้ ack สั้น; `/แผน` on-demand
- [x] Dashboard พื้นฐาน: กราฟน้ำหนัก, food log ย้อนหลัง, แก้ไขค่า AI + แท็บแผนย้อนหลัง
- [x] Security checklist จาก spec §9 ผ่านขั้นต่ำในโค้ด (signature, cron secret, R2 private, verify expiry)
- [ ] ใช้จริง 2 คน ≥ 2 สัปดาห์โดยไม่ต้อง manual fix (Evidence ด้านล่าง) — **ทำหลัง deploy + e2e ตาม docs/DEPLOY.md**

### Evidence
| รายการ | ลิงก์ / โน้ต | วันที่ |
|---|---|---|
| `npm run build` ผ่าน | local | 2026-08-13 |
| Cute UI + พ.ศ. + Flex chat | V0.1.x polish (docs/02) | 2026-08-13 |
| TDEE presets + IF/lifestyle + Mali | docs/02-v0.1.x-stabilize/tdee-presets-lifestyle.md | 2026-08-13 |
| UAT polish: landing/today/PDF/soft-delete/LLM/dark/Stripe | docs/05-test-uat | 2026-08-13 |
| Plans tab + group/DM privacy ship | docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md | 2026-08-13 |
| DM food + exercise vision + `/เมนู` Quick Reply | migration `0005_exercise_logs` | 2026-08-13 |
| REMEDIATION P1 (docs privacy, Zod APIs, DM fail honesty, expire/cron, slim payloads) | REMEDIATION.md P1 | 2026-08-14 |
| มื้ออาหารจากเวลาไทย ไม่เดาจากรูป | `lib/food/meal-from-time.ts` | 2026-08-14 |
| `npm test` (Vitest) + coverage lcov | `feature/unit-tests` · GitHub Actions `.github/workflows/test.yml` | 2026-08-14 |
| Neon WS Pool + dashboard bootstrap | `feature/neon-pool-perf` · `/api/dashboard/home` · health `select 1` | 2026-08-14 |
| P3 vision compress + lazy stripe/pdf + after logs | `feature/p3-vision-lazy-deps` | 2026-08-14 |
| Deploy production URL | _(ใส่หลัง vercel --prod)_ | |
| E2E กลุ่มทดสอบ | _(ติ๊กใน docs/DEPLOY.md + docs/05-test-uat)_ | |
| Go-live กลุ่มคู่ | | |

## Out of Scope for G1
- Habit tracking (น้ำ/นอน/ออกกำลัง) — V0.2
- Weekly summary, queue infra เต็มรูป — V0.2
- Multi-tenant จริงจัง, billing, Sentry, wearable, i18n — V1+
- Mobile app แยกจาก LIFF

## Blocked
| Blocker | ต้องการอะไร | Owner |
|---|---|---|
| ยังไม่ได้ deploy จริง | Neon / R2 / LINE / Anthropic / Vercel env จากผู้ใช้ | human |

## Next after G1
V0.2.0 — habit evening ping + weekly summary (คิว vision เลื่อน) — โค้ดบน `release/0.2.0`
จากนั้น V1.0.0 ตาม docs/04

## V0.2 code checklist
- [x] Schema habit note + habit_ping_enabled + weekly_summaries
- [x] Cron habit-evening (+ weekly อาทิตย์) — Hobby: 2 crons; verify-expiry รวมใน daily-plan
- [x] คำสั่ง /น้ำ /นอน /ออกกำลัง
- [x] LIFF โปรไฟล์ดู habit + ปิด/เปิด ping
- [ ] Human: migrate Neon + promote uat/prod + tag v0.2.0

## V1.0.0 code checklist
- [x] Multi-tenant membership + free/pro entitlement (admin manual)
- [x] Notification preferences + monthly export + Sentry bridge
- [x] Security review doc + acceptance
- [ ] Human: migrate `0002_v1_expand`, promote `release/1.0.0` → uat → prod, tag `v1.0.0`

