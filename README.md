# Favorite Things

Product planning in [docs/DISCUSSION.md](docs/DISCUSSION.md).

**App shell:** Next.js, Clerk sign-in, empty `/dashboard`. MongoDB is provisioned (`favorite-things` DB in Atlas); no application code reads it yet.

## Local run

1. Copy `.env.example` → `.env.local` (Clerk keys required; `MONGODB_URI` optional until you add features).
2. `npm install` → `npm run dev` (port **3847**).

## Repo

[github.com/StephenSwanick/FavoriteThings](https://github.com/StephenSwanick/FavoriteThings)