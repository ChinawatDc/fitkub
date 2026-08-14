# FitKub Git Branching

## Long-lived branches
| Branch | ใช้ทำอะไร |
|--------|-----------|
| `develop` | รวมงานประจำวัน / integration |
| `uat` | ขึ้นสภาพแวดล้อม UAT / staging |
| `prod` | production |
| `main` | default บน GitHub — **ต้องตรง `prod` เท่านั้น ไม่ใช่ที่เขียนโค้ด** |

## ห้าม
| ห้าม | ทำแทน |
|------|--------|
| commit / push ตรง `main`, `prod`, หรือ `develop` | แตก `feature/<name>` จาก `develop` |
| รวมเข้า `main`/`prod` โดยไม่ bump เวอร์ชัน | bump `package.json` + tag `vX.Y.Z` |
| force-push สาขายาว | revert หรือ PR แก้ |

## Short-lived
| Prefix | ตัวอย่าง | แตกจาก | รวมกลับ |
|--------|---------|--------|---------|
| `feature/` | `feature/line-webhook` | `develop` | PR → `develop` |
| `release/` | `release/1.1.0` | `develop` | → `uat` แล้ว → `prod` (+ กลับ `develop`) |

## Flow
```
feature/* ──PR──▶ develop ──▶ release/x.y.z ──▶ uat ──▶ prod
                                      │                    │
                                      └──── merge back ────┘
                                                         + tag vX.Y.Z
                                                         + main = prod
```

1. ทำงานบน `feature/<name>` จาก `develop`
2. merge เข้า `develop`
3. ตัด `release/x.y.z` จาก `develop` เมื่อจะขึ้นทดสอบ — **bump `package.json` version**
4. promote ไป `uat` → ตรวจผ่าน → promote ไป `prod`
5. ให้ `main` ตรง `prod`
6. annotated tag บน commit ที่ปล่อย เช่น `v1.1.0` แล้ว `git push origin v1.1.0`

## เช็กลิสต์ก่อนเข้า main / prod
- [ ] มาจาก `release/x.y.z` ไม่ใช่ commit ตรง
- [ ] `package.json` `version` = `x.y.z`
- [ ] จะติด tag `vX.Y.Z` บน commit นั้น
- [ ] ไม่มี force-push

## GitHub (มนุษย์ตั้งครั้งเดียว)
Protect `main` และ `prod`:
- Require a pull request before merging
- Do not allow force pushes
- Do not allow deletions

Optional: protect `develop` ให้ต้อง PR เช่นกัน

## Vercel
Production ควรชี้สาขา `prod` (ไม่ชี้ `main` เป็นที่ deploy งานวันต่อวัน) — Preview จาก `develop`

## คำสั่งเริ่ม feature
```bash
git fetch origin
git checkout develop
git pull origin develop
git checkout -b feature/my-change
```

## Tag ปล่อย
```bash
git tag -a v1.1.0 -m "FitKub v1.1.0"
git push origin v1.1.0
```
