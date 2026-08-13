# FitKub Git Branching

## Long-lived branches
| Branch | ใช้ทำอะไร |
|--------|-----------|
| `develop` | รวมงานประจำวัน / integration |
| `uat` | ขึ้นสภาพแวดล้อม UAT / staging |
| `prod` | production |
| `main` | default บน GitHub — จัดให้ตรงกับ `prod` |

## Short-lived (ตั้งชื่อตาม prefix)
| Prefix | ตัวอย่าง | แตกจาก | รวมกลับ |
|--------|---------|--------|---------|
| `feature/` | `feature/line-webhook` | `develop` | PR → `develop` |
| `release/` | `release/0.1.0` | `develop` | → `uat` แล้ว → `prod` (+ กลับ `develop`) |

## Flow
```
feature/* ──PR──▶ develop ──▶ release/x.y.z ──▶ uat ──▶ prod
                                      │                    │
                                      └──── merge back ────┘
```

1. ทำงานบน `feature/<name>` จาก `develop`
2. merge เข้า `develop`
3. ตัด `release/x.y.z` จาก `develop` เมื่อจะขึ้นทดสอบ
4. promote ไป `uat` → ตรวจผ่าน → promote ไป `prod`
5. tag บน `prod` เช่น `v0.1.0` เมื่อ release จริง

## คำสั่งเริ่ม feature
```bash
git checkout develop
git pull
git checkout -b feature/my-change
```
