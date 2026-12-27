-- The owner's page (Edge Function "admin"). Only the server role gains access, column by column: no birth details, no prices.
grant select (id, display_name) on table public.profiles to service_role;
grant select on table public.messages to service_role;
grant update (name, description, active) on table public.products to service_role;
