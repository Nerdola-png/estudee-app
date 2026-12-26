-- Troca de matéria no painel de criadores; a matéria anterior fica em meta.materia_no_painel.
create function public.admin_definir_materia(p_questao_id uuid, p_materia_id integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.materias where id = p_materia_id) then
    raise exception 'Matéria não encontrada.' using errcode = 'P0002';
  end if;
  update public.questoes
  set meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object('materia_no_painel', jsonb_build_object('por', auth.uid(), 'em', now(), 'anterior', materia_id)),
      materia_id = p_materia_id::smallint
  where id = p_questao_id;
  if not found then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_definir_materia(uuid, integer) from public, anon;
grant execute on function public.admin_definir_materia(uuid, integer) to authenticated;
