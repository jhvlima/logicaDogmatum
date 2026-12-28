#!/usr/bin/env python3
"""Renderiza e verifica as fichas de estudo curadas em catalogo.json.

Não extrai doutrina automaticamente, não altera Prolog e não promove fontes.
Requer pdftotext para conferir os localizadores nas páginas físicas dos PDFs.
"""

import argparse
import hashlib
import json
import re
import subprocess
from collections import Counter
from pathlib import Path
from urllib.parse import quote, unquote

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/referencias_dogmas'
TYPES = {
    'afirmacao_explicita': 'Afirmação explícita no texto',
    'explicacao_complementar': 'Explicação complementar',
    'resumo_local': 'Resumo editorial local',
    'excerto_local': 'Excerto local a conferir no documento',
    'leitura_indicada': 'Leitura indicada pela bibliografia, obra não anexada',
}


def norm(text):
    return re.sub(r'\s+', ' ', text.replace('\xad', '')).casefold()


def slug(heading):
    return re.sub(r'[^\w\- ]', '', heading.lower()).replace(' ', '-')


def headings(path):
    return re.findall(r'^#{1,6}\s+(.+?)\s*$', path.read_text(encoding='utf-8'), re.M)


def plain_heading(heading):
    return re.sub(r'[*`]', '', heading)


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load_and_verify(data):
    canonical = re.findall(r"^dogma\((\w+),", (ROOT / 'bases/nucleo/magisterio_definicoes.pl').read_text(encoding='utf-8'), re.M)
    ids = [d['id'] for d in data['dogmas']]
    if len(ids) != len(set(ids)) or set(ids) != set(canonical):
        raise ValueError('O catálogo deve cobrir exatamente os dogmas cadastrados, sem duplicatas.')
    pages = {}
    manifest = {}
    for key, source in data['fontes'].items():
        path = ROOT / source['arquivo']
        record = {'arquivo': source['arquivo'], 'sha256': sha256(path)}
        if path.suffix == '.pdf':
            raw = subprocess.run(['pdftotext', '-layout', str(path), '-'], check=True, capture_output=True).stdout.decode('utf-8')
            chunks = raw.split('\f')
            if chunks[-1].strip():
                raise ValueError(f'Extração sem terminador de página em {path.name}')
            pages[key] = chunks[:-1]
            if len(pages[key]) != source['paginas']:
                raise ValueError(f'Contagem de páginas mudou em {path.name}')
            record.update(paginas_pdf=len(pages[key]),
                          paginas_com_texto=sum(bool(p.strip()) for p in pages[key]),
                          caracteres_extraidos=sum(len(p) for p in pages[key]))
        else:
            record['linhas'] = len(path.read_text(encoding='utf-8').splitlines())
        manifest[key] = record
    for dogma in data['dogmas']:
        if not {'ott', 'denzinger'} <= {r['fonte'] for r in dogma['referencias'] if r['tipo'] == 'afirmacao_explicita'}:
            raise ValueError(f'Falta referência direta em {dogma["id"]}')
        for ref in dogma['referencias']:
            if ref['tipo'] not in TYPES:
                raise ValueError(f'Tipo de referência desconhecido: {ref["tipo"]}')
            source = data['fontes'][ref['fonte']]
            if 'pagina_pdf' in ref:
                start = ref['pagina_pdf']
                end = ref.get('pagina_final_pdf', start)
                if not 1 <= start <= end <= len(pages[ref['fonte']]):
                    raise ValueError(f'Página inválida em {dogma["id"]}')
                text = ' '.join(pages[ref['fonte']][start - 1:end])
            else:
                path = ROOT / source['arquivo']
                text = path.read_text(encoding='utf-8')
                if ref['cabecalho'] not in headings(path):
                    raise ValueError(f'Cabeçalho ausente em {dogma["id"]}: {ref["cabecalho"]}')
            if norm(ref['localizador']) not in norm(text):
                raise ValueError(f'Localizador ausente em {dogma["id"]}: {ref["localizador"]}')
    for key in manifest:
        manifest[key]['paginas_referenciadas'] = sorted({
            page for d in data['dogmas'] for r in d['referencias'] if r['fonte'] == key and 'pagina_pdf' in r
            for page in range(r['pagina_pdf'], r.get('pagina_final_pdf', r['pagina_pdf']) + 1)
        })
    return manifest


def links(ref, source):
    path = source['arquivo']
    if 'pagina_pdf' in ref:
        start = ref['pagina_pdf']
        end = ref.get('pagina_final_pdf', start)
        md = f'[Abrir PDF na página {start}](../../{path}#page={start})'
        if end != start:
            md += f' · [Fim da passagem na página {end}](../../{path}#page={end})'
        wiki = f'[[{path}#page={start}|Abrir na página {start} no Obsidian]]'
    else:
        md = f'[Abrir a seção no texto](../../{path}#{quote(slug(ref["cabecalho"]))})'
        wiki = f'[[{path[:-3]}#{plain_heading(ref["cabecalho"])}|Abrir a seção no Obsidian]]'
    return md + '\n\n' + wiki


RELATED = {
    'trindade': ['unidade_deus', 'jesus_deus_essencia', 'filho_natural'],
    'unidade_deus': ['trindade', 'deus_eterno'],
    'existencia_deus_razao': ['existencia_deus_fe', 'criacao_ex_nihilo'],
    'existencia_deus_fe': ['existencia_deus_razao', 'trindade'],
    'criacao_ex_nihilo': ['mundo_inicio_tempo', 'conservacao_existencia'],
    'mundo_inicio_tempo': ['criacao_ex_nihilo', 'deus_eterno'],
    'conservacao_existencia': ['criacao_ex_nihilo', 'existencia_deus_razao'],
    'maternidade_divina': ['duas_naturezas', 'filho_natural', 'jesus_deus_essencia'],
    'duas_naturezas': ['vontade_propria', 'maternidade_divina', 'filho_natural'],
    'vontade_propria': ['duas_naturezas', 'sacrificio_cruz'],
    'filho_natural': ['jesus_deus_essencia', 'maternidade_divina'],
    'sacrificio_cruz': ['redencao', 'eucaristia_sacramento'],
    'redencao': ['sacrificio_cruz', 'homem_nao_se_redime', 'pecado_original'],
    'pecado_original': ['morte_pecado', 'homem_nao_se_redime', 'imaculada_conceicao'],
    'imaculada_conceicao': ['pecado_original', 'redencao', 'assuncao_maria'],
    'infalibilidade_papa': ['jurisdicao_papa', 'infalibilidade_igreja', 'primado_pedro'],
    'jurisdicao_papa': ['primado_pedro', 'infalibilidade_papa'],
    'primado_pedro': ['jurisdicao_papa', 'fundacao_igreja'],
    'poder_perdoar_pecados': ['confissao_necessaria', 'batismo_sacramento'],
    'confissao_necessaria': ['poder_perdoar_pecados', 'batismo_sacramento'],
    'eucaristia_sacramento': ['presenca_real', 'sacrificio_cruz'],
    'presenca_real': ['eucaristia_sacramento', 'sacrificio_cruz'],
    'ceu_justos': ['purgatorio_existencia', 'ressurreicao_mortos', 'juizo_universal'],
    'purgatorio_existencia': ['ceu_justos', 'confissao_necessaria'],
    'inferno_eterno': ['juizo_universal', 'ceu_justos'],
    'volta_cristo': ['ressurreicao_mortos', 'juizo_universal'],
    'ressurreicao_mortos': ['ressurreicao', 'corpo_e_alma', 'juizo_universal'],
    'juizo_universal': ['volta_cristo', 'ressurreicao_mortos', 'ceu_justos'],
}


def render(data, manifest):
    results = {}
    names = {d['id']: d['titulo'] for d in data['dogmas']}
    count = sum(len(d['referencias']) for d in data['dogmas'])
    categories = Counter(r['tipo'] for d in data['dogmas'] for r in d['referencias'])
    readme = [
        '# Referências dos livros para cada dogma\n',
        'Escolha um dogma para ler as passagens que o afirmam e as explicações que ajudam a compreendê-lo. Cada ficha reúne o conteúdo em português, sua referência e um link à página física do PDF ou à seção do texto local.\n',
        f'As {len(names)} fichas contêm {count} referências: ' + '; '.join(f'{n} de {TYPES[k].lower()}' for k, n in categories.items()) + '.\n',
        'As notas de conteúdo são **paráfrases em português**, não transcrições nem traduções oficiais. Os termos localizadores apenas ajudam a encontrar a passagem. A classificação “afirmação explícita” descreve a relação entre a passagem e a proposição estudada; a classificação teológica e a promoção para a base canônica dependem da revisão do autor.\n',
        '## Como abrir as referências\n',
        'Os links `#page=N` usam a página contada pelo visualizador, começando em 1, e não a numeração impressa. As fichas também oferecem links nativos do Obsidian, tomando a pasta do projeto como raiz do vault. Visualizadores do GitHub podem ignorar a indicação de página; nesse caso, abra o PDF e digite o número mostrado no link.\n',
        '## Cobertura e alcance da leitura\n',
        data['metodo'] + '\n',
        '[Inventário e observações sobre os nove materiais](fontes.md) · [Catálogo estruturado](catalogo.json) · [Paginação, cobertura e identificação dos arquivos](fontes.json).\n',
    ]
    groups = list(dict.fromkeys(d['grupo'] for d in data['dogmas']))
    for group in groups:
        readme += [f'## {group}\n', '| Dogma | Passagens de Ott | Passagens de Denzinger | Outras referências |', '| --- | --- | --- | --- |']
        for d in data['dogmas']:
            if d['grupo'] != group:
                continue
            refs = d['referencias']
            ott = ', '.join(str(r['pagina_pdf']) + (f'–{r["pagina_final_pdf"]}' if r.get('pagina_final_pdf', r['pagina_pdf']) != r['pagina_pdf'] else '') for r in refs if r['fonte'] == 'ott')
            ds = ', '.join('DS ' + r['numero_ds'] for r in refs if r['fonte'] == 'denzinger')
            others = len([r for r in refs if r['fonte'] not in {'ott', 'denzinger'}])
            readme.append(f'| [{d["titulo"]}]({d["id"]}.md) | PDF {ott} | {ds} | {others} |')
        readme.append('')
    readme += ['## Manutenção das fichas\n',
               'A curadoria fica em `catalogo.json`; as fichas e o inventário são gerados a partir dela. Execute na raiz do projeto:\n',
               '```bash\npython3 scripts/organizar_referencias_livros.py --check\n```\n',
               'Para atualizar a apresentação depois de editar o catálogo:\n',
               '```bash\npython3 scripts/organizar_referencias_livros.py\n```\n',
               'A verificação confere os 44 identificadores, a presença dos localizadores nas páginas referidas, os cabeçalhos dos textos, os links locais, o conteúdo gerado e a identidade dos arquivos. Ela não certifica a interpretação teológica nem a abertura dos links em todo visualizador.\n']
    results[OUT / 'README.md'] = '\n'.join(readme)
    for d in data['dogmas']:
        parts = [f'# {d["titulo"]}\n', '[Voltar ao índice por dogma](README.md)\n',
                 f'**Proposição estudada:** {d["proposicao"]}\n',
                 f'**Contexto para a leitura:** {d["limite"]}\n',
                 '## Passagens dos livros\n']
        for i, ref in enumerate(d['referencias'], 1):
            src = data['fontes'][ref['fonte']]
            parts += [f'### Referência {i}\n', f'**Obra:** {src["titulo"]}.\n',
                      f'**Seção:** {ref["secao"]}.\n', f'**Relação:** {TYPES[ref["tipo"]]}.\n',
                      links(ref, src) + '\n', f'**Conteúdo para a leitura, em paráfrase:** {ref["nota"]}\n',
                      f'**Localizador no texto:** `{ref["localizador"]}`.\n']
        if RELATED.get(d['id']):
            parts += ['## Leituras relacionadas\n']
            parts += [f'- [{names[k]}]({k}.md)' for k in RELATED[d['id']]]
            parts.append('')
        results[OUT / f'{d["id"]}.md'] = '\n'.join(parts)
    inventory = ['# Materiais da pasta books e alcance das referências\n',
                 'As passagens estão vinculadas às versões locais identificadas em `fontes.json`. Documentos reproduzidos por Denzinger são distinguidos das explicações de Ott, dos excertos locais e das indicações bibliográficas.\n',
                 '| Material | Natureza do conteúdo disponível | Cobertura |', '| --- | --- | --- |']
    for key, src in data['fontes'].items():
        n = sum(r['fonte'] == key for d in data['dogmas'] for r in d['referencias'])
        note = f'{n} referência nas fichas' if n == 1 else f'{n} referências nas fichas'
        if key in {'ott', 'denzinger'}:
            m = manifest[key]
            note += f'; {len(m["paginas_referenciadas"])} páginas referenciadas de {m["paginas_pdf"]} páginas extraídas'
        if key == 'guia':
            note = 'Consultado como índice preliminar; as fichas usam localizações conferidas nos PDFs'
        inventory.append(f'| [{src["titulo"]}](../../{src["arquivo"]}) | {src["natureza"]} | {note} |')
    inventory += ['', '## Observações que mudam a leitura\n',
                  '- O guia anterior localiza a Trindade na Seção III do Livro I de Ott. No PDF, esse tratado está na Parte II do Livro I. O guia também omite partes da estrutura e contém outras localizações aproximadas.\n',
                  '- Para a existência de Deus como objeto de fé, a profissão em DS 3001 é uma passagem direta. DS 3008 trata do assentimento de fé e não deve ser apresentado como se fosse a mesma formulação.\n',
                  '- No excerto de Éfeso, o anátema I está identificado como DS 251. No PDF local, esse texto aparece em DS 252, página 129. DS 251, página 126, é a explicação da maternidade divina na carta de Cirilo. As fichas distinguem ambos.\n',
                  '- O texto local de Constantinopla acrescenta “e do Filho” na tradução portuguesa entre colchetes, embora a expressão não esteja no latim exibido. Para a redação histórica, consultar DS 150 nas páginas 95–96 do PDF.\n',
                  '- O excerto eucarístico do Latrão IV corresponde a DS 802, página 313, enquanto a criação está em DS 800, página 312. O título da nota local não substitui o conteúdo efetivamente transcrito.\n',
                  '- As remissões antigas `D` de Ott e a numeração `DS` deste Denzinger não são numericamente intercambiáveis. As referências registradas foram localizadas no PDF correspondente.\n',
                  '- Os títulos “Completo” e “Texto Integral” de algumas notas não descrevem a extensão efetivamente disponível. Os resumos dos capítulos de Anselmo e dos artigos de Tomás são identificados como resumos.\n',
                  '- O PDF de Denzinger contém uma página sem texto extraível. Os links das fichas remetem a páginas com texto; a numeração física foi preservada na extração.\n',
                  '## O que foi lido e o que foi indexado\n',
                  data['metodo'] + '\n',
                  'Todos os nove arquivos foram incluídos no levantamento. A extração mantém as 551 páginas de Ott e as 1.707 páginas de Denzinger, incluindo a página sem texto. A leitura temática das passagens foi orientada pelas proposições dos 44 dogmas. As doze obras apenas listadas na bibliografia não foram lidas nem usadas como evidência textual.\n',
                  'Os textos completos extraídos e as imagens de conferência permanecem fora do repositório. As fichas guardam referências, localizadores curtos e paráfrases, sem duplicar os livros.\n',
                  '[Voltar ao índice](README.md).\n']
    results[OUT / 'fontes.md'] = '\n'.join(inventory)
    results[OUT / 'fontes.json'] = json.dumps({'data_curadoria': data['data_curadoria'], 'fontes': manifest}, ensure_ascii=False, indent=2) + '\n'
    return results


def verify_local_links(results):
    for path, text in results.items():
        if path.suffix != '.md':
            continue
        for target in re.findall(r'\]\(([^)]+)\)', text):
            if target.startswith(('http:', 'https:')):
                continue
            filename, _, fragment = unquote(target).partition('#')
            linked = (path.parent / filename).resolve()
            if linked not in results and not linked.is_file():
                raise ValueError(f'Link local ausente em {path.name}: {target}')
            if fragment.startswith('page='):
                int(fragment.removeprefix('page='))
        for target in re.findall(r'\[\[([^|]+)\|', text):
            filename, _, fragment = target.partition('#')
            linked = ROOT / filename
            if not linked.suffix:
                linked = linked.with_suffix('.md')
            if not linked.is_file():
                raise ValueError(f'Link Obsidian ausente: {target}')
            if linked.suffix == '.md' and fragment not in {plain_heading(h) for h in headings(linked)}:
                raise ValueError(f'Seção Obsidian ausente: {target}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='verifica sem alterar arquivos')
    args = parser.parse_args()
    data = json.loads((OUT / 'catalogo.json').read_text(encoding='utf-8'))
    manifest = load_and_verify(data)
    results = render(data, manifest)
    verify_local_links(results)
    if args.check:
        stale = [str(p.relative_to(ROOT)) for p, content in results.items() if not p.is_file() or p.read_text(encoding='utf-8') != content]
        if stale:
            raise ValueError('Arquivos gerados ausentes ou desatualizados: ' + ', '.join(stale))
    else:
        for path, text in results.items():
            path.write_text(text, encoding='utf-8', newline='\n')
    count = sum(len(d['referencias']) for d in data['dogmas'])
    total_pages = sum(m.get('paginas_pdf', 0) for m in manifest.values())
    referenced = sum(len(m['paginas_referenciadas']) for m in manifest.values())
    print(f'OK: {len(data["dogmas"])} dogmas, {count} referências, {len(manifest)} materiais, {total_pages} páginas extraídas, {referenced} páginas referenciadas.')


if __name__ == '__main__':
    main()
