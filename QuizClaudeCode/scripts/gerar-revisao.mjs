// Gera docs/revisao-perguntas.md: as perguntas agrupadas por fase e tema, com gabarito,
// explicação, fonte e o trecho da documentação usado como evidência (docs/evidencias-perguntas.json).
// Uso: npm run revisao

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { resumir, validarBanco } from './validar-perguntas.mjs';

const NIVEIS = { 1: 'Iniciante', 2: 'Intermediário', 3: 'Avançado' };

/** Escapa o que o Markdown interpretaria dentro de um parágrafo. */
const escapar = (texto) => String(texto).replace(/([\\`*_[\]<>|])/g, '\\$1');

/** Tira a marcação Markdown do trecho copiado da página (links, negrito, código, tabela e citação). */
export const limparTrecho = (trecho) =>
  String(trecho)
    .replace(/\n\s*>\s?/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|`/g, '')
    .replace(/^\s*\*\s+/, '')
    .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
    .replace(/\s*\|\s*/g, ' | ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Monta o Markdown da revisão.
 * @param {object} banco conteúdo do perguntas.json
 * @param {Record<string, {arquivo: string, trecho: string}>} evidencias por ID da pergunta
 */
export function gerarRevisao(banco, evidencias = {}) {
  const erros = validarBanco(banco);
  const linhas = [
    '# Revisão das perguntas',
    '',
    `Banco versão ${banco.versao}, atualizado em ${banco.atualizadoEm}. ${resumir(banco)}`,
    '',
    'Arquivo gerado por `npm run revisao` a partir de `public/data/perguntas.json`. Não edite à mão: peça os ajustes e gere de novo.',
    '',
    'Como revisar cada pergunta:',
    '',
    '- A afirmação é clara, tem uma única ideia e uma resposta sem ambiguidade?',
    '- A explicação diz por que a resposta está certa e traz a informação correta?',
    '- O trecho da documentação (em inglês) comprova a resposta?',
    '- O nível combina com a fase? Na fase 1, nada de jargão sem explicação.',
    '',
    'Para pedir ajustes, cite o ID (por exemplo, f2-uso-03). Uma pergunta só passa a "aprovada" com a sua confirmação explícita.',
    '',
  ];

  if (erros.length > 0) {
    linhas.push(`> **Atenção:** o validador encontrou ${erros.length} problema(s). Rode \`npm run validar\` para ver a lista.`, '');
  }

  const nomesTemas = new Map((banco.temas ?? []).map((t) => [t.id, t.nome]));
  for (const fase of [1, 2, 3]) {
    linhas.push(`## Fase ${fase}: ${NIVEIS[fase]}`, '');
    for (const [tema, nomeTema] of nomesTemas) {
      const perguntas = banco.perguntas
        .filter((p) => p.fase === fase && p.tema === tema)
        .sort((a, b) => a.id.localeCompare(b.id));
      if (perguntas.length === 0) continue;
      linhas.push(`### ${nomeTema}`, '');
      for (const p of perguntas) {
        linhas.push(
          `#### ${p.id} (${p.status})`,
          '',
          `> ${escapar(p.afirmacao)}`,
          '',
          `- **Resposta:** ${p.resposta ? 'Verdadeiro' : 'Falso'}`,
          `- **Explicação:** ${escapar(p.explicacao)}`,
          `- **Fonte:** <${p.fonte}>`,
        );
        const evidencia = evidencias[p.id];
        if (evidencia) {
          const pagina = evidencia.arquivo.replace(/\.md$/, '');
          linhas.push(`- **Trecho da documentação** ([em inglês](https://code.claude.com/docs/en/${pagina})): "${escapar(limparTrecho(evidencia.trecho))}"`);
        }
        linhas.push('');
      }
    }
  }
  return `${linhas.join('\n').trimEnd()}\n`;
}

function executar() {
  const raiz = new URL('../', import.meta.url);
  const banco = JSON.parse(readFileSync(new URL('public/data/perguntas.json', raiz), 'utf8'));
  const arquivoEvidencias = new URL('docs/evidencias-perguntas.json', raiz);
  const evidencias = existsSync(arquivoEvidencias) ? JSON.parse(readFileSync(arquivoEvidencias, 'utf8')) : {};
  mkdirSync(new URL('docs/', raiz), { recursive: true });
  const destino = new URL('docs/revisao-perguntas.md', raiz);
  writeFileSync(destino, gerarRevisao(banco, evidencias));
  console.log(`Gerado ${fileURLToPath(destino)}. ${resumir(banco)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) executar();
