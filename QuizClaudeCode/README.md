# Quiz Claude Code

Quiz web em português, com perguntas de verdadeiro ou falso, que avalia o conhecimento sobre o Claude Code em 3 fases (iniciante, intermediário e avançado). Cada resposta é registrada de forma anônima no Supabase, por meio de uma Vercel Function, para análise da interação com o quiz.

A especificação completa está em [`prd.md`](prd.md).

## Requisitos

- Node.js 24 (a mesma versão fixada no `package.json` para a Vercel; sem pacotes npm, sem build)
- Para o registro: um projeto no Supabase com as migrações de `supabase/migrations/` aplicadas

## Configuração local

```bash
cp .env.example .env.local   # preencha SUPABASE_URL e SUPABASE_SECRET_KEY do projeto de DESENVOLVIMENTO
npm run dev                  # http://localhost:3000
```

Sem as variáveis do Supabase, o quiz funciona normalmente, e os eventos de registro ficam na fila do navegador. O servidor local usa os mesmos headers de segurança da produção, lidos do `vercel.json`.

## Comandos

| Comando | Função |
|---|---|
| `npm test` | Executa os testes |
| `npm run validar` | Valida o banco de perguntas (`-- --publicacao` exige as 60 aprovadas) |
| `npm run revisao` | Gera `docs/revisao-perguntas.md` |
| `npm run dev` | Serve o site e a API localmente |
| `npm run sincronizar-perguntas` | Atualiza a tabela `perguntas` do Supabase de desenvolvimento (`-- --producao` usa a produção; veja abaixo) |
| `npm run simular` | Grava tentativas fictícias no Supabase de desenvolvimento (recusa-se a rodar sem `QUIZ_AMBIENTE=desenvolvimento`) |

## Publicação

O site estático (`public/`) e a função `api/eventos.js` são publicados juntos na Vercel. A configuração está no `vercel.json`: sem framework, sem instalação e sem build, com `public/` como saída, o `perguntas.json` incluído no pacote da função (para a correção no servidor) e os headers de segurança (CSP limitada a `'self'`, `nosniff` e `Referrer-Policy`).

Dados de teste e simulações nunca vão para a produção: use um projeto do Supabase para desenvolvimento e outro para produção.

### 1. Supabase de produção

1. Crie um projeto novo no [Supabase](https://supabase.com/dashboard). Escolha uma região próxima do público (por exemplo, São Paulo, `sa-east-1`) e guarde a senha do banco em local seguro.
2. No **SQL Editor**, rode o conteúdo de `supabase/migrations/001_esquema.sql` e depois o de `supabase/migrations/002_views.sql`, nessa ordem. As duas podem ser reaplicadas sem perder dados.
3. Em **Project Settings → API Keys**, copie a chave secreta (`sb_secret_...`). Em **Project Settings → Data API**, copie a URL do projeto (`https://<id>.supabase.co`).
4. Na raiz do quiz (`QuizClaudeCode/`), crie o arquivo `.env.producao.local`, que o Git ignora, com:

   ```bash
   SUPABASE_URL=https://<id-de-producao>.supabase.co
   SUPABASE_SECRET_KEY=sb_secret_...
   ```

5. Copie as perguntas aprovadas para a tabela `perguntas` da produção:

   ```bash
   npm run sincronizar-perguntas -- --producao
   ```

   Com `--producao`, o script lê só o `.env.producao.local` (nunca o `.env.local`) e exige as 60 perguntas aprovadas. A saída mostra o endereço do projeto: confira se é o de produção.

A chave secreta nunca vai para o Git, para `public/` nem para mensagens. A chave pública (`anon`/`publishable`) não é usada: o RLS bloqueia todo acesso por ela.

### 2. Vercel

1. Em [vercel.com/new](https://vercel.com/new), importe o repositório do GitHub.
2. Em **Root Directory**, escolha `QuizClaudeCode` (o repositório tem o quiz numa subpasta). O Framework Preset fica como **Other**, e os comandos de instalação e build ficam vazios: o `vercel.json` já define tudo.
3. Em **Environment Variables**, cadastre `SUPABASE_URL` e `SUPABASE_SECRET_KEY` do projeto de **produção**, marcando só o ambiente **Production**. Assim, as prévias (Preview) de outras branches não gravam no banco de produção: sem as variáveis, a API delas responde 503, e os eventos ficam na fila do navegador.
4. Clique em **Deploy**. Daí em diante, cada push na branch `main` publica uma nova versão de produção.
5. Opcional: em **Settings → Functions → Function Region**, escolha a região mais próxima da do Supabase (por exemplo, `gru1`, São Paulo, para um banco em `sa-east-1`). Isso reduz o tempo de cada gravação.

Depois de mudar as variáveis de ambiente, publique de novo (**Deployments → Redeploy**) para a função passar a usá-las.

### 3. Conferência depois de publicar

1. Abra o link da Vercel no celular e no computador e complete uma fase.
2. No SQL Editor do projeto de produção, confira se a tentativa chegou:

   ```sql
   select * from vw_resumo;
   select fase, acertos, aprovada, status from vw_tentativas order by iniciada_em desc limit 5;
   ```

   Os acertos e a aprovação devem ser iguais aos mostrados na tela. O arquivo `supabase/consultas-exemplo.sql` traz outras consultas prontas.
3. Confira os headers de segurança:

   ```bash
   curl -sI https://<seu-projeto>.vercel.app/ | grep -i -E "content-security|nosniff|referrer"
   ```

### Antes de divulgar

- Confira se o aviso de registro e a opção "Não registrar minhas respostas" bastam para o contexto de uso (LGPD e, em uso interno, as políticas da empresa).
- Confira os termos e os limites dos planos escolhidos. No plano gratuito do Supabase, por exemplo, um projeto pode ser pausado por inatividade.
- Para mudar uma pergunta depois da publicação: ela volta a `"rascunho"`, passa pela revisão (`npm run revisao`), é aprovada e, depois do push, é sincronizada de novo com `npm run sincronizar-perguntas -- --producao`.

---

Projeto educacional independente, sem vínculo oficial com a Anthropic.
