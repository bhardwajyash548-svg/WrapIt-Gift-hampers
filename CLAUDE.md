# CLAUDE.md — WrapIt project rules

WrapIt is a luxury gift-hamper store: Next.js App Router, TypeScript strict,
Tailwind, Prisma + PostgreSQL, NextAuth (Credentials), Framer Motion, React Three Fiber.
These rules are binding for every change.

## Commands
- `npm run dev` — dev server
- `npm run typecheck` — `tsc --noEmit` (must pass before every commit)
- `npm run build` — production build (must pass before every commit)
- `npm run db:migrate` / `npm run db:seed` / `npm run db:reset`

## Architecture
- `src/app/**` — routes. Server Components by default; add `"use client"` only for
  interactivity (forms, drawer, 3D studio, animations).
- `src/lib/**` — server-only modules (`db.ts`, `auth.ts`, `guards.ts`, `pricing.ts`,
  `validation.ts`, `ai.ts`). Import `server-only` in any module touching secrets or the DB.
- `src/components/**` — UI. Client components never import from `src/lib/db.ts`.
- Single Prisma client instance (`src/lib/db.ts`, globalThis-cached in dev).
- Business rules live in one place (`src/lib/rules.ts`) and are imported by both UI and API:
  `MIN_ITEMS = 3`, `MAX_ITEMS = 6`, `GIFT_MESSAGE_MAX = 200`, `MAX_RECIPIENTS = 5`.

## Security (non-negotiable)
1. **Never trust the client.** Every API route and server action re-validates input with zod.
2. **Prices are computed on the server from the DB.** Client-sent prices/totals are ignored.
3. **Auth on the server.** Middleware redirects for UX, but every protected page/route also
   calls `requireUser()` or `requireAdmin()`. Role is read from the DB-backed session token.
4. **Order isolation.** Order queries always filter by `userId` (unless admin route).
   A non-owned order returns 404 (not 403) so IDs are not confirmable.
5. **Admin**: `/admin/**` and `/api/admin/**` reject non-ADMIN with redirect/403.
6. **Secrets** only from `process.env` on the server. Never `NEXT_PUBLIC_` an API key.
   `.env` is git-ignored; `.env.example` holds names only.
7. Passwords hashed with bcrypt (cost ≥ 10). Never return `passwordHash` from any query.
8. AI output is untrusted: re-validate length (≤200 chars) and shape before returning.
9. No `dangerouslySetInnerHTML` with user or AI content.

## Validation rules (enforced in UI **and** API)
- Custom hamper: exactly 1 box type + 3–6 items, each item distinct (one per slot).
- Custom hamper total = box price + Σ item prices, computed server-side.
- Checkout blocked if cart is empty.
- Gift message: 0–200 chars (after trim). Reject > 200.
- Recipients: 1–5 per order; each requires name, phone, line1, city, pincode (6 digits), delivery date ≥ tomorrow.
- Review rating: integer 1–5; body 10–1000 chars; one review per user per hamper.
- Reminder: title 1–80 chars, valid date.

## Design rules — Quiet Luxury
- Palette tokens only (`alabaster`, `ivory`, `sand`, `espresso`, `gold`); no raw hex in components.
- Headings: Cormorant Garamond (`font-display`), light/regular weights, generous tracking on eyebrows.
- UI/body: Plus Jakarta Sans (`font-sans`). Prices always `tabular-nums`.
- Generous whitespace, hairline borders (`border-sand`), no heavy shadows, no bright colours,
  no emoji in UI, no cartoon/icon placeholders for products.
- Product imagery: real studio photography (Unsplash) via `next/image`, `object-cover`, warm tone.
- Motion: Framer Motion, ease `[0.22, 1, 0.36, 1]`, 400–800ms. Every animation must
  respect `prefers-reduced-motion` (`useReducedMotion` / `MotionConfig reducedMotion="user"`).
- 3D: R3F scene must have a CSS 2.5D fallback when WebGL is unavailable.
- Accessibility: semantic HTML, labelled inputs, visible focus rings (gold), AA contrast.

## Git hygiene
- Small commits per phase; `typecheck` and `build` green before committing.
- Never commit `.env`, `logs/` exports unscrubbed, or `node_modules`.
