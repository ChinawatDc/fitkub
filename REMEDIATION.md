# FitKub — Agent Remediation Plan (ไฟล์เดียว)

> สำหรับ **Cursor / coding agent**: อ่านไฟล์นี้ไฟล์เดียวแล้วทำตามลำดับด้านล่าง  
> อ่านคู่กับ `goal.md` / `flow.md` / `AGENTS.md` / `docs/FitKub-spec.md` ตามปกติ แต่**งานแก้ทั้งหมดอยู่ในไฟล์นี้** — ไม่แยกแผนย่อย  
> จบรอบ: ติ๊ก checkbox + อัปเดต Evidence ท้ายไฟล์นี้ (+ `goal.md` ถ้าเกี่ยวกับ go-live)

**Audit รีเฟรช:** `develop` @ `e7f7079` (2026-08-14)  
**สถานะโค้ด:** P0 + P1 + P2 **ปิดแล้ว** — ไม่มีงาน agent บล็อก correctness/security ก่อน go-live  
**ค้างจริงตอนนี้:** **OPS** (human deploy + migrate + e2e)  
**โค้ด P3 ที่ agent ทำได้:** P3-7 / P3-8 / P3-10 / P3-9 log **ปิดแล้ว** บน `feature/p3-vision-lazy-deps`  
**อย่าเปิด:** Redis / queue / Stripe จริง ก่อน e2e  
**ผลิตภัณฑ์:** คู่รัก 2 คน ผ่าน LINE Group + LIFF; G1 > V0.2/V1  
**Privacy ในโค้ด:** แผนเช้า + ผลรูปละเอียด → **1:1**; กลุ่ม → ack สั้น / CTA

---

## Rules (สำหรับ agent)

1. ทำทีละขั้นตามตาราง — `npm run build` / เทสผ่านก่อนขึ้นขั้นถัดไป  
2. หนึ่ง PR ต่อชั้นย่อยได้  
3. ห้ามลบฟีเจอร์ V0.2/V1 ทั้งก้อน — **ซ่อนจาก UX คู่** หรือ flag; ลบทีหลังเมื่อมั่นใจ  
4. Privacy: แผนเช้า + ผลรูปละเอียด → **1:1**; กลุ่ม → ack สั้น — ห้ามกลับไป spam กลุ่มด้วย Flex ละเอียดโดยไม่มี ADR  
5. ห้ามเปิด wearable / i18n / native app / meal-plan AI เต็มรูป / queue infra โดยไม่มีหลักฐาน `after()` พังใน prod  
6. ห้ามเปลี่ยน stack (Prisma / แยก backend / mobile app) โดยไม่มีเหตุผลแรง  
7. อย่าประมาณเวลาเป็นวัน — พูดเป็นชั้นงาน + dependency  
8. ทุกข้อต้อง actionable: มีไฟล์เป้าหมาย + เกณฑ์ผ่าน  
9. **ตอนนี้ห้ามเปิด P3-1…P3-6 ก่อน OPS-1 ผ่าน** — P3-7 ทำได้หลัง e2e ถ้า RAM/timeout จากรูป

---

## แผนภาพ

```mermaid
flowchart TB
  subgraph DONE["ปิดแล้วใน repo"]
    P0["P0 Security / LINE cron perf"]
    P1["P1 Docs UX API payload"]
    P2["P2 DRY index god files"]
  end
  subgraph NOW["ทำเดี๋ยวนี้"]
    OPS["OPS human deploy + e2e"]
  end
  subgraph NEXT["หลัง e2e มีสัญญาณ"]
    P37["P3-7 compress รูปก่อน Vision"]
    P39["P3-9 วัด after ใน prod"]
    P38["P3-8 lazy Stripe/PDF"]
    P310["P3-10 DRY vision helpers"]
  end
  subgraph LATER["Later only"]
    P3L["Redis / durable queue / Stripe จริง / เปิด V0.2 UX"]
  end
  P0 --> P1 --> P2 --> OPS
  OPS --> P37 --> P39
  P39 --> P38
  P38 --> P310
  P310 --> P3L
```

---

## A. ภาพระบบ (โค้ดปัจจุบัน)

| Flow | สถานะ | หมายเหตุ |
|------|--------|----------|
| F1 join/verify + expiry leave | มี | membership/limit ก่อน `active`; expire ผ่าน cron |
| F2 รูปอาหาร | มี — **DM** | `line_message_id` unique; vision ใน `after()`; เพดานดาวน์โหลด 4MB **ยังไม่ resize** |
| F3 onboarding | มี | ย่อแล้ว (รายละเอียดไปโปรไฟล์) |
| F4 daily plan cron | มี → **1:1 Flex** | skip ถ้ามีแผน/ส่งแล้ว; concurrency 3; `maxDuration` |
| F5 คำสั่งข้อความ | มีใน DM | `/แผน` reply เร็ว + `after()` ใน `lib/line/text-commands.ts` |
| F6 LIFF dashboard | มี | food / plans / exercise / weight / profile |
| มื้ออาหาร | มี | กำหนดจากนาฬิกา Bangkok ไม่ใช่ vision (`lib/food/meal-from-time.ts`) |

**เกิน G1 ที่ยังอยู่ในโค้ด (ซ่อนจาก UX คู่ / อย่าลบก้อน):** habits + evening cron, weekly cron แยก, Stripe/billing routes, monthly PDF, admin LIFF (`users.is_admin` + หลายหน้า), ThemeProvider, tenant plan gates, Sentry bridge, exercise vision

---

## B. จุดอ่อนที่เหลือ (เรียงความสำคัญ)

| ระดับ | เรื่อง | ไฟล์ | หมายเหตุ |
|--------|--------|------|----------|
| **บล็อก G1** | ยังไม่ deploy / migrate / e2e | `docs/DEPLOY.md`, `goal.md` | งานคน — OPS-1 |
| **ปิดแล้ว (P3-7)** | compress ก่อน Vision (sharp ~1280 / ~1MB JPEG) | `lib/image/prepare-for-vision.ts` | ดาวน์โหลดยังเพดาน 4MB |
| **รับได้** | `after()` ไม่ใช่คิวจริง | `lib/line/webhook-handlers.ts` | วัดใน prod ก่อนคิว (P3-2 / P3-9) |
| **รับได้** | Neon HTTP ไม่มี transaction จริง | `lib/db/client.ts`, `app/api/groups/verify/route.ts` | ลำดับ SQL ไม่ใช่ tx |
| **รับได้** | Rate limit in-memory | `lib/rate-limit.ts` | P3-1 เมื่อ abuse |
| **ย่อได้ ทีหลัง** | Stripe + `@react-pdf` + `next-themes` + dual LLM ใน deps | `package.json` | P3-8; อย่าลบ schema |
| **ย่อได้ ทีหลัง** | `food-vision` / `exercise-vision` โครงซ้ำ | `lib/ai/*` | P3-10 |
| **ย่อได้ ทีหลัง** | Admin LIFF หลายหน้า | `app/liff/admin/` | อย่าลบ; คู่ไม่เข้าอยู่แล้ว |

**ไม่มี P0/P1 security-correctness ค้างที่บล็อกคู่ 2 คน**

---

## C. ตอนนี้ต้องแก้โค้ดไหม?

| คำถาม | คำตอบ |
|--------|--------|
| แก้ P0/P1/P2 ต่อไหม? | **ไม่** |
| ทำอะไรต่อ? | **OPS-1** ตามตารางด้านล่าง |
| Agent แตะโค้ดเมื่อไหร่? | P3-7/8/10/9-log ทำแล้ว — ต่อไปแก้จาก e2e หรือ P3-1…6 เมื่อมีสัญญาณ |
| ย่อโค้ดตอนนี้ไหม? | **ไม่ลบก้อน** — Stripe/PDF lazy แล้ว; อย่าลบ schema |

---

## OPS — ทำเดี๋ยวนี้ (human; บล็อก G1)

| ID | งาน | ไฟล์หลัก / ที่ทำ | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|-------------------|-----------|--------|
| OPS-1 | **Go-live โครง** — Neon + migrate/`db:push` รวม `0007`/`0008` (+ migration หลังจากนี้ถ้ามี) | Neon console, `docs/DEPLOY.md` §4 | schema ตรง Drizzle; `line_message_id` + indexes มี | [ ] |
| OPS-2 | **Env บน Vercel** — R2 private, LINE, Vision key, `CRON_SECRET`; `DATABASE_URL` แบบ **pooled** (`-pooler`); ไม่มี `?secret=` | Vercel env, `.env.example` | `/api/health` ok รวม `database: true` | [ ] |
| OPS-3 | **Admin คนแรก** — ตั้ง `users.is_admin` | LIFF admin / DB | คนที่ไม่ใช่ admin เข้า `/liff/admin` ไม่ได้ | [ ] |
| OPS-4 | **Smoke cron** — `Authorization: Bearer` ยิง daily-plan | `app/api/cron/daily-plan/route.ts` | จบในงบเวลาสำหรับ 2 user; ไม่รับ query secret | [ ] |
| OPS-5 | **E2E กลุ่มทดสอบ** ตาม DEPLOY §5 | `docs/DEPLOY.md` | ติ๊กครบ + Evidence ใน `goal.md` | [ ] |
| OPS-6 | **สแกนฟรีหลังมี URL** — ดูตารางสแกนด้านล่าง | GitHub + URL prod | `npm audit` + PSI landing + headers; ไม่แปะ `.env` | [ ] |
| OPS-7 | **กัน Neon นอน** — ยืด autosuspend / region ใกล้ Vercel; UptimeRobot ยิง `GET /api/health` ทุก 5 นาที | Neon + UptimeRobot | **อย่าเพิ่ม Vercel cron** (Hobby มี 3 ตัวแล้ว) | [ ] |

---

## P0 — ปิดแล้ว (ประวัติ)

### P0-A Security & correctness

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P0-A1 | Admin fail-closed — `users.is_admin` | `lib/admin.ts`, schema | ไม่มี LINE id คงที่; `is_admin=false` = 403 | [x] |
| P0-A2 | Cron header-only — ตัด `?secret=` | `lib/cron-auth.ts` | grep ไม่เจอ `searchParams.get("secret")` | [x] |
| P0-A3 | Verify: ลิมิต/สมาชิกก่อน `active` | `app/api/groups/verify/route.ts` | กลุ่มเต็ม → fail ไม่ค้าง active ผิด | [x] |
| P0-A4 | Idempotency รูป — `line_message_id` unique | `lib/line/webhook-handlers.ts`, `drizzle/` | retry ไม่ซ้ำ vision | [x] |

### P0-B Performance (LINE / serverless)

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P0-B1 | `/แผน` ไม่รอ LLM บน sync webhook | `lib/line/text-commands.ts`, `lib/nutrition/plans.ts` | reply เร็ว + `after()` | [x] |
| P0-B2 | Cron skip regenerate + concurrency + `maxDuration` | `app/api/cron/daily-plan/route.ts` | ไม่ LLM ซ้ำโดยไม่จำเป็น | [x] |
| P0-B3 | เพดานขนาดดาวน์โหลด + `maxDuration` webhook | `lib/line/client.ts`, `app/api/line/webhook/route.ts` | reject รูป > ~4MB | [x] *resize เลื่อน P3-7* |
| P0-B4 | Weekly แยกจาก habit-evening | `vercel.json`, cron routes | evening ไม่ timeout เพราะ weekly | [x] |

---

## P1 — ปิดแล้ว (ประวัติ)

| ID | งาน | ทำแล้ว |
|----|------|--------|
| P1-A1 | Sync docs → 1:1 privacy | [x] |
| P1-A2 | ซ่อน billing/PDF/dark จาก UX คู่ | [x] |
| P1-A3 | `/dashboard` → `/liff/dashboard` | [x] |
| P1-B1 | Zod บน mutate APIs | [x] |
| P1-B2 | แยก 401 vs 500 | [x] |
| P1-B3 | DM push fail ไม่ ack เท็จ | [x] |
| P1-B4 | expire/leave ไม่ empty catch | [x] |
| P1-C1 | Webhook ไม่ expire ทุก POST | [x] |
| P1-C2 | ลด N+1 plans/habit/weekly | [x] |
| P1-C3 | Slim food list (ไม่คืน `ai_raw_response`) | [x] |
| P1-C4 | Presign TTL สั้นลง (~1h) | [x] |

---

## P2 — ปิดแล้ว (ประวัติ)

| ID | งาน | ทำแล้ว |
|----|------|--------|
| P2-1 … P2-12 | DRY flags/LLM/cron alias/onboarding/indexes/R2 singleton/LIFF bootstrap/PDF/hhmm/env | [x] |

---

## P3 — หลัง OPS / มีสัญญาณจริง

ทำ **P3-7 → P3-9** ก่อนข้ออื่น หลัง e2e

| ID | งาน | ไฟล์หลัก | เมื่อไหร่ | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|-----------|--------|
| P3-7 | **Resize/compress รูปก่อน base64 + Vision** | `lib/image/prepare-for-vision.ts`, `lib/food/process-image.ts`, `lib/exercise/process-image.ts` | หลัง OPS-5 หรือเจอ OOM/timeout | รูปใหญ่ถูกย่อเป็น JPEG ~1280px / ~1MB; GIF ใช้เฟรมแรก | [x] |
| P3-8 | **Dynamic import `stripe` / `@react-pdf` นอก webhook** | `lib/stripe.ts`, `app/api/export/monthly/route.ts`, `next.config.ts` | หลัง P3-7 | webhook LINE ไม่ import pdf/stripe โดยตรง | [x] |
| P3-9 | **วัด `after()` ใน prod 1 สัปดาห์** | `lib/line/after-log.ts`, webhook-handlers, text-commands | มี log `after.start/ok/fail` ในโค้ดแล้ว — วัด 1 สัปดาห์ยังเป็นงานคน | [x] *log ในโค้ด; วัด prod = human* |
| P3-10 | **รวมโครง vision food/exercise** | `lib/ai/vision-json.ts`, `lib/ai/food-vision.ts`, `lib/ai/exercise-vision.ts` | หลัง G1 นิ่ง | helper ร่วม; JSON schema เดิม | [x] |
| P3-1 | Rate limit กระจาย (Redis/Upstash) | `lib/rate-limit.ts` | abuse / multi-instance | [ ] |
| P3-2 | Durable queue สำหรับ vision | เมื่อ P3-9 ชี้ว่า `after()` พัง | [ ] |
| P3-3 | เปิด UX habits / weekly | หลัง Evidence G1 ≥ 2 สัปดาห์ | [ ] |
| P3-4 | Stripe / multi-tenant จริงจัง | มีกลุ่มที่ 2 + ต้องการจ่าย | [ ] |
| P3-5 | แยก `subscriptions` vs `line_groups.plan` | ก่อนขาย Pro จริง | [ ] |
| P3-6 | Parallel LINE events ใน webhook | latency จากหลาย event ใน batch | [ ] |

**ย่อโค้ด (อย่าลบ schema):** ซ่อน billing/PDF; อย่าเอา `next-themes` ออกทั้งแอปจนกว่าจะวัด; เลือก LLM ตัวเดียวใน prod ได้โดยไม่ต้องลบแพ็กเกจอีกตัวทันที

---

## ลำดับงานที่แนะนำ (ปัจจุบัน)

1. **OPS-1 … OPS-5** — deploy + e2e (คน)  
2. **OPS-6** — สแกนฟรีหลังมี URL  
3. **วัด `after.*` ใน Vercel logs** หลังมี traffic (P3-9 human)  
4. **P3-1…P3-6** — เฉพาะเมื่อมีสัญญาณ  

---

## Test plan

### ปิดแล้วในโค้ด
- [x] `npm run build`  
- [x] Webhook บังคับ `x-line-signature`  
- [x] Cron ไม่รับ `?secret=`  
- [x] Admin = `users.is_admin`  
- [x] Verify + ลิมิตสมาชิก  
- [x] รูป retry ไม่ซ้ำ vision  
- [x] `/แผน` ไม่บล็อก webhook ด้วย LLM  

### ค้าง human
- [ ] Manual cron daily-plan (2 user)  
- [ ] Smoke `docs/DEPLOY.md` §5  
- [ ] `npm audit` ไม่มี critical ที่กระทบ runtime  

---

## สแกนฟรี (OPS-6) — อย่าอัปโหลด `.env`

### โค้ด / dependency
| เครื่องมือ | ใช้ทำอะไร |
|------------|-----------|
| `npm audit` (ในเครื่อง) | CVE ใน lockfile — รันก่อน |
| [SonarCloud](https://sonarcloud.io) | smell / bug (ฟรี public; private มีโควต้า) — **coverage:** `npm test -- --coverage` อัปโหลด `coverage/lcov.info` ผ่าน `.github/workflows/test.yml` + `sonar-project.properties` เมื่อมี secret `SONAR_TOKEN` |
| [CodeQL](https://github.com/github/codeql) บน GitHub Actions | security queries |
| [Snyk](https://snyk.io) | dependency CVE |
| [Socket.dev](https://socket.dev) | supply-chain npm |
| [Semgrep](https://semgrep.dev) | rule Next/TS |

ใช้ GitHub integration — อย่าแปะ zip ทั้ง repo บนเว็บไม่รู้จัก

### เว็บที่ขึ้นแล้ว (ต้องมี URL)
| เครื่องมือ | ใช้ทำอะไร |
|------------|-----------|
| [PageSpeed Insights](https://pagespeed.web.dev) | มือถือ — ยิง `/` (LIFF ล็อกอิน PSI วัดไม่ครบ) |
| Chrome Lighthouse | local `npm run start` |
| [securityheaders.com](https://securityheaders.com) | หัว HTTP หลัง Vercel |
| [Mozilla Observatory](https://observatory.mozilla.org) | คล้ายกัน |
| [bundlephobia.com](https://bundlephobia.com) | ขนาด `stripe`, `@react-pdf/renderer` |

Webhook/Vision วัดจาก **Vercel logs** ไม่ใช่ PSI

---

## Evidence รอบงาน

| รอบ | วันที่ | PR / commit | ปิด ID | โน้ต |
|-----|--------|-------------|--------|------|
| 1 | 2026-08-14 | `ca7a0ef` | P0-A1–A4, P0-B1–B4, P1-*, P2-1–12 | Admin=`users.is_admin`; migrations 0007+0008 |
| 2 | 2026-08-14 | refresh audit | — | ยืนยันบน `main`: ไม่มี P0/P1 ค้าง; บล็อก = human deploy/e2e |
| 3 | 2026-08-14 | `feature/neon-pool-perf` | Neon WS Pool | Pool max 1; bootstrap `/api/dashboard/home`; health `select 1`; UptimeRobot 5 นาที |
| 4 | 2026-08-14 | `feature/p3-vision-lazy-deps` | P3-7, P3-8, P3-10, P3-9 log | sharp compress; lazy stripe/pdf; vision-json; `after.*` logs |

---

## อ้างอิง (ไม่อ่านเป็นแผนแยก)

- `goal.md` — G1 / Evidence go-live  
- `flow.md` — flows 1:1  
- `docs/DEPLOY.md` — deploy + e2e  
- `docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md`  
- `docs/02-v0.1.x-stabilize/webhook-timeout-notes.md`  
- `docs/00-ops/human-release-gates.md`  

---

## สิ่งที่ห้ามทำตอนนี้

- อย่าเปิด P3-1 Redis / P3-2 queue / ฟีเจอร์ V0.2–V1 ใหม่ก่อน OPS-5 ผ่าน  
- อย่าลบ schema habits/Stripe/PDF ทั้งก้อน  
- อย่าเปลี่ยนไป Prisma / แยก backend / native app  
- อย่าแยกแผนหลายไฟล์ หรือแปะลิงก์กระจายใน `AGENTS.md` / `goal.md` / docs index  
- อย่าอัปโหลดซอร์ส+`.env` ไปเว็บสแกนที่ไม่ใช่ GitHub app  
