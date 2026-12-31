-- Apply only to Alex. Source projects are read-only.
begin;

create table public.index_catalog_insights (
  day date primary key,
  payload jsonb not null,
  check (jsonb_typeof(payload) = 'object' and (payload->>'day')::date = day)
);

alter table public.index_catalog_insights enable row level security;
revoke all on public.index_catalog_insights from public, anon, authenticated, service_role;
grant select, insert on public.index_catalog_insights to authenticated;

create policy index_runtime_only on public.index_catalog_insights
  for all to authenticated using ((select public.index_runtime_authorized()))
  with check ((select public.index_runtime_authorized()));

commit;
