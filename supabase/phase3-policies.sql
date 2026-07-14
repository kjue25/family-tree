-- PHASE 3: replace the wide-open Phase 2 policies with family-only access.
-- Run once in Dashboard -> SQL Editor. After this, the anon key alone can
-- read NOTHING — a logged-in session is required for every row.
--
-- `to authenticated` scopes a policy to Postgres's built-in role for
-- logged-in Supabase users. (The equivalent long-hand condition would be
-- `using (auth.uid() is not null)`; the role form is cleaner.)
--
-- REMINDER (belt + suspenders): this only means "any logged-in user", so
-- also disable public signups in Dashboard -> Authentication -> Sign In/Up,
-- or anyone could create their own account and walk in.

drop policy "phase2_open_people" on people;
drop policy "phase2_open_relationships" on relationships;

create policy "family_only_people" on people
  for all to authenticated using (true) with check (true);

create policy "family_only_relationships" on relationships
  for all to authenticated using (true) with check (true);
