import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { validarBanco } from '../scripts/validar-perguntas.mjs';
import { gerarRevisao, limparTrecho } from '../scripts/gerar-revisao.mjs';
import { planejarSincronizacao } from '../scripts/sincronizar-perguntas.mjs';
import { criarBancoTeste } from './ajudantes.js';

/** Banco de teste com uma alteração aplicada à pergunta f1-conceitos-01. */
function comAlteracao(alterar) {
  const banco = criarBancoTeste();
  alterar(banco.perguntas[0], banco);
  return banco;
}

const algumErro = (erros, trecho) => erros.some((e) => e.includes(trecho));

describe('validarBanco', () => {
  test('aceita um banco completo em rascunho', () => {
    assert.deepEqual(validarBanco(criarBancoTeste()), []);
  });

  test('--publicacao exige todas aprovadas', () => {
    const banco = criarBancoTeste();
    assert.equal(validarBanco(banco, { publicacao: true }).length, 60);
    for (const p of banco.perguntas) p.status = 'aprovada';
    assert.deepEqual(validarBanco(banco, { publicacao: true }), []);
  });

  test('aponta campos faltando, desconhecidos e tipos errados', () => {
    const erros = validarBanco(comAlteracao((p) => {
      delete p.explicacao;
      p.evidencia = 'x';
      p.resposta = 'sim';
    }));
    assert.ok(algumErro(erros, 'falta o campo "explicacao"'));
    assert.ok(algumErro(erros, 'campo desconhecido "evidencia"'));
    assert.ok(algumErro(erros, '"resposta" deve ser true ou false'));
  });

  test('limites de caracteres e marcação', () => {
    let erros = validarBanco(comAlteracao((p) => { p.afirmacao = 'a'.repeat(201); }));
    assert.ok(algumErro(erros, '201 caracteres (máximo 200)'));
    erros = validarBanco(comAlteracao((p) => { p.explicacao = 'b'.repeat(351); }));
    assert.ok(algumErro(erros, '351 caracteres (máximo 350)'));
    erros = validarBanco(comAlteracao((p) => { p.afirmacao = 'Use o `/compact`.'; }));
    assert.ok(algumErro(erros, 'marcação'));
    assert.deepEqual(validarBanco(comAlteracao((p) => { p.afirmacao = 'a'.repeat(200); })), []);
  });

  test('IDs: repetidos, fictícios, formato e coerência com fase e tema', () => {
    let erros = validarBanco(comAlteracao((p, banco) => { p.id = banco.perguntas[1].id; }));
    assert.ok(algumErro(erros, 'ID repetido'));
    erros = validarBanco(comAlteracao((p) => { p.id = 'ficticia-f1-conceitos-01'; }));
    assert.ok(algumErro(erros, 'fictícia'));
    erros = validarBanco(comAlteracao((p) => { p.id = 'f2-conceitos-09'; }));
    assert.ok(algumErro(erros, 'não corresponde à fase e ao tema'));
    erros = validarBanco(comAlteracao((p) => { p.id = 'conceitos-1'; }));
    assert.ok(algumErro(erros, 'formato'));
  });

  test('afirmação repetida, fonte fora da documentação em português e status inválido', () => {
    let erros = validarBanco(comAlteracao((p, banco) => { p.afirmacao = banco.perguntas[5].afirmacao; }));
    assert.ok(algumErro(erros, 'mesma afirmação'));
    for (const fonte of ['https://code.claude.com/docs/en/overview', 'https://exemplo.com/docs/pt/x', 'https://code.claude.com/docs/pt/']) {
      erros = validarBanco(comAlteracao((p) => { p.fonte = fonte; }));
      assert.ok(algumErro(erros, '"fonte"'), fonte);
    }
    erros = validarBanco(comAlteracao((p) => { p.status = 'revisada'; }));
    assert.ok(algumErro(erros, 'status deve ser'));
  });

  test('distribuição: 4 perguntas por tema e fase, 2 verdadeiras', () => {
    let erros = validarBanco(comAlteracao((p) => { p.resposta = false; }));
    assert.ok(algumErro(erros, 'fase 1, tema conceitos: tem 4 perguntas (1 verdadeiras)'));
    erros = validarBanco(comAlteracao((_, banco) => { banco.perguntas.shift(); }));
    assert.ok(algumErro(erros, 'fase 1, tema conceitos: tem 3 perguntas'));
  });

  test('cabeçalho: versão, data e temas', () => {
    const erros = validarBanco(comAlteracao((_, banco) => {
      banco.versao = 0;
      banco.atualizadoEm = '28/12/2026';
      banco.temas = banco.temas.slice(1);
    }));
    assert.ok(algumErro(erros, '"versao"'));
    assert.ok(algumErro(erros, '"atualizadoEm"'));
    assert.ok(algumErro(erros, '"temas"'));
    assert.deepEqual(validarBanco(null), ['O arquivo não contém um objeto JSON.']);
  });
});

describe('gerarRevisao', () => {
  test('agrupa por fase e tema, com gabarito, fonte e evidência', () => {
    const banco = criarBancoTeste();
    const md = gerarRevisao(banco, { 'f1-conceitos-01': { arquivo: 'overview.md', trecho: 'Claude Code is an *agentic* tool.' } });
    assert.match(md, /^# Revisão das perguntas/);
    assert.match(md, /## Fase 1: Iniciante[\s\S]*### Conceitos e valor[\s\S]*#### f1-conceitos-01 \(rascunho\)/);
    assert.match(md, /## Fase 3: Avançado/);
    assert.equal(md.match(/^#### /gm).length, 60);
    assert.match(md, /- \*\*Resposta:\*\* Verdadeiro/);
    assert.match(md, /- \*\*Fonte:\*\* <https:\/\/code\.claude\.com\/docs\/pt\/overview>/);
    assert.match(md, /\[em inglês\]\(https:\/\/code\.claude\.com\/docs\/en\/overview\)\): "Claude Code is an \\\*agentic\\\* tool\."/);
    assert.doesNotMatch(md, /Atenção/);
  });

  test('avisa quando o banco tem erros', () => {
    const md = gerarRevisao(comAlteracao((p) => { p.afirmacao = 'x'.repeat(250); }));
    assert.match(md, /Atenção:\*\* o validador encontrou 1 problema/);
  });

  test('tira a marcação do trecho copiado da página e preserva o asterisco das regras', () => {
    assert.equal(limparTrecho('| **Cloud** | [VMs](https://x.dev/a) | Offload `tasks` |'), 'Cloud | VMs | Offload tasks');
    assert.equal(limparTrecho('no system is completely\n> immune'), 'no system is completely immune');
    assert.equal(limparTrecho('* All other Bash commands'), 'All other Bash commands');
    assert.equal(limparTrecho('A rule like `Bash(aws *)` blocks'), 'A rule like Bash(aws *) blocks');
  });
});

describe('planejarSincronizacao', () => {
  test('grava todas as perguntas e marca como removidas as que saíram do JSON', () => {
    const banco = criarBancoTeste();
    const existentes = [
      { id: 'f1-conceitos-01', status: 'rascunho' },
      { id: 'ficticia-f1-uso-01', status: 'rascunho' },
      { id: 'antiga-ja-removida', status: 'removida' },
    ];
    const { linhas, removidas } = planejarSincronizacao(banco, existentes, '2026-12-28T12:00:00.000Z');
    assert.equal(linhas.length, 60);
    assert.deepEqual(Object.keys(linhas[0]).sort(), ['afirmacao', 'atualizado_em', 'fase', 'id', 'resposta', 'status', 'tema']);
    assert.equal(linhas[0].atualizado_em, '2026-12-28T12:00:00.000Z');
    assert.deepEqual(removidas, ['ficticia-f1-uso-01']);
  });
});
