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
| `MONGODB_URI` | **next** | Required for `/dashboard` (`connectDb()` throws if missing) |
| `FT_ADMIN_EMAIL` | **next** | Must match first sign-up email for `ft_admin` bootstrap in `user-sync.ts` |

Optional later: `NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `NEXT_PUBLIC_CLERK_SIGN_UP_URL` = `/sign-in`, `/sign-up` to keep auth on the Vercel hostname.

### Local

- `.env.local` optional until `npm run dev` on port **3847**; Vercel does not sync to the laptop automatically (`vercel env pull` if using CLI).

---

## Not done yet

- [ ] **Mongo:** Atlas cluster + `MONGODB_URI` (and `FT_ADMIN_EMAIL`) on Vercel **Production**; confirm `/dashboard` loads; optional `npm run seed`
- [ ] **Local dev:** `.env.local` when building on Windows; `npm install` / `npm run dev` (3847)
- [ ] **Build:** initial product **skeleton** (next phase after Mongo)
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

Progress: Vercel live at favorite-things-mu.vercel.app; Clerk login works (Development keys on Vercel Production env).

Next (in order):
1) Mongo — Atlas + MONGODB_URI + FT_ADMIN_EMAIL on Vercel; verify /dashboard; optional seed.
2) Initial product skeleton (explicit ask before large code changes).

Rules: No code unless I explicitly ask for implementation. Prefer step-by-step for Clerk, Vercel, Atlas.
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

*Updated 2026-11-30 — session 2 (Vercel + Clerk) appended.*