# Editor local de conteúdo

Na raiz do projeto, execute com Python 3.10 ou mais recente:

```bash
python3 tools/editor_local/servidor.py
```

Abra **http://127.0.0.1:8765/editor/**. Para escolher outra porta, acrescente `--port 8766`. Encerre com Ctrl+C no terminal. O editor usa a biblioteca padrão do Python; a aba **Modelagem Prolog** e a regeneração de provas também precisam do SWI-Prolog já utilizado pelo projeto.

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

## 4. Código bruto

A aba **Código bruto** mantém a edição textual direta para arquivos auxiliares não cobertos pelo formulário por dogma (`axiomas.pl`, `fundamentos.pl`, `escrituras.pl`, `hipoteses.pl`) ou para inspeção direta dos JSONs e `.pl`. Salvar um arquivo `.pl` valida a sintaxe dos termos com `swipl` sem executar diretivas.

## Arquivos, histórico e segurança

| Fonte editável | Resultado |
| --- | --- |
| `data/conteudo.json` | Apresentação, explicações e fontes no site, sem executar Prolog |
| `bases/**/*.pl` | Modelagem lógica; regenerar `data/proofs/*.json` após editar |
| `docs/referencias_dogmas/catalogo.json` | Fichas Markdown; regenerar após editar |

Os JSONs em `data/proofs/` são gerados e não são editados pela interface. Antes de sobrescrever qualquer arquivo, o editor guarda a versão anterior em `.editor-local/backups/`, ignorada pelo Git. Se outro programa modificar o arquivo desde sua abertura, o salvamento será recusado; preserve sua edição e recarregue antes de tentar novamente.

O servidor escuta apenas em `127.0.0.1`, exige um token de sessão nas operações de escrita e não disponibiliza PDFs, backups ou `.git` na prévia. O código do editor pode ficar versionado: o GitHub Pages não executa o servidor Python.

Depois de conferir o resultado, revise `git diff` e faça seus commits normalmente.

## Verificação

```bash
python3 -m unittest discover -s tests -p 'test_editor_local.py' -v
LC_ALL=C.UTF-8 swipl -q -s tests/tracador_tests.pl
python3 scripts/organizar_referencias_livros.py --check
```
