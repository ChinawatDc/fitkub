# FitKub (ฟิตครับ)

ระบบช่วยลดน้ำหนัก + แผนประจำวัน + โภชนาการ เชื่อม LINE Group / LIFF

## Docs
1. [AGENTS.md](./AGENTS.md)
2. [goal.md](./goal.md)
3. [flow.md](./flow.md)
4. [docs/FitKub-spec.md](./docs/FitKub-spec.md)
5. [docs/DEPLOY.md](./docs/DEPLOY.md) — ขั้นตอน deploy + e2e จนใช้กับคู่จริง

## Stack (V0.1.0)
Next.js 15 · Drizzle · Neon Postgres · Cloudflare R2 · LINE Messaging/LIFF · Claude Vision · Vercel Cron

## Local
```bash
cp .env.example .env.local
# ใส่ค่า env ให้ครบ
npm install
npm run db:push
npm run dev
```

## Scripts
| Script | ความหมาย |
|--------|----------|
| `npm run dev` | dev server |
| `npm run build` | production build |
| `npm run db:push` | sync schema → Postgres (MVP) |
| `npm run db:generate` | generate drizzle migrations |
| `npm run db:migrate` | apply migrations |

## สถานะโค้ด
V0.1.0 MVP โค้ดครบใน repo — ต้องตั้ง env + deploy + e2e ตาม `docs/DEPLOY.md` ก่อนใช้จริงกับคู่
