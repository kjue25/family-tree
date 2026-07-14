-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query,
-- paste the whole file, Run. It creates the two tables, sets Phase 2 access
-- policies, and seeds the sample family.

-- ============ tables ============

create table people (
  id text primary key,
  name text not null,
  born date,
  died date,
  birthplace text,
  bio text,
  stories jsonb not null default '[]'::jsonb
);

create table relationships (
  id bigint generated always as identity primary key,
  a text not null references people (id) on delete cascade,
  b text not null references people (id) on delete cascade,
  type text not null check (type in ('parent', 'spouse'))
);

-- ============ row-level security ============
-- RLS on means: no access at all except what policies grant. The policies
-- below grant everything to everyone — fine for SAMPLE data, and it lets
-- Phase 2 work before login exists.
--
-- *** PHASE 3 REPLACES THESE with authenticated-only policies. ***
-- *** Do not enter real family data while these are in place.  ***

alter table people enable row level security;
alter table relationships enable row level security;

create policy "phase2_open_people" on people
  for all using (true) with check (true);

create policy "phase2_open_relationships" on relationships
  for all using (true) with check (true);

-- ============ sample family (mirrors src/data/family.js) ============

insert into people (id, name, born, died, birthplace, bio, stories) values
  ('rose', 'Rose Example', '1938-03-14', '2011-06-02', 'Fresno, CA',
   'Matriarch. Taught third grade for 31 years. Made the good dumplings.',
   '[{"title": "The dumpling incident", "text": "Every Lunar New Year, Rose insisted on making 200 dumplings by hand..."}]'::jsonb),
  ('walter', 'Walter Example', '1935-11-20', '2004-01-15', 'Sacramento, CA',
   'Rose''s husband. Postal worker, amateur radio operator, terrible whistler.',
   '[]'::jsonb),
  ('diane', 'Diane Example', '1962-07-08', null, 'Fresno, CA',
   'Rose and Walter''s daughter. Nurse. Keeper of the family recipes.',
   '[]'::jsonb),
  ('marcus', 'Marcus Example', '1960-02-27', null, 'Oakland, CA',
   'Diane''s husband. High school basketball coach.',
   '[]'::jsonb),
  ('sam', 'Sam Example', '1990-09-12', null, 'Los Angeles, CA',
   'Diane and Marcus''s first kid. Software engineer, which explains this website.',
   '[{"title": "Why this site exists", "text": "Sam started recording interviews with Grandma Rose in 2009..."}]'::jsonb),
  ('jess', 'Jess Example', '1994-04-30', null, 'Los Angeles, CA',
   'Diane and Marcus''s second kid. Marine biologist.',
   '[]'::jsonb);

insert into relationships (a, b, type) values
  ('rose', 'walter', 'spouse'),
  ('rose', 'diane', 'parent'),
  ('walter', 'diane', 'parent'),
  ('diane', 'marcus', 'spouse'),
  ('diane', 'sam', 'parent'),
  ('marcus', 'sam', 'parent'),
  ('diane', 'jess', 'parent'),
  ('marcus', 'jess', 'parent');
