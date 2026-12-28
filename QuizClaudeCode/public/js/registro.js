// Registro anônimo de interação: eventos, fila e envio (PRD, seção 6.5).
// A primeira parte é pura (sem DOM, localStorage nem rede) e é coberta pelos testes.
// criarRegistro() junta as peças, recebendo o envio, o relógio e os timers como parâmetros.
// O registro nunca bloqueia o quiz: falhas só deixam os eventos esperando na fila.

export const URL_API = 'api/eventos';

export const LIMITES_FILA = {
  maximo: 500,
  porLote: 50,
  bytesPorLote: 64 * 1024,
  esperaInicialMs: 2000,
  esperaMaxMs: 5 * 60 * 1000,
};

const codificador = new TextEncoder();
const bytes = (texto) => codificador.encode(texto).length;

/** Tipo de dispositivo deduzido da largura da janela: a única informação de contexto coletada. */
export function dispositivoPorLargura(largura) {
  if (largura < 640) return 'celular';
  if (largura < 1024) return 'tablet';
  return 'computador';
}

/**
 * Indica se um evento da tentativa deve ser criado. Com a opção "Não registrar" ativa,
 * nada é criado. Ao reativar no meio de uma tentativa, ela continua sem registro
 * (tentativaIgnorada), e o registro volta na próxima.
 */
export function deveRegistrar(progresso, tentativaId) {
  return progresso.registro.ativo === true && tentativaId !== progresso.registro.tentativaIgnorada;
}

/** Liga ou desliga o registro. Desligar esvazia a fila. */
export function alternarRegistro(progresso, ativo) {
  if (progresso.registro.ativo === ativo) return progresso;
  if (!ativo) return { ...progresso, registro: { ativo: false }, filaEnvio: [] };
  const emAndamento = progresso.emAndamento?.tentativaId;
  return { ...progresso, registro: emAndamento ? { ativo: true, tentativaIgnorada: emAndamento } : { ativo: true } };
}

export function criarEvento({ tipo, campos, participanteId, id, ocorridoEm }) {
  return { id, tipo, participanteId, ocorridoEm, ...campos };
}

/** Acrescenta ao fim da fila. Acima do máximo, descarta os mais antigos. */
export function enfileirar(fila, evento) {
  const nova = [...fila, evento];
  return nova.length > LIMITES_FILA.maximo ? nova.slice(nova.length - LIMITES_FILA.maximo) : nova;
}

/** Primeiros eventos da fila, até 50 e até 64 KB no corpo { "eventos": [...] }. Sempre leva ao menos 1. */
export function proximoLote(fila) {
  const lote = [];
  let tamanho = bytes('{"eventos":[]}');
  for (const evento of fila) {
    if (lote.length === LIMITES_FILA.porLote) break;
    const extra = bytes(JSON.stringify(evento)) + (lote.length > 0 ? 1 : 0);
    if (lote.length > 0 && tamanho + extra > LIMITES_FILA.bytesPorLote) break;
    lote.push(evento);
    tamanho += extra;
  }
  return lote;
}

export function removerDaFila(fila, ids) {
  const enviados = new Set(ids);
  return fila.filter((evento) => !enviados.has(evento.id));
}

/** Espera antes de tentar de novo: 2 s, 4 s, 8 s... até 5 minutos. */
export function proximaEspera(falhas) {
  const espera = LIMITES_FILA.esperaInicialMs * 2 ** Math.max(0, falhas - 1);
  return Math.min(espera, LIMITES_FILA.esperaMaxMs);
}

/**
 * O que fazer com o lote depois do envio. Com 200, cada evento foi aceito ou rejeitado
 * e sai da fila. Com 400, o lote é inválido e reenviar não adiantaria. Erro de rede
 * (status null), 5xx, 503 e qualquer outro status mantêm o lote para nova tentativa.
 */
export function destinoDoLote(status) {
  return status === 200 || status === 400 ? 'remover' : 'manter';
}

/** Envio pela rede: devolve o status HTTP ou null em caso de erro de rede. */
export function criarEnvioPorFetch(fetchFn = (...args) => fetch(...args), url = URL_API) {
  return async (eventos) => {
    try {
      const resposta = await fetchFn(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventos }),
        keepalive: true,
      });
      return resposta.status;
    } catch {
      return null;
    }
  };
}

/**
 * @param {object} deps
 * @param {() => object} deps.obterProgresso   progresso atual
 * @param {(progresso: object) => void} deps.atualizar  grava o novo progresso
 * @param {(eventos: object[]) => Promise<number|null>} deps.enviarLote
 * @param {() => string} deps.gerarId
 * @param {() => string} deps.agora
 */
export function criarRegistro({
  obterProgresso,
  atualizar,
  enviarLote,
  gerarId,
  agora,
  agendar = (funcao, ms) => setTimeout(funcao, ms),
  cancelar = (timer) => clearTimeout(timer),
  log = () => {},
}) {
  let enviando = false;
  let falhas = 0;
  let timer = null;
  let ultimoLoteAoSair = '';

  function cancelarEspera() {
    if (timer !== null) cancelar(timer);
    timer = null;
  }

  async function enviar() {
    if (enviando || timer !== null) return;
    const lote = proximoLote(obterProgresso().filaEnvio);
    if (lote.length === 0) return;

    enviando = true;
    let status;
    try {
      status = await enviarLote(lote);
    } catch {
      status = null;
    } finally {
      enviando = false;
    }

    if (destinoDoLote(status) === 'remover') {
      if (status === 400) log('Lote de eventos recusado pela API (400).');
      falhas = 0;
      const progresso = obterProgresso();
      atualizar({ ...progresso, filaEnvio: removerDaFila(progresso.filaEnvio, lote.map((e) => e.id)) });
      return enviar();
    }

    falhas += 1;
    timer = agendar(() => {
      timer = null;
      enviar();
    }, proximaEspera(falhas));
  }

  return {
    /** Cria o evento, coloca na fila e tenta enviar. Não lança erro nem espera a rede. */
    registrar(tipo, campos) {
      const progresso = obterProgresso();
      if (!deveRegistrar(progresso, campos.tentativaId)) return;
      const evento = criarEvento({ tipo, campos, participanteId: progresso.participanteId, id: gerarId(), ocorridoEm: agora() });
      atualizar({ ...progresso, filaEnvio: enfileirar(progresso.filaEnvio, evento) });
      enviar();
    },

    enviar,

    /**
     * Ao esconder ou fechar a página: envia o próximo lote sem esperar a resposta.
     * A fila só é limpa na próxima visita. Ao fechar a aba, visibilitychange e pagehide
     * disparam juntos: o mesmo lote não é enviado duas vezes seguidas.
     */
    enviarAoSair() {
      const lote = proximoLote(obterProgresso().filaEnvio);
      const chave = lote.map((evento) => evento.id).join(',');
      if (lote.length === 0 || chave === ultimoLoteAoSair) return;
      ultimoLoteAoSair = chave;
      enviarLote(lote).catch(() => {});
    },

    /** Volta a conexão: tenta logo, sem esperar o fim da espera crescente. */
    retomar() {
      cancelarEspera();
      falhas = 0;
      return enviar();
    },

    alternar(ativo) {
      atualizar(alternarRegistro(obterProgresso(), ativo));
      if (!ativo) {
        cancelarEspera();
        falhas = 0;
      }
    },
  };
}
