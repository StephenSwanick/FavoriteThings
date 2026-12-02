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

### Auth & roles (implemented direction, 2026-11-30)

| Piece | Where | Notes |
|-------|--------|--------|
| **Mongo database** | `dev` or `prod` on one cluster | Chosen from Clerk key: `pk_test_` → `dev`, `pk_live_` → `prod` (`getDataDbName()`). URI should **not** pin a legacy DB name in the path. |
| **Role catalog** | `admin` collection, document `_id: "roles"` | Master list: keys, labels, order, `scope` (`platform` \| `school`), `ftCanAssign`. Seeded on first use. |
| **FT Admin** | `FT_ADMIN_EMAIL` env (+ optional `users.platformRoles.ft_admin` mirror on sync) | API auth uses env, not client. FT Admin tab; create/delete schools; assign first School Admin per school. |
| **School-scoped roles** | `users.schoolAccess[]` | One element per school: `schoolId`, boolean `roles` map (`school_admin`, `coordinator`, `parent`, `recipient`), `status`, audit fields. **School context on assign:** FT Admin picks school; future School Admin assigns using **their** school only (no school picker). |
| **Signup** | Empty `schoolAccess` | No roles at account creation until invite/assign. |

Clerk Organizations per school remain **optional later**; Mongo `schoolAccess` is the source of truth for v1.

### Favorites template (implemented 2026-11-30)

Three layers:

| Layer | Mongo | Notes |
|-------|--------|--------|
| **Platform field library** | `dev.admin` → `_id: "favoriteFields"` | FT Admin CRUD; field types: `short_text`, `long_text`, `url`, `single_select`, `single_select_with_other`. Seeded defaults (coffee, dietary_notes, favorite_color + **other**, etc.). |
| **School template** | `schools.favoritesTemplate` | `enabledPlatformFieldKeys[]`, `overrides` (per-key label/required/help), `customFields[]` (keys must be `custom.*`). |
| **School-facing answers** | (later) on `schoolRoster` | Template defines the form; values are keyed by field `key` (same as platform / `custom.*`). |
| **Personal answers** | (later) on `users` (optional subdoc) | Off-school / personal lists when that product ships — **not** a separate `userProfile` collection. |

**`single_select_with_other`:** stored value shape `{ choice, otherText? }` when a favorites form exists; options list must include the `other` key (e.g. `other`) to unlock free-text.

### Grades template (implemented 2026-12-02)

Same pattern as favorites — **no separate `grades` collection**; school configuration lives on the school document.

| Layer | Mongo | Notes |
|-------|--------|--------|
| **Platform grade library** | `dev.admin` → `_id: "gradeLevels"` | PK, K, grades 1–12 (14 active keys). FT Admin read-only UI in v1. |
| **School template** | `schools.gradesTemplate` | `enabledPlatformGradeKeys[]`, `customGrades[]` (keys `custom.*`, e.g. bus drivers, admin). |
| **Usage** | `gradeCatalogKeys[]` on roster / coordinators | References catalog keys from the school’s effective template—not Mongo `ObjectId`s. |

APIs: `GET /api/admin/grade-levels`, `GET` / `PUT` `/api/school/grades-template`.

---

## Dual roster: `schoolRoster` and `users` (agreed 2026-12-02, updated 2026-12-03)

Two sides; they **may** link, and **need not**. **No separate `userProfile` collection** — Clerk identities live in **`users`** only.

| Side | Where it lives | Who owns it | Job |
|------|----------------|-------------|-----|
| **School roster** | `schools.schoolRoster[]` | School Admin | Everyone the school lists as a **potential recipient** (teachers, bus, office, …) — names, birthdays, grades, **school-facing** `favoriteAnswers`. Most rows stay **unlinked** until claim. |
| **Signed-in account** | **`users`** (1 doc per **`clerkUserId`**) | Platform / sync from Clerk | Login identity, **`schoolAccess[]`** (roles: parent, coordinator, recipient, …). Not the master staff list. |

**Product states:** (1) **roster only** — row on school, no Clerk link; (2) **Clerk user only** — `users` doc, no roster row (parent, coordinator, …); (3) **linked** — roster subdoc ↔ same person’s `users` record; (4) invited / pending link.

### Linking (schema intent)

On **`schoolRoster`** subdoc:

- `clerkUserId` — set when linked (canonical join to Clerk / `users`)
- `linkedUserId` — optional `users._id` (planned; code may still say `linkedProfileId` until refactor)
- `linkStatus` — `unlinked` \| `invited` \| `linked`

Resolve link by **`users.clerkUserId`**. Optional reverse lookup: find roster rows where `clerkUserId` matches (many schools → many roster subdocs).

**v1 shipped:** roster CRUD + import; all rows start **unlinked**. Invite / claim UI later.

### Who edits what when linked

| Data | School Admin | Linked Clerk user |
|------|:------------:|:-----------------:|
| Name, birthday, `recipientType`, `gradeCatalogKeys`, `status` | ✓ | — |
| `schoolRoster.favoriteAnswers` | ✓ while **unlinked** | ✓ **overwrite** when **linked** (school-facing favorites only) |
| Personal / off-school favorites (future) | — | optional on **`users`**, not on school board |

**School-facing favorites** stay on **`schoolRoster.favoriteAnswers`**. Parents and coordinators read the **school** doc, not `users`.

On **unlink:** clear `clerkUserId` / `linkedUserId` on the roster subdoc; **retain** roster data and **`users`** doc. School Admin may edit roster favorites again.

### `schoolRoster` fields — implemented 2026-12-02

**Storage:** `schools.schoolRoster[]` (embedded subdocs with their own `_id`).

**Required:** `firstName`, `lastName`, `birthMonth` (1–12), `birthDay` (1–31), `recipientType` (`teacher` \| `aide` \| `bus` \| `office` \| `other`; import aliases `admin`→`office`, `driver`→`bus`), placement: `gradeCatalogKeys[]` non-empty (validated against `schools.gradesTemplate`).

**Optional:** `birthYear`, `workEmail`, `giftEmail`, `locationLabel`, `favoriteAnswers` (enabled template keys only), `status` (`active` \| `inactive`). Link fields (`linkStatus`, `clerkUserId`, `linkedProfileId` / future `linkedUserId`) default **unlinked**.

**UI:** grade teams from the school’s grades template (toggle per team on add/edit).

**Bulk import (School Admin):** `.csv` or `.xlsx` (first sheet); dry-run **Check rows**; partial import with per-row errors. `gradeCatalogKeys` accepts catalog keys (`5`, `custom.admin`) or **custom grade labels** (e.g. `Admin` → `custom.admin`). Favorite columns = template field keys; select options **not** validated on import yet.

APIs: `GET/POST /api/school/school-roster`, `PATCH/DELETE …/[id]`, `POST …/import`.

Display name in UI: `firstName` + `lastName`.

### `schoolCoordinators` fields — implemented 2026-12-02

**Storage:** `schools.schoolCoordinators[]` (embedded subdocs with their own `_id`).

**Required:** `firstName`, `lastName`, `workEmail`, at least one `gradeCatalogKeys[]` entry (validated against `schools.gradesTemplate` — no school-wide coordinators in v1).

**Optional / link:** `status` (`active` \| `inactive`); `linkStatus`, `clerkUserId`, `linkedProfileId` (future `linkedUserId`) default **unlinked**. When linked, grant `coordinator: true` and matching `gradeCatalogKeys` on `users.schoolAccess` (not built yet).

**Coordinator pill / enforcement (agreed 2026-12-02):** Dashboard tabs read **`users.schoolAccess[].roles.coordinator`** only. **Authority** for that boolean: an **active** row on `schools.schoolCoordinators` for that school matching the user’s `clerkUserId` or `workEmail`. On every Clerk sync (`syncUserFromClerk`, i.e. sign-in and authenticated requests), reconcile: set `coordinator: true` for entitled schools, **`coordinator: false`** where the roster no longer qualifies; link roster rows. **School Admin** and other roles are **not** roster-driven (manual / FT assign). Same pattern planned for **recipient** ↔ `schoolRoster`. **Grant coordinator login** updates roster + may set access immediately; next sync is the source of truth if they drift.

APIs: `GET/POST /api/school/school-coordinators`, `PATCH/DELETE …/[id]`.

### Coordinator tasks (treat checklists) — implemented 2026-12-02

**Problem:** Grade coordinators need a **checklist per treat run** (who brings what), not a separate “slots” collection yet.

**Platform catalog:** `admin` collection, document `_id: "taskTemplates"` — template keys, titles, order, `active` \| `deprecated`. FT Admin UI seeds **Birthday Treat** (`birthday_treat`) on first read.

**School instances:** `schools.schoolTasks[]` (embedded). One task = one template/custom title + **`subtasks[]`** with one row per **`schoolRoster`** entry (`rosterEntryId`, label e.g. `March — Crewson, Cally`, `done`, audit). Status: `active` \| `complete` \| `archived`. **Members:** creator + optional invited linked coordinators (`memberClerkUserIds`); any member may toggle subtasks, archive, delete.

**Coordinator scope:** Staff visible when `gradeCatalogKeys` overlaps the coordinator’s keys (`users.schoolAccess[].gradeCatalogKeys` or linked `schoolCoordinators` row). Roster **no longer uses `schoolWide`** — placement is **`gradeCatalogKeys[]` only**.

**UI (coordinator):** Staff roster (filters, select-all below list) → **Create task (N)** opens Tasks panel; **Bulk create (by birth month)** modal. **School Admin:** read-only Tasks section (`view=school_admin`).

**Bulk by birth month (v1):** `POST /api/school/school-tasks/bulk` with `splitBy: "birth_month"`. Creates one task per calendar month that has **≥1** matching staff in scope (`Birthday Treat · March`, etc.). **Skip** months with zero matches; **skip** individuals with missing/invalid `birthMonth` (1–12) — count only, no error. Optional future: `filter.gradeCatalogKeys`, `filter.recipientTypes`. Preview via `dryRun: true`.

APIs: `GET/POST /api/school/school-tasks`, `PATCH/DELETE …/[id]`, `POST …/bulk`; `GET /api/school/task-templates`; `GET/POST /api/admin/task-templates`; `GET /api/school/coordinator-staff-roster`.

**Auth note:** `syncUserFromClerk` retries on Mongoose `VersionError` when parallel API calls update the same user doc.

### `users` (Clerk accounts — implemented)

Created/updated on Clerk sign-in (`syncUserFromClerk`): `clerkUserId`, `email`, mirrors, `schoolAccess[]`, optional `platformRoles.ft_admin`. **Parents and recipients** are role flags on `schoolAccess`; **coordinators** are listed on the school first (`schoolCoordinators`), then mirrored to `schoolAccess` when linked.

Future (optional): `users.personalFavorites` or similar for off-school gifting — only if product needs it; school treats still use **`schoolRoster`**.

---

## School Admin workspace (v1 design)

**Who:** PTA president, principal designee — owns **school configuration and master data**, not day-to-day treat runs (coordinator).

### Core responsibilities (agreed)

| # | Area | What School Admin does | Data / UI (conceptual) |
|---|------|------------------------|-------------------------|
| 1 | **School staff roster** | Create/manage **`schoolRoster`** rows; manual add, **CSV/Excel import**, deactivate. Assign **`gradeCatalogKeys`**. Optional pre-fill favorites; **link to `users`** via Clerk later. | `schools.schoolRoster[]` |
| 2 | **Favorites template** | Define **what** each recipient is asked to fill out: which fields, required vs optional, labels/help. Platform ships defaults; school toggles and light customization. **Recipients edit values**, not the schema. | Per-school template doc (v1: one school-wide template; v2: optional per `recipientType`) |
| 3 | **Coordinators** | Create/manage **`schoolCoordinators`** rows (name, work email, **`gradeCatalogKeys`**); manual add, edit, deactivate. **Link to `users`** via Clerk later → set `coordinator: true` + matching grades on `schoolAccess`. | `schools.schoolCoordinators[]` → `users.schoolAccess` when linked |
| 4 | **Grades / teams** | Enable platform grade keys (PK–12) plus school-only `custom.*` groups (bus, admin, etc.)—same pattern as favorites template. | `schools.gradesTemplate` + `admin.gradeLevels` |
| 5 | **School settings (light)** | Timezone (on school record), **join code policy** for parents (`open` \| `codeForParents` \| `inviteOnly`), branding later (`logoUrl`, `primaryColor`). | `schools` |
| 6 | **Parent access policy** | School-wide rules: code required vs open browse, email before pay (when Stripe exists). Coordinators run events inside these rules. | `joinCodePolicy` + flags |
| 7 | **Roster hygiene** | Bulk import (CSV/Excel v1), deactivate leavers; dedupe/CSV round-trip **later**. | `schools.schoolRoster[]` |

### Explicitly *not* School Admin (coordinator owns)

- Treat slots, delivery checklist, claim flow for parents  
- Gift pool create/close for a season  
- Per-grade parent email blasts  
- Stripe Connect onboarding (coordinator-first; school optional later)

### Dashboard tabs (target)

1. School settings  
2. Grades  
3. Staff (recipients)  
4. Favorites template  
5. Coordinators  

**FT Admin** still creates the **school** and assigns the **first** School Admin. Additional school admins (co-presidents) via same-school `school_admin: true` — likely School Admin or FT Admin in v1.

### Build order (when implementing)

**Done:** favorites template, grades template, **`schoolRoster`** on school doc (manual + bulk import, unlinked only), **`schoolCoordinators`** (manual add/edit/deactivate, unlinked only).

**Next:** link / claim for **`schoolCoordinators`** and **`schoolRoster`** ↔ `users` by `clerkUserId` (`coordinator` + `gradeCatalogKeys` on `schoolAccess`) → linked user edit of `schoolRoster.favoriteAnswers`.

**Import hardening (optional):** validate single-select favorites on import; warn when unknown grade keys are dropped.

### Open design choice

**One school-wide favorites template vs per `recipientType`** (e.g. bus: show route, hide room). v1: single template with fields optionally hidden by type; v2: type-specific templates.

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

### School membership (implemented: `users.schoolAccess`)

| Field | Notes |
|-------|--------|
| `schoolId` | One array entry per school for that user |
| `roles` | Booleans: `school_admin`, `coordinator`, `parent`, `recipient` (keys align with `admin.roles` catalog) |
| `status` | `active` \| `revoked` |
| `assignedBy` | Clerk user id of inviter |
| `assignedAt` | |
| `gradeCatalogKeys[]` (planned) | Coordinators: which grade teams they own (template keys). Legacy `gradeIds` on schema is deprecated—do not use for new features. |

Legacy / alternate: flat `schoolId` + `clerkUserId` + single `role` row in a separate `memberships` collection — deferred unless query scale requires it.

### Grade teams (configured, not a collection)

Grade “teams” are **keys** on `schools.gradesTemplate` plus labels from `admin.gradeLevels` / `customGrades`. Join codes, Stripe, and coordinator ownership attach to **keys** on membership and roster—not separate grade documents. (Legacy design doc fields like per-grade `joinCode` remain **TBD** on school or key-level config.)

### `schoolRoster` (staff — school-side)

See **Dual roster** above for linking rules. Legacy flat favorite columns (coffee, dietaryNotes, etc.) are **replaced** by template-keyed `favoriteAnswers` on the roster document.

**Grade assignment on roster:** `gradeCatalogKeys[]` required (e.g. `5`, `custom.admin`, `custom.bus_drivers`).

### Treat (per recipient, per week or event)

| Field | Notes |
|-------|--------|
| `gradeCatalogKey` | Template key for the treat context |
| `schoolRosterId` | |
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

## Implementation status (snapshot)

| Area | Status |
|------|--------|
| FT Admin: schools CRUD, assign School Admin | Shipped on `main` (local tested) |
| `admin.roles` catalog, `users.schoolAccess` | Shipped |
| FT Admin: platform favorite field catalog (`admin.favoriteFields`) | Shipped |
| FT Admin: task template catalog (`admin.taskTemplates`) | Shipped (Birthday Treat seeded) |
| School Admin: `schools.favoritesTemplate` (enable catalog + `custom.*`) | Shipped (local tested) |
| School Admin: grades, staff roster, coordinators | Shipped (local; Cannon verified) |
| School Admin: read-only coordinator tasks | Shipped |
| Coordinator: staff roster, tasks, bulk by birth month | Shipped (local tested) |
| Recipient favorites form (answers from template) | **Not built** |
| Treat slots / parent claim (per DISCUSSION “Treat” entity) | **Not built** — tasks cover coordinator checklist v1 |
| Clerk post-sign-in → `/dashboard` | Env + pages; verify on localhost |

## Repo

Product record in this file; handoff and session notes in `docs/LOG.md`.