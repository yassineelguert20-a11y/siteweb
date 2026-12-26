-- Shopify asks for the email itself, so an order can start without one. It is filled in when the payment arrives.
begin;
alter table public.orders alter column customer_email drop not null;
create or replace function public.record_shopify(p_order uuid, p_shopify text, p_status text, p_paid numeric, p_currency text, p_email text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  o public.orders;
  r text;
begin
  select * into o from public.orders where id = p_order;
  if not found or o.provider <> 'shopify' then return 'order_not_found'; end if;
  r := public.record_capture(p_order, null, 'shopify_' || p_shopify, p_status, o.amount, o.currency, p_email);
  update public.payments set amount = p_paid, currency = p_currency where capture_id = 'shopify_' || p_shopify and order_id = p_order;
  if char_length(p_email) between 5 and 254 then
    update public.orders set customer_email = lower(p_email) where id = p_order and customer_email is null;
  end if;
  return r;
end $$;
commit;
