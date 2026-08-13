# FitKub — Flow & Implementation Plan

> แผนทำงานสำหรับ agent / มนุษย์ — อ่านคู่กับ `goal.md` และ `docs/FitKub-spec.md`
> ทำตามลำดับด้านล่าง **ทีละขั้น เทสผ่านก่อนไปขั้นถัดไป**

---

## 1. Product Flows (ผู้ใช้)

### F1 — เชิญบอทเข้ากลุ่ม (Verify)
1. ใครสักคนเชิญ FitKub bot เข้า LINE Group
2. Webhook `join` → สร้าง `line_groups` สถานะ `pending_verification`, หมดอายุ ~15 นาที
3. บอทส่งข้อความ + ปุ่ม LIFF `/liff/verify?group_id=…`
4. ผู้ใช้ login LINE ผ่าน LIFF → กดยืนยัน → `status = active`
5. ถ้าไม่ยืนยันทันเวลา → cron/verify-expiry → `leaveGroup` + mark rejected/left

### F2 — บันทึกอาหารด้วยรูป (หลัก)
1. สมาชิกส่งรูปอาหารในกลุ่มที่ active
2. ดาวน์โหลดจาก LINE Content API → อัปโหลด R2 (private)
3. สร้าง `food_logs` draft → Claude Vision → อัปเดตแคล/macros
4. Reply ในกลุ่ม: ชื่ออาหารโดยประมาณ, แคล, macros, ความมั่นใจ + ลิงก์แก้ไข LIFF
5. ผู้ใช้แก้ค่าได้ที่ `/liff/food/[id]/edit` → `is_confirmed = true`

### F3 — Onboarding
1. หลัง verify หรือลิงก์จากบอท → `/liff/onboarding`
2. กรอกส่วนสูง/น้ำหนัก/เป้าหมาย/activity/แพ้อาหาร ฯลฯ
3. `user_profiles.onboarding_completed = true`

### F4 — แผนเช้า (Daily Plan)
1. หลัง onboard ครบ → สร้าง `daily_plans` วันนี้ทันที + Flex card ในกลุ่ม active (มีชื่อ)
2. Cron ~06:30 → `/api/cron/daily-plan` (+ secret)
3. ทุก user ที่ onboard แล้ว (+ prefs เปิด): คำนวณ TDEE → แผนมื้อ+ออกกำลัง → บันทึก → Flex ในกลุ่ม (ไม่ส่ง 1:1)
4. บันทึก `notification_logs`

### F5 — น้ำหนัก & สรุปวันนี้ (คำสั่งข้อความ)
- `/น้ำหนัก 65.5` → upsert `weight_logs`
- `/สรุปวันนี้` → รวมแคลวันนี้ vs budget

### F6 — Dashboard เว็บ/LIFF
- ดูสรุปวันนี้/สัปดาห์, กราฟน้ำหนัก, ประวัติอาหาร, แก้ log

---

## 2. Architecture (ย่อ)

```
LINE Group → /api/line/webhook → verify group → image|text handlers
image → R2 → Claude Vision → food_logs → LINE reply
Cron → /api/cron/daily-plan → TDEE + push
LIFF → verify / onboarding / dashboard / food edit
```

รายละเอียดเต็ม: `docs/FitKub-spec.md` §3–§6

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
| **3** | Image pipeline: download → R2 → `food_logs` draft | รูปขึ้น R2 + row ใน DB |
| **4** | `lib/ai/food-vision.ts` + reply สรุป + ลิงก์แก้ไข | ส่งรูปแล้วได้ reply ประมาณการ |
| **5** | LIFF food edit + confirm | แก้แคลแล้วสะท้อนใน DB |
| **6** | Onboarding LIFF + `user_profiles` | profile ครบ + flag completed |
| **7** | TDEE + daily plan generator + cron push | เช้าได้ข้อความแผน |
| **8** | คำสั่ง `/น้ำหนัก`, `/สรุปวันนี้` | ตอบในกลุ่มถูกต้อง |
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

1. เชิญบอทกลุ่มทดสอบ → verify สำเร็จ
2. เชิญบอทกลุ่มอื่นแล้วไม่กด verify → บอทออกเอง
3. ส่งรูปอาหาร 3 มื้อ → ได้ reply + แก้ค่าผ่าน LIFF
4. Onboarding ทั้ง 2 user → cron เช้าได้ข้อความ (ยิง manual ด้วย secret ก็ได้)
5. `/น้ำหนัก` สองวัน → กราฟขึ้น
6. ยืนยัน R2 object ไม่ public โดยตรง

---

## 7. Open Decisions (ไม่บล็อก G1)

| หัวข้อ | ค่าเริ่มต้นที่เลือกไว้ | เปลี่ยนทีหลังได้เมื่อ |
|--------|------------------------|------------------------|
| DB host | Neon หรือ Supabase | มี preference ชัด |
| Push เช้า | 1:1 เท่านั้น | อยากเลือกกลุ่มได้ (V1) |
| Vision timeout | process ใน request ถ้าเร็วพอ; ถ้าช้าค่อย reply ชั่วคราวแล้วอัปเดต | QStash ใน V0.2 |
| Auth เว็บ | LIFF + LINE Login เป็นหลัก | next-auth ถ้าต้อง session ยาวบนเว็บนอก LIFF |
