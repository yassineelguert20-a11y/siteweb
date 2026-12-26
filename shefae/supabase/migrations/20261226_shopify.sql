-- Shopify checkout beside PayPal. Only adds a column and a function; existing orders stay as they are.
begin;
alter table public.orders add column provider text not null default 'paypal' check (provider in ('paypal', 'shopify'));

-- Records a Shopify payment through record_capture, which stays the only place that unlocks anything.
-- p_paid is what the customer really paid; it can be lower than the price when a Shopify discount code was used.
create function public.record_shopify(p_order uuid, p_shopify text, p_status text, p_paid numeric, p_currency text, p_email text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  o public.orders;
  r text;
begin
  select * into o from public.orders where id = p_order;
  if not found or o.provider <> 'shopify' then return 'order_not_found'; end if;
  r := public.record_capture(p_order, null, 'shopify_' || p_shopify, p_status, o.amount, o.currency, p_email);
  update public.payments set amount = p_paid, currency = p_currency where capture_id = 'shopify_' || p_shopify and order_id = p_order;
  return r;
end $$;
revoke all on function public.record_shopify(uuid, text, text, numeric, text, text) from public, anon, authenticated;
grant execute on function public.record_shopify(uuid, text, text, numeric, text, text) to service_role;
commit;
