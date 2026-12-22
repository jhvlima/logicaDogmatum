# DESIGN.md — Códice Editorial & Laboratório Lógico

Sistema visual de **Dogmas da Lógica (*Fides et Ratio Computatrum*)**, orientado pelos princípios editoriais e regras anti-slop do **Impeccable** (inspiração em *Oxford University Press*, *Stripe Press*, *Tufte CSS* e manuscritos rubricados).

## 1. Direção Estética

- **Superfície:** Papel arquivístico fosco com o padrão sacro delicado do site original (`assets/sacred_pattern_bg.png` — cruzes, cálice, Chi-Rho e pomba) sob véu translúcido (`0.72–0.74` em `body`, `0.78–0.80` em `.sacred-band`, `background-attachment: fixed`) nas faixas externas claras, contrastado com folhas sólidas opacas (`.bg-sheet`, `.callout-*`, `.focal-abbey`, `<header>`, `<dialog>`) para preservar leitura nítida e sem vidro translúcido (`backdrop-filter`).
- **Estrutura:** Filetes finos de `1px` (horizontais e verticais), espaço negativo generoso, numeração rubricada (`I · II · III · IV`, `01–04`) e marginalia lateral na Sala de Leitura — evitando caixas arredondadas aninhadas (*cards-in-cards*).
- **Contraste de ritmo:** Papel claro dominante contrastado por **uma única faixa escura autoral** (`#131e19`) dedicada ao Laboratório Interativo Prolog.

## 2. Tokens de Cor

| Token | Hex | Função | Contraste aprox. |
| --- | --- | --- | --- |
| `--paper` | `#f6f2e9` | Fundo principal e barra superior | — |
| `--paper-alt` | `#ece5d5` | Faixas alternadas e colofão | — |
| `--sheet` | `#fbf9f4` | Folha de leitura (Sala de Leitura / modal) | — |
| `--ink` | `#17201c` | Texto principal e títulos | > 14:1 sobre `--paper` |
| `--ink-muted` | `#45524c` | Metadados, legendas e texto secundário | > 7:1 sobre `--paper` |
| `--abbey` | `#1e3a2f` | Ações primárias e links principais | > 10:1 com `--sheet` |
| `--abbey-dark` | `#132820` | Estado hover de ações primárias | > 12:1 com `--sheet` |
| `--rubric` | `#8f3a2b` | Numerais, itálicos de destaque e sublinhado ativo | > 5.8:1 sobre `--paper` |
| `--rule` | `#cfc5b0` | Filetes estruturais de `1px` | Decorativo |
| `--studio` | `#131e19` | Fundo da faixa do Laboratório Prolog | — |
| `--studio-ink` | `#f0ece1` | Texto principal no Laboratório Prolog | > 13:1 sobre `--studio` |
| `--studio-muted` | `#b8c4bc` | Texto auxiliar no Laboratório Prolog | > 8.5:1 sobre `--studio` |
| `--studio-code` | `#9fe6c3` | Código Prolog no Laboratório | > 11:1 sobre `--studio` |

## 3. Tipografia

| Papel | Família | Fallback | Uso e Escala |
| --- | --- | --- | --- |
| Display / Títulos | `Cormorant Garamond` | `Georgia, 'Times New Roman', serif` | H1 monumental (`clamp(2.75rem, 5.8vw, 4.9rem)`, `line-height: 1.05`, `letter-spacing: -0.025em`), H2 (`2.25rem–3rem`), títulos de dogmas e numerais |
| Leitura / Corpo | `Newsreader` | `Georgia, 'Times New Roman', serif` | Parágrafos editoriais, definições dogmáticas e citações (`62ch–68ch` de medida máxima) |
| UI / Rótulos | `Plus Jakarta Sans` | `system-ui, -apple-system, sans-serif` | Navegação, botões, formulários e rótulos curtos |
| Código / Referências | `IBM Plex Mono` | `ui-monospace, 'Cascadia Mono', monospace` | Código Prolog, consultas, índices (`CIC`, `DH`, `§ 66`) e tags |

## 4. Regras de Composição (Anti-Slop)

1. **Sem `gradient-text`:** títulos usam cor sólida de alto contraste, com ênfase por itálico clássico e rubrica (`--rubric`).
2. **Sem `side-tab`:** evitar bordas grossas laterais (`>= 2px`) em citações ou alertas; usar filetes horizontais de `1px` e marcadores marginais.
3. **Sem `glassmorphism` em superfícies:** header, faixas e modal usam cores sólidas opacas.
4. **Sem `cards-in-cards`:** preferir listas indexadas com divisores `1px` e margens amplas.
5. **Acessibilidade tátil e foco:** controles interativos com altura mínima de `44px` e estado `:focus-visible` nítido em `--rubric`.
6. **Medida de leitura:** textos contínuos restritos a `62–68ch` (`max-w-[62ch]` a `max-w-[68ch]`).
7. **Zero emojis:** nenhuma figura emoji ou pictograma unicode em títulos, selos, botões ou texto corrido — usar apenas SVGs geométricos minimalistas (`stroke-width="1.5"`).

## 5. Destaques Litúrgicos e Hierarquia Cromática

Para evitar páginas monocromáticas ou neutras demais, os trechos de maior peso doutrinário e visual recebem âncoras cromáticas contidas:

| Token / Classe | Uso |
| --- | --- |
| `--gold` (`#b88b35`), `--gold-wash` (`#f5edd9`) | Grifo editorial (`.key-highlight`) e caixas de **Definição Dogmática** (`.callout-gold`) |
| `--rubric-wash` (`#f3e4de`) + `--rubric` | Princípio patrístico, regra de ouro (`Curadoria humana`) e categorias Cristológicas/Humanas (`.callout-rubric`, `.badge-rubric`) |
| `--abbey-wash` (`#e4ede8`) + `--abbey` | Núcleo doutrinário (`Definição magisterial`), vereditos aprovados e categorias Teológicas/Criação (`.callout-abbey`, `.badge-abbey`) |
| `--marian` (`#23435c`), `--marian-wash` (`#e5ecf2`) | Categorias Marianas e Eclesiais (`.badge-marian`) |
| `.focal-abbey` / `.epigraph-panel` | Faixas focais de fundo verde-abadia com texto marfim e destaques em ouro claro (`#e8c982` / `#f0d796`) |
