# Favorite Things — discussion record

Product and architecture decisions from planning. Implementation status lives on `main` in this repo.

## Problem

- Grade coordinators (e.g. PTA room parents) run **teacher treats** (cookies) and **gift seasons** from spreadsheets.
- Teachers have **favorite things** lists; parents buy gifts from that.
- Existing tools (PTO Insider / Faculty Faves, SignUpGenius, ChalkStash, Room Parent Pro) split favorites vs sign-ups, often feel dated or school-wide heavy.

## Product name

**Favorite Things** (working title).

## Vision

Build a **permanent network for gift-giving**, not a school-only app.

**Positioning:** **Group gift with a face** — favorites profiles, pooled pledges, one fulfillment moment at close. Tasteful group gifting, less awkward than Venmo cash for “we got you something.”

**Schools are go-to-market (distribution):** room parents and appreciation weeks onboard **parents, teachers, and coordinators in bulk** with a workflow they already run on spreadsheets. **Free management tools** (favorites, treat checklists, grade boards, pool setup) drive adoption and habit. **Revenue when money moves through us** — application fee on Connect pledges — not SaaS subscriptions on the free tier.

**Expansion:** Start with teachers and school staff; same engine for **any recipient** (coach, colleague, neighbor) with school fields as optional context, not core product logic. Recipient types already include bus, aide, office, `other`.

**Gift-card fulfillment (later):** At pool close, one eGift via manual buy or an aggregator API (e.g. Reloadly, Tremendous, Giftronaut). Direct Amazon Incentives / Target B2B APIs are possible at higher volume; wholesale spread is thin at PTA scale — do not rely on it.

**Float (collect, invest, pay later):** **Tabled.** Would require platform custody and money-transmitter posture; conflicts with **instant pledge → coordinator Connect account** below. Revisit only as a deliberate payments-company fork.

## Scope

Multi-school platform, not one grade only. First tenant can be one real school; data model must isolate **per school**; design pools and recipient profiles so **schoolId / gradeId can become optional** for non-school gifting later.

### Core jobs

1. **Recipient favorites** — coffee, treats, stores, allergies, wishlist (products), gift email; **recipients register** and own their profile (teachers first).
2. **Treat delivery** — coordinator checklist: who brings what, delivered in the hallway (phone-first).
3. **Pooled gifts** — **core product:** class (or group) chips in; recipient gets **one presented gift at close**, not twenty micro-cards or Venmo chaos. **100% honest** labeling at pledge time (see **Pooled gifting** below).

### Auth and accounts

- **Everyone has a Clerk account** for anything that matters: claim treat, pledge, organize pool, edit favorites. One identity across grades, schools, and later off-campus pools.
- **Low-friction sign-in:** OAuth (Google/Apple), magic link — not form-heavy “create an account.”
- **Browsing** may stay public or join-code gated per school policy; **pledge / claim / edit** require sign-in (retire guest checkout and optional parent accounts).
- **Grade access:** join codes and email invites still create **allowances**; authorization uses `clerkUserId` + allowances, not anonymous email at checkout.

### Growth

- Unlisted schools (link-only); self-serve vs invite for school #2 **deferred**.
- **Network effects:** same parent who pledged in 4th grade can run a birthday pool off-campus; coordinator invites → permanent users, not one-off guests.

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

- **Free:** Coordination and management (favorites, treats, boards, pool setup) to maximize users and network size.
- **Primary revenue:** **application fee** on each Connect pledge (e.g. 3% with min/cap); scale via GMV across schools and general gifting.
- **$5 pledges:** allowed in UX; economics poor (fixed ~$0.30 card fee); promote **$20+** and **pooled** amounts.
- **Not** affiliate on gift cards (Amazon 0%); optional **wishlist product** affiliate later.
- **Not now:** float on held balances — see **Vision**.

### Pool money flow

- Instant pledge → **coordinator Connect account** (contributors’ money not on platform balance).
- Platform keeps **application fee** only.
- At close: fulfill per **redemption intent** segments (Amazon vs flexible); see **Pooled gifting**.
- Contributors and coordinators use **Clerk**; pledging requires a signed-in account.

## Pooled gifting (core product)

**Thesis:** Donors contribute to a **named pool** for one recipient. At close, the recipient gets **one dignified fulfillment moment** (and optional group card messages) — not N separate gift codes and not opaque Venmo cash.

**Why one pool beats many small cards (recipient value):**

- One spendable balance vs many redemptions and forgotten codes.
- One social story (“your class did this”) vs transactional micro-gifts.
- Works with **surprise mode** — single reveal at close.

**Honesty rule:** Never show “you bought a $25 Amazon gift card” unless that pledge is **earmarked** and fulfilled as Amazon at close. No bait-and-switch to cash without disclosure on the pool page.

### Donor choice: Amazon vs flexible

At checkout, contributors pick **intent** (one extra tap):

| Intent | Donor-facing (example) | Fulfillment at close |
|--------|------------------------|----------------------|
| `amazon` | “Add $25 to **Ms. Lee’s Amazon gift**” | **Amazon eGift** for the **Amazon segment** total (pooled, usually one code) |
| `flexible` | “Add $25 to **Ms. Lee’s class gift** (her choice)” | **Choice card, prepaid Visa, or other allowed method** — recipient chooses how to use **flexible** funds |

**One `giftPool` per recipient**, two ledger segments:

- `amazonCollectedCents` — sum of paid pledges with `redemptionIntent: amazon`
- `flexibleCollectedCents` — sum of paid pledges with `redemptionIntent: flexible`

UI: dual progress (two thermometers or one bar with both totals). Treasurer exports include both columns.

**Defaults:** If `favoriteStore` is Amazon, pre-highlight Amazon lane; always show flexible (“or let her choose how to use it”).

**At close:**

1. Amazon segment → API or manual Amazon eGift to `giftEmail` for ≤ `amazonCollectedCents` (skip if zero).
2. Flexible segment → choice card / prepaid / approved method for `flexibleCollectedCents` (skip if zero).
3. Recipient gets **one summary**; may contain two line items.

**Do not:**

- Issue **per-donor** claim codes for the default pooled model.
- Allow Amazon segment to be **cashed out to bank** without pool-page policy that Amazon pledges are for Amazon spend (Amazon balance is not bank-withdrawable for recipients in the usual sense — “cash-like” lives in the **flexible** segment).

**“Cash out”** means prepaid Visa or bank payout via Connect/aggregator — **flexible bucket only**, with fees disclosed to recipient, not hidden from donors.

### Copy and receipts (v1)

**Pool page (before pay):** “Contributions are combined into a class gift for [Name]. **Amazon** gifts are sent as Amazon eGift cards. **Flexible** gifts are fulfilled at close so [Name] can choose how to use them (gift card options vary).”

**Checkout button labels** must match intent. **Receipt:** pool title, amount, intent (`amazon` | `flexible`), date, fees — not individual Amazon SKUs unless literally issued per pledge (avoid).

**Avoid:** Amazon-themed art on a generic pool without intent split; receipts that say “Amazon Gift Card” for flexible pledges.

### Fulfillment partners

Manual coordinator buy at close is OK for v0; target aggregator API (Reloadly, Tremendous, Giftronaut, etc.). Direct Amazon Incentives API at higher volume. Wholesale spread thin at PTA scale — revenue is **application fee on pledges**, not card margin.

### PTA wedge (free ops, paid pools)

Free: favorites, treats, boards, appreciation-week templates, print/QR, branding. PTAs advocate when room parents stop being the notification layer. **Do not** rebuild PTO Insider’s paid Canva vault in v1 — match **Faculty Faves–class** ops plus live coordination and pools.

### Build order (pools + honesty)

1. Favorites + branding + print/QR  
2. Treat checklist + grade activity feed (in-app; see below)  
3. Pooled gifts + `redemptionIntent` + Stripe Connect + treasurer export  
4. Optional SMS treat confirm; group card on pledge (later)

## Activity and notifications

**Not ParentSquare:** narrow, event-driven updates from claims, delivery, pool milestones — no free-form class chat.

**Grade-scoped feed:** e.g. “A family claimed cookies for Ms. Lee · Tuesday.” Subscribers = signed-in parents with allowance for that grade; public board may update without push.

**Channels:** In-app feed first; **email digest** (daily cap); optional **SMS** (Twilio-class pricing ~$0.01+/segment US — not free; default email, SMS opt-in). Inbound SMS for treat confirm (`YES` / session token) via Render webhook — see future schema `smsOptIn`, audit log, 10DLC.

**MVP:** Live timeline on board; “Follow this grade” → email when activity.

## Competitive landscape (summary)

| Competitor | They do | We do |
|------------|---------|--------|
| **Faculty Faves / PTO Insider** | Staff favorites, print, embed; paid vault & staff caps | Same favorites free + **live treats + pooled pay** |
| **SignUpGenius** | Sign-ups, payments, reminders | Favorites + **one pool / honest gift story** |
| **EZWishlist / giftYou** | Wishlists, no money | Money + coordination |
| **Collctiv / GroupTogether** | Group cash + cards | **Favorites + school tenancy + allowances + surprise** |

Give away **operations** PTAs feel daily; let PTO Insider keep **$10/mo Canva** unless we later partner.

## Clerk

- Same Clerk **login**; new **Application** “Favorite Things” (separate user pool from other apps).
- Roles: `teacher` | `coordinator` (metadata v1); **Organizations** per school optional later.
- Mongo stores app data keyed by `clerkUserId`.

## Mobile (later)

- Ship **responsive web** first.
- Native **Apple + Android:** likely **Expo**, same Clerk app + Mongo + HTTPS APIs (not a second backend).
- Design APIs so mobile can call them when building.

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
| Parent (contributor) | **Clerk account required** to claim treats or pledge; allowances gate grade/school visibility |
| Recipient | Clerk account required to **edit** favorites; profile can exist before recipient claims link |

Public or join-code **browsing** may stay unauthenticated per school policy; **claim / pledge / organize** require sign-in.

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
| `claimerClerkUserId` | Signed-in parent who claimed |
| `claimerDisplayName` | From Clerk / user profile |
| `description` | e.g. “2 dozen cookies, nut-free” |
| `status` | `open` \| `claimed` \| `delivered` |
| `deliveredAt` | Coordinator toggle |
| `notes` | Allergies reminder on slot |

### Gift pool

| Field | Notes |
|-------|--------|
| `schoolId`, `gradeId`, `recipientId` | `schoolId` / `gradeId` optional later for non-school pools |
| `title` | e.g. “Holiday thank-you — Ms. Lee” |
| `goalCents` | Optional display goal |
| `collectedCents` | Sum of paid pledges (all intents) |
| `amazonCollectedCents` | Paid pledges with `redemptionIntent: amazon` |
| `flexibleCollectedCents` | Paid pledges with `redemptionIntent: flexible` |
| `deadline` | |
| `status` | `open` \| `funded` \| `closed` \| `gift_sent` |
| `preferredStore` | From favorites; drives checkout default, not a promise per pledge |
| `poolDisclosureText` | Optional override; default Amazon/flexible language |
| `closedAt`, `giftSentAt` | |
| **Fulfillment records** | Per segment: `amazonFulfillment`, `flexibleFulfillment` (API ids, amounts, `sentAt`) |

### Pledge (contributor)

| Field | Notes |
|-------|--------|
| `giftPoolId` | |
| `amountCents` | |
| `redemptionIntent` | `amazon` \| `flexible` (required at checkout) |
| `currency` | `USD` |
| `status` | `pending` \| `paid` \| `refunded` |
| `clerkUserId` | ✓ Contributor (required) |
| `displayName` | Optional; default from Clerk |
| `email` | Receipt / chargeback (from Clerk) |
| `stripePaymentIntentId` | |
| `showNameToRecipient` | Parent choice; default hidden |
| `cardMessage` | Optional; group card (later) |

### Contributor (parent / donor record)

| Field | Notes |
|-------|--------|
| `clerkUserId` | ✓ Primary key |
| `email` | From Clerk |
| `displayName` | Optional |

No child names or student IDs in v1 unless school explicitly opts in (privacy). No long-term guest donors — merge legacy guest fields into Clerk-backed users at implementation time.

---

## Parents with kids in multiple grades

One parent identity (one email / one Clerk user) may belong to **several grades**, even at the **same school** (two kids → two grades). They should **not** see every grade in the district—only what they’re **invited** to.

### Model: allowed lists (Mongo), not Clerk JSON blobs

Use **first-class documents** (or one parent document with an embedded array) in Mongo. Do **not** rely on Clerk `publicMetadata` for the full allow list—it doesn’t scale and is awkward to query.

**Concept:** each parent has an **`allowances`** list: scoped grants `(school, grade) → what they may do`.

#### Option A — embedded on `Parent`

```json
{
  "email": "parent@example.com",
  "clerkUserId": "user_xxx",
  "allowances": [
    {
      "schoolId": "…",
      "gradeId": "…",
      "status": "active",
      "invitedBy": { "clerkUserId": "…", "role": "coordinator" },
      "invitedAt": "2026-11-30T…",
      "permissions": ["view_board", "claim_treat", "pledge"]
    },
    {
      "schoolId": "…",
      "gradeId": "…",
      "status": "active",
      "invitedBy": { "clerkUserId": "…", "role": "school_admin" },
      "permissions": ["view_board", "claim_treat", "pledge"]
    }
  ]
}
```

#### Option B — separate `GradeInvitation` / `ParentAllowance` collection (often cleaner)

One document per invite (easier indexes, revoke one grade without rewriting parent doc):

```json
{
  "email": "parent@example.com",
  "clerkUserId": "user_xxx",
  "schoolId": "…",
  "gradeId": "…",
  "status": "pending | active | revoked",
  "permissions": ["view_board", "claim_treat", "pledge"],
  "invitedByClerkId": "…",
  "invitedByRole": "school_admin | coordinator"
}
```

**Authorization check:** “Can this parent pledge on pool P?” → pool has `schoolId` + `gradeId`; parent must have **active** allowance for that pair with `pledge` in `permissions`.

### Who can invite

| Inviter | Scope |
|---------|--------|
| **School Admin** | Any grade in **their** school |
| **Grade Coordinator** | Only **their** grade(s) |
| **FT Admin** | Any (support) |

Invite by **email**; optional display name. Parent may already have Clerk from another grade—same user, new allowance row.

### Parent UX

- After sign-in: **“Your grades”** picker if `allowances.length > 1` (same school, two grades).
- Deep links: `/schools/{schoolSlug}/grades/{gradeSlug}` still work; middleware checks allowance, not just join code.
- **Join code** can remain a **bulk invite** path (enter code → creates `pending` allowance for that grade); school admin may disable codes and use email-only invites.

### What allowed lists are *not*

- Not a free-form JSON ACL for every API field—keep a **small fixed permission enum**.
- Not per-recipient unless needed later (`pledge` is per pool; pool already ties to one recipient).
- Not student roster data—invite is to **grade community**, not “child A in 3rd.”

### Cross-school

Same parent, two schools (e.g. move or divorced households): two allowance rows, different `schoolId`s. Clerk org membership may differ per school; **allowances** remain source of truth for parent visibility.

---

## Open decisions

1. **Stripe Connect:** one account per **grade coordinator** vs per **school** (school admin owns).
2. **Bus drivers / school-wide recipients:** one pool per person vs “staff appreciation” multi-recipient event.
3. **School Admin vs Grade Coordinator:** can the same person hold both (yes, likely).
4. **FT Admin:** separate admin app URL vs hidden routes in main app.
5. **Non-school pools:** `schoolId` / `gradeId` optional on gift pools; occasion templates and share links.
6. **Consumer branding:** how much school/PTA language vs generic “group gift” in checkout and post-school flows.
7. **Flexible fulfillment default:** choice card vs prepaid Visa vs coordinator manual — which v1 supports.
8. **Group card on pledge:** ship with pools or fast-follow.

## Repo

Discussion and decisions only until explicit build order.