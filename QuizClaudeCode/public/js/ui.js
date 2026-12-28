// Renderização das 4 telas (PRD, seção 3.2).
// Todo texto vindo do JSON entra no DOM por textContent, nunca por innerHTML.
// Este módulo não guarda estado: recebe um modelo pronto e as ações a chamar.

import { CLASSIFICACOES } from './diagnostico.js';

const NOME_APP = 'Quiz Claude Code';
const ORIGEM_DOCS = 'https://code.claude.com/docs/';

export const INFO_FASES = {
  1: { nivel: 'Iniciante', foco: 'O que é, para que serve, onde roda, benefícios e cuidados.' },
  2: { nivel: 'Intermediário', foco: 'Uso diário: comandos, CLAUDE.md, modos de permissão, sessões e contexto.' },
  3: { nivel: 'Avançado', foco: 'Hooks, subagents, skills, MCP, plugins e permissões refinadas.' },
};

const ESTUDO_POR_TEMA = {
  conceitos: [
    ['Visão geral do Claude Code', 'overview'],
    ['Como o Claude Code funciona', 'how-claude-code-works'],
  ],
  uso: [
    ['Início rápido', 'quickstart'],
    ['Boas práticas', 'best-practices'],
  ],
  contexto: [
    ['Memória e CLAUDE.md', 'memory'],
    ['Janela de contexto', 'context-window'],
  ],
  extensoes: [
    ['Skills', 'skills'],
    ['Guia de hooks', 'hooks-guide'],
    ['MCP', 'mcp'],
  ],
  seguranca: [
    ['Segurança', 'security'],
    ['Permissões', 'permissions'],
  ],
};

// ---------------------------------------------------------------------------
// Utilitários de DOM

/**
 * Cria um elemento. `props` aceita `class`, `texto`, atributos e eventos (`onclick`, `onchange`...).
 * Filhos do tipo string viram nós de texto.
 */
function el(tag, props = {}, ...filhos) {
  const elemento = document.createElement(tag);
  for (const [chave, valor] of Object.entries(props)) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (chave === 'class') elemento.className = valor;
    else if (chave === 'texto') elemento.textContent = valor;
    else if (chave.startsWith('on')) elemento.addEventListener(chave.slice(2), valor);
    else elemento.setAttribute(chave, valor === true ? '' : String(valor));
  }
  for (const filho of filhos.flat()) {
    if (filho === null || filho === undefined || filho === false) continue;
    elemento.append(typeof filho === 'string' ? document.createTextNode(filho) : filho);
  }
  return elemento;
}

const somenteLeitorDeTela = (texto) => el('span', { class: 'sr-only', texto });
const icone = (arquivo, classe = 'icone') => el('img', { src: `assets/${arquivo}`, alt: '', class: classe, width: 24, height: 24 });
const medalha = (fase, classe = 'medalha') =>
  el('img', { src: `assets/medalha-${fase}.svg`, alt: '', class: classe, width: 64, height: 80 });

function botao(texto, aoClicar, variante = 'secundario', extras = {}) {
  return el('button', { type: 'button', class: `botao botao-${variante}`, onclick: aoClicar, ...extras }, texto);
}

function linkExterno(texto, url) {
  // Só aceita links da documentação oficial, por segurança.
  if (typeof url !== 'string' || !url.startsWith(ORIGEM_DOCS)) return null;
  return el(
    'a',
    { href: url, target: '_blank', rel: 'noopener noreferrer', class: 'link-externo' },
    texto,
    somenteLeitorDeTela(' (abre em nova aba)'),
  );
}

const textoResposta = (valor) => (valor ? 'Verdadeiro' : 'Falso');

/** Troca o conteúdo da tela, atualiza o título da aba e move o foco para o elemento marcado com data-foco. */
export function mostrar(raiz, { titulo, conteudo, focar = true }) {
  document.title = titulo ? `${titulo} · ${NOME_APP}` : NOME_APP;
  const tela = el('div', { class: 'tela' }, conteudo);
  raiz.replaceChildren(tela);
  if (focar) {
    const alvo = tela.querySelector('[data-foco]') ?? raiz;
    alvo.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
}

/** Data AAAA-MM-DD em DD/MM/AAAA, sem passar por Date (evita mudança de dia por fuso). */
export function formatarData(iso) {
  const [ano, mes, dia] = String(iso).split('-');
  return ano && mes && dia ? `${dia.slice(0, 2)}/${mes}/${ano}` : '';
}

// ---------------------------------------------------------------------------
// Tela inicial

function textoEstado(estadoFase, emAndamento) {
  const { fase, estado, melhorNota } = estadoFase;
  const nota = melhorNota === null ? null : `Melhor nota: ${melhorNota}/10`;
  switch (estado) {
    case 'bloqueada':
      return ['Bloqueada', `Acerte 8 de 10 na fase ${fase - 1} para liberar.`];
    case 'em_andamento':
      return ['Em andamento', `Pergunta ${emAndamento.indice + 1} de ${emAndamento.perguntas.length}`];
    case 'concluida':
      return ['Concluída', nota];
    default:
      return ['Disponível', nota];
  }
}

function cartaoFase(estadoFase, modelo, acoes) {
  const { fase, estado } = estadoFase;
  const info = INFO_FASES[fase];
  const [rotuloEstado, detalhe] = textoEstado(estadoFase, modelo.emAndamento);
  const outraEmAndamento = modelo.emAndamento && modelo.emAndamento.fase !== fase;

  let acao = null;
  if (estado === 'em_andamento') {
    acao = botao(['Continuar', somenteLeitorDeTela(` a fase ${fase}`)], () => acoes.jogarFase(fase), 'principal');
  } else if (estado !== 'bloqueada' && !outraEmAndamento) {
    const rotulo = estado === 'concluida' ? 'Jogar de novo' : 'Jogar';
    acao = botao([rotulo, somenteLeitorDeTela(` a fase ${fase}`)], () => acoes.jogarFase(fase));
  } else if (estado !== 'bloqueada') {
    acao = el('p', { class: 'cartao-nota', texto: 'Termine a fase em andamento para jogar esta.' });
  }

  return el(
    'li',
    { class: `cartao-fase fase-${fase} estado-${estado}` },
    el(
      'div',
      { class: 'cartao-medalha' },
      medalha(fase),
      estado === 'bloqueada' ? icone('cadeado.svg', 'icone cadeado') : null,
    ),
    el(
      'div',
      { class: 'cartao-corpo' },
      el('h3', { class: 'cartao-titulo' }, `Fase ${fase} · ${info.nivel}`),
      el('p', { class: 'cartao-foco', texto: info.foco }),
      el(
        'p',
        { class: 'cartao-estado' },
        el('span', { class: 'selo', texto: rotuloEstado }),
        detalhe ? el('span', { class: 'cartao-detalhe', texto: detalhe }) : null,
      ),
      acao,
    ),
  );
}

/**
 * @param {object} modelo { estados, acao, emAndamento, registroAtivo, armazenamentoOk, temProgresso, temTentativas }
 * @param {object} acoes { principal, jogarFase, verDiagnostico, alternarRegistro, recomecar, saibaMais }
 */
export function telaInicio(modelo, acoes) {
  const idRegistro = 'opcao-nao-registrar';
  return {
    titulo: null,
    conteudo: [
      el(
        'header',
        { class: 'cabecalho' },
        el('p', { class: 'marca' }, icone('favicon.svg', 'icone marca-icone'), 'Verdadeiro ou falso'),
        el('h1', { 'data-foco': true, tabindex: -1 }, NOME_APP),
        el('p', { class: 'apresentacao', texto: 'Descubra o quanto você conhece o Claude Code, do básico aos recursos avançados.' }),
        el(
          'ul',
          { class: 'regras' },
          el('li', { texto: '3 fases, do iniciante ao avançado.' }),
          el('li', { texto: '10 afirmações por fase: responda verdadeiro ou falso.' }),
          el('li', { texto: 'Acerte 8 de 10 (80%) para liberar a próxima fase.' }),
          el('li', { texto: 'O gabarito comentado aparece só no fim de cada fase.' }),
        ),
      ),
      modelo.armazenamentoOk
        ? null
        : el('p', {
            class: 'aviso aviso-alerta',
            role: 'status',
            texto: 'Seu navegador não permite salvar o progresso. Ele será perdido ao fechar ou recarregar a página.',
          }),
      el(
        'div',
        { class: 'acao-principal' },
        botao(modelo.acao.rotulo, acoes.principal, 'principal', { class: 'botao botao-principal botao-grande' }),
      ),
      el(
        'section',
        { class: 'mapa', 'aria-labelledby': 'titulo-mapa' },
        el('h2', { id: 'titulo-mapa' }, 'Mapa de fases'),
        el('ol', { class: 'lista-fases' }, modelo.estados.map((estado) => cartaoFase(estado, modelo, acoes))),
      ),
      el(
        'div',
        { class: 'acoes-secundarias' },
        modelo.temTentativas && modelo.acao.acao !== 'diagnostico' ? botao('Ver diagnóstico', acoes.verDiagnostico) : null,
        modelo.temProgresso ? botao('Recomeçar do zero', acoes.recomecar, 'discreto') : null,
      ),
      el(
        'section',
        { class: 'privacidade', 'aria-label': 'Registro anônimo' },
        el(
          'p',
          {},
          'Suas respostas são registradas de forma anônima para melhorar o quiz. ',
          el('button', { type: 'button', class: 'botao-link', onclick: acoes.saibaMais }, 'Saiba mais'),
        ),
        el(
          'div',
          { class: 'opcao-registro' },
          el('input', {
            type: 'checkbox',
            id: idRegistro,
            checked: !modelo.registroAtivo,
            onchange: (evento) => acoes.alternarRegistro(!evento.target.checked),
          }),
          el('label', { for: idRegistro }, 'Não registrar minhas respostas'),
        ),
      ),
    ],
  };
}

// ---------------------------------------------------------------------------
// Pergunta

/**
 * @param {object} modelo { fase, indice, total, afirmacao }
 * @param {object} acoes { trocou, confirmar(resposta: boolean), sair }
 */
export function telaPergunta(modelo, acoes) {
  const { fase, indice, total, afirmacao } = modelo;
  const ultima = indice === total - 1;
  const idAfirmacao = 'afirmacao-atual';
  const idAviso = 'aviso-escolha';
  let selecionada = null;

  const aviso = el('p', { id: idAviso, class: 'aviso-escolha', 'aria-live': 'polite' });

  const opcao = (valor) =>
    el(
      'label',
      { class: 'opcao' },
      el('input', {
        type: 'radio',
        name: 'resposta',
        value: String(valor),
        onchange: () => {
          if (selecionada !== null && selecionada !== valor) acoes.trocou();
          selecionada = valor;
          aviso.textContent = '';
        },
      }),
      el('span', { class: 'opcao-texto', texto: textoResposta(valor) }),
    );

  const formulario = el(
    'form',
    {
      class: 'formulario-resposta',
      novalidate: true,
      onsubmit: (evento) => {
        evento.preventDefault();
        if (selecionada === null) {
          aviso.textContent = 'Escolha Verdadeiro ou Falso para continuar.';
          return;
        }
        formulario.querySelector('button[type="submit"]').disabled = true;
        acoes.confirmar(selecionada);
      },
    },
    el(
      'fieldset',
      { class: 'opcoes', 'aria-describedby': idAfirmacao },
      el('legend', { class: 'sr-only', texto: 'Sua resposta' }),
      opcao(true),
      opcao(false),
    ),
    aviso,
    el(
      'div',
      { class: 'acoes-pergunta' },
      el('button', { type: 'submit', class: 'botao botao-principal botao-grande' }, ultima ? 'Finalizar fase' : 'Próxima'),
    ),
    el('p', { class: 'nota-confirmacao', texto: 'Depois de confirmar, não é possível voltar.' }),
  );

  return {
    titulo: `Pergunta ${indice + 1} de ${total} · Fase ${fase}`,
    conteudo: [
      el(
        'header',
        { class: `cabecalho-pergunta fase-${fase}` },
        el(
          'div',
          { class: 'linha-topo' },
          el('p', { class: 'rotulo-fase' }, `Fase ${fase} · ${INFO_FASES[fase].nivel}`),
          el('button', { type: 'button', class: 'botao-link', onclick: acoes.sair }, 'Sair', somenteLeitorDeTela(' (o progresso fica salvo)')),
        ),
        el('h1', { class: 'contador' }, `Pergunta ${indice + 1} de ${total}`),
        el('progress', { class: 'progresso', max: total, value: indice, 'aria-label': `${indice} de ${total} respondidas` }),
      ),
      el('p', { id: idAfirmacao, class: 'afirmacao', 'data-foco': true, tabindex: -1, texto: afirmacao }),
      formulario,
    ],
  };
}

// ---------------------------------------------------------------------------
// Resultado da fase

function comemoracao() {
  return el(
    'div',
    { class: 'confetes', 'aria-hidden': 'true' },
    Array.from({ length: 14 }, (_, i) => el('span', { class: `confete confete-${i + 1}` })),
  );
}

function itemGabarito(item) {
  return el(
    'li',
    { class: `item-gabarito ${item.correta ? 'acertou' : 'errou'}` },
    el(
      'p',
      { class: 'item-situacao' },
      icone(item.correta ? 'acerto.svg' : 'erro.svg'),
      el('strong', { texto: item.correta ? 'Você acertou' : 'Você errou' }),
    ),
    el('p', { class: 'item-afirmacao', texto: item.afirmacao }),
    el(
      'dl',
      { class: 'item-respostas' },
      el('div', {}, el('dt', { texto: 'Sua resposta' }), el('dd', { texto: textoResposta(item.resposta) })),
      el('div', {}, el('dt', { texto: 'Resposta correta' }), el('dd', { texto: textoResposta(item.respostaCorreta) })),
    ),
    el('p', { class: 'item-explicacao', texto: item.explicacao }),
    linkExterno('Ler na documentação', item.fonte),
  );
}

/**
 * @param {object} modelo { fase, acertos, total, aprovada, faseAprovada, proximaFase, itens }
 *   `aprovada`: esta tentativa; `faseAprovada`: a fase, considerando a melhor nota.
 * @param {object} acoes { proximaFase, tentarNovamente, verDiagnostico, inicio }
 */
export function telaResultado(modelo, acoes) {
  const { fase, acertos, total, aprovada, faseAprovada, proximaFase } = modelo;

  let titulo;
  let mensagem;
  if (aprovada && proximaFase) {
    titulo = 'Parabéns, fase concluída!';
    mensagem = `Você acertou ${acertos} de ${total} e liberou a fase ${proximaFase} (${INFO_FASES[proximaFase].nivel}).`;
  } else if (aprovada) {
    titulo = 'Parabéns, você concluiu as 3 fases!';
    mensagem = `Você acertou ${acertos} de ${total}. Veja o diagnóstico para conferir seus pontos fortes por tema.`;
  } else if (faseAprovada) {
    titulo = `Desta vez, ${acertos} de ${total}.`;
    mensagem = 'A fase continua concluída, porque vale a sua melhor nota. Revise o gabarito para reforçar o que ficou para trás.';
  } else {
    titulo = 'Continue praticando!';
    mensagem = `Você acertou ${acertos} de ${total}. Para avançar, são necessários 8 acertos. Revise o gabarito e tente de novo: a próxima tentativa traz um novo sorteio de perguntas.`;
  }

  // Os botões aparecem no topo e depois do gabarito; cloneNode não copiaria os eventos.
  const acoesTela = () => [
    faseAprovada && proximaFase ? botao('Próxima fase', acoes.proximaFase, 'principal') : null,
    faseAprovada ? null : botao('Tentar novamente', acoes.tentarNovamente, 'principal'),
    botao('Ver diagnóstico', acoes.verDiagnostico, faseAprovada && !proximaFase ? 'principal' : 'secundario'),
    botao('Voltar ao início', acoes.inicio, 'discreto'),
  ];

  const itens = [...modelo.itens].sort((a, b) => Number(a.correta) - Number(b.correta));

  return {
    titulo: `Resultado da fase ${fase}`,
    conteudo: [
      el(
        'header',
        { class: `cabecalho-resultado fase-${fase} ${aprovada ? 'aprovada' : ''}` },
        el('p', { class: 'rotulo-fase' }, `Resultado da fase ${fase} · ${INFO_FASES[fase].nivel}`),
        aprovada ? el('div', { class: 'medalha-resultado' }, comemoracao(), medalha(fase, 'medalha medalha-grande')) : null,
        el('p', { class: 'nota' }, el('span', { 'aria-hidden': 'true', texto: `${acertos}/${total}` }), somenteLeitorDeTela(`${acertos} de ${total} acertos`)),
        el('h1', { 'data-foco': true, tabindex: -1, texto: titulo }),
        el('p', { class: 'mensagem', texto: mensagem }),
        el('div', { class: 'acoes-resultado' }, acoesTela()),
      ),
      el(
        'section',
        { class: 'gabarito', 'aria-labelledby': 'titulo-gabarito' },
        el('h2', { id: 'titulo-gabarito' }, 'Gabarito comentado'),
        el('p', { class: 'nota-gabarito', texto: 'As respostas erradas aparecem primeiro.' }),
        el('ol', { class: 'lista-gabarito' }, itens.map(itemGabarito)),
      ),
      el('div', { class: 'acoes-resultado acoes-rodape' }, acoesTela()),
    ],
  };
}

// ---------------------------------------------------------------------------
// Diagnóstico

function linhaTema(tema) {
  const percentual = tema.total ? Math.round((tema.acertos / tema.total) * 100) : 0;
  const preenchida = el('div', { class: 'barra-preenchida' });
  preenchida.style.width = `${percentual}%`; // CSSOM: permitido pela CSP, ao contrário do atributo style
  const estudo = tema.classificacao === 'precisa_reforco' ? ESTUDO_POR_TEMA[tema.id] ?? [] : [];

  return el(
    'li',
    { class: `linha-tema classe-${tema.classificacao ?? 'sem-dados'}` },
    el(
      'div',
      { class: 'tema-cabecalho' },
      el('h3', { class: 'tema-nome', texto: tema.nome }),
      el('p', { class: 'tema-placar', texto: tema.total ? `${tema.acertos} de ${tema.total}` : 'Sem respostas' }),
    ),
    el('div', { class: 'barra', 'aria-hidden': 'true' }, preenchida),
    tema.classificacao ? el('p', { class: 'selo selo-classe', texto: CLASSIFICACOES[tema.classificacao] }) : null,
    estudo.length
      ? el(
          'div',
          { class: 'estudo' },
          el('p', { texto: 'Para estudar:' }),
          el('ul', {}, estudo.map(([texto, pagina]) => el('li', {}, linkExterno(texto, `${ORIGEM_DOCS}pt/${pagina}`)))),
        )
      : null,
  );
}

/**
 * @param {object} modelo { nivel, resultado } (resultado de resultadoPorTema)
 * @param {object} acoes { inicio, continuar?: { rotulo, acao } }
 */
export function telaDiagnostico(modelo, acoes) {
  const { nivel, resultado } = modelo;
  const nenhuma = resultado.fasesRespondidas.length === 0;
  const fases = resultado.fasesRespondidas.join(', ').replace(/, (\d)$/, ' e $1');

  return {
    titulo: 'Diagnóstico',
    conteudo: [
      el(
        'header',
        { class: 'cabecalho' },
        el('p', { class: 'rotulo-fase', texto: 'Diagnóstico' }),
        el('h1', { 'data-foco': true, tabindex: -1 }, 'Nível alcançado: ', el('span', { class: 'nivel', texto: nivel.nome })),
      ),
      nenhuma
        ? el('p', { class: 'aviso', texto: 'Responda pelo menos uma fase para ver seus acertos por tema.' })
        : resultado.parcial
          ? el('p', {
              class: 'aviso',
              texto: `Resultado parcial: considera ${resultado.fasesRespondidas.length === 1 ? 'só a fase' : 'as fases'} ${fases}. Responda as 3 fases para o diagnóstico completo.`,
            })
          : null,
      nenhuma
        ? null
        : el(
            'section',
            { class: 'temas', 'aria-labelledby': 'titulo-temas' },
            el('h2', { id: 'titulo-temas' }, 'Acertos por tema'),
            el('p', { class: 'nota-gabarito', texto: 'Soma da melhor tentativa de cada fase respondida.' }),
            el('ul', { class: 'lista-temas' }, resultado.temas.map(linhaTema)),
          ),
      el(
        'div',
        { class: 'acoes-resultado' },
        acoes.continuar ? botao(acoes.continuar.rotulo, acoes.continuar.acao, 'principal') : null,
        botao('Voltar ao início', acoes.inicio, acoes.continuar ? 'discreto' : 'principal'),
      ),
    ],
  };
}

/**
 * Tela de erro: falha ao carregar as perguntas ou erro inesperado.
 * @param {string} mensagem
 * @param {object} [acoes] { apagarProgresso?: () => void } oferece apagar o progresso salvo
 */
export function telaErro(mensagem, acoes = {}) {
  return {
    titulo: 'Erro',
    conteudo: [
      el('h1', { 'data-foco': true, tabindex: -1 }, 'Não foi possível abrir o quiz'),
      el('p', { class: 'aviso aviso-alerta', texto: mensagem }),
      el(
        'div',
        { class: 'acoes-resultado' },
        botao('Tentar de novo', () => window.location.reload(), 'principal'),
        acoes.apagarProgresso ? botao('Apagar o progresso e recomeçar', acoes.apagarProgresso, 'discreto') : null,
      ),
    ],
  };
}
