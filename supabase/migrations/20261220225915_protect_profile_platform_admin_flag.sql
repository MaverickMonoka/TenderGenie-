-- Prevent ordinary API roles from assigning their own platform administrator privileges.
revoke insert, update on table public.profiles from anon, authenticated, public;
revoke insert (is_platform_admin), update (is_platform_admin) on table public.profiles from anon, authenticated, public;
grant insert (id, full_name, phone, avatar_url, created_at, updated_at, deleted_at),
      update (id, full_name, phone, avatar_url, created_at, updated_at, deleted_at)
      on table public.profiles to authenticated;
do $guard$
begin
 if has_column_privilege('authenticated','public.profiles','is_platform_admin','UPDATE')
 or has_column_privilege('authenticated','public.profiles','is_platform_admin','INSERT')
 or has_column_privilege('anon','public.profiles','is_platform_admin','UPDATE')
 or has_column_privilege('anon','public.profiles','is_platform_admin','INSERT')
 then raise exception 'Profile administrator flag remains writable by an API role'; end if;
 if not has_column_privilege('authenticated','public.profiles','full_name','UPDATE')
 or not has_column_privilege('authenticated','public.profiles','id','INSERT')
 or not has_column_privilege('service_role','public.profiles','is_platform_admin','UPDATE')
 then raise exception 'Expected profile permissions are missing'; end if;
end
$guard$;
notify pgrst, 'reload schema';
