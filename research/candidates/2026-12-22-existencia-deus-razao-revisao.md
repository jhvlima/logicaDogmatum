# Relatório de Pesquisa: A Existência de Deus (conhecível pela razão)

## Entrada do Autor

- **Dogma:** `existencia_deus_razao` — *A Existência de Deus (conhecível pela razão)*
- **Por que foi escolhido:** 1º dogma na ordem canônica de `bases/nucleo/magisterio_definicoes.pl` ainda sem fonte magisterial aprovada (`trindade` e `maternidade_divina` já possuem definição e fonte aprovadas em `bases/nucleo/fontes_magisteriais.pl`).
- **Considerações pessoais:** revisão de candidatos via API do Magisterium antes de qualquer promoção manual ao Prolog.

## Foco do Dia

Objetivo principal: confirmar a definição magisterial solene e selecionar fontes públicas verificáveis (Catecismo, Concílio Vaticano I, *Fides et Ratio* e *Sacrorum antistitum*) para revisão manual.

## Consultas Executadas

1. `existence of God known with certainty by natural light of human reason Vatican I Dei Filius`
2. `Catechism of the Catholic Church 31 36 natural reason existence of God created things`
3. `Fides et Ratio John Paul II natural reason knowledge of God Romans 1:20`
4. `Oath Against Modernism Pius X existence of God demonstrated by natural reason`
5. Síntese citada via Chat API (`--chat`, modelo `magisterium-1`)

- **Orçamento gasto hoje:** `5/50` requests (`.magisterium_ledger.json`)
- **Artefatos brutos:**
  - `research/candidates/2026-12-22-existencia-deus-razao-20261222-004653.json`
  - `research/candidates/2026-12-22-existencia-deus-razao-20261222-004653.md`

---

## Candidatos de Fonte Avaliados

| Avaliação | Documento / Referência | Autor / Ano | URL retornada | Justificativa objetiva |
| --- | --- | --- | --- | --- |
| **`forte`** | **Concílio Vaticano I — *Dei Filius*, Cap. II (*De Revelatione*)** (e Cânon II.1, DH 3004 / 3026) | Concílio Vaticano I (1870) | [Magisterium (cap. 2)](https://www.magisterium.com/docs/e1a07ee5-0122-4396-a9db-862ea3b90918/ref/2) · [Denzinger 3004](https://www.magisterium.com/docs/17f50f07-de81-4bf5-997c-f41ee830c033/ref/3004) · [Denzinger 3026](https://www.magisterium.com/docs/17f50f07-de81-4bf5-997c-f41ee830c033/ref/3026) · [Vatican.va (EN)](https://www.vatican.va/archive/hist_councils/i-vatican-council/documents/vat-i_const_18700424_dei-filius_en.html) | **Definição conciliar solene** (*de fide*) que sustenta diretamente o dogma, apoiada em Rm 1,20 e acompanhada de cânon condenatório (DH 3026). |
| **`forte`** | **Catecismo da Igreja Católica, § 36** *(reafirma *Dei Filius* 2 e *Dei Verbum* 6)* | Igreja Católica (1992) | [Magisterium (§ 36)](https://www.magisterium.com/docs/0583c069-d4bf-42dd-97de-c19f0b80150f/ref/para-36) · [Vatican.va (EN § 36)](https://www.vatican.va/archive/ENG0015/__P9.HTM) | Fonte magisterial oficial e didática; cita literalmente *Dei Filius* 2 (DS 3004; cf. 3026) e liga a capacidade racional à criação à imagem de Deus (Gn 1,27). |
| **`forte`** | **Catecismo da Igreja Católica, § 31** *(as "vias" de acesso a Deus)* | Igreja Católica (1992) | [Magisterium (§ 31)](https://www.magisterium.com/docs/0583c069-d4bf-42dd-97de-c19f0b80150f/ref/31) · [Vatican.va (EN § 31)](https://www.vatican.va/archive/ENG0015/__P8.HTM) | Esclarece o sentido lógico de "prova" na teologia natural: argumentos convergentes e convincentes que permitem alcançar certeza, distintos das provas das ciências naturais. |
| **`forte`** | **São Pio X — *Sacrorum antistitum* (Juramento Antimodernista), DH 3538** | Papa São Pio X (1910) | [Denzinger 3538](https://www.magisterium.com/docs/17f50f07-de81-4bf5-997c-f41ee830c033/ref/3538) · [Texto latino (`IVRISIVRANDI FORMVLA`)](https://www.magisterium.com/docs/a757cd04-57df-4ac6-997c-e7121e7be9cb/ref/page15) | Documento pontifício direto que explicita a demonstrabilidade (*demonstrari etiam posse*) de Deus como **causa pelos efeitos**. *(Nota de revisão: o endpoint Chat foi conservador e não citou o texto, mas o Search localizou tanto DH 3538 quanto o texto latino; conferir redação no original antes de promover.)* |
| **`util`** | **São João Paulo II — *Fides et Ratio*, §§ 8, 19 e 22** *(cf. § 67)* | Papa João Paulo II (1998) | [§ 8](https://www.magisterium.com/docs/06811b47-ea16-42d9-a748-524adbab66da/ref/8) · [§ 19](https://www.magisterium.com/docs/06811b47-ea16-42d9-a748-524adbab66da/ref/19) · [§ 22](https://www.magisterium.com/docs/06811b47-ea16-42d9-a748-524adbab66da/ref/22) · [Vatican.va (EN)](https://www.vatican.va/content/john-paul-ii/en/encyclicals/documents/hf_jp-ii_enc_14091998_fides-et-ratio.html) | Encíclica central para a filosofia do projeto; aprofunda Sb 13,5 (§ 19) e Rm 1,20 (§ 22), explicando a passagem do sensível ao Criador e o impedimento imposto pelo pecado. |
| **`util`** | **Compêndio do Catecismo da Igreja Católica, n. 3** | Igreja Católica / Bento XVI (2005) | [Magisterium (n. 3)](https://www.magisterium.com/docs/c6c4d3fe-2afe-4d7d-91b6-672dac04569c/ref/3) | Síntese oficial muito concisa em formato pergunta-resposta sobre conhecer Deus com certeza apenas pela luz da razão humana. |
| **`util`** | **Catecismo da Igreja Católica, § 286** | Igreja Católica (1992) | [Magisterium (§ 286)](https://www.magisterium.com/docs/0583c069-d4bf-42dd-97de-c19f0b80150f/ref/para-286) | Complemento valioso sobre o limite prático: embora possível à razão, esse conhecimento é frequentemente obscurecido pelo erro, por isso a fé confirma e ilumina a razão. |
| **`util`** | **São Pio X — *Pascendi dominici gregis*, § 6 (DH 3475)** | Papa São Pio X (1907) | [Magisterium (§ 6)](https://www.magisterium.com/docs/294d715e-0a33-4008-b77f-6aad96d79cac/ref/6) · [Denzinger 3475](https://www.magisterium.com/docs/17f50f07-de81-4bf5-997c-f41ee830c033/ref/3475) | Útil para modelar **objeções** (agnosticismo modernista que restringe a razão aos fenômenos). |
| **`util`** | **Pio IX — *Gravissimas inter* (DH 2855)** | Pio IX (1862) | [Denzinger 2855](https://www.magisterium.com/docs/17f50f07-de81-4bf5-997c-f41ee830c033/ref/2855) | Antecedente magisterial pré-Vaticano I que distingue a existência de Deus (acessível à razão) dos mistérios sobrenaturais (só pela Revelação). |
| **`util`** | **Audiências Gerais de 20/03/1985 e 31/07/1985** | Papa João Paulo II (1985) | [20/03/1985](https://www.magisterium.com/docs/6eb1cb5e-fbb7-4533-adc6-486ae841f051/ref/page1) · [31/07/1985](https://www.magisterium.com/docs/e7a568f6-5559-4da7-b26d-17cec6ad3eba/ref/page1) | Boas catequeses de apoio sobre Sb 13,1-9 e Rm 1,19-20 (em italiano); não são definição primária. |
| **`fraca`** | **Verbetes *Agnosticism*, *The Existence of God*, *Certitude*, *Theodicy*** | Sem autor explícito no JSON *(estilo Enciclopédia Católica)* | [Agnosticism](https://www.magisterium.com/docs/f2c979a8-871d-4f46-a059-320d3b837a76/ref/Agnosticism) | Úteis apenas como comentário secundário para entender o debate histórico (agnosticismo / tradicionalismo extremo); **não** têm autoridade magisterial nem devem ir para `fontes_magisteriais.pl`. |
| **`descartar`** | **Catecismo da Igreja Católica, §§ 1147, 2566** e **Catecismo Ucraniano, n. 21** | Diversos | — | Falam genericamente de criação, oração ou cosmologia sacramental, sem tratar diretamente da tese dogmática da cognoscibilidade certa de Deus pela razão natural. |

### Citações curtas verificadas no retorno da API

- ***Dei Filius*, Cap. II (1870, latim):** `"Deum, rerum omnium principium et finem, naturali humanae rationis lumine e rebus creatis certo cognosci posse"`
- **Denzinger 3026 / *Dei Filius*, Cânon II.1 (1870):** `"If anyone shall have said that the one true God, our Creator and our Lord, cannot be known with certitude by those things which have been made, by the natural light of human reason: let him be anathema"`
- **CCC § 36 (1992):** `"Our holy mother, the Church, holds and teaches that God, the first principle and last end of all things, can be known with certainty from the created world by the natural light of human reason."`
- **CCC § 31 (1992):** `"'converging and convincing arguments', which allow us to attain certainty about the truth."`
- **DH 3538 (*Sacrorum antistitum*, 1910):** `"Deum, rerum omnium principium et finem, naturali rationis lumine per ea quae facta sunt, hoc est per visibilia creationis opera, tamquam causam per effectus, certo cognosci, adeoque demonstrari etiam posse"` *(corrigir o typo OCR `"demon strafed"` do trecho em inglês ao consultar o original).*

---

## Síntese de Estudo

1. **Núcleo do dogma:** a definição do Concílio Vaticano I (*Dei Filius*, cap. II e cânon II.1, DH 3004/3026) afirma a **capacidade objetiva ("física")** da razão natural de conhecer **com certeza** a existência de Deus como princípio e fim de todas as coisas, a partir das coisas criadas (Rm 1,20; Sb 13,1-9).
2. **O que o dogma *não* afirma:** não afirma que a razão sozinha compreenda exaustivamente Deus ou alcance os mistérios sobrenaturais (como a Trindade), nem ignora a dificuldade prática causada pelo pecado (cf. CCC § 286 e *Fides et Ratio* § 19).
3. **Distinção lógica importante para o `dogmasLogica`:** vale separar claramente `existencia_deus_razao` (tese de cognoscibilidade racional natural, *Dei Filius* cap. II / cân. II.1) de `existencia_deus_fe` (acolhida da mesma verdade por fé sobrenatural / Revelação).
4. **Nota sobre URLs em português:** as URLs oficiais do `vatican.va` retornadas pelo Chat estão em inglês; se quiser manter consistência com `trindade` e `maternidade_divina` em `fontes_magisteriais.pl`, vale conferir o link correspondente em português (`cathechism_po` / `fides-et-ratio` PT) antes de aprovar.

---

## Rascunho Prolog Não Aprovado

```prolog
% RASCUNHO NAO APROVADO: promover para bases/nucleo/ somente apos revisao humana.

fonte_magisterial(
    mag_existencia_deus_razao_vaticano1_3004,
    'Concilio Vaticano I - Constituicao Dogmatica Dei Filius, Cap. II (DH 3004)',
    'Concilio Vaticano I',
    '1870',
    'Dei Filius, cap. II (DH 3004 / cf. DH 3026)',
    'https://www.vatican.va/archive/hist_councils/i-vatican-council/documents/vat-i_const_18700424_dei-filius_en.html'
).

dogma_fonte(
    existencia_deus_razao,
    mag_existencia_deus_razao_vaticano1_3004,
    definicao,
    'Definicao conciliar solene sobre o conhecimento certo de Deus pela luz natural da razao.'
).

citacao_fonte(
    mag_existencia_deus_razao_vaticano1_3004,
    'Dei Filius, cap. II (DH 3004)',
    'Deus, principio e fim de todas as coisas, pode ser conhecido com certeza pela luz natural da razao humana a partir das coisas criadas.'
).

% status_revisao(mag_existencia_deus_razao_vaticano1_3004, aprovado_manual). % descomentar somente apos aprovacao.

fonte_magisterial(
    mag_existencia_deus_razao_catecismo_36,
    'Catecismo da Igreja Catolica',
    'Igreja Catolica',
    '1992',
    '36',
    'https://www.vatican.va/archive/ENG0015/__P9.HTM'
).

dogma_fonte(
    existencia_deus_razao,
    mag_existencia_deus_razao_catecismo_36,
    apoio,
    'Reafirmacao catequetica de Dei Filius 2 (DS 3004; cf. 3026) e Dei Verbum 6.'
).

citacao_fonte(
    mag_existencia_deus_razao_catecismo_36,
    '36',
    'A Igreja sustenta e ensina que Deus, principio e fim de todas as coisas, pode ser conhecido com certeza a partir do mundo criado pela luz natural da razao humana.'
).

% status_revisao(mag_existencia_deus_razao_catecismo_36, aprovado_manual). % descomentar somente apos aprovacao.

% RASCUNHO de definicao_dogmatica/5 (bases/nucleo/definicoes_dogmaticas.pl):
% definicao_dogmatica(
%     existencia_deus_razao,
%     'Deus, principio e fim de todas as coisas, pode ser conhecido com certeza a partir das coisas criadas pela luz natural da razao humana.',
%     mag_existencia_deus_razao_vaticano1_3004,
%     definicao_solene,
%     'Doutrina ancorada em Rm 1,20 e Sb 13,1-9 e definida solenemente no Concilio Vaticano I (Dei Filius, cap. II; can. II.1).'
% ).
```

---

## Checklist de Revisão Humana

- [ ] A fonte é oficial ou suficientemente confiável?
- [ ] A referência (`Dei Filius` cap. II / cân. II.1, DH 3004 / 3026, CCC §§ 31 / 36, DH 3538) foi conferida no documento público?
- [ ] Decidir se a URL oficial será em **português** (`vatican.va/..._po.html`) ou **inglês/latim** (como retornado pela API).
- [ ] A citação curta está fiel ao documento original (sem extrapolação)?
- [ ] A fonte sustenta diretamente o dogma `existencia_deus_razao` (distinguindo-o de `existencia_deus_fe`)?
- [ ] Aprovar manualmente quais fontes entram em `bases/nucleo/fontes_magisteriais.pl` e se o grau em `definicao_dogmatica/5` será `definicao_solene`.
- [ ] Após promoção, rodar `npm test` e `swipl -s scripts/export_proofs.pl`.
