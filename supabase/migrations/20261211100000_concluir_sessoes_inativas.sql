-- Conclui automaticamente os simulados abertos há mais de 48 horas sem atividade.
-- - Com ao menos uma resposta: vira 'finalizado' (as questões sem resposta ficam em branco) e entra nas estatísticas.
-- - Sem nenhuma resposta: vira 'abandonado'.
-- Roda de hora em hora por pg_cron. A função não é exposta ao client (sem grant para anon/authenticated).

create extension if not exists pg_cron;

create or replace function public.concluir_sessoes_inativas()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sessao record;
  v_acertos integer;
  v_pontos numeric(14, 2);
  v_respondidas integer;
  v_uf text;
  v_municipio text;
  v_agora timestamptz := clock_timestamp();
  v_total integer := 0;
begin
  for v_sessao in
    select id, user_id, ultima_atividade_em
    from public.sessoes
    where status = 'em_andamento'
      and ultima_atividade_em < v_agora - interval '48 hours'
    order by ultima_atividade_em
    for update skip locked
  loop
    select
      count(*) filter (where resposta is not null)::integer,
      count(*) filter (where correta is true)::integer,
      coalesce(sum(pontos), 0)::numeric(14, 2)
    into v_respondidas, v_acertos, v_pontos
    from public.sessao_questoes
    where sessao_id = v_sessao.id;

    if v_respondidas = 0 then
      update public.sessoes set status = 'abandonado' where id = v_sessao.id;
    else
      update public.sessoes
      set status = 'finalizado',
          acertos = v_acertos,
          pontos_total = v_pontos,
          finished_at = v_sessao.ultima_atividade_em,
          finalizada_em = v_sessao.ultima_atividade_em,
          filtros = filtros || jsonb_build_object('concluida_automaticamente', true)
      where id = v_sessao.id;

      -- mantém o ranking coerente com finalizar_sessao, para o caso de ele voltar a ser exibido
      select uf, municipio_ibge into v_uf, v_municipio
      from public.profiles where id = v_sessao.user_id;

      insert into public.ranking_pontos (
        user_id, periodo_tipo, periodo_inicio, pontos, uf, municipio_ibge, atualizado_em
      )
      values
        (v_sessao.user_id, 'geral', date '0001-01-01', v_pontos, v_uf, v_municipio, v_agora),
        (v_sessao.user_id, 'semanal', date_trunc('week', v_sessao.ultima_atividade_em)::date, v_pontos, v_uf, v_municipio, v_agora),
        (v_sessao.user_id, 'mensal', date_trunc('month', v_sessao.ultima_atividade_em)::date, v_pontos, v_uf, v_municipio, v_agora)
      on conflict (user_id, periodo_tipo, periodo_inicio)
      do update set
        pontos = public.ranking_pontos.pontos + excluded.pontos,
        uf = excluded.uf,
        municipio_ibge = excluded.municipio_ibge,
        atualizado_em = excluded.atualizado_em;
    end if;

    v_total := v_total + 1;
  end loop;

  return v_total;
end;
$$;

revoke all on function public.concluir_sessoes_inativas() from public, anon, authenticated;

-- uma vez por hora, no minuto 7 (evita o início da hora, quando muita coisa roda junta)
select cron.unschedule(jobid) from cron.job where jobname = 'concluir-sessoes-inativas';
select cron.schedule('concluir-sessoes-inativas', '7 * * * *', 'select public.concluir_sessoes_inativas();');
