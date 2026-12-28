// Diagnóstico: nível alcançado e resultado por tema (PRD, seção 4.4).
// Funções puras: sem DOM, sem localStorage e sem rede.

import { FASES, faseAprovada, tentativasDaFase } from './quiz.js';

export const NIVEIS = [
  { id: 'em_aprendizado', nome: 'Em aprendizado' },
  { id: 'iniciante', nome: 'Iniciante' },
  { id: 'intermediario', nome: 'Intermediário' },
  { id: 'avancado', nome: 'Avançado' },
];

export const CLASSIFICACOES = {
  ponto_forte: 'Ponto forte',
  em_desenvolvimento: 'Em desenvolvimento',
  precisa_reforco: 'Precisa de reforço',
};

/** Nível de acordo com a fase mais alta aprovada. */
export function nivelAlcancado(progresso) {
  const maiorFase = FASES.filter((fase) => faseAprovada(progresso, fase)).reduce(
    (maior, fase) => Math.max(maior, fase),
    0,
  );
  return NIVEIS[maiorFase];
}

/** Melhor tentativa pelos acertos; no empate, a mais recente. */
export function melhorTentativa(tentativas) {
  let melhor = null;
  for (const tentativa of tentativas) {
    if (
      !melhor ||
      tentativa.acertos > melhor.acertos ||
      (tentativa.acertos === melhor.acertos && tentativa.data >= melhor.data)
    ) {
      melhor = tentativa;
    }
  }
  return melhor;
}

/** 80% ou mais: ponto forte; de 50% a 79%: em desenvolvimento; abaixo de 50%: precisa de reforço. */
export function classificar(acertos, total) {
  if (total === 0) return null;
  if (acertos * 100 >= 80 * total) return 'ponto_forte';
  if (acertos * 100 >= 50 * total) return 'em_desenvolvimento';
  return 'precisa_reforco';
}

/**
 * Soma, por tema, os acertos da melhor tentativa de cada fase respondida.
 * Perguntas que não existem mais no banco são ignoradas.
 */
export function resultadoPorTema(progresso, banco) {
  const indice = new Map(banco.perguntas.map((p) => [p.id, p]));
  const soma = new Map(banco.temas.map((t) => [t.id, { acertos: 0, total: 0 }]));
  const fasesRespondidas = [];

  for (const fase of FASES) {
    const melhor = melhorTentativa(tentativasDaFase(progresso, fase));
    if (!melhor) continue;
    fasesRespondidas.push(fase);
    for (const resposta of melhor.respostas) {
      const pergunta = indice.get(resposta.id);
      const acumulado = pergunta && soma.get(pergunta.tema);
      if (!acumulado) continue;
      acumulado.total += 1;
      if (resposta.correta) acumulado.acertos += 1;
    }
  }

  return {
    parcial: fasesRespondidas.length < FASES.length,
    fasesRespondidas,
    temas: banco.temas.map((tema) => {
      const { acertos, total } = soma.get(tema.id);
      return { id: tema.id, nome: tema.nome, acertos, total, classificacao: classificar(acertos, total) };
    }),
  };
}
