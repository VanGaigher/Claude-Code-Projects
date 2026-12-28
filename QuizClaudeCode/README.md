# Quiz Claude Code

Quiz web em português, com perguntas de verdadeiro ou falso, que avalia o conhecimento sobre o Claude Code em 3 fases (iniciante, intermediário e avançado). Cada resposta é registrada de forma anônima no Supabase, por meio de uma Vercel Function, para análise da interação com o quiz.

A especificação completa está em [`prd.md`](prd.md).

> **Status:** em construção. Siga o plano de construção da seção 8 do PRD.

## Requisitos

- Node.js 22 ou superior (sem pacotes npm)
- Para o registro: um projeto no Supabase (desenvolvimento) com as migrações de `supabase/migrations/` aplicadas

## Configuração local

```bash
cp .env.example .env.local   # preencha SUPABASE_URL e SUPABASE_SECRET_KEY
npm run dev                  # http://localhost:8000
```

Sem as variáveis do Supabase, o quiz funciona normalmente, e os eventos de registro ficam na fila do navegador.

## Comandos

| Comando | Função |
|---|---|
| `npm test` | Executa os testes |
| `npm run validar` | Valida o banco de perguntas (`-- --publicacao` exige as 60 aprovadas) |
| `npm run revisao` | Gera `docs/revisao-perguntas.md` |
| `npm run dev` | Serve o site e a API localmente |
| `npm run sincronizar-perguntas` | Atualiza a tabela `perguntas` do Supabase |
| `npm run simular` | Grava tentativas fictícias no Supabase de desenvolvimento |

## Publicação

Os passos de publicação na Vercel e de configuração do Supabase de produção serão descritos aqui na etapa 8.

---

Projeto educacional independente, sem vínculo oficial com a Anthropic.
