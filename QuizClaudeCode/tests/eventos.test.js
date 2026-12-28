import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { validarEvento, prepararLote, tratarRequisicao, LIMITES } from '../lib/eventos.js';
import { criarClienteSupabase, criarRegistrador, configuracaoDoAmbiente, headersDeAutenticacao } from '../lib/supabase.js';
import { sortearTentativa } from '../public/js/quiz.js';
import { criarBancoTeste, criarRng, criarGeradorUuid } from './ajudantes.js';

const banco = criarBancoTeste();
const AGORA = '2026-12-28T12:00:00.000Z';
const PARTICIPANTE = '11111111-1111-4111-8111-111111111111';
const TENTATIVA = '22222222-2222-4222-8222-222222222222';
const perguntas = sortearTentativa({ banco, fase: 1, rng: criarRng(7) });
const indice = new Map(banco.perguntas.map((p) => [p.id, p]));

const novoId = criarGeradorUuid(9);
function evento(tipo, campos = {}, id = novoId()) {
  return { id, tipo, participanteId: PARTICIPANTE, ocorridoEm: '2026-12-28T11:59:00.000Z', tentativaId: TENTATIVA, ...campos };
}
const inicio = (campos) =>
  evento('tentativa_iniciada', { fase: 1, perguntas, versaoBanco: 1, dispositivo: 'celular', ...campos });
const resposta = (campos) =>
  evento('resposta', { perguntaId: perguntas[0], posicao: 1, resposta: true, trocas: 0, tempoMs: 4200, ...campos });

const validar = (e) => validarEvento(e, { banco, agora: AGORA });

describe('validarEvento', () => {
  test('aceita o início da tentativa e converte para snake_case', () => {
    const r = validar(inicio());
    assert.equal(r.ok, true);
    assert.deepEqual(r.registro, {
      id: r.registro.id,
      tipo: 'tentativa_iniciada',
      participante_id: PARTICIPANTE,
      ocorrido_em: '2026-12-28T11:59:00.000Z',
      tentativa_id: TENTATIVA,
      fase: 1,
      perguntas,
      versao_banco: 1,
      dispositivo: 'celular',
    });
  });

  test('recusa composição inválida, fase errada e dispositivo desconhecido', () => {
    assert.equal(validar(inicio({ perguntas: perguntas.slice(0, 9) })).ok, false);
    assert.equal(validar(inicio({ perguntas: [...perguntas.slice(0, 9), perguntas[0]] })).ok, false);
    assert.equal(validar(inicio({ fase: 2 })).ok, false, 'perguntas da fase 1 em uma tentativa da fase 2');
    assert.equal(validar(inicio({ fase: 4 })).ok, false);
    assert.equal(validar(inicio({ dispositivo: 'geladeira' })).ok, false);
    assert.equal(validar(inicio({ versaoBanco: 0 })).ok, false);
  });

  test('corrige a resposta no servidor e preenche fase e tema', () => {
    const pergunta = indice.get(perguntas[0]);
    const certa = validar(resposta({ resposta: pergunta.resposta }));
    const errada = validar(resposta({ resposta: !pergunta.resposta, correta: true }));
    assert.equal(certa.registro.correta, true);
    assert.equal(errada.registro.correta, false, 'o campo "correta" enviado pelo navegador é ignorado');
    assert.equal(certa.registro.fase, pergunta.fase);
    assert.equal(certa.registro.tema, pergunta.tema);
  });

  test('tempo acima de 30 minutos vira nulo; tempo nulo é aceito', () => {
    assert.equal(validar(resposta({ tempoMs: LIMITES.tempoMaxMs })).registro.tempo_ms, LIMITES.tempoMaxMs);
    assert.equal(validar(resposta({ tempoMs: LIMITES.tempoMaxMs + 1 })).registro.tempo_ms, null);
    assert.equal(validar(resposta({ tempoMs: null })).registro.tempo_ms, null);
    assert.equal(validar(resposta({ tempoMs: -1 })).ok, false);
    assert.equal(validar(resposta({ tempoMs: 1.5 })).ok, false);
  });

  test('recusa resposta com pergunta inexistente, posição, trocas ou valor inválidos', () => {
    assert.equal(validar(resposta({ perguntaId: 'nao-existe' })).ok, false);
    assert.equal(validar(resposta({ posicao: 0 })).ok, false);
    assert.equal(validar(resposta({ posicao: 11 })).ok, false);
    assert.equal(validar(resposta({ trocas: 51 })).ok, false);
    assert.equal(validar(resposta({ trocas: 50 })).ok, true);
    assert.equal(validar(resposta({ resposta: 'true' })).ok, false);
  });

  test('recusa UUID inválido, tipo desconhecido e data inválida ou no futuro', () => {
    assert.match(validar(resposta({ participanteId: 'abc' })).motivo, /participanteId/);
    assert.match(validar(evento('resposta', {}, 'x')).motivo, /id inválido/);
    assert.match(validar(evento('clique')).motivo, /tipo/);
    assert.match(validar(resposta({ ocorridoEm: 'ontem' })).motivo, /ocorridoEm/);
    assert.match(validar(resposta({ ocorridoEm: '2026-12-28T12:11:00.000Z' })).motivo, /futuro/);
    assert.equal(validar(resposta({ ocorridoEm: '2026-12-28T12:09:00.000Z' })).ok, true, 'tolera relógio 9 min adiantado');
    assert.equal(validar(resposta({ ocorridoEm: '2026-11-01T08:00:00-03:00' })).ok, true, 'eventos antigos da fila');
  });

  test('descarte exige motivo conhecido; finalização só precisa dos campos comuns', () => {
    assert.equal(validar(evento('tentativa_descartada', { motivo: 'recomeco' })).registro.motivo, 'recomeco');
    assert.equal(validar(evento('tentativa_descartada', { motivo: 'cansei' })).ok, false);
    assert.equal(validar(evento('tentativa_finalizada')).ok, true);
    assert.equal(validar(null).ok, false);
  });
});

describe('prepararLote', () => {
  test('mantém a ordem dos válidos e lista os recusados com o id', () => {
    const lote = [inicio(), resposta({ posicao: 99 }), resposta()];
    const { registros, rejeitados } = prepararLote(lote, { banco, agora: AGORA });
    assert.deepEqual(registros.map((r) => r.tipo), ['tentativa_iniciada', 'resposta']);
    assert.deepEqual(rejeitados, [{ id: lote[1].id, motivo: 'posicao inválida' }]);
  });
});

function requisicao(corpo, { method = 'POST', texto } = {}) {
  return new Request('http://localhost/api/eventos', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'POST' ? (texto ?? JSON.stringify(corpo)) : undefined,
  });
}

function dependencias({ registrar, ...outras } = {}) {
  const chamadas = [];
  const logs = [];
  return {
    chamadas,
    logs,
    deps: {
      obterBanco: async () => banco,
      registrar:
        registrar === null
          ? null
          : async (registros) => {
              chamadas.push(registros);
              return registrar ? registrar(registros) : { aceitos: registros.map((r) => r.id), rejeitados: [] };
            },
      agora: () => AGORA,
      log: (mensagem) => logs.push(mensagem),
      ...outras,
    },
  };
}

describe('tratarRequisicao', () => {
  test('200: grava os válidos em uma chamada e junta os recusados', async () => {
    const { deps, chamadas } = dependencias();
    const lote = [inicio(), resposta({ trocas: -1 })];
    const r = await tratarRequisicao(requisicao({ eventos: lote }), deps);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    const corpo = await r.json();
    assert.deepEqual(corpo.aceitos, [lote[0].id]);
    assert.deepEqual(corpo.rejeitados, [{ id: lote[1].id, motivo: 'trocas inválidas' }]);
    assert.equal(chamadas.length, 1);
    assert.equal(chamadas[0].length, 1);
  });

  test('200 sem chamar o banco quando nenhum evento é válido ou a lista está vazia', async () => {
    const { deps, chamadas } = dependencias();
    assert.equal((await tratarRequisicao(requisicao({ eventos: [] }), deps)).status, 200);
    const r = await tratarRequisicao(requisicao({ eventos: [resposta({ posicao: 0 })] }), deps);
    assert.equal((await r.json()).rejeitados.length, 1);
    assert.equal(chamadas.length, 0);
  });

  test('405 para outros métodos', async () => {
    const { deps } = dependencias();
    const r = await tratarRequisicao(requisicao(null, { method: 'GET' }), deps);
    assert.equal(r.status, 405);
    assert.equal(r.headers.get('allow'), 'POST');
  });

  test('400 para JSON inválido, corpo sem lista, mais de 50 eventos ou acima de 64 KB', async () => {
    const { deps, chamadas } = dependencias();
    const status = async (req) => (await tratarRequisicao(req, deps)).status;
    assert.equal(await status(requisicao(null, { texto: '{eventos' })), 400);
    assert.equal(await status(requisicao({ itens: [] })), 400);
    assert.equal(await status(requisicao([])), 400);
    assert.equal(await status(requisicao({ eventos: Array.from({ length: 51 }, () => resposta()) })), 400);
    assert.equal(await status(requisicao({ eventos: [], lixo: 'x'.repeat(LIMITES.bytesPorLote) })), 400);
    assert.equal(chamadas.length, 0);
  });

  test('503 sem Supabase configurado, com falha na gravação ou resposta inesperada', async () => {
    const lote = { eventos: [inicio()] };
    assert.equal((await tratarRequisicao(requisicao(lote), dependencias({ registrar: null }).deps)).status, 503);

    const falha = dependencias({ registrar: () => Promise.reject(new Error('timeout')) });
    assert.equal((await tratarRequisicao(requisicao(lote), falha.deps)).status, 503);
    assert.equal(falha.logs.length, 1);

    const estranha = dependencias({ registrar: () => ({ ok: true }) });
    assert.equal((await tratarRequisicao(requisicao(lote), estranha.deps)).status, 503);

    const semBanco = dependencias({ obterBanco: () => Promise.reject(new Error('ENOENT')) });
    assert.equal((await tratarRequisicao(requisicao(lote), semBanco.deps)).status, 503);
  });

  test('a resposta não devolve dados do banco além de ids e motivos', async () => {
    const { deps } = dependencias({
      registrar: (registros) => ({ aceitos: [registros[0].id], rejeitados: [], linhas: [{ segredo: 1 }] }),
    });
    const corpo = await (await tratarRequisicao(requisicao({ eventos: [inicio()] }), deps)).json();
    assert.deepEqual(Object.keys(corpo).sort(), ['aceitos', 'rejeitados']);
  });
});

describe('cliente Supabase', () => {
  function fetchFalso(resposta = { status: 200, corpo: { aceitos: [], rejeitados: [] } }) {
    const chamadas = [];
    const fn = async (url, opcoes) => {
      chamadas.push({ url, opcoes });
      return new Response(JSON.stringify(resposta.corpo), { status: resposta.status });
    };
    return { fn, chamadas };
  }

  test('chave sb_secret_ vai só no apikey; chave JWT legada também em Authorization', () => {
    assert.deepEqual(headersDeAutenticacao('sb_secret_abc'), { apikey: 'sb_secret_abc' });
    assert.deepEqual(headersDeAutenticacao('eyJhbGciOi.x.y'), {
      apikey: 'eyJhbGciOi.x.y',
      Authorization: 'Bearer eyJhbGciOi.x.y',
    });
  });

  test('registrar chama o rpc registrar_eventos com p_eventos', async () => {
    const { fn, chamadas } = fetchFalso();
    const cliente = criarClienteSupabase({ url: 'https://exemplo.supabase.co/', chave: 'sb_secret_abc', fetch: fn });
    await criarRegistrador(cliente)([{ id: 'a' }]);
    assert.equal(chamadas[0].url, 'https://exemplo.supabase.co/rest/v1/rpc/registrar_eventos');
    assert.equal(chamadas[0].opcoes.method, 'POST');
    assert.deepEqual(JSON.parse(chamadas[0].opcoes.body), { p_eventos: [{ id: 'a' }] });
    assert.equal(chamadas[0].opcoes.headers.apikey, 'sb_secret_abc');
  });

  test('erro do Supabase vira exceção sem a chave na mensagem', async () => {
    const { fn } = fetchFalso({ status: 401, corpo: { code: 'PGRST301', message: 'Invalid API key' } });
    const cliente = criarClienteSupabase({ url: 'https://exemplo.supabase.co', chave: 'sb_secret_abc', fetch: fn });
    await assert.rejects(cliente.rpc('registrar_eventos', {}), (erro) => {
      assert.equal(erro.status, 401);
      assert.match(erro.message, /PGRST301/);
      assert.doesNotMatch(erro.message, /sb_secret_abc/);
      return true;
    });
  });

  test('configuracaoDoAmbiente exige URL e chave', () => {
    assert.equal(configuracaoDoAmbiente({}), null);
    assert.equal(configuracaoDoAmbiente({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SECRET_KEY: ' ' }), null);
    assert.deepEqual(configuracaoDoAmbiente({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_a' }), {
      url: 'https://x.supabase.co',
      chave: 'sb_secret_a',
    });
  });
});
