import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  LIMITES_FILA,
  dispositivoPorLargura,
  deveRegistrar,
  alternarRegistro,
  enfileirar,
  proximoLote,
  removerDaFila,
  proximaEspera,
  destinoDoLote,
  criarEnvioPorFetch,
  criarRegistro,
} from '../public/js/registro.js';
import { progressoNovo, normalizar } from '../public/js/storage.js';
import { criarBancoTeste, criarGeradorUuid } from './ajudantes.js';

const eventoN = (n, extra = {}) => ({ id: `e-${n}`, tipo: 'resposta', ...extra });

describe('funções puras', () => {
  test('dispositivo pela largura da janela', () => {
    assert.equal(dispositivoPorLargura(320), 'celular');
    assert.equal(dispositivoPorLargura(639), 'celular');
    assert.equal(dispositivoPorLargura(768), 'tablet');
    assert.equal(dispositivoPorLargura(1024), 'computador');
  });

  test('a fila guarda no máximo 500 eventos e descarta os mais antigos', () => {
    let fila = [];
    for (let n = 1; n <= 503; n++) fila = enfileirar(fila, eventoN(n));
    assert.equal(fila.length, LIMITES_FILA.maximo);
    assert.equal(fila[0].id, 'e-4');
    assert.equal(fila.at(-1).id, 'e-503');
  });

  test('lote de até 50 eventos, na ordem da fila', () => {
    const fila = Array.from({ length: 120 }, (_, i) => eventoN(i + 1));
    const lote = proximoLote(fila);
    assert.equal(lote.length, 50);
    assert.deepEqual(lote.map((e) => e.id).slice(0, 2), ['e-1', 'e-2']);
    assert.deepEqual(proximoLote([]), []);
  });

  test('lote respeita 64 KB no corpo enviado', () => {
    const grande = 'x'.repeat(20 * 1024);
    const fila = Array.from({ length: 5 }, (_, i) => eventoN(i + 1, { texto: grande }));
    const lote = proximoLote(fila);
    assert.equal(lote.length, 3);
    assert.ok(new TextEncoder().encode(JSON.stringify({ eventos: lote })).length <= LIMITES_FILA.bytesPorLote);
  });

  test('remove da fila só os eventos enviados', () => {
    const fila = [eventoN(1), eventoN(2), eventoN(3)];
    assert.deepEqual(removerDaFila(fila, ['e-1', 'e-3']), [eventoN(2)]);
  });

  test('espera crescente até 5 minutos', () => {
    assert.equal(proximaEspera(1), 2000);
    assert.equal(proximaEspera(2), 4000);
    assert.equal(proximaEspera(3), 8000);
    assert.equal(proximaEspera(20), 5 * 60 * 1000);
  });

  test('200 e 400 tiram o lote da fila; rede, 5xx e 503 mantêm', () => {
    assert.equal(destinoDoLote(200), 'remover');
    assert.equal(destinoDoLote(400), 'remover');
    for (const status of [null, 500, 502, 503, 404]) assert.equal(destinoDoLote(status), 'manter');
  });
});

describe('opção de não registrar', () => {
  const base = () => ({ ...progressoNovo(() => 'p-1'), filaEnvio: [eventoN(1)] });

  test('desligar esvazia a fila e impede novos eventos', () => {
    const p = alternarRegistro(base(), false);
    assert.deepEqual(p.registro, { ativo: false });
    assert.deepEqual(p.filaEnvio, []);
    assert.equal(deveRegistrar(p, 't-1'), false);
  });

  test('religar fora de uma tentativa volta a registrar já', () => {
    const p = alternarRegistro(alternarRegistro(base(), false), true);
    assert.deepEqual(p.registro, { ativo: true });
    assert.equal(deveRegistrar(p, 't-novo'), true);
  });

  test('religar no meio de uma tentativa só volta a registrar na próxima', () => {
    const desligado = { ...alternarRegistro(base(), false), emAndamento: { tentativaId: 't-atual' } };
    const p = alternarRegistro(desligado, true);
    assert.equal(deveRegistrar(p, 't-atual'), false);
    assert.equal(deveRegistrar(p, 't-proxima'), true);
  });

  test('alternar para o mesmo valor não muda nada', () => {
    const p = base();
    assert.equal(alternarRegistro(p, true), p);
  });

  test('o storage preserva tentativaIgnorada e descarta itens inválidos da fila', () => {
    const banco = criarBancoTeste();
    const dados = {
      ...progressoNovo(() => 'p-1'),
      registro: { ativo: true, tentativaIgnorada: 't-1' },
      filaEnvio: [eventoN(1), null, { tipo: 'resposta' }, 'lixo'],
    };
    const { progresso } = normalizar(dados, banco, () => 'p-2');
    assert.deepEqual(progresso.registro, { ativo: true, tentativaIgnorada: 't-1' });
    assert.deepEqual(progresso.filaEnvio, [eventoN(1)]);
    const desligado = normalizar({ ...dados, registro: { ativo: false, tentativaIgnorada: 't-1' } }, banco, () => 'p-2');
    assert.deepEqual(desligado.progresso.registro, { ativo: false });
  });
});

/** Monta um registro com envio, timers e relógio falsos. */
function montar({ respostas = [], progressoInicial } = {}) {
  let progresso = progressoInicial ?? progressoNovo(() => '11111111-1111-4111-8111-111111111111');
  const enviados = [];
  const timers = [];
  const pendentes = [...respostas];
  const registro = criarRegistro({
    obterProgresso: () => progresso,
    atualizar: (novo) => {
      progresso = novo;
    },
    enviarLote: async (eventos) => {
      enviados.push(eventos.map((e) => e.id));
      const proxima = pendentes.length > 0 ? pendentes.shift() : 200;
      if (proxima instanceof Error) throw proxima;
      return proxima;
    },
    gerarId: criarGeradorUuid(5),
    agora: () => '2026-12-28T12:00:00.000Z',
    agendar: (funcao, ms) => {
      timers.push({ funcao, ms });
      return timers.length;
    },
    cancelar: () => {},
  });
  return { registro, enviados, timers, progresso: () => progresso };
}

const esperarFila = () => new Promise((resolver) => setImmediate(resolver));

describe('criarRegistro', () => {
  test('cria o evento com id, participante e data, e envia logo', async () => {
    const { registro, enviados, progresso } = montar();
    registro.registrar('tentativa_finalizada', { tentativaId: 't-1' });
    const [evento] = progresso().filaEnvio;
    assert.deepEqual(evento, {
      id: '00000005-0000-4000-8000-000000000001',
      tipo: 'tentativa_finalizada',
      participanteId: '11111111-1111-4111-8111-111111111111',
      ocorridoEm: '2026-12-28T12:00:00.000Z',
      tentativaId: 't-1',
    });
    await esperarFila();
    assert.equal(enviados.length, 1);
    assert.deepEqual(progresso().filaEnvio, [], '200 tira o evento da fila');
  });

  test('com registro desligado, nada é criado nem enviado', async () => {
    const { registro, enviados, progresso } = montar();
    registro.alternar(false);
    registro.registrar('resposta', { tentativaId: 't-1' });
    await esperarFila();
    assert.deepEqual(progresso().filaEnvio, []);
    assert.equal(enviados.length, 0);
  });

  test('falha de rede mantém a fila e agenda nova tentativa com espera crescente', async () => {
    const { registro, enviados, timers, progresso } = montar({ respostas: [new Error('offline'), 503, 200] });
    registro.registrar('resposta', { tentativaId: 't-1' });
    await esperarFila();
    assert.equal(progresso().filaEnvio.length, 1);
    assert.equal(timers.at(-1).ms, 2000);

    registro.registrar('resposta', { tentativaId: 't-1' });
    await esperarFila();
    assert.equal(enviados.length, 1, 'durante a espera, novos eventos só entram na fila');

    timers.at(-1).funcao();
    await esperarFila();
    assert.equal(timers.at(-1).ms, 4000, '503 também mantém e dobra a espera');
    assert.equal(progresso().filaEnvio.length, 2);

    timers.at(-1).funcao();
    await esperarFila();
    assert.deepEqual(progresso().filaEnvio, []);
    assert.deepEqual(enviados.at(-1).length, 2, 'o reenvio leva os dois eventos, na ordem');
  });

  test('400 descarta o lote para não travar a fila', async () => {
    const { registro, progresso } = montar({ respostas: [400] });
    registro.registrar('resposta', { tentativaId: 't-1' });
    await esperarFila();
    assert.deepEqual(progresso().filaEnvio, []);
  });

  test('envia a fila em lotes sucessivos até esvaziar', async () => {
    const fila = Array.from({ length: 120 }, (_, i) => eventoN(i + 1));
    const { registro, enviados, progresso } = montar({
      progressoInicial: { ...progressoNovo(() => 'p-1'), filaEnvio: fila },
    });
    await registro.enviar();
    assert.deepEqual(enviados.map((lote) => lote.length), [50, 50, 20]);
    assert.deepEqual(progresso().filaEnvio, []);
  });

  test('retomar cancela a espera e tenta de novo na hora', async () => {
    const { registro, enviados, progresso } = montar({ respostas: [null, 200] });
    registro.registrar('resposta', { tentativaId: 't-1' });
    await esperarFila();
    await registro.retomar();
    assert.equal(enviados.length, 2);
    assert.deepEqual(progresso().filaEnvio, []);
  });

  test('enviarAoSair manda o próximo lote sem mexer na fila', async () => {
    const fila = [eventoN(1), eventoN(2)];
    const { registro, enviados, progresso } = montar({
      progressoInicial: { ...progressoNovo(() => 'p-1'), filaEnvio: fila },
    });
    registro.enviarAoSair();
    await esperarFila();
    assert.deepEqual(enviados, [['e-1', 'e-2']]);
    assert.equal(progresso().filaEnvio.length, 2, 'a limpeza fica para a próxima visita');
  });

  test('enviarAoSair não repete o mesmo lote quando visibilitychange e pagehide disparam juntos', async () => {
    const fila = [eventoN(1)];
    const { registro, enviados } = montar({
      progressoInicial: { ...progressoNovo(() => 'p-1'), filaEnvio: fila },
    });
    registro.enviarAoSair();
    registro.enviarAoSair();
    await esperarFila();
    assert.deepEqual(enviados, [['e-1']]);

    registro.registrar('resposta', { tentativaId: 't-1' });
    await esperarFila();
    enviados.length = 0;
    registro.enviarAoSair();
    await esperarFila();
    assert.equal(enviados.length, 0, 'a fila esvaziou com o envio normal');
  });

  test('enviarAoSair volta a enviar quando a fila muda', async () => {
    // 1ª resposta: o envio ao sair; 2ª: o envio normal do novo evento falha e o mantém na fila.
    const { registro, enviados, progresso } = montar({
      respostas: [200, 503],
      progressoInicial: { ...progressoNovo(() => 'p-1'), filaEnvio: [eventoN(1)] },
    });
    registro.enviarAoSair();
    await esperarFila();
    registro.registrar('resposta', { tentativaId: 't-1' });
    await esperarFila();
    assert.equal(progresso().filaEnvio.length, 2);
    enviados.length = 0;
    registro.enviarAoSair();
    await esperarFila();
    assert.equal(enviados.length, 1);
    assert.equal(enviados[0].length, 2, 'o lote novo inclui o evento recém-criado');
  });
});

describe('criarEnvioPorFetch', () => {
  test('POST com keepalive para api/eventos; erro de rede vira null', async () => {
    let chamada;
    const envio = criarEnvioPorFetch(async (url, opcoes) => {
      chamada = { url, opcoes };
      return { status: 200 };
    });
    assert.equal(await envio([eventoN(1)]), 200);
    assert.equal(chamada.url, 'api/eventos');
    assert.equal(chamada.opcoes.keepalive, true);
    assert.deepEqual(JSON.parse(chamada.opcoes.body), { eventos: [eventoN(1)] });

    const offline = criarEnvioPorFetch(async () => {
      throw new TypeError('Failed to fetch');
    });
    assert.equal(await offline([eventoN(1)]), null);
  });
});
