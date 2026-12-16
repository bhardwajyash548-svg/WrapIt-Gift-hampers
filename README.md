# WrapIt — Luxury Gift Hampers

A bespoke gift-hamper boutique: curated hampers, a 3D build-your-own studio, send-to-many checkout, AI gift messages and AI review summaries.

- **Live URL:** https://wrapit-gift-hampers.vercel.app
- **GitHub URL:** https://github.com/bhardwajyash548-svg/WrapIt-Gift-hampers

> On the live site the demo **user** account works as listed below; the **admin** password is different from the local default and is not published.

## Tech stack

**Database:** PostgreSQL (Neon / Supabase compatible; locally `prisma dev`), accessed through Prisma 7.


| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript (`strict`, `noUncheckedIndexedAccess`) |
| Styling | Tailwind CSS 4 (theme tokens in `src/app/globals.css`), Cormorant Garamond + Plus Jakarta Sans |
| Motion & 3D | Framer Motion (`MotionConfig reducedMotion="user"`), React Three Fiber + drei + three, CSS 2.5D fallback |
| Database | **PostgreSQL** (Neon / Supabase compatible) via **Prisma 7** (`@prisma/adapter-pg`) |
| Auth | NextAuth v4 Credentials, JWT in HTTP-only cookie, `role` (`USER`/`ADMIN`) stored in DB |
| AI | Server-only `/api/ai/*` → Google Gemini (`GEMINI_API_KEY`, model `gemini-3.5-flash` with automatic fallback to `gemini-flash-lite-latest`, overridable via `GEMINI_MODEL`) with JSON-schema output; deterministic local fallback when no key is set |
| Validation | zod schemas shared by forms and API routes (`src/lib/validation.ts`) |

## Getting started

Requires **Node ≥ 20.19** (Prisma 7). A project-local Node 22 is installed as a dev dependency, so `npm run …` scripts work even on an older global Node.

```bash
npm install
cp .env.example .env          # fill DATABASE_URL (+ DIRECT_URL), NEXTAUTH_SECRET, optional GEMINI_API_KEY
npm run db:deploy             # apply migrations (or `npm run db:migrate` in development)
npm run db:seed               # 17 hampers, 43 items, 3 boxes, users, sample reviews
npm run dev                   # http://localhost:3000
```

No Postgres handy? `npx prisma dev --name wrapit --detach` starts a local Prisma Postgres and prints a `DATABASE_URL`.

Quality gates: `npm run typecheck` (route typegen + `tsc`) and `npm run build`.

### Demo accounts (seeded)

| Role | Email | Password |
|---|---|---|
| ADMIN | `admin@wrapit.test` | `WrapItAdmin#2026` |
| USER | `user@wrapit.test` | `WrapItUser#2026` |

Override with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_USER_*` before seeding any public deployment. Four reviewer accounts are seeded with random, unpublished passwords.

**Test payments (simulated, no real money):** `4242 4242 4242 4242` succeeds; `4000 0000 0000 0002` is declined. Any future expiry, any 3-digit CVC.

## Core features

- **Roles & private pages.** Public: `/`, `/hampers`, `/hampers/[slug]`, `/build`, all of which work logged out and in incognito. `/cart`, `/checkout`, `/orders`, `/orders/[id]` and `/account` redirect to `/login`. `/admin/**` and `/api/admin/**` are ADMIN-only: logged-out visitors are redirected, a USER gets 403. Enforcement is layered: `src/proxy.ts` checks first, then every page and route re-checks against the DB (`requireUser` / `requireAdmin` / `apiAdmin`).
- **Order isolation.** Order queries always include `userId`. Another user's order ID returns 404.
- **Catalog.** DB-backed keyword search (name, tagline, description, category and included item names), plus category, occasion and price filters and sorting, all in the URL. Detail pages list the included items.
- **Build-your-own.** 1 box plus 3–6 distinct items, total = box price + Σ items. The rule lives in one place (`src/lib/rules.ts`) and is enforced in the UI and again in `POST /api/cart`. Client-sent prices are ignored.
- **Cart, checkout, orders.** Cart persisted in Postgres per user. Checkout is blocked when the cart is empty. Every recipient gets an address, a delivery date (tomorrow or later) and a gift message of at most 200 characters (`VARCHAR(200)` in the DB too). The simulated card gateway checks Luhn and expiry. Orders snapshot their line contents.
- **Admin portal.** Create and edit hampers (with their item lists), items and box types; view all orders and update their status. New hampers appear on the storefront immediately.

## Beyond the minimum

1. **3D studio** (`/build`): the R3F box changes material per box type (kraft, matte noir with clearcoat, linen). Items spring-drop into 6 slots with their product photo as a label. There's a hand-drawn gift card, three camera presets (3/4 Studio, Top-Down Flatlay, Gift Card Zoom), orbit controls, and an automatic CSS 2.5D fallback when WebGL is missing or crashes.
2. **Use my location:** browser geolocation plus BigDataCloud reverse geocoding fills city and pincode, with a clear message if permission is denied.
3. **AI gift message writer** (`POST /api/ai/gift-message`): occasion, relation and tone in; 3 options out, each re-validated to 200 characters or fewer; one-click apply. Rate-limited per user.
4. **Send to many:** up to 5 recipients per order. Total = recipients × (cart subtotal + delivery fee), recomputed on the server.
5. **Occasion reminders** on `/account`: save dates (yearly or one-off) and see upcoming ones with a countdown and a "Find a gift" link.
6. **Reviews & AI summary:** 1–5 star ratings (one per user per hamper, editable). Average and count appear on cards and detail pages. At 3 or more reviews, a "Customers say" summary (2–3 sentences + 3–4 tags) is generated in the background after a review or a stale page view, labelled **"AI-generated from customer reviews"**. Without an AI key a heuristic summary is shown and honestly labelled "Summarised from customer reviews".
7. Security hardening: security headers, open-redirect-safe `callbackUrl`, timing-safe login, self-registration can't set its own role, image URLs restricted to `images.unsplash.com`, zod everywhere.
8. Realistic photography throughout: every hamper, item and box uses real Unsplash product photos, served through a custom loader that resizes on Unsplash's CDN.

## QA checklist (Pass/Fail)

Verified with an automated curl suite against a production build plus seeded DB (56 checks), and by visual checks of the pages.

| # | Test | Expected | Result |
|---|---|---|---|
| 1 | Open `/`, `/hampers`, `/hampers/maison-noir-chocolate`, `/build` in a private window | 200, renders without login | ✅ Pass |
| 2 | Logged out → `/cart`, `/checkout`, `/orders`, `/account` | 307 → `/login?callbackUrl=…` | ✅ Pass |
| 3 | **Negative:** USER opens `/admin` or calls `/api/admin/hampers` | 403 (page and API) | ✅ Pass |
| 4 | **Negative:** User B opens User A's `/orders/<id>` | 404, order not listed for B | ✅ Pass |
| 5 | **Negative:** checkout with empty cart (page and `POST /api/checkout`) | Empty state shown, API 400 | ✅ Pass |
| 6 | **Negative:** custom hamper with 2 items, or 7 items, or a duplicate item | 400, button disabled in UI | ✅ Pass |
| 7 | Custom hamper with 3 items, client sends `price: 1` | 201, unit price = box + Σ items from DB | ✅ Pass |
| 8 | **Negative:** gift message of 201 characters (200 is accepted) | 400 with field error | ✅ Pass |
| 9 | Checkout to 2 recipients with test card | 201, total = 2 × (subtotal + fee), cart emptied, order in history | ✅ Pass |
| 10 | Admin creates a hamper | Appears in `/hampers` search and has its own detail page immediately | ✅ Pass |

Also checked: 6 recipients rejected, decline card returns 402, self-registration with `role: "ADMIN"` stays USER, duplicate admin slug returns 409, rating 6 rejected, gift writer returns 3 options of 200 characters or fewer, the summary appears at 3 reviews.

## Project structure

```
prisma/            schema.prisma, migrations/, seed.ts, catalog.ts (seed data)
src/proxy.ts       route protection (Next 16 "proxy", formerly middleware)
src/lib/           db, auth, guards, rules, validation, cart, ai, reviews, payment, …
src/app/           routes (storefront, account, orders, admin, api/*)
src/components/    UI (cart drawer, studio/3D, checkout, admin forms)
```

See `PLAN.md` for the build order and `CLAUDE.md` for project rules.

## Deploying (Vercel + Neon)

1. Create a Neon database. Set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct).
2. Set `NEXTAUTH_SECRET` (`openssl rand -base64 32`), `NEXTAUTH_URL` (your domain) and optionally `GEMINI_API_KEY` in Vercel project env.
3. Run `npm run db:deploy && npm run db:seed` once against the production DB.
4. Never commit `.env` (it is git-ignored, and only `.env.example` with empty values is tracked). Rotate any key that was ever pasted into a chat or log.

## Session logs

Claude Code session exports go in `logs/`. Before committing them, scrub secrets (`GEMINI_API_KEY`, `NEXTAUTH_SECRET`, `DATABASE_URL`, passwords).

## Known limitations

- The rate limiter is in-memory per instance. Use Redis/Upstash for multi-instance production.
- Payments are simulated by design.
- `npm audit` reports a ReDoS advisory in `effect`, a transitive dependency of the **Prisma CLI** (dev-time only, not shipped to the browser or runtime).
