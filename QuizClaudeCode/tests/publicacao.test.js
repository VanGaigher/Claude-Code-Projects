// Configuração de publicação (PRD, seções 6.7 e 6.9): vercel.json e sincronização da produção.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { opcoesDeExecucao, erroDeAmbiente } from '../scripts/sincronizar-perguntas.mjs';

const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const raiz = (caminho) => new URL(`../${caminho}`, import.meta.url);

describe('vercel.json', () => {
  test('publica public/ sem framework, sem instalação e sem build', () => {
    assert.equal(vercel.framework, null);
    assert.equal(vercel.outputDirectory, 'public');
    assert.equal(vercel.installCommand, '');
    assert.equal(vercel.buildCommand, '');
    assert.ok(existsSync(raiz('public/index.html')));
  });

  test('inclui no pacote da função o mesmo perguntas.json do front-end', () => {
    const funcao = vercel.functions['api/eventos.js'];
    assert.ok(existsSync(raiz('api/eventos.js')));
    assert.equal(funcao.includeFiles, 'public/data/perguntas.json');
    assert.ok(existsSync(raiz(funcao.includeFiles)));
  });

  test('aplica a todas as rotas a CSP limitada a self, nosniff e Referrer-Policy', () => {
    const regra = vercel.headers.find((r) => r.source === '/(.*)');
    const headers = Object.fromEntries(regra.headers.map(({ key, value }) => [key, value]));
    const csp = Object.fromEntries(
      headers['Content-Security-Policy'].split(';').map((d) => d.trim().split(/\s+/)).map(([nome, ...valores]) => [nome, valores.join(' ')]),
    );
    for (const diretiva of ['default-src', 'script-src', 'style-src', 'img-src', 'connect-src', 'font-src']) {
      assert.equal(csp[diretiva], "'self'", diretiva);
    }
    assert.equal(csp['object-src'], "'none'");
    assert.equal(csp['frame-ancestors'], "'none'");
    assert.equal(headers['X-Content-Type-Options'], 'nosniff');
    assert.equal(headers['Referrer-Policy'], 'strict-origin-when-cross-origin');
  });
});

describe('sincronizar-perguntas: escolha do ambiente', () => {
  test('sem --producao, lê o .env.local e exige QUIZ_AMBIENTE=desenvolvimento', () => {
    assert.deepEqual(opcoesDeExecucao(['node', 'script']), { producao: false, arquivoEnv: '.env.local' });
    assert.equal(erroDeAmbiente(false, 'desenvolvimento'), null);
    assert.match(erroDeAmbiente(false, undefined), /--producao/);
    assert.match(erroDeAmbiente(false, 'producao'), /\.env\.producao\.local/);
  });

  test('com --producao, lê só o .env.producao.local, que o Git ignora', () => {
    assert.deepEqual(opcoesDeExecucao(['node', 'script', '--producao']), { producao: true, arquivoEnv: '.env.producao.local' });
    assert.equal(erroDeAmbiente(true, undefined), null);
    assert.equal(erroDeAmbiente(true, 'desenvolvimento'), null);
    const ignorados = readFileSync(raiz('.gitignore'), 'utf8').split('\n');
    assert.ok(ignorados.includes('.env.*.local'));
  });
});
