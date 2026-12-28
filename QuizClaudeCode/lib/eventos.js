// Validação e correção dos eventos recebidos em POST /api/eventos (PRD, seção 6.5).
// Funções puras: o banco de perguntas, o relógio e a gravação entram como parâmetros.
// As regras que dependem do que já está gravado (tentativa existente, em andamento,
// pergunta na posição sorteada...) ficam na função SQL registrar_eventos.

import {
  FASES,
  MAX_TROCAS_REGISTRADAS,
  PERGUNTAS_POR_TENTATIVA,
  indexarPerguntas,
  validarComposicao,
} from '../public/js/quiz.js';

export const LIMITES = {
  eventosPorLote: 50,
  bytesPorLote: 64 * 1024,
  trocas: MAX_TROCAS_REGISTRADAS,
  tempoMaxMs: 30 * 60 * 1000,
  // Tolerância para relógios adiantados no navegador.
  futuroMaxMs: 10 * 60 * 1000,
};

export const TIPOS = ['tentativa_iniciada', 'resposta', 'tentativa_finalizada', 'tentativa_descartada'];
export const DISPOSITIVOS = ['celular', 'tablet', 'computador'];
export const MOTIVOS_DESCARTE = ['recomeco', 'pergunta_inexistente'];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/;

const ehObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const ehUuid = (valor) => typeof valor === 'string' && UUID.test(valor);
const ehInteiroEntre = (valor, min, max) => Number.isInteger(valor) && valor >= min && valor <= max;

class Recusa extends Error {}
const recusar = (motivo) => {
  throw new Recusa(motivo);
};

/**
 * Valida um evento e devolve o registro pronto para a função SQL, em snake_case,
 * com fase, tema e correta calculados a partir do banco de perguntas.
 * @returns {{ ok: true, registro: object } | { ok: false, motivo: string }}
 */
export function validarEvento(evento, { banco, indice = indexarPerguntas(banco), agora }) {
  try {
    return { ok: true, registro: montarRegistro(evento, banco, indice, agora) };
  } catch (erro) {
    if (erro instanceof Recusa) return { ok: false, motivo: erro.message };
    throw erro;
  }
}

function montarRegistro(evento, banco, indice, agora) {
  if (!ehObjeto(evento)) recusar('evento precisa ser um objeto');
  if (!ehUuid(evento.id)) recusar('id inválido');
  if (!TIPOS.includes(evento.tipo)) recusar('tipo desconhecido');
  if (!ehUuid(evento.participanteId)) recusar('participanteId inválido');
  if (!ehUuid(evento.tentativaId)) recusar('tentativaId inválido');

  const ocorrido = typeof evento.ocorridoEm === 'string' && ISO_8601.test(evento.ocorridoEm) ? Date.parse(evento.ocorridoEm) : NaN;
  if (Number.isNaN(ocorrido)) recusar('ocorridoEm inválido');
  if (ocorrido > Date.parse(agora) + LIMITES.futuroMaxMs) recusar('ocorridoEm no futuro');

  const base = {
    id: evento.id.toLowerCase(),
    tipo: evento.tipo,
    participante_id: evento.participanteId.toLowerCase(),
    ocorrido_em: new Date(ocorrido).toISOString(),
    tentativa_id: evento.tentativaId.toLowerCase(),
  };

  switch (evento.tipo) {
    case 'tentativa_iniciada': {
      if (!FASES.includes(evento.fase)) recusar('fase inválida');
      const composicao = validarComposicao(evento.perguntas, banco, evento.fase);
      if (!composicao.valida) recusar(composicao.erro);
      if (!Number.isInteger(evento.versaoBanco) || evento.versaoBanco < 1) recusar('versaoBanco inválida');
      if (!DISPOSITIVOS.includes(evento.dispositivo)) recusar('dispositivo inválido');
      return {
        ...base,
        fase: evento.fase,
        perguntas: [...evento.perguntas],
        versao_banco: evento.versaoBanco,
        dispositivo: evento.dispositivo,
      };
    }

    case 'resposta': {
      const pergunta = typeof evento.perguntaId === 'string' ? indice.get(evento.perguntaId) : undefined;
      if (!pergunta) recusar('pergunta inexistente');
      if (!ehInteiroEntre(evento.posicao, 1, PERGUNTAS_POR_TENTATIVA)) recusar('posicao inválida');
      if (typeof evento.resposta !== 'boolean') recusar('resposta inválida');
      if (!ehInteiroEntre(evento.trocas, 0, LIMITES.trocas)) recusar('trocas inválidas');
      if (evento.tempoMs !== null && !(Number.isInteger(evento.tempoMs) && evento.tempoMs >= 0)) {
        recusar('tempoMs inválido');
      }
      return {
        ...base,
        pergunta_id: pergunta.id,
        fase: pergunta.fase,
        tema: pergunta.tema,
        posicao: evento.posicao,
        resposta: evento.resposta,
        // Correção no servidor: o navegador não informa se acertou.
        correta: evento.resposta === pergunta.resposta,
        trocas: evento.trocas,
        tempo_ms: evento.tempoMs !== null && evento.tempoMs <= LIMITES.tempoMaxMs ? evento.tempoMs : null,
      };
    }

    case 'tentativa_finalizada':
      return base;

    case 'tentativa_descartada':
      if (!MOTIVOS_DESCARTE.includes(evento.motivo)) recusar('motivo inválido');
      return { ...base, motivo: evento.motivo };
  }
  return recusar('tipo desconhecido');
}

/**
 * Separa um lote em registros válidos (na ordem recebida) e recusados.
 * @returns {{ registros: object[], rejeitados: {id: string|null, motivo: string}[] }}
 */
export function prepararLote(eventos, { banco, agora }) {
  const indice = indexarPerguntas(banco);
  const registros = [];
  const rejeitados = [];
  for (const evento of eventos) {
    const resultado = validarEvento(evento, { banco, indice, agora });
    if (resultado.ok) registros.push(resultado.registro);
    else rejeitados.push({ id: typeof evento?.id === 'string' ? evento.id : null, motivo: resultado.motivo });
  }
  return { registros, rejeitados };
}

const HEADERS_JSON = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };

function json(status, corpo, extras = {}) {
  return new Response(JSON.stringify(corpo), { status, headers: { ...HEADERS_JSON, ...extras } });
}

/**
 * Trata POST /api/eventos.
 * @param {Request} request
 * @param {object} deps
 * @param {() => Promise<object>} deps.obterBanco  banco de perguntas do mesmo deploy
 * @param {((registros: object[]) => Promise<{aceitos: string[], rejeitados: object[]}>) | null} deps.registrar
 *   grava no Supabase; null quando as variáveis de ambiente não estão configuradas
 * @param {() => string} [deps.agora]
 * @param {(mensagem: string, erro?: unknown) => void} [deps.log]
 * @returns {Promise<Response>}
 */
export async function tratarRequisicao(request, { obterBanco, registrar, agora = () => new Date().toISOString(), log = console.error }) {
  if (request.method !== 'POST') {
    return json(405, { erro: 'Método não permitido' }, { Allow: 'POST' });
  }
  if (!registrar) {
    return json(503, { erro: 'Registro não configurado' });
  }

  const declarado = Number(request.headers.get('content-length'));
  if (declarado > LIMITES.bytesPorLote) return json(400, { erro: 'Corpo acima de 64 KB' });

  let texto;
  try {
    texto = await request.text();
  } catch {
    return json(400, { erro: 'Corpo ilegível' });
  }
  if (new TextEncoder().encode(texto).length > LIMITES.bytesPorLote) {
    return json(400, { erro: 'Corpo acima de 64 KB' });
  }

  let corpo;
  try {
    corpo = JSON.parse(texto);
  } catch {
    return json(400, { erro: 'JSON inválido' });
  }
  if (!ehObjeto(corpo) || !Array.isArray(corpo.eventos)) {
    return json(400, { erro: 'O corpo precisa ter a lista "eventos"' });
  }
  if (corpo.eventos.length > LIMITES.eventosPorLote) {
    return json(400, { erro: `No máximo ${LIMITES.eventosPorLote} eventos por lote` });
  }

  let banco;
  try {
    banco = await obterBanco();
  } catch (erro) {
    log('Não foi possível carregar o banco de perguntas.', erro);
    return json(503, { erro: 'Registro indisponível' });
  }

  const { registros, rejeitados } = prepararLote(corpo.eventos, { banco, agora: agora() });
  if (registros.length === 0) return json(200, { aceitos: [], rejeitados });

  let gravado;
  try {
    gravado = await registrar(registros);
  } catch (erro) {
    log('Falha ao gravar os eventos no Supabase.', erro);
    return json(503, { erro: 'Registro indisponível' });
  }
  if (!ehObjeto(gravado) || !Array.isArray(gravado.aceitos) || !Array.isArray(gravado.rejeitados)) {
    log('Resposta inesperada do Supabase.', gravado);
    return json(503, { erro: 'Registro indisponível' });
  }

  return json(200, { aceitos: gravado.aceitos, rejeitados: [...rejeitados, ...gravado.rejeitados] });
}
