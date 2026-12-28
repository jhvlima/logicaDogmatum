#!/usr/bin/env python3
"""Editor restrito ao computador local; somente biblioteca padrão do Python."""
import argparse
import hashlib
import importlib.util
import json
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit, parse_qs

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent

_prolog_spec = importlib.util.spec_from_file_location('prolog_modelo', HERE / 'prolog_modelo.py')
prolog_modelo = importlib.util.module_from_spec(_prolog_spec)
_prolog_spec.loader.exec_module(prolog_modelo)

CATALOGO_TIPOS = (
    'afirmacao_explicita',
    'explicacao_complementar',
    'resumo_local',
    'excerto_local',
    'leitura_indicada',
)


def revision(data):
    return hashlib.sha256(data).hexdigest()


def validate_content(data):
    if not isinstance(data, dict) or data.get('versao') != 1 or not isinstance(data.get('categorias'), dict):
        raise ValueError('Conteúdo deve ter versao: 1 e categorias.')
    ids = set()
    for category, items in data['categorias'].items():
        if not isinstance(category, str) or not category.strip() or not isinstance(items, list):
            raise ValueError('Categoria inválida.')
        for item in items:
            if not isinstance(item, dict):
                raise ValueError('Dogma inválido.')
            ident = item.get('id', '')
            if not isinstance(ident, str) or not ident or any(c not in 'abcdefghijklmnopqrstuvwxyz0123456789_' for c in ident) or not ident[0].isalpha() or ident in ids:
                raise ValueError('Use IDs únicos: letras minúsculas, números e sublinhado; inicie com letra.')
            ids.add(ident)
            for field in ('title', 'ref', 'def', 'quote', 'explicacao'):
                if not isinstance(item.get(field, ''), str):
                    raise ValueError(f'{ident}: campo {field} deve ser texto.')
            if not item.get('title', '').strip():
                raise ValueError(f'{ident}: preencha o título.')
            for field, names in [('fontes', ('titulo', 'autor', 'referencia', 'url', 'trecho', 'nota')), ('heresias', ('argumento', 'explicacao'))]:
                entries = item.get(field, [])
                if not isinstance(entries, list) or any(not isinstance(e, dict) or any(not isinstance(e.get(n, ''), str) for n in names) for e in entries):
                    raise ValueError(f'{ident}: {field} inválidas.')
                if field == 'fontes':
                    for source in entries:
                        if not source.get('titulo', '').strip():
                            raise ValueError(f'{ident}: informe o título da fonte.')
                        url = source.get('url', '')
                        if url and urlsplit(url).scheme.lower() not in ('http', 'https'):
                            raise ValueError('Links de fontes devem começar com https:// ou http://.')
    if not ids:
        raise ValueError('Cadastre pelo menos um dogma no conteúdo do site.')


def validate_catalogo(data):
    if not isinstance(data, dict) or data.get('versao') != 1:
        raise ValueError('Catálogo deve ter versao: 1.')
    fontes = data.get('fontes')
    if not isinstance(fontes, dict) or not fontes:
        raise ValueError('Catálogo deve conter fontes cadastradas.')
    for key, src in fontes.items():
        if not isinstance(key, str) or not key.strip() or not isinstance(src, dict):
            raise ValueError('Fonte do catálogo inválida.')
        for field in ('arquivo', 'titulo', 'natureza'):
            val = src.get(field)
            if not isinstance(val, str) or not val.strip():
                raise ValueError(f"Fonte '{key}': campo '{field}' obrigatório.")
        if 'paginas' in src:
            pags = src['paginas']
            if isinstance(pags, bool) or not isinstance(pags, int) or pags < 1:
                raise ValueError(f"Fonte '{key}': 'paginas' deve ser inteiro positivo.")

    dogmas = data.get('dogmas')
    if not isinstance(dogmas, list) or not dogmas:
        raise ValueError('Catálogo deve conter a lista de dogmas.')
    seen_ids = set()
    for dogma in dogmas:
        if not isinstance(dogma, dict):
            raise ValueError('Dogma do catálogo inválido.')
        ident = dogma.get('id', '')
        if not isinstance(ident, str) or not re.fullmatch(r'[a-z][a-z0-9_]*', ident) or ident in seen_ids:
            raise ValueError(f"Dogma do catálogo com ID inválido ou duplicado: '{ident}'.")
        seen_ids.add(ident)
        for field in ('grupo', 'titulo', 'proposicao'):
            val = dogma.get(field)
            if not isinstance(val, str) or not val.strip():
                raise ValueError(f"{ident}: campo '{field}' obrigatório.")
        if not isinstance(dogma.get('limite', ''), str):
            raise ValueError(f'{ident}: limite deve ser texto.')
        refs = dogma.get('referencias')
        if not isinstance(refs, list):
            raise ValueError(f'{ident}: referencias deve ser lista.')
        for idx, ref in enumerate(refs, start=1):
            if not isinstance(ref, dict):
                raise ValueError(f'{ident}: referência {idx} inválida.')
            fonte_key = ref.get('fonte')
            if fonte_key not in fontes:
                raise ValueError(f"{ident}: referência {idx} usa fonte desconhecida '{fonte_key}'.")
            if ref.get('tipo') not in CATALOGO_TIPOS:
                raise ValueError(f"{ident}: referência {idx} com tipo inválido '{ref.get('tipo')}'.")
            for field in ('secao', 'localizador', 'nota'):
                val = ref.get(field)
                if not isinstance(val, str) or not val.strip():
                    raise ValueError(f"{ident}: referência {idx} exige campo '{field}'.")
            fonte_meta = fontes[fonte_key]
            is_pdf = 'paginas' in fonte_meta or fonte_meta['arquivo'].lower().endswith('.pdf')
            if is_pdf:
                pag = ref.get('pagina_pdf')
                if isinstance(pag, bool) or not isinstance(pag, int) or pag < 1:
                    raise ValueError(f'{ident}: referência {idx} (PDF) exige pagina_pdf inteiro >= 1.')
                if 'paginas' in fonte_meta and pag > fonte_meta['paginas']:
                    raise ValueError(f"{ident}: referência {idx} pagina_pdf ({pag}) excede {fonte_meta['paginas']}.")
                if 'pagina_final_pdf' in ref:
                    pf = ref['pagina_final_pdf']
                    if isinstance(pf, bool) or not isinstance(pf, int) or pf < pag:
                        raise ValueError(f'{ident}: referência {idx} pagina_final_pdf inválida.')
                    if 'paginas' in fonte_meta and pf > fonte_meta['paginas']:
                        raise ValueError(f"{ident}: referência {idx} pagina_final_pdf ({pf}) excede {fonte_meta['paginas']}.")
                if ref.get('cabecalho'):
                    raise ValueError(f'{ident}: referência {idx} (PDF) não deve conter cabecalho.')
            else:
                cab = ref.get('cabecalho')
                if not isinstance(cab, str) or not cab.strip():
                    raise ValueError(f'{ident}: referência {idx} (Markdown) exige cabecalho.')
                if 'pagina_pdf' in ref or 'pagina_final_pdf' in ref:
                    raise ValueError(f'{ident}: referência {idx} (Markdown) não deve conter pagina_pdf.')


# Tipos fixos para a prévia. O mimetypes do Python consulta o registro do Windows,
# que em algumas máquinas devolve text/plain para .js; como as respostas levam
# "nosniff", o navegador se recusaria a executar o script.
PREVIEW_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.pl': 'text/plain; charset=utf-8',
}


def execute(command, root):
    # "swipl" vira o caminho completo do executável, com erro claro se faltar.
    if command and command[0] == 'swipl':
        command = [prolog_modelo.swipl_executavel(), *command[1:]]
    result = prolog_modelo.executar_processo(command, root, 90)
    output = (result.stdout or '') + (result.stderr or '')
    if result.returncode or any(line.startswith('ERROR:') for line in output.splitlines()):
        raise ValueError(output[-20000:] or 'Comando falhou.')
    return output[-20000:]


class EditorServer(HTTPServer):
    def __init__(self, address, root=ROOT):
        self.root = root.resolve()
        self.token = secrets.token_urlsafe(32)
        super().__init__(address, Handler)

    def editable(self):
        # Só os dois JSON das abas de formulário. As bases .pl são gravadas pela aba
        # Modelagem Prolog (save_prolog_modelo) ou editadas direto na IDE.
        paths = [self.root / 'data/conteudo.json', self.root / 'docs/referencias_dogmas/catalogo.json']
        return {p.relative_to(self.root).as_posix(): p for p in paths if p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(self.root)}

    def save(self, name, content, expected):
        path = self.editable().get(name)
        if path is None:
            raise ValueError('Arquivo não editável.')
        previous = path.read_bytes()
        if revision(previous) != expected:
            raise ValueError('O arquivo mudou fora do editor. Recarregue antes de salvar para preservar as alterações.')
        data = json.loads(content)
        if name == 'data/conteudo.json':
            validate_content(data)
        elif name == 'docs/referencias_dogmas/catalogo.json':
            validate_catalogo(data)
        content = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
        backup = self.root / '.editor-local/backups' / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ') / name
        backup.parent.mkdir(parents=True, exist_ok=True)
        backup.write_bytes(previous)
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
            staged = Path(temp.name)
            temp.write(content.encode('utf-8'))
        try:
            staged.chmod(path.stat().st_mode)
            staged.replace(path)
        finally:
            staged.unlink(missing_ok=True)
        return revision(path.read_bytes())

    def action(self, name):
        if name == 'exportar':
            prolog_modelo.swipl_executavel()  # falha logo, com mensagem clara, se faltar o SWI-Prolog
            # Exportar numa cópia evita deixar provas parcialmente atualizadas em caso de erro.
            with tempfile.TemporaryDirectory(prefix='dogmas-export-') as directory:
                stage = Path(directory)
                for folder in ('bases', 'motor', 'scripts'):
                    shutil.copytree(self.root / folder, stage / folder)
                shutil.copy2(self.root / 'main.pl', stage / 'main.pl')
                output = execute(['swipl', '-q', '-s', 'scripts/export_proofs.pl'], stage)
                generated = stage / 'data/proofs'
                for file in generated.glob('*.json'):
                    json.loads(file.read_text(encoding='utf-8'))
                if not (generated / 'index.json').exists():
                    raise ValueError('A exportação não produziu o índice.')
                index = json.loads((generated / 'index.json').read_text(encoding='utf-8'))
                ids = [entry['id'] for entry in index]
                if len(ids) != len(set(ids)) or any('/' in ident or not (generated / f'{ident}.json').is_file() for ident in ids) or 'Failed to export' in output:
                    raise ValueError('A exportação não produziu uma prova válida para cada dogma.\n' + output)
                target = self.root / 'data/proofs'
                target.mkdir(parents=True, exist_ok=True)
                for file in generated.glob('*.json'):
                    shutil.copy2(file, target / file.name)
                return output
        if name == 'fichas':
            # O mesmo Python que está rodando o editor ("python3" não existe no Windows).
            return execute([sys.executable, 'scripts/organizar_referencias_livros.py'], self.root)
        raise ValueError('Ação desconhecida.')

    def prolog_modelo_data(self):
        return prolog_modelo.load_prolog_model(self.root)

    def save_prolog_modelo(self, modelo, expected_revisoes):
        return prolog_modelo.save_prolog_model(self.root, modelo, expected_revisoes)

    def catalogo_auxiliar(self):
        cat_path = self.root / 'docs/referencias_dogmas/catalogo.json'
        if not cat_path.is_file():
            return {'cabecalhos': {}}
        data = json.loads(cat_path.read_text(encoding='utf-8'))
        cabecalhos = {}
        for key, src in data.get('fontes', {}).items():
            arquivo = src.get('arquivo', '')
            if not arquivo or 'paginas' in src or arquivo.lower().endswith('.pdf'):
                continue
            target = (self.root / arquivo).resolve()
            if target.is_relative_to(self.root) and target.is_file():
                cabecalhos[key] = re.findall(r'^#{1,6}\s+(.+?)\s*$', target.read_text(encoding='utf-8'), re.M)
            else:
                cabecalhos[key] = []
        return {'cabecalhos': cabecalhos}


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data, content_type='application/json; charset=utf-8'):
        raw = json.dumps(data, ensure_ascii=False).encode() if not isinstance(data, bytes) else data
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(raw)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(raw)

    def valid_host(self):
        return self.headers.get('Host') in {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}

    def do_GET(self):
        if not self.valid_host():
            return self.reply(403, {'erro': 'Host não permitido.'})
        url = urlsplit(self.path)
        if url.path == '/editor/':
            page = (HERE / 'index.html').read_text(encoding='utf-8').replace('__TOKEN__', self.server.token)
            return self.reply(200, page.encode(), 'text/html; charset=utf-8')
        if url.path == '/api/prolog/modelo':
            try:
                return self.reply(200, self.server.prolog_modelo_data())
            except (ValueError, OSError, subprocess.SubprocessError) as error:
                return self.reply(400, {'erro': str(error)})
        if url.path == '/api/catalogo/auxiliar':
            try:
                return self.reply(200, self.server.catalogo_auxiliar())
            except (ValueError, OSError) as error:
                return self.reply(400, {'erro': str(error)})
        if url.path == '/api/arquivo':
            name = parse_qs(url.query).get('path', [''])[0]
            path = self.server.editable().get(name)
            if path is None:
                return self.reply(404, {'erro': 'Arquivo não editável.'})
            raw = path.read_bytes()
            return self.reply(200, {'conteudo': raw.decode('utf-8'), 'revisao': revision(raw)})
        # Só os arquivos públicos necessários à prévia; nunca expor .git, backups ou PDFs.
        name = unquote(url.path).lstrip('/') or 'index.html'
        # No Windows, "\" também separa pastas e ":" dá acesso a unidades e a fluxos
        # alternativos de um arquivo; nenhum dos dois aparece nos caminhos da prévia.
        if '\\' in name or ':' in name:
            return self.reply(404, {'erro': 'Arquivo não disponível na prévia.'})
        path = (self.server.root / name).resolve()
        prolog_source = (name == 'main.pl' or name.startswith(('bases/', 'motor/'))) and path.suffix == '.pl'
        allowed = name in ('index.html', 'prova.html', 'terminalWeb.html') or name.startswith(('data/', 'assets/', 'src/js/', 'lab/')) or prolog_source
        if not allowed or not path.is_relative_to(self.server.root) or any(p.startswith('.') for p in Path(name).parts) or path.suffix not in ('.html', '.json', '.js', '.css', '.svg', '.png', '.jpeg', '.jpg', '.ico', '.pl') or not path.is_file():
            return self.reply(404, {'erro': 'Arquivo não disponível na prévia.'})
        return self.reply(200, path.read_bytes(), PREVIEW_TYPES[path.suffix])

    def do_POST(self):
        origin = self.headers.get('Origin')
        if not self.valid_host() or self.headers.get('X-Editor-Token') != self.server.token or (origin and origin not in {f'http://127.0.0.1:{self.server.server_port}', f'http://localhost:{self.server.server_port}'}):
            return self.reply(403, {'erro': 'Acesso permitido somente pelo editor local.'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 2_000_000:
                raise ValueError('Requisição vazia ou grande demais.')
            data = json.loads(self.rfile.read(size))
            if self.path == '/api/salvar':
                result = {'revisao': self.server.save(data['path'], data['conteudo'], data['revisao'])}
            elif self.path == '/api/prolog/salvar':
                result = self.server.save_prolog_modelo(data['modelo'], data['revisoes'])
            elif self.path == '/api/acao':
                result = {'saida': self.server.action(data['acao'])}
            else:
                return self.reply(404, {'erro': 'Rota desconhecida.'})
            return self.reply(200, result)
        except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError) as error:
            return self.reply(400, {'erro': str(error)})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    server = EditorServer(('127.0.0.1', args.port))
    print(f'Editor local: http://127.0.0.1:{server.server_port}/editor/', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
