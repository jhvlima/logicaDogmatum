"""Testes de persistência, validação e fronteira HTTP, usando somente cópias temporárias."""
import importlib.util
import json
import re
import shutil
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('editor', ROOT / 'tools/editor_local/servidor.py')
editor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(editor)
prolog_modelo = editor.prolog_modelo


class EditorTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        for directory in ('data', 'bases'):
            (self.root / directory).mkdir()
        self.path = self.root / 'data/conteudo.json'
        self.original = {'versao': 1, 'categorias': {'Deus': [{'id': 'trindade', 'title': 'Trindade'}]}}
        self.path.write_text(json.dumps(self.original), encoding='utf-8')
        self.server = editor.EditorServer(('127.0.0.1', 0), self.root)
        self.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    def tearDown(self):
        self.server.server_close()
        self.temp.cleanup()

    def save(self, content, expected=None, path='data/conteudo.json'):
        file = self.root / path
        return self.server.save(path, content, expected or editor.revision(file.read_bytes()))

    def copy_real_bases(self):
        shutil.copytree(ROOT / 'bases', self.root / 'bases', dirs_exist_ok=True)
        shutil.copytree(ROOT / 'motor', self.root / 'motor', dirs_exist_ok=True)
        shutil.copy2(ROOT / 'main.pl', self.root / 'main.pl')

    def sample_catalogo(self):
        return {
            'versao': 1,
            'data_curadoria': '2026-10-10',
            'status': 'anotacoes_de_estudo_para_revisao_humana',
            'metodo': 'Resumo de teste',
            'fontes': {
                'ott': {
                    'arquivo': 'books/Fundamentals-of-Catholic-Dogma-2.pdf',
                    'titulo': 'Ludwig Ott',
                    'natureza': 'Manual',
                    'paginas': 551,
                },
                'tomas_summa': {
                    'arquivo': 'books/Sao_Tomas_de_Aquino_Summa_I_Q1_Q3_Completo.md',
                    'titulo': 'Tomás — Summa',
                    'natureza': 'Seleção',
                },
            },
            'dogmas': [
                {
                    'id': 'trindade',
                    'grupo': 'Deus',
                    'titulo': 'Santíssima Trindade',
                    'proposicao': 'Um só Deus em três Pessoas.',
                    'limite': 'Nota de limite.',
                    'referencias': [
                        {
                            'fonte': 'ott',
                            'tipo': 'afirmacao_explicita',
                            'pagina_pdf': 65,
                            'secao': 'Livro I',
                            'localizador': 'Trinity',
                            'nota': 'Afirma a Trindade.',
                        },
                        {
                            'fonte': 'tomas_summa',
                            'tipo': 'explicacao_complementar',
                            'secao': 'Summa I, q.2',
                            'localizador': 'efeitos',
                            'nota': 'Explicação complementar.',
                            'cabecalho': 'Artigo 2: Se a existência de Deus é demonstrável?',
                        },
                    ],
                }
            ],
        }

    def test_save_preserves_unicode_sources_and_previous_version(self):
        data = json.loads(json.dumps(self.original))
        data['categorias']['Deus'][0]['fontes'] = [{'titulo': 'Fonte de explicação', 'url': 'https://example.org/§1'}]
        previous = self.path.read_bytes()
        self.save(json.dumps(data))
        self.assertEqual(json.loads(self.path.read_text(encoding='utf-8')), data)
        self.assertEqual(next((self.root / '.editor-local/backups').rglob('conteudo.json')).read_bytes(), previous)

    def test_rejects_stale_revision_without_overwriting(self):
        expected = editor.revision(self.path.read_bytes())
        self.path.write_text('alteração externa', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'mudou fora'):
            self.save(json.dumps(self.original), expected)
        self.assertEqual(self.path.read_text(encoding='utf-8'), 'alteração externa')

    def test_rejects_invalid_content_and_unsafe_links(self):
        for source in ['javascript:alert(1)', 'data:text/html,teste']:
            self.original['categorias']['Deus'][0]['fontes'] = [{'titulo': 'Fonte', 'url': source}]
            with self.assertRaises(ValueError):
                self.save(json.dumps(self.original))
        with self.assertRaises(ValueError):
            self.save('{')
        with self.assertRaises(ValueError):
            self.server.save('../fora.json', '{}', 'inexistente')

    def test_rejects_duplicate_dogmas(self):
        self.original['categorias']['Deus'].append({'id': 'trindade', 'title': 'Duplicado'})
        with self.assertRaisesRegex(ValueError, 'IDs únicos'):
            self.save(json.dumps(self.original))

    @unittest.skipUnless(shutil.which('swipl'), 'SWI-Prolog não disponível')
    def test_failed_export_preserves_existing_proofs(self):
        for folder in ('motor', 'scripts', 'data/proofs'):
            (self.root / folder).mkdir(parents=True, exist_ok=True)
        (self.root / 'main.pl').write_text('% base temporária\n', encoding='utf-8')
        (self.root / 'scripts/export_proofs.pl').write_text(':- initialization((writeln(\'ERROR: erro simulado\'),halt(1))).\n', encoding='utf-8')
        proof = self.root / 'data/proofs/trindade.json'
        proof.write_text('{"preservar":true}', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'erro simulado'):
            self.server.action('exportar')
        self.assertEqual(proof.read_text(encoding='utf-8'), '{"preservar":true}')

    @unittest.skipUnless(shutil.which('swipl'), 'SWI-Prolog não disponível')
    def test_prolog_syntax_check_does_not_execute_directives(self):
        prolog_modelo.verificar_sintaxe_prolog(self.root, ":- throw(nao_executar).\nfato('ação').\n")
        with self.assertRaises(ValueError):
            prolog_modelo.verificar_sintaxe_prolog(self.root, 'fato( .')

    @unittest.skipUnless(shutil.which('swipl'), 'SWI-Prolog não disponível')
    def test_prolog_model_roundtrip_and_selective_save(self):
        self.copy_real_bases()
        loaded = prolog_modelo.load_prolog_model(self.root)
        modelo = loaded['modelo']
        revisoes = loaded['revisoes']
        self.assertEqual(len(modelo['dogmas']), 44)
        self.assertEqual(loaded['vereditos']['trindade'], 'definicao_magisterial_resistente')

        before_bytes = {rel: (self.root / rel).read_bytes() for rel in prolog_modelo.PROLOG_FILES}

        # Alterar apenas suportes e objeções (deve tocar apenas magisterio_suportes.pl e objecoes.pl)
        modelo['suportes_documentos'].append({'dogma_id': 'unidade_deus', 'documento': 'Concílio de Latrão IV'})
        modelo['objecoes'].append({
            'dogma_id': 'unidade_deus',
            'livro': 'genesis',
            'capitulo': 1,
            'versiculo': 26,
            'argumento': 'politeismo_aparente',
            'tipo_heresia': 'Politeísmo',
            'periodo_heresia': 'Antiguidade',
            'suporte_argumento': 'Leitura literal isolada',
            'resolucao': 'Plural majestático e prefiguração trinitária.',
        })

        res = prolog_modelo.save_prolog_model(self.root, modelo, revisoes)
        self.assertEqual(
            set(res['arquivos_alterados']),
            {'bases/sustentacao/magisterio_suportes.pl', 'bases/debate/objecoes.pl'},
        )
        for rel in prolog_modelo.PROLOG_FILES:
            if rel not in res['arquivos_alterados']:
                self.assertEqual((self.root / rel).read_bytes(), before_bytes[rel])
            else:
                self.assertTrue(any((self.root / '.editor-local/backups').rglob(Path(rel).name)))

        # Também testar regravação de magisterio_definicoes.pl e verificar compatibilidade com regex ^dogma(\w+,
        modelo['dogmas'][0]['nome'] = modelo['dogmas'][0]['nome'] + ' '
        res2 = prolog_modelo.save_prolog_model(self.root, modelo, res['revisoes'])
        self.assertIn('bases/nucleo/magisterio_definicoes.pl', res2['arquivos_alterados'])
        mag_text = (self.root / 'bases/nucleo/magisterio_definicoes.pl').read_text(encoding='utf-8')
        canonical = re.findall(r'^dogma\((\w+),', mag_text, re.M)
        self.assertEqual(len(canonical), 44)

        # Garantir que swipl carrega o main.pl completo sem erro após regravação
        output = editor.execute(['swipl', '-q', '-s', 'main.pl', '-g', 'tracar_dogma(trindade, _, _), halt'], self.root)
        self.assertNotIn('ERROR:', output)

    @unittest.skipUnless(shutil.which('swipl'), 'SWI-Prolog não disponível')
    def test_prolog_model_concurrency_and_validation(self):
        self.copy_real_bases()
        loaded = prolog_modelo.load_prolog_model(self.root)
        modelo = json.loads(json.dumps(loaded['modelo']))
        revisoes = dict(loaded['revisoes'])

        # Simular alteração externa em definicoes_dogmaticas.pl
        ext_path = self.root / 'bases/nucleo/definicoes_dogmaticas.pl'
        before = ext_path.read_bytes()
        ext_path.write_bytes(before + b'\n% edicao externa\n')

        modelo['definicoes'][0]['texto'] = 'Texto atualizado.'
        with self.assertRaisesRegex(ValueError, 'mudou fora'):
            prolog_modelo.save_prolog_model(self.root, modelo, revisoes)
        self.assertEqual(ext_path.read_bytes(), before + b'\n% edicao externa\n')

        # Restaurar para testar validações estruturais
        loaded = prolog_modelo.load_prolog_model(self.root)
        base_m = loaded['modelo']

        bad_grau = json.loads(json.dumps(base_m))
        bad_grau['definicoes'][0]['grau'] = 'invalido'
        with self.assertRaisesRegex(ValueError, 'grau inválido'):
            prolog_modelo.validate_prolog_model(bad_grau)

        bad_nivel = json.loads(json.dumps(base_m))
        bad_nivel['pressupostos'][0]['nivel'] = 'mistico'
        with self.assertRaisesRegex(ValueError, 'nível de pressuposto inválido'):
            prolog_modelo.validate_prolog_model(bad_nivel)

        bad_tipo = json.loads(json.dumps(base_m))
        bad_tipo['revelacoes'][0]['tipo'] = 'secreta'
        with self.assertRaisesRegex(ValueError, 'tipo de revelação inválido'):
            prolog_modelo.validate_prolog_model(bad_tipo)

        bad_url = json.loads(json.dumps(base_m))
        bad_url['fontes'][0]['url'] = 'javascript:alert(1)'
        with self.assertRaisesRegex(ValueError, 'URL pública'):
            prolog_modelo.validate_prolog_model(bad_url)

        bad_passagem = json.loads(json.dumps(base_m))
        bad_passagem['suportes_biblicos'][0]['capitulo'] = 0
        with self.assertRaisesRegex(ValueError, 'inteiro >= 1'):
            prolog_modelo.validate_prolog_model(bad_passagem)

        bad_ref = json.loads(json.dumps(base_m))
        bad_ref['definicoes'][0]['fonte_id'] = 'fonte_fantasma'
        with self.assertRaisesRegex(ValueError, 'fonte inexistente'):
            prolog_modelo.validate_prolog_model(bad_ref)

    def test_validate_catalogo_accepts_valid_and_rejects_invalid(self):
        cat_dir = self.root / 'docs/referencias_dogmas'
        cat_dir.mkdir(parents=True)
        cat_path = cat_dir / 'catalogo.json'
        valid = self.sample_catalogo()
        cat_path.write_text(json.dumps(valid), encoding='utf-8')

        valid['dogmas'][0]['limite'] = 'Limite atualizado'
        self.save(json.dumps(valid), path='docs/referencias_dogmas/catalogo.json')
        self.assertEqual(json.loads(cat_path.read_text(encoding='utf-8'))['dogmas'][0]['limite'], 'Limite atualizado')

        bad_tipo = self.sample_catalogo()
        bad_tipo['dogmas'][0]['referencias'][0]['tipo'] = 'inexistente'
        with self.assertRaisesRegex(ValueError, 'tipo inválido'):
            self.save(json.dumps(bad_tipo), path='docs/referencias_dogmas/catalogo.json')

        bad_fonte = self.sample_catalogo()
        bad_fonte['dogmas'][0]['referencias'][0]['fonte'] = 'desconhecida'
        with self.assertRaisesRegex(ValueError, 'fonte desconhecida'):
            self.save(json.dumps(bad_fonte), path='docs/referencias_dogmas/catalogo.json')

        bad_pdf = self.sample_catalogo()
        del bad_pdf['dogmas'][0]['referencias'][0]['pagina_pdf']
        with self.assertRaisesRegex(ValueError, 'pagina_pdf'):
            self.save(json.dumps(bad_pdf), path='docs/referencias_dogmas/catalogo.json')

        bad_md = self.sample_catalogo()
        bad_md['dogmas'][0]['referencias'][1]['cabecalho'] = ''
        with self.assertRaisesRegex(ValueError, 'cabecalho'):
            self.save(json.dumps(bad_md), path='docs/referencias_dogmas/catalogo.json')

        dup_id = self.sample_catalogo()
        dup_id['dogmas'].append(json.loads(json.dumps(dup_id['dogmas'][0])))
        with self.assertRaisesRegex(ValueError, 'duplicado'):
            self.save(json.dumps(dup_id), path='docs/referencias_dogmas/catalogo.json')

    def test_missing_swipl_gives_clear_message(self):
        with mock.patch.object(prolog_modelo.shutil, 'which', return_value=None):
            with self.assertRaisesRegex(ValueError, 'SWI-Prolog não encontrado'):
                prolog_modelo.verificar_sintaxe_prolog(self.root, 'fato(a).\n')
            with self.assertRaisesRegex(ValueError, 'SWI-Prolog não encontrado'):
                self.server.prolog_modelo_data()
            with self.assertRaisesRegex(ValueError, 'SWI-Prolog não encontrado'):
                self.server.action('exportar')

    @unittest.skipUnless(shutil.which('swipl'), 'SWI-Prolog não disponível')
    def test_prolog_syntax_check_handles_accents(self):
        prolog_modelo.verificar_sintaxe_prolog(self.root, "fato('Definição da fé — § 232').\nfato(ação).\n")
        # O erro de sintaxe também precisa chegar legível, apesar dos acentos do arquivo.
        with self.assertRaisesRegex(ValueError, '(?i)syntax error'):
            prolog_modelo.verificar_sintaxe_prolog(self.root, "fato('ação' 'quebrada').\n")

    def test_prolog_files_are_not_saved_as_raw_text(self):
        # As bases são gravadas pela modelagem estruturada ou editadas na IDE:
        # o salvamento de texto livre aceita só os dois JSON dos formulários.
        file = self.root / 'bases/teste.pl'
        file.write_text('fato(original).\n', encoding='utf-8')
        self.assertEqual(set(self.server.editable()), {'data/conteudo.json'})
        with self.assertRaisesRegex(ValueError, 'não editável'):
            self.save('fato(alterado).\n', path='bases/teste.pl')
        self.assertEqual(file.read_text(encoding='utf-8'), 'fato(original).\n')

    def test_preview_content_types_and_windows_separators(self):
        for name, content in [('src/js/pagina.js', 'var a = 1;'), ('assets/css/site.css', 'body{}'),
                              ('motor/regra.pl', "fato('ação')."), ('index.html', '<p>ação</p>')]:
            target = self.root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding='utf-8')
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        url = f'http://127.0.0.1:{self.server.server_port}'

        def request(path):
            return self.opener.open(urllib.request.Request(url + path))

        try:
            # Com "nosniff", o navegador só executa scripts e aplica estilos com o tipo certo.
            for path, expected in [('/src/js/pagina.js', 'text/javascript'), ('/assets/css/site.css', 'text/css'),
                                   ('/motor/regra.pl', 'text/plain'), ('/index.html', 'text/html'),
                                   ('/data/conteudo.json', 'application/json')]:
                with request(path) as response:
                    self.assertTrue(response.headers['Content-Type'].startswith(expected), path)
                    self.assertIn('charset=utf-8', response.headers['Content-Type'], path)
                    self.assertEqual(response.headers['X-Content-Type-Options'], 'nosniff')
            with request('/motor/regra.pl') as response:
                self.assertEqual(response.read().decode('utf-8'), "fato('ação').")
            # No Windows a barra invertida também separa pastas: não pode servir para sair da prévia.
            for path in ['/assets/..%5Cdata%5Cconteudo.json', '/data%5C..%5Cindex.html', '/assets%5Ccss%5Csite.css',
                         '/data/conteudo.json::$DATA', '/index.html.']:
                with self.assertRaises(urllib.error.HTTPError, msg=path) as caught:
                    request(path)
                self.assertEqual(caught.exception.code, 404, path)
        finally:
            self.server.shutdown()
            thread.join()

    def test_http_token_host_and_private_paths(self):
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        url = f'http://127.0.0.1:{self.server.server_port}'

        def request(path, data=None, headers=None):
            return self.opener.open(urllib.request.Request(url + path, data=data, headers=headers or {}))

        try:
            for path in ['/.git/config', '/.editor-local/backups/teste', '/books/livro.pdf', '/api/arquivo?path=../fora', '/data/../tools/editor_local/index.html',
                         '/api/arquivos', '/api/arquivo?path=bases/load.pl']:
                with self.assertRaises(urllib.error.HTTPError) as caught:
                    request(path)
                self.assertEqual(caught.exception.code, 404)
            for headers in [{}, {'X-Editor-Token': self.server.token, 'Origin': 'https://example.org'}, {'X-Editor-Token': self.server.token, 'Host': 'host-invalido'}]:
                with self.assertRaises(urllib.error.HTTPError) as caught:
                    request('/api/salvar', b'{}', headers)
                self.assertEqual(caught.exception.code, 403)
            with request('/api/arquivo?path=data/conteudo.json') as response:
                current = json.load(response)
            self.original['categorias']['Deus'][0]['explicacao'] = 'Nota publicada diretamente'
            payload = json.dumps({'path': 'data/conteudo.json', 'conteudo': json.dumps(self.original), 'revisao': current['revisao']}).encode()
            with request('/api/salvar', payload, {'X-Editor-Token': self.server.token}) as response:
                self.assertEqual(response.status, 200)
            with request('/data/conteudo.json') as response:
                self.assertEqual(json.load(response)['categorias']['Deus'][0]['explicacao'], 'Nota publicada diretamente')
        finally:
            self.server.shutdown()
            thread.join()

    @unittest.skipUnless(shutil.which('swipl'), 'SWI-Prolog não disponível')
    def test_http_prolog_and_catalogo_endpoints(self):
        self.copy_real_bases()
        (self.root / 'docs/referencias_dogmas').mkdir(parents=True)
        (self.root / 'books').mkdir()
        (self.root / 'books/Sao_Tomas_de_Aquino_Summa_I_Q1_Q3_Completo.md').write_text(
            '# Título\n## Artigo 2: Se a existência de Deus é demonstrável?\nTexto\n',
            encoding='utf-8',
        )
        (self.root / 'docs/referencias_dogmas/catalogo.json').write_text(
            json.dumps(self.sample_catalogo()),
            encoding='utf-8',
        )

        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        url = f'http://127.0.0.1:{self.server.server_port}'

        def request(path, data=None, headers=None):
            return self.opener.open(urllib.request.Request(url + path, data=data, headers=headers or {}))

        try:
            with request('/api/prolog/modelo') as response:
                self.assertEqual(response.status, 200)
                prolog_res = json.load(response)
            self.assertEqual(len(prolog_res['modelo']['dogmas']), 44)

            with request('/api/catalogo/auxiliar') as response:
                self.assertEqual(response.status, 200)
                aux_res = json.load(response)
            self.assertIn('Artigo 2: Se a existência de Deus é demonstrável?', aux_res['cabecalhos']['tomas_summa'])

            # Sem token ou Origin inválido deve retornar 403
            for headers in [{}, {'X-Editor-Token': self.server.token, 'Origin': 'https://example.org'}]:
                with self.assertRaises(urllib.error.HTTPError) as caught:
                    request('/api/prolog/salvar', b'{}', headers)
                self.assertEqual(caught.exception.code, 403)

            # Salvamento válido via HTTP
            prolog_res['modelo']['concilios'].append({'dogma_id': 'unidade_deus', 'concilio': 'Latrão IV (1215)'})
            payload = json.dumps({'modelo': prolog_res['modelo'], 'revisoes': prolog_res['revisoes']}).encode()
            with request('/api/prolog/salvar', payload, {'X-Editor-Token': self.server.token}) as response:
                self.assertEqual(response.status, 200)
                saved = json.load(response)
            self.assertEqual(saved['arquivos_alterados'], ['bases/sustentacao/magisterio_suportes.pl'])
        finally:
            self.server.shutdown()
            thread.join()


if __name__ == '__main__':
    unittest.main()
