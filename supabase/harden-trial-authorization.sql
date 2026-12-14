create or replace function public.start_full_trial(p_company_id uuid)
returns timestamptz language plpgsql security definer set search_path='' as $function$
declare uid uuid:=auth.uid(); expiry timestamptz; sub public.subscriptions%rowtype; plan public.plan_catalog%rowtype;
begin
 if uid is null then raise exception 'authentication required'; end if;
 if not exists(select 1 from public.company_members where company_id=p_company_id and user_id=uid and status='active' and deleted_at is null and role in ('owner','admin')) then raise exception 'billing administrator required'; end if;
 select * into sub from public.subscriptions where company_id=p_company_id and deleted_at is null order by created_at desc limit 1 for update;
 if not found then raise exception 'workspace subscription unavailable'; end if;
 if sub.status='trialing' then return sub.current_period_end; end if;
 if sub.plan_code<>'free' or sub.status<>'active' then raise exception 'trial is only available from the active free plan'; end if;
 if exists(select 1 from public.subscriptions where company_id=p_company_id and (status='trialing' or plan_code='professional') and id<>sub.id) then raise exception 'trial already used'; end if;
 select * into plan from public.plan_catalog where code='professional' and is_active=true and currency='ZAR' and billing_interval='monthly';
 if not found or plan.trial_days is null or plan.trial_days<>14 then raise exception 'trial configuration unavailable'; end if;
 expiry:=now()+make_interval(days=>plan.trial_days);
 update public.subscriptions set plan_code=plan.code,status='trialing',price_cents=plan.price_cents,ai_operations_limit=plan.ai_operations,seats_limit=plan.seats,current_period_start=now(),current_period_end=expiry,provider='payfast',updated_at=now() where id=sub.id;
 return expiry;
end $function$;
revoke execute on function public.start_full_trial(uuid) from public, anon;
grant execute on function public.start_full_trial(uuid) to authenticated, service_role;
