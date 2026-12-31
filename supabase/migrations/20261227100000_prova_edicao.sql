-- Exames com mais de uma aplicação no ano (ENAM): a edição entra na unicidade da prova.
alter table public.provas add column edicao smallint not null default 1 check (edicao between 1 and 9);
comment on column public.provas.edicao is 'Ordem da aplicação no ano (ENAM: 1, 2, 3); 1 quando há uma só.';
alter table public.provas drop constraint provas_banca_id_ano_cargo_id_estado_dia_key;
alter table public.provas add constraint provas_banca_id_ano_cargo_id_estado_dia_edicao_key
  unique (banca_id, ano, cargo_id, estado, dia, edicao);
