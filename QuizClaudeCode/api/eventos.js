// Vercel Function: POST /api/eventos (PRD, seção 6.5).
// Recebe lotes de eventos do navegador, valida, corrige as respostas a partir do
// perguntas.json do mesmo deploy e grava no Supabase. Não devolve dados do banco.
// A lógica fica em lib/eventos.js; aqui só entram o ambiente e o arquivo de perguntas.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tratarRequisicao } from '../lib/eventos.js';
import { configuracaoDoAmbiente, criarClienteSupabase, criarRegistrador } from '../lib/supabase.js';

let bancoEmCache;

/** Lê o perguntas.json uma vez por instância (incluído no pacote pelo includeFiles do vercel.json). */
export function obterBanco() {
  bancoEmCache ??= lerBanco().catch((erro) => {
    bancoEmCache = undefined;
    throw erro;
  });
  return bancoEmCache;
}

async function lerBanco() {
  const caminhos = [
    new URL('../public/data/perguntas.json', import.meta.url),
    join(process.cwd(), 'public', 'data', 'perguntas.json'),
  ];
  let ultimoErro;
  for (const caminho of caminhos) {
    try {
      return JSON.parse(await readFile(caminho, 'utf8'));
    } catch (erro) {
      ultimoErro = erro;
    }
  }
  throw ultimoErro;
}

// As variáveis são lidas a cada requisição, para o dev-server poder carregar o .env.local antes.
function registradorDoAmbiente() {
  const configuracao = configuracaoDoAmbiente();
  return configuracao ? criarRegistrador(criarClienteSupabase(configuracao)) : null;
}

export function tratar(request) {
  return tratarRequisicao(request, { obterBanco, registrar: registradorDoAmbiente() });
}

// Assinatura Web (Request → Response) do runtime Node da Vercel. Os outros métodos
// também passam por tratar(), que responde 405 com corpo JSON.
export { tratar as POST, tratar as GET, tratar as PUT, tratar as PATCH, tratar as DELETE };
