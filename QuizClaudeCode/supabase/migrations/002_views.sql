-- Quiz Claude Code: views de análise (PRD, seção 6.5).
-- Aplique depois do 001_esquema.sql. Pode ser reaplicado.
--
-- Convenções:
-- - As datas são agrupadas no fuso America/Sao_Paulo.
-- - Uma tentativa em_andamento sem evento há mais de 24 horas aparece como "abandonada".
-- - Os percentuais vão de 0 a 100, com 1 casa decimal.
-- - security_invoker = true faz as views respeitarem o RLS das tabelas: sem isso,
--   elas rodariam com os privilégios do dono e ficariam expostas pela API pública.

-- Uma linha por tentativa, com o status "abandonada" já calculado. Base das demais views.
create or replace view public.vw_tentativas with (security_invoker = true) as
with por_tentativa as (
  select tentativa_id,
         count(*)::integer   as respostas,
         max(posicao)::integer as ultima_posicao,
         max(respondida_em)  as ultima_resposta_em
    from public.respostas
   group by tentativa_id
)
select t.id as tentativa_id,
       t.participante_id,
       t.fase,
       row_number() over (partition by t.participante_id, t.fase order by t.iniciada_em, t.id)::integer
         as numero_na_fase,
       case
         when t.status = 'em_andamento'
          and greatest(t.iniciada_em, r.ultima_resposta_em) < now() - interval '24 hours'
         then 'abandonada'
         else t.status
       end as status,
       t.motivo_descarte,
       coalesce(r.respostas, 0) as respostas,
       coalesce(r.ultima_posicao, 0) as ultima_posicao,
       t.acertos,
       t.aprovada,
       t.iniciada_em,
       t.finalizada_em,
       coalesce(t.finalizada_em, greatest(t.iniciada_em, r.ultima_resposta_em)) - t.iniciada_em as duracao,
       t.versao_banco,
       p.dispositivo
  from public.tentativas t
  join public.participantes p on p.id = t.participante_id
  left join por_tentativa r on r.tentativa_id = t.id;

-- Uma linha por participante.
create or replace view public.vw_participantes with (security_invoker = true) as
select p.id as participante_id,
       p.dispositivo,
       min(t.iniciada_em) as primeiro_evento_em,
       p.ultimo_evento_em,
       count(t.id) filter (where t.fase = 1)::integer as tentativas_fase_1,
       count(t.id) filter (where t.fase = 2)::integer as tentativas_fase_2,
       count(t.id) filter (where t.fase = 3)::integer as tentativas_fase_3,
       max(t.acertos) filter (where t.fase = 1) as melhor_nota_fase_1,
       max(t.acertos) filter (where t.fase = 2) as melhor_nota_fase_2,
       max(t.acertos) filter (where t.fase = 3) as melhor_nota_fase_3,
       coalesce(max(t.fase) filter (where t.aprovada), 0)::integer as fases_aprovadas,
       case coalesce(max(t.fase) filter (where t.aprovada), 0)
         when 0 then 'Em aprendizado'
         when 1 then 'Iniciante'
         when 2 then 'Intermediário'
         else 'Avançado'
       end as nivel
  from public.participantes p
  left join public.tentativas t on t.participante_id = p.id
 group by p.id;

-- Linha única com os grandes números.
-- taxa_conclusao_pct = finalizadas / (finalizadas + abandonadas + descartadas):
-- as tentativas ainda em andamento (menos de 24 horas) ficam de fora.
create or replace view public.vw_resumo with (security_invoker = true) as
with t as (
  select count(*)                                        as iniciadas,
         count(*) filter (where status = 'finalizada')   as finalizadas,
         count(*) filter (where status = 'abandonada')   as abandonadas,
         count(*) filter (where status = 'descartada')   as descartadas,
         count(*) filter (where status = 'em_andamento') as em_andamento
    from public.vw_tentativas
),
p as (
  select count(*)                                          as participantes,
         count(*) filter (where nivel = 'Em aprendizado')  as nivel_em_aprendizado,
         count(*) filter (where nivel = 'Iniciante')       as nivel_iniciante,
         count(*) filter (where nivel = 'Intermediário')   as nivel_intermediario,
         count(*) filter (where nivel = 'Avançado')        as nivel_avancado
    from public.vw_participantes
)
select p.participantes::integer,
       t.iniciadas::integer      as tentativas_iniciadas,
       t.finalizadas::integer    as tentativas_finalizadas,
       t.abandonadas::integer    as tentativas_abandonadas,
       t.descartadas::integer    as tentativas_descartadas,
       t.em_andamento::integer   as tentativas_em_andamento,
       round(100.0 * t.finalizadas / nullif(t.finalizadas + t.abandonadas + t.descartadas, 0), 1)
         as taxa_conclusao_pct,
       p.nivel_em_aprendizado::integer,
       p.nivel_iniciante::integer,
       p.nivel_intermediario::integer,
       p.nivel_avancado::integer
  from t cross join p;

-- Uma linha por fase.
-- A "1ª tentativa" é a 1ª tentativa finalizada do participante na fase.
-- media_tentativas_ate_aprovacao conta as tentativas finalizadas até a primeira aprovação.
create or replace view public.vw_funil_fases with (security_invoker = true) as
with finalizadas as (
  select participante_id, fase, aprovada,
         row_number() over (partition by participante_id, fase order by iniciada_em, tentativa_id) as n
    from public.vw_tentativas
   where status = 'finalizada'
),
primeira_aprovacao as (
  select participante_id, fase, min(n) as n
    from finalizadas
   where aprovada
   group by participante_id, fase
),
por_fase as (
  select fase,
         count(distinct participante_id)                                     as iniciaram,
         count(distinct participante_id) filter (where status = 'finalizada') as finalizaram,
         count(distinct participante_id) filter (where aprovada)             as aprovados
    from public.vw_tentativas
   group by fase
),
primeiras as (
  select fase,
         count(*)                       as total,
         count(*) filter (where aprovada) as aprovadas
    from finalizadas
   where n = 1
   group by fase
),
medias as (
  select fase, avg(n) as media from primeira_aprovacao group by fase
)
select g.fase::smallint as fase,
       coalesce(f.iniciaram, 0)::integer   as participantes_iniciaram,
       coalesce(f.finalizaram, 0)::integer as participantes_finalizaram,
       coalesce(f.aprovados, 0)::integer   as participantes_aprovados,
       round(100.0 * pr.aprovadas / nullif(pr.total, 0), 1) as aprovacao_1a_tentativa_pct,
       round(m.media, 2) as media_tentativas_ate_aprovacao
  from generate_series(1, 3) as g(fase)
  left join por_fase f on f.fase = g.fase
  left join primeiras pr on pr.fase = g.fase
  left join medias m on m.fase = g.fase
 order by g.fase;

-- Uma linha por pergunta respondida. Afirmação e gabarito vêm da tabela perguntas
-- (npm run sincronizar-perguntas); sem ela, essas colunas ficam nulas.
create or replace view public.vw_desempenho_perguntas with (security_invoker = true) as
select r.pergunta_id,
       min(r.fase)::smallint as fase,
       min(r.tema)           as tema,
       q.afirmacao,
       q.resposta            as gabarito,
       q.status              as status_pergunta,
       count(*)::integer     as respostas,
       round(100.0 * avg(r.correta::integer), 1)  as acerto_pct,
       round(100.0 * avg(r.resposta::integer), 1) as verdadeiro_pct,
       round(avg(r.trocas), 2)                    as media_trocas,
       round((percentile_cont(0.5) within group (order by r.tempo_ms))::numeric)::integer as mediana_tempo_ms
  from public.respostas r
  left join public.perguntas q on q.id = r.pergunta_id
 group by r.pergunta_id, q.afirmacao, q.resposta, q.status
 order by acerto_pct, respostas desc;

-- Uma linha por fase e tema.
create or replace view public.vw_desempenho_temas with (security_invoker = true) as
select fase,
       tema,
       count(*)::integer as respostas,
       round(100.0 * avg(correta::integer), 1) as acerto_pct,
       round((percentile_cont(0.5) within group (order by tempo_ms))::numeric)::integer as mediana_tempo_ms
  from public.respostas
 group by fase, tema
 order by fase, tema;

-- Uma linha por fase e posição da última resposta (0 = abandonou antes de responder a 1ª).
create or replace view public.vw_abandono with (security_invoker = true) as
select fase,
       ultima_posicao,
       count(*)::integer as tentativas_abandonadas
  from public.vw_tentativas
 where status = 'abandonada'
 group by fase, ultima_posicao
 order by fase, ultima_posicao;

-- Uma linha por dia (America/Sao_Paulo) com alguma atividade.
create or replace view public.vw_atividade_diaria with (security_invoker = true) as
with eventos as (
  select participante_id, iniciada_em as em from public.tentativas
  union all
  select participante_id, respondida_em from public.respostas
  union all
  select participante_id, finalizada_em from public.tentativas where finalizada_em is not null
),
ativos as (
  select (em at time zone 'America/Sao_Paulo')::date as dia,
         count(distinct participante_id) as participantes_ativos
    from eventos
   group by 1
),
novos as (
  select (primeiro_evento_em at time zone 'America/Sao_Paulo')::date as dia,
         count(*) as participantes_novos
    from public.vw_participantes
   where primeiro_evento_em is not null
   group by 1
),
iniciadas as (
  select (iniciada_em at time zone 'America/Sao_Paulo')::date as dia, count(*) as total
    from public.tentativas
   group by 1
),
finalizadas as (
  select (finalizada_em at time zone 'America/Sao_Paulo')::date as dia, count(*) as total
    from public.tentativas
   where status = 'finalizada'
   group by 1
)
select a.dia,
       coalesce(n.participantes_novos, 0)::integer as participantes_novos,
       a.participantes_ativos::integer,
       coalesce(i.total, 0)::integer as tentativas_iniciadas,
       coalesce(f.total, 0)::integer as tentativas_finalizadas
  from ativos a
  left join novos n on n.dia = a.dia
  left join iniciadas i on i.dia = a.dia
  left join finalizadas f on f.dia = a.dia
 order by a.dia desc;

revoke all on public.vw_tentativas, public.vw_participantes, public.vw_resumo, public.vw_funil_fases,
              public.vw_desempenho_perguntas, public.vw_desempenho_temas, public.vw_abandono,
              public.vw_atividade_diaria
  from anon, authenticated;

grant select on public.vw_tentativas, public.vw_participantes, public.vw_resumo, public.vw_funil_fases,
                public.vw_desempenho_perguntas, public.vw_desempenho_temas, public.vw_abandono,
                public.vw_atividade_diaria
  to service_role;
