alter table public.live_projects add column if not exists progress_percent smallint
  check (progress_percent between 0 and 100);
alter table public.companies add column if not exists readiness_checks text[] not null default '{}'
  check (readiness_checks <@ array['cipc','tax','cidb','coid','bee']::text[]);
notify pgrst, 'reload schema';
