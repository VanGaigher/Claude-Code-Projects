# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado do projeto

O `prd.md` é a fonte da verdade: requisitos, regras do quiz, formatos de dados, critérios de aceite e o plano de construção em 8 etapas (seção 8). Conclua e verifique cada etapa antes de iniciar a seguinte. Ao criar código, siga a estrutura da seção 6.2 do PRD e atualize este arquivo quando os comandos ou a arquitetura deixarem de ser apenas planejados.

Etapas 1 a 7 concluídas: regras com testes, as 4 telas, o registro no Supabase (migrações aplicadas no projeto de desenvolvimento, que contém dados simulados) e as 60 perguntas reais em `public/data/perguntas.json`, revisadas e aprovadas pela responsável (`"status": "aprovada"`, banco versão 2). Uma pergunta nova ou alterada volta a `"rascunho"` e passa de novo pela revisão no `docs/revisao-perguntas.md`. A etapa 7 verificou todos os critérios de aceite da seção 7 do PRD (navegador em 320, 768 e 1280 px, só teclado, sem conexão, CSP e Lighthouse mobile com 98 a 100). Na etapa 8, o `vercel.json` (sem framework, instalação nem build, com `outputDirectory: "public"`, `includeFiles` do `perguntas.json` e os headers de segurança) e o passo a passo no `README.md` estão prontos. Falta a responsável criar o Supabase de produção e o projeto na Vercel; depois disso, testar o link final e conferir se as respostas chegam ao banco de produção. O `docs/evidencias-perguntas.json` guarda, para cada pergunta, a página em inglês e o trecho literal que comprova a resposta; o `gerar-revisao.mjs` o lê. Ao mudar uma pergunta, atualize também a evidência e rode `npm run revisao`.

O repositório Git (`VanGaigher/Claude-Code-Projects`) tem a raiz na pasta `Trilha Claude Code/`, e o quiz fica na subpasta `QuizClaudeCode/`. Os comandos `npm` rodam a partir de `QuizClaudeCode/`, e na Vercel o Root Directory é `QuizClaudeCode`. O remoto usa o alias SSH `github-pessoal`, e o e-mail dos commits está configurado só neste repositório.

Todo o texto voltado ao usuário, os comentários e a documentação ficam em português do Brasil. Os nomes de recursos do Claude Code continuam em inglês (hooks, skills, subagents).

## Comandos (seção 6.6 do PRD)

Já funcionam: `npm test`, `npm run validar`, `npm run revisao`, `npm run sincronizar-perguntas` (sem flag, lê o `.env.local` e exige `QUIZ_AMBIENTE=desenvolvimento`; com `-- --producao`, lê só o `.env.producao.local` e exige as 60 aprovadas; marca como `removida` o que saiu do JSON), `npm run dev` (http://localhost:3000, com os headers de segurança lidos do `vercel.json`, a fonte única deles; sem `SUPABASE_URL` e `SUPABASE_SECRET_KEY` no `.env.local`, a API responde 503 e os eventos ficam na fila) e `npm run simular` (aceita `-- --participantes N --semente S`). As migrações de `supabase/migrations/` são aplicadas em ordem no SQL Editor do Supabase e podem ser reaplicadas; `supabase/consultas-exemplo.sql` traz consultas prontas sobre as views.

```bash
npm test                                  # todos os testes (node --test)
node --test tests/quiz.test.js            # um arquivo de teste
node --test --test-name-pattern="sorteio" # testes pelo nome
npm run validar                           # valida public/data/perguntas.json
npm run validar -- --publicacao           # exige as 60 perguntas com status "aprovada"
npm run revisao                           # gera docs/revisao-perguntas.md
npm run dev                               # scripts/dev-server.mjs: serve public/ e api/, lê .env.local
npm run sincronizar-perguntas             # upsert da tabela perguntas no Supabase
npm run simular                           # tentativas fictícias; só com QUIZ_AMBIENTE=desenvolvimento
```

Não há build, framework nem pacotes npm, nem no front-end nem na função. Não adicione dependências.

## Arquitetura

Há três camadas:

1. **Front-end estático** (`public/`): ES modules puros. `quiz.js` (sorteio, nota, desbloqueio) e `diagnostico.js` (nível e resultado por tema) são funções puras, sem DOM, `localStorage` nem rede. A aleatoriedade, os IDs e o relógio entram como parâmetros, para os testes serem determinísticos. `storage.js` guarda o progresso na chave `quiz-claude-code` do `localStorage`, e `ui.js` renderiza as 4 telas.
2. **Vercel Function** (`api/eventos.js`, com a lógica pura em `lib/eventos.js`): recebe lotes de eventos, valida, **corrige as respostas no servidor** a partir do `perguntas.json` do mesmo deploy (incluído via `includeFiles` no `vercel.json`) e grava no Supabase pela API REST com `fetch`. A finalização da tentativa usa a função SQL `finalizar_tentativa` via `rpc`.
3. **Supabase/Postgres** (`supabase/migrations/`): tabelas `participantes`, `tentativas`, `respostas` e `perguntas`, além das views de análise `vw_*`. RLS ativo, sem políticas para `anon`/`authenticated`: só a chave secreta acessa.

Fluxo de registro: o navegador gera um `participanteId` anônimo (`crypto.randomUUID()`) e coloca cada evento (`tentativa_iniciada`, `resposta`, `tentativa_finalizada`, `tentativa_descartada`) na `filaEnvio` do `localStorage`, enviada em lotes para `POST /api/eventos`. **O registro nunca bloqueia o quiz**: em caso de falha, os eventos ficam na fila. A idempotência vem do `id` do evento e do estado da tentativa. O contrato completo dos eventos, da API e das tabelas está na seção 6.5 do PRD.

## Regras que não são óbvias

- Recusas de evento no SQL usam o SQLSTATE `QZ001` (a mensagem vira o `motivo` devolvido à API); qualquer outro erro vira "erro ao gravar o evento". Com status 200 ou 400 o navegador tira o lote da fila; com erro de rede ou 5xx, mantém.
- Os scripts (`dev`, `simular`, `sincronizar-perguntas`) carregam o `.env.local` ou o `.env.producao.local` com `scripts/ambiente.mjs`, em que o valor do arquivo prevalece sobre o terminal; não volte a usar `process.loadEnvFile`, que deixa uma variável exportada desviar a gravação para outro banco. O `package.json` fixa `engines.node` em `24.x`, porque a Vercel usa esse campo e `>=22` a levaria para a versão maior mais recente, não testada.
- O navegador nunca acessa o Supabase. A chave secreta só existe nas variáveis de ambiente da Vercel e no `.env.local`.
- `correta`, `acertos` e `aprovada` são sempre calculados no servidor; a nota nunca vem do cliente.
- Dados do JSON entram no DOM só por `textContent`, nunca por `innerHTML`. A CSP é `'self'`, então não use CDN nem recursos externos.
- Nada pode indicar acerto ou erro antes do fim da fase, nem por cor, som ou animação.
- Sorteio: 10 perguntas por tentativa, 2 por tema, de 4 a 6 verdadeiras. A 2ª tentativa usa as 10 perguntas que não saíram na 1ª. A aprovação exige 8 acertos em 10, e uma fase aprovada não volta a ser bloqueada (seção 4.3).
- Perguntas: escreva a partir da documentação oficial lida no momento (`https://code.claude.com/docs/en/<página>.md`), e não de memória. No campo `fonte`, use o link em português (`/docs/pt/<página>`). Os IDs são estáveis, e as perguntas entram com `"status": "rascunho"`. Afirmação e explicação são texto puro (vão para o DOM por `textContent`): o validador recusa crase, asterisco e os sinais de menor e maior.

## Paradas obrigatórias

- Só mude o status de uma pergunta para `"aprovada"` com a confirmação explícita da responsável pelo projeto.
- Peça confirmação antes de qualquer `git push`, publicação na Vercel ou alteração no banco de produção do Supabase.
- A criação dos projetos no Supabase e na Vercel e a configuração das credenciais são feitas pela responsável. Peça as credenciais de desenvolvimento quando chegar a etapa 4 do plano.
