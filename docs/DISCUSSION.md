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

## Roles (full implementation)

Five role families. A single Clerk user can hold **one primary role per school** (e.g. coordinator at School A, parent-only at School B). **FT Admin** is platform-wide.

| Role | Who | Primary job |
|------|-----|-------------|
| **1. FT Admin** | You (platform operator) | Schools, abuse, platform Stripe/Reloadly, fees, support |
| **2. School Admin** | PTA president, principal designee | School setup, staff roster, coordinators, policies |
| **3. Grade Coordinator** | Room parent, grade lead | One or more **grades** — treats, pools, delivery run |
| **4. Parent (donor)** | Classroom families | View (gated), claim treats, pledge to pools |
| **5. Recipient** | Teacher, bus driver, aide, custodian, etc. | Own favorites profile; receives treats/gifts |

### Permission matrix (summary)

| Action | FT Admin | School Admin | Grade Coord | Parent | Recipient |
|--------|:--------:|:------------:|:-----------:|:------:|:---------:|
| Create/disable school | ✓ | — | — | — | — |
| Invite school admin | ✓ | — | — | — | — |
| School settings & branding | ✓ | ✓ | — | — | — |
| Invite coordinators | ✓ | ✓ | — | — | — |
| Manage school staff roster | ✓ | ✓ | view | — | — |
| Create/edit grade | ✓ | ✓ | — | — | — |
| Assign coordinator to grade | ✓ | ✓ | — | — | — |
| Manage teachers on grade roster | ✓ | ✓ | ✓ | — | — |
| Treat slots & delivery checklist | ✓ | ✓ | ✓ | claim | — |
| Create gift pool | ✓ | ✓ | ✓ | — | — |
| Pledge (pay) | — | — | — | ✓ | — |
| Edit own favorites | — | — | — | — | ✓ |
| View own pool pledges (surprise) | — | — | ✓ | own only | limited |
| Stripe Connect onboard | ✓ | optional | ✓ | — | — |

**Recipient** is not the same as “teacher user”: bus drivers and paras get the same **favorites profile** type; **recipient type** is a label (teacher, bus, office, etc.).

### Auth (Clerk) mapping

| Role | Clerk |
|------|--------|
| FT Admin | Allowlist your `clerkUserId` in platform config **or** Clerk `publicMetadata.ftRole: "admin"` |
| School Admin | **Clerk Organization** = school; org role `school_admin` |
| Grade Coordinator | Org role `coordinator` + Mongo **grade assignments** |
| Parent | Optional Clerk account; else guest + join code + email at checkout |
| Recipient | Clerk account required to **edit** favorites; profile can exist before claim |

Parents browsing treats may stay **unauthenticated** until pay or until school requires join code.

---

## Data to collect

### Platform (FT Admin only)

| Field | Notes |
|-------|--------|
| Default application fee % / min / cap | Platform monetization |
| Feature flags | Pools on/off per school, etc. |
| Support contact | Shown to school admins |

### School

| Field | Required | Notes |
|-------|:--------:|--------|
| `name` | ✓ | Display |
| `slug` | ✓ | URL |
| `timezone` | ✓ | Treat deadlines, pool close |
| `logoUrl` | | Branding |
| `primaryColor` | | Optional theme |
| `joinCodePolicy` | | `open` \| `codeForParents` \| `inviteOnly` |
| `status` | ✓ | `active` \| `disabled` |
| Clerk `organizationId` | ✓ | When using orgs |

### School membership (School Admin / Coordinator links)

| Field | Notes |
|-------|--------|
| `schoolId` | |
| `clerkUserId` | |
| `role` | `school_admin` \| `coordinator` |
| `invitedBy` | Audit |
| `gradeIds[]` | Coordinators only: which grades they own |

### Grade (team)

| Field | Required | Notes |
|-------|:--------:|--------|
| `schoolId` | ✓ | |
| `name` | ✓ | e.g. “3rd Grade”, “K Team” |
| `slug` | ✓ | |
| `joinCode` | | Rotatable parent gate |
| `coordinatorClerkIds[]` | | One or more |
| `stripeConnectAccountId` | | Per-grade or inherit school—**TBD** |

### Recipient (staff profile — teachers, bus drivers, etc.)

| Field | Required | Notes |
|-------|:--------:|--------|
| `schoolId` | ✓ | |
| `recipientType` | ✓ | `teacher` \| `bus` \| `aide` \| `office` \| `other` |
| `displayName` | ✓ | |
| `clerkUserId` | | Set when they claim / register |
| `workEmail` | | School email |
| `giftEmail` | | Where eGifts go; default work email |
| `room` / `route` / `location` | | Teacher room, bus route number, etc. |
| **Favorites** | | |
| `coffee` | | |
| `sweetTreat` | | |
| `lunchSpot` | | |
| `favoriteStore` | | Gift cards |
| `favoriteColor` | | |
| `dietaryNotes` | ✓ | Safety |
| `doNotGift[]` | | Optional list |
| `wishlistUrl` | | Product links, not gift-card SKUs |
| `funFact` | | |
| `photoUrl` | | Optional |
| **Preferences** | | |
| `surpriseMode` | | Hide who pledged until close |
| `visibleOnPublicBoard` | | Recipient can opt out of public favorites |

**Grade assignment:** many-to-many — recipient ↔ `gradeIds[]` (specialists) or school-wide recipients (e.g. bus drivers) via `schoolWide: true`.

### Treat (per recipient, per week or event)

| Field | Notes |
|-------|--------|
| `gradeId` | |
| `recipientId` | |
| `weekOf` or `eventDate` | |
| `parentDisplayName` | Who claimed (parent) |
| `parentEmail` | Optional until payment |
| `description` | e.g. “2 dozen cookies, nut-free” |
| `status` | `open` \| `claimed` \| `delivered` |
| `deliveredAt` | Coordinator toggle |
| `notes` | Allergies reminder on slot |

### Gift pool

| Field | Notes |
|-------|--------|
| `schoolId`, `gradeId`, `recipientId` | |
| `title` | e.g. “Holiday thank-you — Ms. Lee” |
| `goalCents` | |
| `collectedCents` | From paid pledges |
| `deadline` | |
| `status` | `open` \| `funded` \| `closed` \| `gift_sent` |
| `preferredStore` | From favorites or override |
| `closedAt`, `giftSentAt` | |

### Pledge (parent donor)

| Field | Notes |
|-------|--------|
| `giftPoolId` | |
| `amountCents` | |
| `currency` | `USD` |
| `status` | `pending` \| `paid` \| `refunded` |
| `parentName` | Optional display |
| `parentEmail` | Receipt / chargeback |
| `clerkUserId` | If parent signed in |
| `stripePaymentIntentId` | |
| `showNameToRecipient` | Parent choice; default hidden |

### Parent (minimal donor record)

| Field | Notes |
|-------|--------|
| `clerkUserId` | Optional |
| `email` | Primary key for guests |
| `displayName` | Optional |
| `gradeIds[]` | Grades they’ve joined via code (audit only) |

No child names or student IDs in v1 unless school explicitly opts in (privacy).

---

## Open decisions

1. **Stripe Connect:** one account per **grade coordinator** vs per **school** (school admin owns).
2. **Bus drivers / school-wide recipients:** one pool per person vs “staff appreciation” multi-recipient event.
3. **School Admin vs Grade Coordinator:** can the same person hold both (yes, likely).
4. **FT Admin:** separate admin app URL vs hidden routes in main app.

## Repo

Discussion and decisions only until explicit build order.