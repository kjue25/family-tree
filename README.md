# Family Tree

Private family archive: an interactive tree where each person links to a page
with their biography, photos, interview recordings, and stories.

**Status: Phase 2** — data lives in Supabase. Access policies are still open
(no login yet), so SAMPLE DATA ONLY until Phase 3 auth is in place.

## Setup

1. Create a free project at supabase.com (any name; note the database
   password somewhere safe, though the app doesn't use it directly).
2. Dashboard → SQL Editor → paste and run `supabase/schema.sql` (creates
   tables, Phase 2 policies, and the sample family).
3. Dashboard → Project Settings → API: copy the project URL and anon key.
4. `cp .env.example .env` and fill in the two values. `.env` is gitignored —
   it stays on your machine.
5. `npm install`, then `npm run dev`.

## Commands

- `npm install` — install dependencies (first run)
- `npm run dev` — local dev server
- `npm run build` / `npm run preview` — production build + check

## How it works

- `supabase/schema.sql` — the database: tables, access policies, sample seed
- `src/lib/supabase.js` — the client (config via `.env`)
- `src/App.jsx` — loads people + relationships on mount; all mutations write
  to Supabase first, then update local state
- `src/data/family.js` — reference copy of the data shape (no longer imported)
- `src/lib/graph.js` — pure graph logic: one-degree relatives, generation
  layout, conversion to React Flow nodes/edges
- `src/pages/TreePage.jsx` — the tree ([React Flow](https://reactflow.dev)),
  click a node to open that person
- `src/pages/PersonPage.jsx` — bio, relatives, stories; photo/audio sections
  are placeholders until Phase 4
- `src/pages/AddPersonPage.jsx` — add-person form (in-memory in Phase 1)
- `src/pages/EditPersonPage.jsx` — edit a person's fields and manage their
  connections (add/remove relationships); reached via Edit on a person page

## Roadmap

1. ~~Local prototype, sample data~~
2. ~~Supabase: `people` + `relationships` tables, app reads/writes the DB~~
   ← you are here
3. Auth: single shared login (one Supabase user, hardcoded email, password
   field only) + row-level security so the database enforces privacy
4. Media: private storage buckets for photos + interview audio, rendered via
   signed URLs
5. Editing polish: edit existing people, add stories via UI
6. Deploy: Vercel + `family.kyliejue.com` (CNAME in Squarespace), invite family

## Development notes
First project experimenting with Claude Code.