create table if not exists public.payfast_orders (
 id uuid primary key default gen_random_uuid(), subscription_id uuid not null references public.subscriptions(id), company_id uuid not null references public.companies(id), mode text not null check(mode in ('sandbox','live')), amount_cents bigint not null check(amount_cents>0), created_at timestamptz not null default now(), token text, cancelled boolean not null default false
);
create unique index if not exists payfast_order_open on public.payfast_orders(subscription_id,mode) where cancelled=false;
create table if not exists public.payfast_events (
 mode text not null, payment_id text not null, order_id uuid not null references public.payfast_orders(id), received_at timestamptz not null default now(), primary key(mode,payment_id)
);
alter table public.payfast_orders enable row level security;
alter table public.payfast_events enable row level security;
revoke all on public.payfast_orders,public.payfast_events from public,anon,authenticated;
grant select,insert,update on public.payfast_orders,public.payfast_events to service_role;
create or replace function public.reconcile_payfast(p_order uuid,p_mode text,p_payment text,p_cents bigint,p_token text,p_status text)
returns text language plpgsql security invoker set search_path='' as $$
declare o public.payfast_orders%rowtype; s public.subscriptions%rowtype; n integer;
begin
 select * into o from public.payfast_orders where id=p_order and mode=p_mode for update;
 if not found then raise exception 'Unknown order'; end if;
 if p_token is null or length(p_token)<1 or length(p_token)>128 then raise exception 'Missing token'; end if;
 if o.token is not null and o.token<>p_token then raise exception 'Token mismatch'; end if;
 if p_status='CANCELLED' then
   if o.token is null then raise exception 'Unknown subscription token'; end if;
   update public.payfast_orders set cancelled=true where id=o.id;
   if p_mode='live' then update public.subscriptions set status='cancelled',cancelled_at=now() where id=o.subscription_id and provider_subscription_id=p_token; end if;
   return 'cancelled';
 end if;
 if p_status<>'COMPLETE' or p_cents is distinct from o.amount_cents or o.cancelled or p_payment is null or length(p_payment)<1 then raise exception 'Payment mismatch'; end if;
 select * into s from public.subscriptions where id=o.subscription_id and company_id=o.company_id and deleted_at is null for update;
 if not found or s.price_cents<>o.amount_cents or s.currency<>'ZAR' or s.billing_interval<>'monthly' or s.status not in ('trialing','active','past_due') then raise exception 'Subscription mismatch'; end if;
 insert into public.payfast_events(mode,payment_id,order_id) values(p_mode,p_payment,o.id) on conflict do nothing;
 get diagnostics n=row_count;
 if n=0 then
   if not exists(select 1 from public.payfast_events where mode=p_mode and payment_id=p_payment and order_id=o.id) then raise exception 'Payment already assigned'; end if;
   return 'duplicate';
 end if;
 update public.payfast_orders set token=p_token where id=o.id;
 if p_mode='live' then
   if s.provider_subscription_id is not null and s.provider_subscription_id<>p_token then raise exception 'Existing provider subscription'; end if;
   update public.subscriptions set status='active',provider='payfast',provider_subscription_id=p_token,current_period_start=now(),current_period_end=greatest(now(),coalesce(s.current_period_end,now()))+interval '1 month',updated_at=now() where id=s.id;
 end if;
 return case when p_mode='sandbox' then 'sandbox_verified' else 'activated' end;
end $$;
revoke all on function public.reconcile_payfast(uuid,text,text,bigint,text,text) from public,anon,authenticated;
grant execute on function public.reconcile_payfast(uuid,text,text,bigint,text,text) to service_role;