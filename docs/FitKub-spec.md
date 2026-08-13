# FitKub (ฟิตกับ) — System Specification

> เอกสารนี้เขียนขึ้นเพื่อส่งให้ AI coding agent (Cursor) ใช้เป็นแนวทางสร้างระบบ
> อ่านทั้งหมดก่อนเริ่มเขียนโค้ด แล้วเริ่มจาก Phase 0 → V0.1.0 ตามลำดับ อย่าข้ามไปทำฟีเจอร์ท้ายๆ ก่อน

---

## 1. ภาพรวมระบบ

FitKub เป็นระบบช่วยลดน้ำหนัก วางแผนชีวิตประจำวัน และคำนวณโภชนาการ สำหรับกลุ่มเล็ก (เริ่มต้น 2 คน คือคู่รัก) โดยเชื่อมกับ LINE: กลุ่มใช้ยืนยันสมาชิก / ชวนแอด OA; สมาชิกส่งรูปอาหารและรับแผนในแชทส่วนตัว (1:1) กับ OA

**ผู้ใช้กลุ่มเป้าหมาย:** เริ่มต้น 2 คน (ปิด ไม่เปิด public) ออกแบบให้ขยายเป็นหลายกลุ่มได้ในอนาคตแต่ไม่ต้อง over-engineer ตั้งแต่แรก

**หลักการออกแบบ:**
- Mobile-first (ผู้ใช้จะเปิดผ่านมือถือเป็นหลัก ผ่าน LINE LIFF)
- ทำให้ "การบันทึก" ง่ายที่สุด (ส่งรูปในแชทส่วนตัวกับ OA เป็นทางหลัก — ไม่ต้องเปิดเว็บทุกครั้ง)
- Privacy: กลุ่มเงียบ (ไม่วิเคราะห์รูป/ไม่ตอบคำสั่งแผนในกลุ่ม); แผนและผลวิเคราะห์ไป 1:1 — ดู `docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md`
- กลุ่มไหนไม่ได้รับอนุญาต ต้องไม่ให้บอทอยู่ในกลุ่มได้
- เริ่มจาก MVP ที่ "ใช้งานได้จริงกับคน 2 คน" ก่อน ค่อยขยาย

---

## 2. Tech Stack

| ส่วน | เทคโนโลยี | หมายเหตุ |
|---|---|---|
| Frontend | Next.js 15 (App Router) + TypeScript | ใช้ Server Components เป็นหลัก |
| UI | Tailwind CSS + shadcn/ui | mobile-first |
| Backend | Next.js API Routes / Route Handlers | ไม่ต้องแยก backend service แยกต่างหากในช่วงแรก |
| Database | PostgreSQL (แนะนำ Neon หรือ Supabase สำหรับ managed) | ใช้ Drizzle ORM (แนะนำกว่า Prisma ในโปรเจกต์ขนาดนี้ เพราะเบาและคุม SQL ได้ตรง) |
| Object storage | Cloudflare R2 | เก็บรูปอาหาร, presigned URL upload |
| Messaging | LINE Messaging API (Webhook) + LINE LIFF | สำหรับ group bot + verification form |
| Auth (เว็บ) | LINE Login (OAuth2) ผ่าน LIFF หรือ next-auth + LINE provider | ไม่ต้องทำ auth เอง |
| Image analysis | Claude API (vision) ผ่าน Anthropic SDK | ส่งรูปอาหาร → คืนค่า estimate แคล/สารอาหาร |
| Cron / scheduler | Vercel Cron (ถ้า deploy Vercel) หรือ GitHub Actions scheduled workflow เรียก API endpoint | ใช้ยิง daily plan ทุกเช้า |
| Queue (Phase หลัง) | Upstash QStash หรือ BullMQ+Redis | สำหรับ process รูปแบบ async กัน webhook timeout |
| Hosting | Vercel (แนะนำ, ง่ายสุดกับ Next.js + Cron) | DB แยก host (Neon/Supabase), R2 แยก (Cloudflare) |

---

## 3. Architecture Overview

```
[LINE Group] --join/member/CTA--> [Webhook] → verify / ชวนแอด OA (กลุ่มเงียบ)
[LINE 1:1 OA] --image/commands--> [LINE Webhook: /api/line/webhook]
                                        |
                         +--------------+--------------+
                         |                             |
                 [Text: /แผน /น้ำหนัก…]        [Image: food/exercise]
                         |                             |
                 [Command handler]         [Download → R2 → Vision]
                                                        |
                                        [Save food_log / exercise_log]
                                                        |
                                    [Push Flex สรุปในแชทส่วนตัว 1:1]

[Cron ~06:30] --> [/api/cron/daily-plan] (+ verify-expiry)
                                |
                    [TDEE + daily_plans → Push 1:1]

[Web App (LIFF)] --> [verify / onboarding / dashboard / food edit]
```

---

## 4. Database Schema (PostgreSQL)

```sql
-- ผู้ใช้ (ผูกกับ LINE user id)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line_user_id TEXT UNIQUE NOT NULL,
  display_name TEXT,
  picture_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- กลุ่ม LINE ที่บอทอยู่
CREATE TABLE line_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line_group_id TEXT UNIQUE NOT NULL,
  group_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending_verification',
    -- pending_verification | active | rejected | left
  invited_by_line_user_id TEXT, -- คนที่เชิญบอทเข้ากลุ่ม
  verified_at TIMESTAMPTZ,
  verification_expires_at TIMESTAMPTZ, -- ถ้าเลยเวลานี้ยังไม่ verify -> บอทออกจากกลุ่มเอง
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ผูก user กับกลุ่ม (many-to-many)
CREATE TABLE group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID REFERENCES line_groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member', -- owner | member
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(group_id, user_id)
);

-- โปรไฟล์สุขภาพ + เป้าหมาย
CREATE TABLE user_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  birth_date DATE,
  gender TEXT, -- male | female | other
  height_cm NUMERIC(5,2),
  starting_weight_kg NUMERIC(5,2),
  current_weight_kg NUMERIC(5,2),
  target_weight_kg NUMERIC(5,2),
  target_date DATE,
  activity_level TEXT, -- sedentary | light | moderate | active | very_active
  occupation TEXT,
  allergies TEXT[],
  medical_conditions TEXT[],
  dietary_preferences TEXT[], -- เช่น ไม่กินเนื้อวัว, มังสวิรัติ
  usual_wake_time TIME,
  usual_sleep_time TIME,
  notes TEXT,
  onboarding_completed BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- บันทึกน้ำหนักรายวัน
CREATE TABLE weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  weight_kg NUMERIC(5,2) NOT NULL,
  logged_at DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, logged_at)
);

-- บันทึกอาหาร (จากรูปหรือกรอกเว็บ)
CREATE TABLE food_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  group_id UUID REFERENCES line_groups(id),
  source TEXT NOT NULL DEFAULT 'line_image', -- line_image | web_manual
  image_r2_key TEXT,
  meal_type TEXT, -- breakfast | lunch | dinner | snack
  food_name TEXT,
  calories NUMERIC(7,2),
  protein_g NUMERIC(6,2),
  carbs_g NUMERIC(6,2),
  fat_g NUMERIC(6,2),
  ai_raw_response JSONB, -- เก็บผลดิบจาก vision model ไว้ debug/retrain
  is_confirmed BOOLEAN DEFAULT false, -- user ยืนยัน/แก้ไขค่าแล้วหรือยัง
  logged_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- แผนประจำวันที่ระบบ generate
CREATE TABLE daily_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  tdee NUMERIC(7,2),
  calorie_budget NUMERIC(7,2),
  suggested_meals JSONB, -- [{meal_type, suggestion, calories}, ...]
  habit_reminders JSONB, -- [{time, message}, ...]
  summary_text TEXT, -- ข้อความสรุปที่ส่งเข้า LINE
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, plan_date)
);

-- log การส่งแจ้งเตือน (กันส่งซ้ำ + debug)
CREATE TABLE notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  group_id UUID REFERENCES line_groups(id),
  type TEXT NOT NULL, -- daily_plan | reminder | weekly_summary | food_analyzed
  payload JSONB,
  sent_at TIMESTAMPTZ DEFAULT now(),
  status TEXT DEFAULT 'sent' -- sent | failed
);

-- habit tracking เพิ่มเติม (นอน, น้ำ, ออกกำลังกาย) - ใช้ตั้งแต่ V0.2 ขึ้นไป
CREATE TABLE habit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  habit_type TEXT NOT NULL, -- water_ml | sleep_hours | exercise_minutes | steps
  value NUMERIC(8,2),
  logged_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**Index แนะนำ:** `food_logs(user_id, logged_at)`, `weight_logs(user_id, logged_at)`, `line_groups(status)`

---

## 5. LINE Integration รายละเอียด

### 5.1 Webhook (`/api/line/webhook`)
ต้องรองรับ event types:
- `join` — บอทถูกเชิญเข้ากลุ่ม → สร้าง record `line_groups` สถานะ `pending_verification`, ตั้ง `verification_expires_at` = now + 15 นาที, ส่งข้อความในกลุ่มพร้อมลิงก์ LIFF ให้เจ้าของกลุ่มกดยืนยัน
- `message` (type: image) ใน **1:1** — ดาวน์โหลดรูปจาก LINE Content API → upload R2 → สร้าง `food_logs` (draft) → vision → push Flex สรุปในแชทส่วนตัว; ในกลุ่ม → ชี้ไป DM (ไม่วิเคราะห์)
- `message` (type: text) ใน **1:1** — คำสั่ง เช่น `/สรุปวันนี้`, `/น้ำหนัก 65.5`, `/แผน`, `/เมนู`; ในกลุ่มถ้าพิมพ์ `/…` → ชี้ไป DM
- `leave` — อัปเดตสถานะกลุ่มเป็น `left`

**Verification flow:**
1. บอทเข้ากลุ่ม → ส่งข้อความ + ปุ่ม LIFF link `https://.../verify?group_id=xxx`
2. คนกดปุ่ม (ต้อง login LINE ผ่าน LIFF) → เว็บเช็คว่าเป็นสมาชิกกลุ่มจริงไหม (ใช้ LINE Group Member API ถ้าทำได้ หรืออย่างน้อย record ว่าใครเป็นคนกดยืนยัน)
3. กดยืนยัน → อัปเดต `line_groups.status = 'active'`, `verified_at = now()` + ชี้ไปแอด OA / ตั้งโปรไฟล์ใน DM
4. Cron (`/api/cron/daily-plan` รวม verify-expiry หรือ `/api/cron/verify-expiry`) เช็คกลุ่มที่ `pending_verification` และเลย `verification_expires_at` → `leaveGroup` แล้วค่อย mark rejected (ไม่เรียก expire ทุก webhook POST)

### 5.2 LIFF App
- หน้า `/liff/verify` — ยืนยันกลุ่ม
- หน้า `/liff/onboarding` — กรอกโปรไฟล์ครั้งแรก
- หน้า `/liff/dashboard` — ดูสรุปวันนี้/สัปดาห์นี้
- หน้า `/liff/food/[id]/edit` — แก้ไขค่าอาหารที่ AI ประเมินผิด

### 5.3 Daily push message (คำสั่ง cron ทุกเช้า เช่น 06:30)
- Endpoint: `/api/cron/daily-plan` (ป้องกันด้วย secret header/token เทียบกับ env var)
- Loop ทุก user ที่ `onboarding_completed = true` → คำนวณ TDEE (Mifflin-St Jeor) → หัก deficit ตาม target → generate ข้อความสรุป → บันทึก `daily_plans` → ส่ง push message เข้า **1:1** เท่านั้น (กลุ่มเงียบ)

---

## 6. Food Image Analysis

- ใช้ Claude API (model vision) ส่ง prompt แบบ structured output (บังคับ JSON only) ขอ:
```json
{
  "food_name": "string",
  "meal_type_guess": "breakfast|lunch|dinner|snack",
  "estimated_calories": number,
  "protein_g": number,
  "carbs_g": number,
  "fat_g": number,
  "confidence": "low|medium|high",
  "notes": "string"
}
```
- **สำคัญ:** ต้องบอกผู้ใช้เสมอว่าเป็นค่า "ประมาณการ" และมีปุ่มแก้ไขในเว็บ/LIFF เพราะ vision model กะปริมาณจากรูปได้ไม่แม่นยำ 100%
- เก็บ `ai_raw_response` ทุกครั้งไว้เผื่อปรับ prompt ทีหลัง

---

## 7. Folder Structure (แนะนำ)

```
fitkub/
├── app/
│   ├── (web)/
│   │   ├── dashboard/
│   │   ├── login/
│   │   └── layout.tsx
│   ├── liff/
│   │   ├── verify/
│   │   ├── onboarding/
│   │   ├── dashboard/
│   │   └── food/[id]/edit/
│   ├── api/
│   │   ├── line/webhook/route.ts
│   │   ├── cron/daily-plan/route.ts
│   │   ├── cron/verify-expiry/route.ts
│   │   ├── food-logs/route.ts
│   │   ├── weight-logs/route.ts
│   │   └── profile/route.ts
│   └── layout.tsx
├── lib/
│   ├── db/
│   │   ├── schema.ts        (Drizzle schema)
│   │   └── client.ts
│   ├── line/
│   │   ├── client.ts         (LINE Messaging API wrapper)
│   │   └── liff.ts
│   ├── r2/
│   │   └── client.ts         (S3-compatible client, presigned URL)
│   ├── ai/
│   │   └── food-vision.ts    (Claude API call)
│   └── nutrition/
│       └── tdee.ts           (สูตรคำนวณ)
├── drizzle/                  (migrations)
├── .env.example
└── README.md
```

---

## 8. Environment Variables

```
DATABASE_URL=
LINE_CHANNEL_ACCESS_TOKEN=
LINE_CHANNEL_SECRET=
LIFF_ID=
NEXT_PUBLIC_LIFF_ID=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_URL=
ANTHROPIC_API_KEY=
CRON_SECRET=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
```

---

## 9. Security & Privacy Checklist

- [ ] Webhook ต้อง verify LINE signature ทุก request (`x-line-signature`)
- [ ] Cron endpoint ต้องเช็ค secret token ไม่ให้ยิงจากภายนอกได้
- [ ] กลุ่มที่ไม่ verify ภายในเวลาที่กำหนด → บอทออกกลุ่มอัตโนมัติ ไม่เก็บข้อมูลกลุ่มนั้นถาวร (ลบหรือ mark rejected)
- [ ] รูปอาหารใน R2 ตั้งเป็น private, ใช้ presigned URL ในการแสดงผลเท่านั้น (ไม่ public bucket)
- [ ] ข้อมูลสุขภาพ (โรคประจำตัว ฯลฯ) เป็นข้อมูล sensitive → เข้ารหัสหรืออย่างน้อยจำกัด field ที่ query ได้
- [ ] Rate limit webhook endpoint กัน abuse

---

## 10. Roadmap 2 ปี

### Phase 0 — Setup (สัปดาห์ 1)
Repo, DB schema, LINE Developer Console setup (Messaging API + LIFF channel), R2 bucket, deploy skeleton บน Vercel

### V0.1.0 — MVP ใช้เองกับแฟน (เป้าหมาย: 4-6 สัปดาห์จาก Phase 0)
ฟีเจอร์ขั้นต่ำที่ "ใช้งานจริงได้":
- LINE webhook รับรูปอาหารใน **1:1** → วิเคราะห์ด้วย AI → Flex สรุปในแชทส่วนตัว
- Group verification flow (กันคนแปลกหน้าเชิญบอท); กลุ่มเงียบหลัง verify
- LIFF onboarding กรอกโปรไฟล์ + เป้าหมาย (จาก DM)
- คำนวณ TDEE + budget แคลอรี่รายวัน
- Cron ส่งสรุปแผนทุกเช้าเข้า **1:1**
- บันทึกน้ำหนักผ่านคำสั่งในแชทส่วนตัว (`/น้ำหนัก 65.5`)
- Dashboard LIFF พื้นฐาน: ดูกราฟน้ำหนัก, ดู log อาหารย้อนหลัง, แก้ไขค่า AI ประเมินผิด

**เกณฑ์ว่า "เสร็จ V0.1.0":** ใช้กับแฟน 2 คนได้จริงต่อเนื่อง 2 สัปดาห์โดยไม่ต้อง manual fix อะไรจากฝั่ง dev

### V0.2.0 — เก็บ Feedback & ความเสถียร (เดือน 2-3)
- แก้บั๊กจากการใช้งานจริง, ปรับ prompt vision ให้แม่นขึ้นจาก feedback ที่ user แก้ไขบ่อย
- เพิ่ม habit tracking (น้ำ, นอน, ออกกำลังกาย) ถามผ่าน LINE ตอนเย็น
- Weekly summary (กราฟสรุปทุกวันอาทิตย์)
- ระบบ retry/queue สำหรับ vision analysis กัน webhook timeout

### V1.0.0 — เวอร์ชันเสถียรพร้อมขยายผู้ใช้ (เดือน 4-6)
- รองรับหลายกลุ่มพร้อมกัน (multi-tenant จริงจัง)
- ปรับ UI/UX เว็บ+LIFF ให้สวยงามใช้ง่าย ไม่ใช่แค่ functional
- Notification preference (เลือกรับแจ้งเตือนแบบไหน ช่วงเวลาไหน)
- ระบบ subscription/auth รองรับ user ใหม่ ไม่ต้อง manual add ทุกคน
- Export ข้อมูล (PDF/รูปสรุปรายเดือน)
- Error monitoring (Sentry) + basic analytics

### ปีที่ 1 (เดือน 6-12) — ขยายฟีเจอร์สุขภาพ
- เชื่อม wearable data (Apple Health / Google Fit / Fitbit) ผ่าน API
- แนะนำเมนูอาหารแบบ personalized มากขึ้น (เรียนรู้จาก pattern การกินจริง)
- Meal planning ล่วงหน้า + shopping list อัตโนมัติ
- Group challenge / gamification (streak, badge) แบบให้กำลังใจไม่กดดัน
- รองรับภาษาอังกฤษ (i18n) เผื่อขยายผู้ใช้

### ปีที่ 2 — Life planning เต็มรูปแบบ + scale
- ขยายจาก "ลดน้ำหนัก" เป็น "life planning" เต็มรูป: task/goal tracker, ปฏิทินชีวิต, financial habit (ถ้าต้องการ)
- AI coach เชิงบทสนทนา (แชทถามตอบเกี่ยวกับแผนสุขภาพแบบ personalized, ไม่ใช่แค่ push message ทางเดียว)
- เปิดเป็น public product ได้ถ้าต้องการ (multi-tenant, billing, onboarding self-service)
- Mobile app แยก (ถ้า LINE LIFF ไม่พอสำหรับ UX ที่ต้องการ) — React Native หรือ PWA เต็มรูป
- Integration กับนักโภชนาการ/เทรนเนอร์จริง (ระบบ consult)

---

## 11. เมื่อไหร่จะใช้งานจริงได้

| Milestone | Timeline (นับจากเริ่ม dev) | ใช้งานจริงได้แค่ไหน |
|---|---|---|
| Phase 0 setup เสร็จ | สัปดาห์ 1 | ยังใช้งานไม่ได้ (infra เท่านั้น) |
| V0.1.0 core features เสร็จ (dev) | สัปดาห์ 4-6 | ทดสอบภายใน (dev เอง) |
| **เริ่มใช้กับแฟนจริง** | **สัปดาห์ 5-7** | ใช้ได้จริงแบบ MVP — นี่คือจุดที่ "ใช้งานจริง" ครั้งแรก |
| V0.2.0 เสถียรแล้ว | เดือน 3 | ใช้ต่อเนื่องได้โดยไม่ต้องแก้บั๊กบ่อย |
| V1.0.0 | เดือน 4-6 | พร้อมชวนคนอื่น/กลุ่มอื่นมาลองใช้ได้ |

**ข้อแนะนำ:** อย่ารอให้ทุกอย่างสมบูรณ์ก่อนเริ่มใช้กับแฟน — ควรเริ่มใช้ตั้งแต่ V0.1.0 (แม้ยังไม่สวย ยังไม่ครบ) เพราะ feedback จากการใช้งานจริงสำคัญกว่าการเดาฟีเจอร์ล่วงหน้า ฟีเจอร์ในปีที่ 1-2 ควรตัดสินใจจากการใช้งานจริงเป็นหลัก ไม่ใช่ตามแผนตายตัว

---

## 12. คำสั่งเริ่มต้นสำหรับ Cursor Agent

1. Init Next.js 15 project (TypeScript, App Router, Tailwind)
2. ติดตั้ง Drizzle ORM + pg driver, สร้าง schema ตามข้อ 4
3. Setup LINE Messaging API webhook handler พร้อม signature verification
4. Setup R2 client (S3-compatible SDK) พร้อม presigned URL helper
5. สร้าง LIFF verify flow ก่อน (เพราะเป็น critical path สำหรับความปลอดภัย)
6. สร้าง onboarding form
7. สร้าง food image → vision analysis pipeline
8. สร้าง TDEE calculation + daily plan generator
9. Setup Vercel Cron สำหรับ daily push
10. Deploy staging, ทดสอบกับ LINE group ทดสอบก่อนใช้จริง

ทำทีละข้อ เทสให้ผ่านก่อนไปข้อถัดไป อย่าสร้างทุกอย่างพร้อมกันในครั้งเดียว
