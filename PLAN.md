# FitKub — Plan Summary

ระบบช่วยลดน้ำหนักสำหรับกลุ่มเล็ก (เริ่ม 2 คน) ผ่าน LINE: ส่งรูปอาหาร → AI ประมาณแคล → แผนเช้าทุกวัน + dashboard มือถือ (LIFF)

## สิ่งที่พร้อมแล้วใน repo นี้
| ไฟล์ | หน้าที่ |
|------|---------|
| `AGENTS.md` | กติกาให้ Cursor agent ทำงาน |
| `goal.md` | เป้า G1 / checklist / blockers |
| `flow.md` | user flows + ลำดับลงมือทำ Step 0.1→10 |
| `docs/FitKub-spec.md` | สเปกเต็ม (stack, schema, LINE, roadmap) |
| `.cursor/rules/fitkub.mdc` | rule ติดโปรเจกต์อัตโนมัติ |

## แผนสั้น ๆ
1. **Phase 0 (สัปดาห์ 1):** Next.js + Drizzle/Postgres + LINE/R2/Claude clients + deploy skeleton
2. **V0.1.0 (สัปดาห์ 4–6):** verify กลุ่ม → รูปอาหาร → vision → onboarding → TDEE/cron → น้ำหนัก → dashboard
3. **ใช้จริงกับแฟน:** สัปดาห์ 5–7 แม้ยังไม่สวย — เก็บ feedback
4. **V0.2+:** habit, weekly summary, queue, แล้วค่อยขยาย multi-tenant (V1)

## เริ่มลงมือโค้ดเมื่อพร้อม
สั่งในแชทประมาณว่า: `เริ่ม Step 0.1 ตาม flow.md` — agent จะอ่าน AGENTS → goal → flow → spec แล้ว init Next.js ตามลำดับ
