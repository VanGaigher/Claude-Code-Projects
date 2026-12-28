// Inicialização e navegação entre as telas (PRD, seções 3.1 e 3.2).
// Concentra os efeitos colaterais: rede, localStorage, relógio e aleatoriedade.
// As regras ficam nas funções puras de quiz.js, diagnostico.js e storage.js.

import {
  FASES,
  sortearTentativa,
  historicoDaFase,
  iniciarTentativa,
  registrarTroca,
  confirmarResposta,
  tentativaCompleta,
  finalizarTentativa,
  estadoFases,
  acaoPrincipal,
  faseAprovada,
  faseLiberada,
  indexarPerguntas,
} from './quiz.js';
import { nivelAlcancado, resultadoPorTema } from './diagnostico.js';
import { CHAVE, criarArmazenamento, carregar, salvar, recomecar } from './storage.js';
import { criarRegistro, criarEnvioPorFetch, dispositivoPorLargura } from './registro.js';
import { mostrar, formatarData, telaInicio, telaPergunta, telaResultado, telaDiagnostico, telaErro } from './ui.js';

const URL_PERGUNTAS = 'data/perguntas.json';

const agora = () => new Date().toISOString();

/** UUID v4. Usa crypto.randomUUID quando existe (exige contexto seguro) e, se não, getRandomValues. */
function gerarId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function carregarBanco() {
  const resposta = await fetch(URL_PERGUNTAS, { cache: 'no-cache' });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  const banco = await resposta.json();
  if (!Array.isArray(banco?.perguntas) || !Array.isArray(banco?.temas)) throw new Error('Formato inválido');
  return banco;
}

async function iniciar() {
  const raiz = document.getElementById('conteudo');

  let banco;
  try {
    banco = await carregarBanco();
  } catch {
    mostrar(raiz, telaErro('Verifique sua conexão com a internet e tente de novo.'));
    return;
  }
  const indice = indexarPerguntas(banco);

  const revisao = document.getElementById('revisao-perguntas');
  const data = formatarData(banco.atualizadoEm);
  if (revisao && data) revisao.textContent = `Perguntas revisadas em ${data}.`;

  const armazenamento = criarArmazenamento(() => window.localStorage);
  let { progresso, descartada } = carregar(armazenamento, banco, gerarId);
  let gravacaoOk = armazenamento.disponivel;
  let ultimoResultado = null;

  function atualizar(novo) {
    progresso = novo;
    gravacaoOk = salvar(armazenamento, progresso) && armazenamento.disponivel;
  }

  // ---- Registro de interação (registro.js): nunca bloqueia o quiz. ---------------------------
  const registro = criarRegistro({
    obterProgresso: () => progresso,
    atualizar,
    enviarLote: criarEnvioPorFetch(),
    gerarId,
    agora,
    log: (mensagem) => console.warn(mensagem),
  });
  const registrar = (tipo, campos) => registro.registrar(tipo, campos);
  // No celular, a aba costuma ser fechada pelo sistema sem pagehide: visibilitychange é o sinal confiável.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') registro.enviarAoSair();
  });
  window.addEventListener('pagehide', () => registro.enviarAoSair());
  window.addEventListener('online', () => registro.retomar());

  if (descartada) registrar('tentativa_descartada', descartada);
  if (progresso.emAndamento) {
    // Ao recarregar, a contagem do tempo da pergunta recomeça (PRD, seção 6.5).
    atualizar({ ...progresso, emAndamento: { ...progresso.emAndamento, exibidaEm: agora() } });
  } else {
    atualizar(progresso);
  }
  // Envia o que ficou na fila da visita anterior.
  registro.enviar();

  // ---- Telas -------------------------------------------------------------------------------------

  function irParaInicio(focar = true) {
    const acao = acaoPrincipal(progresso);
    const temTentativas = FASES.some((fase) => (progresso.fases[fase]?.tentativas.length ?? 0) > 0);
    const modelo = {
      estados: estadoFases(progresso),
      acao,
      emAndamento: progresso.emAndamento,
      registroAtivo: progresso.registro.ativo,
      armazenamentoOk: gravacaoOk,
      temTentativas,
      temProgresso: temTentativas || Boolean(progresso.emAndamento),
    };
    mostrar(
      raiz,
      {
        ...telaInicio(modelo, {
          principal: () => {
            if (acao.acao === 'diagnostico') irParaDiagnostico();
            else jogarFase(acao.fase);
          },
          jogarFase,
          verDiagnostico: irParaDiagnostico,
          alternarRegistro: (ativo) => registro.alternar(ativo),
          recomecar: pedirRecomeco,
          saibaMais: () => document.getElementById('dialogo-saiba-mais').showModal(),
        }),
        focar,
      },
    );
  }

  function jogarFase(fase) {
    if (!faseLiberada(progresso, fase)) return irParaInicio();
    if (progresso.emAndamento) {
      if (progresso.emAndamento.fase !== fase) return irParaInicio();
      atualizar({ ...progresso, emAndamento: { ...progresso.emAndamento, exibidaEm: agora() } });
      return irParaPergunta();
    }
    let perguntas;
    try {
      perguntas = sortearTentativa({
        banco,
        fase,
        tentativasAnteriores: historicoDaFase(progresso, fase),
        rng: Math.random,
      });
    } catch {
      mostrar(raiz, telaErro('O banco de perguntas está incompleto. Tente novamente mais tarde.'));
      return;
    }
    const tentativaId = gerarId();
    atualizar(iniciarTentativa(progresso, { tentativaId, fase, perguntas, agora: agora() }));
    registrar('tentativa_iniciada', {
      tentativaId,
      fase,
      perguntas,
      versaoBanco: banco.versao,
      dispositivo: dispositivoPorLargura(window.innerWidth),
    });
    irParaPergunta();
  }

  function irParaPergunta(focar = true) {
    const { fase, perguntas, indice: posicao } = progresso.emAndamento;
    const tela = telaPergunta(
      { fase, indice: posicao, total: perguntas.length, afirmacao: indice.get(perguntas[posicao]).afirmacao },
      {
        trocou: () => atualizar(registrarTroca(progresso)),
        confirmar,
        sair: () => irParaInicio(),
      },
    );
    mostrar(raiz, { ...tela, focar });
  }

  function confirmar(valor) {
    const confirmado = confirmarResposta(progresso, valor, agora());
    atualizar(confirmado.progresso);
    registrar('resposta', confirmado.resposta);

    if (!tentativaCompleta(progresso.emAndamento)) return irParaPergunta();

    const fase = progresso.emAndamento.fase;
    const finalizado = finalizarTentativa(progresso, banco, agora());
    atualizar(finalizado.progresso);
    registrar('tentativa_finalizada', { tentativaId: finalizado.tentativa.id });
    ultimoResultado = { ...finalizado.tentativa, fase };
    irParaResultado();
  }

  function irParaResultado() {
    const { fase, acertos, respostas, aprovada } = ultimoResultado;
    const proxima = fase < FASES.length ? fase + 1 : null;
    mostrar(
      raiz,
      telaResultado(
        {
          fase,
          acertos,
          total: respostas.length,
          aprovada,
          faseAprovada: faseAprovada(progresso, fase),
          proximaFase: proxima,
          itens: respostas.map((item) => {
            const pergunta = indice.get(item.id);
            return {
              afirmacao: pergunta.afirmacao,
              resposta: item.resposta,
              respostaCorreta: pergunta.resposta,
              correta: item.correta,
              explicacao: pergunta.explicacao,
              fonte: pergunta.fonte,
            };
          }),
        },
        {
          proximaFase: () => jogarFase(proxima),
          tentarNovamente: () => jogarFase(fase),
          verDiagnostico: irParaDiagnostico,
          inicio: () => irParaInicio(),
        },
      ),
    );
  }

  function irParaDiagnostico() {
    const acao = acaoPrincipal(progresso);
    const continuar =
      acao.acao === 'diagnostico' ? undefined : { rotulo: acao.acao === 'continuar' ? `Continuar a fase ${acao.fase}` : `Jogar a fase ${acao.fase}`, acao: () => jogarFase(acao.fase) };
    mostrar(
      raiz,
      telaDiagnostico(
        { nivel: nivelAlcancado(progresso), resultado: resultadoPorTema(progresso, banco) },
        { inicio: () => irParaInicio(), continuar },
      ),
    );
  }

  function pedirRecomeco() {
    const dialogo = document.getElementById('dialogo-recomecar');
    dialogo.returnValue = '';
    dialogo.addEventListener(
      'close',
      () => {
        if (dialogo.returnValue !== 'confirmar') return;
        if (progresso.emAndamento) {
          registrar('tentativa_descartada', { tentativaId: progresso.emAndamento.tentativaId, motivo: 'recomeco' });
        }
        ultimoResultado = null;
        atualizar(recomecar(progresso));
        irParaInicio();
      },
      { once: true },
    );
    dialogo.showModal();
  }

  // Ao recarregar no meio da fase, volta direto para a mesma pergunta (PRD, seção 4.3).
  if (progresso.emAndamento) irParaPergunta(false);
  else irParaInicio(false);
}

// Equivalente a um error boundary: um erro inesperado mostra a tela de erro em vez de travar a tela.
let falhou = false;
function falhaInesperada(erro) {
  console.error(erro);
  if (falhou) return;
  falhou = true;
  const apagarProgresso = () => {
    try {
      window.localStorage.removeItem(CHAVE);
    } catch {
      // Sem localStorage não há progresso salvo para apagar.
    }
    window.location.reload();
  };
  mostrar(
    document.getElementById('conteudo'),
    telaErro('Algo deu errado. Tente de novo; se o erro continuar, apague o progresso salvo neste navegador.', { apagarProgresso }),
  );
}

// Só erros dos scripts do próprio quiz: extensões do navegador não derrubam a tela.
window.addEventListener('error', (evento) => {
  if (evento.filename?.startsWith(window.location.origin)) falhaInesperada(evento.error ?? evento.message);
});

iniciar().catch(falhaInesperada);
