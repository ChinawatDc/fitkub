# Agent Remediation Plan — Go-live Harden

> สำหรับ **Cursor / coding agent**: อ่านไฟล์นี้แล้วทำทีละขั้นตามลำดับ P0 → P1 → P2  
> อย่ากระโดดไป V0.2/V1 ฟีเจอร์ใหม่ · อ่านคู่กับ `goal.md`, `flow.md`, `AGENTS.md`, `docs/FitKub-spec.md`  
> อัปเดต checklist ในไฟล์นี้ + Evidence ใน `goal.md` เมื่อจบรอบ

**สถานะ repo (ณ เขียนแผน):** โค้ด G1 + V0.2/V1 อยู่ใน `main` แล้ว — ค้าง human deploy + e2e  
**เป้าหมายแผนนี้:** แก้จุดอ่อน correctness / security / performance / คุณภาพโค้ด ก่อนหรือคู่ขนาน go-live คู่ 2 คน

---

## Rules สำหรับ agent

1. ทำ **ทีละขั้น** ตามตารางด้านล่าง — เทส/build ผ่านก่อนขึ้นขั้นถัดไป  
2. หนึ่ง PR ต่อชั้นย่อยได้ (เช่น `P0-security`, `P0-perf`) — อย่ารวมทุกอย่างก้อนเดียวถ้าเสี่ยง review  
3. ห้ามลบฟีเจอร์ V0.2/V1 ทั้งก้อน — **ซ่อนจาก UX คู่** หรือ feature-flag ก่อน; ลบทีหลังเมื่อมั่นใจ  
4. โมเดล privacy ที่ถูกต้อง (อย่าทำให้ docs เก่ากลับมา):  
   - แผนเช้า + ผลวิเคราะห์รูปละเอียด → **1:1**  
   - กลุ่ม → ack สั้น / CTA ร่วม  
5. จบรอบ: ติ๊ก checkbox ในไฟล์นี้ + สรุป what changed / remains / risks

---

## แผนภาพ (ลำดับ)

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

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน |
|----|------|----------|-----------|
| P0-A1 | **Admin fail-closed** — ตัด `DEFAULT_ADMIN_IDS` hardcode; ถ้าไม่มี `ADMIN_LINE_USER_IDS` → ไม่มี admin (หรือ throw ใน prod) | `lib/admin.ts`, `.env.example` | ไม่มี LINE id คงที่ในโค้ด; unset env = ไม่ผ่าน `assertAdminFromRequest` |
| P0-A2 | **Cron secret** — รับเฉพาะ `Authorization: Bearer` หรือ `x-cron-secret`; **ตัด** `?secret=` | `lib/cron-auth.ts`, docs ที่อ้าง query | grep ไม่เจอ `searchParams.get("secret")` |
| P0-A3 | **Verify transaction** — เช็ค `assertCanAddMember` / insert membership **ก่อน** (หรือใน tx เดียวกับ) การตั้ง `status = active`; อย่าปล่อยกลุ่ม active โดยไม่มีสมาชิกเมื่อโดนลิมิต | `app/api/groups/verify/route.ts` | เทส: กลุ่มเต็ม → verify fail + กลุ่มไม่ค้าง active ผิดปกติ |
| P0-A4 | **Food image idempotency** — เก็บ LINE `message.id` (คอลัมน์หรือตาราง processed) + unique; webhook retry ข้าม vision ซ้ำ | `lib/line/webhook-handlers.ts`, `lib/db/schema.ts`, migration ใหม่ | ส่ง/จำลอง event ซ้ำ → `food_logs` ไม่พอง + ไม่เรียก vision ซ้ำ |

**Acceptance P0-A**
- [ ] A1–A4 ทำครบ + `npm run build` ผ่าน  
- [ ] Migration (ถ้ามี A4) อยู่ใน `drizzle/` และอธิบายใน PR  

---

### P0-B Performance (LINE / serverless)

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน |
|----|------|----------|-----------|
| P0-B1 | **เอา LLM ออกจาก webhook sync** — คำสั่ง `/แผน` ถ้าต้อง generate: reply เร็ว (“กำลังสร้าง…”) หรือใช้แผนที่มีแล้ว แล้ว generate/push ใน `after()` | `lib/line/webhook-handlers.ts`, `lib/nutrition/plans.ts` | path webhook ไม่รอ `generateDailyMenuWithLlm` ก่อนตอบ LINE |
| P0-B2 | **Cron daily-plan** — `export const maxDuration` ให้พอ; skip ถ้ามีแผนวันนี้แล้ว (ถ้า business อนุญาต); concurrency จำกัด (เช่น 2–3); อย่าให้จ็อบเดียวหนักจน Hobby ตัดกลางคัน | `app/api/cron/daily-plan/route.ts`, `lib/nutrition/plans.ts` | cron จบภายในงบเวลา; ไม่ regenerate ซ้ำโดยไม่จำเป็น |
| P0-B3 | **Vision image bounds** — จำกัดขนาดไฟล์จาก LINE; resize/compress ก่อน base64 + Claude/OpenAI; ตั้ง `maxDuration` ที่ webhook route ถ้าจำเป็น | `lib/food/process-image.ts`, `lib/ai/food-vision.ts`, `lib/line/client.ts` | รูปใหญ่ไม่ทำให้ OOM; มี reject/resize ที่ชัด |
| P0-B4 | **อย่า chain weekly ใน habit-evening แบบหนักทับ** — แยก path / `maxDuration` หรือรัน weekly เฉพาะเมื่อเบาพอ (Hobby มี 2 crons อยู่แล้ว — ทำให้ weekly ไม่กินเวลา habit) | `app/api/cron/habit-evening/route.ts`, `lib/nutrition/weekly.ts` | Sunday ไม่ทำให้ evening ping timeout ทั้งชุด |

**Acceptance P0-B**
- [ ] B1–B4 ทำครบ + build ผ่าน  
- [ ] บันทึกใน PR: ค่า `maxDuration` / ขีดจำกัดขนาดรูปที่ใช้  

---

## P1 — Harden หลัง P0 (หรือคู่ขนานถ้าคนละไฟล์)

### P1-A Product / docs / scope UX

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน |
|----|------|----------|-----------|
| P1-A1 | **Sync docs → 1:1 privacy** — แก้ `flow.md` F4, ส่วนใน `FitKub-spec.md` / e2e matrix / wave0 ที่ยังบอก push แผนหรือ Flex อาหารในกลุ่ม | `flow.md`, `docs/FitKub-spec.md`, `docs/01-v0.1-mvp/e2e-test-matrix.md`, `docs/05-test-uat/wave0-ops.md` | docs สอดคล้อง `group-vs-dm-privacy.md` + โค้ด |
| P1-A2 | **ซ่อนเมนูนอก G1 จาก UX คู่** — billing, monthly PDF, dark toggle (ถ้าไม่จำเป็น), ลิงก์ admin ใน nav ผู้ใช้; คงโค้ดไว้หลัง flag หรือเมนู admin-only | `app/liff/profile/page.tsx`, bottom-nav / shell, `app/liff/billing`, report | ผู้ใช้ทั่วไปไม่เจอ Stripe/PDF/admin โดยไม่ตั้งใจ |
| P1-A3 | **Redirect `(web)/dashboard`** — อย่าส่งไป `/liff/admin`; ส่ง `/liff/dashboard` หรือลบ route ที่ทำให้สับสน | `app/(web)/dashboard/page.tsx` | `/dashboard` ไม่เปิด admin โดยไม่ผ่าน allowlist |

### P1-B API quality & reliability

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน |
|----|------|----------|-----------|
| P1-B1 | **Zod (หรือ schema ร่วม) บน API ที่ mutate** — food edit, weight, profile, habit | `app/api/food-logs/[id]`, `weight-logs`, `profile`, `habit-logs` | body ผิด → 400; ช่วงค่าสมเหตุสมผล (น้ำหนัก/แคล) |
| P1-B2 | **แยก 401 vs 500** — catch `LineAuthError` → 401; error อื่น → 500 + `captureException` | API routes ที่ map ทุกอย่างเป็น 401 | DB พังไม่โชว์เป็น Unauthorized |
| P1-B3 | **DM food push fail** — ถ้า 1:1 ล้มเหลว: fallback Flex/ข้อความในกลุ่ม หรือไม่ส่ง ack “รายละเอียดส่งในแชทส่วนตัวแล้ว” | `lib/food/process-image.ts` | ผู้ใช้ไม่ถูกหลอกว่าได้รายละเอียดแล้ว |
| P1-B4 | **Verify-expiry ไม่เงียบ** — อย่า empty catch บน webhook; อย่า mark `rejected` ถ้า `leaveGroup` ยังไม่สำเร็จ (หรือมี retry) | `app/api/line/webhook/route.ts`, `expireUnverifiedGroups` | มี log/Sentry; สถานะกลุ่มสอดคล้องการ leave |

### P1-C Performance (query / payload)

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน |
|----|------|----------|-----------|
| P1-C1 | **Webhook ไม่ต้อง expire ทุก request** — พึ่ง cron (+ สำรองเป็นครั้งคราวได้); ลดงานต่อ webhook | `app/api/line/webhook/route.ts` | ไม่ `expireUnverifiedGroups` ทุก POST |
| P1-C2 | **ลด N+1** — habit evening, weekly summary, `GET /api/plans` (sum calories ต่อแถว) | `lib/habits.ts`, `lib/nutrition/weekly.ts`, `app/api/plans/route.ts` | batch/join หรือ aggregate ช่วงวันที่ครั้งเดียว |
| P1-C3 | **Slim payloads** — `GET /api/food-logs` ไม่คืน `ai_raw_response` ใน list; dashboard select เฉพาะคอลัมน์ที่ใช้; ลด/เลื่อน presign | `app/api/food-logs/route.ts`, `app/api/dashboard/summary/route.ts` | response เล็กลงชัดบนมือถือ |
| P1-C4 | **Presign TTL** — Flex hero ไม่ควร 7 วันถ้าเลี่ยงได้; ใช้ TTL สั้นหรือ proxy ผ่าน app | `lib/food/process-image.ts` (`PRESIGN_TTL_SEC`) | TTL สมเหตุสมผล + เอกสารเหตุผล |

**Acceptance P1**
- [ ] A1–A3, B1–B4, C1–C4 ตามที่ทำในรอบ (ระบุใน PR ว่าข้อไหนเลื่อน)  
- [ ] build ผ่าน  

---

## P2 — Maintainability / ลดซ้ำ (หลัง go-live นิ่งได้)

| ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน |
|----|------|----------|-----------|
| P2-1 | **แหล่งเดียวของ `habit_ping_enabled`** — รวม profile vs `notification_preferences` | `schema`, `profile` API, `notification-prefs`, `habits.ts`, LIFF profile | ไม่มีสองธงที่ขัดกัน |
| P2-2 | **แชร์ dual LLM helper** — OpenAI→Anthropic ในที่เดียว; dynamic import ได้ยิ่งดี | `lib/ai/food-vision.ts`, `lib/ai/daily-menu.ts` | ไม่คัดลอก client setup สองไฟล์ |
| P2-3 | **รวม verify-expiry / weekly entrypoint** — เหลือ path ที่เอกสารชัด 1 ทางหลัก | cron routes + `vercel.json` | docs + โค้ดตรงกัน; ไม่มี endpoint ผี |
| P2-4 | **ลบ alias ตาย** — `pushDailyPlanToGroups` ถ้าไม่มี caller | `lib/nutrition/plans.ts` | grep สะอาด |
| P2-5 | **ย่อ onboarding วันแรก** — สูง/น้ำหนัก/เป้า/activity ก่อน; IF/exercise ละเอียดไปโปรไฟล์ | `app/liff/onboarding/page.tsx` | onboard จบเร็วขึ้น; ข้อมูลจำเป็นครบสำหรับ TDEE |
| P2-6 | **แยก god files** — webhook handlers / flex-messages / admin page / onboarding | ตาม path เดิม | ไฟล์ย่อยตาม event/command หรือ section |
| P2-7 | **DB index** — partial `onboarding_completed = true`; composite `(status, verification_expires_at)` บน `line_groups` | migration | อธิบายใน migration comment |
| P2-8 | **R2 `S3Client` singleton** | `lib/r2/client.ts` | ไม่สร้าง client ใหม่ทุกเรียก |
| P2-9 | **LIFF bootstrap** — endpoint รวม summary ที่จำเป็นลด waterfall | `lib/liff/*`, API ใหม่ถ้าจำเป็น | dashboard ยิงน้อยลงหลัง LIFF ready |
| P2-10 | **PDF ไม่บล็อก UX** — cache หรือ job + poll (เมื่อยังเปิด export) | `app/api/export/monthly`, LIFF report | ไม่บังคับรอ render ยาวบนมือถือ |
| P2-11 | **รวม `hhmm` / IF normalize helper** | `plans.ts`, `habits.ts`, `profile/route.ts` | helper เดียวใน `lib/` |
| P2-12 | **Env รวมศูนย์** — ขยาย `lib/env.ts`; fail boot ถ้าขาด key สำคัญใน prod | `lib/env.ts` + callers | ไม่กระจาย `process.env` โดยไม่ validate |

**Acceptance P2**
- [ ] เลือกทำรายการที่เกี่ยวข้องในรอบ; ระบุเลื่อนใน PR  

---

## P3 — ทีหลัง (มีสัญญาณจริงค่อยทำ)

| ID | งาน | เมื่อไหร่ |
|----|------|-----------|
| P3-1 | Rate limit แบบกระจาย (Upstash Redis ฯลฯ) | abuse จริง หรือ multi-instance | 
| P3-2 | Durable queue (QStash/BullMQ) สำหรับ vision | `after()` พัง/timeout เป็น P0 จาก production |
| P3-3 | เปิด UX habits / weekly | หลัง Evidence G1 2 สัปดาห์ |
| P3-4 | Stripe / multi-tenant จริงจัง | มีกลุ่มที่ 2 จริง + ความต้องการจ่ายเงิน |
| P3-5 | แยก Stripe `subscriptions` vs `line_groups.plan` ให้ชัด | ก่อนขาย Pro จริง |

---

## สิ่งที่ห้ามทำในรอบ remediation นี้

- อย่าเริ่ม wearable / i18n / native app / meal-plan AI เต็มรูป  
- อย่าเพิ่ม queue infra ถ้ายังไม่มีหลักฐาน `after()` พังใน prod  
- อย่าลบ schema V0.2/V1 ทิ้งทั้งก้อนเพื่อ “ลดอ้วน” — ซ่อน UX พอ  
- อย่าเปลี่ยน privacy กลับไป spam กลุ่มด้วย Flex ละเอียดโดยไม่มี ADR  

---

## ลำดับ PR ที่แนะนำ

1. `fix/p0-security-correctness` — A1–A4  
2. `fix/p0-perf-line-cron` — B1–B4  
3. `fix/p1-docs-hide-scope` — A1–A3  
4. `fix/p1-api-perf` — B1–B4 + C1–C4  
5. `fix/p2-*` — ตามความจำเป็นหลัง go-live  

Human ยังต้องทำคู่ขนาน: Neon/R2/LINE/Anthropic|OpenAI/Vercel env + `docs/DEPLOY.md` + Evidence ใน `goal.md`

---

## Test plan ขั้นต่ำหลังแก้ P0

- [ ] `npm run build`  
- [ ] Webhook signature ยังบังคับ  
- [ ] Cron ไม่รับ `?secret=` แต่รับ Bearer  
- [ ] Admin ไม่ผ่านถ้าไม่ได้อยู่ใน allowlist / env ว่าง  
- [ ] Verify กลุ่ม + ลิมิตสมาชิก  
- [ ] ส่งรูป (หรือ unit/integration ที่จำลอง retry) ไม่สร้าง log ซ้ำ  
- [ ] `/แผน` ไม่ทำให้ webhook ช้าผิดปกติ  
- [ ] Smoke ตาม `docs/DEPLOY.md` §5 เมื่อมี staging  

---

## Evidence / สถานะรอบงาน

| รอบ | วันที่ | PR | ปิด ID | โน้ต |
|-----|--------|-----|--------|------|
| | | | | |

---

## Links

- [goal.md](../../goal.md)  
- [DEPLOY.md](../DEPLOY.md)  
- [group-vs-dm-privacy.md](../02-v0.1.x-stabilize/group-vs-dm-privacy.md)  
- [webhook-timeout-notes.md](../02-v0.1.x-stabilize/webhook-timeout-notes.md)  
- [human-release-gates.md](./human-release-gates.md)  
- [security-review.md](../04-v1.0-ready/security-review.md)  
