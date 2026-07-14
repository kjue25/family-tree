# Family Tree

Private family archive: an interactive tree where each person links to a page
with their biography, photos, interview recordings, and stories.

**Status: Phase 4** — biographical data, photos, and interview recordings
all live in Supabase behind the shared family login. Files sit in a private
storage bucket and are served via short-lived signed URLs; RLS guards every
table and the bucket. Public signups are disabled.

## Setup

1. Create a free project at supabase.com (any name; note the database
   password somewhere safe, though the app doesn't use it directly).
2. Dashboard → SQL Editor → run, in order: `supabase/schema.sql` (tables +
   sample family), `supabase/phase3-policies.sql` (locks access to
   logged-in users), `supabase/phase4-media.sql` (media table + private
   storage bucket).
3. Dashboard → Authentication → Users → Add user: the shared family login
   (email + strong password, auto-confirm). Then Authentication →
   Sign In / Up: **disable "Allow new users to sign up."**
4. Dashboard → Project Settings → API: copy the project URL and
   publishable key.
5. `cp .env.example .env` and fill in all three values (URL, key, family
   login email). `.env` is gitignored — it stays on your machine.
6. `npm install`, then `npm run dev`. Enter the family password.

## Commands

- `npm install` — install dependencies (first run)
- `npm run dev` — local dev server
- `npm run build` / `npm run preview` — production build + check
- `npm test` — unit tests for the graph logic (Node's built-in runner)

## How it works

- `supabase/schema.sql` — the database: tables, sample seed (Phase 2 open
  policies, superseded by…)
- `supabase/phase3-policies.sql` — the lock: family-only RLS policies
- `supabase/phase4-media.sql` — media catalog table + private storage bucket
- `src/lib/useSignedUrls.js` — custom hook: storage paths → temporary
  viewable URLs
- `src/components/PhotoGallery.jsx` / `AudioList.jsx` — render a person's
  photos and interview recordings from signed URLs
- `src/lib/supabase.js` — the client (config via `.env`)
- `src/lib/useFamilyData.js` — THE data layer: every table/storage
  read + write lives in this hook (DB-first: state updates only after
  the write succeeds)
- `src/components/LoginGate.jsx` — the password screen (shared login;
  email from `.env`)
- `src/components/ConnectionsEditor.jsx` — relationships section of the
  edit page (list, remove, add)
- `src/App.jsx` — auth gate (UX only; RLS is the lock), page shell, routes
- `src/data/family.js` — reference copy of the data shape (no longer imported)
- `src/lib/graph.js` — pure graph logic: one-degree relatives, generation
  layout, conversion to React Flow nodes/edges
- `src/pages/TreePage.jsx` — the tree ([React Flow](https://reactflow.dev)),
  click a node to open that person
- `src/pages/PersonPage.jsx` — bio, relatives, stories; photo/audio sections
  are placeholders until Phase 4
- `src/pages/AddPersonPage.jsx` — add-person form
- `src/pages/EditPersonPage.jsx` — edit a person's fields and manage their
  connections (add/remove relationships); reached via Edit on a person page

## Roadmap

1. ~~Local prototype, sample data~~
2. ~~Supabase: `people` + `relationships` tables, app reads/writes the DB~~
3. ~~Auth: single shared login + row-level security so the database
   enforces privacy~~
4. ~~Media: private storage bucket for photos + interview audio, rendered
   via signed URLs; uploads/deletes on the Edit page~~
5. Editing polish: add/edit stories via the UI ← next up
6. ~~Deploy: Vercel + `family.kyliejue.com` (CNAME in Squarespace), invite
   family~~

## Deployment

Live at family.kyliejue.com via Vercel; every push to `main` deploys.

- Env vars (same three as `.env`) are set in Vercel → Settings →
  Environment Variables. Changing them requires a redeploy — VITE_ vars
  are baked in at build time.
- `vercel.json` rewrites all paths to index.html (SPA routing);
  `public/robots.txt` asks crawlers to skip the site entirely.
- DNS: CNAME record `family` → Vercel, managed in Squarespace.

## Development notes
First project experimenting with Claude Code.