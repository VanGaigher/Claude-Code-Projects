// Valida public/data/perguntas.json contra as regras das seções 4.2, 5.3 e 6.3 do PRD.
// Uso: npm run validar            (rascunhos permitidos)
//      npm run validar -- --publicacao   (exige as 60 perguntas aprovadas)
// Termina com código 1 se houver erro.

import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TEMAS_ESPERADOS = ['conceitos', 'uso', 'contexto', 'extensoes', 'seguranca'];
export const LIMITE_AFIRMACAO = 200;
export const LIMITE_EXPLICACAO = 350;
export const PREFIXO_FONTE = 'https://code.claude.com/docs/pt/';
export const STATUS_VALIDOS = ['rascunho', 'aprovada'];

const CAMPOS = ['id', 'fase', 'tema', 'afirmacao', 'resposta', 'explicacao', 'fonte', 'status'];
const POR_GRUPO = 4;
const VERDADEIRAS_POR_GRUPO = 2;

const ehTexto = (valor) => typeof valor === 'string' && valor.trim().length > 0;

/**
 * Confere o banco inteiro e devolve a lista de erros (vazia se estiver tudo certo).
 * @param {object} banco conteúdo do perguntas.json
 * @param {{ publicacao?: boolean }} opcoes com publicacao, toda pergunta precisa estar aprovada
 * @returns {string[]}
 */
export function validarBanco(banco, { publicacao = false } = {}) {
  const erros = [];
  if (!banco || typeof banco !== 'object') return ['O arquivo não contém um objeto JSON.'];

  if (!Number.isInteger(banco.versao) || banco.versao < 1) erros.push('"versao" deve ser um inteiro maior que zero.');
  if (typeof banco.atualizadoEm !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(banco.atualizadoEm)) {
    erros.push('"atualizadoEm" deve estar no formato AAAA-MM-DD.');
  }

  const temas = Array.isArray(banco.temas) ? banco.temas : [];
  const idsTemas = temas.map((t) => t?.id);
  if (JSON.stringify(idsTemas) !== JSON.stringify(TEMAS_ESPERADOS)) {
    erros.push(`"temas" deve listar, nesta ordem: ${TEMAS_ESPERADOS.join(', ')}.`);
  }
  for (const tema of temas) {
    if (!ehTexto(tema?.nome)) erros.push(`O tema "${tema?.id}" está sem nome.`);
  }

  if (!Array.isArray(banco.perguntas)) {
    erros.push('"perguntas" deve ser uma lista.');
    return erros;
  }

  const ids = new Set();
  const afirmacoes = new Map();
  const grupos = new Map();

  banco.perguntas.forEach((p, i) => {
    const nome = ehTexto(p?.id) ? p.id : `pergunta na posição ${i + 1}`;
    if (!p || typeof p !== 'object') {
      erros.push(`${nome}: não é um objeto.`);
      return;
    }

    for (const campo of CAMPOS) {
      if (!(campo in p)) erros.push(`${nome}: falta o campo "${campo}".`);
    }
    for (const campo of Object.keys(p)) {
      if (!CAMPOS.includes(campo)) erros.push(`${nome}: campo desconhecido "${campo}".`);
    }

    if (ehTexto(p.id)) {
      if (ids.has(p.id)) erros.push(`${nome}: ID repetido.`);
      ids.add(p.id);
      if (p.id.startsWith('ficticia-')) erros.push(`${nome}: pergunta fictícia não pode estar no banco.`);
      else if (!/^f[1-3]-[a-z]+-\d{2}$/.test(p.id)) erros.push(`${nome}: o ID deve seguir o formato f<fase>-<tema>-<número com 2 dígitos>.`);
      else if (!p.id.startsWith(`f${p.fase}-${p.tema}-`)) erros.push(`${nome}: o ID não corresponde à fase e ao tema.`);
    } else {
      erros.push(`${nome}: "id" deve ser um texto.`);
    }

    if (![1, 2, 3].includes(p.fase)) erros.push(`${nome}: "fase" deve ser 1, 2 ou 3.`);
    if (!TEMAS_ESPERADOS.includes(p.tema)) erros.push(`${nome}: tema desconhecido "${p.tema}".`);
    if (typeof p.resposta !== 'boolean') erros.push(`${nome}: "resposta" deve ser true ou false.`);

    for (const [campo, limite] of [['afirmacao', LIMITE_AFIRMACAO], ['explicacao', LIMITE_EXPLICACAO]]) {
      const texto = p[campo];
      if (!ehTexto(texto)) {
        erros.push(`${nome}: "${campo}" está vazio.`);
        continue;
      }
      if (texto.length > limite) erros.push(`${nome}: "${campo}" tem ${texto.length} caracteres (máximo ${limite}).`);
      if (texto !== texto.trim() || /\s{2,}/.test(texto)) erros.push(`${nome}: "${campo}" tem espaços sobrando.`);
      if (/[`*<>]/.test(texto)) erros.push(`${nome}: "${campo}" tem marcação (crase, asterisco ou sinal de tag); o texto é exibido sem formatação.`);
    }

    if (ehTexto(p.afirmacao)) {
      const chave = p.afirmacao.trim().toLocaleLowerCase('pt-BR');
      if (afirmacoes.has(chave)) erros.push(`${nome}: mesma afirmação de ${afirmacoes.get(chave)}.`);
      afirmacoes.set(chave, nome);
    }

    if (typeof p.fonte !== 'string' || !p.fonte.startsWith(PREFIXO_FONTE) || p.fonte.length === PREFIXO_FONTE.length || /\s/.test(p.fonte)) {
      erros.push(`${nome}: "fonte" deve ser um link iniciado por ${PREFIXO_FONTE}.`);
    }

    if (!STATUS_VALIDOS.includes(p.status)) erros.push(`${nome}: status deve ser "rascunho" ou "aprovada".`);
    else if (publicacao && p.status !== 'aprovada') erros.push(`${nome}: ainda não foi aprovada.`);

    if ([1, 2, 3].includes(p.fase) && TEMAS_ESPERADOS.includes(p.tema) && typeof p.resposta === 'boolean') {
      const chave = `fase ${p.fase}, tema ${p.tema}`;
      const grupo = grupos.get(chave) ?? { total: 0, verdadeiras: 0 };
      grupo.total += 1;
      if (p.resposta) grupo.verdadeiras += 1;
      grupos.set(chave, grupo);
    }
  });

  for (const fase of [1, 2, 3]) {
    for (const tema of TEMAS_ESPERADOS) {
      const chave = `fase ${fase}, tema ${tema}`;
      const { total, verdadeiras } = grupos.get(chave) ?? { total: 0, verdadeiras: 0 };
      if (total !== POR_GRUPO || verdadeiras !== VERDADEIRAS_POR_GRUPO) {
        erros.push(`${chave}: tem ${total} perguntas (${verdadeiras} verdadeiras); o esperado são ${POR_GRUPO}, com ${VERDADEIRAS_POR_GRUPO} verdadeiras.`);
      }
    }
  }

  return erros;
}

/** Resumo de uma linha para o terminal. */
export function resumir(banco) {
  const perguntas = Array.isArray(banco?.perguntas) ? banco.perguntas : [];
  const aprovadas = perguntas.filter((p) => p?.status === 'aprovada').length;
  return `${perguntas.length} perguntas: ${aprovadas} aprovadas e ${perguntas.length - aprovadas} em rascunho.`;
}

function executar() {
  const publicacao = process.argv.includes('--publicacao');
  const arquivo = fileURLToPath(new URL('../public/data/perguntas.json', import.meta.url));
  let banco;
  try {
    banco = JSON.parse(readFileSync(arquivo, 'utf8'));
  } catch (erro) {
    console.error(`Não foi possível ler ${arquivo}: ${erro.message}`);
    process.exit(1);
  }
  const erros = validarBanco(banco, { publicacao });
  console.log(resumir(banco));
  if (erros.length > 0) {
    console.error(`\n${erros.length} erro(s):`);
    for (const erro of erros) console.error(`- ${erro}`);
    process.exit(1);
  }
  console.log(publicacao ? 'Banco pronto para publicação.' : 'Banco válido.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) executar();
