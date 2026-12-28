import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { sortearTentativa, validarComposicao } from '../public/js/quiz.js';
import { validarBanco } from '../scripts/validar-perguntas.mjs';
import { criarRng } from './ajudantes.js';

const banco = JSON.parse(readFileSync(new URL('../public/data/perguntas.json', import.meta.url), 'utf8'));

test('perguntas.json passa no validador (npm run validar)', () => {
  assert.deepEqual(validarBanco(banco), []);
});

test('perguntas.json permite sortear tentativas válidas nas 3 fases', () => {
  assert.equal(banco.perguntas.length, 60);
  assert.equal(new Set(banco.perguntas.map((p) => p.id)).size, 60);
  for (const fase of [1, 2, 3]) {
    for (let semente = 1; semente <= 50; semente++) {
      const ids = sortearTentativa({ banco, fase, rng: criarRng(semente) });
      assert.deepEqual(validarComposicao(ids, banco, fase), { valida: true });
    }
  }
});

test('cada grupo de tema e fase tem 2 verdadeiras e 2 falsas', () => {
  const grupos = new Map();
  for (const p of banco.perguntas) {
    const chave = `${p.fase}-${p.tema}`;
    const grupo = grupos.get(chave) ?? { verdadeiras: 0, falsas: 0 };
    grupo[p.resposta ? 'verdadeiras' : 'falsas'] += 1;
    grupos.set(chave, grupo);
  }
  assert.equal(grupos.size, 15);
  for (const [chave, grupo] of grupos) assert.deepEqual(grupo, { verdadeiras: 2, falsas: 2 }, chave);
});
