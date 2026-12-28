// Grava tentativas fictícias no Supabase de DESENVOLVIMENTO, para testar as views.
// Os eventos passam pelo mesmo caminho da produção: tratarRequisicao (validação e
// correção) e a função SQL registrar_eventos.
//
// Uso: npm run simular [-- --participantes 40 --semente 1]
// Só roda com QUIZ_AMBIENTE=desenvolvimento (no .env.local ou no ambiente).

import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { carregarArquivoEnv } from './ambiente.mjs';
import { tratarRequisicao, LIMITES } from '../lib/eventos.js';
import { configuracaoDoAmbiente, criarClienteSupabase, criarRegistrador } from '../lib/supabase.js';
import { sortearTentativa, indexarPerguntas, FASES, ACERTOS_PARA_APROVAR } from '../public/js/quiz.js';

const ARQUIVO_ENV = fileURLToPath(new URL('../.env.local', import.meta.url));
carregarArquivoEnv(ARQUIVO_ENV); // o .env.local prevalece sobre o terminal

if (process.env.QUIZ_AMBIENTE !== 'desenvolvimento') {
  console.error('Recusado: defina QUIZ_AMBIENTE=desenvolvimento. Simulações nunca vão para a produção.');
  process.exit(1);
}
const configuracao = configuracaoDoAmbiente();
if (!configuracao) {
  console.error('Faltam SUPABASE_URL e SUPABASE_SECRET_KEY no .env.local.');
  process.exit(1);
}

const { values: opcoes } = parseArgs({
  options: {
    participantes: { type: 'string', default: '40' },
    semente: { type: 'string', default: String(Date.now() % 100000) },
  },
});
const totalParticipantes = Number(opcoes.participantes);
const semente = Number(opcoes.semente);

const banco = JSON.parse(readFileSync(new URL('../public/data/perguntas.json', import.meta.url), 'utf8'));
const indice = indexarPerguntas(banco);
const registrar = criarRegistrador(criarClienteSupabase(configuracao));

// mulberry32: aleatoriedade reproduzível pela semente.
function criarRng(valor) {
  let a = valor >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = criarRng(semente);
const entre = (min, max) => min + Math.floor(rng() * (max - min + 1));
const escolher = (pesos) => {
  const total = Object.values(pesos).reduce((a, b) => a + b, 0);
  let sorteio = rng() * total;
  for (const [valor, peso] of Object.entries(pesos)) {
    if ((sorteio -= peso) < 0) return valor;
  }
  return Object.keys(pesos)[0];
};

// Cada pergunta ganha uma "dificuldade", para a vw_desempenho_perguntas ter variação.
const dificuldade = new Map(banco.perguntas.map((p) => [p.id, (rng() - 0.5) * 0.5]));

const DIA = 24 * 60 * 60 * 1000;

/** Eventos de um participante, em ordem cronológica. */
function simularParticipante() {
  const participanteId = randomUUID();
  const habilidade = 0.45 + rng() * 0.5;
  const dispositivo = escolher({ celular: 5, computador: 4, tablet: 1 });
  let relogio = Date.now() - entre(2, 21) * DIA - entre(0, 12 * 60) * 60 * 1000;
  const eventos = [];
  const emitir = (tipo, tentativaId, campos = {}) =>
    eventos.push({ id: randomUUID(), tipo, participanteId, ocorridoEm: new Date(relogio).toISOString(), tentativaId, ...campos });

  for (const fase of FASES) {
    const anteriores = [];
    let aprovada = false;
    for (let numero = 1; numero <= 4 && !aprovada; numero++) {
      const perguntas = sortearTentativa({ banco, fase, tentativasAnteriores: anteriores, rng });
      const tentativaId = randomUUID();
      emitir('tentativa_iniciada', tentativaId, { fase, perguntas, versaoBanco: banco.versao, dispositivo });

      const destino = rng();
      const pararEm = entre(0, 9);
      let acertos = 0;
      for (let i = 0; i < perguntas.length; i++) {
        if (destino < 0.07 && i === pararEm) return eventos; // abandona no meio
        if (destino >= 0.07 && destino < 0.1 && i === pararEm) {
          emitir('tentativa_descartada', tentativaId, { motivo: 'recomeco' });
          return eventos; // recomeçou do zero e não voltou
        }
        const pergunta = indice.get(perguntas[i]);
        const chance = Math.min(0.98, Math.max(0.05, habilidade + 0.08 * (fase === 1 ? 1 : 0) - dificuldade.get(pergunta.id)));
        const acertou = rng() < chance;
        acertos += acertou ? 1 : 0;
        const tempoMs = entre(3000, 35000) + (rng() < 0.02 ? 40 * 60 * 1000 : 0);
        relogio += tempoMs;
        emitir('resposta', tentativaId, {
          perguntaId: pergunta.id,
          posicao: i + 1,
          resposta: acertou ? pergunta.resposta : !pergunta.resposta,
          trocas: rng() < 0.15 ? entre(1, 3) : 0,
          tempoMs,
        });
      }
      relogio += 2000;
      emitir('tentativa_finalizada', tentativaId);
      anteriores.push(perguntas);
      aprovada = acertos >= ACERTOS_PARA_APROVAR;
      relogio += entre(1, 90) * 60 * 1000;
      if (!aprovada && rng() < 0.3) return eventos; // desistiu
    }
    if (!aprovada) return eventos;
    relogio += entre(0, 3) * DIA;
    if (relogio > Date.now() - DIA) return eventos; // a próxima fase não caberia antes de agora
  }
  return eventos;
}

async function enviar(eventos) {
  let aceitos = 0;
  const rejeitados = [];
  for (let i = 0; i < eventos.length; i += LIMITES.eventosPorLote) {
    const lote = eventos.slice(i, i + LIMITES.eventosPorLote);
    const request = new Request('http://localhost/api/eventos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventos: lote }),
    });
    const resposta = await tratarRequisicao(request, { obterBanco: async () => banco, registrar });
    const corpo = await resposta.json();
    if (resposta.status !== 200) throw new Error(`API respondeu ${resposta.status}: ${corpo.erro}`);
    aceitos += corpo.aceitos.length;
    rejeitados.push(...corpo.rejeitados);
  }
  return { aceitos, rejeitados };
}

console.log(`Simulando ${totalParticipantes} participantes (semente ${semente}) em ${new URL(configuracao.url).host}…`);
let totalAceitos = 0;
const todosRejeitados = [];
for (let n = 1; n <= totalParticipantes; n++) {
  const { aceitos, rejeitados } = await enviar(simularParticipante());
  totalAceitos += aceitos;
  todosRejeitados.push(...rejeitados);
  process.stdout.write(`\r${n}/${totalParticipantes} participantes`);
}
console.log(`\n${totalAceitos} eventos aceitos, ${todosRejeitados.length} rejeitados.`);
for (const r of todosRejeitados.slice(0, 10)) console.log(`  rejeitado ${r.id}: ${r.motivo}`);
process.exit(todosRejeitados.length > 0 ? 1 : 0);
