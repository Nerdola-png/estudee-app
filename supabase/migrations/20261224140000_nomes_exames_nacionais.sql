-- Exames nacionais aparecem pelo nome do exame, não pelo cargo. Os slugs não mudam (os agentes usam o slug).
-- "Magistrado" era usado só pelo ENAM; o concurso de juiz usa "Juiz Substituto".
update public.cargos set nome = 'OAB' where slug = 'advogado' and nome = 'Advogado';
update public.cargos set nome = 'Exame Nacional da Magistratura' where slug = 'magistrado' and nome = 'Magistrado';
update public.provas set nome = regexp_replace(nome, '^Advogado —', 'OAB —') where foco = 'oab' and nome like 'Advogado —%';
update public.provas set nome = regexp_replace(nome, '^Magistrado —', 'Exame Nacional da Magistratura —') where foco = 'enam' and nome like 'Magistrado —%';
