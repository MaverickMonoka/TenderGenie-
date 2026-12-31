-- Distance-based pilot: representative coverage, approximate matching and operator-verified driving distance.
begin;
alter table public.briefing_field_representatives
 add column service_radius_km integer not null default 30 check (service_radius_km between 1 and 300),
 add column base_latitude numeric(9,6) check (base_latitude between -90 and 90),
 add column base_longitude numeric(9,6) check (base_longitude between -180 and 180),
 add constraint rep_base_coordinates_pair check ((base_latitude is null)=(base_longitude is null));
-- Applicants set their service radius. Only a vetted operator can record an approximate service-area point.
grant insert(service_radius_km),update(base_latitude,base_longitude) on public.briefing_field_representatives to authenticated;
alter table public.briefing_booking_reviews
 add column venue_latitude numeric(9,6) check (venue_latitude between -90 and 90),
 add column venue_longitude numeric(9,6) check (venue_longitude between -180 and 180),
 add column route_one_way_metres integer check (route_one_way_metres between 0 and 300000),
 add column route_source text not null default '' check (char_length(route_source)<=800),
 add column route_quote_cents integer generated always as (case when route_one_way_metres is not null then 45000+route_one_way_metres end) stored,
 add column route_platform_cents integer generated always as (case when route_one_way_metres is not null then ((45000+route_one_way_metres)*20+50)/100 end) stored,
 add column route_rep_cents integer generated always as (case when route_one_way_metres is not null then (45000+route_one_way_metres)-(((45000+route_one_way_metres)*20+50)/100) end) stored,
 add constraint booking_venue_coordinates_pair check ((venue_latitude is null)=(venue_longitude is null)),
 add constraint booking_distance_gate check (review_status<>'ready_for_contact' or
 (venue_latitude is not null and route_one_way_metres is not null and char_length(btrim(route_source))>0));
grant update(venue_latitude,venue_longitude,route_one_way_metres,route_source) on public.briefing_booking_reviews to authenticated;
create or replace function private.guard_briefing_booking_review() returns trigger language plpgsql security invoker set search_path='' as $$
declare candidate public.briefing_field_representatives%rowtype;
begin
 if not exists(select 1 from public.briefing_network_operators o where o.user_id=(select auth.uid())) then
  raise exception 'Only authorised network operators can review' using errcode='42501';
 end if;
 if new.review_status='requested' then raise exception 'Cannot reset review to requested'; end if;
 if new.review_status='ready_for_contact' then
  if new.candidate_id is null then raise exception 'Select a verified candidate'; end if;
  perform pg_advisory_xact_lock(hashtextextended(new.candidate_id::text,0));
  select * into candidate from public.briefing_field_representatives r where r.id=new.candidate_id and r.verification_status='verified';
  if not found then raise exception 'Select a verified candidate'; end if;
  if candidate.base_latitude is null or candidate.base_longitude is null then raise exception 'Record the candidate approximate service-area coordinate first'; end if;
  if new.venue_latitude is null or new.venue_longitude is null or new.route_one_way_metres is null or char_length(btrim(new.route_source))=0 then raise exception 'Record the venue coordinate and verified one-way road distance and source'; end if;
  if new.route_one_way_metres>candidate.service_radius_km*1000 then raise exception 'Road distance exceeds the representative service radius'; end if;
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
commit;
