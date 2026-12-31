-- Pilot: private briefing schedule and unsubmitted representation-request drafts.
-- No agent assignment, buyer verification, money movement or marketplace dispatch is enabled.
begin;
create table public.briefing_session_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade default auth.uid(),
  tender_title text not null check (char_length(btrim(tender_title)) between 1 and 200),
  tender_reference text not null default '' check (char_length(tender_reference) <= 160),
  starts_at timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes between 15 and 480),
  city text not null check (char_length(btrim(city)) between 1 and 120),
  venue text not null check (char_length(btrim(venue)) between 1 and 300),
  compulsory boolean not null default true,
  attendance_mode text not null check (attendance_mode in ('self','representative')),
  representation_permission text not null default 'unknown' check (representation_permission in ('unknown','permitted','prohibited')),
  permission_evidence text not null default '' check (char_length(permission_evidence) <= 1500),
  source_url text not null default '' check (char_length(source_url) <= 1200 and (source_url = '' or source_url ~ '^https?://')),
  questions text not null default '' check (char_length(questions) <= 2000),
  indicative_total_cents integer not null default 0 check (indicative_total_cents between 0 and 1000000),
  status text not null check (status in ('scheduled','representation_draft','cancelled')),
  created_at timestamptz not null default now(),
  constraint briefing_mode_status check (
    (attendance_mode = 'self' and status in ('scheduled','cancelled') and indicative_total_cents=0)
    or (attendance_mode = 'representative' and status in ('representation_draft','cancelled')
      and representation_permission='permitted' and char_length(btrim(permission_evidence)) > 0
      and char_length(btrim(source_url)) > 0 and indicative_total_cents > 0)
  )
);
create index briefing_requests_owner_time_idx on public.briefing_session_requests(company_id,created_by,starts_at);
alter table public.briefing_session_requests enable row level security;
revoke all on public.briefing_session_requests from public, anon, authenticated;
grant select, insert on public.briefing_session_requests to authenticated;
grant update (status) on public.briefing_session_requests to authenticated;
create policy briefing_own_read on public.briefing_session_requests for select to authenticated
using (created_by = (select auth.uid()) and private.is_company_member(company_id));
create policy briefing_own_insert on public.briefing_session_requests for insert to authenticated
with check (created_by = (select auth.uid()) and private.is_company_member(company_id)
  and starts_at > now() and status in ('scheduled','representation_draft'));
create policy briefing_own_cancel on public.briefing_session_requests for update to authenticated
using (created_by = (select auth.uid()) and private.is_company_member(company_id) and status <> 'cancelled')
with check (created_by = (select auth.uid()) and private.is_company_member(company_id) and status = 'cancelled');
commit;
