-- MPU é concurso nacional; 32 provas de analista (FGV_MPU2025) entraram como RS.
update public.questoes set estado_prova = 'Nacional'
where estado_prova = 'RS' and prova_id in (select id from public.provas where nome like '%(FGV\_MPU2025\_%' and estado = 'RS');
update public.provas set estado = 'Nacional', nome = replace(nome, ' FGV RS 2025 ', ' FGV Nacional 2025 ')
where nome like '%(FGV\_MPU2025\_%' and estado = 'RS';
