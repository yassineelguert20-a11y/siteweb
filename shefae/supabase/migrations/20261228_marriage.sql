-- "Which sign suits you for marriage?": one NEW table. Nothing that exists is changed.
begin;
create table public.marriage_matches (
  user_id  uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  sign     smallint not null check (sign between 0 and 11),   -- 0 Aries … 11 Pisces
  match    smallint not null check (match between 0 and 11),
  saved_at timestamptz not null default now()
);
alter table public.marriage_matches enable row level security;
revoke all on table public.marriage_matches from public, anon, authenticated, service_role;
grant select, insert, update on table public.marriage_matches to authenticated;
create policy "own match: read"   on public.marriage_matches for select to authenticated using ((select auth.uid()) = user_id);
create policy "own match: create" on public.marriage_matches for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own match: change" on public.marriage_matches for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
