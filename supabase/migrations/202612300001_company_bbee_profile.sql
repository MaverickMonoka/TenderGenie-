-- Fields used by the company profile form. Safe to apply when already present.
alter table public.companies
  add column if not exists bbbee_level integer,
  add column if not exists bbbee_expiry_date date;
