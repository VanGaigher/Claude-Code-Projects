// Chamadas à API REST (PostgREST) do Supabase com fetch, sem SDK.
// Usado pela Vercel Function e pelos scripts. A chave secreta nunca entra em
// mensagens de erro nem em logs.

export class ErroSupabase extends Error {
  constructor(status, detalhe) {
    super(`Supabase respondeu ${status}${detalhe ? `: ${detalhe}` : ''}`);
    this.name = 'ErroSupabase';
    this.status = status;
  }
}

/**
 * Lê SUPABASE_URL e SUPABASE_SECRET_KEY. Devolve null se faltar alguma,
 * o que faz a API responder 503.
 */
export function configuracaoDoAmbiente(env = process.env) {
  const url = env.SUPABASE_URL?.trim();
  const chave = env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !chave) return null;
  return { url, chave };
}

/**
 * As chaves novas (sb_secret_...) vão só no header apikey. A chave service_role
 * legada é um JWT (eyJ...) e também precisa ir em Authorization.
 */
export function headersDeAutenticacao(chave) {
  const headers = { apikey: chave };
  if (chave.startsWith('eyJ')) headers.Authorization = `Bearer ${chave}`;
  return headers;
}

export function criarClienteSupabase({ url, chave, fetch = globalThis.fetch, timeoutMs = 8000 }) {
  const base = url.replace(/\/+$/, '');
  const autenticacao = headersDeAutenticacao(chave);

  async function requisitar(caminho, { method = 'GET', corpo, prefer } = {}) {
    const headers = { ...autenticacao, Accept: 'application/json' };
    if (corpo !== undefined) headers['Content-Type'] = 'application/json';
    if (prefer) headers.Prefer = prefer;

    const resposta = await fetch(`${base}/rest/v1/${caminho}`, {
      method,
      headers,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const texto = await resposta.text();
    if (!resposta.ok) throw new ErroSupabase(resposta.status, resumirErro(texto));
    return texto ? JSON.parse(texto) : null;
  }

  return {
    /** Chama uma função SQL exposta pelo PostgREST. */
    rpc: (nome, parametros) => requisitar(`rpc/${nome}`, { method: 'POST', corpo: parametros }),

    /** Insere ou atualiza linhas pela chave primária. */
    upsert: (tabela, linhas) =>
      requisitar(tabela, { method: 'POST', corpo: linhas, prefer: 'resolution=merge-duplicates,return=minimal' }),

    /** SELECT com a sintaxe de filtros do PostgREST, por exemplo "select=id,status". */
    selecionar: (tabela, consulta = 'select=*') => requisitar(`${tabela}?${consulta}`),

    /** UPDATE com filtro do PostgREST, por exemplo "id=in.(a,b)". */
    atualizar: (tabela, filtro, valores) =>
      requisitar(`${tabela}?${filtro}`, { method: 'PATCH', corpo: valores, prefer: 'return=minimal' }),
  };
}

/** Função de gravação usada por tratarRequisicao: um único rpc para o lote inteiro. */
export function criarRegistrador(cliente) {
  return (registros) => cliente.rpc('registrar_eventos', { p_eventos: registros });
}

function resumirErro(texto) {
  try {
    const erro = JSON.parse(texto);
    return [erro.code, erro.message].filter(Boolean).join(' ').slice(0, 300);
  } catch {
    return texto.slice(0, 300);
  }
}
