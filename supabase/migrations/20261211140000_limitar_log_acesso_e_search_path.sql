-- 1) registrar_log_acesso: no máximo 20 logins registrados por usuário por hora (evita encher a tabela).
-- 2) questoes_set_updated_at: search_path fixo (alerta function_search_path_mutable do Supabase).

create or replace function public.registrar_log_acesso(p_evento text, p_user_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if p_evento = 'login' then
    if v_user_id is null then
      raise exception 'Autenticação necessária.' using errcode = '28000';
    end if;
    if (
      select count(*) from public.logs_acesso
      where user_id = v_user_id and evento = 'login' and criado_em > now() - interval '1 hour'
    ) >= 20 then
      return;
    end if;
    perform public.inserir_log_acesso(v_user_id, 'login');

  elsif p_evento = 'cadastro' then
    v_user_id := coalesce(v_user_id, p_user_id);
    if v_user_id is null then
      raise exception 'Usuário não informado.' using errcode = '22023';
    end if;
    if not exists (
      select 1 from auth.users where id = v_user_id and created_at > now() - interval '10 minutes'
    ) or exists (
      select 1 from public.logs_acesso where user_id = v_user_id and evento = 'cadastro'
    ) then
      return;
    end if;
    perform public.inserir_log_acesso(v_user_id, 'cadastro');

  else
    raise exception 'Evento inválido.' using errcode = '22023';
  end if;
end;
$$;

revoke all on function public.registrar_log_acesso(text, uuid) from public;
grant execute on function public.registrar_log_acesso(text, uuid) to anon, authenticated;

alter function public.questoes_set_updated_at() set search_path = '';
