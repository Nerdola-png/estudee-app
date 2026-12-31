# CLAUDE.md — Estudee

Plataforma web de simulados gamificados para concursos públicos, com questões de provas anteriores (parte delas com comentário, da banca ou gerado por IA), pontuação calculada no servidor e ranking.

Este arquivo é a fonte de verdade para o Claude Code. Se um pedido conflitar com ele, avise antes de implementar. Itens marcados **(em aberto)** não devem ser assumidos: pergunte.


## 1. Documentos e qual vale mais

Este arquivo substitui o antigo `CLAUDE2.md`, o relatório de pontuação e a auditoria de 2026-11-06 (removidos do repositório). As decisões de produto e de segurança desses documentos estão incorporadas nas seções 4, 5 e 7.

1. `supabase/migrations/` — **fonte de verdade do schema e das regras no banco.**
2. Este arquivo — regras de produto e de código.
3. `AGENTS.md` — o Next.js deste projeto tem mudanças em relação ao que você conhece. Leia o guia relevante em `node_modules/next/dist/docs/` antes de mexer em rota, middleware ou cache.

**Desatualizado (não seguir):** `src/docs/Estudee_Especificacao_Produto.docx` (ainda fala em "10 pontos por acerto", `respostas`, `logs_acesso`, e anúncios).

## 2. Produto

O usuário monta um simulado (filtros → tamanho), responde questão por questão, vê a correção (e o comentário, quando houver) logo após cada resposta e, **ao finalizar**, vê seus pontos, acertos e desempenho por matéria. Os pontos alimentam o ranking.

Diferenciais: pontuação variável (dificuldade, tempo, sequência de acertos), streak diário de estudo (planejado, ainda não implementado), ranking local/estadual/nacional. O comentário (justificativa oficial da banca ou texto gerado por um agente de IA) é um complemento, **não uma obrigação** (decidido em 31/12): nenhum texto público pode prometê-lo.

**Planos** (valores e limites vivem no banco, em `planos_config`, nunca no código):

| | Gratuito | Premium | Max |
|---|---|---|---|
| Questões respondidas por semana | 40 | 250 | sem limite |
| Máximo por simulado | 40 | 100 | 200 |
| Pontos acumulam | sim | sim | sim |
| Revisar o caderno de erros | não (vê a contagem) | sim | sim |
| Ver a lista do ranking (nacional, UF, município) | não | sim | sim |
| Ver a própria posição (limitada) | sim | sim | sim |

**Cota semanal:** a semana vai de segunda 00:00 a domingo 23:59 em America/Sao_Paulo e só conta questão **respondida** (revisar de novo também conta; questão apenas exibida não). Simulado vai de 5 questões até o menor entre o que sobra da semana e o máximo do plano. iniciar_sessao valida o tamanho e esponder_questao bloqueia nova resposta quando a cota acabou (erro 53400); obter_cota_semanal() alimenta o widget do dashboard e a tela de filtros. Limites vivem em planos_config (limite_semanal, nulo = sem limite; max_por_simulado); 	amanhos_permitidos ficou sem uso. O Premium só é mencionado ao usuário quando a cota acaba e no caderno de erros. Prova completa (planejada) não consumirá a cota.

Premium vende **recursos adicionais da plataforma**, nunca "acesso a um banco de questões exclusivo" (direitos autorais). Vale para landing, checkout e qualquer texto de UI.

**Regras de texto público (landing, metadata, termos, UI):**
- A proposta é "questões de provas anteriores para concursos públicos, exames e vestibulares". Não anunciar questões comentadas. O comentário é chamado apenas de "comentário", sem o adjetivo "original".
- Não é necessário dizer que o comentário é gerado por IA, mas **nenhum texto pode afirmar autoria humana**: evitar "da equipe", "feitos por quem já passou", "por aprovados", "curadoria de especialistas".
- Não citar BM-RS, PC-RS ou Brigada Militar como foco do produto. Não prometer funcionalidade que o app não tem **e que não esteja planejada**. O streak diário e os filtros por cargo e estado são planejados, então o `LeftPanel` (login e cadastro) pode anunciá-los; anúncios no plano gratuito ainda dependem de decisão.

**Foco de conteúdo:** concursos públicos para carreiras **jurídicas, policiais, bancárias e outras de nível médio e superior**. Não há restrição a um órgão ou estado específico.

Lacunas do schema para esse foco: `carreiras` e `cargos` só têm `nome` e `slug` (não existe campo de **nível de escolaridade**, médio ou superior), e a tela de filtros hoje só filtra por banca e matéria. Filtros por carreira, cargo, nível, ano e estado são **fatias futuras**: propor plano e migration antes de implementar.

## 3. Fluxo do usuário e rotas

`/filtros` → `/estudar?sessao=<uuid>` → `/resultado?sessao=<uuid>`

**Novo simulado em etapas (26/12):** `/filtros` pergunta primeiro o que estudar (`?tipo=concurso|vestibular|enem|exame`) e só então mostra os filtros daquele tipo; o sorteio (`iniciar_sessao.p_categoria`) e as provas completas ficam limitados à escolha. A categoria vem de `categoria_questao(foco, cargo_id)`: todo foco que não é concurso nem vestibular é exame nacional. Migration `20261226120000`.

- `/estudar` **é** a tela do simulado (não existe `/simulado`).
- Sem `?sessao=`, `/estudar` retoma a sessão em andamento (`obter_sessao_em_andamento`) ou orienta a criar uma nova.
- Rotas privadas: `/dashboard`, `/estudar`, `/filtros`, `/resultado`, `/perfil`, `/estatisticas`, `/checkout/premium`, `/auth/reset-password`, `/criadores` (só administradores).
- Rotas públicas: `/`, `/login`, `/cadastro`, `/termos`, `/privacidade`.
- A barra lateral (foto, perfil e navegação) vem de `(private)/layout.tsx` via `CascaPrivada`; `/estudar` e `/auth` ficam sem ela. Telas privadas não repetem logo nem "Voltar ao painel".

## 4. Pontuação (versão 1)

Calculada **no Postgres**, a cada resposta, pela função pura `calcular_pontos` (IMMUTABLE, sem acesso a tabelas). **Exibida ao usuário somente após `finalizar_sessao` + `obter_resultado`.**

```
pontos = base × (1 + bonus_tempo) × mult_sequencia      (só para acertos; erro vale 0, sem negativo)

base           = 100 × peso_dificuldade                  (peso de 1 a 3)
bonus_tempo    = 0,10 × max(0, 1 − t / t_ref)            (0 se t > 3 × t_ref)
mult_sequencia = min(1 + 0,1 × (sequencia − 1), 1,5)
```

Regras:
- `t` é medido **no servidor** (`exibida_em` → resposta). O tempo enviado pelo client é só informativo (`registrar_tempo_ativo`) e **nunca** entra na fórmula.
- `t_ref_segundos` é por questão (vem do CSV/seed; padrão 30). Evoluir para a mediana real dos usuários é **(em aberto)**.
- `sequencia` = acertos seguidos dentro da sessão, na ordem de resposta no servidor; zera no erro. **Não confundir com o streak diário** (dias consecutivos de estudo; seção 7).
- O cálculo ocorre uma vez, na primeira resposta; retries devolvem o resultado já gravado.
- Cada resposta grava os componentes (`pontos_base`, `bonus_tempo`, `mult_sequencia`, `pontos`) e `formula_versao`. Mudar a fórmula = nova versão, nunca sobrescrever a antiga.
- **Anti-farm:** só o **primeiro acerto de cada questão por usuário** pontua no ranking (`questoes_pontuadas`, PK `user_id + questao_id`).
- Questão `anulada` conta como acerto após uma alternativa válida e exibe aviso.
- A UI do simulado **nunca** mostra pontos, "+N pts" ou placar parcial. Mostra progresso, contador de tempo cumulativo e neutro, e correção/comentário. Evitar texto que sugira velocidade.

## 5. Arquitetura e segurança (não negociável)

1. **Correção no servidor.** Gabarito e comentário só saem pela RPC `responder_questao`, depois de o usuário responder. `questoes.gabarito` e `justificativa` não têm grant de leitura.
2. **Pontos, sessões, assinaturas e ranking não são lidos direto pelo client.** Tudo passa por RPC `SECURITY DEFINER` com `set search_path = ''`, validação de `auth.uid()`, `REVOKE` de `public`/`anon` e `GRANT` explícito.
3. **Plano vem de `plano_atual_usuario()`** (tabela `assinaturas`, status e `periodo_fim`). A antiga coluna `profiles.plano` foi removida (24/12, migration `20261224180000`).
4. **Ranking e limites de plano são bloqueados no banco**, não só na UI (tamanho do simulado validado em `iniciar_sessao` e `responder_questao` contra `planos_config`).
5. **Ranking exige opt-in explícito** (`ranking_opt_in`, com nickname, UF e município preenchidos). Exibir apenas nickname e pontuação.
6. **Service role** só em servidor ou scripts locais (`.env.local`). Nunca no browser, nunca com prefixo `NEXT_PUBLIC_`. No client, só a anon key.
7. **Tabelas novas:** RLS ligado e grants explícitos desde a migration (`auto_expose_new_tables = false` já está no `config.toml`).
8. **Premium é Pix manual, fora do app.** A equipe confirma o pagamento e ativa com `npm run pix:ativar -- <user_id> <dias> <operador_id> [premium|max]` (RPC `registrar_assinatura_pix_manual`, só `service_role`). O client nunca ativa Premium nem informa comprovante, valor ou status.
9. **Não integrar** Stripe, checkout automático ou webhook nesta fase. Antes de cobrar, definir e publicar: chave Pix, valor, prazo, cancelamento, reembolso e canal de atendimento **(em aberto)**.
10. Data fetching em Server Components quando fizer sentido; mutações via RPC ou Server Actions; hooks do TanStack Query em `src/hooks/`.

## 6. Modelo de dados (resumo; detalhes nas migrations)

- Referência: `materias`, `bancas`, `cargos`, `carreiras`, `textos_base`.
- `questoes`: alternativas em JSONB (`key` A–E + `texto`), `gabarito`, `justificativa`, `ativo`, `status_gabarito`, `peso_dificuldade` (1–3), `t_ref_segundos`.
- `sessoes` e `sessao_questoes`: sessões e respostas **append-only** com tempo, sequência e componentes de pontos. Estatísticas derivam só de sessões **finalizadas**.
- `profiles`: dados de conta, `nickname` (único), `ranking_opt_in`, `uf`, `municipio_ibge` (código IBGE de 7 dígitos), avatar.
- `planos_config`, `assinaturas`: plano e tamanhos permitidos.
- `questoes_pontuadas`: controle anti-farm.
- `ranking_pontos`: agregados por usuário e período (`geral`, `semanal`, `mensal`), atualizados na finalização.
- Storage: bucket `avatars`, 5 MB (`src/schema/foto.ts`), JPEG/PNG/WebP, policies restritas ao próprio `auth.uid()`.

RPCs principais: `iniciar_sessao`, `carregar_sessao`, `responder_questao`, `registrar_tempo_ativo`, `finalizar_sessao`, `obter_resultado`, `obter_sessao_em_andamento`, `obter_estatisticas`, `obter_minha_posicao`, `obter_ranking`, `plano_atual_usuario`.

Regra: nunca guardar total agregado fora de `ranking_pontos`; estatísticas derivam do histórico de sessões.

## 7. Estado atual (atualize ao concluir cada fatia)

**Pronto:** login, cadastro (com avatar), recuperação e redefinição de senha, filtros com seleção múltipla de bancas e matérias, tamanhos por plano, simulado com retomada e contador de tempo ativo, resultado, dashboard com dados reais, estatísticas por matéria, perfil (nickname, opt-in, UF/município), ranking via RPC, página de Premium (Pix manual, informativa), `/termos` e `/privacidade`, scripts de seed e de ativação Pix, testes SQL de pontuação e acesso.

**PREFERÊNCIA DE GABARITO (corrigido em 13/11 e 14/11):** `responder_questao` foi restaurada a partir da versão pontuada de 07/11 (`20261113000000` corrige a `20261112000000`, que já estava aplicada em produção e criava a RPC com colunas inexistentes). Vale de novo: pontos pelo `calcular_pontos` (base, bônus de tempo e multiplicador de sequência), tempo medido no servidor, anti-farm por `questoes_pontuadas` e idempotência (retry devolve o resultado gravado; trocar a resposta é bloqueado). A única novidade é `mostrar_gabarito_agora`, guardada em `sessoes.filtros`: quando falsa, `responder_questao` e `carregar_sessao` não devolvem gabarito/comentário — só a tela de revisão (`obter_revisao`) mostra. `iniciar_sessao` ganhou o parâmetro `p_mostrar_gabarito_agora` e voltou a validar plano e filtros.

**SOBRECARGA DE RPC (corrigido em 14/11):** a `20261112000000` criou `iniciar_sessao` com `integer[]` e a `20261113000000` a reescreveu com `smallint[]`. Como `CREATE OR REPLACE` só substitui a função de assinatura idêntica, as duas coexistiram e o PostgREST falhava com **PGRST203** ("Could not choose the best candidate function"), impedindo qualquer simulado de começar. A `20261114000000` remove a sobrecarga legada. **Regra: nenhuma RPC do app pode ter mais de uma assinatura** — o PostgREST não desambigua overloads com os mesmos nomes de parâmetro e tipos diferentes. O teste `supabase/tests/responder_questao_scoring.sql` verifica isso.

**PONTUAÇÃO E RANKING OCULTOS DA INTERFACE (11/12):** para a fase de testes do site, o app não mostra pontos nem ranking: saíram o card de pontos e os "pontos" por simulado do dashboard, de `/estatisticas` e de `/resultado`, o item e a rota `/ranking`, e a seção Ranking (nickname e opt-in) do perfil. A Localização (UF e município) continua no perfil. **Nada mudou no banco:** `responder_questao` ainda calcula pontos e alimenta `ranking_pontos`, e as RPCs `obter_ranking` e `obter_minha_posicao` seguem existindo, para reativar depois (o código removido está no histórico do git). Landing, painel de login, `/termos` e `/privacidade` já foram atualizados; o texto do Premium (Pix) foi deixado como estava.

**LOGS, EXCLUSÃO DE CONTA E SIMULADOS PARADOS (11/12):** `excluir_minha_conta()` (authenticated) apaga `auth.users` e o resto sai por CASCADE; o app confirma a senha e apaga o avatar do Storage antes (`useExcluirConta`, seção Excluir conta do perfil). `logs_acesso` (service_role apenas, sem FK para o usuário) guarda cadastro, login e exclusao_conta com IP e user-agent lidos de `request.headers` pelas funções `registrar_log_acesso` (client) e `inserir_log_acesso` (interna); **retenção de 6 meses** (Marco Civil art. 15; confirmar com advogado, antes se falava em 5 anos), limpeza diária por pg_cron (`limpar_logs_acesso`). `concluir_sessoes_inativas()` roda de hora em hora (pg_cron) e conclui simulados com mais de 48 h sem atividade: com resposta vira `finalizado` (em branco = sem resposta, marca `filtros.concluida_automaticamente`), sem nenhuma vira `abandonado`. `abandonar_sessoes_inativas()` (30 dias) ficou obsoleta. Início de simulado não é logado.

**ENDURECIMENTO DE SEGURANÇA (11/12):** `handle_new_user()` não é mais executável por anon/authenticated (gatilho segue funcionando). Senhas novas exigem 10+ caracteres com letra e número (cadastro e redefinição; login aceita as antigas). `next.config.ts` envia CSP, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy e HSTS; a CSP libera só o próprio site, o Supabase e a API de municípios do IBGE, então **qualquer serviço externo novo (analytics, CAPTCHA, fontes, vídeo) precisa entrar na CSP**. `registrar_log_acesso` grava no máximo 20 logins por usuário por hora; `questoes_set_updated_at` tem `search_path` fixo; o middleware protege também `/revisao` e `/auth/reset-password` (os dois fluxos de redefinição passam por `/auth/callback`). Pendente no painel do Supabase: confirmação de e-mail obrigatória e URLs de redirecionamento só de produção, proteção contra senhas vazadas, CAPTCHA e limites de taxa de Auth.

**PROVA COMPLETA (23/12):** migration `20261223110000_prova_completa` (aplicada). Só planos pagos. `listar_provas_completas()` devolve as provas com todas as questões previstas ativas (`total_questoes` = ativas); `iniciar_prova_completa(prova_id)` monta a sessão (`modo = 'prova_completa'`, `prova_id`, `prazo_fim` = início + 3 min por questão, questões fixas por `numero`, sem sorteio, gabarito só no final). Fora da cota semanal (`obter_cota_semanal`, `iniciar_sessao` e `responder_questao` ignoram esse modo). Cronômetro regressivo no cliente ancorado no relógio do servidor (`carregar_sessao` devolve `agora_servidor`); ao zerar só mostra um aviso amarelo com OK e o simulado segue; respostas após o prazo ficam com `sessao_questoes.fora_do_tempo` e o resultado avisa quantas. Sem pausa; a regra de 48 h continua; `finalizar_sessao` ainda exige todas as questões respondidas. **Tempo da prova (26/12):** 3 minutos por questão (migration `20261226100000_prova_completa_tempo_por_questao`), no lugar do tempo oficial, que incluía redação/discursiva ainda fora do site. `provas.duracao_minutos` guarda o tempo oficial (agente `agentes/agente_downloads/duracao.py`), sem uso pelo app. **Idioma e dia (26/12, ENEM):** migration `20261226110000_prova_completa_idioma_e_dia`. `questoes.idioma` (ingles/espanhol; nulo nas demais) e `provas.dia` (0 = prova única; 1 e 2 = ENEM; entra na unicidade banca+ano+cargo+estado). **Edição (27/12, ENAM):** migration `20261227100000_prova_edicao`. `provas.edicao` (ordem da aplicação no ano; 1 quando há uma só) completa a unicidade banca+ano+cargo+estado+dia; o nome da prova identifica a edição ("2024.1, reaplicação"). ENAM no banco: 2024.1, 2024.1 reaplicação, 2024.2, 2025.1, 2025.2 e 2026.1 (480 questões). `iniciar_prova_completa(prova_id, idioma)` exige a escolha quando a prova tem os dois e deixa o outro de fora; `total_questoes` conta um idioma só (1º dia do ENEM: 95 questões ligadas, 90 respondidas). `listar_provas_completas()` devolve `idiomas`. Simulados comuns sorteiam os dois idiomas. **Questões compartilhadas (23/12):** questões idênticas em vários cargos existem uma vez em `questoes` (hash único) e ficam presas à primeira prova; a tabela `prova_questoes` (migration `20261223120000`, só `service_role` e funções `SECURITY DEFINER`) liga cada prova a todas as suas questões, e `listar_provas_completas`/`iniciar_prova_completa` leem dela. Agentes novos devem gravar o vínculo ao inserir. Das 138 provas, 132 têm todas as questões ativas. **Extrator (24/12):** corrigido em agente_questoes (alternativa E no rodapé, item tipo C do CEBRASPE, enunciado vazio, comando do grupo no texto-base, fonte Symbol). Fórmula que o PDF não permite ler vira recorte do caderno em `imagens` (flag `formula_em_imagem`); a varredura dos 164 cadernos corrigiu 72 questões no banco (backups em `agente_questoes/saida/backup_*_20261224.json`). Em 24/12 o comando de 2.418 questões do CEBRASPE foi juntado ao texto-base (o app não exibe `meta.comando`). Faltam as de revisão (CEBRASPE e MPU, cujo tempo inclui a discursiva) e as sem dado (UFV PASES, OAB, FUNDATEC 1012 e 930). Os analistas da Polícia Penal RS (FUNDATEC 1092) têm 300 min que provavelmente incluem a discursiva. A landing tem a seção `#prova-completa` (`ProvaCompletaDemo`, cronômetro de exemplo), sem prometer ranking nem preço.

**PAINEL DE CRIADORES (24/12):** rota `/criadores`, migration `20261224100000_painel_criadores` (aplicada). Administradores ficam em `administradores` (sem acesso pelo app; incluir ou remover só por SQL/service_role). RPCs `eh_administrador`, `admin_obter_resumo`, `admin_obter_questao` (por `codigo`, com gabarito; não cria sessão nem consome cota) e `admin_definir_questao_ativa` (registra quem alterou em `meta.alterada_no_painel`); todas recusam quem não é administrador (`42501`), e é a exceção à regra 1 da seção 5. "Online agora" = `presenca_usuarios` atualizada a cada minuto por `registrar_presenca()` (`SinalPresenca`, rotas privadas). A questão é exibida pelos mesmos componentes do simulado (`QuestaoConteudo.tsx`). Teste: `supabase/tests/painel_criadores.sql`.

**REPORTES, BUSCA E COMENTÁRIO MANUAL (24/12):** migration `20261224120000_reportes_busca_comentario` (aplicada). "Reportar erro" no simulado e na revisão grava em `reportes_questao` (RPC `reportar_erro`: só questões que o usuário recebeu, 20 por dia, um aberto por questão). No painel: fila de reportes, busca por prova, número ou trecho (`admin_buscar_questoes`) e edição do comentário na própria tela (`admin_salvar_comentario`, pedido pelo dono do produto apesar de CMS estar fora de escopo na seção 9). Comentário escrito no painel fica com `justificativa_origem = 'professor'` e o anterior em `meta.comentario_no_painel`: **agentes e lotes não devem sobrescrever essa origem.** Teste: `supabase/tests/reportes_busca_comentario.sql`. A matéria também se ajusta no painel (`admin_definir_materia`, migration `20261224130000`; anterior em `meta.materia_no_painel`). Enunciado e alternativas também (`admin_editar_texto`, migration `20261224170000`; versões anteriores em `meta.texto_no_painel`; `conteudo_hash` não muda, para a reimportação não duplicar).

**DESTAQUES DA PROVA (24/12):** `enunciado`, `alternativas[].texto`, `textos_base.conteudo` e `justificativa` aceitam `**negrito**` e `<u>sublinhado</u>`; toda tela que mostra esses campos usa `TextoFormatado.tsx` (só essas duas marcas, sem HTML). O extrator marca pelo PDF (`agentes/agente_questoes/destaques.py`); para questões já gravadas, o mesmo script simula por código e só grava com `--gravar`. As marcas não entram no `conteudo_hash`.

**COMENTÁRIO OPCIONAL (31/12):** a maioria das questões ativas não tem `justificativa`, e isso não impede a publicação. Simulado e revisão só mostram o bloco de comentário quando ele existe; landing, metadata, login/cadastro e `/termos` não o prometem. Comentários já gravados permanecem como estão.

**CADERNO DE ERROS (31/12):** migration `20261231100000_caderno_de_erros` (aplicada). Rota `/caderno-de-erros`. Entra a questão ativa e não anulada cuja última resposta em sessão **finalizada** foi errada; sai quando o usuário acerta. `obter_caderno_erros()` devolve a contagem por matéria a todos; `iniciar_revisao_erros` (Premium e Max, a partir de 1 questão, erros mais antigos primeiro) cria sessão `modo = 'revisao_erros'`, que conta na cota semanal e **não pontua**. Teste: `supabase/tests/caderno_de_erros.sql`.

**COTA SEMANAL E PLANO MAX (23/12):** migration `20261223100000_cota_semanal` (já aplicada em produção). Planos `gratuito` (40/semana), `premium` (250) e `max` (sem limite, até 200 por simulado); `registrar_assinatura_pix_manual` ganhou `p_plano` (a de 3 parâmetros foi removida: nada de sobrecarga). UI: `SeletorQuantidade` (atalhos 10/20/30/40/60/100, campo livre, "usar o que sobra"), `CotaSemanalCard` (dashboard e filtros) e `useCotaSemanal`. Não há preço definido: nenhum texto traz valores. A prova completa (fora da cota) e sua seção na landing estão prontas (ver acima).

**LANDING, TEMA E COOKIES (23/12):** a página inicial tem animações leves (`Reveal`, flutuar, brilho; tudo parado com "reduzir movimento"), faixa de categorias, três vantagens e ilustrações SVG próprias (`Ilustracoes.tsx`). O site tem tema claro e escuro: as cores vivem em `--tema-*` no `globals.css` (escuro padrão; `html[data-tema="claro"]` troca os valores; botões e barras seguem no amarelo da marca e só o texto amarelo escurece; contornos em `--tema-contorno`), sem escolha vale o tema do sistema; a escolha (só claro ou escuro) fica no cookie `estudee-tema`, aplicado por um script no `<head>` antes da pintura. O `ThemeToggle` está no cabeçalho da landing, na barra lateral e, flutuante, nas telas sem barra (`BotaoTemaFlutuante`). O `CookieAviso` é informativo porque só usamos cookies essenciais (sessão Supabase, tema e a própria escolha); **ao incluir análise ou publicidade, trocar por consentimento com Aceitar/Recusar por categoria** e atualizar a seção Cookies de `/privacidade`. **O banco não tem questões de ENEM nem de concursos bancários, militares ou CFC:** não anunciar. Cobertura real (questões ativas por `foco`): concurso 7.636 (carreiras Jurídica, Judiciária e Policial), vestibular 149 (UnB e UFV), OAB 80 e ENAM 80; a faixa da landing mostra "OAB" e "Exames Nacionais" (hoje só o ENAM).

**EXAMES NACIONAIS (24/12):** o usuário vê o nome do exame, nunca o cargo: `cargos.nome` é "OAB", "ENEM" ou "Exame Nacional da Magistratura" (slugs `advogado`, `enem`, `magistrado` preservados para os agentes). Exame novo ganha cargo com o nome do exame. Concurso de juiz é "Juiz Substituto".

**FILTRO DE CARGO (24/12):** `cargos.corporacao` agrupa polícias (Civil, Militar, Penal, Federal, Rodoviária Federal, Bombeiro Militar) e jurídicos (Magistratura, Ministério Público, Defensoria Pública, Tribunal de Justiça), preenchida por gatilho pelo nome (`classificar_corporacao`; cargo novo de PF precisa ter "Polícia Federal" no nome). `listar_corporacoes()` devolve corporação + estado com questões ativas; `iniciar_sessao` aceita `p_cargos` ("Corporação" ou "Corporação|UF") e conta as questões compartilhadas via `prova_questoes`. Migration `20261224150000_filtro_cargos`.

**FILTROS DE ANO E ESCOLARIDADE (28/12):** migration `20261228100000_filtro_ano_escolaridade` (aplicada). `iniciar_sessao` aceita `p_anos` (por `questoes.ano`) e `p_escolaridades` (por `provas.escolaridade`, via `prova_questoes`); `listar_opcoes_simulado` devolve `anos` e `escolaridades`. A escolaridade é da prova: `questoes.escolaridade` não é confiável para concursos (tudo "nível superior"). Prova nova precisa ter `provas.escolaridade` preenchida, conferida no edital, senão fica fora do filtro.

**FILTRO DE VESTIBULAR (10/12):** `cargos.instituicao` guarda a sigla da universidade, preenchida por gatilho em cargos chamados "Vestibular <SIGLA> ...". `listar_vestibulares()` devolve as siglas com questões ativas, `iniciar_sessao` aceita `p_vestibulares` e as telas identificam a questão como "Vestibular <SIGLA>". Provas com estado "Nacional" não mostram estado.

**Pendências conhecidas:**
- `config.toml` aponta para `supabase/seed.sql`, que não existe (quebra `db reset`).
- Teste E2E em navegador com conta real nunca foi feito.
- Termos comerciais do Pix e licenciamento das questões de bancas.
- Pipeline do agente de IA ainda não documentado no repositório (formato de entrega, validações, quem estima `peso_dificuldade` e `t_ref_segundos`).
- 8 vulnerabilidades moderadas só em dev (cadeia do ESLint); manter `npm audit --omit=dev` limpo.
- **Streak diário: mantido no produto, mas não implementado.** Foi removido do schema da `Secondary` (não há mais `streak_dias` nem `streak_ultima_data` em `profiles`), embora o `LeftPanel` já o anuncie ("Sequência de estudos — não deixe o fogo apagar"). Regras em aberto na seção 8. Até haver decisão, **o streak não altera a pontuação**.
- Copy do foco antigo (BM-RS / PC-RS, "curadoria", "comentários da equipe") ainda presente em: lista `CONCURSOS` do cadastro, selo "Curadoria" e bloco "evitando volume vazio" em `/filtros`. Landing e metadata do site já foram atualizados.

## 8. Decisões em aberto

1. Anúncios no plano gratuito (previstos na especificação antiga; o texto antigo do CLAUDE proibia). **Não construir** até decidir.
2. Regras do streak diário (estilo Duolingo): o que conta como dia de estudo (responder ao menos uma questão ou finalizar um simulado), fuso horário (sugestão: America/Sao_Paulo), quando a sequência quebra, se há tolerância, se o streak influencia pontos ou ranking, e onde guardar (colunas em `profiles` ou tabela própria).
3. Posição de gratuitos: incluí-los no cálculo e restringir só a visualização é a recomendação atual.
4. Período padrão do ranking (geral, semanal ou mensal).
5. Reresolução de questão: hoje vale 0 no ranking; confirmar se deve valer valor reduzido.
6. Prazo de abandono e se respostas parciais consolidam pontos.
7. Origem da dificuldade: fixa no seed ou derivada da taxa de acerto.
8. Limite diário de questões para gratuitos.
9. Manter ou não o contador de sequência visível durante o simulado.
10. Revisão humana dos comentários antes de ativar a questão e canal de reporte de erro (seção 11).
11. Filtros por carreira, cargo, nível de escolaridade, ano e estado, e o modelo de dados do nível (seção 2).

## 9. Fora de escopo até decisão

- Anúncios, comunidade dentro do app, CMS, gateway de pagamento, PWA, apps Android/iOS.

## 10. Convenções de código

- TypeScript strict. Proibido `any`. Tipos do Supabase em `src/types/database.ts`, **regenerados após qualquer mudança de schema, antes de escrever código que use as tabelas**.
- UI e termos de domínio em PT-BR. Mensagens de erro de auth traduzidas.
- Pastas de rota em kebab-case; grupos `(public)` e `(private)`.
- Componentes em `src/app/components/` (`ui/` para shadcn e primitivos, raiz para custom). Pequenos e focados; extrair só com duplicação real.
- Formulários: React Hook Form + Zod; schemas em `src/schema/`.
- Estilo: só Tailwind v4 com os tokens de `globals.css` (`bg-surface`, `text-muted`, `bg-accent`...). Fontes via `next/font` (`font-bebas`, `font-sans`). Sem CSS inline nem arquivos CSS novos.
- Enunciado e comentário renderizados como markdown leve.
- Antes de criar rota ou componente, ler a skill relevante em `.claude/skills/` (`nova-rota`, `rota-layout-page`, `componentes-ui`, `react-hook-form`, `tanstack-query`, `frontend-design`).

## 11. Conteúdo e pipeline

**Origem das questões:** provas públicas já aplicadas. Toda questão exibida identifica banca e concurso de origem.

**Comentários (`justificativa`):** têm duas origens aceitas, registradas em `justificativa_origem`:
- `banca`: justificativa oficial publicada pela própria banca (respostas aos recursos ou gabarito comentado), sem os trechos administrativos sobre o recurso. É a preferida quando existe.
- texto próprio, gerado por um **agente de IA**, quando a banca não publica.

Os agentes ficam **fora deste repositório**; o contrato com o app é o CSV abaixo.

Regras para o agente e para o app:
- O gabarito vem da prova oficial da banca. O agente **nunca infere nem inventa gabarito**; se o gabarito oficial é desconhecido ou inconsistente, a questão entra com o `status_gabarito` correspondente e **não fica ativa**.
- O comentário, quando houver, é texto próprio ou a justificativa oficial da banca, sempre explicativo e coerente com o gabarito. **Nunca copiar** gabarito comentado de outras plataformas (QConcursos, Gran, TEC etc.).
- Questão anulada entra com `status_gabarito = anulada`.
- Questão ativa exige status de gabarito definitivo (ou anulada); o comentário é opcional. O seed rejeita o CSV inteiro se houver violação.

**Decidido:** a interface não precisa indicar que o comentário é gerado por IA (ver regras de texto público na seção 2).

**Em aberto (decidir antes de abrir para usuários reais):**
- Haverá revisão humana (total ou por amostragem) dos comentários antes de `ativo = true`? Comentário de IA errado em questão paga é risco de produto.
- Canal para o usuário reportar comentário ou gabarito errado.

**Entrada no banco:** CSV → `npm run seed -- <arquivo.csv>` (usa service role local). Colunas: `codigo`, `foco`, `tipo`, `banca_slug`, `materia_slug`, `cargo_slug`, `carreira_slug`, `estado_prova`, `ano`, `enunciado`, `alternativas`, `gabarito`, `justificativa`, `justificativa_alternativas`, `ativo`, `peso_dificuldade`, `t_ref_segundos`, `status_gabarito`.
- O script valida o CSV inteiro antes de importar, em lotes idempotentes por `codigo`.
- Ele **não cria** dados de referência: bancas, matérias, cargos e carreiras precisam existir antes. Slugs opcionais podem ficar vazios.
- `peso_dificuldade` (1 a 3) e `t_ref_segundos` também vêm do CSV; definir quem os estima (agente ou regra) é **(em aberto)**, pois alimentam a pontuação.

## 12. Comandos

- `npm run dev` / `npm run build` / `npm run lint`
- `npx supabase migration new <nome>` — nova migration
- `npx supabase migration up` — aplicar migrations locais sem reset
- `npx supabase gen types typescript > src/types/database.ts` — regenerar tipos
- `npx supabase db lint --schema public` — validar o schema
- `npx supabase db query --file supabase/tests/scoring_and_access.sql` — testes SQL de pontuação e grants
- `npx supabase db query --file supabase/tests/responder_questao_scoring.sql` — testes SQL de `responder_questao` (pontuação no servidor, idempotência, anti-farm, preferência de gabarito, revisão e grants)
- `npm run seed -- <arquivo.csv>` — importar questões
- `npm run pix:ativar -- <user_id> <dias> <operador_id> [premium|max]` — ativar plano pago após confirmar o Pix (padrão: premium)

## 13. Fluxo de trabalho

- Uma fatia vertical por vez, não o app inteiro.
- Mudança grande, ou que toque schema, pontuação, autenticação, planos ou ranking: **propor plano e esperar confirmação** antes de editar.
- Mudança de schema exige: migration versionada, regeneração de tipos e testes das RPCs/RLS afetadas.
- Toda RPC nova segue a seção 5 (item 2) e tem teste de grants (`anon` deve receber `42501`).
- Ao mexer na fórmula, atualizar a seção 4 e os testes de `calcular_pontos` (acerto instantâneo, em `t_ref`, acima de 3× `t_ref`; sequências de 1, 3 e 7; erro no meio da sequência).
- Ao concluir uma fatia, atualizar a seção 7.

## 14. Glossário

- **Banca:** organizadora da prova (FGV, CEBRASPE, FUNDATEC...)
- **Matéria:** disciplina (Direito Penal, Português...)
- **Gabarito:** alternativa correta
- **Justificativa / comentário:** explicação da questão, oficial da banca ou gerada pelo agente de IA
- **Sessão / simulado:** conjunto de N questões gerado pelos filtros
- **Sequência:** acertos seguidos dentro de uma sessão (multiplicador de pontos)
- **Streak diário / sequência de estudos:** dias consecutivos em que o usuário estudou (planejado; não confundir com a sequência de acertos)
- **Peso de dificuldade:** 1 a 3, define a base de pontos
- **t_ref:** tempo de referência da questão, usado no bônus de tempo
- **Anti-farm:** só o primeiro acerto de cada questão pontua
