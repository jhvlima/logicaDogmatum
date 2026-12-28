# Editor local de conteúdo

Na raiz do projeto, execute com Python 3.10 ou mais recente:

```bash
npm run dev
```

O comando funciona em Linux, macOS e Windows: ele encontra o Python instalado (`python3`, `python` ou `py`) e liga a saída em UTF-8. Sem o npm, chame o servidor direto com `python3 tools/editor_local/servidor.py` (no Windows, `python` ou `py` no lugar de `python3`).

Abra **http://127.0.0.1:8765/editor/**. Para escolher outra porta, chame o servidor direto e acrescente `--port 8766`. Encerre com Ctrl+C no terminal. O editor usa a biblioteca padrão do Python; a aba **Modelagem Prolog** e a regeneração de provas também precisam do SWI-Prolog já utilizado pelo projeto.

## 1. Conteúdo do site

Escolha um dogma ou clique em **Novo dogma**. Edite título, categoria, apresentação, citação de abertura, explicações, fontes e notas sobre heresias. Os textos são simples, com quebras de linha; HTML não é interpretado.

Clique em **Salvar conteúdo** e abra/recarregue a prévia. A fonte desses dados é `data/conteudo.json`, consumida pela página inicial e pelo dossiê em `prova.html`. Links das fontes aceitam HTTP e HTTPS. Informe autor, edição e localizador na referência; a ferramenta não concede direitos de reprodução de textos de terceiros.

## 2. Modelagem Prolog (estruturada por dogma)

A aba **Modelagem Prolog** lê e edita em formulário os 7 arquivos de modelagem por dogma em `bases/`:

- `bases/nucleo/magisterio_definicoes.pl` (`dogma/2`, `significado/2`)
- `bases/nucleo/definicoes_dogmaticas.pl` (`definicao_dogmatica/5`)
- `bases/nucleo/fontes_magisteriais.pl` (`fonte_magisterial/6`, `dogma_fonte/4`, `citacao_fonte/3`, `status_revisao/2`)
- `bases/revelacao/pressupostos.pl` (`pressuposto_assentimento/4`, `pressuposto_essencial/2`)
- `bases/revelacao/revelacao.pl` (`revelacao_base/3`, `dogma_explica_revelacao/4`)
- `bases/sustentacao/magisterio_suportes.pl` (`suporte/2`, `fundamento_axiomatico/2`, `suporte_documento/2`, `concilio/2`)
- `bases/debate/objecoes.pl` (`objecao/3`, `tipo_heresia/3`, `suporte_argumento/2`, `resolucao/2`)

Ao escolher um dogma (com busca e filtro por veredito), você navega pelas 6 partes do modelo: **Identidade & Definição**, **Fontes magisteriais**, **Pressupostos**, **Revelações base**, **Sustentações** e **Objeções & Heresias**. O cabeçalho exibe em tempo real o cálculo do veredito de modelagem (`definicao_magisterial_resistente`, `definicao_magisterial_presente`, `incompleto`, `nao_modelado` ou `conflito_nos_dados`) e eventuais pendências de aprovação ou resolução.

- **Salvamento seletivo:** ao clicar em **Salvar modelagem Prolog**, apenas os arquivos `.pl` cujos dados realmente mudaram são verificados sintaticamente com `swipl` (sem executar diretivas) e gravados no disco.
- **Regenerar provas com Prolog:** executa `scripts/export_proofs.pl` numa cópia temporária das bases e do motor e, somente após uma execução sem erros, atualiza os JSONs em `data/proofs/`.

## 3. Referências dos livros

A aba **Referências dos livros** edita `docs/referencias_dogmas/catalogo.json` em formulário estruturado por dogma: proposição estudada, contexto/limite e lista de passagens dos livros locais.

- Ao escolher uma obra em PDF (`ott` ou `denzinger`), o formulário exibe os campos de página no PDF e número DS; ao escolher um texto Markdown local, oferece sugestões de cabeçalhos exatos extraídos dos arquivos de `books/`.
- **Salvar catálogo** valida a estrutura e os tipos antes de gravar `catalogo.json`.
- **Regenerar fichas dos livros** executa `scripts/organizar_referencias_livros.py`, validando localizadores e PDFs (requer os materiais locais e `pdftotext`) antes de gerar os Markdown em `docs/referencias_dogmas/`.

## 4. O que fica fora do editor

O editor cobre só o que tem formulário. Os arquivos auxiliares das bases (`axiomas.pl`, `fundamentos.pl`, `escrituras.pl`, `hipoteses.pl`, `load.pl`) e o motor (`motor/*.pl`) são editados direto na IDE. Depois de alterá-los, use **Regenerar provas com Prolog** na aba Modelagem Prolog (ou `swipl -s scripts/export_proofs.pl`) para atualizar o site.

## Arquivos, histórico e segurança

| Fonte editável | Resultado |
| --- | --- |
| `data/conteudo.json` | Apresentação, explicações e fontes no site, sem executar Prolog |
| Os 7 arquivos `.pl` da aba Modelagem Prolog | Modelagem lógica; regenerar `data/proofs/*.json` após editar |
| `docs/referencias_dogmas/catalogo.json` | Fichas Markdown; regenerar após editar |

Os JSONs em `data/proofs/` são gerados e não são editados pela interface. Antes de sobrescrever qualquer arquivo, o editor guarda a versão anterior em `.editor-local/backups/`, ignorada pelo Git. Se outro programa modificar o arquivo desde sua abertura, o salvamento será recusado; preserve sua edição e recarregue antes de tentar novamente.

O servidor escuta apenas em `127.0.0.1`, exige um token de sessão nas operações de escrita e não disponibiliza PDFs, backups ou `.git` na prévia. O código do editor pode ficar versionado: o GitHub Pages não executa o servidor Python.

Depois de conferir o resultado, revise `git diff` e faça seus commits normalmente.

## Verificação

```bash
npm test
```

Ou uma parte de cada vez:

```bash
npm run test:editor   # editor local (Python); os testes que usam o Prolog são pulados se o swipl não estiver instalado
npm run test:prolog   # traçador e terminal web (SWI-Prolog)
npm run test:refs     # fichas dos livros (requer os PDFs locais e o pdftotext)
```

Esses comandos passam por `scripts/executar.js`, que localiza o Python e o SWI-Prolog em qualquer sistema. Se o programa não estiver no PATH, defina `PYTHON` ou `SWIPL` com o caminho do executável.

No Windows, instale o SWI-Prolog marcando a opção de adicionar ao PATH: a aba **Modelagem Prolog**, a verificação de sintaxe e a regeneração de provas chamam o comando `swipl`. Sem ele, o editor avisa na própria tela e as demais abas continuam funcionando.
