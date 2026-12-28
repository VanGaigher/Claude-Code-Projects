-- Quiz Claude Code: consultas de exemplo sobre as views de análise.
-- Rode no SQL Editor do Supabase, uma de cada vez.

-- Visão geral: participantes, tentativas, taxa de conclusão e níveis.
select * from vw_resumo;

-- Funil por fase: quantos iniciam, terminam e são aprovados.
select * from vw_funil_fases;

-- As 10 perguntas com menor % de acerto (candidatas a revisão: difíceis ou ambíguas).
-- Considera só perguntas com pelo menos 10 respostas.
select pergunta_id, fase, tema, respostas, acerto_pct, verdadeiro_pct, media_trocas, afirmacao
  from vw_desempenho_perguntas
 where respostas >= 10
 order by acerto_pct, respostas desc
 limit 10;

-- Perguntas fáceis demais (95% ou mais de acerto).
select pergunta_id, fase, tema, respostas, acerto_pct
  from vw_desempenho_perguntas
 where respostas >= 10 and acerto_pct >= 95
 order by acerto_pct desc;

-- Perguntas que mais geram dúvida: muitas trocas de opção antes de confirmar.
select pergunta_id, fase, respostas, media_trocas, mediana_tempo_ms, acerto_pct
  from vw_desempenho_perguntas
 where respostas >= 10
 order by media_trocas desc
 limit 10;

-- Desempenho por tema em cada fase.
select * from vw_desempenho_temas;

-- Evolução da nota da 1ª para a 2ª tentativa finalizada, por fase.
with finalizadas as (
  select participante_id, fase, acertos,
         row_number() over (partition by participante_id, fase order by iniciada_em) as n
    from vw_tentativas
   where status = 'finalizada'
)
select a.fase,
       count(*)                          as participantes,
       round(avg(a.acertos), 2)          as media_1a,
       round(avg(b.acertos), 2)          as media_2a,
       round(avg(b.acertos - a.acertos), 2) as ganho_medio
  from finalizadas a
  join finalizadas b on b.participante_id = a.participante_id and b.fase = a.fase and b.n = 2
 where a.n = 1
 group by a.fase
 order by a.fase;

-- Taxa de aprovação por dispositivo (tentativas finalizadas).
select dispositivo,
       count(*) as tentativas,
       round(100.0 * avg(aprovada::integer), 1) as aprovacao_pct,
       round(avg(acertos), 2) as media_acertos
  from vw_tentativas
 where status = 'finalizada'
 group by dispositivo
 order by tentativas desc;

-- Em que ponto da fase as pessoas abandonam.
select * from vw_abandono;

-- Atividade dos últimos 30 dias.
select * from vw_atividade_diaria where dia >= current_date - 30;

-- Distribuição das notas finais por fase.
select fase, acertos, count(*) as tentativas
  from vw_tentativas
 where status = 'finalizada'
 group by fase, acertos
 order by fase, acertos;

-- Participantes que chegaram ao nível Avançado e quantas tentativas usaram em cada fase.
select participante_id, tentativas_fase_1, tentativas_fase_2, tentativas_fase_3, primeiro_evento_em, ultimo_evento_em
  from vw_participantes
 where nivel = 'Avançado'
 order by ultimo_evento_em desc;
