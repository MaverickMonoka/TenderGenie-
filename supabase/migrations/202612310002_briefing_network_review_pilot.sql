-- Field network phase 2. Review and indicative amounts only; no dispatch, confirmation, checkout or payouts.
begin;
create table public.briefing_network_operators (
 user_id uuid primary key references auth.users(id) on delete cascade,
 added_at timestamptz not null default now()
);
alter table public.briefing_network_operators enable row level security;
revoke all on public.briefing_network_operators from public,anon,authenticated;
grant select on public.briefing_network_operators to authenticated;
create policy network_operator_self_read on public.briefing_network_operators for select to authenticated using (user_id=(select auth.uid()));

create table public.briefing_field_representatives (
 id uuid primary key default gen_random_uuid(),
 user_id uuid unique not null default auth.uid() references auth.users(id) on delete cascade,
 display_name text not null check (char_length(btrim(display_name)) between 2 and 120),
 city text not null check (char_length(btrim(city)) between 1 and 120),
 province text not null check (province in ('Eastern Cape','Free State','Gauteng','KwaZulu-Natal','Limpopo','Mpumalanga','Northern Cape','North West','Western Cape')),
 capability_notes text not null check (char_length(btrim(capability_notes)) between 10 and 1500),
 contact_email text not null check (char_length(contact_email) between 5 and 254 and position('@' in contact_email)>1),
 consent_to_review boolean not null check (consent_to_review),
 verification_status text not null default 'pending' check (verification_status in ('pending','verified','declined','suspended')),
 verification_note text not null default '' check (char_length(verification_note)<=1200 and (verification_status='pending' or char_length(btrim(verification_note))>0)),
 created_at timestamptz not null default now()
);
alter table public.briefing_field_representatives enable row level security;
revoke all on public.briefing_field_representatives from public,anon,authenticated;
grant select,insert(display_name,city,province,capability_notes,contact_email,consent_to_review),update(verification_status,verification_note) on public.briefing_field_representatives to authenticated;
create policy field_rep_read on public.briefing_field_representatives for select to authenticated
using (user_id=(select auth.uid()) or exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid())));
create policy field_rep_register on public.briefing_field_representatives for insert to authenticated
with check (user_id=(select auth.uid()) and verification_status='pending' and verification_note='');
create policy field_rep_operator_review on public.briefing_field_representatives for update to authenticated
using (exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid())))
with check (exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid())));

create table public.briefing_booking_reviews (
 id uuid primary key default gen_random_uuid(),
 briefing_id uuid unique not null references public.briefing_session_requests(id) on delete cascade,
 company_id uuid not null references public.companies(id) on delete cascade,
 requested_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
 starts_at timestamptz not null,
 ends_at timestamptz not null check (ends_at>starts_at),
 indicative_total_cents integer not null check (indicative_total_cents between 1 and 1000000),
 platform_commission_cents integer generated always as ((indicative_total_cents*20+50)/100) stored,
 representative_share_cents integer generated always as (indicative_total_cents-(indicative_total_cents*20+50)/100) stored,
 review_status text not null default 'requested' check (review_status in ('requested','needs_clarification','ready_for_contact','declined')),
 candidate_id uuid references public.briefing_field_representatives(id) on delete restrict,
 permission_verified boolean not null default false,
 authority_verified boolean not null default false,
 conflict_checked boolean not null default false,
 review_note text not null default '' check (char_length(review_note)<=1500),
 reviewed_by uuid references auth.users(id) on delete set null,
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 constraint booking_review_gate check (
 (review_status='ready_for_contact' and candidate_id is not null and permission_verified and authority_verified and conflict_checked and char_length(btrim(review_note))>0)
 or (review_status<>'ready_for_contact' and candidate_id is null and (review_status='requested' or char_length(btrim(review_note))>0))
 )
);
create index booking_reviews_candidate_time_idx on public.briefing_booking_reviews(candidate_id,starts_at,ends_at);
create index booking_reviews_company_requester_idx on public.briefing_booking_reviews(company_id,requested_by);
create index booking_reviews_requester_idx on public.briefing_booking_reviews(requested_by);
create index booking_reviews_reviewed_by_idx on public.briefing_booking_reviews(reviewed_by);
alter table public.briefing_booking_reviews enable row level security;
revoke all on public.briefing_booking_reviews from public,anon,authenticated;
grant select,insert(briefing_id),update(review_status,candidate_id,permission_verified,authority_verified,conflict_checked,review_note) on public.briefing_booking_reviews to authenticated;
create policy booking_review_read on public.briefing_booking_reviews for select to authenticated
using ((requested_by=(select auth.uid()) and private.is_company_member(company_id))
 or exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid())));
create policy booking_review_customer_insert on public.briefing_booking_reviews for insert to authenticated
with check (requested_by=(select auth.uid()) and private.is_company_member(company_id)
 and review_status='requested' and candidate_id is null);
create policy booking_review_operator_update on public.briefing_booking_reviews for update to authenticated
using (exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid())))
with check (exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid())));
-- Operators can read only a representation draft that its owner explicitly submitted for review.
create policy briefing_submitted_operator_read on public.briefing_session_requests for select to authenticated
using (exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid()))
 and exists(select 1 from public.briefing_booking_reviews b where b.briefing_id=briefing_session_requests.id));

create function private.init_briefing_booking_review() returns trigger language plpgsql security invoker set search_path='' as $$
declare original public.briefing_session_requests%rowtype;
begin
 select * into original from public.briefing_session_requests where id=new.briefing_id;
 if not found or original.created_by is distinct from (select auth.uid()) or original.status<>'representation_draft'
  or original.starts_at<=now() or original.representation_permission<>'permitted' then
  raise exception 'Only your future representation draft can be submitted for review' using errcode='42501';
 end if;
 new.company_id:=original.company_id; new.requested_by:=original.created_by;
 new.starts_at:=original.starts_at; new.ends_at:=original.starts_at+make_interval(mins=>original.duration_minutes);
 new.indicative_total_cents:=original.indicative_total_cents;
 return new;
end $$;
revoke all on function private.init_briefing_booking_review() from public,anon,authenticated;
create trigger booking_review_init before insert on public.briefing_booking_reviews for each row execute function private.init_briefing_booking_review();

create function private.guard_briefing_booking_review() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid())) then
  raise exception 'Only authorised network operators can review' using errcode='42501';
 end if;
 if new.review_status='requested' then raise exception 'Cannot reset review to requested'; end if;
 if new.review_status='ready_for_contact' then
  if new.candidate_id is null then raise exception 'Select a verified candidate'; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.candidate_id::text,0));
  if not exists(select 1 from public.briefing_field_representatives r where r.id=new.candidate_id and r.verification_status='verified') then
   raise exception 'Select a verified candidate';
  end if;
  if new.starts_at<=now() or not exists(select 1 from public.briefing_session_requests s where s.id=new.briefing_id and s.status='representation_draft') then
   raise exception 'Briefing cancelled or already started';
  end if;
  if exists(select 1 from public.briefing_booking_reviews b where b.id<>new.id and b.candidate_id=new.candidate_id and b.review_status='ready_for_contact'
     and b.starts_at<new.ends_at and b.ends_at>new.starts_at
     and exists(select 1 from public.briefing_session_requests s where s.id=b.briefing_id and s.status='representation_draft')) then
   raise exception 'Candidate already shortlisted for an overlapping briefing';
  end if;
 end if;
 new.reviewed_by:=(select auth.uid()); new.reviewed_at:=now();
 return new;
end $$;
revoke all on function private.guard_briefing_booking_review() from public,anon,authenticated;
create trigger booking_review_guard before update on public.briefing_booking_reviews for each row execute function private.guard_briefing_booking_review();
commit;
