# FitKub LINE Rich Menu assets

Generated for Official Account **Large** rich menu (`2500 × 1686`).

## Files

| File | Size | Use |
|------|------|-----|
| `fitkub-rich-menu-large-2500x1686.png` | 2500×1686 | Upload ใน LINE Official Account Manager |
| `cell-*-833x843.png` | 833×843 | ไอคอนแยกต่อช่อง (สำรอง / ตัดต่อเอง) |

## Layout (6 areas)

```
┌─────────────┬─────────────┬─────────────┐
│ สรุปวันนี้   │  แผนวันนี้   │  ถ่ายอาหาร  │
│   833×843   │   834×843   │   833×843   │
├─────────────┼─────────────┼─────────────┤
│  ออกกำลัง   │   น้ำหนัก   │ แอปของฉัน  │
│   833×843   │   834×843   │   833×843   │
└─────────────┴─────────────┴─────────────┘
```

## Bounds สำหรับ LINE Manager

| # | Label | x | y | width | height | Action |
|---|-------|---|---|-------|--------|--------|
| 1 | สรุปวันนี้ | 0 | 0 | 833 | 843 | Message → `/สรุปวันนี้` |
| 2 | แผนวันนี้ | 833 | 0 | 834 | 843 | Message → `/แผน` |
| 3 | ถ่ายอาหาร | 1667 | 0 | 833 | 843 | **Camera** |
| 4 | ออกกำลัง | 0 | 843 | 833 | 843 | Message → `/ออกกำลังรูป` |
| 5 | น้ำหนัก | 833 | 843 | 834 | 843 | URI → `https://<APP>/liff/weight` |
| 6 | แอปของฉัน | 1667 | 843 | 833 | 843 | URI → `https://<APP>/liff/dashboard` |

แทน `<APP>` ด้วย production domain จริง (ค่าเดียวกับ `APP_BASE_URL` / `getAppBaseUrl()`).

## Re-render

```bash
node design/line-rich-menu/render.mjs
```

Requires Chromium/Chrome + Playwright.
