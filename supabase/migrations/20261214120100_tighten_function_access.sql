-- Admin policies only apply to signed-in users, so visitors never need is_admin().
revoke execute on function public.is_admin() from anon;
-- Supabase's RLS auto-enable helper runs as an event trigger; nobody needs to call it over the API.
do $$ begin
  if exists (select 1 from pg_proc where proname = 'rls_auto_enable' and pronamespace = 'public'::regnamespace) then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;
