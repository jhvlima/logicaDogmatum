# Hipóteses e Métricas de Topologia do Grafo Dogmático

Este documento registra, antes da modelagem integral dos 44 dogmas cadastrados no projeto, as hipóteses estruturais do autor sobre como o grafo lógico deverá se organizar e o protocolo quantitativo para testá-las sem viés de modelagem.

---

## 1. Contexto e Pré-registro

Ao modelar progressivamente os dogmas católicos em Prolog (`bases/`), emerge uma pergunta empírica sobre a topologia da rede de sustentação e pressuposição: os dogmas formam um conjunto fortemente conectado em torno de poucos axiomas comuns, ramificam-se em árvores isoladas e profundas, ou organizam-se em camadas intermediárias?

Registrar essas hipóteses e os limiares de decisão **antes** de concluir a base completa evita ajustar a interpretação depois que os primeiros gráficos já estiverem prontos (*viés de confirmação*).

---

## 2. As Três Hipóteses Estruturais

### H1 — Núcleo Fortemente Conectado + Dogmas como Folhas (*Core-Periphery*)
> *Hipótese principal esperada pelo autor.*

A maioria dos dogmas está ligada a um pequeno conjunto fortemente conectado de axiomas e pressupostos fundamentais. A partir desse núcleo, cada dogma comporta-se predominantemente como um **nó folha** de baixa profundidade (1 ou 2 passos do núcleo).

### H2 — Floresta Modular de Ramificações Longas
Cada dogma (ou pequena família temática) exige seu próprio conjunto específico de pressuposições, gerando ramificações longas e relativamente independentes, com baixo compartilhamento de premissas entre dogmas distintos.

### H3 — Hierarquia em Camadas (*Nexus Mysteriorum* / *Hierarquia das Verdades*)
Em sintonia com o princípio da *hierarquia das verdades* (Concílio Vaticano II, *Unitatis Redintegratio*, §11), existe um núcleo compartilhado na base, mas com **camadas intermediárias nas quais dogmas fundacionais sustentam dogmas derivados** — por exemplo: *Unidade de Deus / Trindade* -> *Encarnação / Duas Naturezas* -> *Maternidade Divina* -> *Imaculada Conceição*.

---

## 3. Mapeamento Formal do Grafo no Projeto

Representa-se a base como um grafo dirigido $G = (V, E)$, onde uma aresta $u \to v$ significa **"$u$ sustenta, pressupõe ou implica $v$"** (a orientação inversa é equivalente, desde que mantida de forma consistente em todas as métricas).

### Tipos de Nós (`V`)
- `dogma` (`bases/nucleo/magisterio_definicoes.pl`)
- `axioma` (`bases/sustentacao/axiomas.pl`)
- `fundamento` (`bases/sustentacao/fundamentos.pl`)
- `pressuposto_assentimento` (`bases/revelacao/pressupostos.pl`)
- `revelacao_base` (`bases/revelacao/revelacao.pl`)

### Arestas Dirigidas (`E`) e Predicados Correspondentes

| Origem -> Destino | Predicado Prolog | Arquivo | Papel no Grafo |
| :--- | :--- | :--- | :--- |
| `axioma -> axioma` | `implica_em/2` | `bases/sustentacao/axiomas.pl` | Implicações lógicas entre axiomas; já apresenta um embrião de componente fortemente conectado entre `biblia_verdadeira`, `evangelhos_palavra_de_deus` e `jesus_existe`. |
| `axioma/fundamento -> alvo` | `justifica/3` | `bases/sustentacao/axiomas.pl` | Justificativas diretas de axiomas e fundamentos para dogmas ou outros axiomas. |
| `axioma -> fundamento` | `fundamento/6` | `bases/sustentacao/fundamentos.pl` | Liga cada axioma sustentador ao fundamento bíblico correspondente (terceiro argumento). |
| `pressuposto -> dogma` | `pressuposto_essencial/2` | `bases/revelacao/pressupostos.pl` | Condições de inteligibilidade e assentimento associadas ao dogma. |
| `revelacao_base -> dogma` | `dogma_explica_revelacao/4` | `bases/revelacao/revelacao.pl` | Explicitação de verdades reveladas mais elementares (invertendo a leitura do predicado para manter a orientação de sustentação). |
| `dogma -> dogma` | `relacao_dogmatica/6` e `pressupoe_dogma/2` | `bases/nucleo/relacoes_dogmaticas.pl` | Dependências conceituais (`pressupoe_dogma`), iluminações explicativas (`iluminado_por`) e desenvolvimentos (`desenvolvido_em`) entre dogmas, com justificativa, fonte e status de revisão. |

> **Nota epistemológica:** conforme `docs/arquitetura.md`, arestas de `pressuposto_assentimento` e `axioma` modelam inteligibilidade e sustentação interna da base — não implicam que a verdade objetiva do dogma dependa de dedução privada.

---

## 4. Cuidados Metodológicos contra Viés de Modelagem

Há dois fatores na estrutura atual do repositório que podem inflar artificialmente a aparência da **Hipótese 1**:

1. **Viés de esquema (ausência de arestas `dogma -> dogma`):**
   Os predicados atuais conectam apenas `axioma -> axioma`, `axioma/fundamento -> dogma`, `pressuposto -> dogma` e `revelacao -> dogma`. Enquanto não existir um predicado como `pressupoe_dogma/2`, todo dogma terá obrigatoriamente grau de saída `0` (`out_degree = 0`) e será classificado como folha por construção.
2. **Viés de pressupostos universais:**
   Os 6 registros de `pressuposto_assentimento/4` em `bases/revelacao/pressupostos.pl` (`deus_existe`, `jesus_existe`, `revelacao_divina`, `escritura_normativa`, `igreja_guardia_deposito` e `magisterio_autoritativo`) aplicam-se à quase totalidade dos dogmas. Em qualquer análise bruta, eles puxam fortemente o grafo para parecer um bloco único.

### Protocolo de Duas Visões
Toda medição deverá ser executada e comparada em paralelo sobre duas visões do mesmo grafo:

- **Visão A (Grafo Completo):** inclui todos os nós e arestas (pressupostos de assentimento, axiomas, fundamentos, revelações base e dependências entre dogmas).
- **Visão B (Grafo Substantivo Filtrado):** remove nós universais (aqueles que alcançam mais de **85%** dos dogmas modelados), isolando a estrutura lógica *específica* de cada dogma ou tratado.

---

## 5. As 6 Métricas e Critérios Pré-registrados de Decisão

| Métrica | O que calcula | Se **H1 (Núcleo + Folhas)** vencer | Se **H2 (Ramos Longos)** vencer | Se **H3 (Camadas)** vencer |
| :--- | :--- | :--- | :--- | :--- |
| **1. SCCs (Tarjan / Kosaraju)** | Componentes fortemente conectados (ciclos de reforço mútuo entre nós). | 1 SCC principal cujo alcance cobre > 75% dos dogmas. | Quase nenhum SCC de tamanho > 1 (grafo quase acíclico) ou vários SCCs pequenos isolados. | 1 SCC na base + grafo acíclico dirigido (DAG) em camadas acima dele. |
| **2. Profundidade do DAG condensado** | Caminho máximo (caminho crítico) do núcleo ou raízes até cada dogma $d$, após condensar cada SCC em um super-nó. | Mediana 1–2, baixa variância (dogmas colados no núcleo). | Mediana ≥ 4, cauda longa e variância alta. | Camadas bem definidas (níveis 1, 2, 3, 4). |
| **3. Fração de Dogmas-Folha** | Percentual de dogmas com grau de saída `out_degree = 0` (que não sustentam nenhum outro dogma). | Próximo de 90–100%. | Baixo ou médio (cadeias dentro de cada ramo). | Moderado (~50–70%): dogmas fundacionais têm alto `out_degree`. |
| **4. Jaccard entre Ancestrais** | Comparação par a par do conjunto ancestral $A(d)$ de cada dogma (fórmula abaixo) e fração de premissas exclusivas (grau de saída = 1). | Jaccard médio > 0,60 e poucas premissas exclusivas (< 20%). | Jaccard médio < 0,25 e muitas premissas exclusivas. | Alto *dentro* de cada bloco temático e médio *entre* blocos. |
| **5. Ablação / Percolação** | Remoção progressiva dos $k$ nós não-dogmáticos de maior alcance, medindo quantos dogmas perdem sustentação. | Colapso abrupto: remover 3–5 nós derruba > 80% dos dogmas. | Queda lenta e quase linear: cada remoção afeta poucos dogmas. | Queda em degraus (núcleo global + sub-núcleos como Cristologia e Eclesiologia). |
| **6. Modularidade ($Q$)** | Detecção de comunidades (Louvain / Leiden) na projeção dogma–dogma ponderada por ancestrais compartilhados na **Visão B**. | Baixa ($Q < 0{,}20$): um único bloco coeso. | Alta ($Q > 0{,}45$): comunidades separadas por dogma ou tratado. | Intermediária ($0{,}25 \le Q \le 0{,}45$): famílias conectadas por pontes fortes. |

### Índice de Jaccard entre Ancestrais
Para cada par de dogmas $(d_i, d_j)$, seja $A(d)$ o fecho transitivo de todos os nós dos quais existe caminho dirigido até $d$:

$$J(d_i, d_j) = \frac{|A(d_i) \cap A(d_j)|}{|A(d_i) \cup A(d_j)|}$$

Além da média global, recomenda-se gerar a **matriz de calor (heatmap) $N \times N$ de Jaccard** (até $44 \times 44$):
- **Um único bloco homogêneo** sugere **H1**.
- **Quadrados isolados na diagonal** sugerem **H2**.
- **Blocos aninhados e pontes fora da diagonal** sugerem **H3**.

---

## 6. Marcos de Medição (Evolução Longitudinal)

Em vez de aguardar o encerramento completo da base, as métricas deverão ser recalculadas em marcos de cobertura por meio de um script de análise estática dedicado (planejado como `scripts/analisar_topologia.py`, lendo diretamente `bases/` e/ou `data/proofs/`):

- [ ] **Marco 0 — Baseline atual:** fotografar o estado inicial (pilotos `trindade` e `maternidade_divina` + axiomas e fundamentos existentes em `bases/`).
- [ ] **Marco 1 — 10 dogmas modelados:** primeira checagem real com múltiplos tratados representados (verificar necessidade de `pressupoe_dogma/2`).
- [ ] **Marco 2 — 22 dogmas modelados (50%):** avaliar estabilidade de SCCs, profundidade e curva de percolação.
- [ ] **Marco 3 — 44 dogmas modelados (100%):** medição conclusiva nas Visões A e B, geração da matriz de Jaccard $44 \times 44$ e confronto formal com os critérios da Seção 5.

Antes de passar do Marco 0 ao Marco 1, convém decidir e documentar em `docs/arquitetura.md` a convenção exata para relações `dogma -> dogma` (`pressupoe_dogma/2` ou equivalente).
