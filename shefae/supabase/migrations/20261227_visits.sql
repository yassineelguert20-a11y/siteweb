-- Visitor counter for the owner's page: one row per visitor per day. `visitor` is a random number the browser makes anew
-- every day; nothing about the person is kept. Visitors can only add themselves through count_visit, and read nothing.
create table public.visits (
  day date not null,
  visitor uuid not null,
  primary key (day, visitor)
);
alter table public.visits enable row level security;
revoke all on table public.visits from anon, authenticated, service_role;

create function public.count_visit(p_visitor uuid) returns void language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'Africa/Casablanca')::date;
begin
  if p_visitor is null or exists (select 1 from public.reviewers where user_id = (select auth.uid())) then return; end if; -- the owner is not a visitor
  if (select count(*) from public.visits where day = today) >= 50000 then return; end if; -- a flood cannot fill the database
  insert into public.visits (day, visitor) values (today, p_visitor) on conflict do nothing;
end $$;
revoke all on function public.count_visit(uuid) from public;
grant execute on function public.count_visit(uuid) to anon, authenticated;

create function public.visit_days() returns table (day date, people bigint) language sql stable security definer set search_path = '' as $$
  select v.day, count(*) from public.visits v group by v.day order by v.day desc limit 400
$$;
revoke all on function public.visit_days() from public, anon, authenticated;
grant execute on function public.visit_days() to service_role;
