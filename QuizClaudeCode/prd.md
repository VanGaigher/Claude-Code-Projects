# PRD: Quiz Claude Code

| | |
|---|---|
| **Versão** | 2.0: inclui o registro anônimo das respostas no Supabase |
| **Data** | 28/12/2026 |
| **Status** | Pronto para construção |
| **Consumidor deste documento** | Claude Code |

## 1. Resumo

Quiz web em português, com perguntas de verdadeiro ou falso, que avalia o conhecimento sobre o Claude Code. São 3 fases, do nível de negócio ao avançado. Cada fase tem 10 perguntas, e é preciso acertar 80% para liberar a seguinte. O gabarito comentado aparece ao fim de cada fase, e um diagnóstico por tema mostra o que a pessoa domina e o que precisa estudar.

É um site em HTML, CSS e JavaScript puros, sem login, publicado na Vercel. Cada pessoa recebe um identificador anônimo, e cada resposta, com a nota de cada tentativa, é gravada em um banco Postgres no Supabase por meio de uma Vercel Function. Com isso, a responsável pelo projeto consegue avaliar como as pessoas interagem com o quiz.

## 2. Negócio

### 2.1 Problema

O Claude Code atende perfis muito diferentes, e é difícil para cada pessoa saber em que nível está e o que estudar a seguir. A documentação oficial é extensa e não oferece uma forma rápida de autoavaliação.

### 2.2 Objetivo

1. Permitir que qualquer pessoa descubra, em poucos minutos por fase, seu nível de conhecimento sobre o Claude Code e os temas que precisa reforçar.
2. Permitir que a responsável pelo projeto avalie a interação com o quiz: quem avança, onde as pessoas desistem, quais perguntas e temas geram mais erros e quais perguntas parecem ambíguas.

### 2.3 Público

| Perfil | O que busca | Implicação |
|---|---|---|
| Pessoas de negócio | Entender o que é, para que serve e quais são os riscos | A fase 1 não pode exigir conhecimento de programação |
| Profissionais de dados | Usar a ferramenta no dia a dia | Exemplos de dados são bem-vindos nas fases 2 e 3 |
| Desenvolvedores | Dominar recursos avançados | A fase 3 precisa ser realmente desafiadora |
| Colegas de empresa | Nivelar a equipe | O acesso é por link, sem cadastro |
| Responsável pelo projeto | Avaliar o uso e a qualidade das perguntas | Dados anônimos no Supabase, consultados por views SQL prontas |

### 2.4 Critério de sucesso

O quiz está publicado, com um link compartilhável, e funciona do início ao fim no celular e no computador. Cada resposta confirmada é gravada no banco, e as views da seção 6.5 respondem às perguntas do objetivo 2.

### 2.5 Escopo

**Incluído**

- 3 fases com desbloqueio progressivo
- Banco de 60 perguntas, com sorteio a cada tentativa
- Gabarito comentado ao fim de cada fase
- Diagnóstico por tema
- Progresso salvo no navegador
- Visual gamificado e responsivo
- Identificação anônima de cada participante
- Registro de cada resposta e da nota de cada tentativa no Supabase, com correção no servidor
- Views SQL de análise e consultas de exemplo
- Aviso de registro e opção de não registrar as respostas

**Fora do escopo**

- Login, ranking e painel administrativo
- Cronômetro visível, certificado e compartilhamento em redes sociais
- Coleta de dados pessoais (nome, e-mail, IP) e ferramentas de analytics de terceiros
- Outros idiomas e outros formatos de pergunta

## 3. Experiência

### 3.1 Fluxo

```text
Início (mapa de fases)
  └─ Pergunta 1 a 10
       └─ Resultado da fase + gabarito comentado
            ├─ 8 ou mais acertos: medalha e próxima fase liberada
            ├─ 7 ou menos: tentar novamente
            └─ Diagnóstico por tema
```

### 3.2 Telas

**Início**
- Título, uma frase de apresentação e as regras: 10 perguntas por fase, 80% para avançar.
- Mapa com as 3 fases, cada uma em um dos estados: bloqueada, disponível, em andamento ou concluída, com a melhor nota.
- Botão principal de acordo com o progresso: "Começar", "Continuar" ou "Ver diagnóstico".
- Opção "Recomeçar do zero", com confirmação.
- Aviso curto: "Suas respostas são registradas de forma anônima para melhorar o quiz." Ao lado, o link "Saiba mais", que abre uma explicação do que é gravado e do que não é (seção 6.5), e o controle "Não registrar minhas respostas".
- Rodapé: "Projeto educacional independente, sem vínculo oficial com a Anthropic" e a data da última revisão das perguntas.

**Pergunta**
- Fase, número da pergunta e barra de progresso.
- Uma afirmação por vez e dois botões: "Verdadeiro" e "Falso".
- A pessoa seleciona, pode trocar a opção e confirma em "Próxima" ou, na última, em "Finalizar fase". Depois de confirmar, não é possível voltar.
- Nenhuma indicação de acerto ou erro antes do fim da fase, inclusive por cor, som ou animação.
- O registro da resposta acontece em segundo plano: não há carregamento, espera nem mensagem de erro de envio na tela.

**Resultado da fase**
- Nota (por exemplo, 8/10) e mensagem de aprovação ou de incentivo.
- Em caso de aprovação, medalha e animação curta de comemoração.
- Gabarito das 10 perguntas: afirmação, resposta dada, resposta correta, explicação e link para a documentação. As erradas aparecem primeiro.
- Ações: "Próxima fase" ou "Tentar novamente", e "Ver diagnóstico".

**Diagnóstico**
- Nível alcançado (seção 4.4).
- Acertos por tema, em número e barra, por exemplo "Contexto e memória: 5 de 6".
- Classificação de cada tema e links de estudo para os que precisam de reforço.
- Aviso de resultado parcial enquanto as 3 fases não tiverem sido respondidas.

### 3.3 Direção visual

- **Estilo:** gamificado, com mapa de fases, medalhas e cores vivas, mas com aparência adulta, adequada a um ambiente profissional.
- **Identidade:** cada fase tem cor e medalha próprias. Usar SVG criado para o projeto; não usar logotipos nem a identidade visual da Anthropic.
- **Animações:** curtas (até cerca de 300 ms nas transições; até 2 s na comemoração), desativadas com `prefers-reduced-motion`.
- **Textos:** português do Brasil, tom amigável e direto, sem culpar quem errou.
- **Layout:** mobile first, a partir de 320 px de largura, sem rolagem horizontal.

## 4. Regras do quiz

### 4.1 Fases

| Fase | Nível | Foco | Quem deve conseguir passar |
|---|---|---|---|
| 1 | Iniciante | Negócio: o que é, para que serve, onde roda, benefícios, limites e cuidados | Quem nunca programou, mas conhece a proposta da ferramenta |
| 2 | Intermediário | Uso diário: comandos, `CLAUDE.md`, modos de permissão, sessões, contexto | Quem usa a ferramenta com alguma frequência |
| 3 | Avançado | Hooks, subagents, skills, MCP, plugins, automação, permissões refinadas | Quem configura e estende a ferramenta |

### 4.2 Banco de perguntas

Os mesmos 5 temas aparecem nas 3 fases, com profundidade crescente.

| Tema | `id` | Fase 1 | Fase 2 | Fase 3 | Total |
|---|---|---|---|---|---|
| Conceitos e valor | `conceitos` | 4 | 4 | 4 | 12 |
| Uso no dia a dia | `uso` | 4 | 4 | 4 | 12 |
| Contexto e memória | `contexto` | 4 | 4 | 4 | 12 |
| Extensões e automação | `extensoes` | 4 | 4 | 4 | 12 |
| Segurança e permissões | `seguranca` | 4 | 4 | 4 | 12 |
| **Total** | | **20** | **20** | **20** | **60** |

Cada grupo de 4 perguntas (mesmo tema e mesma fase) tem 2 verdadeiras e 2 falsas.

### 4.3 Sorteio, nota e desbloqueio

1. Cada tentativa tem 10 perguntas da fase, sendo 2 de cada tema, em ordem aleatória.
2. Cada tentativa tem entre 4 e 6 afirmações verdadeiras. O número varia para que não seja possível deduzir respostas por contagem.
3. A 2ª tentativa usa as 10 perguntas que não saíram na 1ª, porque o gabarito da 1ª já foi mostrado. A partir da 3ª, o sorteio volta a usar as 20 perguntas.
4. A aprovação exige 8 acertos em 10. O número de tentativas é ilimitado.
5. A fase 1 começa liberada. As fases 2 e 3 são liberadas pela aprovação na anterior.
6. Uma fase aprovada continua aprovada, mesmo que uma nova tentativa tenha nota menor. Vale a melhor nota.
7. Ao fechar ou recarregar a página, a tentativa em andamento é retomada na mesma pergunta.

Quem responde ao acaso tem cerca de 5% de chance de fazer 8 ou mais acertos em uma tentativa.

### 4.4 Diagnóstico

**Nível alcançado**

| Situação | Nível |
|---|---|
| Nenhuma fase aprovada | Em aprendizado |
| Fase 1 aprovada | Iniciante |
| Fase 2 aprovada | Intermediário |
| Fase 3 aprovada | Avançado |

**Por tema:** somar os acertos da melhor tentativa de cada fase respondida (em caso de empate, a mais recente). Com as 3 fases, são 6 perguntas por tema.

| Acertos no tema | Classificação |
|---|---|
| 80% ou mais | Ponto forte |
| De 50% a 79% | Em desenvolvimento |
| Menos de 50% | Precisa de reforço |

Mostrar sempre a quantidade ("1 de 2"), não apenas o percentual, porque há poucas perguntas por tema.

## 5. Conteúdo

### 5.1 Processo

1. O Claude Code escreve as 60 perguntas com base na documentação oficial, lida no momento da construção, e não de memória.
2. Todas entram com `"status": "rascunho"`.
3. O script de revisão gera `docs/revisao-perguntas.md`, um arquivo legível com as 60 perguntas, gabarito, explicação e fonte.
4. **Parada obrigatória:** a responsável pelo projeto revisa e pede ajustes. O Claude Code só muda o status para `"aprovada"` com a confirmação explícita dela.
5. A publicação só acontece com as 60 perguntas aprovadas.

### 5.2 Fontes

- Índice: <https://code.claude.com/docs/llms.txt>
- Para verificar os fatos, usar a versão em inglês em Markdown: `https://code.claude.com/docs/en/<página>.md`.
- No link mostrado no quiz, usar a versão em português: `https://code.claude.com/docs/pt/<página>`.

| Tema | Páginas de partida |
|---|---|
| `conceitos` | `overview`, `how-claude-code-works`, `platforms`, `features-overview`, `costs`, `model-config` |
| `uso` | `quickstart`, `best-practices`, `commands`, `interactive-mode`, `sessions`, `checkpointing`, `cli-reference` |
| `contexto` | `memory`, `context-window`, `claude-directory`, `sub-agents` |
| `extensoes` | `skills`, `hooks-guide`, `hooks`, `mcp`, `plugins/overview`, `headless`, `worktrees`, `agent-teams` |
| `seguranca` | `security`, `permissions`, `permission-modes`, `sandboxing`, `data-usage`, `settings` |

### 5.3 Regras de redação

- Uma única ideia por afirmação, com até 200 caracteres.
- Resposta inequívoca e comprovada pela página indicada em `fonte`.
- Sem dupla negação, pegadinhas de redação ou detalhes irrelevantes.
- Evitar "sempre", "nunca" e "apenas" como pista de resposta falsa. Afirmações falsas devem refletir equívocos plausíveis.
- Tamanho e estilo semelhantes entre verdadeiras e falsas.
- Evitar fatos que mudam rápido: preços, limites de planos, número de versão, modelo mais recente e recursos em beta.
- Fase 1 sem jargão. Se um termo técnico for indispensável, explicá-lo na própria frase.
- Explicação de até 350 caracteres, dizendo por que a afirmação é verdadeira ou falsa e trazendo a informação correta.
- Manter em inglês os nomes de recursos (hooks, skills, subagents).
- Não repetir a mesma ideia em duas perguntas da mesma fase.

### 5.4 Exemplos de referência

Verificados na documentação em 28/12/2026. Podem entrar no banco e também passam pela revisão.

| Fase | Tema | Afirmação | Resposta | Explicação | Página |
|---|---|---|---|---|---|
| 1 | `conceitos` | O Claude Code pode ser usado no terminal, em editores de código, em um aplicativo para computador e no navegador. | Verdadeiro | Ele está disponível em diferentes ambientes, e a pessoa escolhe o que combina melhor com sua forma de trabalhar. | `overview` |
| 1 | `conceitos` | O Claude Code só sugere trechos de código; cabe à pessoa copiar o texto e alterar os arquivos. | Falso | Além de sugerir, ele lê o projeto, edita arquivos e executa comandos. | `overview` |
| 2 | `contexto` | As instruções do `CLAUDE.md` funcionam como uma configuração obrigatória, capaz de bloquear ações do Claude. | Falso | O `CLAUDE.md` é tratado como contexto e orienta o comportamento. Para bloquear uma ação, use um hook `PreToolUse`. | `memory` |
| 2 | `seguranca` | No terminal, `Shift+Tab` alterna entre os modos de permissão durante a sessão. | Verdadeiro | O atalho percorre os modos disponíveis, e a barra de status mostra qual está ativo. | `permission-modes` |
| 3 | `extensoes` | Um hook `PreToolUse` que termina com o código de saída 2 bloqueia a chamada da ferramenta. | Verdadeiro | O evento ocorre antes da execução da ferramenta, e o código de saída 2 impede que ela aconteça. | `hooks-guide` |
| 3 | `uso` | O `/rewind` desfaz a alteração de um arquivo que só foi modificado por comandos Bash. | Falso | Arquivos alterados somente por comandos Bash não são rastreados pelos checkpoints. Para revertê-los, use controle de versão, como o Git. | `checkpointing` |

## 6. Especificação técnica

### 6.1 Stack

- Front-end: HTML5, CSS e JavaScript (ES modules), sem framework, sem build e sem dependências de execução.
- Back-end: uma Vercel Function em Node.js (`api/eventos.js`), que acessa o Supabase pela API REST (PostgREST) com `fetch`, sem SDK.
- Banco: Postgres no Supabase, com o esquema versionado em arquivos SQL de migração.
- Node.js também no desenvolvimento, para testes (`node --test`) e scripts. Nenhum pacote npm é necessário.
- Fontes do sistema ou arquivos hospedados no próprio projeto; nenhum recurso de CDN.
- Navegadores: as duas versões mais recentes de Chrome, Edge, Firefox e Safari, incluindo iOS e Android.

### 6.2 Estrutura

```text
QuizClaudeCode/
├── public/                    # front-end publicado
│   ├── index.html
│   ├── css/styles.css
│   ├── js/
│   │   ├── app.js             # inicialização e navegação entre telas
│   │   ├── quiz.js            # sorteio, nota, desbloqueio (funções puras)
│   │   ├── diagnostico.js     # nível e resultado por tema (funções puras)
│   │   ├── storage.js         # leitura e gravação do progresso
│   │   ├── registro.js        # identificação anônima, fila e envio de eventos
│   │   └── ui.js              # renderização das telas
│   ├── data/perguntas.json
│   └── assets/                # SVGs e favicon
├── api/
│   └── eventos.js             # Vercel Function: valida, corrige e grava no Supabase
├── lib/
│   ├── eventos.js             # validação dos eventos e correção (funções puras)
│   └── supabase.js            # chamadas REST ao Supabase
├── supabase/
│   ├── migrations/
│   │   ├── 001_esquema.sql    # tabelas, índices e RLS
│   │   └── 002_views.sql      # views de análise
│   └── consultas-exemplo.sql
├── scripts/
│   ├── validar-perguntas.mjs
│   ├── gerar-revisao.mjs
│   ├── dev-server.mjs         # serve public/ e api/ localmente
│   ├── sincronizar-perguntas.mjs
│   └── simular-tentativas.mjs
├── tests/                     # testes de quiz, diagnóstico, storage, registro e API
├── docs/revisao-perguntas.md  # gerado
├── .env.example               # nomes das variáveis, sem valores
├── .gitignore                 # inclui .env.local
├── package.json               # "type": "module" e scripts, sem dependências
├── vercel.json
├── README.md
└── prd.md
```

As regras de negócio ficam em funções puras, sem acesso ao DOM, ao `localStorage` nem à rede. A função de sorteio recebe o gerador de números aleatórios como parâmetro, para permitir testes determinísticos. Da mesma forma, as funções que geram IDs e datas recebem o gerador e o relógio como parâmetros.

### 6.3 Formato das perguntas

```json
{
  "versao": 1,
  "atualizadoEm": "2026-12-28",
  "temas": [
    { "id": "contexto", "nome": "Contexto e memória" }
  ],
  "perguntas": [
    {
      "id": "f2-contexto-01",
      "fase": 2,
      "tema": "contexto",
      "afirmacao": "As instruções do CLAUDE.md funcionam como uma configuração obrigatória, capaz de bloquear ações do Claude.",
      "resposta": false,
      "explicacao": "O CLAUDE.md é tratado como contexto e orienta o comportamento. Para bloquear uma ação, use um hook PreToolUse.",
      "fonte": "https://code.claude.com/docs/pt/memory",
      "status": "rascunho"
    }
  ]
}
```

Os IDs são estáveis: corrigir um texto não muda o ID.

### 6.4 Progresso no navegador

Chave `quiz-claude-code` no `localStorage`:

```json
{
  "versao": 1,
  "participanteId": "6f1c2a9e-4b7d-4e2a-9c1f-2d8e5b3a7f10",
  "registro": { "ativo": true },
  "fases": {
    "1": {
      "aprovada": true,
      "tentativas": [
        {
          "id": "0b7e9d3c-1a2f-4c5d-8e6f-7a8b9c0d1e2f",
          "data": "2026-12-28T14:00:00.000Z",
          "acertos": 8,
          "respostas": [{ "id": "f1-conceitos-01", "resposta": true, "correta": true }]
        }
      ]
    }
  },
  "emAndamento": {
    "tentativaId": "a3d5f7b9-2c4e-4f6a-8b0d-1e3f5a7c9e2b",
    "fase": 2,
    "perguntas": ["f2-contexto-01"],
    "respostas": [],
    "indice": 0,
    "exibidaEm": "2026-12-28T14:10:00.000Z",
    "trocas": 0
  },
  "filaEnvio": []
}
```

- Se os dados estiverem corrompidos ou forem de versão desconhecida, iniciar um progresso novo, com um novo `participanteId`, sem quebrar a página.
- Se o `localStorage` estiver indisponível, o quiz funciona em memória e avisa que o progresso não será salvo. O registro continua sendo enviado durante a visita, mas cada recarga gera um novo participante.
- Se uma tentativa em andamento citar uma pergunta que não existe mais, descartar essa tentativa, registrar o descarte (seção 6.5) e manter as fases aprovadas.
- Para a 2ª tentativa, usar as perguntas registradas na 1ª.
- "Recomeçar do zero" apaga `fases` e `emAndamento`, mas mantém `participanteId`, `registro` e `filaEnvio`.

### 6.5 Registro de interação e análise

#### Arquitetura

```text
Navegador ──(fila no localStorage)──> POST /api/eventos (Vercel Function) ──(chave secreta)──> Supabase (Postgres)
```

- O navegador nunca acessa o Supabase diretamente. A chave secreta do projeto (service role) fica somente nas variáveis de ambiente da Vercel e no `.env.local`.
- A função corrige as respostas no servidor, a partir do `perguntas.json` do mesmo deploy. Os valores de `correta`, `acertos` e `aprovada` gravados no banco não dependem do que o navegador informa.
- O registro nunca bloqueia o quiz. Se a API falhar ou não houver conexão, o quiz segue normalmente, e os eventos aguardam na fila.

#### Identificação anônima

- Na primeira visita, o navegador gera um `participanteId` com `crypto.randomUUID()` e o guarda no `localStorage`.
- Nome, e-mail, IP e user agent completo não são coletados. A única informação de contexto é o tipo de dispositivo (`celular`, `tablet` ou `computador`), deduzido da largura da janela.
- "Recomeçar do zero" mantém o `participanteId`, para que a análise reconheça o recomeço. Os dados já enviados ao banco não são apagados.
- A mesma pessoa em outro navegador ou aparelho conta como outro participante. Essa limitação é aceita.

#### Eventos

Todo evento tem `id` (UUID gerado no navegador), `tipo`, `participanteId` e `ocorridoEm` (ISO 8601, pelo relógio do navegador), além dos campos abaixo.

| Tipo | Quando | Campos |
|---|---|---|
| `tentativa_iniciada` | Ao sortear as perguntas da fase | `tentativaId`, `fase`, `perguntas` (10 IDs, na ordem exibida), `versaoBanco` (campo `versao` do `perguntas.json`), `dispositivo` |
| `resposta` | Ao clicar em "Próxima" ou "Finalizar fase" | `tentativaId`, `perguntaId`, `posicao` (1 a 10), `resposta`, `trocas` (quantas vezes a pessoa trocou de opção antes de confirmar), `tempoMs` (da exibição da pergunta até a confirmação) |
| `tentativa_finalizada` | Ao mostrar o resultado da fase | `tentativaId` |
| `tentativa_descartada` | Em "Recomeçar do zero" com uma tentativa em andamento, ou quando a tentativa cita uma pergunta que não existe mais | `tentativaId`, `motivo` (`recomeco` ou `pergunta_inexistente`) |

- `tempoMs` é contado desde `exibidaEm`. Se a página for recarregada, a contagem recomeça. Valores acima de 30 minutos são gravados como nulos.
- A nota da tentativa não é enviada pelo navegador: o servidor a calcula.

#### Fila e envio

- Cada evento entra primeiro na `filaEnvio` e depois é enviado em lotes de até 50, na ordem em que ocorreu.
- O envio é feito logo após a criação do evento, ao carregar a página e no `pagehide`, com `fetch` e `keepalive`.
- Os eventos aceitos ou rejeitados pela API saem da fila. Em caso de erro de rede, 5xx ou 503, eles ficam na fila para uma nova tentativa, com espera crescente de até 5 minutos e também na próxima visita.
- A fila guarda no máximo 500 eventos. Acima disso, os mais antigos são descartados.
- Os reenvios não duplicam dados: o servidor reconhece eventos já gravados pela chave primária e pelo estado da tentativa, e os trata como aceitos.

#### Opção de não registrar

- Ativar "Não registrar minhas respostas" interrompe a criação de eventos e esvazia a fila.
- Desativar a opção volta a registrar a partir da próxima tentativa, nunca no meio de uma, para não gerar tentativas incompletas.

#### API: `POST /api/eventos`

- Corpo: `{ "eventos": [ ... ] }`, com até 50 eventos e 64 KB.
- Os eventos são processados na ordem recebida. Cada um é validado:
  - UUIDs válidos, tipo conhecido e campos obrigatórios presentes;
  - `fase` de 1 a 3 e `perguntas` com 10 IDs existentes, todos da fase, 2 por tema e sem repetição;
  - em `resposta`: tentativa existente, do mesmo participante e ainda em andamento; `perguntaId` na posição indicada pela ordem sorteada; uma única resposta por pergunta; `trocas` de 0 a 50;
  - em `tentativa_finalizada`: tentativa com as 10 respostas gravadas. O servidor calcula `acertos` e `aprovada` (8 ou mais acertos).
- Respostas: 200 com `{ "aceitos": ["<id>"], "rejeitados": [{ "id": "<id>", "motivo": "<texto>" }] }`; 400 para corpo inválido; 405 para outro método; 503 quando o Supabase não está configurado ou não responde.
- A finalização da tentativa (contar acertos e atualizar o status) roda em uma função SQL (`finalizar_tentativa`), chamada via `rpc`, para ser atômica.
- A API não devolve dados do banco.
- O `perguntas.json` é incluído no pacote da função por `includeFiles` no `vercel.json`.

#### Modelo de dados

O esquema fica em `supabase/migrations/001_esquema.sql`. Todas as tabelas têm RLS habilitado e nenhuma política para `anon` e `authenticated`: somente a chave secreta lê e grava.

**`participantes`**

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, gerada no navegador |
| `criado_em` | `timestamptz` | Padrão `now()` |
| `ultimo_evento_em` | `timestamptz` | Atualizado a cada evento aceito |
| `dispositivo` | `text` | `celular`, `tablet` ou `computador`; o último informado |

**`tentativas`**

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, igual ao `tentativaId` |
| `participante_id` | `uuid` | Referência a `participantes` |
| `fase` | `smallint` | De 1 a 3 |
| `perguntas` | `text[]` | 10 IDs, na ordem exibida |
| `versao_banco` | `integer` | Versão do `perguntas.json` |
| `status` | `text` | `em_andamento`, `finalizada` ou `descartada` |
| `motivo_descarte` | `text` | Nulo, salvo quando descartada |
| `iniciada_em` | `timestamptz` | `ocorridoEm` do evento de início |
| `finalizada_em` | `timestamptz` | Nulo até a finalização ou o descarte |
| `acertos` | `smallint` | De 0 a 10, calculado pelo servidor; nulo até a finalização |
| `aprovada` | `boolean` | Calculado pelo servidor; nulo até a finalização |
| `recebida_em` | `timestamptz` | Padrão `now()` |

**`respostas`**

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, igual ao `id` do evento |
| `tentativa_id` | `uuid` | Referência a `tentativas` |
| `participante_id` | `uuid` | Referência a `participantes` |
| `pergunta_id` | `text` | ID da pergunta |
| `fase` | `smallint` | Preenchido pelo servidor |
| `tema` | `text` | Preenchido pelo servidor |
| `posicao` | `smallint` | De 1 a 10 |
| `resposta` | `boolean` | Resposta dada |
| `correta` | `boolean` | Calculado pelo servidor |
| `trocas` | `smallint` | De 0 a 50 |
| `tempo_ms` | `integer` | Nulo quando acima de 30 minutos |
| `respondida_em` | `timestamptz` | `ocorridoEm` do evento |
| `recebida_em` | `timestamptz` | Padrão `now()` |

Restrições únicas: (`tentativa_id`, `pergunta_id`) e (`tentativa_id`, `posicao`). Índices em `respostas (pergunta_id)` e em `tentativas (participante_id, fase)`.

**`perguntas`**: cópia do banco de perguntas, usada pelas views para mostrar a afirmação e o gabarito. As colunas são `id`, `fase`, `tema`, `afirmacao`, `resposta`, `status` e `atualizado_em`. A tabela é atualizada por `npm run sincronizar-perguntas`, com upsert. Uma pergunta removida do JSON fica com `status = 'removida'`, para preservar o histórico.

#### Views de análise

As views ficam em `supabase/migrations/002_views.sql`. As datas são agrupadas no fuso `America/Sao_Paulo`. Uma tentativa `em_andamento` sem evento há mais de 24 horas é tratada como abandonada.

| View | Uma linha por | Responde |
|---|---|---|
| `vw_resumo` | Linha única | Participantes, tentativas iniciadas, finalizadas e abandonadas, taxa de conclusão e participantes por nível (seção 4.4) |
| `vw_funil_fases` | Fase | Participantes que iniciaram, finalizaram e foram aprovados; taxa de aprovação na 1ª tentativa; média de tentativas até a aprovação |
| `vw_desempenho_perguntas` | Pergunta | Vezes respondida, % de acerto, % de respostas "Verdadeiro", média de trocas e mediana de tempo. Serve para encontrar perguntas ambíguas, fáceis ou difíceis demais |
| `vw_desempenho_temas` | Fase e tema | Respostas, % de acerto e mediana de tempo |
| `vw_abandono` | Fase e posição da última resposta | Quantas tentativas foram abandonadas em cada ponto da fase |
| `vw_participantes` | Participante | Primeiro e último evento, dispositivo, tentativas por fase, melhor nota por fase e nível alcançado |
| `vw_tentativas` | Tentativa | Participante, fase, número da tentativa na fase (pela ordem de início), status (incluindo `abandonada`), nota e duração total |
| `vw_atividade_diaria` | Dia | Participantes novos, participantes ativos, tentativas iniciadas e finalizadas |

O arquivo `supabase/consultas-exemplo.sql` traz consultas comentadas que usam as views. Por exemplo: as 10 perguntas com menor % de acerto, a evolução das notas da 1ª para a 2ª tentativa e a taxa de aprovação por dispositivo.

### 6.6 Scripts

| Comando | Função |
|---|---|
| `npm test` | Executa os testes |
| `npm run validar` | Valida o banco de perguntas |
| `npm run validar -- --publicacao` | Faz a mesma validação e exige as 60 aprovadas |
| `npm run revisao` | Gera `docs/revisao-perguntas.md` |
| `npm run dev` | Serve `public/` e `api/` localmente com `scripts/dev-server.mjs`, lendo o `.env.local`. Sem as variáveis do Supabase, a API responde 503, e o quiz funciona com os eventos na fila |
| `npm run sincronizar-perguntas` | Atualiza a tabela `perguntas` do Supabase a partir do `perguntas.json` |
| `npm run simular` | Grava tentativas fictícias no Supabase de desenvolvimento, para testar as views. Só roda com `QUIZ_AMBIENTE=desenvolvimento` |

O validador verifica campos obrigatórios, IDs únicos, a distribuição da seção 4.2, limites de caracteres, status válidos e fontes iniciadas por `https://code.claude.com/docs/`. Ele termina com código diferente de zero em caso de erro.

Variáveis de ambiente, listadas no `.env.example`: `SUPABASE_URL`, `SUPABASE_SECRET_KEY` e, só nos scripts, `QUIZ_AMBIENTE`.

### 6.7 Segurança e privacidade

- Somente os dados da seção 6.5 são coletados. Nenhum dado pessoal direto é coletado: o `participanteId` é um pseudônimo aleatório, sem ligação com a identidade da pessoa.
- Não há cookies, rastreadores nem analytics de terceiros.
- A chave secreta do Supabase fica só na Vercel e no `.env.local`, fora do Git. Ela nunca aparece em `public/` nem nos logs.
- RLS em todas as tabelas, sem acesso pela chave pública.
- A API valida e limita tudo o que recebe (seção 6.5) e não devolve dados do banco.
- Inserir conteúdo com `textContent`, sem `innerHTML` para dados do JSON.
- Links externos com `rel="noopener noreferrer"`.
- Headers no `vercel.json`: `Content-Security-Policy` limitada a `'self'` (inclusive `connect-src`, porque o navegador só fala com a própria API), `X-Content-Type-Options: nosniff` e `Referrer-Policy: strict-origin-when-cross-origin`.
- Antes da divulgação, a responsável pelo projeto confere se o aviso e a opção de não registrar bastam para o contexto de uso (LGPD e, no caso de uso interno, as políticas da empresa).

**Limitações aceitas**
- O gabarito continua no JSON enviado ao navegador, e uma pessoa com conhecimento técnico pode consultá-lo. A correção no servidor garante que a nota gravada é coerente com as respostas gravadas, mas não garante que a pessoa não consultou o gabarito.
- Como não há login, qualquer pessoa pode enviar eventos válidos com novos IDs e poluir os dados.
- Isso é adequado para autoavaliação e para analisar o uso, mas não para certificação ou processo seletivo.

### 6.8 Acessibilidade e desempenho

- Conformidade com WCAG 2.2 nível AA: contraste, foco visível e navegação completa por teclado.
- Ao trocar de tela ou de pergunta, mover o foco para o novo título ou afirmação.
- Acerto e erro indicados por ícone e texto, não só por cor.
- Áreas de toque de pelo menos 44 × 44 px.
- Lighthouse em modo mobile: 90 ou mais em Performance, Acessibilidade e Boas Práticas.

### 6.9 Publicação

- Vercel, com o repositório conectado: cada push na branch principal publica a versão de produção.
- `vercel.json` sem framework, sem build, com `outputDirectory` igual a `public` e com a configuração da função `api/eventos.js` (`includeFiles` do `perguntas.json`).
- Dois projetos no Supabase: um de desenvolvimento e outro de produção. Dados de teste e simulações nunca vão para a produção.
- A responsável pelo projeto cria os projetos no Supabase, aplica as migrações no SQL Editor (ou pela CLI do Supabase), cadastra `SUPABASE_URL` e `SUPABASE_SECRET_KEY` nas variáveis de ambiente da Vercel e roda `npm run sincronizar-perguntas` com as credenciais de produção.
- A criação do repositório, o login e a conexão com a Vercel e com o Supabase são feitos pela responsável pelo projeto. O Claude Code prepara os arquivos, descreve os passos no `README.md` e pede confirmação antes de qualquer push, publicação ou alteração no banco de produção.
- Antes de usar o quiz em um contexto comercial, conferir os termos e os limites dos planos escolhidos na Vercel e no Supabase. No plano gratuito, por exemplo, um projeto do Supabase pode ser pausado por inatividade.

## 7. Critérios de aceite

**Funcionamento**
- [ ] Na primeira visita, somente a fase 1 está liberada.
- [ ] Toda tentativa tem 10 perguntas sem repetição, 2 por tema e de 4 a 6 verdadeiras.
- [ ] A 2ª tentativa não repete nenhuma pergunta da 1ª.
- [ ] 8 acertos aprovam e liberam a fase seguinte; 7 não aprovam.
- [ ] Nada revela o resultado antes do fim da fase.
- [ ] O gabarito mostra as 10 perguntas com resposta, explicação e link.
- [ ] Recarregar a página no meio da fase mantém a pergunta e as respostas.
- [ ] Uma nota menor em nova tentativa não bloqueia fases já liberadas.
- [ ] O diagnóstico segue a seção 4.4 e avisa quando é parcial.
- [ ] "Recomeçar do zero" pede confirmação e apaga todo o progresso do navegador, mantendo o `participanteId`.

**Registro e análise**
- [ ] Cada resposta confirmada gera uma linha em `respostas`, com `correta` calculado no servidor.
- [ ] Os valores de `acertos` e `aprovada` de cada tentativa finalizada são iguais aos mostrados na tela.
- [ ] Sem rede ou com a API fora do ar, o quiz funciona do início ao fim. Quando a conexão volta, os eventos são enviados, sem duplicar linhas.
- [ ] A API rejeita eventos inválidos: pergunta fora da tentativa, resposta duplicada, participante diferente do da tentativa e finalização sem as 10 respostas.
- [ ] Nenhuma tabela pode ser lida ou gravada com a chave pública (`anon`).
- [ ] A chave secreta não aparece em `public/` nem no repositório.
- [ ] Com "Não registrar minhas respostas" ativo, nenhuma requisição é feita à API.
- [ ] As 8 views retornam resultados coerentes com as tentativas geradas por `npm run simular` no banco de desenvolvimento.

**Conteúdo**
- [ ] `npm run validar -- --publicacao` passa com 60 perguntas aprovadas.
- [ ] Todos os links de fonte abrem corretamente.

**Qualidade**
- [ ] `npm test` passa, cobrindo sorteio, nota, desbloqueio, diagnóstico, recuperação do progresso, fila de envio, validação de eventos e correção no servidor (com o Supabase simulado).
- [ ] O fluxo completo funciona em 320 px, 768 px e 1280 px, e somente com o teclado.
- [ ] Não há erros no console nem violações da CSP.
- [ ] As metas do Lighthouse foram atingidas.

## 8. Plano de construção

Concluir e verificar cada etapa antes de iniciar a próxima.

1. **Base:** estrutura de pastas, `package.json`, `.gitignore`, `.env.example`, `README.md` e repositório Git local.
2. **Regras:** `quiz.js`, `diagnostico.js` e `storage.js`, com testes.
3. **Interface:** as 4 telas, usando os 6 exemplos da seção 5.4 e perguntas fictícias claramente identificadas para completar o banco.
4. **Registro:** migrações SQL, `lib/eventos.js`, `api/eventos.js`, `public/js/registro.js`, `dev-server.mjs` e `simular-tentativas.mjs`, com testes. Parar e pedir que a responsável crie o projeto de desenvolvimento no Supabase e informe as credenciais no `.env.local`. Depois, validar o fluxo completo e as views com dados simulados.
5. **Conteúdo:** 60 perguntas reais, validador, arquivo de revisão e script de sincronização. Remover todas as fictícias.
6. **Revisão humana:** parar e aguardar a aprovação das perguntas.
7. **Qualidade:** acessibilidade, responsividade, desempenho e critérios de aceite.
8. **Publicação:** `vercel.json`, passos no `README.md` (Vercel e Supabase) e, após confirmação, publicação e teste do link final, conferindo se as respostas chegam ao banco de produção.

## 9. Riscos

| Risco | Resposta |
|---|---|
| O Claude Code muda e as perguntas ficam desatualizadas | Evitar fatos voláteis, exibir a data de revisão e reler as fontes periodicamente |
| Pergunta ambígua ou gabarito errado | Fonte obrigatória, regras de redação e revisão humana |
| A meta de 80% desanima iniciantes | Tentativas ilimitadas, explicações claras e tom de incentivo |
| Memorização após várias tentativas | Aceito nesta versão; ampliar o banco se necessário. As views mostram a evolução entre tentativas |
| Dados poluídos por envios falsos ou testes | Validação na API e projetos separados para desenvolvimento e produção; o restante do risco é aceito nesta versão |
| A mesma pessoa em vários aparelhos ou navegadores | Aceito; interpretar "participantes" como navegadores distintos |
| Perda de eventos (fila cheia ou dados do navegador apagados antes do envio) | Envio imediato, reenvio automático e limite de 500 eventos; pequenas perdas são aceitas |
| Limites ou pausa dos planos gratuitos da Vercel e do Supabase | Conferir os planos antes da divulgação; o quiz continua funcionando mesmo com o banco indisponível |
| Exigências legais sobre dados de uso | Dados anônimos, aviso na tela inicial, opção de não registrar e conferência pela responsável antes da divulgação |

## 10. Ideias para versões futuras

Certificado, compartilhamento no LinkedIn, cronômetro opcional, painel administrativo com gráficos, login opcional para acompanhar o progresso entre aparelhos, exportação em CSV, mais perguntas por tema, trilhas por perfil e versão em inglês.
