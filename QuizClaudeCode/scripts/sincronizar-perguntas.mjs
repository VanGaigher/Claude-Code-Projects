// Copia o banco de perguntas para a tabela perguntas do Supabase (upsert pelo ID).
// Perguntas que saíram do JSON ficam com status "removida", para as views manterem o histórico.
// Uso:
//   npm run sincronizar-perguntas                  desenvolvimento: lê o .env.local e exige QUIZ_AMBIENTE=desenvolvimento
//   npm run sincronizar-perguntas -- --producao    produção: lê só o .env.producao.local (nunca o .env.local)
//                                                  e exige as 60 perguntas aprovadas

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { configuracaoDoAmbiente, criarClienteSupabase } from '../lib/supabase.js';
import { validarBanco } from './validar-perguntas.mjs';

/**
 * Escolhe o ambiente e o arquivo de credenciais. Com --producao, o .env.local (de
 * desenvolvimento) nunca é lido, para a produção não herdar dele as credenciais nem o
 * QUIZ_AMBIENTE=desenvolvimento.
 * @returns {{ producao: boolean, arquivoEnv: string }}
 */
export function opcoesDeExecucao(argv) {
  return argv.includes('--producao')
    ? { producao: true, arquivoEnv: '.env.producao.local' }
    : { producao: false, arquivoEnv: '.env.local' };
}

/** Sem --producao, só roda com QUIZ_AMBIENTE=desenvolvimento. Devolve a mensagem de erro ou null. */
export function erroDeAmbiente(producao, quizAmbiente) {
  if (producao || quizAmbiente === 'desenvolvimento') return null;
  return 'QUIZ_AMBIENTE não é "desenvolvimento". Para sincronizar a produção, coloque as credenciais dela no .env.producao.local e rode: npm run sincronizar-perguntas -- --producao';
}

/**
 * Calcula o que gravar.
 * @param {object} banco conteúdo do perguntas.json
 * @param {{id: string, status: string}[]} existentes linhas atuais da tabela
 * @param {string} agora data ISO usada em atualizado_em
 * @returns {{ linhas: object[], removidas: string[] }}
 */
export function planejarSincronizacao(banco, existentes, agora) {
  const linhas = banco.perguntas.map((p) => ({
    id: p.id,
    fase: p.fase,
    tema: p.tema,
    afirmacao: p.afirmacao,
    resposta: p.resposta,
    status: p.status,
    atualizado_em: agora,
  }));
  const noBanco = new Set(linhas.map((l) => l.id));
  const removidas = existentes
    .filter((linha) => !noBanco.has(linha.id) && linha.status !== 'removida')
    .map((linha) => linha.id)
    .sort();
  return { linhas, removidas };
}

async function executar() {
  const { producao, arquivoEnv } = opcoesDeExecucao(process.argv);
  const caminhoEnv = fileURLToPath(new URL(`../${arquivoEnv}`, import.meta.url));
  if (existsSync(caminhoEnv)) process.loadEnvFile(caminhoEnv);
  const erro = erroDeAmbiente(producao, process.env.QUIZ_AMBIENTE);
  if (erro) {
    console.error(erro);
    process.exit(1);
  }

  const configuracao = configuracaoDoAmbiente();
  if (!configuracao) {
    console.error(`Faltam SUPABASE_URL e SUPABASE_SECRET_KEY (no ${arquivoEnv} ou no ambiente).`);
    process.exit(1);
  }
  const desenvolvimento = !producao;

  const banco = JSON.parse(readFileSync(new URL('../public/data/perguntas.json', import.meta.url), 'utf8'));
  const erros = validarBanco(banco, { publicacao: !desenvolvimento });
  if (erros.length > 0) {
    console.error(`O banco tem ${erros.length} erro(s); rode npm run validar${desenvolvimento ? '' : ' -- --publicacao'}. Nada foi gravado.`);
    process.exit(1);
  }

  const cliente = criarClienteSupabase(configuracao);
  const existentes = await cliente.selecionar('perguntas', 'select=id,status');
  const { linhas, removidas } = planejarSincronizacao(banco, existentes, new Date().toISOString());

  await cliente.upsert('perguntas', linhas);
  if (removidas.length > 0) {
    await cliente.atualizar('perguntas', `id=in.(${removidas.map(encodeURIComponent).join(',')})`, {
      status: 'removida',
      atualizado_em: new Date().toISOString(),
    });
  }

  const ambiente = desenvolvimento ? 'desenvolvimento' : 'PRODUÇÃO';
  console.log(`${new URL(configuracao.url).host} (${ambiente}): ${linhas.length} perguntas gravadas, ${removidas.length} marcadas como removidas.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  executar().catch((erro) => {
    console.error(`Falha ao sincronizar: ${erro.message}`);
    process.exit(1);
  });
}
