# Favorite Things

Multi-school app for teacher **favorite things**, **treat delivery**, and (later) **pooled gifts** with Stripe Connect.

**Stack:** Next.js on Vercel · MongoDB Atlas · Clerk · Mongoose

**Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

**Codebase:** https://cursor.com/codebase/sswanick/FavoriteThings (private)

## Your next steps (after creating the repo)

### 1. MongoDB Atlas

1. Create a free cluster and database user.
2. Network access: allow your IP (or `0.0.0.0/0` for Vercel).
3. Copy the connection string into `MONGODB_URI` (database name `favorite-things`).

### 2. Clerk

1. In your existing [Clerk dashboard](https://dashboard.clerk.com), create application **Favorite Things**.
2. Copy **Publishable** and **Secret** keys into `.env`.
3. Enable **Email** and/or **Google** for teacher sign-in.

### 3. Local run

```bash
cp .env.example .env
# fill MONGODB_URI, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY

npm install
npm run seed
npm run dev -- -p 3847
```

- Home: http://localhost:3847  
- Demo grade: http://localhost:3847/oakwood/third-grade  
- Health: http://localhost:3847/api/health  

### 4. Vercel

1. Import **sswanick/FavoriteThings** from Origin/GitHub.
2. Add the same env vars as `.env`.
3. Deploy; hit `/api/health` on the preview URL.

### 5. After deploy

- Point Clerk **allowed origins** at your `*.vercel.app` URL (and custom domain later).
- Coordinator dashboard + linking teachers to Clerk users (Milestone 1b).

### Mobile (iOS / Android) — later

Ship **responsive web first**. Native apps will likely be **Expo (React Native)** using the same Clerk app, Mongo data, and `/api/*` routes—see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#mobile-apple--android--later-without-rewriting-the-product).

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Dev server |
| `npm run seed` | Demo school `oakwood` / `third-grade` |
| `npm run build` | Production build (needs Clerk + Mongo env on Vercel) |