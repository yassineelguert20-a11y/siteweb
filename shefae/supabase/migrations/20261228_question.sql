-- One question after a "Discover yourself" result, and one answer. The draft stays here until the owner approves it.
-- Reached only through the Edge Function "reading-question": no policy, so visitors and customers cannot read the table.
create table public.reading_questions (
  order_id uuid primary key references public.orders(id),
  question text not null check (char_length(btrim(question)) between 5 and 600),
  asked_at timestamptz not null default now(),
  draft text,
  tries smallint not null default 0,
  taken_at timestamptz,
  answer text,
  answered_at timestamptz
);
alter table public.reading_questions enable row level security;
revoke all on table public.reading_questions from anon, authenticated, service_role;
grant select, insert, update on table public.reading_questions to service_role;
