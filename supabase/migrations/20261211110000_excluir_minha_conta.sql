-- Exclusão da própria conta (LGPD, art. 18): apaga o usuário em auth.users; perfil, sessões, respostas, pontos,
-- assinaturas e relatos de erro saem junto por ON DELETE CASCADE. O avatar (Storage) é removido pelo app
-- antes da chamada, pela API de Storage.

create or replace function public.excluir_minha_conta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  delete from auth.users where id = v_user_id;
end;
$$;

revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;
