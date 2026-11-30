# GitHub as source of truth

**Favorite Things** was created on **Cursor Origin** (`sswanick/FavoriteThings`). It is **not** on GitHub until you complete the steps below.

Your GitHub account (from Cursor’s GitHub connection): **StephenSwanick**

Target repo: **https://github.com/StephenSwanick/FavoriteThings** (create it if missing)

---

## One-time fix (≈5 minutes)

### 1. Grant Cursor access to GitHub

If prompts fail with “repo not accessible”:

- Open https://github.com/apps/cursor/installations/new  
- Install or configure the Cursor GitHub App on **StephenSwanick**  
- Allow access to **FavoriteThings** (or all repos).

### 2. Create the empty GitHub repository

On https://github.com/new :

- Owner: **StephenSwanick**  
- Name: **FavoriteThings**  
- **Private**  
- **Do not** add README, .gitignore, or license (we already have history)

### 3. Push Origin’s `main` to GitHub (WSL)

```bash
# Clone from Origin (not github.com yet)
origin auth login
origin repo clone sswanick/FavoriteThings
cd FavoriteThings

git remote add github git@github.com:StephenSwanick/FavoriteThings.git
# or: https://github.com/StephenSwanick/FavoriteThings.git

gh auth login   # if needed
git push -u github main
```

### 2b. If GitHub already has an “Initial commit” (README only)

That is normal if you checked **Add a README** on github.com. The real app history lives on **Origin** (`a4f6345` and earlier). Push from WSL and **replace** the stub history:

```bash
origin auth login
origin repo clone sswanick/FavoriteThings
cd FavoriteThings

git remote add github git@github.com:StephenSwanick/FavoriteThings.git
git push -u github main --force-with-lease
```

`--force-with-lease` overwrites GitHub’s lone README commit with Origin’s full tree. You are not losing app code—only GitHub’s placeholder.

**Public vs private:** You can keep the repo public, but for a school/community app you may want **Settings → Change visibility → Private** after the push.

### 4. (Recommended) Mirror GitHub → Origin in Cursor

So future **`git push`** from cloud agents lands on **GitHub** and Origin stays in sync:

1. Open https://cursor.com/codebase  
2. **Sync from GitHub** → choose **StephenSwanick/FavoriteThings**  
3. Confirm. Origin becomes a **mirror**; GitHub is source of truth.

If you already have `sswanick/FavoriteThings` on Origin only, you may need to **detach** that Origin copy (Settings → Advanced) or use the synced mirror repo name Cursor assigns—follow the UI after sync.

### 5. Vercel

Import **StephenSwanick/FavoriteThings** from GitHub (not Origin).

---

## Remotes after setup

| Remote | URL | Use |
|--------|-----|-----|
| `github` | `github.com/StephenSwanick/FavoriteThings` | **Primary** — you + Vercel + CI |
| `origin` (mirrored) | `origin.cursor.com/...` | Cursor browse + agents; push goes to GitHub |

---

## Why the cloud agent wasn’t on GitHub

This agent only had credentials for **Origin** (`origin.cursor.com`). It cannot create or push to **github.com** without your GitHub app access and a one-time `git push` from your machine (or a mirrored repo configured in Codebase).