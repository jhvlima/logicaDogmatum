# Revisão Teológica e Lógica — Roteiro de Melhorias

Este documento registra a revisão editorial, teológica e lógica realizada sobre a página inicial e as bases do **Logica Dogmatum**, organizando as correções em três pacotes de execução.

---

## Eixos da Revisão e Referências

1. **Unidade divina e monarquianismo dinâmico:** evitar formulações que sugiram unidade meramente específica entre três indivíduos divinos e corrigir a atribuição histórica da objeção.
   - Referências: *Catecismo da Igreja Católica* (CIC), §§ 253–254; São Tomás de Aquino, *Summa Theologiae* I, q. 31.
2. **Distinção entre inferência, verificação documental e consistência formal:** tornar explícito ao lado dos vereditos o que o sistema realmente verifica e garantir que ausência de objeção registrada não seja confundida com pesquisa concluída.
   - Referências: Comissão Teológica Internacional (CTI), *Theology Today: Perspectives, Principles and Criteria*, §§ 59 e 63.
3. **Precisão lógica no laboratório Prolog da Trindade:** esclarecer o limite do mundo fechado (`findall/3`), o caráter didático de `possui_substancia/2` e o comportamento de `\=/2` frente a variáveis não instanciadas (`dif/2`).
4. **Procedência e função das fontes + atribuição de *Fides et Ratio*, n. 42:** separar formulação do projeto de citação magisterial literal, conferir CIC §§ 253–254 na ficha da Trindade e corrigir a atribuição da frase em *Fides et Ratio*, n. 42.
   - Referências: São João Paulo II, *Fides et Ratio*, §§ 42 e 66.
5. **Recorte editorial dos 44 enunciados:** deixar claro na entrada e no catálogo que os 44 itens compõem uma seleção de estudo inspirada em manuais clássicos (como Ott e Denzinger–Hünermann), e não uma lista fechada oficial do Magistério.
   - Referência: CTI, *The Interpretation of Dogma*, B.III.3.
6. **Arestas tipadas e inspecionáveis no grafo:** explicitar o tipo lógico/teológico de cada conexão (`definido_em`, `explicita_revelacao`, `pressupoe`, `pressupoe_dogma`, `fundamentado_em`, `responde_a`, `desenvolvido_em`) e exibir justificativa e fonte ao inspecioná-la.
   - Referência: CIC, § 90 (conexões mútuas e coerência dos dogmas).

---

## Pacote 1 — Correções Imediatas (Concluído)

- [x] **Unidade divina (`bases/debate/objecoes.pl`):** reescrita da resolução de `monarquianismo_dinamico` removendo *"não de número"* e explicitando a unidade da única essência divina (cf. CIC §§ 253–254; Dt 6,4).
- [x] **Erro histórico adicional corrigido (`bases/debate/objecoes.pl`):** `suporte_argumento(monarquianismo_dinamico, ...)` atribuía incorretamente o monarquianismo dinâmico a Tertuliano (um de seus principais críticos em *Adversus Praxean*); corrigido para **Teódoto de Bizâncio e Paulo de Samósata (séc. II–III)**.
- [x] **Reexportação das provas (`data/proofs/`):** regeneração dos JSONs a partir da base Prolog atualizada.
- [x] **Atribuição de *Fides et Ratio*, n. 42 (`index.html`):** ajustada para *"São João Paulo II · Fides et Ratio, n. 42 (sobre Santo Anselmo)"*.
- [x] **Recorte dos 44 enunciados (`index.html`):** esclarecido no subtítulo do topo, na apresentação e na introdução do índice.
- [x] **Explicitação dos vereditos (`index.html`, `src/js/landing.js`, `src/js/prova.js`):** adicionadas notas curtas explicando o alcance de `definicao_magisterial_presente` e `definicao_magisterial_resistente`.
  - *Nota técnica verificada:* `motor/validador.pl` já exige `tem_objecoes(Dogma)` para `definicao_magisterial_resistente`; dogmas com definição aprovada e zero objeções já recebem `definicao_magisterial_presente`.
- [x] **Contexto da objeção na Sala de Leitura (`src/js/landing.js`):** exibição de `suporte_argumento` acima da resolução em cada objeção.
- [x] **Notas didáticas no laboratório Prolog (`index.html`, `src/js/landing.js`):** inserido `#lab-note` abaixo do código para esclarecer `possui_substancia/2`, mundo fechado em `findall/3` e `\=/2` vs. `dif/2`, além do refinamento das explicações de cada consulta da Trindade.

---

## Pacote 2 — Dossiê Exemplar da Trindade e Testes de Borda (Concluído)

- [x] Acrescentados **CIC §§ 253–254** (como fonte de `definicao` principal, mantendo o § 232 como `explicacao`) em `bases/nucleo/fontes_magisteriais.pl` e `bases/nucleo/definicoes_dogmaticas.pl` para a ficha `trindade`.
- [x] Corrigida a atribuição histórica de `tritheismo` em `bases/debate/objecoes.pl` (João Filopono, Roscelino de Compiègne e críticas antitrinitárias; séc. VI–XI).
- [x] Estruturada e exibida em `motor/tracador.pl`, `src/js/landing.js` e `src/js/prova.js` a separação entre:
  - *Formulação editorial do projeto* vs. *texto magisterial* literal (com parágrafo);
  - *Tipo de fonte* (`catecismo`, `definicao_conciliar`, `ensinamento_pontificio`, `compendio`, `referencia_teologica`);
  - *Função da referência* (`definicao`, `explicacao`, `fundamento_biblico`, `contexto_historico`);
  - *Revisão* (`aprovado_manual` / conferida manualmente).
- [x] Implementado `status_objecoes/2` em `motor/validador.pl` e exportado em `data/proofs/*.json`, distinguindo os 4 estados:
  - `objecoes_nao_pesquisadas`
  - `objecoes_pesquisadas_nao_registradas`
  - `objecoes_registradas_pendentes`
  - `objecoes_registradas_resolvidas`
- [x] Ampliado `tests/tracador_tests.pl` com os testes `test14`–`test18` cobrindo dossiê exemplar da Trindade, definição sem objeções e status de pesquisa, objeção sem resolução, fonte sem revisão manual e comportamento com variáveis livres (`status_objecoes/2` e `dif/2` vs. `\=/2`).
- [ ] *Pendente para rodada futura:* revisão histórica fina das demais objeções de `trindade` (arianismo e sabelianismo/monarquianismo modal) e inclusão de campos de data/responsável da revisão em cada fonte.

---

## Pacote 3 — Grafo com Arestas Tipadas (Concluído)

- [x] Criada base canônica `bases/nucleo/relacoes_dogmaticas.pl` (`relacao_dogmatica/6` + projeção `pressupoe_dogma/2`), carregada em `bases/load.pl` e validada por `integridade_erro(relacao_dogmatica_invalida/2)` em `motor/validador.pl`, com 14 relações iniciais justificadas entre dogmas.
- [x] Exportado o campo `relacoes_dogmaticas` em `motor/tracador.pl` / `data/proofs/*.json`.
- [x] Removidas as arestas artificiais/hardcoded do Grafo Geral em `src/js/prova.js` (`inter-dogma` e `specificConnections`).
- [x] Adicionados rótulos e estilos distintos para os 8 tipos de relação (`definido_em`, `explicita_revelacao`, `pressupoe`, `pressupoe_dogma`, `fundamentado_em`, `responde_a`, `iluminado_por`, `desenvolvido_em`), com setas direcionais, filtro de **Axiomas**, legenda de arestas e **inspetor clicável de arestas** mostrando tipo, justificativa, fonte, status de revisão e nota epistemológica.
- [x] Adicionados testes `test19`–`test20` em `tests/tracador_tests.pl` cobrindo exportação e integridade das relações entre dogmas.
- [x] Atualizado [hipoteses_topologia_grafo.md](hipoteses_topologia_grafo.md) apontando para `bases/nucleo/relacoes_dogmaticas.pl`.
