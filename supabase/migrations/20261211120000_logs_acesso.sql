-- Registros de acesso (Marco Civil da Internet, art. 15, e LGPD).
-- Guarda: quem (user_id), o quê (cadastro, login, exclusão da conta), quando e o IP/navegador que chegaram ao
-- servidor. O IP vem dos cabeçalhos que a infraestrutura do Supabase acrescenta à chamada, não de um valor enviado
-- pelo client. Prazo de guarda: 6 meses, com limpeza diária. A tabela não tem FK para o usuário: o registro
-- sobrevive à exclusão da conta até o fim do prazo legal. Ninguém lê a tabela pelo app (só o service_role).

create table public.logs_acesso (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  evento text not null check (evento in ('cadastro', 'login', 'exclusao_conta')),
  ip inet,
  user_agent text,
  criado_em timestamptz not null default now()
);

create index logs_acesso_criado_em_idx on public.logs_acesso (criado_em);
create index logs_acesso_user_id_idx on public.logs_acesso (user_id);

alter table public.logs_acesso enable row level security;
revoke all on table public.logs_acesso from public, anon, authenticated;
grant select, insert, delete on table public.logs_acesso to service_role;

-- Insere um registro lendo IP e navegador dos cabeçalhos da requisição.
create or replace function public.inserir_log_acesso(p_user_id uuid, p_evento text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_headers jsonb;
  v_ip inet;
  v_bruto text;
begin
  begin
    v_headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  exception when others then
    v_headers := '{}'::jsonb;
  end;

  v_bruto := coalesce(
    nullif(btrim(v_headers ->> 'cf-connecting-ip'), ''),
    nullif(btrim(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1)), '')
  );
  begin
    v_ip := v_bruto::inet;
  exception when others then
    v_ip := null;
  end;

  insert into public.logs_acesso (user_id, evento, ip, user_agent)
  values (p_user_id, p_evento, v_ip, left(v_headers ->> 'user-agent', 300));
end;
$$;

revoke all on function public.inserir_log_acesso(uuid, text) from public, anon, authenticated;

-- Chamada pelo app: 'login' (usuário autenticado) ou 'cadastro' (logo após criar a conta, ainda sem sessão
-- se a confirmação de e-mail estiver ligada; vale só para uma conta criada há menos de 10 minutos e sem log).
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
    -- evita duplicar o registro quando o client repete a chamada em seguida
    if exists (
      select 1 from public.logs_acesso
      where user_id = v_user_id and evento = 'login' and criado_em > now() - interval '10 seconds'
    ) then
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

-- A exclusão da conta passa a deixar o seu registro antes de apagar o usuário.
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

  perform public.inserir_log_acesso(v_user_id, 'exclusao_conta');
  delete from auth.users where id = v_user_id;
end;
$$;

revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

-- Apaga os registros com mais de 6 meses, todo dia às 03:17.
create or replace function public.limpar_logs_acesso()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_apagados integer;
begin
  delete from public.logs_acesso where criado_em < now() - interval '6 months';
  get diagnostics v_apagados = row_count;
  return v_apagados;
end;
$$;

revoke all on function public.limpar_logs_acesso() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'limpar-logs-acesso';
select cron.schedule('limpar-logs-acesso', '17 3 * * *', 'select public.limpar_logs_acesso();');
