# FitKub — Flow & Implementation Plan

> แผนทำงานสำหรับ agent / มนุษย์ — อ่านคู่กับ `goal.md` และ `docs/FitKub-spec.md`
> ทำตามลำดับด้านล่าง **ทีละขั้น เทสผ่านก่อนไปขั้นถัดไป**
> Privacy model: [`docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md`](docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md)

---

## 1. Product Flows (ผู้ใช้)

### F1 — เชิญบอทเข้ากลุ่ม (Verify)
1. ใครสักคนเชิญ FitKub bot เข้า LINE Group
2. Webhook `join` → สร้าง `line_groups` สถานะ `pending_verification`, หมดอายุ ~15 นาที
3. บอทส่งข้อความ + ปุ่ม LIFF `/liff/verify?group_id=…`
4. ผู้ใช้ login LINE ผ่าน LIFF → กดยืนยัน → `status = active`
5. หลัง verify → ข้อความสั้นในกลุ่มชี้ไปแอด OA / ตั้งโปรไฟล์ใน **แชทส่วนตัว (1:1)**
6. ถ้าไม่ยืนยันทันเวลา → cron verify-expiry / daily-plan → `leaveGroup` แล้วค่อย mark rejected

### F2 — บันทึกอาหารด้วยรูป (หลัก — ใน 1:1)
1. สมาชิกส่งรูปอาหารใน **แชทส่วนตัวกับ OA** (กลุ่มเงียบ — ไม่รับรูปอาหาร)
2. ดาวน์โหลดจาก LINE Content API → อัปโหลด R2 (private)
3. สร้าง `food_logs` draft → Claude Vision → อัปเดตแคล/macros
4. Push Flex สรุปใน **1:1**: ชื่ออาหารโดยประมาณ, แคล, macros, ความมั่นใจ + ลิงก์แก้ไข LIFF
5. ผู้ใช้แก้ค่าได้ที่ `/liff/food/[id]/edit` → `is_confirmed = true`
6. ถ้าส่งรูปในกลุ่ม active → บอทชี้ไปแชทส่วนตัว (ไม่วิเคราะห์ในกลุ่ม)

### F3 — Onboarding
1. หลัง verify หรือลิงก์จากบอท → `/liff/onboarding` (เปิดจาก DM / แอด OA)
2. กรอกส่วนสูง/น้ำหนัก/เป้าหมาย/activity/แพ้อาหาร ฯลฯ
3. `user_profiles.onboarding_completed = true`

### F4 — แผนเช้า (Daily Plan — 1:1)
1. หลัง onboard ครบ → สร้าง `daily_plans` วันนี้ทันที + Flex ใน **แชทส่วนตัว**
2. Cron ~06:30 → `/api/cron/daily-plan` (+ secret); รวม verify-expiry
3. ทุก user ที่ onboard แล้ว (+ prefs เปิด): คำนวณ TDEE → แผนมื้อ+ออกกำลัง → บันทึก → push **1:1** (ไม่ spam กลุ่ม)
4. `/แผน` ใช้ได้ใน 1:1 เท่านั้น; ในกลุ่มถ้าพิมพ์ `/…` → ชี้ไป DM
5. บันทึก `notification_logs`

### F5 — น้ำหนัก & สรุปวันนี้ (คำสั่งใน 1:1)
- `/น้ำหนัก 65.5` → upsert `weight_logs`
- `/สรุปวันนี้` → รวมแคลวันนี้ vs budget (กิน / เผา / net)
- คำสั่งหลักทำงานในแชทส่วนตัว — กลุ่มเงียบ

### F6 — Dashboard เว็บ/LIFF
- ดูสรุปวันนี้/สัปดาห์, กราฟน้ำหนัก, ประวัติอาหาร, แก้ log
- `/dashboard` → redirect `/liff/dashboard`

---

## 2. Architecture (ย่อ)

```
LINE Group (quiet: verify / member CTA only)
LINE 1:1 OA → /api/line/webhook → image|text handlers
image → R2 → Claude Vision → food_logs → Flex push 1:1
Cron → /api/cron/daily-plan → TDEE + push 1:1 (+ verify-expiry)
LIFF → verify / onboarding / dashboard / food edit
```

รายละเอียดเต็ม: `docs/FitKub-spec.md` §3–§6 · privacy: `docs/02-v0.1.x-stabilize/group-vs-dm-privacy.md`

---

## 3. Implementation Order (ทำตามนี้เท่านั้น)

| Step | งาน | เกณฑ์ผ่าน |
|------|------|-----------|
| **0.1** | Init Next.js 15 (TS, App Router, Tailwind) + โครงสร้างโฟลเดอร์ตาม spec | `npm run dev` / build ผ่าน |
| **0.2** | Drizzle + Postgres schema ตาม §4 + migration แรก | migrate ขึ้น DB ได้ |
| **0.3** | `.env.example` + clients โครง: LINE, R2, Anthropic | import ได้ ไม่ต้องครบ e2e |
| **0.4** | Deploy skeleton บน Vercel + ต่อ webhook URL ทดสอบ | Vercel รับ request ได้ |
| **1** | Webhook + signature verify + `join`/`leave` + pending group | เชิญบอทแล้วได้ข้อความ verify |
| **2** | LIFF `/liff/verify` + expiry cron `leaveGroup` | กลุ่มแปลกหน้าออกเองใน 15 นาที |
| **3** | Image pipeline: download → R2 → `food_logs` draft (จาก 1:1) | รูปขึ้น R2 + row ใน DB |
| **4** | `lib/ai/food-vision.ts` + Flex สรุปใน 1:1 + ลิงก์แก้ไข | ส่งรูปใน DM แล้วได้ประมาณการ |
| **5** | LIFF food edit + confirm | แก้แคลแล้วสะท้อนใน DB |
| **6** | Onboarding LIFF + `user_profiles` | profile ครบ + flag completed |
| **7** | TDEE + daily plan generator + cron push 1:1 | เช้าได้ข้อความแผนใน DM |
| **8** | คำสั่ง `/น้ำหนัก`, `/สรุปวันนี้` ใน 1:1 | ตอบในแชทส่วนตัวถูกต้อง |
| **9** | Dashboard: น้ำหนัก + food history | เปิดมือถือดูย้อนหลังได้ |
| **10** | Hardening: rate limit, R2 private check, staging e2e กับกลุ่มทดสอบ | checklist §9 ผ่านขั้นต่ำ → **G1 ready** |

---

## 4. Phase Timeline (จาก spec)

| Milestone | เมื่อไหร่ | ความหมาย |
|-----------|----------|----------|
| Phase 0 | สัปดาห์ 1 | infra พร้อม ยังใช้ชีวิตจริงไม่ได้ |
| V0.1.0 dev เสร็จ | สัปดาห์ 4–6 | ทดสอบภายใน |
| **เริ่มใช้กับแฟน** | **สัปดาห์ 5–7** | MVP จริง — อย่ารอสวยครบ |
| V0.2.0 | เดือน 2–3 | เสถียร + habit + weekly |
| V1.0.0 | เดือน 4–6 | ขยายกลุ่มอื่นได้ |

---

## 5. Suggested Meals / TDEE (MVP)

- สูตร: **Mifflin-St Jeor** + activity multiplier จาก `activity_level`
- `calorie_budget` = TDEE − deficit ที่สอดคล้องเป้า/วันที่เหลือ (clamp ให้ปลอดภัย ไม่ต่ำเกินเกณฑ์สมเหตุสมผล)
- `suggested_meals` / `habit_reminders` ใน MVP เป็น JSON ข้อความง่าย — ยังไม่ต้อง AI meal plan ซับซ้อน

---

## 6. Test Plan (ขั้นต่ำก่อนใช้จริง)

1. เชิญบอทกลุ่มทดสอบ → verify สำเร็จ → ชี้ไปแอด OA
2. เชิญบอทกลุ่มอื่นแล้วไม่กด verify → บอทออกเอง
3. ส่งรูปอาหารใน **1:1** 3 มื้อ → ได้ Flex + แก้ค่าผ่าน LIFF
4. ส่งรูปในกลุ่ม → ชี้ไป DM (ไม่วิเคราะห์)
5. Onboarding ทั้ง 2 user → cron เช้าได้ข้อความใน 1:1 (ยิง manual ด้วย secret ก็ได้)
6. `/น้ำหนัก` สองวันใน DM → กราฟขึ้น
7. ยืนยัน R2 object ไม่ public โดยตรง

---

## 7. Open Decisions (ไม่บล็อก G1)

| หัวข้อ | ค่าเริ่มต้นที่เลือกไว้ | เปลี่ยนทีหลังได้เมื่อ |
|--------|------------------------|------------------------|
| DB host | Neon หรือ Supabase | มี preference ชัด |
| Push เช้า / ผลวิเคราะห์ | 1:1 เท่านั้น (กลุ่มเงียบ) | อยากเลือกกลุ่มได้ (V1) |
| Vision timeout | process ใน request ถ้าเร็วพอ; ถ้าช้าค่อย reply ชั่วคราวแล้วอัปเดต | QStash ใน V0.2 |
| Auth เว็บ | LIFF + LINE Login เป็นหลัก | next-auth ถ้าต้อง session ยาวบนเว็บนอก LIFF |
