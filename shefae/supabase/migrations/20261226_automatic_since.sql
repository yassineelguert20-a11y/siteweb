-- Orders made before a product became automatic were promised a person: they keep one.
begin;
alter table public.products add column automatic_since timestamptz;
commit;
