import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  sortearTentativa,
  validarComposicao,
  corrigir,
  estaAprovada,
  estadoFases,
  acaoPrincipal,
  iniciarTentativa,
  registrarTroca,
  confirmarResposta,
  tentativaCompleta,
  finalizarTentativa,
  historicoDaFase,
  embaralhar,
} from '../public/js/quiz.js';
import { progressoNovo } from '../public/js/storage.js';
import {
  criarBancoTeste,
  criarRng,
  criarGeradorId,
  respostasComAcertos,
  tentativaFinalizada,
  TEMAS,
} from './ajudantes.js';

const banco = criarBancoTeste();
const indice = new Map(banco.perguntas.map((p) => [p.id, p]));
const novo = () => progressoNovo(criarGeradorId('participante'));

function conferirTentativa(ids, fase) {
  assert.equal(ids.length, 10, 'deve ter 10 perguntas');
  assert.equal(new Set(ids).size, 10, 'não deve repetir perguntas');
  for (const { id: tema } of TEMAS) {
    assert.equal(ids.filter((id) => indice.get(id).tema === tema).length, 2, `2 perguntas de ${tema}`);
  }
  assert.ok(ids.every((id) => indice.get(id).fase === fase), 'todas da fase');
  const verdadeiras = ids.filter((id) => indice.get(id).resposta).length;
  assert.ok(verdadeiras >= 4 && verdadeiras <= 6, `entre 4 e 6 verdadeiras (obteve ${verdadeiras})`);
  return verdadeiras;
}

describe('sorteio', () => {
  test('toda tentativa tem 10 perguntas sem repetição, 2 por tema e de 4 a 6 verdadeiras', () => {
    const contagens = new Set();
    for (let semente = 1; semente <= 500; semente++) {
      for (const fase of [1, 2, 3]) {
        const ids = sortearTentativa({ banco, fase, rng: criarRng(semente) });
        contagens.add(conferirTentativa(ids, fase));
      }
    }
    // O número de verdadeiras varia, para não ser possível deduzir respostas por contagem.
    assert.deepEqual([...contagens].sort(), [4, 5, 6]);
  });

  test('é determinístico para a mesma semente', () => {
    const a = sortearTentativa({ banco, fase: 2, rng: criarRng(42) });
    const b = sortearTentativa({ banco, fase: 2, rng: criarRng(42) });
    assert.deepEqual(a, b);
  });

  test('a 2ª tentativa não repete nenhuma pergunta da 1ª', () => {
    for (let semente = 1; semente <= 300; semente++) {
      const rng = criarRng(semente);
      const primeira = sortearTentativa({ banco, fase: 1, rng });
      const segunda = sortearTentativa({ banco, fase: 1, tentativasAnteriores: [primeira], rng });
      conferirTentativa(segunda, 1);
      assert.ok(segunda.every((id) => !primeira.includes(id)));
    }
  });

  test('a partir da 3ª tentativa, o sorteio volta a usar as 20 perguntas', () => {
    const primeira = sortearTentativa({ banco, fase: 3, rng: criarRng(7) });
    const segunda = sortearTentativa({ banco, fase: 3, tentativasAnteriores: [primeira], rng: criarRng(8) });
    let repetiuDaPrimeira = false;
    const vistas = new Set();
    for (let semente = 1; semente <= 200; semente++) {
      const terceira = sortearTentativa({
        banco,
        fase: 3,
        tentativasAnteriores: [primeira, segunda],
        rng: criarRng(semente),
      });
      conferirTentativa(terceira, 3);
      terceira.forEach((id) => vistas.add(id));
      if (terceira.some((id) => primeira.includes(id))) repetiuDaPrimeira = true;
    }
    assert.ok(repetiuDaPrimeira);
    assert.equal(vistas.size, 20);
  });

  test('se o complemento deixou de ser válido, a 2ª tentativa usa o sorteio normal', () => {
    const primeira = sortearTentativa({ banco, fase: 1, rng: criarRng(3) });
    const bancoReduzido = { ...banco, perguntas: banco.perguntas.filter((p) => p.id !== 'f1-uso-01' && p.id !== 'f1-uso-02') };
    const comRemovida = primeira.map((id) => (id.startsWith('f1-uso') ? 'pergunta-removida' : id));
    const segunda = sortearTentativa({ banco: bancoReduzido, fase: 1, tentativasAnteriores: [comRemovida], rng: criarRng(4) });
    assert.equal(segunda.length, 10);
    assert.equal(validarComposicao(segunda, bancoReduzido, 1).valida, true);
  });

  test('falha com mensagem clara quando falta pergunta de um tema', () => {
    const incompleto = { ...banco, perguntas: banco.perguntas.filter((p) => !(p.fase === 1 && p.tema === 'uso')) };
    assert.throws(() => sortearTentativa({ banco: incompleto, fase: 1, rng: criarRng(1) }), /tema "uso"/);
  });

  test('embaralhar não altera a lista original', () => {
    const lista = [1, 2, 3, 4, 5];
    embaralhar(lista, criarRng(1));
    assert.deepEqual(lista, [1, 2, 3, 4, 5]);
  });
});

describe('validarComposicao', () => {
  const valida = sortearTentativa({ banco, fase: 2, rng: criarRng(11) });

  test('aceita uma tentativa sorteada', () => {
    assert.deepEqual(validarComposicao(valida, banco, 2), { valida: true });
  });

  const casos = [
    ['quantidade errada', valida.slice(0, 9), 2, /10 perguntas/],
    ['pergunta repetida', [...valida.slice(0, 9), valida[0]], 2, /repetidas/],
    ['pergunta inexistente', [...valida.slice(0, 9), 'nao-existe'], 2, /inexistente/],
    ['pergunta de outra fase', valida, 1, /não é da fase 1/],
    [
      'tema desequilibrado',
      [
        'f2-conceitos-01', 'f2-conceitos-02', 'f2-conceitos-03',
        'f2-uso-01', 'f2-uso-02', 'f2-contexto-01', 'f2-contexto-02',
        'f2-extensoes-01', 'f2-extensoes-02', 'f2-seguranca-01',
      ],
      2,
      /precisa ter 2 perguntas/,
    ],
    ['não é uma lista', 'f2-uso-01', 2, /10 perguntas/],
  ];
  for (const [nome, ids, fase, erro] of casos) {
    test(`rejeita: ${nome}`, () => {
      const resultado = validarComposicao(ids, banco, fase);
      assert.equal(resultado.valida, false);
      assert.match(resultado.erro, erro);
    });
  }
});

describe('nota e aprovação', () => {
  const ids = sortearTentativa({ banco, fase: 1, rng: criarRng(5) });

  test('corrige cada resposta e conta os acertos', () => {
    const { acertos, itens } = corrigir(ids, respostasComAcertos(ids, banco, 6), banco);
    assert.equal(acertos, 6);
    assert.equal(itens.length, 10);
    assert.deepEqual(itens[0], { id: ids[0], resposta: indice.get(ids[0]).resposta, correta: true });
    assert.equal(itens[9].correta, false);
  });

  test('8 acertos aprovam; 7 não aprovam', () => {
    assert.equal(estaAprovada(8), true);
    assert.equal(estaAprovada(10), true);
    assert.equal(estaAprovada(7), false);
  });
});

describe('fluxo da tentativa', () => {
  const agora = (min) => new Date(Date.UTC(2026, 11, 28, 14, min)).toISOString();

  function jogar(progresso, fase, acertos, semente, minutoInicial = 0) {
    const ids = sortearTentativa({ banco, fase, tentativasAnteriores: historicoDaFase(progresso, fase), rng: criarRng(semente) });
    let p = iniciarTentativa(progresso, { tentativaId: `t-${fase}-${semente}`, fase, perguntas: ids, agora: agora(minutoInicial) });
    const respostas = respostasComAcertos(ids, banco, acertos);
    respostas.forEach((resposta, i) => {
      ({ progresso: p } = confirmarResposta(p, resposta, agora(minutoInicial + i + 1)));
    });
    assert.equal(tentativaCompleta(p.emAndamento), true);
    return finalizarTentativa(p, banco, agora(minutoInicial + 11));
  }

  test('na primeira visita, somente a fase 1 está liberada', () => {
    const estados = estadoFases(novo());
    assert.deepEqual(estados.map((e) => e.estado), ['disponivel', 'bloqueada', 'bloqueada']);
    assert.deepEqual(acaoPrincipal(novo()), { acao: 'iniciar', rotulo: 'Começar', fase: 1 });
  });

  test('confirmar resposta avança, conta trocas e mede o tempo', () => {
    const ids = sortearTentativa({ banco, fase: 1, rng: criarRng(9) });
    let p = iniciarTentativa(novo(), { tentativaId: 't1', fase: 1, perguntas: ids, agora: agora(0) });
    assert.equal(estadoFases(p)[0].estado, 'em_andamento');
    assert.deepEqual(acaoPrincipal(p), { acao: 'continuar', rotulo: 'Continuar', fase: 1 });

    p = registrarTroca(registrarTroca(p));
    const { progresso, resposta } = confirmarResposta(p, true, agora(2));
    assert.deepEqual(resposta, {
      tentativaId: 't1',
      perguntaId: ids[0],
      posicao: 1,
      resposta: true,
      trocas: 2,
      tempoMs: 120000,
    });
    assert.equal(progresso.emAndamento.indice, 1);
    assert.equal(progresso.emAndamento.trocas, 0);
    assert.equal(progresso.emAndamento.exibidaEm, agora(2));
    assert.equal(tentativaCompleta(progresso.emAndamento), false);
  });

  test('8 acertos aprovam e liberam a fase seguinte; 7 não', () => {
    const reprovada = jogar(novo(), 1, 7, 1).progresso;
    assert.equal(estadoFases(reprovada)[1].estado, 'bloqueada');
    assert.equal(estadoFases(reprovada)[0].melhorNota, 7);
    assert.equal(acaoPrincipal(reprovada).rotulo, 'Continuar');

    const { progresso, tentativa } = jogar(reprovada, 1, 8, 2, 20);
    assert.equal(tentativa.aprovada, true);
    assert.equal(tentativa.acertos, 8);
    assert.equal(progresso.emAndamento, null);
    assert.deepEqual(estadoFases(progresso).map((e) => e.estado), ['concluida', 'disponivel', 'bloqueada']);
    assert.deepEqual(acaoPrincipal(progresso), { acao: 'iniciar', rotulo: 'Continuar', fase: 2 });
  });

  test('uma nota menor em nova tentativa não bloqueia fases já liberadas', () => {
    let p = jogar(novo(), 1, 9, 1).progresso;
    p = jogar(p, 1, 3, 2, 20).progresso;
    const [fase1, fase2] = estadoFases(p);
    assert.equal(fase1.aprovada, true);
    assert.equal(fase1.melhorNota, 9);
    assert.equal(fase1.tentativas, 2);
    assert.equal(fase2.estado, 'disponivel');
  });

  test('com as 3 fases aprovadas, o botão principal leva ao diagnóstico', () => {
    let p = jogar(novo(), 1, 10, 1).progresso;
    p = jogar(p, 2, 8, 2, 20).progresso;
    p = jogar(p, 3, 9, 3, 40).progresso;
    assert.deepEqual(acaoPrincipal(p), { acao: 'diagnostico', rotulo: 'Ver diagnóstico' });
  });

  test('o histórico da fase alimenta o sorteio da 2ª tentativa', () => {
    const ids = sortearTentativa({ banco, fase: 1, rng: criarRng(1) });
    const progresso = { ...novo(), fases: { 1: { aprovada: false, tentativas: [tentativaFinalizada(ids, banco, 5, agora(0))] } } };
    assert.deepEqual(historicoDaFase(progresso, 1), [ids]);
  });
});
