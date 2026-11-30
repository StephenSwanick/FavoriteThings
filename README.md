# Favorite Things

Next.js app for collecting staff and teacher favorite treats, gifts, and notes for school communities. Authentication uses [Clerk](https://clerk.com); data is stored in MongoDB via Mongoose.

**GitHub:** This project should live at **github.com/StephenSwanick/FavoriteThings**. If you only see it on Cursor Origin, follow **[docs/GITHUB.md](docs/GITHUB.md)** to push and mirror (one-time).

## Getting started (3 steps)

1. **Configure environment** — Copy `.env.example` to `.env.local` and set `MONGODB_URI`, Clerk keys (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`), and `FT_ADMIN_EMAIL` (the first sign-in with this email receives all app roles).

2. **Seed demo data** — With MongoDB running, load the sample school and grade:

   ```bash
   npm run seed
   ```

3. **Run the app** — Start the development server on port 3847:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3847](http://localhost:3847), sign in, and visit the dashboard.

## Scripts

| Command        | Description                          |
| -------------- | ------------------------------------ |
| `npm run dev`  | Next.js dev server on port **3847**  |
| `npm run seed` | Create Oakwood school + third grade  |
| `npm run build`| Production build                     |