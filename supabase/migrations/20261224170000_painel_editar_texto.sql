-- Correção do enunciado e das alternativas no painel; as versões anteriores ficam em meta.texto_no_painel.
create function public.admin_editar_texto(p_questao_id uuid, p_enunciado text, p_alternativas jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_questao public.questoes%rowtype;
  v_enunciado text := btrim(coalesce(p_enunciado, ''), E' \t\r\n');
  v_alternativas jsonb;
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  select * into v_questao from public.questoes where id = p_questao_id for update;
  if not found then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;
  if v_enunciado = '' or char_length(v_enunciado) > 20000 then
    raise exception 'O enunciado não pode ficar vazio nem passar de 20000 caracteres.' using errcode = '22023';
  end if;
  -- Só o texto muda: as letras, a ordem e a quantidade de alternativas continuam as mesmas.
  if exists (
    select 1 from jsonb_array_elements(v_questao.alternativas) as a
    where btrim(coalesce(p_alternativas->>coalesce(a->>'key', a->>'letra'), ''), E' \t\r\n') = ''
  ) then
    raise exception 'Nenhuma alternativa pode ficar vazia.' using errcode = '22023';
  end if;
  select jsonb_agg(
    jsonb_set(a, '{texto}', to_jsonb(btrim(p_alternativas->>coalesce(a->>'key', a->>'letra'), E' \t\r\n'))) order by ordem
  ) into v_alternativas
  from jsonb_array_elements(v_questao.alternativas) with ordinality as t(a, ordem);

  update public.questoes
  set enunciado = v_enunciado,
      alternativas = v_alternativas,
      meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object('texto_no_painel',
        coalesce(meta->'texto_no_painel', '[]'::jsonb) || jsonb_build_object(
          'por', auth.uid(), 'em', now(), 'enunciado', v_questao.enunciado, 'alternativas', v_questao.alternativas))
  where id = p_questao_id;
end;
$$;

revoke all on function public.admin_editar_texto(uuid, text, jsonb) from public, anon;
grant execute on function public.admin_editar_texto(uuid, text, jsonb) to authenticated;
