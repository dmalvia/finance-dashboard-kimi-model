# Finance Dashboard

A futuristic, AI-assisted sales analytics dashboard — dark sci-fi UI with an
interactive 3D scene, an animated 3D background, computed insights, and a
Kimi-powered chat assistant that answers questions about the live data.

## Features

- **KPI cards** — total sales, target completion, new customers, MoM growth,
  with count-up animations and green/red deltas
- **2D charts** — sales vs. target by month (line) and by region (bar), via
  Recharts
- **3D region view** — neon bars on a reflective floor with spring-loaded
  cascade animations, orbit controls, and hover tooltips (React Three Fiber)
- **Animated 3D background** — starfield, undulating wireframe terrain, and
  mouse parallax behind the entire app
- **Region filter** — All / East / South / North / Southwest; every KPI, chart,
  insight, and the chat context update together
- **Computed insights** — highlight / risk / trend cards generated from live
  Prisma queries (never hardcoded)
- **AI chat assistant** — floating glassmorphism widget backed by the Kimi API
  (OpenAI-compatible), answering from the currently filtered dataset only
- **Auth** — Auth.js v5 credentials sign-in with a bcrypt-hashed demo user

## Tech stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack, cacheComponents) |
| Language | TypeScript, React 19 |
| Styling | Tailwind CSS 4, framer-motion |
| Database | Prisma 6 + SQLite |
| Auth | Auth.js v5 (beta) + bcryptjs |
| 2D charts | Recharts |
| 3D | three 0.182, @react-three/fiber 9, @react-three/drei, @react-spring/three |
| AI | openai SDK → Kimi API (`kimi-k3.1-pro`) |

## Prerequisites

- Node.js **24+** (the seed script relies on native TypeScript support)
- npm

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.example .env         # then fill in values (see table below)

# 3. Create + migrate the SQLite database
npx prisma migrate dev

# 4. Seed demo data (4 regions × 12 months = 48 records)
npx prisma db seed

# 5. Run the dev server
npm run dev
```

Open http://localhost:3000 and sign in with the demo account:

```
demo@example.com / demo1234
```

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | SQLite connection string (`file:./dev.db`) |
| `AUTH_SECRET` | ✅ | Auth.js session encryption — generate with `npx auth secret` |
| `MOONSHOT_API_KEY` | ➖ optional | Kimi API key for the chat assistant (get one at [platform.moonshot.ai](https://platform.moonshot.ai/)); without it the chat widget shows a friendly "not configured" message |

> If your npm blocks package install scripts, approve Prisma's once:
> `npm approve-scripts prisma @prisma/engines @prisma/client && npm rebuild`

## Useful commands

```bash
npm run dev          # dev server (Turbopack)
npm run build        # production build
npm start            # serve the production build
npm run lint         # ESLint
npx prisma studio    # visual DB browser
npx prisma db seed   # re-seed (idempotent — wipes and re-inserts)
```

## Project structure

```
app/
  page.tsx              # dashboard (client component, region state)
  layout.tsx            # root layout + <Background3D />
  login/page.tsx        # glassmorphism sign-in
  api/
    sales/route.ts      # rows, optional ?region= filter
    summary/route.ts    # 4 KPIs, optional ?region= filter
    insights/route.ts   # highlight / risk / trend, optional ?region=
    chat/route.ts       # Kimi chat (dataset-grounded)
    auth/[...nextauth]/ # Auth.js handlers
components/
  TrendChart.tsx        # 2D line chart (Recharts)
  RegionChart.tsx       # 2D bar chart (Recharts)
  Sales3DChart.tsx      # 3D neon bar scene (R3F + springs)
  Background3D.tsx      # full-screen starfield / terrain / parallax
  InsightsPanel.tsx     # self-fetching insight cards
  ChatWidget.tsx        # floating AI chat
lib/
  prisma.ts             # shared PrismaClient (global pattern)
  useFetch.ts           # fetch hook w/ stale-response guard + keepPreviousData
  sales.ts              # shared types, formatters, chart palette
prisma/
  schema.prisma         # SalesRecord model
  seed.ts               # deterministic demo data
auth.ts                 # Auth.js config (credentials + bcrypt)
middleware.ts           # redirects unauthenticated / → /login
PROMPTS.md              # the exact prompts used to build this project
```

## Deployment (Vercel)

1. Push the repo to GitHub, then **Import Project** in Vercel (framework is
   auto-detected; no config needed).
2. Add environment variables in the Vercel project settings:
   - `AUTH_SECRET` — required
   - `MOONSHOT_API_KEY` — optional (chat assistant)
   - `DATABASE_URL` — see the SQLite note below
3. Deploy.

### ⚠️ SQLite on Vercel

Vercel's serverless filesystem is **ephemeral and read-only at runtime**, so a
local SQLite file is not a real database there. This app only ever *reads* at
runtime (auth is stateless JWT; no route writes to the DB), so two workable
options:

- **Demo deploy (read-only) — already configured:** the `build` script runs
  `prisma generate && prisma migrate deploy && npx prisma db seed && next build`,
  so the SQLite DB is created and seeded during the Vercel build, and
  `outputFileTracingIncludes` ships `prisma/dev.db` inside the API function
  bundles. Just set `DATABASE_URL="file:./dev.db"` as a Vercel env var. Data
  resets on every deploy.
- **Real persistence (recommended):** switch the datasource to a hosted
  database — Neon or Vercel Postgres (change `provider = "postgresql"` and set
  `DATABASE_URL`), or Turso if you want to stay SQLite-compatible. Then run
  `npx prisma migrate deploy && npx prisma db seed` against it once.

## Notes

- `PROMPTS.md` contains the exact step-by-step prompts used to build this
  project — replay them to recreate it from scratch.
- Chart palette was validated for colorblind-safety and dark-surface contrast.
