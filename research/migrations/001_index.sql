-- Vibe Code Index storage on the Alex project. Source databases are read-only.
begin;


create schema vibe_index_private;
revoke all on schema vibe_index_private from public, anon, authenticated, service_role;
grant usage on schema vibe_index_private to authenticated;

create table vibe_index_private.runtime_identity (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table vibe_index_private.runtime_identity enable row level security;
revoke all on vibe_index_private.runtime_identity from public, anon, authenticated, service_role;
grant select on vibe_index_private.runtime_identity to authenticated;
create policy index_runtime_can_read_own_identity on vibe_index_private.runtime_identity
  for select to authenticated using (user_id = (select auth.uid()));

create function public.index_runtime_authorized() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from vibe_index_private.runtime_identity where user_id = (select auth.uid()));
$$;
revoke all on function public.index_runtime_authorized() from public, anon, authenticated, service_role;
grant execute on function public.index_runtime_authorized() to authenticated;

create table public.index_snapshots (
  day date primary key,
  payload jsonb not null,
  check (jsonb_typeof(payload) = 'object' and (payload->>'day')::date = day)
);

create table public.index_runs (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  outcome text not null check (outcome in ('ready','duplicate','failed')),
  detail text not null
);

create table public.index_reports (
  period date primary key check (extract(day from period) = 1),
  snapshot_day date not null references public.index_snapshots(day),
  previous_day date references public.index_snapshots(day),
  draft jsonb not null,
  draft_version integer not null default 0,
  published_at timestamptz,
  revised_at timestamptz,
  published_sections jsonb,
  corrections jsonb not null default '[]'::jsonb
);

create table public.index_revisions (
  period date not null references public.index_reports(period),
  version integer not null,
  sections jsonb not null,
  updated_at timestamptz not null default now(),
  editor uuid not null,
  note text,
  primary key (period, version)
);

alter table public.index_snapshots enable row level security;
alter table public.index_runs enable row level security;
alter table public.index_reports enable row level security;
alter table public.index_revisions enable row level security;

revoke all on public.index_snapshots, public.index_runs, public.index_reports, public.index_revisions
  from public, anon, authenticated, service_role;
grant select, insert on public.index_snapshots, public.index_runs, public.index_revisions to authenticated;
grant select, insert on public.index_reports to authenticated;
grant update (draft, draft_version, published_at, revised_at, published_sections, corrections)
  on public.index_reports to authenticated;
grant usage on sequence public.index_runs_id_seq to authenticated;

create policy index_runtime_only on public.index_snapshots
  for all to authenticated using ((select public.index_runtime_authorized()))
  with check ((select public.index_runtime_authorized()));
create policy index_runtime_only on public.index_runs
  for all to authenticated using ((select public.index_runtime_authorized()))
  with check ((select public.index_runtime_authorized()));
create policy index_runtime_only on public.index_reports
  for all to authenticated using ((select public.index_runtime_authorized()))
  with check ((select public.index_runtime_authorized()));
create policy index_runtime_only on public.index_revisions
  for all to authenticated using ((select public.index_runtime_authorized()))
  with check ((select public.index_runtime_authorized()));

create function public.index_create_draft(p_period date, p_sections jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  selected_day date := (p_period + interval '1 month - 1 day')::date;
  baseline_day date := p_period - 1;
begin
  if not public.index_runtime_authorized() then raise insufficient_privilege; end if;
  if extract(day from p_period) <> 1 or
     (p_period + interval '1 month')::date > (now() at time zone 'UTC')::date then
    raise exception 'Reporting period is open';
  end if;
  if not exists (select 1 from public.index_snapshots where day = selected_day) then
    return false;
  end if;
  insert into public.index_reports (period, snapshot_day, previous_day, draft)
  values (p_period, selected_day,
          (select day from public.index_snapshots where day = baseline_day), p_sections)
  on conflict (period) do nothing;
  return true;
end $$;

create function public.index_edit_report(p_period date, p_version integer, p_sections jsonb,
  p_action text, p_note text, p_editor uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  current_report public.index_reports%rowtype;
begin
  if not public.index_runtime_authorized() then raise insufficient_privilege; end if;
  select * into current_report from public.index_reports where period = p_period for update;
  if not found or current_report.draft_version <> p_version then
    return false;
  end if;
  if p_action = 'save' then
    update public.index_reports set draft = p_sections, draft_version = p_version + 1
      where period = p_period;
  elsif p_action = 'publish' and current_report.published_at is null then
    update public.index_reports
      set draft = p_sections, draft_version = p_version + 1, published_at = now(),
          published_sections = p_sections where period = p_period;
  elsif p_action = 'correct' and current_report.published_at is not null
      and nullif(btrim(p_note), '') is not null then
    update public.index_reports
      set draft = p_sections, draft_version = p_version + 1, revised_at = now(),
          published_sections = p_sections,
          corrections = corrections || jsonb_build_array(jsonb_build_object('at', now(), 'note', p_note))
      where period = p_period;
  else
    return false;
  end if;
  if p_action in ('publish','correct') then
    insert into public.index_revisions(period, version, sections, editor, note)
      values (p_period, p_version + 1, p_sections, p_editor, p_note);
  end if;
  return true;
end $$;

revoke all on function public.index_create_draft(date,jsonb),
  public.index_edit_report(date,integer,jsonb,text,text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.index_create_draft(date,jsonb),
  public.index_edit_report(date,integer,jsonb,text,text,uuid) to authenticated;

commit;
