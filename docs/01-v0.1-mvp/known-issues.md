# V0.1 — Known Issues

Severity: **P0** ใช้รายวันไม่ได้ · **P1** รำคาญแต่มี workaround · **P2** cosmetic

แผนแก้รวม (security / perf / quality) สำหรับ agent:  
→ [../00-ops/agent-remediation-plan.md](../00-ops/agent-remediation-plan.md)

| ID | Severity | อาการ | Workaround | จะแก้ใน |
|----|----------|--------|------------|---------|
| | | | | |

## แนวทาง
- P0 → แก้ทันทีบน `hotfix/*` หรือ `feature/*` แล้ว promote ตาม BRANCHING
- P1 ที่เกี่ยวกับ vision แม่นยำ → รวมใน [02-v0.1.x-stabilize](../02-v0.1.x-stabilize/)
- อย่าเปิด V0.2 ฟีเจอร์ใหม่ถ้ายังมี P0 จาก G1
