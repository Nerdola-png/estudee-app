-- Acesso ao painel de criadores. Roda em transação e desfaz tudo no final.
begin;

do $$
declare
  v_funcao text;
begin
  foreach v_funcao in array array[
    'public.registrar_presenca()',
    'public.eh_administrador()',
    'public.admin_obter_resumo()',
    'public.admin_obter_questao(text)',
    'public.admin_definir_questao_ativa(uuid,boolean)'
  ] loop
    if has_function_privilege('anon', v_funcao, 'EXECUTE') then
      raise exception 'Anonymous users can execute %.', v_funcao;
    end if;
    if not has_function_privilege('authenticated', v_funcao, 'EXECUTE') then
      raise exception 'Authenticated users cannot execute %.', v_funcao;
    end if;
  end loop;

  if has_table_privilege('authenticated', 'public.administradores', 'SELECT,INSERT,UPDATE,DELETE')
    or has_table_privilege('anon', 'public.administradores', 'SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'App users can access administradores.';
  end if;

  if has_table_privilege('authenticated', 'public.presenca_usuarios', 'SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'App users can access presenca_usuarios directly.';
  end if;
end;
$$;

-- Usuário logado que não é criador: todas as RPCs do painel recusam.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

do $$
begin
  if public.eh_administrador() then
    raise exception 'Unknown user is treated as administrator.';
  end if;

  begin
    perform public.admin_obter_resumo();
    raise exception 'Non-admin read the summary.';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.admin_obter_questao('00001');
    raise exception 'Non-admin read a question with its answer.';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.admin_definir_questao_ativa(gen_random_uuid(), false);
    raise exception 'Non-admin changed a question.';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;

-- Criador: lê o resumo e a questão, desativa, reativa e registra presença.
select set_config('request.jwt.claims', json_build_object('sub', (select user_id from public.administradores limit 1), 'role', 'authenticated')::text, true);
set local role authenticated;

do $$
declare
  v_questao jsonb;
begin
  if not public.eh_administrador() then
    raise exception 'Administrator not recognized.';
  end if;

  perform public.registrar_presenca();
  if (public.admin_obter_resumo()->>'online_agora')::int < 1 then
    raise exception 'Presence was not counted as online.';
  end if;

  v_questao := public.admin_obter_questao('02318');
  if v_questao->>'codigo' <> '02318' or v_questao->>'gabarito' is null and not (v_questao->>'anulada')::boolean then
    raise exception 'Unexpected question payload: %', v_questao;
  end if;

  perform public.admin_definir_questao_ativa((v_questao->>'id')::uuid, false);
  if (public.admin_obter_questao('02318')->>'ativo')::boolean then
    raise exception 'Question was not deactivated.';
  end if;

  perform public.admin_definir_questao_ativa((v_questao->>'id')::uuid, true);
  if not (public.admin_obter_questao('02318')->>'ativo')::boolean then
    raise exception 'Question was not reactivated.';
  end if;

  begin
    perform public.admin_obter_questao('99999');
    raise exception 'Missing question did not fail.';
  exception when no_data_found then null;
  end;
end;
$$;

reset role;
select 'ok' as painel_criadores;
rollback;
