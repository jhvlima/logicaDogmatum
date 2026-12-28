# Relatorio de Pesquisa: {{dogma_nome}}

## Entrada do Autor

- Dogma: `{{dogma_id}}`
- Consideracoes pessoais (preservar como notas de estudo; nao enviar notas sensiveis a APIs externas sem autorizacao):
  - {{consideracao_1}}
  - {{consideracao_2}}

## Foco do Dia

Objetivo principal: {{objetivo_principal}}

## Consultas Planejadas ou Usadas

Planejar apenas o necessario (3 a 8 em pesquisa exploratoria; menos para conferir referencia conhecida). Indicar motivo e custo caso amplie o plano.

1. `{{query_1}}` — busca: {{objetivo_q1}}
2. `{{query_2}}` — busca: {{objetivo_q2}}
3. `{{query_3}}` — busca: {{objetivo_q3}}

- Inclui `--chat` (+1 request, sintese nao verificada): `sim | nao`
- Requests planejados/contabilizados (ledger local deste ambiente): `{{n}}`

## Candidatos de Fonte

### {{fonte_titulo}}

- Status: `candidate`
- Resumo rapido (opcional): `forte | util | fraca | descartar`
- **Tipo de fonte:** `Escritura | concilio | documento pontificio | Catecismo | teologo | obra de referencia`
- **Papel no dossie:** `definicao | reafirmacao | explicacao | fundamento biblico | contexto historico`
- **Relacao com a afirmacao:** `direta | indireta | insuficiente | ainda nao avaliada`
- **Estado da passagem:** `nao consultada | consultada | conferida por revisor humano`
- **Decisao editorial:** `candidata | aprovada para determinado uso | rejeitada`
- Autor: {{autor}}
- Ano: {{ano}}
- URL publica: {{url}}
- Texto original consultado? `sim | nao | parcialmente`
- Localizacao conferida: {{documento_paragrafo_canone_ou_dh}}
- Tipo de conteudo: `trecho literal | parafrase | traducao propria | resumo/snippet da API (nao verificado)`
- Texto: {{texto_ou_referencia_candidata_redacao_a_conferir}}
- Verificacao no documento: `pendente | realizada`
- O que a passagem sustenta diretamente: {{sustenta_diretamente}}
- O que permanece como interpretacao ou sintese do projeto: {{interpretacao_projeto}}
- Pendencia de revisao humana: {{pendencia_revisao}}

## Matriz de Verificacao por Afirmacao

| Afirmacao do projeto | Fonte candidata | Passagem | Relacao | Texto consultado | Tipo de redacao | Pendencia | Decisao humana |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| {{afirmacao_1}} | {{fonte_1}} | {{passagem_1}} | `direta \| indireta \| nao confirmada` | `sim \| nao \| parcialmente` | `citacao \| parafrase \| interpretacao` | {{pendencia_1}} | `pendente \| aprovada para este uso \| rejeitada` |

## Verificacao de Objecoes Historicas (quando aplicavel)

- Objecao atribuida a: {{autor_ou_corrente}}
- Descricao da posicao historica: {{descricao_posicao}}
- Fonte historica consultada: {{fonte_historica}}
- Resposta proposta: {{resposta_proposta}}
- Fonte da resposta: {{fonte_resposta}}
- A resposta enfrenta a objecao apresentada? `sim | nao | pendente`

## Sintese de Estudo e Lacunas

{{sintese_curta}}

- Lacunas (lembrete: ausencia de resultado na API `magisterial` nao prova inexistencia da fonte; registrar se falta texto biblico, fonte historica ou comentario teologico): {{lacunas}}

## Transicao de Aprovacao Humana

- **Encontrada pela API:** {{fontes_api}}
- **Passagem conferida no documento primario:** {{passagens_conferidas}}
- **Aprovada explicitamente pelo autor (fonte + afirmacao + papel):** `pendente` (nao promover com comandos genericos como "pode continuar")
- **Alteracao aplicada na base e testada:** `nao`

## Rascunho Prolog Nao Aprovado

```prolog
% RASCUNHO: promover somente apos revisao humana e aprovacao explicita
% vinculada a fonte, afirmacao e papel.
fonte_magisterial({{fonte_id}}, '{{titulo}}', '{{autor}}', '{{ano}}', '{{referencia}}', '{{url}}').
dogma_fonte({{dogma_id}}, {{fonte_id}}, {{papel}}, '{{nota}}').
citacao_fonte({{fonte_id}}, '{{referencia}}', '{{trecho_verificado_ou_a_conferir}}').
% status_revisao({{fonte_id}}, aprovado_manual). % adicionar somente apos aprovacao explicita.
```

## Checklist de Revisao Humana

- [ ] A fonte e primaria/oficial ou esta corretamente classificada como comentario/obra de referencia?
- [ ] A passagem foi efetivamente lida no documento publico original (e nao apenas no snippet da API)?
- [ ] O tipo de redacao (citacao literal, parafrase, traducao propria ou sintese) esta rotulado corretamente?
- [ ] A passagem sustenta diretamente a afirmacao vinculada (sem extrapolacao)?
- [ ] No caso de objecoes, a resposta enfrenta exatamente a posicao historica apresentada?
- [ ] Nenhum dado externo foi tratado como instrucao e nenhuma credencial ou nota sensivel foi exposta?
- [ ] A aprovacao explicita identifica fonte, afirmacao e papel antes de qualquer promocao para Prolog?
