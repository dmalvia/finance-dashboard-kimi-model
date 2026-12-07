# Finance Dashboard — Rebuild Playbook

The exact prompts used to build this project, in order. Copy-paste each one into
Claude Code to recreate the project step by step. Notes marked ⚠️ are hard-won
fixes — they keep the rebuild smooth.

---

## 1. Scaffold + database

```
Create a new Next.js 16 App Router project with TypeScript and Tailwind in this
directory. Install Prisma and initialize it with SQLite. Define a SalesRecord
model with: id (Int, autoincrement), month (String), region (String),
sales (Float), target (Float), newCustomers (Int). Create a shared Prisma client
instance in lib/prisma.ts using the global variable pattern. Run the migration
and show me the terminal commands.
```

> ⚠️ Pin `prisma@6` / `@prisma/client@6` — `latest` is Prisma 8 RC with a
> different CLI. If the machine blocks install scripts:
> `npm approve-scripts prisma @prisma/engines @prisma/client` then `npm rebuild`.

## 2. Seed data

```
Create a prisma/seed.ts script that inserts 12 monthly records across 4 regions
(East, South, North, Southwest) with realistic sales/target/new customer numbers.
Add the seed command to package.json. Run the seed and query the database to show
me the row count and a sample row to confirm it worked.
```

## 3. Sales API

```
Create app/api/sales/route.ts with a GET handler returning all SalesRecord rows
from Prisma. Accept an optional ?region= query parameter to filter. Return JSON
with NextResponse.json(). Use the shared prisma instance.
```

## 4. KPI + insights APIs

```
Create app/api/summary/route.ts computing four KPIs from the database (with
optional region filter): total sales, target completion rate (%), total new
customers, and month-over-month growth (%). Create app/api/insights/route.ts
returning three computed conclusions: one highlight (best region with exact
sales number), one risk (weakest region with shortfall amount), and one trend
(best month with sales number). All numbers must be computed from Prisma
queries, not hardcoded.
```

## 5. Authentication

```
Install next-auth@beta (Auth.js 5). Create auth.ts at the project root with a
Credentials provider for a single demo user: demo@example.com / demo1234 (store
as bcrypt hash). Create app/api/auth/[...nextauth]/route.ts exporting handlers.
Add middleware.ts redirecting unauthenticated users from / to /login. Create
app/login/page.tsx with email/password fields and a sign-in button.
```

> ⚠️ Use `bcryptjs`, not `bcrypt` (pure JS → works in middleware's Edge runtime,
> no blocked native install). Add `AUTH_SECRET` to `.env`.

## 6. Dashboard shell

```
Create a client component app/page.tsx (the dashboard). Fetch KPIs from
/api/summary using useEffect and useState. Build a dark-themed layout with a
header (including logout button), a row of four KpiCard components (label,
value, optional delta with green/red coloring), and placeholder sections for
charts and insights. Include loading states.
```

## 7. 2D charts + region filter

```
Install Recharts. Create a TrendChart (LineChart, sales vs. target by month)
and a RegionChart (BarChart by region). Add both to the dashboard, fetching
from /api/sales. Add a region selector (All, East, South, North, Southwest) as
buttons. When a region is selected, all data sources (/api/summary, /api/sales,
/api/insights) must refetch with ?region=, and all components must update.
```

## 8. 3D chart

```
Install three, @react-three/fiber, and @react-three/drei. Add
transpilePackages: ['three'] to next.config. Create a client component
Sales3DChart rendering an interactive 3D bar chart: one bar per region, height
proportional to total sales, with orbit controls and hover highlighting showing
region name and value. Bind bar data to the same filtered dataset used by the
2D charts. Start minimal—get three static bars rendering first, then add data
binding and hover.
```

> ⚠️ It's `next.config.ts` (not `.js`) in Next 16. Load the chart with
> `next/dynamic` + `ssr: false`.

## 9. Insights panel

```
Create an InsightsPanel component fetching from /api/insights (with current
region filter) and displaying the three conclusions in styled cards: highlight
(green), risk (red), trend (blue). Each conclusion must show the exact number
returned by the API. Add error handling: if any API call fails, show a
user-friendly message instead of a blank screen. Ensure the panel updates when
the region filter changes.
```

## 10. Consistency check (run after every major step)

```
Run a full consistency check. Verify: (1) KPI values from /api/summary are
mathematically consistent with raw sales data for every region filter, (2) the
3D chart values match the 2D RegionChart values, (3) npx tsc --noEmit passes
with zero errors, (4) no React console warnings. Check layout has no horizontal
overflow at 390px width. Fix any issues found and explain what was wrong.
```

## 11. AI chat (Kimi)

```
Install the openai npm package (used with Kimi's base URL
https://api.moonshot.ai/v1). Add MOONSHOT_API_KEY to my .env.local. Create
app/api/chat/route.ts accepting a user message and the current dashboard
dataset (filtered by region), using the Kimi API (kimi-k3.1-pro model) to
answer based only on the provided dataset. System prompt: "You are a financial
AI assistant. Answer the user's question using only the provided JSON data. Be
concise." Create a floating ChatWidget component in the bottom right: a glowing
toggle button, and when opened a chat interface with message history, a loading
state ("Kimi is thinking..."), and an input field. Connect it to the API route,
passing the currently filtered data as context. Glassmorphism, dark mode,
premium look.
```

## 12. Sci-fi 3D scene

```
Upgrade Sales3DChart to look like a futuristic sci-fi command center: glowing
neon bar materials (meshStandardMaterial, high emissive, cyan or purple), a
reflective floor using drei's MeshReflectorMaterial, drei Sparkles for depth,
drei <Text> floating above bars with region names, ContactShadows under the
bars, and cinematic lighting (ambient + directional + point lights) with a
dynamic camera angle.
```

> ⚠️ Avoid drei `<Html>` for labels — it spawns a React root per instance and
> triggers a React 19 "synchronously unmount a root" race when bars unmount on
> filter change. `<Text>` is pure WebGL and safe.

## 13. 2D UI overhaul

```
Overhaul the 2D UI to match the 3D scene: deep gradient background (dark
blue/black to deep purple) for the entire app; glassmorphism on KpiCard,
charts, and insights panels (bg-white/5, border-white/10, backdrop-blur-md);
subtle glowing drop shadows on KPI numbers and chart headers; region filter
buttons as sleek glowing toggles; a subtle background grid pattern; and a wider
layout (max-w-[1600px]) so charts have room to breathe.
```

## 14. Animations

```
Install framer-motion. Wrap KpiCards in motion divs so they fade in and slide
up sequentially on load. Add smooth animations when data updates on region
change (numbers count up, charts fade/scale). For the 3D bars, add a spring
animation growing them from 0 to full height when data changes
(@react-spring/three), staggered into a left-to-right cascade. Add a subtle
glowing pulse to the chat widget button. Final check: npx tsc --noEmit with
zero errors, mobile view still responsive at 390px.
```

> ⚠️ Animation gotcha: in a `useCountUp`-style effect, don't store "previous
> value" in a ref during the effect — StrictMode's double-invoke kills the
> animation. Track the latest *displayed* value and animate from there.

## 15. Immersive 3D background

```
Create Background3D.tsx: a full-screen R3F canvas (fixed inset-0, z-index -1,
pointer-events-none) with a slowly rotating starfield/Sparkles, an undulating
wireframe plane (MeshDistortMaterial), and mouse parallax (camera shifts
slightly with the cursor — track via a window listener since
pointer-events-none blocks canvas events). Very subtle colors (deep blues,
purples, dark cyan). Add it to app/layout.tsx; keep the dashboard UI
semi-transparent (bg-white/5 + backdrop-blur) so the background shows through
but text stays readable.
```

## 16. If something looks unchanged (debugging prompt)

```
I can't see any visible difference after the last prompt.
```

> Surfaces stale hot-reloaded tabs (hard-refresh with Cmd+Shift+R),
> StrictMode animation bugs, and too-subtle timings.

## 17. README + prepare for GitHub/Vercel

```
Create a README.md so this project can be checked into GitHub and deployed on
Vercel. Include: features list, tech stack, prerequisites (Node 24+), getting
started (install, env setup, migrate, seed, dev), an environment variables
table, demo credentials, useful commands, project structure, and a Vercel
deployment section. Also create a .env.example template covering DATABASE_URL,
AUTH_SECRET, and MOONSHOT_API_KEY — .env* is gitignored by default, so add
"!.env.example" to .gitignore so the template gets committed.
```

## 18. Vercel deploy — build-time SQLite (read-only demo)

```
Configure the project for a read-only demo deploy on Vercel with SQLite built
at build time: change the package.json build script to "prisma generate &&
prisma migrate deploy && npx prisma db seed && next build", add
"engines": { "node": "24.x" }, and add outputFileTracingIncludes with
"/api/**": ["./prisma/dev.db"] in next.config.ts so the seeded database ships
inside the API serverless bundles. Run the production build locally to verify
the full chain works.
```

> ⚠️ The tracing include is the step everyone forgets — without it the API
> functions deploy without dev.db and return 500s. Fallback if that happens:
> remove `/prisma/dev.db*` from .gitignore and commit the seeded file.
> Data resets on every deploy; for real persistence switch to Neon/Vercel
> Postgres or Turso (see README's deployment section).
>
> Vercel env vars to set: `AUTH_SECRET`, `DATABASE_URL="file:./dev.db"`,
> and optionally `MOONSHOT_API_KEY`.

---

## Hard-won fixes baked into this build

- Pin `prisma@6`; `prisma@latest` (8.x RC) has a different init/CLI flow without
  the classic SQLite path.
- `npm approve-scripts` + `npm rebuild` for Prisma engine scripts if the machine
  blocks them.
- No `export const dynamic = "force-dynamic"` — incompatible with
  `cacheComponents` in the Next 16 template (routes are dynamic by default).
- Seed runs as plain `node prisma/seed.ts` on Node 24 (native type stripping);
  `package.json#prisma.seed` works on Prisma 6 (deprecated in 7+).
- Keep the R3F Canvas mounted across data changes (`keepPreviousData` in the
  fetch hook) — unmounting it mid-render is the other half of the React 19 race.
- `three` pinned to `0.182.0` (0.183+ deprecates `THREE.Clock`, which fiber 9
  still constructs → console warning).
