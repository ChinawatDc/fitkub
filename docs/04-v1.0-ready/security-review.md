# Security Review (before expanding users)

ทำก่อนชวนกลุ่มนอกคู่แรก — อ้างอิง FitKub-spec §9

## Checklist
### Webhook & cron
- [ ] `x-line-signature` ทุก request
- [ ] Cron / admin cron ตรวจ secret หรือ admin token
- [ ] Rate limit webhook

### Groups & data
- [ ] Pending verify expiry → leave
- [ ] Membership ตรวจบน API ที่เกี่ยวกับกลุ่ม
- [ ] R2 private + presigned เท่านั้น

### Auth
- [ ] LIFF ID token verify ฝั่ง server
- [ ] ไม่เชื่อ `userId` / `groupId` จาก body โดยไม่ verify
- [ ] Admin allowlist หรือ role ใน DB

### Privacy
- [ ] ไม่ log secrets / access token / medical raw
- [ ] Export และ analytics ไม่รั่ว PII
- [ ] นโยบายความเป็นส่วนตัว URL (LINE Login / OA) อัปเดตแล้ว

### Dependency & deploy
- [ ] ไม่มี `.env` ใน git
- [ ] Production env ตรง checklist
- [ ] Review สิทธิ์ Neon / R2 / LINE tokens (rotate ถ้าเคยโผล่แชท)

## Findings log
| ID | Severity | Finding | Fix | Done |
|----|----------|---------|-----|------|
| | | | | |

## Sign-off
- Reviewer: ________  Date: ________
- พร้อมเปิดกลุ่มเพิ่ม: [ ] ใช่ [ ] ยังไม่
