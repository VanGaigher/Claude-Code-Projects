// Carrega um arquivo de credenciais (.env.local ou .env.producao.local) para os scripts.
// Diferente do process.loadEnvFile, o valor do arquivo PREVALECE sobre uma variável já
// exportada no terminal. Assim, um SUPABASE_URL esquecido no terminal não desvia a
// sincronização, a simulação ou o servidor local para outro banco (por exemplo, dados
// fictícios indo para a produção).

import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

/**
 * Aplica o conteúdo de um arquivo .env sobre o ambiente, sobrescrevendo o que já existir.
 * Variáveis que o arquivo não define continuam como estão.
 * @param {string} conteudo texto do arquivo .env
 * @param {Record<string, string | undefined>} env ambiente a alterar (process.env por padrão)
 * @returns {string[]} nomes das variáveis aplicadas
 */
export function aplicarArquivoEnv(conteudo, env = process.env) {
  const valores = parseEnv(conteudo);
  Object.assign(env, valores);
  return Object.keys(valores);
}

/** Lê e aplica o arquivo, se existir. Devolve false quando ele não existe. */
export function carregarArquivoEnv(caminho, env = process.env) {
  if (!existsSync(caminho)) return false;
  aplicarArquivoEnv(readFileSync(caminho, 'utf8'), env);
  return true;
}
