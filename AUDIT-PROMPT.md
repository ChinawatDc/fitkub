# FitKub — Prompt สำหรับ AI Audit / Remediation

คัดลอกบล็อกด้านล่างทั้งก้อนไปวางเป็นข้อความแรกให้ Cursor / coding agent  
ผลลัพธ์ที่ต้องการ: **ไฟล์เดียว** `REMEDIATION.md` ที่ root (อัปเดตของเดิมถ้ามี — อย่าแยกหลายไฟล์แผน)

---

## Prompt (คัดลอกจากตรงนี้)

```text
คุณเป็น senior engineer + product auditor ของโปรเจกต์ FitKub (ฟิตกับ)

## ภารกิจ
1) อ่านระบบบน git ล่าสุด (branch หลักที่ใช้งานจริง เช่น main)
2) วิเคราะห์ระบบทั้งก้อนเทียบเป้าหมายผลิตภัณฑ์
3) หาจุดอ่อน / สิ่งที่ควรเพิ่ม / ควรตัด / เยอะเกิน / ทำซ้ำเกิน
4) สแกนโค้ดเรื่อง Performance และการเขียนโค้ด — ส่วนที่ต้องปรับก่อน
5) รวมทุกอย่างเป็นแผน remediation ในไฟล์เดียว: REMEDIATION.md ที่ repo root
   - ถ้ามี REMEDIATION.md อยู่แล้ว ให้ refresh/merge ให้ทันโค้ดปัจจุบัน อย่าสร้างแผนซ้ำหลายไฟล์
   - อย่ากระจายลิงก์แผนไปแก้ AGENTS.md / goal.md / docs index โดยไม่จำเป็น

## อ่านก่อนลงมือ (บังคับ)
- goal.md
- flow.md
- AGENTS.md
- docs/FitKub-spec.md
- docs/DEPLOY.md
- REMEDIATION.md (ถ้ามี)
- โครงสร้างจริง: app/, lib/, drizzle/, vercel.json, package.json
- สแกนจุดสำคัญ: webhook LINE, cron, food vision/R2, LIFF APIs, auth/admin, schema

## บริบทผลิตภัณฑ์ (ยึดไว้)
- ผู้ใช้เป้าหมายตอนนี้: คู่รัก 2 คน ผ่าน LINE Group + LIFF — ใช้จริงได้ ไม่ใช่ mock
- G1 สำคัญกว่าฟีเจอร์ V0.2/V1 ที่โค้ดมีอยู่แล้ว
- Privacy ที่ถูกต้องในโค้ดปัจจุบัน: แผนเช้า + ผลวิเคราะห์รูปละเอียด → 1:1; กลุ่ม → ack สั้น
- Security บังคับ: LINE signature, cron secret, group verify expiry + leave, R2 private
- Stack ล็อก: Next.js 15 + Drizzle + Postgres + R2 + LINE + Vision (อย่าเสนอเปลี่ยน stack โดยไม่มีเหตุผลแรง)

## สิ่งที่ต้องวิเคราะห์ (ครอบคลุม)

### A. ภาพระบบ
- flow หลัก: join/verify → onboard → รูปอาหาร → vision → reply → คำสั่งข้อความ → cron แผน → LIFF dashboard
- สิ่งที่อยู่ในโค้ดเกิน G1 (habits, weekly, Stripe, PDF, admin, dark mode, multi-tenant, Sentry ฯลฯ)
- docs กับโค้ดขัดกันตรงไหน

### B. จุดอ่อน (เรียงความรุนแรง)
- correctness / data integrity / race / idempotency
- security / privacy
- reliability (webhook timeout, after(), cron Hobby limits)
- DX / maintainability

### C. เพิ่ม / ตัด / เยอะเกิน / ซ้ำเกิน
ตอบแยกหัวข้อชัด:
1. ควรเพิ่ม (เฉพาะที่จำเป็นต่อ go-live หรือกันพัง — ไม่ใช่ฟีเจอร์ใหม่เพ้อ)
2. ควรตัดหรือซ่อนจาก UX คู่ (อย่าลบ schema ทั้งก้อนถ้าไม่จำเป็น — ซ่อน/flag ก่อน)
3. เยอะเกิน (onboarding, docs, branches, admin surface ฯลฯ)
4. ทำซ้ำเกิน (dual flags, dual LLM setup, หลาย cron entrypoint, alias ตาย, LIFF boilerplate)

### D. Performance สแกนโค้ด (ต้องมี path ไฟล์)
โฟกัส:
- LINE webhook sync path (LLM บน request, event ทีละตัว, งานหนักก่อน 200)
- after() / vision: ขนาดรูป, base64 memory, maxDuration
- cron: วน user ทีละคน, N+1, chain job หนักใน invocation เดียว
- API/LIFF: payload อ้วน (ai_raw_response), N+1, waterfall client
- serverless: in-memory rate limit, สร้าง client ใหม่ทุกครั้ง, cold start deps
จัดอันดับ P0/P1/P2 พร้อมไฟล์และวิธีแก้สั้น ๆ

### E. คุณภาพการเขียนโค้ด (ต้องมี path ไฟล์)
โฟกัส:
- hardcode secrets/admin ids, cron ?secret=
- transaction/ordering ผิด (เช่น verify แล้วค่อยเช็คลิมิต)
- ไม่มี idempotency
- validation ขาด (Zod), 401 vs 500 ปน
- dual source of truth, god files, dead aliases
- error เงียบ / empty catch ที่กระทบผู้ใช้
จัดอันดับ P0/P1/P2 พร้อมไฟล์และวิธีแก้สั้น ๆ

## ผลลัพธ์ที่ต้องส่งมอบ

### 1) ในแชท — สรุปสั้น (ภาษาไทยได้)
- Verdict 2–4 ประโยค
- Top 5 จุดที่ต้องทำก่อน
- สิ่งที่ห้ามทำตอนนี้

### 2) ไฟล์เดียว REMEDIATION.md ที่ root ต้องมีอย่างน้อย
- Rules สำหรับ agent
- Mermaid ลำดับ P0 → P1 → P2 → P3
- ตารางงาน: ID | งาน | ไฟล์หลัก | เกณฑ์ผ่าน | checkbox
  - P0-A security/correctness
  - P0-B performance (LINE/cron)
  - P1 docs/UX hide scope + API quality + query/payload
  - P2 maintainability / DRY / index
  - P3 later only
- ลำดับ PR ที่แนะนำ
- Test plan ขั้นต่ำหลัง P0
- สรุปจุดอ่อนจากสแกน (อ้างอิงสั้น)
- ตาราง Evidence ว่าง ๆ สำหรับกรอกหลังทำ
- ห้ามแยกเป็นหลายไฟล์แผน และห้ามแก้ AGENTS/goal/docs index แค่เพื่อแปะลิงก์

## หลักการตัดสินใจ
- คู่ 2 คนใช้จริง > ความครบ V1
- correctness/security/perf ที่บล็อก LINE > polish UI
- ซ่อนฟีเจอร์เกินก่อน ลบทีหลัง
- ทุกข้อในแผนต้อง actionable โดย agent (มีไฟล์เป้าหมาย + เกณฑ์ผ่าน)
- อย่าประมาณเวลาเป็นวัน/สัปดาห์ — พูดเป็นชั้นงานและ dependency

## อย่าทำ
- อย่าเริ่ม implement ฟีเจอร์ใหม่ในรอบ audit นี้ เว้นแต่ถูกขอให้ทำ remediation ต่อ
- อย่าเสนอเปลี่ยนเป็น Prisma / แยก backend / mobile app
- อย่าสร้าง docs/00-ops/... แผนย่อยซ้ำถ้ามี REMEDIATION.md แล้ว

เริ่มเลย: สำรวจ repo → วิเคราะห์ → เขียน/อัปเดต REMEDIATION.md ไฟล์เดียว → สรุปสั้นในแชท
```

---

## Prompt สั้น (ถ้าต้องการรอบเร็ว)

```text
Audit FitKub ตาม git ล่าสุด: อ่าน goal.md, flow.md, AGENTS.md, docs/FitKub-spec.md, docs/DEPLOY.md แล้วสแกน app/ + lib/.

หา (1) จุดอ่อน (2) ควรเพิ่ม/ตัด/เยอะเกิน/ซ้ำเกิน (3) Performance ที่ต้องแก้ก่อน (4) คุณภาพโค้ดที่ต้องแก้ก่อน — ทุกข้อต้องมี path ไฟล์.

เป้าหมายผลิตภัณฑ์คือคู่ 2 คนบน LINE; G1 มาก่อน V0.2/V1; privacy = แผนและผลรูปละเอียดเป็น 1:1.

ส่งมอบไฟล์เดียว REMEDIATION.md ที่ root (P0–P3 ตาราง + เกณฑ์ผ่าน + mermaid + test plan) อย่าแยกหลายไฟล์แผน อย่าแปะลิงก์กระจาย. สรุป Top 5 ในแชทภาษาไทย.
```

---

## วิธีใช้ที่แนะนำ

1. เปิด agent ใหม่บน repo ล่าสุด  
2. วาง **Prompt เต็ม** (รอบ audit จริง) หรือ **Prompt สั้น** (รีเฟรชแผน)  
3. ตรวจว่าได้แค่ `REMEDIATION.md` เป็นแผนหลัก  
4. รอบถัดไปสั่ง: `ทำตาม REMEDIATION.md ชั้น P0-A เท่านั้น` แล้วค่อย P0-B → P1  

## Prompt ตามหลัง audit (implement)

```text
ทำตาม REMEDIATION.md ชั้น P0-A เท่านั้น (security/correctness)
- ทีละ ID ตามตาราง เทส/build ผ่านก่อนปิด checkbox ใน REMEDIATION.md
- อย่าข้ามไป P0-B หรือ P1
- อย่าเพิ่มฟีเจอร์ใหม่
- จบแล้วสรุป what changed / remains / risks และอัปเดตตาราง Evidence ใน REMEDIATION.md
```
