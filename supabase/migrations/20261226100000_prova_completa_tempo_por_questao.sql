-- Tempo da prova completa: 3 minutos por questão, no lugar do tempo oficial (que inclui redação,
-- ainda fora do site). provas.duracao_minutos continua guardado, sem uso pelo app.
do $$
declare v_def text;
begin
  select pg_get_functiondef('public.iniciar_prova_completa(uuid)'::regprocedure) into v_def;
  v_def := replace(v_def, E'\r\n', E'\n');
  if position('select p.duracao_minutos, p.total_questoes' in v_def) = 0 then
    raise exception 'iniciar_prova_completa mudou: revisar a migration';
  end if;
  execute replace(v_def, 'select p.duracao_minutos, p.total_questoes', 'select (p.total_questoes * 3)::smallint, p.total_questoes');

  select pg_get_functiondef('public.listar_provas_completas()'::regprocedure) into v_def;
  v_def := replace(v_def, E'\r\n', E'\n');
  if position('''duracao_minutos'', p.duracao_minutos' in v_def) = 0 or position('where p.duracao_minutos is not null' in v_def) = 0 then
    raise exception 'listar_provas_completas mudou: revisar a migration';
  end if;
  v_def := replace(v_def, '''duracao_minutos'', p.duracao_minutos', '''duracao_minutos'', p.total_questoes * 3');
  execute replace(v_def, E'where p.duracao_minutos is not null\n      and p.total_questoes > 0', 'where p.total_questoes > 0');
end $$;
