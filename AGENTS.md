# AGENTS.md

## Mission
Build **FitKub (ฟิตครับ)** — ระบบช่วยลดน้ำหนัก + วางแผนประจำวัน + คำนวณโภชนาการ สำหรับกลุ่มเล็ก (เริ่ม 2 คน) เชื่อม LINE Group: ส่งรูปอาหาร → AI ประมาณแคลอรี่ → แผนเช้าทุกวันผ่าน LINE

ส่งมอบระบบที่**ใช้จริงกับคู่รัก 2 คนได้** ไม่ใช่ mockup บางส่วน

## Read First (ทุกครั้งก่อนลงมือ)
1. `goal.md` — focus goal + done criteria
2. `flow.md` — user flows + implementation order
3. `docs/FitKub-spec.md` — schema, architecture, security, roadmap
4. ไฟล์นี้ — rules ที่ห้ามละเมิด

## Primary Goal
**V0.1.0 MVP** ตาม `goal.md` G1: LINE รูปอาหาร → vision → reply ในกลุ่ม + verify กลุ่ม + onboarding + TDEE/daily plan cron + บันทึกน้ำหนัก + dashboard พื้นฐาน — ใช้ต่อเนื่อง 2 สัปดาห์โดยไม่ต้อง manual fix จากฝั่ง dev

## Priorities
1. correctness (e2e ใช้ได้จริงบนมือถือผ่าน LINE)
2. privacy / security (verify กลุ่ม, webhook signature, cron secret, R2 private)
3. mobile-first (LIFF + LINE เป็นทางหลัก ไม่บังคับเปิดเว็บทุกครั้ง)
4. maintainability (schema ตรง spec, ไม่ over-engineer multi-tenant ก่อน V1)
5. ทำทีละขั้นตาม `flow.md` — เทสผ่านก่อนไปขั้นถัดไป

## Tech Stack (ล็อกไว้จนกว่าจะมีเหตุผลเปลี่ยน)
- Next.js 15 (App Router) + TypeScript + Server Components
- Tailwind + shadcn/ui
- PostgreSQL + **Drizzle ORM** (ไม่ใช้ Prisma ในโปรเจกต์นี้)
- Cloudflare R2 (S3-compatible, private + presigned URL)
- LINE Messaging API + LIFF + LINE Login
- Claude Vision (Anthropic SDK) สำหรับประมาณโภชนาการจากรูป
- Vercel + Vercel Cron (หรือ GitHub Actions เรียก cron endpoint)

## Rules

### Security & Privacy
- Webhook ต้อง verify `x-line-signature` **ทุก request** — ห้ามข้ามแม้ใน staging
- Cron endpoints (`/api/cron/*`) ต้องเช็ค `CRON_SECRET` (header/token) ทุกครั้ง
- กลุ่ม `pending_verification` ที่เลย `verification_expires_at` → บอท `leaveGroup` อัตโนมัติ; ห้ามเก็บข้อมูลกลุ่มนั้นถาวรแบบ active
- รูปอาหารใน R2 เป็น **private** เท่านั้น — แสดงผ่าน presigned URL; ห้าม public bucket
- ห้าม log secrets / access token / medical notes แบบ raw ใน console หรือ notification payload ที่ไม่จำเป็น
- Rate limit webhook กัน abuse (อย่างน้อย basic)

### LINE & Data
- บันทึกอาหารหลักทาง = ส่งรูปใน LINE group ที่ `status = active` เท่านั้น
- ข้อความ AI ต้องบอกชัดว่าเป็นค่า **ประมาณการ** และมีทางแก้ไขผ่าน LIFF
- เก็บ `ai_raw_response` ทุกครั้งที่เรียก vision
- Daily plan push ดีฟอลต์ไป 1:1 chat (ไม่ spam กลุ่ม) เว้นแต่มี preference อื่นในอนาคต
- Schema ตรง `docs/FitKub-spec.md` §4 — เปลี่ยนผ่าน Drizzle migration เท่านั้น
- Identity จาก LINE Login / LIFF session — ห้ามเชื่อ `userId` จาก client body โดยไม่ verify

### Scope Discipline
- อย่าข้ามไป V0.2 / V1 (habit tracking, queue เต็มรูป, multi-tenant, billing, wearable) ก่อน G1 ผ่าน
- อย่าแยก backend service ในช่วง MVP — ใช้ Next.js Route Handlers
- Queue (QStash/BullMQ) เป็น Phase หลัง — MVP ทำ sync/async แบบง่ายที่ยังไม่ timeout webhook ก่อน (ถ้าเสี่ยง timeout ให้ reply เร็วแล้ว process ต่อได้ แต่ยังไม่ต้องขึ้น infra queue เต็มรูปจนกว่าจะจำเป็น)
- อัปเดต `goal.md` checklist + Evidence เมื่อจบรอบงาน

## Folder Map (เป้าหมาย)
```
app/(web)/…          # dashboard เว็บ
app/liff/…           # verify, onboarding, dashboard, food edit
app/api/line/…       # webhook
app/api/cron/…       # daily-plan, verify-expiry
lib/db/              # Drizzle schema + client
lib/line/            # Messaging API + LIFF helpers
lib/r2/              # R2 client + presigned URL
lib/ai/food-vision.ts
lib/nutrition/tdee.ts
drizzle/             # migrations
```

## Local / Deploy Expectations
- `.env.example` ครบตาม spec §8
- Deploy skeleton บน Vercel ตั้งแต่ Phase 0
- ทดสอบกับ LINE group ทดสอบก่อนใช้จริง

## Working Style
- Git: ทำงานบน `feature/*` จาก `develop` — ห้าม commit/push `main` หรือ `prod` ถ้ายังไม่ bump เวอร์ชัน + tag (`docs/BRANCHING.md`)
- ตาม `flow.md` § Implementation Order ทีละขั้น
- จบแต่ละขั้น: สรุป what changed / what remains / risks
- ถ้าต้องเลือก design: เลือกแบบ production-safe ที่ง่ายสุด แล้วไปต่อ
- ติด blocker → เขียนใน `goal.md` § Blocked พร้อม input ที่ต้องการ

## Done Criteria (G1)
ดู checklist ใน `goal.md` — เกณฑ์หลัก: ใช้กับ 2 คนได้จริงต่อเนื่อง 2 สัปดาห์โดยไม่ต้อง manual fix
