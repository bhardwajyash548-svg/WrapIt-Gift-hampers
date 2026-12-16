# WrapIt — Build Plan

Build order, written before any application code. Each phase ends with a
verification gate (`npm run typecheck` + `npm run build`, and DB checks where
relevant) and its own git commit.

## Phase 0 — Planning (this commit)
- [x] `PLAN.md` (this file) and `CLAUDE.md` (project rules)
- [x] `git init`, `.gitignore` that excludes `.env*`, commit docs before scaffolding

## Phase 1 — Scaffold & tooling ✅
- Next.js (App Router) + TypeScript `strict: true` + Tailwind CSS
- Fonts via `next/font/google`: Cormorant Garamond (display), Plus Jakarta Sans (UI)
- Tailwind theme tokens: alabaster `#FAF7F2`, ivory `#F3EDE4`, sand `#E2D7C7`,
  espresso `#1E1916`, gold `#B68D40`
- Install: prisma, @prisma/client, next-auth, bcryptjs, zod, framer-motion,
  three, @react-three/fiber, @react-three/drei
- `.env.example` with every variable documented (no real values)
- Gate: `typecheck` + `build`

## Phase 2 — Data model & seed ✅
- `prisma/schema.prisma`: User(role), Hamper, Item, HamperItem, BoxType,
  CartItem (+ CartItemComponent for custom builds), Order, OrderLine,
  OrderRecipient, Payment fields, Review, ReviewSummary, Reminder
- `prisma/seed.ts`: ≥15 hampers (each with fixed items), ≥30 items, ≥3 boxes,
  1 ADMIN + 1 USER, all with real Unsplash product photography
- Gate: `prisma validate`, `prisma generate`, `typecheck`; migrate + seed once DB URL is available

## Phase 3 — Auth & access control ✅
- NextAuth Credentials provider, JWT session in HTTP-only cookie, `role` read from DB
- `/register`, `/login`
- `middleware.ts`: redirect logged-out users from `/cart`, `/checkout`, `/orders/**`,
  `/account` → `/login?callbackUrl=…`; block non-admins from `/admin/**` and `/api/admin/**`
- Server-side helpers `requireUser()` / `requireAdmin()` re-check in every page and route
  (middleware is not the only guard)
- Gate: typecheck + build

## Phase 4 — Storefront catalog ✅
- Layout: header, cart drawer trigger, footer
- `/` editorial home (hero, featured hampers, occasions, build CTA)
- `/hampers` DB-backed list: keyword search, category / occasion / price filters (URL params)
- `/hampers/[slug]` detail: gallery, included items, rating, reviews, AI summary
- Gate: typecheck + build

## Phase 5 — Build-Your-Own Studio (`/build`) ✅
- Box picker + item grid, 3–6 item rule, live total = box + Σ items
- React Three Fiber scene: box swaps material/colour per box type, 6 slots,
  items drop in with spring animation, camera presets (3/4 Studio, Top-Down Flatlay,
  Gift Card Zoom)
- WebGL detection → CSS 2.5D perspective fallback; `prefers-reduced-motion` respected
- Server validation of the same rule in the cart API
- Gate: typecheck + build

## Phase 6 — Cart, checkout, payment, orders ✅
- DB cart per user, `/api/cart` (GET/POST/PATCH/DELETE), slide-over drawer + `/cart` page
- `/checkout`: up to 5 recipients (Send to Many), each with address, delivery date,
  gift message ≤200 chars; "Use my location" (geolocation + reverse geocoding)
- AI gift message writer (`POST /api/ai/gift-message`) → 3 options ≤200 chars, one-click apply
- Simulated payment step (test card, fake processing, no real charge)
- Server recomputes all prices from DB; empty cart blocked
- `/orders`, `/orders/[id]` with ownership check (404 for other users' orders)
- Gate: typecheck + build

## Phase 7 — Account & extras ✅
- `/account`: profile, occasion reminders CRUD, upcoming reminders list
- Reviews: logged-in users post 1–5 star rating + text; averages on cards/detail
- AI "Customers say" summary regenerated when a hamper has ≥3 reviews,
  labelled "AI-generated from customer reviews"; heuristic fallback when no AI key
- Gate: typecheck + build

## Phase 8 — Admin portal ✅
- `/admin` dashboard, `/admin/hampers`, `/admin/items`, `/admin/boxes` (create + edit),
  `/admin/orders` (all orders)
- `/api/admin/*` routes, all zod-validated and `requireAdmin()`-guarded
- New hampers appear on storefront immediately (`revalidatePath` / dynamic rendering)
- Gate: typecheck + build

## Phase 9 — Docs & QA ✅
- `README.md`: live URL, GitHub URL, stack, database, beyond-minimum features,
  seeded credentials, 8–10 item Pass/Fail QA checklist incl. negative cases
- Final `typecheck`, `lint`, `build`
- Reminder: run `/export` into `logs/` and scrub secrets

## Status (2026-12-16)
All phases complete. Verified against a local Prisma Postgres with a seeded DB: typecheck and build green,
56-check curl QA suite (access control, business rules, checkout maths, admin CRUD, AI fallbacks), visual check of key pages.
Deviations: Next 16 uses `src/proxy.ts` instead of `middleware.ts`; images use a custom Unsplash loader
(the Next optimizer timed out on cold Unsplash fetches).
