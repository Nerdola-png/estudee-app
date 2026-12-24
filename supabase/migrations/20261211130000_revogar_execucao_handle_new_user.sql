-- handle_new_user() é função de gatilho em auth.users; não deve ser chamável pela API (/rest/v1/rpc).
revoke all on function public.handle_new_user() from public, anon, authenticated;
