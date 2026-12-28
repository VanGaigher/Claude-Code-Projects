// Leitura e gravação do progresso no navegador (PRD, seção 6.4).
// O armazenamento é injetado, para que tudo possa ser testado sem navegador.

import { FASES, indexarPerguntas } from './quiz.js';

export const CHAVE = 'quiz-claude-code';
export const VERSAO = 1;

const ehObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

export function progressoNovo(gerarId) {
  return {
    versao: VERSAO,
    participanteId: gerarId(),
    registro: { ativo: true },
    fases: {},
    emAndamento: null,
    filaEnvio: [],
  };
}

/**
 * Envolve o localStorage. Se ele não estiver disponível (modo privado, bloqueio, cota),
 * guarda o progresso em memória e informa `disponivel: false`.
 * @param {() => Storage} obterStorage acessar `localStorage` pode lançar exceção em alguns navegadores
 */
export function criarArmazenamento(obterStorage) {
  try {
    const storage = obterStorage();
    const teste = `${CHAVE}-teste`;
    storage.setItem(teste, '1');
    storage.removeItem(teste);
    return {
      disponivel: true,
      ler: () => storage.getItem(CHAVE),
      gravar: (texto) => storage.setItem(CHAVE, texto),
      remover: () => storage.removeItem(CHAVE),
    };
  } catch {
    let valor = null;
    return {
      disponivel: false,
      ler: () => valor,
      gravar: (texto) => {
        valor = texto;
      },
      remover: () => {
        valor = null;
      },
    };
  }
}

/**
 * Lê e normaliza o progresso.
 * @returns {{ progresso: object, descartada: null | { tentativaId: string, motivo: string } }}
 *   `descartada` indica uma tentativa em andamento descartada, para o registro de interação.
 */
export function carregar(armazenamento, banco, gerarId) {
  let dados = null;
  try {
    const texto = armazenamento.ler();
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = null;
  }
  return normalizar(dados, banco, gerarId);
}

/** Grava o progresso. Devolve false se a gravação falhar (cota excedida, por exemplo). */
export function salvar(armazenamento, progresso) {
  try {
    armazenamento.gravar(JSON.stringify(progresso));
    return true;
  } catch {
    return false;
  }
}

/** "Recomeçar do zero": apaga fases e tentativa em andamento; mantém identificação, opção de registro e fila. */
export function recomecar(progresso) {
  return { ...progresso, fases: {}, emAndamento: null };
}

export function normalizar(dados, banco, gerarId) {
  if (!estruturaValida(dados)) {
    return { progresso: progressoNovo(gerarId), descartada: null };
  }

  let emAndamento = emAndamentoValido(dados.emAndamento) ? dados.emAndamento : null;
  let descartada = null;
  if (emAndamento) {
    const indice = indexarPerguntas(banco);
    if (!emAndamento.perguntas.every((id) => indice.has(id))) {
      descartada = { tentativaId: emAndamento.tentativaId, motivo: 'pergunta_inexistente' };
      emAndamento = null;
    }
  }

  return {
    progresso: {
      versao: VERSAO,
      participanteId: dados.participanteId,
      registro: normalizarRegistro(dados.registro),
      fases: dados.fases,
      emAndamento,
      filaEnvio: Array.isArray(dados.filaEnvio)
        ? dados.filaEnvio.filter((evento) => ehObjeto(evento) && typeof evento.id === 'string')
        : [],
    },
    descartada,
  };
}

// tentativaIgnorada: tentativa em andamento quando o registro foi reativado (fica sem registro).
function normalizarRegistro(registro) {
  if (!ehObjeto(registro) || typeof registro.ativo !== 'boolean') return { ativo: true };
  return registro.ativo && typeof registro.tentativaIgnorada === 'string'
    ? { ativo: true, tentativaIgnorada: registro.tentativaIgnorada }
    : { ativo: registro.ativo };
}

function estruturaValida(dados) {
  if (!ehObjeto(dados) || dados.versao !== VERSAO) return false;
  if (typeof dados.participanteId !== 'string' || dados.participanteId === '') return false;
  if (!ehObjeto(dados.fases)) return false;
  const fasesValidas = FASES.map(String);
  return Object.entries(dados.fases).every(
    ([fase, valor]) =>
      fasesValidas.includes(fase) &&
      ehObjeto(valor) &&
      typeof valor.aprovada === 'boolean' &&
      Array.isArray(valor.tentativas) &&
      valor.tentativas.every(tentativaValida),
  );
}

function tentativaValida(tentativa) {
  return (
    ehObjeto(tentativa) &&
    typeof tentativa.data === 'string' &&
    Number.isInteger(tentativa.acertos) &&
    Array.isArray(tentativa.respostas) &&
    tentativa.respostas.every(
      (r) =>
        ehObjeto(r) &&
        typeof r.id === 'string' &&
        typeof r.resposta === 'boolean' &&
        typeof r.correta === 'boolean',
    )
  );
}

function emAndamentoValido(emAndamento) {
  return (
    ehObjeto(emAndamento) &&
    typeof emAndamento.tentativaId === 'string' &&
    FASES.includes(emAndamento.fase) &&
    Array.isArray(emAndamento.perguntas) &&
    emAndamento.perguntas.length > 0 &&
    emAndamento.perguntas.every((id) => typeof id === 'string') &&
    Array.isArray(emAndamento.respostas) &&
    emAndamento.respostas.every((r) => typeof r === 'boolean') &&
    emAndamento.respostas.length <= emAndamento.perguntas.length &&
    emAndamento.indice === emAndamento.respostas.length &&
    typeof emAndamento.exibidaEm === 'string' &&
    Number.isInteger(emAndamento.trocas) &&
    emAndamento.trocas >= 0
  );
}
