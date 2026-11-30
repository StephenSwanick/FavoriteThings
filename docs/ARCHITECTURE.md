# GradeKind — architecture

Multi-school app for teacher favorites, treat delivery, and (later) pooled gifts with Stripe Connect.

**Accounts you have:** GitHub, Vercel, Render, MongoDB Atlas.  
**Later:** custom domain, Stripe Connect, Reloadly (or similar).

---

## Stack (recommended)

| Layer | Service | Role |
|-------|---------|------|
| **App** | **Vercel** | Next.js (App Router): UI, Route Handlers, Server Actions |
| **Database** | **MongoDB Atlas** | Multi-tenant data (`schoolId` on every document) |
| **Source** | **GitHub** | Repo; push → Vercel preview + production |
| **Jobs / webhooks** | **Render** (phase 2) | Stripe webhooks, pool-deadline cron, email retries—only when Vercel cron / short handlers aren’t enough |
| **Auth** | **Auth.js (NextAuth v5)** | Teacher + coordinator sessions; parent verified-email later |
| **Payments** | **Stripe Connect** (phase 2) | Checkout + `application_fee`; env vars on Vercel |

**Why not SQLite on Vercel:** serverless has no durable local disk; Atlas matches multi-school growth and what you already have.

**Why Vercel first, Render later:** Almost everything is request/response in v1. Add Render when you need a always-on webhook worker or long jobs.

```text
                    ┌─────────────┐
  Parents/Teachers  │   Vercel    │
  ─────────────────►│  Next.js    │
                    │  API/UI     │
                    └──────┬──────┘
                           │ MONGODB_URI
                    ┌──────▼──────┐
                    │ MongoDB     │
                    │ Atlas       │
                    └─────────────┘

        (phase 2)   ┌─────────────┐
  Stripe webhooks──►│ Render      │──► same Atlas
                    │ worker      │
                    └─────────────┘
```

---

## Tenancy and security

- Every query is scoped by `schoolId` (and `gradeId` where relevant).
- **Unlisted** schools: only people with slug + optional `joinCode` can pledge (when payments exist).
- **Teacher:** must register (school email magic link or Google) to edit favorites and gift-delivery email.
- **Parent:** no standing account in v1; **grade `joinCode`** for sensitive actions; verified email before pledge (phase 2).
- **Coordinator:** registered user + secret `coordinatorToken` for dashboard until full role UI.

---

## Core collections (Mongo)

| Collection | Purpose |
|------------|---------|
| `schools` | `slug`, `name`, settings |
| `grades` | `schoolId`, `slug`, `joinCode`, `coordinatorUserId`, `stripeAccountId?` |
| `users` | email, `role` (`teacher` \| `coordinator` \| `parent`), `schoolIds[]` |
| `teachers` | `gradeId`, `userId?`, `room`, favorites fields, `giftEmail` |
| `treatSlots` | weekly cookie/treat assignment per teacher |
| `giftPools` | goal, `collectedCents`, deadline, `teacherId`, `status` |
| `pledges` | `giftPoolId`, `amountCents`, `parentEmail?`, `stripeSessionId?`, `status` |

Indexes: `{ schoolId: 1, slug: 1 }`, `{ gradeId: 1 }`, `{ userId: 1 }`, `{ "teachers.token": 1 }` (if legacy token links used during migration).

---

## What to build first (order)

### Milestone 0 — Foundation (do this first)

1. **GitHub** — push repo; connect **Vercel** (root directory, `npm run build`).
2. **Atlas** — free cluster, database user, `MONGODB_URI` in Vercel env (and local `.env`).
3. **Replace Prisma/SQLite** with **Mongoose** (or Prisma `mongodb` provider)—single `db.ts` connection cached for serverless.
4. **Env contract** — document `MONGODB_URI`, `AUTH_SECRET`, `NEXTAUTH_URL` (Vercel URL until custom domain).

No Stripe, no domain, no Render.

### Milestone 1 — Product spine (first usable slice)

1. **Auth.js** — magic link email (dev: log link to console or use Resend later).
2. **Teacher flow** — register → claim/create teacher profile → favorites form + gift email.
3. **Grade board** — public `/{schoolSlug}/{gradeSlug}` (join code gate optional off in dev).
4. **Coordinator dashboard** — manage teachers, treat checklist (delivered toggle), create gift pool **stub** (no pay).
5. **Seed script** — one demo school + one real-shaped grade.
6. **Deploy** — verify on `*.vercel.app`.

### Milestone 2 — Money (when Stripe account exists)

1. Stripe Connect Express onboarding on grade/coordinator.
2. Checkout Session with `application_fee_amount`.
3. Webhook: `checkout.session.completed` → update `pledges` + `giftPools.collectedCents`.
4. Start on **Vercel Route Handler**; move to **Render** if you need retries/idempotency store.

### Milestone 3 — Fulfillment

1. Coordinator “Close pool” → manual mark sent.
2. Reloadly (or similar) one-shot eGift to `teacher.giftEmail`.

### Milestone 4 — Growth

1. Custom domain on Vercel.
2. Second school via seed/admin (growth policy TBD).
3. Parent verified-email gate on pledge.

---

## Local development

```bash
cp .env.example .env   # MONGODB_URI, AUTH_SECRET
npm install
npm run dev            # port 3847 (avoid 3000 collisions)
npm run seed           # once seed exists
```

---

## What we are *not* starting with

- Render (until webhooks/cron justify it)
- Stripe / Reloadly keys (stub UI only)
- Custom domain
- Full parent accounts
- PTA nonprofit Stripe

---

## Current repo note

The repo still has **Prisma + SQLite** from an early scaffold. **Milestone 0** removes that in favor of **MongoDB Atlas** before feature work.