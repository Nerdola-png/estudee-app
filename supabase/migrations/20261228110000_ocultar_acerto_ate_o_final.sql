-- Com o gabarito só no final, o servidor deixa de dizer antes da hora se a resposta foi certa.
-- 'acertou' segue no JSON como false (e 'acertos' como 0) para não quebrar clientes já publicados;
-- o valor real volta quando a sessão está finalizada.
do $mig$
declare
  v_def text;
  v_novo text;
begin
  select pg_get_functiondef('public.responder_questao(uuid, uuid, text, integer)'::regprocedure) into v_def;
  -- só os dois retornos sem gabarito têm 'finalizada' logo depois de 'anulada'
  if regexp_count(v_def, $r$'acertou', [^\r\n]+,\s+'anulada', v_status_gabarito = 'anulada',\s+'finalizada'$r$) <> 2 then
    raise exception 'responder_questao: trecho não encontrado';
  end if;
  v_novo := regexp_replace(v_def,
    $r$'acertou', ([^\r\n]+),(\s+'anulada', v_status_gabarito = 'anulada',\s+'finalizada')$r$,
    $s$'acertou', case when v_sessao.status = 'finalizado' then \1 else false end,\2$s$, 'g');
  execute v_novo;

  select pg_get_functiondef('public.carregar_sessao(uuid)'::regprocedure) into v_def;
  v_novo := regexp_replace(v_def,
    $r$(when not v_mostrar_gabarito_agora then jsonb_build_object\(\s+'acertou', )sq\.correta,$r$,
    $s$\1case when v_sessao.status = 'finalizado' then sq.correta else false end,$s$);
  v_novo := replace(v_novo,
    $a$'acertos', coalesce(v_sessao.acertos, 0),$a$,
    $b$'acertos', case when v_mostrar_gabarito_agora or v_sessao.status = 'finalizado' then coalesce(v_sessao.acertos, 0) else 0 end,$b$);
  if v_novo not like '%else false end%' or v_novo not like '%coalesce(v_sessao.acertos, 0) else 0 end%' then
    raise exception 'carregar_sessao: trecho não encontrado';
  end if;
  execute v_novo;
end
$mig$;
