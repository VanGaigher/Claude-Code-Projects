import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  CHAVE,
  criarArmazenamento,
  carregar,
  salvar,
  recomecar,
  progressoNovo,
} from '../public/js/storage.js';
import { sortearTentativa, iniciarTentativa, confirmarResposta } from '../public/js/quiz.js';
import { criarBancoTeste, criarRng, criarGeradorId, criarStorageFalso, tentativaFinalizada } from './ajudantes.js';

const banco = criarBancoTeste();

function armazenamentoCom(conteudo) {
  const storage = criarStorageFalso(conteudo === undefined ? {} : { [CHAVE]: conteudo });
  return { storage, armazenamento: criarArmazenamento(() => storage) };
}

function progressoExemplo() {
  const gerarId = criarGeradorId('participante');
  const ids = sortearTentativa({ banco, fase: 1, rng: criarRng(1) });
  let progresso = {
    ...progressoNovo(gerarId),
    fases: { 1: { aprovada: true, tentativas: [tentativaFinalizada(ids, banco, 8, '2026-12-28T14:00:00.000Z')] } },
    filaEnvio: [{ id: 'evento-1', tipo: 'resposta' }],
  };
  const ids2 = sortearTentativa({ banco, fase: 2, rng: criarRng(2) });
  progresso = iniciarTentativa(progresso, { tentativaId: 't-2', fase: 2, perguntas: ids2, agora: '2026-12-28T14:10:00.000Z' });
  ({ progresso } = confirmarResposta(progresso, true, '2026-12-28T14:11:00.000Z'));
  return progresso;
}

describe('carregar', () => {
  test('na primeira visita, cria um progresso novo com identificador anônimo', () => {
    const { armazenamento } = armazenamentoCom();
    const { progresso, descartada } = carregar(armazenamento, banco, criarGeradorId('novo'));
    assert.equal(armazenamento.disponivel, true);
    assert.equal(descartada, null);
    assert.deepEqual(progresso, {
      versao: 1,
      participanteId: 'novo-1',
      registro: { ativo: true },
      fases: {},
      emAndamento: null,
      filaEnvio: [],
    });
  });

  test('salvar e carregar mantêm a pergunta atual e as respostas (recarga no meio da fase)', () => {
    const { armazenamento } = armazenamentoCom();
    const original = progressoExemplo();
    assert.equal(salvar(armazenamento, original), true);
    const { progresso, descartada } = carregar(armazenamento, banco, criarGeradorId('novo'));
    assert.equal(descartada, null);
    assert.deepEqual(progresso, original);
    assert.equal(progresso.emAndamento.indice, 1);
    assert.deepEqual(progresso.emAndamento.respostas, [true]);
  });

  const corrompidos = [
    ['JSON inválido', '{ isto não é json'],
    ['versão desconhecida', JSON.stringify({ ...progressoNovo(() => 'x'), versao: 99 })],
    ['sem participante', JSON.stringify({ ...progressoNovo(() => ''), participanteId: '' })],
    ['fases com formato errado', JSON.stringify({ ...progressoNovo(() => 'x'), fases: { 1: { aprovada: 'sim' } } })],
    ['fase inexistente', JSON.stringify({ ...progressoNovo(() => 'x'), fases: { 7: { aprovada: true, tentativas: [] } } })],
    ['lista em vez de objeto', '[]'],
  ];
  for (const [nome, conteudo] of corrompidos) {
    test(`dados corrompidos (${nome}): novo progresso, com novo participante, sem quebrar`, () => {
      const { armazenamento } = armazenamentoCom(conteudo);
      const { progresso } = carregar(armazenamento, banco, criarGeradorId('novo'));
      assert.equal(progresso.participanteId, 'novo-1');
      assert.deepEqual(progresso.fases, {});
    });
  }

  test('tentativa que cita pergunta inexistente é descartada, e as fases aprovadas são mantidas', () => {
    const original = progressoExemplo();
    original.emAndamento.perguntas[3] = 'pergunta-removida';
    const { armazenamento } = armazenamentoCom(JSON.stringify(original));
    const { progresso, descartada } = carregar(armazenamento, banco, criarGeradorId('novo'));
    assert.deepEqual(descartada, { tentativaId: 't-2', motivo: 'pergunta_inexistente' });
    assert.equal(progresso.emAndamento, null);
    assert.equal(progresso.fases[1].aprovada, true);
    assert.equal(progresso.participanteId, original.participanteId);
  });

  test('tentativa em andamento malformada é ignorada sem perder o resto', () => {
    const original = progressoExemplo();
    original.emAndamento.indice = 5;
    const { armazenamento } = armazenamentoCom(JSON.stringify(original));
    const { progresso, descartada } = carregar(armazenamento, banco, criarGeradorId('novo'));
    assert.equal(progresso.emAndamento, null);
    assert.equal(descartada, null);
    assert.equal(progresso.fases[1].aprovada, true);
  });

  test('campos opcionais ausentes recebem valores padrão', () => {
    const { registro, filaEnvio, ...semOpcionais } = progressoNovo(() => 'p-1');
    const { armazenamento } = armazenamentoCom(JSON.stringify(semOpcionais));
    const { progresso } = carregar(armazenamento, banco, criarGeradorId('novo'));
    assert.deepEqual(progresso.registro, { ativo: true });
    assert.deepEqual(progresso.filaEnvio, []);
    assert.equal(progresso.participanteId, 'p-1');
  });
});

describe('localStorage indisponível', () => {
  test('quando acessar o localStorage lança erro, funciona em memória', () => {
    const armazenamento = criarArmazenamento(() => {
      throw new Error('SecurityError');
    });
    assert.equal(armazenamento.disponivel, false);
    const original = progressoExemplo();
    assert.equal(salvar(armazenamento, original), true);
    assert.deepEqual(carregar(armazenamento, banco, criarGeradorId('novo')).progresso, original);
  });

  test('quando a gravação falha (cota), salvar devolve false', () => {
    const storage = criarStorageFalso();
    const armazenamento = criarArmazenamento(() => storage);
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    assert.equal(salvar(armazenamento, progressoExemplo()), false);
  });
});

describe('recomeçar do zero', () => {
  test('apaga fases e tentativa em andamento, mas mantém participante, opção de registro e fila', () => {
    const original = { ...progressoExemplo(), registro: { ativo: false } };
    const progresso = recomecar(original);
    assert.deepEqual(progresso.fases, {});
    assert.equal(progresso.emAndamento, null);
    assert.equal(progresso.participanteId, original.participanteId);
    assert.deepEqual(progresso.registro, { ativo: false });
    assert.deepEqual(progresso.filaEnvio, original.filaEnvio);
  });
});
