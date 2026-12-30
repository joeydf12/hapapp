-- Al uitgevoerd op het project Dashboardpersonal (migratie hap_docs).
create table public.hap_docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (char_length(id) <= 80),
  data jsonb not null check (pg_column_size(data) <= 1000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.hap_docs enable row level security;
revoke all on public.hap_docs from anon;
grant select, insert, update, delete on public.hap_docs to authenticated;
create policy "eigen hap-gegevens" on public.hap_docs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
