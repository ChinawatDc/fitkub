# Ops — Env Checklist

ตรวจก่อนทุก deploy / เมื่อบอทเงียบ

## Required (Production)
| Key | ที่มา | หมายเหตุ |
|-----|--------|----------|
| `DATABASE_URL` | Neon | pooled OK สำหรับ app |
| `LINE_CHANNEL_SECRET` | Messaging API | ต้องตรง webhook signature |
| `LINE_CHANNEL_ACCESS_TOKEN` | Messaging API long-lived | reply/push |
| `LINE_LOGIN_CHANNEL_ID` | LINE Login channel | ตัวเลข |
| `LIFF_ID` / `NEXT_PUBLIC_LIFF_ID` | LIFF app | ค่าเดียวกัน |
| `NEXT_PUBLIC_APP_URL` | `https://fitkub.vercel.app` | ลิงก์ในกลุ่ม |
| `R2_ACCOUNT_ID` | Cloudflare | |
| `R2_ACCESS_KEY_ID` | R2 API token | |
| `R2_SECRET_ACCESS_KEY` | R2 API token | |
| `R2_BUCKET_NAME` | bucket private | |
| `OPENAI_API_KEY` หรือ `ANTHROPIC_API_KEY` | Vision | |
| `CRON_SECRET` | สุ่มยาว | cron + Authorization |
| `SENTRY_DSN` | optional | error reporting V1 |
| `users.is_admin` | boolean | promote คนแรกด้วย SQL หลัง migrate; toggle ใน `/liff/admin` |

## Optional
| Key | หมายเหตุ |
|-----|----------|
| `R2_PUBLIC_URL` | MVP ยังใช้ private + presigned |
| `DATABASE_URL_UNPOOLED` | migrations / drizzle push |

## Verify
1. Deploy แล้วเปิด `/api/health` → `ok: true`
2. LINE webhook Verify ผ่าน
3. เชิญบอทกลุ่มทดสอบ → ได้ปุ่มยืนยัน

อย่า commit `.env.local` หรือแปะ secret ในแชท/PR
