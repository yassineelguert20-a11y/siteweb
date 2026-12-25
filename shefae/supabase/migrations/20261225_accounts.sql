-- SHE FAE accounts: adds four NEW tables. It does not change, empty or delete anything that exists.
-- If a table with one of these names already exists, the script stops and nothing at all is applied.
begin;

-- 1) Profile: name and (optional) birth details the visitor chooses to save.
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 100),
  birth_date   date check (birth_date >= '1900-01-01'),
  birth_time   time,
  time_unknown boolean not null default false,
  birth_place  text check (char_length(birth_place) <= 120)
);

-- 2) Private journal.
create table public.journal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prompt     text not null default '' check (char_length(prompt) <= 500),
  body       text not null check (char_length(btrim(body)) between 1 and 50000),
  written_at timestamptz not null default now()
);
create index journal_entries_user_written on public.journal_entries (user_id, written_at desc);

-- 3) Patreon membership result. Visitors can only read their own row.
--    Only a trusted server (service_role) may write it, after asking Patreon.
create table public.memberships (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  active      boolean not null default false,
  verified_at timestamptz not null default now(),
  expires_at  timestamptz not null
);

-- 4) Contact form. Visitors can only send. Read the messages in the Supabase dashboard.
create table public.messages (
  id         bigint generated always as identity primary key,
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  message    text not null check (char_length(btrim(message)) between 1 and 5000),
  created_at timestamptz not null default now()
);

-- Row Level Security
alter table public.profiles        enable row level security;
alter table public.journal_entries enable row level security;
alter table public.memberships     enable row level security;
alter table public.messages        enable row level security;

-- Explicit permissions. anon can do one thing only: send a message.
revoke all on table public.profiles, public.journal_entries, public.memberships, public.messages from public, anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
grant insert (name, message) on table public.messages to anon;
grant select, insert, update on table public.profiles to authenticated;
grant select, delete on table public.journal_entries to authenticated;
grant insert (id, prompt, body, written_at) on table public.journal_entries to authenticated;
grant update (body) on table public.journal_entries to authenticated;
grant select on table public.memberships to authenticated;
grant select, insert, update, delete on table public.memberships to service_role;

-- Policies: each person reaches only their own rows.
create policy "own profile: read"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile: create" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "own profile: change" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own journal: read"   on public.journal_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "own journal: write"  on public.journal_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own journal: change" on public.journal_entries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own journal: delete" on public.journal_entries for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own membership: read" on public.memberships for select to authenticated using ((select auth.uid()) = user_id);

create policy "visitors: send only" on public.messages for insert to anon with check (true);

commit;
