-- Quiz Claude Code: esquema do registro de interação (PRD, seção 6.5).
-- Aplique no SQL Editor do Supabase (primeiro este arquivo, depois o 002_views.sql).
-- Pode ser reaplicado: usa "if not exists" e "create or replace".
--
-- Segurança: RLS ativo em todas as tabelas e nenhuma política. Só a chave secreta
-- (papel service_role) lê e grava; anon e authenticated não têm acesso a nada.

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table if not exists public.participantes (
  id               uuid primary key,
  criado_em        timestamptz not null default now(),
  ultimo_evento_em timestamptz not null,
  dispositivo      text check (dispositivo in ('celular', 'tablet', 'computador'))
);

create table if not exists public.tentativas (
  id              uuid primary key,
  participante_id uuid not null references public.participantes (id),
  fase            smallint not null check (fase between 1 and 3),
  perguntas       text[] not null check (cardinality(perguntas) = 10),
  versao_banco    integer not null check (versao_banco >= 1),
  status          text not null default 'em_andamento'
                  check (status in ('em_andamento', 'finalizada', 'descartada')),
  motivo_descarte text check (motivo_descarte in ('recomeco', 'pergunta_inexistente')),
  iniciada_em     timestamptz not null,
  finalizada_em   timestamptz,
  acertos         smallint check (acertos between 0 and 10),
  aprovada        boolean,
  recebida_em     timestamptz not null default now(),
  constraint tentativas_motivo_so_no_descarte
    check ((status = 'descartada') = (motivo_descarte is not null)),
  constraint tentativas_nota_so_na_finalizacao
    check ((status = 'finalizada') = (acertos is not null and aprovada is not null))
);

create table if not exists public.respostas (
  id              uuid primary key,
  tentativa_id    uuid not null references public.tentativas (id),
  participante_id uuid not null references public.participantes (id),
  pergunta_id     text not null,
  fase            smallint not null check (fase between 1 and 3),
  tema            text not null,
  posicao         smallint not null check (posicao between 1 and 10),
  resposta        boolean not null,
  correta         boolean not null,
  trocas          smallint not null check (trocas between 0 and 50),
  tempo_ms        integer check (tempo_ms between 0 and 1800000),
  respondida_em   timestamptz not null,
  recebida_em     timestamptz not null default now(),
  constraint respostas_pergunta_unica unique (tentativa_id, pergunta_id),
  constraint respostas_posicao_unica unique (tentativa_id, posicao)
);

create table if not exists public.perguntas (
  id            text primary key,
  fase          smallint not null check (fase between 1 and 3),
  tema          text not null,
  afirmacao     text not null,
  resposta      boolean not null,
  status        text not null check (status in ('rascunho', 'aprovada', 'removida')),
  atualizado_em timestamptz not null default now()
);

create index if not exists respostas_pergunta_idx on public.respostas (pergunta_id);
create index if not exists respostas_participante_idx on public.respostas (participante_id);
create index if not exists tentativas_participante_fase_idx on public.tentativas (participante_id, fase);

alter table public.participantes enable row level security;
alter table public.tentativas enable row level security;
alter table public.respostas enable row level security;
alter table public.perguntas enable row level security;

revoke all on public.participantes, public.tentativas, public.respostas, public.perguntas
  from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Funções
-- ---------------------------------------------------------------------------
-- A API (api/eventos.js) valida a estrutura dos eventos, corrige as respostas a
-- partir do perguntas.json e chama registrar_eventos com os campos em snake_case.
-- Aqui ficam as regras que dependem do estado gravado: tentativa existente, do
-- mesmo participante, em andamento, pergunta na posição sorteada e finalização
-- só com as 10 respostas. Um evento recusado levanta o SQLSTATE QZ001, que
-- desfaz só aquele evento; os demais do lote seguem.

-- Conta os acertos e fecha a tentativa. Chamada dentro de registrar_eventos,
-- com a linha da tentativa já travada.
create or replace function public.finalizar_tentativa(p_tentativa_id uuid, p_finalizada_em timestamptz)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_total   integer;
  v_acertos integer;
begin
  select count(*), count(*) filter (where correta)
    into v_total, v_acertos
    from public.respostas
   where tentativa_id = p_tentativa_id;

  if v_total <> 10 then
    raise exception using errcode = 'QZ001',
      message = format('a tentativa tem %s de 10 respostas', v_total);
  end if;

  update public.tentativas
     set status = 'finalizada',
         acertos = v_acertos,
         aprovada = v_acertos >= 8,
         finalizada_em = p_finalizada_em
   where id = p_tentativa_id;
end;
$$;

-- Processa um evento. Retorna normalmente quando o evento é aceito (inclusive
-- quando já tinha sido gravado antes) e levanta QZ001 quando é recusado.
create or replace function public.processar_evento(e jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_id           uuid        := (e ->> 'id')::uuid;
  v_tipo         text        := e ->> 'tipo';
  v_participante uuid        := (e ->> 'participante_id')::uuid;
  v_ocorrido     timestamptz := (e ->> 'ocorrido_em')::timestamptz;
  v_tentativa_id uuid        := (e ->> 'tentativa_id')::uuid;
  v_perguntas    text[];
  v_t            public.tentativas;
  v_r            public.respostas;
begin
  insert into public.participantes as p (id, ultimo_evento_em, dispositivo)
  values (v_participante, v_ocorrido, e ->> 'dispositivo')
  on conflict (id) do update
     set ultimo_evento_em = greatest(p.ultimo_evento_em, excluded.ultimo_evento_em),
         dispositivo = coalesce(excluded.dispositivo, p.dispositivo);

  if v_tipo = 'tentativa_iniciada' then
    v_perguntas := array(select jsonb_array_elements_text(e -> 'perguntas'));
    select * into v_t from public.tentativas where id = v_tentativa_id;
    if found then
      if v_t.participante_id <> v_participante
         or v_t.fase <> (e ->> 'fase')::smallint
         or v_t.perguntas <> v_perguntas then
        raise exception using errcode = 'QZ001', message = 'tentativa já registrada com outros dados';
      end if;
      return; -- reenvio
    end if;
    insert into public.tentativas (id, participante_id, fase, perguntas, versao_banco, iniciada_em)
    values (v_tentativa_id, v_participante, (e ->> 'fase')::smallint, v_perguntas,
            (e ->> 'versao_banco')::integer, v_ocorrido)
    on conflict (id) do nothing;
    return;
  end if;

  if v_tipo not in ('resposta', 'tentativa_finalizada', 'tentativa_descartada') then
    raise exception using errcode = 'QZ001', message = 'tipo de evento desconhecido';
  end if;

  select * into v_t from public.tentativas where id = v_tentativa_id for update;
  if not found then
    raise exception using errcode = 'QZ001', message = 'tentativa inexistente';
  end if;
  if v_t.participante_id <> v_participante then
    raise exception using errcode = 'QZ001', message = 'tentativa de outro participante';
  end if;

  if v_tipo = 'resposta' then
    select * into v_r from public.respostas where id = v_id;
    if found then
      if v_r.tentativa_id = v_tentativa_id and v_r.pergunta_id = e ->> 'pergunta_id' then
        return; -- reenvio
      end if;
      raise exception using errcode = 'QZ001', message = 'id de evento já usado';
    end if;
    if v_t.status <> 'em_andamento' then
      raise exception using errcode = 'QZ001', message = 'tentativa não está em andamento';
    end if;
    if v_t.perguntas[(e ->> 'posicao')::integer] is distinct from e ->> 'pergunta_id' then
      raise exception using errcode = 'QZ001', message = 'pergunta fora da posição sorteada';
    end if;
    if exists (
      select 1 from public.respostas
       where tentativa_id = v_tentativa_id
         and (pergunta_id = e ->> 'pergunta_id' or posicao = (e ->> 'posicao')::smallint)
    ) then
      raise exception using errcode = 'QZ001', message = 'pergunta já respondida';
    end if;
    insert into public.respostas (id, tentativa_id, participante_id, pergunta_id, fase, tema,
                                  posicao, resposta, correta, trocas, tempo_ms, respondida_em)
    values (v_id, v_tentativa_id, v_participante, e ->> 'pergunta_id', (e ->> 'fase')::smallint,
            e ->> 'tema', (e ->> 'posicao')::smallint, (e ->> 'resposta')::boolean,
            (e ->> 'correta')::boolean, (e ->> 'trocas')::smallint, (e ->> 'tempo_ms')::integer,
            v_ocorrido);
    return;
  end if;

  if v_tipo = 'tentativa_finalizada' then
    if v_t.status = 'finalizada' then
      return; -- reenvio
    end if;
    if v_t.status = 'descartada' then
      raise exception using errcode = 'QZ001', message = 'tentativa descartada';
    end if;
    perform public.finalizar_tentativa(v_tentativa_id, v_ocorrido);
    return;
  end if;

  -- tentativa_descartada
  if v_t.status = 'descartada' then
    return; -- reenvio
  end if;
  if v_t.status = 'finalizada' then
    raise exception using errcode = 'QZ001', message = 'tentativa já finalizada';
  end if;
  update public.tentativas
     set status = 'descartada',
         motivo_descarte = e ->> 'motivo',
         finalizada_em = v_ocorrido
   where id = v_tentativa_id;
end;
$$;

-- Ponto de entrada da API: processa os eventos na ordem recebida, cada um em
-- uma subtransação, e devolve {"aceitos": [ids], "rejeitados": [{id, motivo}]}.
create or replace function public.registrar_eventos(p_eventos jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_evento     jsonb;
  v_aceitos    jsonb := '[]'::jsonb;
  v_rejeitados jsonb := '[]'::jsonb;
  v_motivo     text;
begin
  if jsonb_typeof(p_eventos) is distinct from 'array' then
    raise exception 'p_eventos precisa ser um array';
  end if;

  for v_evento in
    select value from jsonb_array_elements(p_eventos) with ordinality as item(value, ordem) order by ordem
  loop
    v_motivo := null;
    begin
      perform public.processar_evento(v_evento);
    exception
      when sqlstate 'QZ001' then
        v_motivo := sqlerrm;
      when others then
        -- Erro inesperado (dado fora das restrições, por exemplo). O detalhe fica
        -- no log do Postgres e não volta para o navegador.
        raise warning 'registrar_eventos: evento % recusado: % (%)', v_evento ->> 'id', sqlerrm, sqlstate;
        v_motivo := 'erro ao gravar o evento';
    end;

    if v_motivo is null then
      v_aceitos := v_aceitos || to_jsonb(v_evento ->> 'id');
    else
      v_rejeitados := v_rejeitados || jsonb_build_object('id', v_evento ->> 'id', 'motivo', v_motivo);
    end if;
  end loop;

  return jsonb_build_object('aceitos', v_aceitos, 'rejeitados', v_rejeitados);
end;
$$;

revoke execute on function public.finalizar_tentativa(uuid, timestamptz) from public, anon, authenticated;
revoke execute on function public.processar_evento(jsonb) from public, anon, authenticated;
revoke execute on function public.registrar_eventos(jsonb) from public, anon, authenticated;
grant execute on function public.registrar_eventos(jsonb) to service_role;
grant execute on function public.processar_evento(jsonb) to service_role;
grant execute on function public.finalizar_tentativa(uuid, timestamptz) to service_role;
