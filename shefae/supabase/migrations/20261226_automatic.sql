-- Readings that are written automatically right after the details are sent. Adds columns only; nothing is switched on here.
begin;
alter table public.products add column automatic boolean not null default false;
grant select (automatic) on table public.products to anon, authenticated;
alter table public.reading_requests
  add column automatic boolean not null default false,   -- decided when the details are sent
  add column auto_tries smallint not null default 0,
  add column auto_at timestamptz;                        -- last time the writing started

-- Takes a reading for writing, so two visits at once never write it twice. After three failed tries a person writes it.
create function public.take_reading(p_order uuid) returns setof public.reading_requests language sql security invoker set search_path = '' as $$
  update public.reading_requests set status = 'in_progress', auto_tries = auto_tries + 1, auto_at = now()
  where order_id = p_order and automatic and status in ('pending', 'in_progress') and auto_tries < 3
    and (auto_at is null or auto_at < now() - interval '4 minutes')
  returning *;
$$;
revoke all on function public.take_reading(uuid) from public, anon, authenticated;
grant execute on function public.take_reading(uuid) to service_role;
commit;
