# Favorite Things — architecture

Multi-school app for teacher favorites, treat delivery, and (later) pooled gifts with Stripe Connect.

**Accounts you have:** GitHub, Vercel, Render, MongoDB Atlas, **Clerk**.  
**Later:** custom domain, Stripe Connect, Reloadly (or similar).

---

## Stack

| Layer | Service | Role |
|-------|---------|------|
| **App** | **Vercel** | Next.js (App Router): UI, Route Handlers, Server Actions |
| **Database** | **MongoDB Atlas** | Schools, grades, teachers, pools—**not** primary identity store |
| **Auth** | **Clerk** | Sign-in, sessions, teacher/coordinator accounts; orgs optional per school |
| **Source** | **GitHub** | Repo → Vercel deploys |
| **Jobs** | **Render** (phase 2) | Stripe webhooks, cron—when Vercel isn’t enough |
| **Payments** | **Stripe Connect** (phase 2) | Checkout + `application_fee` |

```text
  Parents (often guest)     Teachers / Coordinators
         │                            │
         │                            ▼
         │                    ┌───────────────┐
         └───────────────────►│ Vercel        │
                              │ Favorite Things│
                              └───────┬───────┘
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
             MongoDB Atlas      Clerk (auth)      Stripe (later)
             app data           userId, session
```

**Division of responsibility**

| Concern | Clerk | Mongo |
|---------|-------|-------|
| Password / OAuth / session | Yes | No |
| `clerkUserId` → teacher profile | User id only | Yes (`users`, `teachers`) |
| Favorites, treats, pools | No | Yes |
| School / grade tenancy | Optional **Organizations** | `schoolId` on every doc |

---

## Clerk — using your existing account

Yes. In the [Clerk Dashboard](https://dashboard.clerk.com), you do **not** need a new Clerk “account” (login). You add a **new Application** for Favorite Things inside the same workspace:

1. **Create application** → name it **Favorite Things** (separate from any other apps you run on Clerk).
2. Copy keys into Vercel / `.env`:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
3. **Paths** (Clerk → Paths): set sign-in/sign-up URLs to match Next routes (e.g. `/sign-in`, `/sign-up`).
4. **Social / email**: enable what teachers use (Google + email is typical).
5. **Roles** (pick one pattern):
   - **Simple (v1):** `publicMetadata.role` = `teacher` | `coordinator` after onboarding.
   - **Scaled:** **Clerk Organizations** = one org per `school`; org roles `admin` (coordinator), `member` (teacher).

Each Clerk **application** has its own user database. Users from another app in the same Clerk account **do not** automatically appear in Favorite Things unless you migrate or they sign up again (by design).

**Parents:** stay **unsigned** for browsing/treats in v1. For pledges later: Stripe Checkout email and/or Clerk sign-in only when paying—optional.

**Webhooks (recommended):** `user.created`, `user.updated` → sync `email` / name into Mongo `users` collection keyed by `clerkUserId`.

---

## Tenancy and security

- All Mongo queries scoped by `schoolId` (and `gradeId`).
- Unlisted schools: slug + optional `joinCode` for sensitive actions.
- **Teacher:** Clerk sign-in → link or create `teachers` doc → edit favorites.
- **Coordinator:** Clerk sign-in + `coordinator` role (metadata or org admin) → grade dashboard.
- **Parent:** no Clerk required in v1 for read/claim; pledge flow TBD with Stripe.

---

## Core collections (Mongoose / Mongo)

| Collection | Purpose |
|------------|---------|
| `schools` | `slug`, `name` |
| `grades` | `schoolId`, `slug`, `joinCode`, `coordinatorClerkId`, `stripeAccountId?` |
| `users` | `clerkUserId`, email, `role`, `schoolIds[]` |
| `teachers` | `gradeId`, `schoolId`, `clerkUserId?`, room, favorites, `giftEmail` |
| `treatSlots` | weekly treat per teacher |
| `giftPools` | goal, `collectedCents`, deadline, status |
| `pledges` | amounts, Stripe session ids |

Index examples: `{ schoolId: 1, slug: 1 }`, `{ clerkUserId: 1 }`, `{ gradeId: 1 }`.

---

## Build order (Mongo + Clerk from the start)

### Milestone 0 — Foundation

1. GitHub → Vercel; `MONGODB_URI` on Vercel.
2. **New Clerk application** “Favorite Things”; keys on Vercel.
3. **Mongoose** connection (`src/lib/db.ts`); no Prisma/SQLite.
4. `@clerk/nextjs` — `ClerkProvider`, middleware, sign-in/up pages.

### Milestone 1 — Product spine

1. Teacher: sign in with Clerk → `/teacher/profile` favorites form.
2. Coordinator: role in metadata → grade dashboard.
3. Public `/{schoolSlug}/{gradeSlug}` grade board (no Clerk).
4. Seed script for demo school.
5. Deploy on `*.vercel.app`.

### Milestone 2+

Stripe Connect, pools, Render webhooks if needed.

---

## Mobile (Apple + Android) — later, without rewriting the product

**Now:** The Next.js app is **mobile-first web** (coordinator checklist in the hallway, parents on phones). That is the right v1; no App Store yet.

**Later:** Native store apps should **reuse the same backend** (Mongo + Vercel API + Clerk + Stripe), not a second database or auth system.

### Recommended path: **Expo (React Native)** + shared API

| Piece | Web (now) | iOS / Android (later) |
|-------|-----------|------------------------|
| UI | Next.js pages | **Expo** app (`apps/mobile` in monorepo) |
| Auth | `@clerk/nextjs` | **`@clerk/clerk-expo`** (same Clerk application) |
| Data | Server Components + Route Handlers | **`fetch` to HTTPS API** on your domain |
| Payments | Stripe Checkout (web) | **Stripe Payment Sheet** + same Connect accounts |
| Push (optional) | — | Expo notifications for “treat tomorrow”, pool reminders |

**Why Expo over “wrap the website” (Capacitor):** Clerks, Stripe, and hallway offline-ish flows are smoother with native SDKs; still one TypeScript ecosystem.

**Architectural rule starting now:** Put business logic behind **stable JSON APIs** (`/api/...`) that mobile can call. Avoid “only Server Actions, no REST” for features mobile will need (grade board, favorites save, pool pledge, deliver toggle).

### Not recommended

- **Two separate backends** (Firebase + Mongo).
- **Flutter rewrite** (throws away Next.js investment).
- **Capacitor-only** as the long-term plan (OK as a shortcut, weak for Stripe Connect + deep links).

### Store / ops (when you ship native)

- Apple Developer + Google Play accounts.
- Clerk: add iOS/Android **redirect URLs** and bundle IDs in the Favorite Things application.
- Deep links: `favoritethings://` or universal links to a grade pool.

### Phasing

1. **Web on Vercel** — prove product (current).
2. **API hardening** — document endpoints mobile will use.
3. **Expo MVP** — teacher favorites edit + coordinator checklist (read/write via API).
4. **Expo + Stripe** — pooled pledge when web payments work.
5. **App Store / Play** — after TestFlight / internal testing with one pilot school.

---

## Local development

```bash
cp .env.example .env
# MONGODB_URI, Clerk keys, CLERK_WEBHOOK_SECRET (optional locally)
npm install
npm run dev -- -p 3847
npm run seed
```

---

## Env vars

See `.env.example`. Clerk + `MONGODB_URI` are required for a running app; Stripe later.

---

## Repo status

- **Data:** Mongoose + Mongo only (Prisma removed).
- **Auth:** Plan is **Clerk**; remove any leftover NextAuth packages when adding `@clerk/nextjs`.