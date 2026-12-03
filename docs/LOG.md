# Session log — Favorite Things

**Date:** 2026-11-30 (America/New_York)  
**GitHub:** `StephenSwanick/FavoriteThings` @ `main`  
**Local target (user):** `C:\Users\steph\Projects\FavoriteThings` (Windows, not WSL)

---

## What this project is

**Favorite Things** — multi-school web app for teacher/staff favorites, grade treat delivery, and (later) pooled gifts with Stripe Connect. Room-parent / grade-coordinator use case first.

**Product detail:** [DISCUSSION.md](./DISCUSSION.md)  
**Stack direction (when building):** Next.js on Vercel, MongoDB Atlas + Mongoose, Clerk, Stripe Connect later.

---

## Session summary (discussion → GitHub)

1. **Planning** — Competed with Faculty Faves / SignUpGenius; gap on coordinator delivery checklist and modern UX. Roles, Mongo tenancy, parent allowances, Clerk for teachers, light parent auth documented in `DISCUSSION.md`.

2. **Repo confusion** — Work lived on Cursor’s hosted git first; user wants **GitHub only** (`StephenSwanick/FavoriteThings`). GitHub initially had only the web UI “Initial commit” + README.

3. **Push failure** — Cloud agent could not `git push` until **GitHub device login** (`gh auth login` + user approval at github.com/login/device). Earlier approvals failed because the agent’s login session had already timed out.

4. **Resolved** — User completed device auth (code `68DA-EDCA`). Agent pushed `main` to GitHub (`b364978`): `docs/DISCUSSION.md`, updated `README.md`, rudimentary Next.js app on `main` (Clerk, Mongo models, dashboard — see repo tree).

5. **Clerk** — User created Clerk application **Favorite Things**. Needed **Instance → API keys** (`pk_test` / `sk_test`), not Developer → “Enable API keys.” `.env.local` not set on Windows yet.

6. **Local folder** — User created `C:\Users\steph\Projects\FavoriteThings` on Windows. Agent cannot write to user’s PC; user must `git clone` or `git pull` from GitHub (see handoff below).

---

## Repository state (after push)

| Item | Status |
|------|--------|
| `docs/DISCUSSION.md` | On GitHub — product/architecture record |
| `docs/LOG.md` | This file (session + handoff) |
| Next.js app on `main` | Present (`package.json`, `src/`, Clerk routes, APIs) |
| GitHub visibility | Public (user may want private later) |
| Cursor GitHub App | Grant **FavoriteThings** if agents report “repo not accessible” |

---

## Session 2 — Vercel + Clerk (2026-11-30, local)

### Done

- [x] Clone `main` into `C:\Users\steph\Projects\FavoriteThings` (GitHub = source of truth).
- [x] Vercel project **favorite-things** from GitHub; production URL **`https://favorite-things-mu.vercel.app`** (Vercel-assigned `*-mu` suffix; no custom domain).
- [x] Clerk app **Favorite Things**; Vercel ↔ Clerk integration connected.
- [x] Sign-in / sign-up working on deployed site (user accounts created).

### Clerk + domain (decisions for later agents)

| Topic | What we learned |
|--------|------------------|
| **Clerk Production + `*.vercel.app`** | Production instance expects a **domain you own** (`accounts.yourdomain` + DNS). `favorite-things-mu.vercel.app` alone caused **`accounts.favorite-things-mu.vercel.app`** → connection errors. |
| **Ship on Vercel URL, $0** | Use Clerk **Development** API keys (`pk_test_` / `sk_test_`) on Vercel **Production** deployment env — not the same as “only test locally.” Hosted sign-up may use `*.accounts.dev` (e.g. `sharing-koi-….accounts.dev`) until Paths/env point auth at `/sign-in` and `/sign-up` on the app. |
| **Clerk Production later** | Custom domain on Vercel + Clerk Production DNS + `pk_live_` / `sk_live_` when ready to pay for / configure a real domain. |
| **Vercel env scopes** | Keys attached only to **Development** env do **not** apply to `*.vercel.app` traffic — must include **Production** (and Preview if needed). |

### Vercel env vars (target state)

| Variable | Production | Notes |
|----------|:----------:|--------|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✓ | Development (`pk_test_`) for current ship path |
| `CLERK_SECRET_KEY` | ✓ | Development (`sk_test_`) |
| `MONGODB_URI` | **next** (local ✓) | Cluster URI; app selects `dev` \| `prod` DB name |
| `FT_ADMIN_EMAIL` | **next** (local ✓) | Email match → FT Admin tab |

Clerk redirect URLs on local (2026-11-30): `NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `SIGN_UP_URL` = `/sign-in`, `/sign-up`; fallbacks → `/dashboard` (restart dev after `.env.local` change).

### Local

- `.env.local` optional until `npm run dev` on port **3847**; Vercel does not sync to the laptop automatically (`vercel env pull` if using CLI).

---

## Session 3 — Roles, Mongo tenancy, School Admin design (2026-11-30, local)

### Done

- [x] Mongo **Favorite1** cluster; app uses **`dev`** DB with `pk_test_` (not legacy `favorite-things` DB in Compass).
- [x] **`admin.roles`** catalog document; **`users.schoolAccess[]`** for school-scoped role flags.
- [x] **FT Admin** dashboard: collapsible create school, assign School Admin, list schools (`FT_ADMIN_EMAIL`).
- [x] **School Admin** tab when `school_admin: true` on user for a school (verified in Compass).
- [x] Mongoose **model re-register in dev** so `schoolAccess` persists (was silently dropped on old cached schema).
- [x] **School Admin v1 scope** documented in `DISCUSSION.md` (staff, favorites template, coordinators, grades, settings).
- [x] Clerk **fallback redirect → `/dashboard`** (env + sign-in/up pages); signed-in users skip `/` and auth pages.

### Verify / minor

- [ ] User to confirm sign-in loop fixed after dev restart (was landing on `/` before manual `/dashboard`).
- [ ] Trim `MONGODB_URI` path to cluster-only on Vercel + `.env.local` (optional hygiene).

### Next build (explicit ask)

1. **Grades** CRUD (School Admin)  
2. **Recipients** (staff roster) + claim invite  
3. **Coordinator** assign (School Admin, school implicit)  
4. **Recipient** favorites form (render merged template)  
5. `git push origin main` + Vercel env: `MONGODB_URI`, `FT_ADMIN_EMAIL`, Clerk redirect vars

---

## Session 4 — Favorites templates (2026-11-30, local)

### Done

- [x] **Platform catalog:** `admin` doc `_id: "favoriteFields"`; FT Admin UI to add/deprecate fields.
- [x] **Field types** including `single_select_with_other` (Other → free text).
- [x] **School template:** `schools.favoritesTemplate` — enable platform fields, overrides, school `custom.*` fields (e.g. Cannon `custom.season`).
- [x] APIs: `/api/admin/favorite-fields`, `/api/school/favorites-template`.
- [x] Fixes: parse `select.options` on save; `markModified` + `school.save()` for reliable Mongo writes; Remove custom field saves immediately.

### Next session

- [ ] Push prior + this commit to GitHub / Vercel if not already done  
- [ ] Grades → recipients → coordinator assign → recipient form

---

## Session 5 — Grades template + dual roster design (2026-12-02, local)

### Done

- [x] **Platform grades:** `admin` doc `_id: "gradeLevels"` (PK, K, 1–12); FT Admin catalog panel.
- [x] **School template:** `schools.gradesTemplate` — same pattern as favorites (no `grades` collection).
- [x] APIs: `/api/admin/grade-levels`, `/api/school/grades-template`.
- [x] **`DISCUSSION.md`:** dual roster (`schoolRoster` / `userProfile`), linking, birthday fields, school-facing `favoriteAnswers`.

### Next build

- [x] **`schoolRoster` CRUD** — completed Session 6

---

## Session 6 — School roster + import (2026-12-02, local)

### Done

- [x] **`schools.schoolRoster[]`** — embedded on school (not separate collection); CRUD, soft deactivate.
- [x] School Admin UI: roster above templates; compact list; **All** label for `schoolWide`.
- [x] Bulk import: **`.csv` and `.xlsx`** (SheetJS); file picker + preview; dry-run check.
- [x] Import helpers: custom grade **labels** → keys (`Admin` → `custom.admin`); recipient type aliases.
- [x] Dashboard polish: roles in header **(i)** tooltip; smaller typography (prior commit in branch).
- [x] Verified Cannon import (7 roster rows) in dev.

### Next build

- [x] **`schoolCoordinators`** manual CRUD — Session 7

---

## Session 7 — Grade coordinators list (2026-12-02, local)

### Done

- [x] **`schools.schoolCoordinators[]`** — embedded on school; `firstName`, `lastName`, `workEmail`, `gradeCatalogKeys`, link placeholders.
- [x] APIs: `GET/POST /api/school/school-coordinators`, `PATCH/DELETE …/[id]` (School Admin auth).
- [x] School Admin **Grade coordinators** panel (after staff roster).
- [x] **`DISCUSSION.md`** — school-side coordinator list → `users.schoolAccess` when linked.

### Next build

- [x] Coordinator workspace pill, grant login, roster enforcement — Session 8

---

## Session 8 — Coordinator role, grant login, sync enforcement (2026-12-02, local)

### Done

- [x] **`schoolCoordinators`** CRUD (embedded on school) + School Admin UI; sections **collapsed by default** (`CollapsibleSection`).
- [x] **Coordinator** dashboard tab when `schoolAccess.roles.coordinator`.
- [x] **Grant coordinator login** — pick from school coordinator list (not global user DB); `POST /api/users/coordinator`; School Admin + Coordinator (+ FT Admin email bypass).
- [x] Roster link states: **invited** / **linked** on grant; server requires roster row for non–FT Admin.
- [x] **`reconcileCoordinatorRolesFromSchoolRosters`** on every `syncUserFromClerk` — pills follow roster; `coordinator` toggled off if not on active list.
- [x] **`DISCUSSION.md`** — dual roster, coordinator alignment, `users` vs `schoolCoordinators`.

### Next build

- [x] School Admin + coordinator role merge, UI polish — Session 9

---

## Session 9 — Coordinator list UX and role merge (2026-12-03, local)

### Done

- [x] **Single Grade coordinators list** — Add / Edit / Remove; per-row **Enable login** (no separate grant section).
- [x] **schoolAccess** dedupe per school; reconcile preserves **school_admin**; normalize Mongoose role flags.
- [x] **FT Admin** bypass on school-scoped coordinator APIs when `schoolId` set.
- [x] List UI: name + email rows; roster/login/grades in **Edit** (linked rows editable except work email).

### Next build

- [x] Coordinator treat checklists (`schoolTasks`) — Session 10
- [ ] Recipient reconcile from `schoolRoster`
- [ ] Bulk wizard: grade / recipient-type filters; dedupe active monthly tasks

---

## Session 10 — Coordinator tasks + bulk Birthday Treat (2026-12-02, local)

### Done

- [x] **`admin.taskTemplates`** — catalog doc; FT Admin panel; `birthday_treat` default.
- [x] **`schools.schoolTasks[]`** — embedded tasks; subtasks per roster row; member peers can manage.
- [x] APIs: `/api/school/school-tasks` (+ `[id]`, **`/bulk`**), `/api/school/task-templates`, `/api/admin/task-templates`, `/api/school/coordinator-staff-roster`.
- [x] **Coordinator:** staff roster panel (grade scope, filters, select-all below list), Tasks panel (create from selection), **Bulk create by birth month** modal + preview (`dryRun`).
- [x] **School Admin:** read-only tasks (`view=school_admin`); roster **`schoolWide` removed** — `gradeCatalogKeys` only.
- [x] **`syncUserFromClerk`** — retry on Mongoose `VersionError` (parallel authed requests).
- [x] **`DISCUSSION.md`** — coordinator tasks + bulk rules documented.
- [x] **Vercel build** — TypeScript fixes (`SchoolAdminSchoolRosterPanel` null-safe `readApiJson`; `school-task-bulk-by-month` `RosterSubdoc`); prod deploy on `2b93b8d`.
- [x] **Coordinator UX** — task sections (Create bulk / In progress / Completed, collapsed by default); roster Excel import via row objects + `readApiJson`.
- [x] **School Admin roster** — **Edit** opens centered modal (no scroll-to-bottom form); **Add staff** stays inline.

### Next build

- [ ] Parent treat slots / claim flow (separate from checklist tasks)
- [ ] Bulk filters (5th-grade teachers only, etc.) in modal UI
- [ ] Vercel env + smoke prod `/dashboard` (ongoing)

---

## Not done yet

- [ ] **Vercel Production:** `MONGODB_URI`, `FT_ADMIN_EMAIL`, Clerk redirect env vars; smoke `/dashboard`
- [ ] Recipient reconcile from `schoolRoster` (coordinator path done)
- [ ] Stripe Connect, parent board, public grade board
- [ ] Clerk Production + custom domain (when user wants off `accounts.dev` / `pk_test` on prod URL)
- [ ] Open product decisions in `DISCUSSION.md` (Connect per coordinator vs school, etc.)

---

## Handoff — resume with a **local** Cursor agent

### 1. Get the repo on disk

PowerShell (Windows):

```powershell
cd C:\Users\steph\Projects
git clone https://github.com/StephenSwanick/FavoriteThings.git FavoriteThings
```

Or, if the folder already exists:

```powershell
cd C:\Users\steph\Projects\FavoriteThings
git pull origin main
```

### 2. Open in Cursor

**File → Open Folder** → `C:\Users\steph\Projects\FavoriteThings`

Start a **new agent** in that folder (local or connected to this GitHub repo).

### 3. Paste this to the local agent

```text
Read docs/LOG.md and docs/DISCUSSION.md first.

GitHub is source of truth: StephenSwanick/FavoriteThings, branch main.
Work only in this local folder. Do not mention other git hosts.

I am on Windows at C:\Users\steph\Projects\FavoriteThings.

Progress: Favorites + grades + school roster/coordinators + **coordinator task checklists** (incl. bulk Birthday Treat by month) in `dev`; Cannon School verified.

Next (in order):
1) Vercel env + smoke prod `/dashboard`.
2) Recipient favorites form; parent treat slots / claim flow.
3) Bulk task wizard: optional grade/type filters, dedupe warnings.

Rules: No large code unless explicitly requested. GitHub = source of truth.
```

### 4. Files to read first in the repo

1. `docs/LOG.md` (this file)  
2. `docs/DISCUSSION.md` (product)  
3. `README.md` (run instructions)  
4. `.env.example` (required env vars)

---

## User preferences (carry forward)

- **GitHub only** — no alternate git hosts in docs or workflow.
- **Favorite Things** branding (not GradeKind).
- **Do not write code** unless explicitly requested (after handoff, user may relax this for local build help).
- Avoid assuming **WSL**; user is on **Windows** (`C:\Users\steph\Projects`).

---

*Updated 2026-12-02 — session 10 (coordinator tasks, prod build, roster edit modal).*