-- The owner reads and approves every AI-written reading before the customer can see it. Adds two private tables; no existing data changes.
begin;
-- Who may review readings. Rows are added by hand in Supabase only.
create table public.reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
-- A draft lives here and not in reading_requests, because a customer may read her own row there.
create table public.reading_drafts (
  order_id uuid primary key references public.reading_requests(order_id) on delete cascade,
  body text not null,
  updated_at timestamptz not null default now()
);
alter table public.reviewers enable row level security;
alter table public.reading_drafts enable row level security;
revoke all on table public.reviewers, public.reading_drafts from public, anon, authenticated;
grant select, insert, update, delete on table public.reviewers, public.reading_drafts to service_role;

-- As before, but a reading that already has a draft is never written again by itself.
create or replace function public.take_reading(p_order uuid) returns setof public.reading_requests language sql security invoker set search_path = '' as $$
  update public.reading_requests set status = 'in_progress', auto_tries = auto_tries + 1, auto_at = now()
  where order_id = p_order and automatic and status in ('pending', 'in_progress') and auto_tries < 3
    and (auto_at is null or auto_at < now() - interval '4 minutes')
    and not exists (select 1 from public.reading_drafts d where d.order_id = p_order)
  returning *;
$$;
commit;
