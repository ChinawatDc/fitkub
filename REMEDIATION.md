# FitKub — Agent Remediation Plan (ไฟล์เดียว)

> สำหรับ **Cursor / coding agent**: อ่านไฟล์นี้ไฟล์เดียวแล้วทำทีละขั้น P0 → P1 → P2  
> อ่านคู่กับ `goal.md` / `flow.md` / `AGENTS.md` / `docs/FitKub-spec.md` ตามปกติ แต่**งานแก้ทั้งหมดอยู่ในไฟล์นี้** — ไม่แยกแผนย่อย  
> จบรอบ: ติ๊ก checkbox ด้านล่างในไฟล์นี้ + อัปเดต Evidence ใน `goal.md` ถ้าเกี่ยวกับ go-live  
> ต้องการให้ AI รัน audit ใหม่ / รีเฟรชแผนนี้: ใช้ prompt ใน `AUDIT-PROMPT.md`

**สถานะ:** โค้ด G1 (+ V0.2/V1) อยู่ใน repo แล้ว — ค้าง human deploy + e2e  
**เป้าหมาย:** แก้ correctness / security / performance / คุณภาพโค้ด ก่อนหรือคู่ขนาน go-live คู่ 2 คน

---

## Rules

1. ทำทีละขั้นตามตาราง — build/เทสผ่านก่อนขึ้นขั้นถัดไป  
2. หนึ่ง PR ต่อชั้นย่อยได้ (`P0-security`, `P0-perf`, …)  
3. ห้ามลบฟีเจอร์ V0.2/V1 ทั้งก้อน — **ซ่อนจาก UX คู่** หรือ flag; ลบทีหลังเมื่อมั่นใจ  
4. Privacy ที่ถูกต้อง: แผนเช้า + ผลวิเคราะห์รูปละเอียด → **1:1**; กลุ่ม → ack สั้น / CTA  
5. ห้ามเปิด wearable / i18n / native app / meal-plan AI เต็มรูป / queue infra โดยไม่มีหลักฐาน `after()` พังใน prod  
6. ห้ามเปลี่ยนกลับไป spam กลุ่มด้วย Flex ละเอียดโดยไม่มี ADR  

---

## แผนภาพ

```mermaid
flowchart TB
  subgraph P0["P0 — บล็อก go-live"]
    SEC[Security / correctness]
    PERF[LINE / cron performance]
  end
  subgraph P1["P1 — Harden"]
    DOC[Docs sync + ซ่อนเมนูเกิน]
    API[API quality + N+1 / payload]
  end
  subgraph P2["P2 — Maintain"]
    DRY[ลดซ้ำ / ย่อ UI / index]
  end
  subgraph P3["P3 — Later"]
    LATER[Redis rate limit / durable queue / เปิด V0.2+]
  end
  P0 --> P1 --> P2 --> P3
```

---

## P0 — ต้องทำก่อนใช้จริง

### P0-A Security & correctness

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P0-A1 | **Admin fail-closed** — ตัด `DEFAULT_ADMIN_IDS` hardcode; ไม่มี `ADMIN_LINE_USER_IDS` → ไม่มี admin | `lib/admin.ts`, `.env.example` | ไม่มี LINE id คงที่ในโค้ด; unset env = admin 401/403 | [ ] |
| P0-A2 | **Cron secret** — รับเฉพาะ `Authorization: Bearer` หรือ `x-cron-secret`; **ตัด** `?secret=` | `lib/cron-auth.ts` + docs ที่อ้าง query | grep ไม่เจอ `searchParams.get("secret")` | [ ] |
| P0-A3 | **Verify transaction** — เช็คลิมิต/membership **ก่อนหรือใน tx เดียวกับ** `status = active`; อย่าปล่อยกลุ่ม active โดยไม่มีสมาชิกเมื่อโดนลิมิต | `app/api/groups/verify/route.ts` | กลุ่มเต็ม → verify fail + ไม่ค้าง active ผิดปกติ | [ ] |
| P0-A4 | **Food image idempotency** — เก็บ LINE `message.id` + unique; retry ข้าม vision ซ้ำ | `lib/line/webhook-handlers.ts`, `lib/db/schema.ts`, migration ใหม่ใน `drizzle/` | event ซ้ำ → ไม่พอง `food_logs` / ไม่เรียก vision ซ้ำ | [ ] |

### P0-B Performance (LINE / serverless)

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P0-B1 | **เอา LLM ออกจาก webhook sync** — `/แผน` ใช้แผนที่มีหรือ reply เร็ว แล้ว generate/push ใน `after()` | `lib/line/webhook-handlers.ts`, `lib/nutrition/plans.ts` | webhook ไม่รอ `generateDailyMenuWithLlm` ก่อนตอบ LINE | [ ] |
| P0-B2 | **Cron daily-plan** — `maxDuration`; skip ถ้ามีแผนวันนี้แล้ว (ถ้านโยบายอนุญาต); concurrency 2–3 | `app/api/cron/daily-plan/route.ts`, `lib/nutrition/plans.ts` | cron จบในงบเวลา; ไม่ regenerate ซ้ำโดยไม่จำเป็น | [ ] |
| P0-B3 | **Vision image bounds** — จำกัดขนาดจาก LINE; resize/compress ก่อน base64; `maxDuration` ที่ webhook ถ้าจำเป็น | `lib/food/process-image.ts`, `lib/ai/food-vision.ts`, `lib/line/client.ts` | รูปใหญ่ไม่ OOM; มี reject/resize ชัด | [ ] |
| P0-B4 | **อย่าให้ weekly กินเวลา habit-evening** — แยกงบเวลา / ไม่ให้ Sunday timeout ทั้งชุด | `app/api/cron/habit-evening/route.ts`, `lib/nutrition/weekly.ts` | evening ping ไม่พังเพราะ weekly | [ ] |

**Acceptance P0:** A1–A4 + B1–B4 + `npm run build` ผ่าน · ใส่ค่า `maxDuration` / ขีดจำกัดรูปในคำอธิบาย PR

---

## P1 — Harden

### P1-A Docs / scope UX

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P1-A1 | **Sync docs → 1:1 privacy** — แก้ข้อความที่ยังบอก push แผนหรือ Flex อาหารในกลุ่ม | `flow.md`, `docs/FitKub-spec.md`, `docs/01-v0.1-mvp/e2e-test-matrix.md`, `docs/05-test-uat/wave0-ops.md` | ตรงกับโค้ด + `docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md` | [ ] |
| P1-A2 | **ซ่อนเมนูนอก G1 จาก UX คู่** — billing, monthly PDF, dark (ถ้าไม่จำเป็น), ลิงก์ admin ใน nav ผู้ใช้ | `app/liff/profile/page.tsx`, bottom-nav/shell, billing/report pages | ผู้ใช้ทั่วไปไม่เจอ Stripe/PDF/admin โดยไม่ตั้งใจ | [ ] |
| P1-A3 | **Redirect `/dashboard`** — อย่าส่งไป `/liff/admin`; ส่ง `/liff/dashboard` หรือลบความสับสน | `app/(web)/dashboard/page.tsx` | `/dashboard` ไม่เปิด admin โดยไม่ผ่าน allowlist | [ ] |

### P1-B API quality

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P1-B1 | **Zod/schema ร่วมบน API ที่ mutate** — food edit, weight, profile, habit | `app/api/food-logs/[id]`, `weight-logs`, `profile`, `habit-logs` | body ผิด → 400; ช่วงน้ำหนัก/แคลสมเหตุสมผล | [ ] |
| P1-B2 | **แยก 401 vs 500** — `LineAuthError` → 401; อื่น → 500 + `captureException` | API routes ที่กลืน error เป็น 401 | DB พัง ≠ Unauthorized | [ ] |
| P1-B3 | **DM food push fail** — fallback กลุ่ม หรือไม่ ack ว่าส่งแชทส่วนตัวแล้ว | `lib/food/process-image.ts` | ไม่หลอกผู้ใช้ | [ ] |
| P1-B4 | **Verify-expiry ไม่เงียบ** — ไม่ empty catch; อย่า mark `rejected` ก่อน leave สำเร็จ (หรือมี retry) | `app/api/line/webhook/route.ts`, `expireUnverifiedGroups` ใน webhook-handlers | มี log/Sentry; สถานะตรงการ leave | [ ] |

### P1-C Query / payload performance

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P1-C1 | **Webhook ไม่ expire ทุก request** — พึ่ง cron เป็นหลัก | `app/api/line/webhook/route.ts` | ไม่เรียก `expireUnverifiedGroups` ทุก POST | [ ] |
| P1-C2 | **ลด N+1** — habit evening, weekly, `GET /api/plans` sum แคลต่อแถว | `lib/habits.ts`, `lib/nutrition/weekly.ts`, `app/api/plans/route.ts` | batch/join หรือ aggregate ช่วงวันครั้งเดียว | [ ] |
| P1-C3 | **Slim payloads** — list food ไม่คืน `ai_raw_response`; dashboard select เท่าที่ใช้; ลด/เลื่อน presign | `app/api/food-logs/route.ts`, `app/api/dashboard/summary/route.ts` | response เล็กลงบนมือถือ | [ ] |
| P1-C4 | **Presign TTL** — อย่า 7 วันถ้าเลี่ยงได้; TTL สั้นหรือ proxy | `lib/food/process-image.ts` (`PRESIGN_TTL_SEC`) | TTL สมเหตุสมผล + เหตุผลใน PR | [ ] |

**Acceptance P1:** ระบุใน PR ว่าข้อไหนทำ/เลื่อน · build ผ่าน

---

## P2 — Maintainability / ลดซ้ำ

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | ทำแล้ว |
|----|------|----------|-----------|--------|
| P2-1 | แหล่งเดียวของ `habit_ping_enabled` (เลิกสองธงขัดกัน) | schema, profile API, notification-prefs, `habits.ts`, LIFF profile | ธงเดียวหรือ sync helper เดียว | [ ] |
| P2-2 | แชร์ dual LLM helper (+ dynamic import ได้) | `lib/ai/food-vision.ts`, `lib/ai/daily-menu.ts` | ไม่คัดลอก client setup | [ ] |
| P2-3 | รวม verify-expiry / weekly ให้มี path หลักชัด | cron routes + `vercel.json` | docs ในไฟล์นี้ตรงโค้ด; ไม่มี endpoint ผี | [ ] |
| P2-4 | ลบ alias ตาย `pushDailyPlanToGroups` ถ้าไม่มี caller | `lib/nutrition/plans.ts` | grep สะอาด | [ ] |
| P2-5 | ย่อ onboarding วันแรก (สูง/น้ำหนัก/เป้า/activity); รายละเอียดไปโปรไฟล์ | `app/liff/onboarding/page.tsx` | onboard เร็วขึ้น; TDEE ยังคำนวณได้ | [ ] |
| P2-6 | แยก god files: webhook / flex / admin / onboarding | ตาม path เดิม | แยกตาม event/command หรือ section | [ ] |
| P2-7 | Index: `onboarding_completed`; `(status, verification_expires_at)` | migration ใน `drizzle/` | มี comment ใน migration | [ ] |
| P2-8 | R2 `S3Client` singleton | `lib/r2/client.ts` | ไม่ new client ทุกเรียก | [ ] |
| P2-9 | LIFF bootstrap API ลด waterfall | `lib/liff/*` + API ถ้าจำเป็น | dashboard ยิงน้อยลงหลัง ready | [ ] |
| P2-10 | PDF ไม่บล็อก UX (cache/job) ถ้ายังเปิด export | `app/api/export/monthly`, LIFF report | ไม่รอ render ยาวบนมือถือ | [ ] |
| P2-11 | รวม `hhmm` / IF normalize helper | `plans.ts`, `habits.ts`, `profile/route.ts` | helper เดียวใน `lib/` | [ ] |
| P2-12 | Env รวมศูนย์ใน `lib/env.ts`; fail boot ถ้าขาด key สำคัญใน prod | `lib/env.ts` + callers | ลด `process.env` กระจายโดยไม่ validate | [ ] |

---

## P3 — ทีหลัง (มีสัญญาณจริงค่อยทำ)

| ID | งาน | เมื่อไหร่ | ทำแล้ว |
|----|------|-----------|--------|
| P3-1 | Rate limit กระจาย (Redis/Upstash) | abuse จริง / multi-instance | [ ] |
| P3-2 | Durable queue สำหรับ vision | `after()` พังเป็น P0 จาก prod | [ ] |
| P3-3 | เปิด UX habits / weekly | หลัง Evidence G1 ≥ 2 สัปดาห์ | [ ] |
| P3-4 | Stripe / multi-tenant จริงจัง | มีกลุ่มที่ 2 + ความต้องการจ่าย | [ ] |
| P3-5 | แยก `subscriptions` vs `line_groups.plan` ให้ชัด | ก่อนขาย Pro จริง | [ ] |

---

## ลำดับ PR ที่แนะนำ

1. `P0-security` — A1–A4  
2. `P0-perf` — B1–B4  
3. `P1-docs-ux` — A1–A3  
4. `P1-api-perf` — B1–B4 + C1–C4  
5. `P2-*` — หลัง go-live นิ่ง  

Human คู่ขนาน: Neon / R2 / LINE / OpenAI|Anthropic / Vercel ตาม `docs/DEPLOY.md` + Evidence ใน `goal.md`

---

## Test plan ขั้นต่ำหลัง P0

- [ ] `npm run build`  
- [ ] Webhook ยังบังคับ signature  
- [ ] Cron ไม่รับ `?secret=` แต่รับ Bearer / `x-cron-secret`  
- [ ] Admin ไม่ผ่านถ้าไม่อยู่ allowlist หรือ env ว่าง  
- [ ] Verify กลุ่ม + ลิมิตสมาชิก  
- [ ] รูป/retry ไม่สร้าง log + vision ซ้ำ  
- [ ] `/แผน` ไม่ทำให้ webhook ช้าผิดปกติ  
- [ ] Smoke `docs/DEPLOY.md` §5 เมื่อมี staging  

---

## จุดอ่อนที่สแกนพบ (อ้างอิงสั้น — แก้ตามตารางด้านบน)

### Security / correctness
- `lib/admin.ts` — hardcode admin LINE id  
- `lib/cron-auth.ts` — `?secret=`  
- `app/api/groups/verify/route.ts` — active ก่อนเช็คสมาชิก  
- ไม่มี idempotency รูป → webhook retry ซ้ำ vision  

### Performance
- `/แผน` + cron รอ LLM แบบ sync / ทีละ user  
- รูปเต็ม + base64 ใน `after()` ไม่มีเพดาน  
- expire ทุก webhook; N+1 ใน habit/weekly/plans  
- food list คืน `ai_raw_response`; presign TTL 7 วัน  
- rate limit in-memory บน serverless  

### คุณภาพ / ซ้ำเกิน
- `habit_ping_enabled` สองที่; Stripe plan สองที่  
- dual OpenAI/Anthropic คัดลอกใน vision + daily-menu  
- verify-expiry / weekly หลาย entrypoint  
- god files: webhook-handlers, flex-messages, onboarding, admin  
- API mutate ไม่มี Zod; catch กลืนเป็น 401  

### เยอะเกินสำหรับคู่ 2 คน (ซ่อนก่อน อย่าลบก้อน)
- Stripe / billing LIFF, monthly PDF, dark mode, habits/weekly UX, landing ใหญ่, admin ในทางผู้ใช้  

---

## Evidence รอบงาน (กรอกในไฟล์นี้)

| รอบ | วันที่ | PR | ปิด ID | โน้ต |
|-----|--------|-----|--------|------|
| | | | | |

---

## อ้างอิง path ที่เกี่ยวข้อง (ไม่อ่านเป็นแผนแยก)

- `goal.md` — G1 checklist / Evidence go-live  
- `docs/DEPLOY.md` — deploy + e2e มนุษย์  
- `docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md` — โมเดล 1:1  
- `docs/02-v0.1.x-stabilize/webhook-timeout-notes.md` — `after()`  
- `docs/00-ops/human-release-gates.md` — ประตู human  
