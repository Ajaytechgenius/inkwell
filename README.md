# Inkwell — multi-author revenue-share blog

A Next.js 16 (App Router) + Supabase + TipTap blog where authors write, admins
approve, and every unique daily reader pays the author $0.002.

## Stack

- **Next.js 16** (App Router, Server Actions, Server Components)
- **Tailwind CSS v4** (CSS-first config, no `tailwind.config.js` needed)
- **Supabase** (Postgres, Auth, Row Level Security)
- **TipTap v3** (rich text, stored as JSON, rendered to sanitized HTML)

## Setup

1. `npm install`
2. Create a Supabase project, then in the SQL editor run `supabase/schema.sql`
   top to bottom.
3. Copy `.env.local.example` to `.env.local` and fill in your project's URL,
   anon key, and **service role key** (Project Settings → API). The service
   role key is server-only — it powers `/api/track-view` and must never be
   exposed to the browser.
4. `npm run dev`, sign up an account at `/login`, then promote yourself to
   admin from the Supabase SQL editor:
   ```sql
   update public.users set role = 'admin' where email = 'you@example.com';
   ```
   (Every new sign-up gets `role = 'author'` by default via the
   `handle_new_user` trigger — there's no client-facing way to self-assign
   admin, by design.)

## How the pieces fit together

- **`supabase/schema.sql`** — tables, RLS policies, and
  `track_article_view()`, the function that atomically checks the 24-hour
  window and credits the author's balance. It's revoked from `anon`/
  `authenticated`, so the only way to call it is through the API route below
  using the service-role key.
- **`app/api/track-view/route.ts`** — reads the caller's IP from request
  headers (never from the client body) and calls that function.
- **`lib/tiptap-extensions.ts`** — one shared extension set used by both the
  live editor and the public-page HTML renderer, so the `rel="sponsored
  nofollow"` rule on external links is computed from the href at render time
  rather than stored — there's no code path that can skip it.
- **`middleware.ts`** — redirects logged-out users for a smoother UX only.
  Next.js middleware has a real history of authorization-bypass CVEs (see the
  comment in that file), so every protected Server Component and Server
  Action independently re-checks `auth.getUser()` and role, and Postgres RLS
  is the actual backstop underneath all of it.

## Notes / intentional scope choices

- Authors can delete only their own **drafts**; once submitted, an admin has
  to send it back first. Easy to loosen if you want authors to retract
  pending submissions themselves.
- `users.email` duplicates `auth.users.email` because the `auth` schema isn't
  queryable from the client — this is the standard Supabase pattern for
  joining "who wrote this" into article queries.
- A `display_name` column would be a natural next addition if you don't want
  raw emails as bylines.
- Package versions above reflect what was current as of this writing —
  double-check with `npm view <package> version` before deploying, especially
  given how fast Tailwind v4 and Tiptap v3 are still moving.
