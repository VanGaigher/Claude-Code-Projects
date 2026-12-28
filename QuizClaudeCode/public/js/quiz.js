// Regras do quiz: sorteio, correção, aprovação e desbloqueio (PRD, seção 4.3).
// Funções puras: sem DOM, sem localStorage e sem rede. Também são usadas pela API e pelos scripts.

export const FASES = [1, 2, 3];
export const PERGUNTAS_POR_TENTATIVA = 10;
export const PERGUNTAS_POR_TEMA = 2;
export const MIN_VERDADEIRAS = 4;
export const MAX_VERDADEIRAS = 6;
export const ACERTOS_PARA_APROVAR = 8;
/** Limite de trocas de opção aceito pela API; acima disso, o evento informa 50. */
export const MAX_TROCAS_REGISTRADAS = 50;

const MAX_SORTEIOS = 1000;

export function indexarPerguntas(banco) {
  return new Map(banco.perguntas.map((p) => [p.id, p]));
}

export function perguntasDaFase(banco, fase) {
  return banco.perguntas.filter((p) => p.fase === fase);
}

/** Fisher-Yates com gerador injetado (rng retorna um número em [0, 1)). */
export function embaralhar(lista, rng) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function contarVerdadeiras(perguntas) {
  return perguntas.filter((p) => p.resposta === true).length;
}

function sorteioValido(perguntas, temas) {
  if (perguntas.length !== PERGUNTAS_POR_TENTATIVA) return false;
  if (new Set(perguntas.map((p) => p.id)).size !== perguntas.length) return false;
  const porTema = temas.every(
    (tema) => perguntas.filter((p) => p.tema === tema).length === PERGUNTAS_POR_TEMA,
  );
  const verdadeiras = contarVerdadeiras(perguntas);
  return porTema && verdadeiras >= MIN_VERDADEIRAS && verdadeiras <= MAX_VERDADEIRAS;
}

/**
 * Sorteia as perguntas de uma tentativa e devolve os IDs na ordem de exibição.
 * - 2ª tentativa: usa as perguntas que não saíram na 1ª (o gabarito da 1ª já foi mostrado).
 * - Demais: 2 perguntas por tema, entre 4 e 6 verdadeiras, a partir de todas as perguntas da fase.
 * @param {{ banco: object, fase: number, tentativasAnteriores?: string[][], rng: () => number }} opcoes
 */
export function sortearTentativa({ banco, fase, tentativasAnteriores = [], rng }) {
  const daFase = perguntasDaFase(banco, fase);
  const temas = banco.temas.map((t) => t.id);

  if (tentativasAnteriores.length === 1) {
    const usadas = new Set(tentativasAnteriores[0]);
    const complemento = daFase.filter((p) => !usadas.has(p.id));
    // Se o banco mudou e o complemento deixou de ser válido, cai no sorteio normal.
    if (sorteioValido(complemento, temas)) {
      return embaralhar(complemento, rng).map((p) => p.id);
    }
  }

  const porTema = new Map(temas.map((tema) => [tema, daFase.filter((p) => p.tema === tema)]));
  for (const [tema, lista] of porTema) {
    if (lista.length < PERGUNTAS_POR_TEMA) {
      throw new Error(`A fase ${fase} não tem perguntas suficientes do tema "${tema}".`);
    }
  }

  for (let i = 0; i < MAX_SORTEIOS; i++) {
    const escolhidas = temas.flatMap((tema) =>
      embaralhar(porTema.get(tema), rng).slice(0, PERGUNTAS_POR_TEMA),
    );
    const verdadeiras = contarVerdadeiras(escolhidas);
    if (verdadeiras >= MIN_VERDADEIRAS && verdadeiras <= MAX_VERDADEIRAS) {
      return embaralhar(escolhidas, rng).map((p) => p.id);
    }
  }
  throw new Error(`Não foi possível sortear uma tentativa válida para a fase ${fase}.`);
}

/**
 * Confere se uma lista de IDs forma uma tentativa válida da fase:
 * 10 perguntas existentes, todas da fase, sem repetição e 2 por tema.
 * @returns {{ valida: true } | { valida: false, erro: string }}
 */
export function validarComposicao(ids, banco, fase) {
  const falha = (erro) => ({ valida: false, erro });
  if (!Array.isArray(ids) || ids.length !== PERGUNTAS_POR_TENTATIVA) {
    return falha(`A tentativa precisa ter ${PERGUNTAS_POR_TENTATIVA} perguntas.`);
  }
  if (new Set(ids).size !== ids.length) return falha('Há perguntas repetidas na tentativa.');

  const indice = indexarPerguntas(banco);
  const contagem = new Map(banco.temas.map((t) => [t.id, 0]));
  for (const id of ids) {
    const pergunta = indice.get(id);
    if (!pergunta) return falha(`Pergunta inexistente: ${id}.`);
    if (pergunta.fase !== fase) return falha(`A pergunta ${id} não é da fase ${fase}.`);
    contagem.set(pergunta.tema, (contagem.get(pergunta.tema) ?? 0) + 1);
  }
  for (const [tema, quantidade] of contagem) {
    if (quantidade !== PERGUNTAS_POR_TEMA) {
      return falha(`O tema "${tema}" precisa ter ${PERGUNTAS_POR_TEMA} perguntas na tentativa.`);
    }
  }
  return { valida: true };
}

/**
 * Corrige uma tentativa. `respostas[i]` é a resposta (booleana) dada à pergunta `ids[i]`.
 * @returns {{ acertos: number, itens: { id: string, resposta: boolean, correta: boolean }[] }}
 */
export function corrigir(ids, respostas, banco) {
  const indice = indexarPerguntas(banco);
  const itens = ids.map((id, i) => {
    const pergunta = indice.get(id);
    if (!pergunta) throw new Error(`Pergunta inexistente: ${id}.`);
    const resposta = respostas[i];
    return { id, resposta, correta: resposta === pergunta.resposta };
  });
  return { acertos: itens.filter((item) => item.correta).length, itens };
}

export function estaAprovada(acertos) {
  return acertos >= ACERTOS_PARA_APROVAR;
}

// ---------- Progresso (formato da seção 6.4) ----------

export function tentativasDaFase(progresso, fase) {
  return progresso.fases?.[fase]?.tentativas ?? [];
}

export function faseAprovada(progresso, fase) {
  return progresso.fases?.[fase]?.aprovada === true;
}

export function faseLiberada(progresso, fase) {
  return fase === FASES[0] || faseAprovada(progresso, fase - 1);
}

export function melhorNota(progresso, fase) {
  const tentativas = tentativasDaFase(progresso, fase);
  return tentativas.length ? Math.max(...tentativas.map((t) => t.acertos)) : null;
}

/** IDs de cada tentativa já finalizada da fase, para o sorteio. */
export function historicoDaFase(progresso, fase) {
  return tentativasDaFase(progresso, fase).map((t) => t.respostas.map((r) => r.id));
}

/** Estado de cada fase no mapa: bloqueada, disponivel, em_andamento ou concluida. */
export function estadoFases(progresso) {
  return FASES.map((fase) => {
    const aprovada = faseAprovada(progresso, fase);
    let estado;
    if (!faseLiberada(progresso, fase)) estado = 'bloqueada';
    else if (progresso.emAndamento?.fase === fase) estado = 'em_andamento';
    else if (aprovada) estado = 'concluida';
    else estado = 'disponivel';
    return {
      fase,
      estado,
      aprovada,
      melhorNota: melhorNota(progresso, fase),
      tentativas: tentativasDaFase(progresso, fase).length,
    };
  });
}

/** Botão principal da tela inicial: "Começar", "Continuar" ou "Ver diagnóstico". */
export function acaoPrincipal(progresso) {
  if (progresso.emAndamento) {
    return { acao: 'continuar', rotulo: 'Continuar', fase: progresso.emAndamento.fase };
  }
  if (FASES.every((fase) => faseAprovada(progresso, fase))) {
    return { acao: 'diagnostico', rotulo: 'Ver diagnóstico' };
  }
  const fase = FASES.find((f) => faseLiberada(progresso, f) && !faseAprovada(progresso, f));
  const jaJogou = FASES.some((f) => tentativasDaFase(progresso, f).length > 0);
  return { acao: 'iniciar', rotulo: jaJogou ? 'Continuar' : 'Começar', fase };
}

export function iniciarTentativa(progresso, { tentativaId, fase, perguntas, agora }) {
  return {
    ...progresso,
    emAndamento: { tentativaId, fase, perguntas, respostas: [], indice: 0, exibidaEm: agora, trocas: 0 },
  };
}

/** Conta uma troca quando a pessoa muda de opção antes de confirmar. */
export function registrarTroca(progresso) {
  const emAndamento = progresso.emAndamento;
  return { ...progresso, emAndamento: { ...emAndamento, trocas: emAndamento.trocas + 1 } };
}

/**
 * Confirma a resposta da pergunta atual e avança.
 * Devolve também os dados da resposta, para o registro de interação.
 */
export function confirmarResposta(progresso, resposta, agora) {
  const atual = progresso.emAndamento;
  const tempoMs = Math.max(0, Date.parse(agora) - Date.parse(atual.exibidaEm));
  const confirmada = {
    tentativaId: atual.tentativaId,
    perguntaId: atual.perguntas[atual.indice],
    posicao: atual.indice + 1,
    resposta,
    trocas: Math.min(atual.trocas, MAX_TROCAS_REGISTRADAS),
    tempoMs: Number.isFinite(tempoMs) ? tempoMs : null,
  };
  const emAndamento = {
    ...atual,
    respostas: [...atual.respostas, resposta],
    indice: atual.indice + 1,
    exibidaEm: agora,
    trocas: 0,
  };
  return { progresso: { ...progresso, emAndamento }, resposta: confirmada };
}

export function tentativaCompleta(emAndamento) {
  return emAndamento.respostas.length === emAndamento.perguntas.length;
}

/**
 * Finaliza a tentativa em andamento: corrige, guarda no histórico da fase e limpa `emAndamento`.
 * Uma fase aprovada continua aprovada, mesmo com nota menor depois.
 */
export function finalizarTentativa(progresso, banco, agora) {
  const atual = progresso.emAndamento;
  const { acertos, itens } = corrigir(atual.perguntas, atual.respostas, banco);
  const tentativa = { id: atual.tentativaId, data: agora, acertos, respostas: itens };
  const fase = progresso.fases?.[atual.fase] ?? { aprovada: false, tentativas: [] };
  return {
    progresso: {
      ...progresso,
      emAndamento: null,
      fases: {
        ...progresso.fases,
        [atual.fase]: {
          aprovada: fase.aprovada || estaAprovada(acertos),
          tentativas: [...fase.tentativas, tentativa],
        },
      },
    },
    tentativa: { ...tentativa, fase: atual.fase, aprovada: estaAprovada(acertos) },
  };
}
