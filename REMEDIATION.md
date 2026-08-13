# FitKub — Agent Remediation Plan (ไฟล์เดียว)

> สำหรับ **Cursor / coding agent**: อ่านไฟล์นี้ไฟล์เดียวแล้วทำทีละขั้น P0 → P1 → P2  
> อ่านคู่กับ `goal.md` / `flow.md` / `AGENTS.md` / `docs/FitKub-spec.md` ตามปกติ แต่**งานแก้ทั้งหมดอยู่ในไฟล์นี้** — ไม่แยกแผนย่อย  
> จบรอบ: ติ๊ก checkbox ด้านล่าง + อัปเดต Evidence ในตารางท้ายไฟล์นี้ (+ `goal.md` ถ้าเกี่ยวกับ go-live)  
> Audit นี้รีเฟรชจาก `main` (HEAD ~ `10ff60f`, สิงหาคม 2026)

**สถานะ:** โค้ด G1 + V0.2/V1 อยู่ใน repo แล้ว — ค้าง human deploy + e2e (`goal.md` Blocked)  
**เป้าหมายผลิตภัณฑ์:** คู่รัก 2 คน ใช้จริงผ่าน LINE Group + LIFF; G1 > ฟีเจอร์ V0.2/V1  
**Privacy ที่ถูกต้องในโค้ดปัจจุบัน:** แผนเช้า + ผลวิเคราะห์รูปละเอียด → **1:1**; กลุ่ม → ack สั้น / CTA

---

## Rules (สำหรับ agent)

1. ทำทีละขั้นตามตาราง — `npm run build` / เทสผ่านก่อนขึ้นขั้นถัดไป  
2. หนึ่ง PR ต่อชั้นย่อยได้ (`P0-security`, `P0-perf`, …)  
3. ห้ามลบฟีเจอร์ V0.2/V1 ทั้งก้อน — **ซ่อนจาก UX คู่** หรือ flag; ลบทีหลังเมื่อมั่นใจ  
4. Privacy: แผนเช้า + ผลรูปละเอียด → **1:1**; กลุ่ม → ack สั้น — ห้ามกลับไป spam กลุ่มด้วย Flex ละเอียดโดยไม่มี ADR  
5. ห้ามเปิด wearable / i18n / native app / meal-plan AI เต็มรูป / queue infra โดยไม่มีหลักฐาน `after()` พังใน prod  
6. ห้ามเปลี่ยน stack (Prisma / แยก backend / mobile app) โดยไม่มีเหตุผลแรง  
7. อย่าประมาณเวลาเป็นวัน — พูดเป็นชั้นงาน + dependency  
8. ทุกข้อต้อง actionable: มีไฟล์เป้าหมาย + เกณฑ์ผ่าน

---

## แผนภาพ

```mermaid
flowchart TB
  subgraph P0["P0 — บล็อก go-live"]
    SEC["P0-A Security / correctness"]
    PERF["P0-B LINE / cron performance"]
  end
  subgraph P1["P1 — Harden"]
    DOC["P1-A Docs sync + ซ่อนเมนูเกิน"]
    API["P1-B API quality"]
    QRY["P1-C Query / payload"]
  end
  subgraph P2["P2 — Maintain"]
    DRY["DRY / index / god files / LIFF"]
  end
  subgraph P3["P3 — Later only"]
    LATER["Redis RL / durable queue / เปิด V0.2+"]
  end
  SEC --> PERF
  PERF --> DOC
  DOC --> API
  API --> QRY
  QRY --> DRY
  DRY --> LATER
```

---

## A. ภาพระบบ (สรุปจากโค้ดปัจจุบัน)

| Flow | สถานะในโค้ด | หมายเหตุ |
|------|-------------|----------|
| F1 join/verify + expiry leave | มี | `webhook-handlers` + cron daily-plan รวม expire; webhook ยัง `after(expire)` ทุก POST |
| F2 รูปอาหาร | มี แต่เป็น **DM** | กลุ่มตอบชี้ไป 1:1; vision ใน `after()` |
| F3 onboarding | มี | LIFF ยาว (~600 บรรทัด) |
| F4 daily plan cron | มี → **1:1 Flex** | `generateAndPushDailyPlanForUser`; LLM ถ้า plan gate เปิด (free = trial 7 วัน) |
| F5 คำสั่งข้อความ | มีใน DM | `/แผน` `/น้ำหนัก` `/สรุปวันนี้` + habit cmds (V0.2) |
| F6 LIFF dashboard | มี | food / plans / exercise / weight / profile |

**เกิน G1 ที่อยู่ในโค้ดแล้ว (อย่าลบก้อน — ซ่อน/flag ก่อน):** habits + evening cron, weekly summary, Stripe/billing LIFF, monthly PDF, admin LIFF, dark mode (`theme-provider`), multi-tenant plan gates (`lib/tenant.ts`), Sentry bridge, exercise vision

**Docs ขัดโค้ด:** `flow.md` F2/F4 ยังบอกวิเคราะห์รูปในกลุ่ม + Flex แผนในกลุ่ม; `lib/nutrition/tdee.ts` ข้อความแผนยังบอกส่งรูปในกลุ่ม; `docs/05-test-uat/qa-test.md` คาด Flex จากกลุ่ม; `docs/02-…/webhook-timeout-notes.md` ยังพูด push Flex กลับกลุ่ม

---

## B. จุดอ่อน (เรียงความรุนแรง)

1. **Security:** hardcode admin LINE id; cron รับ `?secret=`  
2. **Correctness:** verify ตั้ง `active` ก่อนเช็คลิมิตสมาชิก; ไม่มี idempotency รูป LINE  
3. **Reliability/perf:** cron regenerate + LLM ทีละ user; `/แผน` อาจรอ LLM เมื่อยังไม่มีแผน; รูปไม่มีเพดานขนาดก่อน base64  
4. **Privacy UX bug risk:** DM push ล้มเหลวแล้วยังอาจสื่อว่าส่งแชทส่วนตัวแล้ว (กลุ่ม path เก่า / ข้อความทdee)  
5. **DX:** docs เก่า, dual flags, god files, Zod แทบไม่มีบน mutate API

---

## C. เพิ่ม / ตัด / เยอะเกิน / ซ้ำเกิน

### 1. ควรเพิ่ม (จำเป็น go-live / กันพัง)
- Admin fail-closed + cron header-only  
- Verify atomic + food/exercise message idempotency  
- Image size bound + webhook/cron `maxDuration`  
- Cron skip/reuse plan วันนี้เมื่อไม่จำเป็น regenerate  
- `/แผน` ไม่บล็อก webhook ด้วย LLM  

### 2. ควรตัดหรือซ่อนจาก UX คู่
- ลิงก์ billing / monthly PDF จาก profile (เก็บ route ไว้ให้ admin/อนาคต)  
- Dark mode toggle ถ้าไม่จำเป็นต่อคู่  
- Habit evening / weekly ซ่อนจากเมนูคำสั่งช่วยเหลือถ้ายังไม่เปิด V0.2 ให้คู่ (หรือปล่อยคำสั่งไว้แต่ไม่โฆษณา)  
- `/dashboard` → admin redirect  

### 3. เยอะเกิน
- Onboarding ยาว; landing / design assets; admin surface ในทางผู้ใช้; branches release/* จำนวนมาก; docs หลาย wave  

### 4. ทำซ้ำเกิน
- `habit_ping_enabled` ใน `user_profiles` + `notification_preferences`  
- dual OpenAI/Anthropic ใน `food-vision` / `exercise-vision` / `daily-menu`  
- verify-expiry: cron daily-plan + webhook `after` + `/api/cron/verify-expiry`  
- weekly: ฝังใน habit-evening + `/api/cron/weekly-summary`  
- alias ตาย `pushDailyPlanToGroups`  
- LIFF hooks ยิง API แยกหลายรอบ  

---

## P0 — ต้องทำก่อนใช้จริง

### P0-A Security & correctness

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P0-A1 | **Admin fail-closed** — `users.is_admin` (ตัด hardcode/`ADMIN_LINE_USER_IDS`); ไม่มี flag → 403 | `lib/admin.ts`, schema, migration, admin LIFF toggle | ไม่มี LINE id คงที่ในโค้ด; `is_admin=false` = 403 | [x] |
| P0-A2 | **Cron secret** — รับเฉพาะ `Authorization: Bearer` หรือ `x-cron-secret`; **ตัด** `?secret=` | `lib/cron-auth.ts` + docs ที่อ้าง query (`docs/DEPLOY.md` manual curl ถ้ายังมี) | grep ไม่เจอ `searchParams.get("secret")` | [x] |
| P0-A3 | **Verify transaction** — เช็คลิมิต/membership **ก่อนหรือใน tx เดียวกับ** `status = active`; อย่าปล่อยกลุ่ม active โดยไม่มีสมาชิกเมื่อโดนลิมิต | `app/api/groups/verify/route.ts`, `lib/tenant.ts` | กลุ่มเต็ม → verify fail + ไม่ค้าง active ผิดปกติ | [x] |
| P0-A4 | **Food/exercise image idempotency** — เก็บ LINE `message.id` + unique; retry ข้าม vision ซ้ำ | `lib/line/webhook-handlers.ts`, `lib/db/schema.ts`, migration ใหม่ใน `drizzle/` | event ซ้ำ → ไม่พอง logs / ไม่เรียก vision ซ้ำ | [x] |

### P0-B Performance (LINE / serverless)

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P0-B1 | **เอา LLM ออกจาก webhook sync path ของ `/แผน`** — ใช้แผนที่มี; ถ้ายังไม่มี → reply เร็ว (template หรือ “กำลังสร้าง”) แล้ว generate/push ใน `after()` | `lib/line/webhook-handlers.ts`, `lib/nutrition/plans.ts`, `lib/ai/daily-menu.ts` | webhook ไม่รอ `generateDailyMenuWithLlm` ก่อนตอบ LINE | [x] |
| P0-B2 | **Cron daily-plan** — ตั้ง `maxDuration`; **skip regenerate** ถ้ามีแผนวันนี้แล้ว (ยัง push ได้ถ้ายังไม่ส่ง); concurrency จำกัด 2–3 | `app/api/cron/daily-plan/route.ts`, `lib/nutrition/plans.ts` | cron จบในงบเวลา; ไม่เรียก LLM ซ้ำโดยไม่จำเป็น (สำคัญตอน free trial `aiMenu`) | [x] |
| P0-B3 | **Vision image bounds** — จำกัดขนาดจาก LINE; resize/compress ก่อน base64; `maxDuration` ที่ webhook ถ้าจำเป็น | `lib/line/client.ts` (`downloadMessageContent`), `lib/food/process-image.ts`, `lib/exercise/process-image.ts`, `lib/ai/food-vision.ts`, `lib/ai/exercise-vision.ts`, `app/api/line/webhook/route.ts` | รูปใหญ่ไม่ OOM; มี reject/resize ชัด | [x] |
| P0-B4 | **อย่าให้ weekly กินเวลา habit-evening** — แยกงบเวลา / ไม่ให้ Sunday timeout ทั้งชุด | `app/api/cron/habit-evening/route.ts`, `lib/nutrition/weekly.ts`, `app/api/cron/weekly-summary/route.ts` | evening ping ไม่พังเพราะ weekly | [x] |

**Acceptance P0:** A1–A4 + B1–B4 + `npm run build` ผ่าน · ใส่ค่า `maxDuration` / ขีดจำกัดรูปในคำอธิบาย PR

---

## P1 — Harden

### P1-A Docs / scope UX

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P1-A1 | **Sync docs → 1:1 privacy** — แก้ข้อความที่ยังบอก push แผนหรือวิเคราะห์รูปในกลุ่ม | `flow.md`, `docs/FitKub-spec.md` (ถ้ายังค้าง), `docs/01-v0.1-mvp/e2e-test-matrix.md`, `docs/05-test-uat/qa-test.md`, `docs/05-test-uat/uat-checklist.md`, `docs/02-v0.1.x-stabilize/webhook-timeout-notes.md`, `lib/nutrition/tdee.ts` (copy ใน summary) | ตรงกับโค้ด + `docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md` | [x] |
| P1-A2 | **ซ่อนเมนูนอก G1 จาก UX คู่** — billing, monthly PDF, dark (ถ้าไม่จำเป็น) | `app/liff/profile/page.tsx`, `components/liff/report-request-buttons.tsx`, `components/theme-toggle.tsx` / `app/layout.tsx` | ผู้ใช้ทั่วไปไม่เจอ Stripe/PDF โดยไม่ตั้งใจ; route ยังอยู่ | [x] |
| P1-A3 | **Redirect `/dashboard`** — ส่ง `/liff/dashboard` (อย่าส่ง `/liff/admin`) | `app/(web)/dashboard/page.tsx`, `docs/DEPLOY.md` บรรทัดที่อ้าง redirect | `/dashboard` ไม่เปิด admin โดยไม่ผ่าน allowlist | [x] |

### P1-B API quality

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P1-B1 | **Zod บน API ที่ mutate** — food edit, weight, profile, habit, exercise | `app/api/food-logs/[id]/route.ts`, `app/api/weight-logs/route.ts`, `app/api/profile/route.ts`, `app/api/habit-logs/route.ts`, `app/api/exercise-logs/*` | body ผิด → 400; ช่วงน้ำหนัก/แคลสมเหตุสมผล | [x] |
| P1-B2 | **แยก 401 vs 500** — `LineAuthError` → 401; อื่น → 500 + `captureException` | เช่น `app/api/groups/verify/route.ts`, `app/api/profile/route.ts`, `app/api/dashboard/summary/route.ts`, `lib/line/auth.ts` | DB พัง ≠ Unauthorized | [x] |
| P1-B3 | **DM food/exercise push fail** — อย่าหลอกว่าส่งแชทส่วนตัวสำเร็จ | `lib/food/process-image.ts`, `lib/exercise/process-image.ts` | fail → ข้อความชัด / retry hint; ไม่ ack เท็จ | [x] |
| P1-B4 | **Verify-expiry ไม่เงียบ** — ไม่ empty catch; อย่า mark `rejected` ก่อน leave สำเร็จ (หรือมี retry + สถานะแยก) | `app/api/line/webhook/route.ts`, `expireUnverifiedGroups` ใน `lib/line/webhook-handlers.ts` | มี log/Sentry; สถานะตรงการ leave | [x] |

### P1-C Query / payload performance

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P1-C1 | **Webhook ไม่ expire ทุก request** — พึ่ง cron เป็นหลัก (หรือ throttle เช่น 1 ครั้ง / N นาที) | `app/api/line/webhook/route.ts` | ไม่เรียก `expireUnverifiedGroups` ทุก POST | [x] |
| P1-C2 | **ลด N+1** — habit evening, weekly, `GET /api/plans` sum แคลต่อแถว | `lib/habits.ts`, `lib/nutrition/weekly.ts`, `app/api/plans/route.ts` | batch/join หรือ aggregate ช่วงวันครั้งเดียว | [x] |
| P1-C3 | **Slim payloads** — list food ไม่คืน `ai_raw_response`; dashboard select เท่าที่ใช้; ลด/เลื่อน presign | `app/api/food-logs/route.ts`, `app/api/dashboard/summary/route.ts` | response เล็กลงบนมือถือ | [x] |
| P1-C4 | **Presign TTL** — อย่า 7 วันถ้าเลี่ยงได้; TTL สั้นหรือ proxy | `lib/food/process-image.ts` (`PRESIGN_TTL_SEC`), `lib/exercise/process-image.ts` ถ้ามี | TTL สมเหตุสมผล + เหตุผลใน PR | [x] |

**Acceptance P1:** ระบุใน PR ว่าข้อไหนทำ/เลื่อน · build ผ่าน

---

## P2 — Maintainability / ลดซ้ำ

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P2-1 | แหล่งเดียวของ `habit_ping_enabled` (เลิกสองธงขัดกัน) | `lib/db/schema.ts`, `app/api/profile/route.ts`, `app/api/notification-prefs/route.ts`, `lib/habits.ts`, `lib/notifications/prefs.ts`, LIFF profile | ธงเดียวหรือ sync helper เดียว | [x] |
| P2-2 | แชร์ dual LLM helper (+ dynamic import ได้) | `lib/ai/food-vision.ts`, `lib/ai/exercise-vision.ts`, `lib/ai/daily-menu.ts` | ไม่คัดลอก client setup 3 ที่ | [x] |
| P2-3 | รวม verify-expiry / weekly ให้มี path หลักชัด | `vercel.json`, `app/api/cron/*`, docs ในไฟล์นี้ | ไม่มี endpoint ผี; เอกสารตรงโค้ด | [x] |
| P2-4 | ลบ alias ตาย `pushDailyPlanToGroups` ถ้าไม่มี caller | `lib/nutrition/plans.ts` | grep สะอาด | [x] |
| P2-5 | ย่อ onboarding วันแรก (สูง/น้ำหนัก/เป้า/activity); รายละเอียดไปโปรไฟล์ | `app/liff/onboarding/page.tsx` | onboard เร็วขึ้น; TDEE ยังคำนวณได้ | [x] |
| P2-6 | แยก god files: webhook / flex / admin / onboarding | `lib/line/webhook-handlers.ts`, `lib/line/flex-messages.ts`, `app/liff/admin/page.tsx`, `app/liff/onboarding/page.tsx` | แยกตาม event/command หรือ section | [x] |
| P2-7 | Index: `onboarding_completed`; `(status, verification_expires_at)` | migration ใน `drizzle/` | มี comment ใน migration | [x] |
| P2-8 | R2 `S3Client` singleton | `lib/r2/client.ts` | ไม่ `new S3Client` ทุกเรียก | [x] |
| P2-9 | LIFF bootstrap ลด waterfall | `lib/liff/use-dashboard-data.ts`, `lib/line/liff.ts`, dashboard pages | ยิงน้อยลงหลัง ready | [x] |
| P2-10 | PDF ไม่บล็อก UX (cache/job) ถ้ายังเปิด export | `app/api/export/monthly/route.ts`, `app/liff/report/monthly/page.tsx` | ไม่รอ render ยาวบนมือถือ | [x] |
| P2-11 | รวม `hhmm` / IF normalize helper | `lib/nutrition/plans.ts`, `lib/habits.ts`, `app/api/profile/route.ts` | helper เดียวใน `lib/` | [x] |
| P2-12 | Env รวมศูนย์ใน `lib/env.ts`; fail boot ถ้าขาด key สำคัญใน prod | `lib/env.ts` + callers (`lib/admin.ts`, Stripe, Sentry) | ลด `process.env` กระจายโดยไม่ validate | [x] |

---

## P3 — ทีหลัง (มีสัญญาณจริงค่อยทำ)

| ID | งาน | เมื่อไหร่ | ทำแล้ว |
|----|------|-----------|--------|
| P3-1 | Rate limit กระจาย (Redis/Upstash) — แทน in-memory `lib/rate-limit.ts` | abuse จริง / multi-instance | [ ] |
| P3-2 | Durable queue สำหรับ vision | `after()` พังเป็น P0 จาก prod | [ ] |
| P3-3 | เปิด UX habits / weekly | หลัง Evidence G1 ≥ 2 สัปดาห์ | [ ] |
| P3-4 | Stripe / multi-tenant จริงจัง | มีกลุ่มที่ 2 + ความต้องการจ่าย | [ ] |
| P3-5 | แยก `subscriptions` vs `line_groups.plan` ให้ชัด | ก่อนขาย Pro จริง | [ ] |
| P3-6 | Parallel LINE events ใน webhook (ระวัง rate limit LINE) | latency จากหลาย event ใน batch | [ ] |

---

## ลำดับ PR ที่แนะนำ

1. `P0-security` — A1–A4  
2. `P0-perf` — B1–B4  
3. `P1-docs-ux` — A1–A3  
4. `P1-api-perf` — B1–B4 + C1–C4  
5. `P2-*` — หลัง go-live นิ่ง  

**Human คู่ขนาน (ไม่ใช่งาน agent หลัก):** Neon / R2 / LINE / OpenAI|Anthropic / Vercel ตาม `docs/DEPLOY.md` + Evidence ใน `goal.md`

---

## Test plan ขั้นต่ำหลัง P0

- [x] `npm run build`  
- [x] Webhook ยังบังคับ `x-line-signature`  
- [x] Cron ไม่รับ `?secret=` แต่รับ Bearer / `x-cron-secret`  
- [x] Admin ไม่ผ่านถ้า `users.is_admin` เป็น false  
- [x] Verify กลุ่ม + ลิมิตสมาชิก (เต็มแล้วไม่ค้าง active ผิด)  
- [x] รูป/retry ไม่สร้าง log + vision ซ้ำ  
- [x] `/แผน` ไม่ทำให้ webhook ช้าผิดปกติแม้ยังไม่มีแผนวันนี้  
- [ ] Manual cron daily-plan จบในงบเวลา (2 user) — human staging  
- [ ] Smoke `docs/DEPLOY.md` §5 เมื่อมี staging  

---

## D. Performance สแกน (P0/P1/P2)

| ระดับ | ปัญหา | ไฟล์ | วิธีแก้สั้น |
|-------|--------|------|-------------|
| **P0** | `/แผน` → `getOrCreateTodayPlanForUser` → อาจ `generateDailyMenuWithLlm` บน sync webhook | `webhook-handlers.ts`, `plans.ts`, `daily-menu.ts` | reply เร็ว + `after()` / template ก่อน |
| **P0** | Cron `for` ทีละ user + regenerate LLM ทุกครั้งผ่าน `generateDailyPlanForUser` | `daily-plan/route.ts`, `plans.ts` | skip ถ้ามีแผน; concurrency; `maxDuration` |
| **P0** | รูปเต็ม → Buffer → base64 ใน memory ไม่มีเพดาน | `client.ts` download, `food-vision.ts`, `exercise-vision.ts` | max bytes + compress |
| **P0** | Sunday: habit + weekly ใน invocation เดียว | `habit-evening/route.ts` | แยกงบ / early return weekly ถ้าใกล้ timeout |
| **P1** | `expireUnverifiedGroups` ทุก webhook POST | `webhook/route.ts` | พึ่ง cron / throttle |
| **P1** | N+1: plans list sum ต่อวัน; habit prefs ต่อ user | `plans/route.ts`, `habits.ts`, `weekly.ts` | aggregate / join |
| **P1** | Food list กระจาย `...r` รวม `ai_raw_response` + presign ทุกแถว | `food-logs/route.ts` | omit raw; lazy image |
| **P1** | Presign อาหาร 7 วัน | `food/process-image.ts` | TTL สั้นกว่า |
| **P2** | R2 client ใหม่ทุกเรียก | `r2/client.ts` | singleton |
| **P2** | LIFF hooks waterfall หลาย endpoint | `use-dashboard-data.ts` | รวม bootstrap |
| **P2** | in-memory rate limit ต่อ instance | `rate-limit.ts` | P3 Redis เมื่อจำเป็น |
| **P2** | events ทีละตัวใน webhook | `webhook-handlers.ts` | P3 parallel ระวัง |

---

## E. คุณภาพการเขียนโค้ดสแกน (P0/P1/P2)

| ระดับ | ปัญหา | ไฟล์ | วิธีแก้สั้น |
|-------|--------|------|-------------|
| **P0** | Hardcode admin LINE id | `lib/admin.ts` | fail-closed บน env |
| **P0** | Cron `?secret=` ใน URL (leak ใน logs) | `lib/cron-auth.ts` | header only |
| **P0** | Verify: active ก่อน `assertCanAddMember` | `groups/verify/route.ts` | reorder / transaction |
| **P0** | ไม่มี unique LINE message id → retry ซ้ำ vision | `webhook-handlers.ts`, schema | idempotency key |
| **P1** | Mutate API ไม่มี Zod (มีแค่ cast) | `app/api/profile`, food, weight, habit | Zod + 400 |
| **P1** | catch กลืนเป็น 401 | `groups/verify`, `profile` GET | แยก auth vs server error |
| **P1** | empty catch บน expire ใน webhook | `webhook/route.ts` | log + Sentry |
| **P1** | leave แล้ว reject แม้ leave fail | `expireUnverifiedGroups` | retry / สถานะค้าง |
| **P2** | Dual source: habit ping flags; plan on group vs Stripe | schema, prefs, `stripe.ts`, `tenant.ts` | แหล่งเดียว |
| **P2** | Dead alias `pushDailyPlanToGroups` | `plans.ts` | ลบ |
| **P2** | God files 500–650 บรรทัด | webhook-handlers, flex-messages, onboarding, admin | แยกโมดูล |
| **P2** | `hhmmFromTime` คัดลอกหลายที่ | plans, habits, profile | helper ร่วม |

---

## สรุปจุดอ่อนจากสแกน (อ้างอิงสั้น)

### Security / correctness
- `lib/admin.ts` — ~~`DEFAULT_ADMIN_IDS`~~ → `users.is_admin`  
- `lib/cron-auth.ts` — ~~`?secret=`~~ → header only  
- `app/api/groups/verify/route.ts` — membership/limit ก่อน active  
- idempotency รูป → `line_message_id` unique 

### Performance
- `/แผน` + cron รอ/ยิง LLM; free trial เปิด `aiMenu`  
- รูปเต็ม + base64 ใน `after()` ไม่มีเพดาน  
- expire ทุก webhook; N+1 ใน habit/weekly/plans  
- food list คืน `ai_raw_response`; presign TTL 7 วัน  
- rate limit in-memory บน serverless  

### คุณภาพ / ซ้ำเกิน
- `habit_ping_enabled` สองที่; Stripe/`line_groups.plan` สองชั้น  
- dual OpenAI/Anthropic คัดลอก 3 ไฟล์ AI  
- verify-expiry / weekly หลาย entrypoint  
- god files + API mutate ไม่มี Zod + catch → 401  

### เยอะเกินสำหรับคู่ 2 คน (ซ่อนก่อน อย่าลบก้อน)
- Stripe / billing LIFF, monthly PDF, dark mode, habits/weekly UX, admin redirect จาก `/dashboard`, landing ใหญ่  

---

## Evidence รอบงาน (กรอกหลังทำ)

| รอบ | วันที่ | PR / commit | ปิด ID | โน้ต |
|-----|--------|-------------|--------|------|
| 1 | 2026-08-14 | local (pre-push) | P0-A1–A4, P0-B1–B4, P1-*, P2-1–12 | Admin=`users.is_admin`; migrations 0007+0008; P3 คง later |

---

## อ้างอิง path ที่เกี่ยวข้อง (ไม่อ่านเป็นแผนแยก)

- `goal.md` — G1 checklist / Evidence go-live  
- `flow.md` — flows (ต้อง sync ใน P1-A1)  
- `docs/DEPLOY.md` — deploy + e2e มนุษย์  
- `docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md` — โมเดล 1:1  
- `docs/02-v0.1.x-stabilize/webhook-timeout-notes.md` — `after()` (ต้อง sync)  
- `docs/00-ops/human-release-gates.md` — ประตู human  

---

## สิ่งที่ห้ามทำตอนนี้

- อย่าเริ่มฟีเจอร์ V0.2/V1 ใหม่หรือ “polish UI” ก่อนปิด P0  
- อย่าลบ schema habits/Stripe/PDF ทั้งก้อน  
- อย่าเปลี่ยนไป Prisma / แยก backend / native app  
- อย่าแยกแผนเป็นหลายไฟล์ หรือแปะลิงก์กระจายใน `AGENTS.md` / `goal.md` / docs index แค่เพื่อ remediation  
- อย่าเปิด queue infra จนกว่ามีหลักฐาน `after()` พังใน production  
