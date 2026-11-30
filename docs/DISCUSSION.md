# Favorite Things — discussion record

Product and architecture decisions from planning (no implementation committed yet).

## Problem

- Grade coordinators (e.g. PTA room parents) run **teacher treats** (cookies) and **gift seasons** from spreadsheets.
- Teachers have **favorite things** lists; parents buy gifts from that.
- Existing tools (PTO Insider / Faculty Faves, SignUpGenius, ChalkStash, Room Parent Pro) split favorites vs sign-ups, often feel dated or school-wide heavy.

## Product name

**Favorite Things** (working title).

## Scope

Multi-school platform, not one grade only. First tenant can be one real school; data model must isolate **per school**.

### Core jobs

1. **Teacher favorites** — coffee, treats, stores, allergies, wishlist (products), gift email; **teachers register** and own their profile.
2. **Treat delivery** — coordinator checklist: who brings what, delivered in the hallway (phone-first).
3. **Pooled class gifts** (later) — one goal per teacher (e.g. $150); instant card pledges; **one** gift to teacher at close (not six separate cards).

### Parents

- **Light auth:** grade join code; verified email before paying when Stripe exists; full parent accounts optional later.

### Growth

- Unlisted schools (link-only); self-serve vs invite for school #2 **deferred**.

## Stack (agreed direction)

| Piece | Choice |
|-------|--------|
| Hosting | **Vercel** (Next.js when building) |
| Database | **MongoDB Atlas** + **Mongoose** |
| Auth | **Clerk** — new Application in your existing Clerk account |
| Jobs / webhooks | **Render** only when needed (Stripe webhooks, cron) |
| Payments (later) | **Stripe Connect Express** per coordinator (not PTA bank) |
| Gift delivery (later) | Manual or **Reloadly**-style API at pool close |

No Prisma/SQLite. No nonprofit Stripe path for pricing.

## Monetization

- Primary: **application fee** on each Connect pledge (e.g. 3% with min/cap); scale via many schools.
- **$5 pledges:** allowed in UX; economics poor (fixed ~$0.30 card fee); promote **$20+** and **pooled** amounts.
- **not** affiliate on gift cards (Amazon 0%); optional **wishlist product** affiliate later.
- Wholesale gift-card spread is thin on Amazon/Target; do not rely on it at PTA volume.

### Pool money flow

- Instant pledge → **coordinator Connect account** (parents’ money not on platform balance).
- Platform keeps **application fee** only.
- At close: coordinator buys one card or API sends one eGift to teacher email on profile.
- Parents need not register for browsing; Clerk/Stripe for coordinators and payers.

## Clerk

- Same Clerk **login**; new **Application** “Favorite Things” (separate user pool from other apps).
- Roles: `teacher` | `coordinator` (metadata v1); **Organizations** per school optional later.
- Mongo stores app data keyed by `clerkUserId`.

## Mobile (later)

- Ship **responsive web** first.
- Native **Apple + Android:** likely **Expo**, same Clerk app + Mongo + HTTPS APIs (not a second backend).
- Design APIs so mobile can call them when building.

## Competitive note

Faculty Faves has right fields, wrong product (printouts, membership vault). Wedge: live grade board + coordinator checklist + modern UX; spreads by grade link.

## Repo

Discussion and decisions only until explicit build order.