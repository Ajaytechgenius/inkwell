# Inkwell

Multi-author publishing platform built with Next.js 16, Supabase, and TipTap. Authors draft and submit articles, admins approve submissions, and unique daily readers accrue $0.002 per view.

**Live demo:** https://inkwell-tifn.vercel.app

## Features

- Author and admin workflows backed by Postgres Row Level Security and server-side checks.
- TipTap v3 rich text editor (stored as JSON, sanitized to HTML on render) with shared extensions so external links automatically get `rel="sponsored nofollow"`.
- Anti-fraud view tracking (`app/api/track-view/route.ts` calling `track_article_view()` with the service-role key) using 24-hour IP deduplication.
- Public author pages (`/authors/[id]`), category pages (`/category/[slug]`), and title search (`?q=`).
- Media library (`/admin/media`) with direct browser uploads to Supabase Storage and deterministic generative cover art as a fallback.
- Capture-only newsletter signup banner, reading time estimates, GSAP entrance/scroll animations (respecting `prefers-reduced-motion`), and self-service account deletion (`/dashboard/delete-account`).

## Tech Stack

- **Framework:** Next.js `^16.2.6` (App Router, Server Actions, Server Components), React 19, TypeScript
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`, `@tailwindcss/typography`)
- **Backend:** Supabase (Postgres, Auth, Storage, Row Level Security)
- **Editor:** TipTap v3 (`^3.29.0`), `isomorphic-dompurify`
- **UI & Motion:** GSAP (`^3.12.7`), `lucide-react`

## Architecture

- `app/` — App Router routes, Server Components, Server Actions, and `app/api/track-view/route.ts`.
- `components/` — Shared UI components, cover art generator, newsletter banner, and GSAP wrappers.
- `lib/` — Shared TipTap extensions, author lookup helpers, cover art hashing, and utilities.
- `supabase/schema.sql` — Idempotent schema, RLS policies, triggers, and RPCs (`track_article_view`, `author_bylines`, `platform_stats`).
- `proxy.ts` — Route-level redirect layer (Next.js 16 proxy) for UX only; authorization is re-checked in Server Components, Server Actions, and Postgres RLS.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor (safe to re-run; all statements are idempotent).
3. Copy `.env.local.example` to `.env.local` and fill in your values:
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — public anon key
   - `SUPABASE_SERVICE_ROLE_KEY` — server-only secret key (never prefix with `NEXT_PUBLIC_`)
   - `NEXT_PUBLIC_SITE_URL` — `http://localhost:3000` locally, or your deployed origin in production
4. Run the dev server:
   ```bash
   npm run dev
   ```
5. Sign up at `/login`, then promote your account to admin in the Supabase SQL Editor:
   ```sql
   update public.users
   set role = 'admin'
   where email = 'you@example.com';
   ```

## Scripts

- `npm run dev` — start the development server
- `npm run build` — build for production
- `npm run start` — run the production build
- `npm run lint` — run ESLint

## Deployment (Vercel)

1. Import this repository in Vercel (Next.js preset is auto-detected).
2. Add the four environment variables from `.env.local.example` under **Project Settings -> Environment Variables**, setting `NEXT_PUBLIC_SITE_URL` to your deployed domain.
3. In Supabase under **Authentication -> URL Configuration**, set **Site URL** and **Redirect URLs** to match your deployed domain.
4. Deploy.

## Notes

- Verify Supabase Storage bucket policies (`storage.objects` / `storage.buckets`) after setup to confirm non-admin users cannot delete another user's uploads.
- The `subscribers` table is write-only from the client (no public `SELECT` policy); export emails from the SQL Editor once connected to an email provider.
- Update the bracketed placeholders in `/privacy` and `/terms` (governing law, contact email) before launching publicly.
- Stripe payouts are not connected yet.
- If signup fails with `Cannot convert argument to a ByteString`, check **Site URL / Redirect URLs** in Supabase and your Vercel env vars for stray whitespace or non-ASCII characters.
