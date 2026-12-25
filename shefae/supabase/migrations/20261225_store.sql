-- SHE FAE store: products, orders, PayPal payments, access and reading requests.
-- Adds NEW tables, functions and one private bucket. Nothing existing is changed, emptied or deleted.
-- If one of these names already exists, the script stops and nothing at all is applied.
begin;

-- ── Tables ───────────────────────────────────────────────────────────────────

create table public.products (
  id           text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  name         text not null,
  description  text not null,
  price        numeric(10,2) not null check (price > 0),
  currency     text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  kind         text not null check (kind in ('reading', 'download')),
  active       boolean not null default true,
  sort         integer not null default 0,
  price_source text,                       -- where the price came from (not shown to visitors)
  created_at   timestamptz not null default now()
);

create table public.product_files (        -- downloadable products: files in the private bucket
  id         uuid primary key default gen_random_uuid(),
  product_id text not null references public.products (id),
  title      text not null,
  path       text not null unique,         -- for example products/guide/guide.pdf
  sort       integer not null default 0
);

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users (id) on delete set null,   -- empty for guests
  customer_email  text not null check (char_length(customer_email) between 5 and 254),
  product_id      text not null references public.products (id),
  product_name    text not null,           -- name, amount and currency are frozen at purchase time
  amount          numeric(10,2) not null check (amount > 0),
  currency        text not null,
  paypal_order_id text unique,
  mode            text not null check (mode in ('sandbox', 'live')),
  status          text not null default 'created'
                  check (status in ('created', 'pending', 'paid', 'failed', 'cancelled', 'refunded')),
  access_hash     text not null,           -- SHA-256 of the guest link secret; the secret itself is not stored
  created_at      timestamptz not null default now(),
  paid_at         timestamptz
);
create index orders_user on public.orders (user_id, created_at desc);

create table public.payments (             -- one row per PayPal capture
  capture_id  text primary key,
  order_id    uuid not null references public.orders (id),
  status      text not null,
  amount      numeric(10,2) not null,
  currency    text not null,
  payer_email text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index payments_order on public.payments (order_id);

create table public.product_access (       -- exists only after a verified payment
  order_id   uuid primary key references public.orders (id),
  user_id    uuid references auth.users (id) on delete set null,
  product_id text not null references public.products (id),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index product_access_user on public.product_access (user_id);

create table public.reading_requests (
  order_id       uuid primary key references public.orders (id),
  user_id        uuid references auth.users (id) on delete set null,
  product_id     text not null references public.products (id),
  status         text not null default 'awaiting_details'
                 check (status in ('awaiting_details', 'pending', 'in_progress', 'completed')),
  customer_name  text,
  birth_date     date,
  birth_time     time,
  time_unknown   boolean not null default false,
  birth_place    text,
  details        jsonb not null default '{}',   -- answers specific to each service
  photos         text[] not null default '{}',  -- paths in the private bucket
  submitted_at   timestamptz,
  reply          text,                          -- write the reading here ...
  reply_file     text,                          -- ... and/or put a file in the bucket and its path here
  completed_at   timestamptz
);
create index reading_requests_user on public.reading_requests (user_id);

create table public.paypal_events (        -- webhook log; the key stops duplicates
  id           text primary key,
  type         text not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  result       text
);

-- Indexes for foreign keys used by lookups on products
create index orders_product on public.orders (product_id);
create index product_files_product on public.product_files (product_id);

-- ── Row Level Security ───────────────────────────────────────────────────────

alter table public.products         enable row level security;
alter table public.product_files    enable row level security;
alter table public.orders           enable row level security;
alter table public.payments         enable row level security;
alter table public.product_access   enable row level security;
alter table public.reading_requests enable row level security;
alter table public.paypal_events    enable row level security;

revoke all on table public.products, public.product_files, public.orders, public.payments,
  public.product_access, public.reading_requests, public.paypal_events
  from public, anon, authenticated, service_role;

-- Everyone may read the catalogue. Nobody can write anything from the browser.
grant select (id, name, description, price, currency, kind, active, sort) on table public.products to anon, authenticated;
create policy "catalogue: read active" on public.products for select to anon, authenticated using (active);

-- Signed-in customers read their own rows only.
grant select (id, user_id, customer_email, product_id, product_name, amount, currency, paypal_order_id, mode, status, created_at, paid_at)
  on table public.orders to authenticated;
grant select on table public.product_access to authenticated;
grant select (order_id, user_id, product_id, status, submitted_at, completed_at) on table public.reading_requests to authenticated;
create policy "own orders: read"   on public.orders           for select to authenticated using ((select auth.uid()) = user_id);
create policy "own access: read"   on public.product_access   for select to authenticated using ((select auth.uid()) = user_id);
create policy "own readings: read" on public.reading_requests for select to authenticated using ((select auth.uid()) = user_id);

-- The Edge Functions write with the service role.
grant select on table public.products, public.product_files to service_role;
grant select, insert, update on table public.orders, public.payments, public.product_access,
  public.reading_requests, public.paypal_events to service_role;

-- ── Payment confirmation: the only place that unlocks a product ──────────────

-- Called by the Edge Functions with facts read from PayPal itself. Safe to call any number of times.
create function public.record_capture(
  p_order uuid, p_paypal_order text, p_capture text, p_status text, p_amount numeric, p_currency text, p_payer_email text
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  o public.orders;
  k text;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then return 'order_not_found'; end if;
  if o.paypal_order_id is distinct from p_paypal_order then return 'order_mismatch'; end if;
  if exists (select 1 from public.payments where capture_id = p_capture and order_id <> p_order) then return 'capture_mismatch'; end if;

  insert into public.payments (capture_id, order_id, status, amount, currency, payer_email)
  values (p_capture, p_order, p_status, p_amount, p_currency, p_payer_email)
  on conflict (capture_id) do update
    set status = excluded.status, payer_email = coalesce(excluded.payer_email, public.payments.payer_email), updated_at = now();

  if p_amount <> o.amount or p_currency <> o.currency then return 'amount_mismatch'; end if;

  if p_status in ('COMPLETED', 'PARTIALLY_REFUNDED') then
    if o.status in ('paid', 'refunded') then return o.status; end if;
    update public.orders set status = 'paid', paid_at = now() where id = p_order;
    insert into public.product_access (order_id, user_id, product_id) values (p_order, o.user_id, o.product_id)
      on conflict (order_id) do nothing;
    select kind into k from public.products where id = o.product_id;
    if k = 'reading' then
      insert into public.reading_requests (order_id, user_id, product_id) values (p_order, o.user_id, o.product_id)
        on conflict (order_id) do nothing;
    end if;
    return 'paid';
  elsif p_status in ('REFUNDED', 'REVERSED') then
    update public.orders set status = 'refunded' where id = p_order;
    update public.product_access set revoked_at = coalesce(revoked_at, now()) where order_id = p_order;
    return 'refunded';
  elsif o.status in ('paid', 'refunded') then
    return o.status;
  elsif p_status = 'PENDING' then
    update public.orders set status = 'pending' where id = p_order;
    return 'pending';
  else
    update public.orders set status = 'failed' where id = p_order;
    return 'failed';
  end if;
end $$;

-- Moves a guest order to an account. The Edge Function first checks the guest link secret.
create function public.claim_order(p_order uuid, p_user uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  update public.orders set user_id = p_user where id = p_order and user_id is null;
  if not found then return false; end if;
  update public.product_access set user_id = p_user where order_id = p_order;
  update public.reading_requests set user_id = p_user where order_id = p_order;
  return true;
end $$;

-- Stamps the completion date when you set a reading to "completed" in the dashboard.
create function public.reading_completed() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'completed' and old.status <> 'completed' then new.completed_at := now(); end if;
  return new;
end $$;
create trigger reading_completed before update on public.reading_requests
  for each row execute function public.reading_completed();

revoke all on function public.record_capture(uuid, text, text, text, numeric, text, text) from public, anon, authenticated;
revoke all on function public.claim_order(uuid, uuid) from public, anon, authenticated;
revoke all on function public.reading_completed() from public, anon, authenticated;
grant execute on function public.record_capture(uuid, text, text, text, numeric, text, text) to service_role;
grant execute on function public.claim_order(uuid, uuid) to service_role;

-- ── Private storage: no policies, so only the Edge Functions can reach it ────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store', 'store', false, 52428800, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp4', 'application/zip'])
on conflict (id) do nothing;

-- ── The five existing products: same names, texts and prices ─────────────────

insert into public.products (id, name, description, price, currency, kind, sort, price_source) values
  ('chart',   'قراءة خريطتك الفلكية', 'قراءة شخصية للمشاعر والعلاقات والزواج والعمل والمرحلة القادمة. جهّزي تاريخ ميلادك ووقته ومكانه، وأسئلتك.', 40, 'USD', 'reading', 1, 'patreon.com/posts/167396028, 25 Dec 2026'),
  ('partner', 'جذب الشريك', 'قراءة لطاقة علاقتك بشخص معيّن وما قد يعيق التقارب بينكما، مع رد مفصّل وأسئلة متابعة. التفاصيل المطلوبة موضّحة في صفحة الخدمة.', 78, 'USD', 'reading', 2, 'patreon.com/posts/168340131, 25 Dec 2026'),
  ('palm',    'قراءة الكف', 'ما قد ترمز إليه خطوط يدك عن شخصيتك، وعلاقاتك، وما يتكرر في حياتك.', 40, 'USD', 'reading', 3, 'patreon.com/posts/165586254, 25 Dec 2026'),
  ('energy',  'تنظيف الطاقة', 'جلسة لمن تشعر بالثقل، أو تحتاج إلى لحظة هدوء وبداية جديدة.', 30, 'USD', 'reading', 4, 'patreon.com/posts/165679845, 25 Dec 2026'),
  ('dreams',  'تفسير الأحلام', 'تفسير شخصي لحلم يتكرر، أو لحلم ترك فيك شعوراً غريباً.', 25, 'USD', 'reading', 5, 'patreon.com/posts/165679631, 25 Dec 2026');

commit;
