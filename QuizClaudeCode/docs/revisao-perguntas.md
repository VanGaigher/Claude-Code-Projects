# Revisão das perguntas

Banco versão 2, atualizado em 2026-12-28. 60 perguntas: 60 aprovadas e 0 em rascunho.

Arquivo gerado por `npm run revisao` a partir de `public/data/perguntas.json`. Não edite à mão: peça os ajustes e gere de novo.

Como revisar cada pergunta:

- A afirmação é clara, tem uma única ideia e uma resposta sem ambiguidade?
- A explicação diz por que a resposta está certa e traz a informação correta?
- O trecho da documentação (em inglês) comprova a resposta?
- O nível combina com a fase? Na fase 1, nada de jargão sem explicação.

Para pedir ajustes, cite o ID (por exemplo, f2-uso-03). Uma pergunta só passa a "aprovada" com a sua confirmação explícita.

## Fase 1: Iniciante

### Conceitos e valor

#### f1-conceitos-01 (aprovada)

> O Claude Code pode ser usado no terminal, em editores de código, em um aplicativo para computador e no navegador.

- **Resposta:** Verdadeiro
- **Explicação:** Ele está disponível em diferentes ambientes, e a pessoa escolhe o que combina melhor com sua forma de trabalhar.
- **Fonte:** <https://code.claude.com/docs/pt/overview>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/overview)): "Available in your terminal, IDE, desktop app, and browser."

#### f1-conceitos-02 (aprovada)

> O Claude Code só sugere trechos de código; cabe à pessoa copiar o texto e alterar os arquivos.

- **Resposta:** Falso
- **Explicação:** Além de sugerir, ele lê o projeto, edita arquivos e executa comandos.
- **Fonte:** <https://code.claude.com/docs/pt/overview>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/overview)): "Claude Code is an agentic coding tool that reads your codebase, edits files, runs commands, and integrates with your development tools."

#### f1-conceitos-03 (aprovada)

> Além de programar, o Claude Code pode ajudar em tarefas como escrever documentação e pesquisar assuntos.

- **Resposta:** Verdadeiro
- **Explicação:** Embora se destaque em programação, ele também ajuda em outras tarefas, como escrever documentos, procurar arquivos e pesquisar temas.
- **Fonte:** <https://code.claude.com/docs/pt/how-claude-code-works>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/how-claude-code-works)): "While it excels at coding, it can help with anything you can do from the command line: writing docs, running builds, searching files, researching topics, and more."

#### f1-conceitos-04 (aprovada)

> Ao pedir uma tarefa, a pessoa precisa dizer ao Claude Code quais arquivos ele deve abrir e quais comandos deve executar.

- **Resposta:** Falso
- **Explicação:** Basta explicar o objetivo e dar contexto, como faria ao delegar a um colega. O próprio Claude Code descobre quais arquivos ler e o que executar.
- **Fonte:** <https://code.claude.com/docs/pt/how-claude-code-works>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/how-claude-code-works)): "You don't need to specify which files to read or what commands to run. Claude figures that out."

### Uso no dia a dia

#### f1-uso-01 (aprovada)

> Descrever o problema com detalhes e dizer como deve ficar o resultado esperado costuma poupar rodadas de correção com o Claude Code.

- **Resposta:** Verdadeiro
- **Explicação:** A documentação recomenda pedidos específicos: dizer onde está o problema, descrever o que acontece e explicar logo de início como seria o resultado certo costuma evitar uma rodada de correções depois.
- **Fonte:** <https://code.claude.com/docs/pt/best-practices>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/best-practices)): "If you name the file, describe the symptom, and say what "fixed" looks like up front, you usually save yourself a round of corrections later."

#### f1-uso-02 (aprovada)

> Ao fechar o Claude Code, a conversa se perde e não há como continuar de onde você parou.

- **Resposta:** Falso
- **Explicação:** As conversas (chamadas de sessões) são salvas continuamente no seu computador enquanto você trabalha. Depois de sair, é possível retomá-las, por exemplo com o comando /resume.
- **Fonte:** <https://code.claude.com/docs/pt/sessions>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/sessions)): "Sessions are saved continuously to local transcript files as you work, so you can return to one after exiting or running /clear."

#### f1-uso-03 (aprovada)

> Se o resultado não agradar, o comando /rewind, digitado na conversa, permite voltar os arquivos editados pelo Claude a um ponto anterior.

- **Resposta:** Verdadeiro
- **Explicação:** O Claude Code registra automaticamente as edições que o Claude faz nos arquivos. O comando /rewind (ou /undo) abre um menu para escolher um ponto anterior da conversa e desfazer essas edições.
- **Fonte:** <https://code.claude.com/docs/pt/checkpointing>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/checkpointing)): "Claude Code automatically tracks Claude's file edits as you work. To undo edits, run /rewind or its alias /undo in your session to open the rewind menu."

#### f1-uso-04 (aprovada)

> Quando o Claude avisa que terminou uma tarefa, esse aviso já é prova suficiente de que tudo funciona como deveria.

- **Resposta:** Falso
- **Explicação:** A documentação recomenda pedir evidências, como a verificação que o Claude executou e o resultado dela, ou uma captura de tela. Uma frase como "todos os testes passaram", sozinha, diz muito pouco.
- **Fonte:** <https://code.claude.com/docs/pt/best-practices>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/best-practices)): "Whichever option you use, ask Claude for \*evidence\*: the command it ran and its output, or the screenshot. "All tests pass" on its own tells you very little, and reading the output is faster than rerunning the check yourself."

### Contexto e memória

#### f1-contexto-01 (aprovada)

> Cada nova conversa com o Claude Code começa sem o histórico das conversas anteriores.

- **Resposta:** Verdadeiro
- **Explicação:** Toda sessão nova começa do zero, sem a conversa das sessões passadas. O que precisa ser lembrado fica em arquivos: as instruções que você escreve no CLAUDE.md e as anotações que o próprio Claude guarda (auto memory).
- **Fonte:** <https://code.claude.com/docs/pt/how-claude-code-works>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/how-claude-code-works)): "Each new session starts with a fresh context window, without the conversation history from previous sessions."

#### f1-contexto-02 (aprovada)

> Para o Claude seguir o arquivo de instruções do projeto (CLAUDE.md), é preciso colar essas instruções de novo no começo de cada conversa.

- **Resposta:** Falso
- **Explicação:** Você escreve o CLAUDE.md uma vez, em texto simples, e o Claude o lê automaticamente no início de toda sessão. É justamente para não repetir as mesmas explicações a cada conversa.
- **Fonte:** <https://code.claude.com/docs/pt/memory>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/memory)): "You write these files in plain text; Claude reads them at the start of every session."

#### f1-contexto-03 (aprovada)

> Em conversas muito longas, instruções dadas lá no começo podem se perder quando o Claude resume a conversa para liberar espaço.

- **Resposta:** Verdadeiro
- **Explicação:** Quando o espaço da conversa se esgota, o Claude Code a resume automaticamente. O resumo mantém seus pedidos e trechos importantes, mas instruções detalhadas do início podem se perder. Regras permanentes devem ficar no CLAUDE.md.
- **Fonte:** <https://code.claude.com/docs/pt/how-claude-code-works>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/how-claude-code-works)): "It compacts the conversation into a summary. The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost."

#### f1-contexto-04 (aprovada)

> Manter assuntos sem relação na mesma conversa longa costuma melhorar as respostas, porque o Claude acumula mais informação.

- **Resposta:** Falso
- **Explicação:** A documentação recomenda começar uma conversa limpa (comando /clear) ao trocar de tarefa: uma conversa focada no assunto atual gera respostas melhores e custa menos.
- **Fonte:** <https://code.claude.com/docs/pt/best-practices>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/best-practices)): "/clear between tasks is still worth doing, because a focused context gets you better answers and costs less."

### Extensões e automação

#### f1-extensoes-01 (aprovada)

> O Claude Code pode se conectar a outras ferramentas, como bancos de dados, por meio do MCP, um padrão aberto para integrar a IA a outros sistemas.

- **Resposta:** Verdadeiro
- **Explicação:** Com o MCP (Model Context Protocol), o Claude Code acessa ferramentas externas, bancos de dados e APIs, como rastreadores de tarefas e painéis de monitoramento.
- **Fonte:** <https://code.claude.com/docs/pt/mcp>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/mcp)): "Claude Code can connect to hundreds of external tools and data sources through the Model Context Protocol (MCP), an open source standard for AI-tool integrations. MCP servers give Claude Code access to your tools, databases, and APIs."

#### f1-extensoes-02 (aprovada)

> O Claude Code pode executar ações automaticamente em momentos definidos, como avisar a pessoa quando estiver esperando uma resposta dela.

- **Resposta:** Verdadeiro
- **Explicação:** Os hooks rodam comandos automaticamente em pontos do funcionamento do Claude Code. Um exemplo da documentação envia uma notificação na área de trabalho quando o Claude aguarda a pessoa.
- **Fonte:** <https://code.claude.com/docs/pt/hooks-guide>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/hooks-guide)): "This walkthrough creates a desktop notification hook, so you get alerted whenever Claude is waiting for your input instead of watching the terminal."

#### f1-extensoes-03 (aprovada)

> Ensinar ao Claude Code um procedimento reutilizável, como um checklist, exige programar um aplicativo à parte.

- **Resposta:** Falso
- **Explicação:** Basta criar uma skill: um arquivo de texto chamado SKILL.md com as instruções. O Claude passa a usá-la quando for útil, ou a pessoa a chama digitando / e o nome da skill.
- **Fonte:** <https://code.claude.com/docs/pt/skills>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/skills)): "Skills extend what Claude can do. Create a SKILL.md file with instructions, and Claude adds it to its toolkit. Claude uses skills when relevant, or you can invoke one directly with /skill-name."

#### f1-extensoes-04 (aprovada)

> Para usar a mesma configuração do Claude Code em vários projetos, é preciso refazê-la manualmente em cada um deles.

- **Resposta:** Falso
- **Explicação:** Um plugin, pacote que reúne extensões como skills e hooks, permite compartilhar a configuração e instalá-la em muitos projetos de uma vez.
- **Fonte:** <https://code.claude.com/docs/pt/plugins/overview>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/plugins/overview)): "Make one to share your own setup, install it in many projects, or publish versioned releases."

### Segurança e permissões

#### f1-seguranca-01 (aprovada)

> No modo em que pede aprovação (Manual mode), o Claude Code pergunta antes de editar arquivos ou executar comandos.

- **Resposta:** Verdadeiro
- **Explicação:** No Manual mode, quando precisa editar arquivos, rodar testes ou executar comandos, o Claude Code pergunta primeiro, e você escolhe se aprova a ação uma vez ou se a libera dali em diante.
- **Fonte:** <https://code.claude.com/docs/pt/security>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/security)): "Manual mode: Claude Code starts with read-only permissions. When it needs to edit files, run tests, or execute commands, it asks you first"

#### f1-seguranca-02 (aprovada)

> Antes de aprovar, cabe à pessoa que usa o Claude Code revisar se o código e os comandos propostos são seguros.

- **Resposta:** Verdadeiro
- **Explicação:** A documentação de segurança diz que você é responsável por revisar a segurança do código e dos comandos propostos antes de aprová-los. A ferramenta ajuda, mas a decisão final é de quem aprova.
- **Fonte:** <https://code.claude.com/docs/pt/security>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/security)): "You're responsible for reviewing proposed code and commands for safety before approval."

#### f1-seguranca-03 (aprovada)

> Com as proteções do Claude Code, o prompt injection (texto malicioso que tenta manipular a IA) deixa de ser um risco.

- **Resposta:** Falso
- **Explicação:** As proteções reduzem bastante o risco, mas a documentação avisa que nenhum sistema é imune a todos os ataques. Por isso, recomenda revisar os comandos sugeridos e evitar passar ao Claude conteúdo de origem não confiável.
- **Fonte:** <https://code.claude.com/docs/pt/security>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/security)): "While these protections significantly reduce risk, no system is completely immune to all attacks."

#### f1-seguranca-04 (aprovada)

> Em planos comerciais, como Team e Enterprise, a Anthropic usa por padrão o código enviado ao Claude Code para treinar seus modelos.

- **Resposta:** Falso
- **Explicação:** Nos termos comerciais, a Anthropic não treina modelos com o código ou os pedidos enviados ao Claude Code, a menos que o cliente escolha fornecer seus dados para melhorar os modelos.
- **Fonte:** <https://code.claude.com/docs/pt/data-usage>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/data-usage)): "Anthropic does not train generative models using code or prompts sent to Claude Code under commercial terms, unless the customer has chosen to provide their data to us for model improvement"

## Fase 2: Intermediário

### Conceitos e valor

#### f2-conceitos-01 (aprovada)

> Ao receber uma tarefa, o Claude Code trabalha em três fases que se misturam: reunir contexto, agir e verificar os resultados.

- **Resposta:** Verdadeiro
- **Explicação:** Esse é o agentic loop descrito na documentação. As fases se repetem conforme a tarefa exige, e o Claude usa ferramentas em todas elas até concluir o trabalho.
- **Fonte:** <https://code.claude.com/docs/pt/how-claude-code-works>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/how-claude-code-works)): "When you give Claude a task, it works through three phases: gather context, take action, and verify results."

#### f2-conceitos-02 (aprovada)

> Depois que o Claude Code começa uma tarefa, a pessoa precisa esperar até o fim para mudar a direção do trabalho.

- **Resposta:** Falso
- **Explicação:** A pessoa também faz parte do ciclo de trabalho: pode interromper a qualquer momento para redirecionar o Claude, dar mais contexto ou pedir outra abordagem, sem recomeçar do zero.
- **Fonte:** <https://code.claude.com/docs/pt/how-claude-code-works>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/how-claude-code-works)): "You can interrupt at any point to steer Claude in a different direction, provide additional context, or ask it to try a different approach."

#### f2-conceitos-03 (aprovada)

> Em tarefas leves e bem delimitadas, trocar o Opus pelo Sonnet ajuda a reduzir custos.

- **Resposta:** Verdadeiro
- **Explicação:** A documentação recomenda começar pelo Opus em trabalhos complexos de várias etapas e trocar para o Sonnet, que custa menos, em tarefas mais leves e bem delimitadas.
- **Fonte:** <https://code.claude.com/docs/pt/costs>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/costs)): "Start with Opus for most coding and other complex, multi-step work, and switch to Sonnet, which costs less than Opus, for lighter, well-scoped tasks."

#### f2-conceitos-04 (aprovada)

> Uma pergunta curta custa pouco mesmo em uma sessão longa, porque o histórico da conversa não é reenviado ao modelo a cada pedido.

- **Resposta:** Falso
- **Explicação:** O Claude Code envia a conversa inteira a cada pedido. Por isso, até uma pergunta de uma linha em uma sessão aberta o dia todo consome uso referente a toda a conversa.
- **Fonte:** <https://code.claude.com/docs/pt/costs>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/costs)): "so a one-line question in a session that has been open all day still draws usage for the whole conversation"

### Uso no dia a dia

#### f2-uso-01 (aprovada)

> O comando claude --continue, digitado no terminal, reabre a sessão mais recente da pasta atual.

- **Resposta:** Verdadeiro
- **Explicação:** claude --continue (ou claude -c) reabre a sessão mais recente do diretório atual. Para escolher outra sessão, use claude --resume, que abre o seletor de sessões.
- **Fonte:** <https://code.claude.com/docs/pt/sessions>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/sessions)): "claude --continue \| Reopens the most recent session in the current directory"

#### f2-uso-02 (aprovada)

> Uma pergunta rápida feita com /btw é adicionada ao histórico da conversa principal, como qualquer outra mensagem.

- **Resposta:** Falso
- **Explicação:** O /btw serve para fazer uma pergunta paralela sobre o trabalho atual sem adicioná-la ao histórico da conversa. Ele responde com base no que já está na sessão e não usa ferramentas.
- **Fonte:** <https://code.claude.com/docs/pt/interactive-mode>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/interactive-mode)): "Use /btw to ask a question about your current work without adding to the conversation history."

#### f2-uso-03 (aprovada)

> Pressionar Esc duas vezes com o campo de mensagem vazio abre o menu de rewind, o mesmo do comando /rewind.

- **Resposta:** Verdadeiro
- **Explicação:** Com o campo de mensagem vazio, Esc duas vezes abre o menu de rewind. Fora do modo vim, se houver texto digitado, o duplo Esc limpa o campo em vez de abrir o menu.
- **Fonte:** <https://code.claude.com/docs/pt/checkpointing>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/checkpointing)): "Run /rewind, or press Esc twice when the prompt input is empty, to open the rewind menu."

#### f2-uso-04 (aprovada)

> Ao usar /branch para testar outra abordagem, a conversa original é substituída pela nova versão.

- **Resposta:** Falso
- **Explicação:** O /branch cria uma cópia da conversa até aquele ponto e muda você para ela, mantendo a original intacta. Para voltar à conversa original, use /resume.
- **Fonte:** <https://code.claude.com/docs/pt/sessions>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/sessions)): "Branching creates a copy of the conversation so far and switches you into it, leaving the original intact."

### Contexto e memória

#### f2-contexto-01 (aprovada)

> As instruções do CLAUDE.md funcionam como uma configuração obrigatória, capaz de bloquear ações do Claude.

- **Resposta:** Falso
- **Explicação:** O CLAUDE.md é tratado como contexto e orienta o comportamento. Para bloquear uma ação, use um hook PreToolUse.
- **Fonte:** <https://code.claude.com/docs/pt/memory>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/memory)): "Claude treats CLAUDE.md files and auto memory as context. They aren't enforced configuration. To block an action regardless of what Claude decides, use a \[PreToolUse hook\]"

#### f2-contexto-02 (aprovada)

> Se o projeto já tem um CLAUDE.md, o comando /init sugere melhorias em vez de sobrescrever o arquivo.

- **Resposta:** Verdadeiro
- **Explicação:** O /init analisa o código e gera um CLAUDE.md inicial com comandos de build, testes e convenções. Quando o arquivo já existe, ele propõe melhorias em vez de substituí-lo.
- **Fonte:** <https://code.claude.com/docs/pt/memory>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/memory)): "If a CLAUDE.md already exists, /init suggests improvements rather than overwriting it."

#### f2-contexto-03 (aprovada)

> As instruções em ~/.claude/CLAUDE.md são compartilhadas com a equipe do projeto por meio do controle de versão.

- **Resposta:** Falso
- **Explicação:** O ~/.claude/CLAUDE.md guarda preferências pessoais, vale para todos os seus projetos e fica só com você. Para instruções da equipe, use o CLAUDE.md do projeto (./CLAUDE.md ou ./.claude/CLAUDE.md), compartilhado pelo controle de versão.
- **Fonte:** <https://code.claude.com/docs/pt/memory>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/memory)): "User instructions \| ~/.claude/CLAUDE.md, or CLAUDE.md in the directory you set as CLAUDE\_CONFIG\_DIR \| Personal preferences for all projects \| Code styling preferences, personal tooling shortcuts \| Only you (all projects)"

#### f2-contexto-04 (aprovada)

> Ao rodar /compact com uma instrução de foco, você indica o que o resumo da conversa deve preservar.

- **Resposta:** Verdadeiro
- **Explicação:** O /compact substitui a conversa por um resumo. Com instruções, como /compact focus on the auth bug fix, o resumo mantém o que você escolheu, em vez do que a compactação automática considera importante.
- **Fonte:** <https://code.claude.com/docs/pt/context-window>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/context-window)): "run /compact with instructions, like /compact focus on the auth bug fix, before starting a long new task. The summary keeps what you choose instead of what the automatic pass guesses is important."

### Extensões e automação

#### f2-extensoes-01 (aprovada)

> O comando /hooks, digitado no Claude Code, abre uma lista com os hooks configurados.

- **Resposta:** Verdadeiro
- **Explicação:** O /hooks abre o navegador de hooks, onde aparecem os hooks configurados, agrupados pelo evento que os dispara. A documentação o usa para conferir se um hook novo foi registrado.
- **Fonte:** <https://code.claude.com/docs/pt/hooks-guide>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/hooks-guide)): "Type /hooks at the Claude Code prompt to open the hooks browser. Your new hook appears in the list under Notification."

#### f2-extensoes-02 (aprovada)

> Um subagent faz seu trabalho dentro da janela de contexto da conversa principal.

- **Resposta:** Falso
- **Explicação:** Cada subagent roda na própria janela de contexto, com prompt de sistema e acesso a ferramentas próprios, e devolve à conversa principal apenas um resumo.
- **Fonte:** <https://code.claude.com/docs/pt/sub-agents>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/sub-agents)): "Each subagent runs in its own context window with a custom system prompt, specific tool access, and your permission rules."

#### f2-extensoes-03 (aprovada)

> A opção -p, ou --print, faz o Claude Code rodar em modo não interativo, útil em scripts.

- **Resposta:** Verdadeiro
- **Explicação:** Adicionar -p (ou --print) a um comando claude o executa sem interação, como em claude -p "O que faz o módulo de autenticação?".
- **Fonte:** <https://code.claude.com/docs/pt/headless>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/headless)): "Add the -p (or --print) flag to any claude command to run it non-interactively."

#### f2-extensoes-04 (aprovada)

> Para instalar um plugin, é preciso receber a pasta dele de alguém, pois não existem catálogos de plugins.

- **Resposta:** Falso
- **Explicação:** A maioria dos plugins vem de um marketplace, um catálogo que lista plugins e de onde buscá-los. O comando /plugin mostra, na aba Discover, os plugins dos marketplaces adicionados.
- **Fonte:** <https://code.claude.com/docs/pt/plugins/overview>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/plugins/overview)): "Most plugins come from a marketplace, which is a catalog that lists plugins and where to fetch each one."

### Segurança e permissões

#### f2-seguranca-01 (aprovada)

> No terminal, Shift+Tab alterna entre os modos de permissão durante a sessão.

- **Resposta:** Verdadeiro
- **Explicação:** O atalho percorre os modos disponíveis, e a barra de status mostra qual está ativo.
- **Fonte:** <https://code.claude.com/docs/pt/permission-modes>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/permission-modes)): "During a session: press Shift+Tab to cycle permission modes."

#### f2-seguranca-02 (aprovada)

> O comando /permissions mostra as regras de permissão e de qual arquivo settings.json cada uma vem.

- **Resposta:** Verdadeiro
- **Explicação:** O diálogo aberto por /permissions lista todas as regras de permissão e o arquivo settings.json de origem de cada uma. Nele também é possível adicionar ou remover regras.
- **Fonte:** <https://code.claude.com/docs/pt/permissions>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/permissions)): "You can view and manage Claude Code's tool permissions with /permissions. The dialog lists all permission rules and the settings.json file each rule comes from."

#### f2-seguranca-03 (aprovada)

> No modo acceptEdits, além das edições de arquivos, qualquer comando de terminal é aprovado sem perguntar.

- **Resposta:** Falso
- **Explicação:** O acceptEdits aprova edições de arquivos e alguns comandos de sistema de arquivos, como mkdir, mv e cp, dentro do diretório de trabalho. Os demais comandos Bash, exceto os somente leitura, continuam pedindo aprovação.
- **Fonte:** <https://code.claude.com/docs/pt/permission-modes>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/permission-modes)): "In addition to file edits, acceptEdits mode auto-approves common filesystem Bash commands: mkdir, touch, rm, rmdir, mv, cp, and sed."

#### f2-seguranca-04 (aprovada)

> Ao aprovar um comando Bash com "Yes, and don't ask again", a aprovação expira quando a sessão termina.

- **Resposta:** Falso
- **Explicação:** Para comandos Bash, essa aprovação é permanente: o Claude Code salva a regra em .claude/settings.local.json e ela vale nas próximas sessões no mesmo repositório. A aprovação de edições de arquivos é que dura até o fim da sessão.
- **Fonte:** <https://code.claude.com/docs/pt/permissions>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/permissions)): "When you choose "Yes, and don't ask again" and the approval saves permanently, such as for a Bash command or a WebFetch domain, Claude Code saves the rule to .claude/settings.local.json"

## Fase 3: Avançado

### Conceitos e valor

#### f3-conceitos-01 (aprovada)

> Para um guia de estilo de API extenso, usado só em algumas tarefas, uma skill é mais indicada que o CLAUDE.md, que carrega em toda sessão.

- **Resposta:** Verdadeiro
- **Explicação:** O CLAUDE.md guarda regras que valem sempre e carrega em toda sessão. Material de consulta, como um guia de estilo completo, fica em uma skill, que só carrega o conteúdo inteiro quando é usada.
- **Fonte:** <https://code.claude.com/docs/pt/features-overview>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/features-overview)): "CLAUDE.md + Skills \| CLAUDE.md holds always-on rules; skills hold reference material loaded on demand \| CLAUDE.md says "follow our API conventions," a skill contains the full API style guide"

#### f3-conceitos-02 (aprovada)

> Para ensinar ao Claude o passo a passo de revisão de código da equipe, o recurso mais indicado é um servidor MCP.

- **Resposta:** Falso
- **Explicação:** O MCP conecta o Claude a serviços externos, como Slack ou um banco de dados. Conhecimento e fluxos de trabalho, como um checklist de revisão de código, ficam em skills.
- **Fonte:** <https://code.claude.com/docs/pt/features-overview>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/features-overview)): "Examples \| Slack integration, database queries, browser control \| Code review checklist, deploy workflow, API style guide"

#### f3-conceitos-03 (aprovada)

> No ambiente de execução em nuvem, o Claude Code pode trabalhar em repositórios que não estão na máquina da pessoa.

- **Resposta:** Verdadeiro
- **Explicação:** No ambiente Cloud, o código roda em máquinas virtuais gerenciadas pela Anthropic ou em ambientes da própria organização, o que permite delegar tarefas e trabalhar em repositórios que não existem localmente.
- **Fonte:** <https://code.claude.com/docs/pt/how-claude-code-works>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/how-claude-code-works)): "Cloud \| Anthropic-managed VMs, or self-hosted environments your organization operates \| Offload tasks, work on repos you don't have locally"

#### f3-conceitos-04 (aprovada)

> O alias de modelo opusplan usa o Sonnet durante o plan mode e troca para o Opus na hora de executar as mudanças.

- **Resposta:** Falso
- **Explicação:** É o contrário: o opusplan usa o Opus no plan mode, para raciocínio complexo e decisões de arquitetura, e troca automaticamente para o Sonnet na execução e na geração de código.
- **Fonte:** <https://code.claude.com/docs/pt/model-config>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/model-config)): "opusplan \| Special mode that uses opus during plan mode, then switches to sonnet for execution"

### Uso no dia a dia

#### f3-uso-01 (aprovada)

> O /rewind desfaz a alteração de um arquivo que só foi modificado por comandos Bash.

- **Resposta:** Falso
- **Explicação:** Arquivos alterados somente por comandos Bash não são rastreados pelos checkpoints. Para revertê-los, use controle de versão, como o Git.
- **Fonte:** <https://code.claude.com/docs/pt/checkpointing>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/checkpointing)): "A file that only Bash commands changed isn't tracked and stays as it is. To revert it, use version control, such as Git."

#### f3-uso-02 (aprovada)

> Sessões criadas com claude -p não aparecem no seletor de sessões, mas podem ser retomadas passando o ID para claude --resume.

- **Resposta:** Verdadeiro
- **Explicação:** Sessões criadas com claude -p ou com o Agent SDK ficam fora do seletor de sessões e de claude --continue. Ainda assim, dá para retomá-las com claude --resume seguido do ID da sessão.
- **Fonte:** <https://code.claude.com/docs/pt/sessions>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/sessions)): "Claude Code leaves sessions created with claude -p or the Agent SDK out of the session picker and out of claude --continue. You can still resume one by passing its session ID"

#### f3-uso-03 (aprovada)

> No modo não interativo (claude -p), a flag --max-turns limita quantos turnos agênticos a execução pode fazer.

- **Resposta:** Verdadeiro
- **Explicação:** A flag --max-turns limita o número de turnos agênticos e vale para o print mode (-p). Sem ela, não há limite de turnos.
- **Fonte:** <https://code.claude.com/docs/pt/cli-reference>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/cli-reference)): "--max-turns \| Limit the number of agentic turns (print mode only). No limit by default."

#### f3-uso-04 (aprovada)

> Ao retomar uma sessão encerrada com claude --resume, o Claude Code restaura automaticamente flags de abertura como --add-dir e --settings.

- **Resposta:** Falso
- **Explicação:** Ao retomar com claude --continue ou claude --resume, flags como --add-dir, --settings, --mcp-config e --allowedTools precisam ser passadas de novo, porque o Claude Code não as restaura.
- **Fonte:** <https://code.claude.com/docs/pt/sessions>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/sessions)): "For any other claude --continue or claude --resume, pass flags such as these again, because Claude Code doesn't restore them:"

### Contexto e memória

#### f3-contexto-01 (aprovada)

> Dividir um CLAUDE.md longo em arquivos importados com @ reduz o contexto consumido, porque eles carregam sob demanda.

- **Resposta:** Falso
- **Explicação:** Os imports com @caminho ajudam a organizar, mas não reduzem o custo de contexto: os arquivos importados carregam junto com o CLAUDE.md que os importa. Para carregar instruções só quando relevantes, use regras com paths em .claude/rules.
- **Fonte:** <https://code.claude.com/docs/pt/memory>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/memory)): "help you organize a long file but don't reduce its context cost, because imported files load together with the CLAUDE.md that imports them."

#### f3-contexto-02 (aprovada)

> Todas as worktrees de um mesmo repositório git compartilham um único diretório de auto memory.

- **Resposta:** Verdadeiro
- **Explicação:** O diretório de auto memory fica em ~/.claude/projects/, em uma pasta definida a partir do repositório git. Por isso, worktrees e subpastas do mesmo repositório usam as mesmas anotações.
- **Fonte:** <https://code.claude.com/docs/pt/memory>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/memory)): "The \<project\> path is derived from the git repository, so all worktrees and subdirectories within the same repo share one auto memory directory."

#### f3-contexto-03 (aprovada)

> Regras de .claude/rules com paths no frontmatter sobrevivem à compactação da mesma forma que o CLAUDE.md da raiz do projeto.

- **Resposta:** Falso
- **Explicação:** O CLAUDE.md da raiz é relido do disco após a compactação. Regras com paths entram no histórico sob demanda e podem ser resumidas; só voltam quando um arquivo correspondente é usado. Para manter uma regra, tire o paths ou leve-a ao CLAUDE.md da raiz.
- **Fonte:** <https://code.claude.com/docs/pt/context-window>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/context-window)): "Path-scoped rules and nested CLAUDE.md files load into the conversation history on demand, so compaction can summarize them away with everything else."

#### f3-contexto-04 (aprovada)

> Um CLAUDE.md dentro de uma subpasta do projeto não carrega ao abrir a sessão, e sim quando o Claude lê ou edita um arquivo daquela subpasta.

- **Resposta:** Verdadeiro
- **Explicação:** Os arquivos CLAUDE.md das pastas acima do diretório de trabalho carregam na abertura. Os das subpastas carregam sob demanda, quando o Claude lê, cria ou edita outro arquivo naquela subpasta.
- **Fonte:** <https://code.claude.com/docs/pt/memory>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/memory)): "Instead of loading them at launch, Claude Code loads each one once Claude reads, writes, or edits another file in that subdirectory."

### Extensões e automação

#### f3-extensoes-01 (aprovada)

> Um hook PreToolUse que termina com o código de saída 2 bloqueia a chamada da ferramenta.

- **Resposta:** Verdadeiro
- **Explicação:** O evento ocorre antes da execução da ferramenta, e o código de saída 2 impede que ela aconteça.
- **Fonte:** <https://code.claude.com/docs/pt/hooks-guide>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/hooks-guide)): "The example below registers two PreToolUse hooks on Bash. The first appends every command to a log file and exits 0. The second runs a script that exits 2 to deny when the command contains rm -rf:"

#### f3-extensoes-02 (aprovada)

> Por padrão, claude --worktree feature-auth cria o worktree em .claude/worktrees/feature-auth/, em um novo branch chamado worktree-feature-auth.

- **Resposta:** Verdadeiro
- **Explicação:** Com --worktree (ou -w) e um nome, o worktree é criado por padrão dentro de .claude/worktrees/, em uma pasta com esse nome na raiz do repositório, e em um novo branch com o prefixo worktree- seguido do nome.
- **Fonte:** <https://code.claude.com/docs/pt/worktrees>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/worktrees)): "By default, the worktree is created under .claude/worktrees/\<name\>/ at your repository root, on a new branch named worktree-\<name\>:"

#### f3-extensoes-03 (aprovada)

> Um servidor MCP adicionado no escopo padrão, o local, fica disponível em todos os projetos do usuário.

- **Resposta:** Falso
- **Explicação:** O escopo local é o padrão, mas o servidor carrega só no projeto em que foi adicionado e fica privado para a pessoa, guardado em ~/.claude.json sob o caminho desse projeto.
- **Fonte:** <https://code.claude.com/docs/pt/mcp>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/mcp)): "Local scope is the default. A local-scoped server loads only in the project where you added it and stays private to you."

#### f3-extensoes-04 (aprovada)

> Com disable-model-invocation: true no frontmatter, a skill deixa de poder ser chamada pela pessoa com /nome.

- **Resposta:** Falso
- **Explicação:** Esse campo impede que o Claude carregue a skill automaticamente. A pessoa continua podendo acioná-la manualmente com /nome, o uso indicado para fluxos como deploy.
- **Fonte:** <https://code.claude.com/docs/pt/skills>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/skills)): "Set to true to prevent Claude from automatically loading this skill. Use for workflows you want to trigger manually with /name."

### Segurança e permissões

#### f3-seguranca-01 (aprovada)

> Uma regra deny ampla, que bloqueia todos os comandos aws, bloqueia também comandos que combinam com uma regra allow mais específica, como Bash(aws s3 ls).

- **Resposta:** Verdadeiro
- **Explicação:** As regras são avaliadas na ordem deny, ask e allow, e a especificidade não muda essa ordem. Uma regra allow não consegue abrir exceção em uma regra deny.
- **Fonte:** <https://code.claude.com/docs/pt/permissions>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/permissions)): "A broad deny rule like Bash(aws \*) blocks every matching call, including calls that also match a narrower allow rule like Bash(aws s3 ls). An allow rule can't carve an exception out of a deny rule."

#### f3-seguranca-02 (aprovada)

> Se a mesma chave, como model, estiver nos dois arquivos, o valor de .claude/settings.json prevalece sobre o de .claude/settings.local.json.

- **Resposta:** Falso
- **Explicação:** O arquivo local do projeto (.claude/settings.local.json) fica acima do compartilhado (.claude/settings.json) na precedência. A ordem, da maior para a menor, é: managed, linha de comando, projeto local, projeto compartilhado e usuário.
- **Fonte:** <https://code.claude.com/docs/pt/settings>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/settings)): "Settings precedence, highest first: managed settings, command line, project local, shared project, user."

#### f3-seguranca-03 (aprovada)

> O sandboxing do Bash não limita as ferramentas Read, Edit e Write, que o próprio Claude Code executa sem passar pelo terminal.

- **Resposta:** Verdadeiro
- **Explicação:** O sandbox restringe os comandos de shell (Bash, PowerShell e Monitor) e os programas que eles iniciam. Read, Edit e Write rodam dentro do próprio Claude Code, e quem decide o que podem acessar são as regras de permissão e o modo.
- **Fonte:** <https://code.claude.com/docs/pt/sandboxing>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/sandboxing)): "Claude Code runs these tools itself, so the sandbox doesn't limit them. Your permission rules and permission mode decide which files they can read or change."

#### f3-seguranca-04 (aprovada)

> No modo bypassPermissions, as regras deny deixam de ser aplicadas.

- **Resposta:** Falso
- **Explicação:** As regras deny bloqueiam em todos os modos, inclusive no bypassPermissions; o que perde efeito nesse modo são as regras allow. Ainda assim, ele pula a maioria das verificações e só deve ser usado em contêineres ou VMs isolados.
- **Fonte:** <https://code.claude.com/docs/pt/permission-modes>
- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/permission-modes)): "Deny rules block in every mode, including bypassPermissions."
