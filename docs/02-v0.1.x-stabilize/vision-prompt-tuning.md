# Vision Prompt Tuning

## Goal
ลดครั้งที่ user ต้องแก้แคล/ชื่ออาหารหลัง AI ประมาณการ

## Data to collect
จาก `food_logs` ที่ `is_confirmed = true` และค่าหลังแก้ต่างจาก AI:
- `ai_raw_response` vs ค่าที่ยืนยัน
- ประเภทอาหารที่พลาดบ่อย (ข้าวเหนียว, ของทอด, เครื่องดื่ม)
- `confidence` ของโมเดลตอนพลาด

## Process
1. สัปดาห์ละครั้ง สุ่ม 20 logs ที่ถูกแก้
2. จัดกลุ่ม error (ปริมาณ / ชนิดอาหาร / มื้อ)
3. ปรับ prompt ใน `lib/ai/food-vision.ts` (หรือเทียบเท่า)
4. เก็บเวอร์ชัน prompt + วันที่ในตารางด้านล่าง
5. วัด % ที่มีการแก้ลดลงในสัปดาห์ถัดไป

## Prompt version log
| Version | Date | Change summary | Notes |
|---------|------|----------------|-------|
| v1 | | baseline | |

## Guardrails
- ข้อความถึง user ต้องบอกว่าเป็น**ประมาณการ**เสมอ
- ต้องมีทางแก้ผ่าน LIFF
- เก็บ `ai_raw_response` ทุกครั้ง

## Out of scope
- Fine-tune โมเดลเอง
- Nutrition DB ภายนอกเต็มรูป (พิจารณา V1+)
