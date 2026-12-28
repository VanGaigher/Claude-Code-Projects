// Servidor local de desenvolvimento: serve public/ com os mesmos headers de segurança da
// produção e encaminha /api/eventos para a mesma função usada na Vercel (api/eventos.js).
// Lê SUPABASE_URL e SUPABASE_SECRET_KEY do .env.local; sem elas, a API responde 503
// e o quiz funciona com os eventos esperando na fila.
// Uso: npm run dev (porta 3000; outra porta com PORT=4000 npm run dev)

import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { tratar } from '../api/eventos.js';
import { carregarArquivoEnv } from './ambiente.mjs';

const RAIZ = resolve(fileURLToPath(new URL('../public', import.meta.url)));
const ARQUIVO_ENV = fileURLToPath(new URL('../.env.local', import.meta.url));
carregarArquivoEnv(ARQUIVO_ENV); // o .env.local prevalece sobre o terminal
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

// Os headers de segurança vêm do vercel.json (PRD, seção 6.7), a mesma configuração da produção.
const vercel = JSON.parse(readFileSync(fileURLToPath(new URL('../vercel.json', import.meta.url)), 'utf8'));
const HEADERS_SEGURANCA = Object.fromEntries(
  vercel.headers.find((regra) => regra.source === '/(.*)').headers.map(({ key, value }) => [key, value]),
);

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

// Converte a requisição do node:http em Request, chama a função e devolve a Response.
async function servirApi(req, res) {
  const temCorpo = req.method !== 'GET' && req.method !== 'HEAD';
  const request = new Request(new URL(req.url, `http://${req.headers.host ?? 'localhost'}`), {
    method: req.method,
    headers: Object.entries(req.headers).flatMap(([nome, valor]) =>
      Array.isArray(valor) ? valor.map((v) => [nome, v]) : [[nome, valor]],
    ),
    body: temCorpo ? Readable.toWeb(req) : undefined,
    duplex: temCorpo ? 'half' : undefined,
  });
  const resposta = await tratar(request);
  const corpo = Buffer.from(await resposta.arrayBuffer());
  res.writeHead(resposta.status, { ...Object.fromEntries(resposta.headers), ...HEADERS_SEGURANCA });
  res.end(corpo);
  const status = resposta.status === 200 ? JSON.parse(corpo) : null;
  const resumo = status ? `${status.aceitos.length} aceitos, ${status.rejeitados.length} rejeitados` : corpo.toString();
  console.log(`${req.method} /api/eventos → ${resposta.status} (${resumo})`);
  for (const r of status?.rejeitados ?? []) console.log(`  rejeitado ${r.id}: ${r.motivo}`);
}

const servidor = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/eventos') return await servirApi(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return responder(res, 405, 'Método não permitido');
    await servirArquivo(req, res);
  } catch (erro) {
    console.error(erro);
    responder(res, 500, 'Erro interno');
  }
});

servidor.listen(PORTA, () => {
  console.log(`Quiz Claude Code em http://localhost:${PORTA}`);
  const configurado = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
  console.log(
    configurado
      ? 'Registro ligado ao Supabase definido no .env.local.'
      : 'Registro desligado: sem SUPABASE_URL e SUPABASE_SECRET_KEY, a API responde 503.',
  );
});
