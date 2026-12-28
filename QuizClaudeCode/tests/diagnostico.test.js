import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { nivelAlcancado, melhorTentativa, classificar, resultadoPorTema } from '../public/js/diagnostico.js';
import { sortearTentativa } from '../public/js/quiz.js';
import { progressoNovo } from '../public/js/storage.js';
import { criarBancoTeste, criarRng, criarGeradorId, tentativaFinalizada } from './ajudantes.js';

const banco = criarBancoTeste();
const novo = () => progressoNovo(criarGeradorId('participante'));
const comFases = (fases) => ({ ...novo(), fases });

describe('nível alcançado', () => {
  const casos = [
    [{}, 'Em aprendizado'],
    [{ 1: { aprovada: false, tentativas: [] } }, 'Em aprendizado'],
    [{ 1: { aprovada: true, tentativas: [] } }, 'Iniciante'],
    [{ 1: { aprovada: true, tentativas: [] }, 2: { aprovada: true, tentativas: [] } }, 'Intermediário'],
    [
      {
        1: { aprovada: true, tentativas: [] },
        2: { aprovada: true, tentativas: [] },
        3: { aprovada: true, tentativas: [] },
      },
      'Avançado',
    ],
  ];
  for (const [fases, nome] of casos) {
    test(`${JSON.stringify(Object.keys(fases).filter((f) => fases[f].aprovada))} aprovadas → ${nome}`, () => {
      assert.equal(nivelAlcancado(comFases(fases)).nome, nome);
    });
  }
});

describe('melhor tentativa', () => {
  test('escolhe a de mais acertos', () => {
    const tentativas = [
      { data: '2026-12-28T10:00:00.000Z', acertos: 6 },
      { data: '2026-12-28T11:00:00.000Z', acertos: 9 },
      { data: '2026-12-28T12:00:00.000Z', acertos: 7 },
    ];
    assert.equal(melhorTentativa(tentativas).acertos, 9);
  });

  test('no empate, escolhe a mais recente', () => {
    const tentativas = [
      { data: '2026-12-28T10:00:00.000Z', acertos: 8, id: 'a' },
      { data: '2026-12-28T12:00:00.000Z', acertos: 8, id: 'b' },
      { data: '2026-12-28T11:00:00.000Z', acertos: 8, id: 'c' },
    ];
    assert.equal(melhorTentativa(tentativas).id, 'b');
  });

  test('sem tentativas, devolve null', () => {
    assert.equal(melhorTentativa([]), null);
  });
});

describe('classificação por tema', () => {
  const casos = [
    [6, 6, 'ponto_forte'],
    [5, 6, 'ponto_forte'],
    [4, 6, 'em_desenvolvimento'],
    [3, 6, 'em_desenvolvimento'],
    [2, 6, 'precisa_reforco'],
    [2, 2, 'ponto_forte'],
    [1, 2, 'em_desenvolvimento'],
    [0, 2, 'precisa_reforco'],
    [0, 0, null],
  ];
  for (const [acertos, total, esperado] of casos) {
    test(`${acertos} de ${total} → ${esperado}`, () => {
      assert.equal(classificar(acertos, total), esperado);
    });
  }
});

describe('resultado por tema', () => {
  const ids = (fase, semente) => sortearTentativa({ banco, fase, rng: criarRng(semente) });

  test('sem fases respondidas, o resultado é parcial e vazio', () => {
    const resultado = resultadoPorTema(novo(), banco);
    assert.equal(resultado.parcial, true);
    assert.deepEqual(resultado.fasesRespondidas, []);
    assert.ok(resultado.temas.every((t) => t.total === 0 && t.classificacao === null));
  });

  test('com as 3 fases, são 6 perguntas por tema e o resultado não é parcial', () => {
    const progresso = comFases({
      1: { aprovada: true, tentativas: [tentativaFinalizada(ids(1, 1), banco, 10, '2026-12-28T10:00:00.000Z')] },
      2: { aprovada: true, tentativas: [tentativaFinalizada(ids(2, 2), banco, 10, '2026-12-28T11:00:00.000Z')] },
      3: { aprovada: true, tentativas: [tentativaFinalizada(ids(3, 3), banco, 10, '2026-12-28T12:00:00.000Z')] },
    });
    const resultado = resultadoPorTema(progresso, banco);
    assert.equal(resultado.parcial, false);
    assert.deepEqual(resultado.fasesRespondidas, [1, 2, 3]);
    for (const tema of resultado.temas) {
      assert.equal(tema.total, 6);
      assert.equal(tema.acertos, 6);
      assert.equal(tema.classificacao, 'ponto_forte');
    }
  });

  test('usa somente a melhor tentativa de cada fase', () => {
    const fraca = tentativaFinalizada(ids(1, 1), banco, 2, '2026-12-28T10:00:00.000Z');
    const forte = tentativaFinalizada(ids(1, 2), banco, 9, '2026-12-28T11:00:00.000Z');
    const resultado = resultadoPorTema(comFases({ 1: { aprovada: true, tentativas: [fraca, forte] } }), banco);
    const soma = resultado.temas.reduce((s, t) => s + t.acertos, 0);
    const total = resultado.temas.reduce((s, t) => s + t.total, 0);
    assert.equal(soma, 9);
    assert.equal(total, 10);
    assert.equal(resultado.parcial, true);
  });

  test('ignora perguntas que não existem mais no banco', () => {
    const tentativa = tentativaFinalizada(ids(1, 1), banco, 10, '2026-12-28T10:00:00.000Z');
    tentativa.respostas[0] = { id: 'pergunta-removida', resposta: true, correta: true };
    const resultado = resultadoPorTema(comFases({ 1: { aprovada: true, tentativas: [tentativa] } }), banco);
    assert.equal(resultado.temas.reduce((s, t) => s + t.total, 0), 9);
  });
});
