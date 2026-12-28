// Servidor local de desenvolvimento: serve public/ com os mesmos headers de segurança da produção.
// A rota /api/eventos ganha a implementação real na etapa 4 do plano.
// Uso: npm run dev (porta 3000; outra porta com PORT=4000 npm run dev)

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL('../public', import.meta.url)));
const PORTA = Number(process.env.PORT) || 3000;

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

// Mesmos headers que o vercel.json vai definir (PRD, seção 6.7).
export const HEADERS_SEGURANCA = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function responder(res, status, corpo, tipo = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': tipo, 'Cache-Control': 'no-store', ...HEADERS_SEGURANCA });
  res.end(corpo);
}

async function servirArquivo(req, res) {
  const caminho = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const relativo = normalize(caminho.endsWith('/') ? `${caminho}index.html` : caminho);
  const absoluto = resolve(join(RAIZ, relativo));
  if (absoluto !== RAIZ && !absoluto.startsWith(RAIZ + sep)) return responder(res, 403, 'Proibido');

  try {
    const info = await stat(absoluto);
    if (!info.isFile()) return responder(res, 404, 'Não encontrado');
    const corpo = await readFile(absoluto);
    responder(res, 200, req.method === 'HEAD' ? undefined : corpo, TIPOS[extname(absoluto)] ?? 'application/octet-stream');
  } catch {
    responder(res, 404, 'Não encontrado');
  }
}

const servidor = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/eventos') {
      return responder(res, 503, JSON.stringify({ erro: 'Registro ainda não configurado' }), 'application/json; charset=utf-8');
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return responder(res, 405, 'Método não permitido');
    await servirArquivo(req, res);
  } catch (erro) {
    console.error(erro);
    responder(res, 500, 'Erro interno');
  }
});

servidor.listen(PORTA, () => {
  console.log(`Quiz Claude Code em http://localhost:${PORTA}`);
});
