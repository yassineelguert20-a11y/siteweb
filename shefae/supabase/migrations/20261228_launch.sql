-- 1) Contact form: an address to reply to. Empty on older messages.
alter table public.messages add column email text check (char_length(email) between 5 and 254 and email like '%_@_%._%');
grant insert (email) on table public.messages to anon;

-- 2) Which owner accounts get an email when an order is ready for them.
alter table public.reviewers add column alerts boolean not null default false;

-- 3) When a customer sends her details, tell the Edge Function "order-alert". It receives only the order id and checks everything itself.
create extension if not exists pg_net;
create function public.order_alert() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://yelxemcwfomohutmfeww.supabase.co/functions/v1/order-alert', body := jsonb_build_object('order_id', new.order_id));
  return new;
exception when others then return new; -- an alert must never stop an order
end $$;
revoke all on function public.order_alert() from public, anon, authenticated, service_role;
create trigger order_alert after update of status on public.reading_requests for each row
  when (new.status = 'pending' and old.status = 'awaiting_details') execute function public.order_alert();
