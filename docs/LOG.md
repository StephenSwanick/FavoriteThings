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

## Not done yet

- [ ] User: clone/pull repo into `C:\Users\steph\Projects\FavoriteThings`
- [ ] User: `.env.local` from `.env.example` (Clerk keys, `MONGODB_URI`, `FT_ADMIN_EMAIL`)
- [ ] User: optional `npm run seed`, `npm run dev` (port **3847**)
- [ ] Vercel import from GitHub
- [ ] Stripe Connect, parent board, public grade board, production Clerk keys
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

Next goals (ask me which one):
A) Help me finish .env.local (Clerk + Mongo + FT_ADMIN_EMAIL) and run npm run dev on port 3847.
B) Docs-only: refine DISCUSSION.md, no new code unless I ask.
C) Product slice for my wife’s grade (define smallest v1).

Rules: No code unless I explicitly ask for implementation. Prefer step-by-step instructions when I’m configuring external services (Clerk, Vercel, Atlas).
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

*End of log entry 2026-11-30.*