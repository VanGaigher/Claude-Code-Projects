// Utilitários compartilhados pelos testes.

export const TEMAS = [
  { id: 'conceitos', nome: 'Conceitos e valor' },
  { id: 'uso', nome: 'Uso no dia a dia' },
  { id: 'contexto', nome: 'Contexto e memória' },
  { id: 'extensoes', nome: 'Extensões e automação' },
  { id: 'seguranca', nome: 'Segurança e permissões' },
];

/** Gerador pseudoaleatório determinístico (mulberry32). */
export function criarRng(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Banco com a distribuição da seção 4.2: 3 fases × 5 temas × 4 perguntas (2 verdadeiras e 2 falsas). */
export function criarBancoTeste() {
  const perguntas = [];
  for (const fase of [1, 2, 3]) {
    for (const { id: tema } of TEMAS) {
      for (let n = 1; n <= 4; n++) {
        perguntas.push({
          id: `f${fase}-${tema}-0${n}`,
          fase,
          tema,
          afirmacao: `Afirmação ${n} de ${tema} na fase ${fase}.`,
          resposta: n <= 2,
          explicacao: 'Explicação de teste.',
          fonte: 'https://code.claude.com/docs/pt/overview',
          status: 'rascunho',
        });
      }
    }
  }
  return { versao: 1, atualizadoEm: '2026-12-28', temas: TEMAS, perguntas };
}

/** Gerador de IDs previsível. */
export function criarGeradorId(prefixo = 'id') {
  let n = 0;
  return () => `${prefixo}-${++n}`;
}

/** Imitação simples de localStorage. */
export function criarStorageFalso(inicial = {}) {
  const dados = new Map(Object.entries(inicial));
  return {
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
    dados,
  };
}

/** Respostas (booleanas) que acertam exatamente `acertos` perguntas da lista de IDs. */
export function respostasComAcertos(ids, banco, acertos) {
  const indice = new Map(banco.perguntas.map((p) => [p.id, p]));
  return ids.map((id, i) => (i < acertos ? indice.get(id).resposta : !indice.get(id).resposta));
}

/** Tentativa finalizada no formato do progresso (seção 6.4). */
export function tentativaFinalizada(ids, banco, acertos, data) {
  const respostas = respostasComAcertos(ids, banco, acertos);
  const indice = new Map(banco.perguntas.map((p) => [p.id, p]));
  return {
    id: `t-${data}`,
    data,
    acertos,
    respostas: ids.map((id, i) => ({
      id,
      resposta: respostas[i],
      correta: respostas[i] === indice.get(id).resposta,
    })),
  };
}

/** UUIDs determinísticos e válidos (formato v4), para os testes do registro e da API. */
export function criarGeradorUuid(prefixo = 0) {
  let n = 0;
  return () => `${String(prefixo).padStart(8, '0')}-0000-4000-8000-${String(++n).padStart(12, '0')}`;
}
