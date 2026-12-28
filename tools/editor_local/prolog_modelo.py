#!/usr/bin/env python3
"""Leitura, validação, serialização e salvamento seletivo dos arquivos Prolog por dogma."""
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

PROLOG_FILES = [
    'bases/nucleo/magisterio_definicoes.pl',
    'bases/nucleo/definicoes_dogmaticas.pl',
    'bases/nucleo/fontes_magisteriais.pl',
    'bases/revelacao/pressupostos.pl',
    'bases/revelacao/revelacao.pl',
    'bases/sustentacao/magisterio_suportes.pl',
    'bases/debate/objecoes.pl',
]

GRAUS = ('definicao_solene', 'definitivo', 'ordinario', 'a_confirmar')
NIVEIS_PRESSUPOSTO = ('natural', 'historico', 'revelacional', 'eclesial')
TIPOS_REVELACAO = ('explicita', 'implicita', 'virtual')

DOGMA_ID_RE = re.compile(r'^[a-z][a-z0-9_]*$')
IDENT_RE = re.compile(r'^[^\s\'",()\[\]{}.]+$')
SIMPLE_ATOM_RE = re.compile(r'^[a-z][a-z0-9_]*$')

_READER_PL = r"""
% O SWI-Prolog recente traz o JSON em library(json); versões antigas só têm
% library(http/json).
:- if(exists_source(library(json))).
:- use_module(library(json)).
:- else.
:- use_module(library(http/json)).
:- endif.

main :-
    current_prolog_flag(argv, Files),
    findall(F-Terms, (member(F, Files), read_file_terms(F, Terms)), Pairs),
    dict_pairs(Out, json, Pairs),
    json_write_dict(current_output, Out, [width(0)]),
    nl,
    halt.

read_file_terms(File, Terms) :-
    ( exists_file(File)
    -> setup_call_cleanup(
           open(File, read, S, [encoding(utf8)]),
           collect_terms(S, Terms),
           close(S)
       )
    ;  Terms = []
    ).

collect_terms(S, Terms) :-
    read_term(S, Term, [syntax_errors(error)]),
    ( Term == end_of_file
    -> Terms = []
    ; Term = (:- _)
    -> collect_terms(S, Terms)
    ; term_to_json(Term, Dict)
    -> Terms = [Dict|Rest],
       collect_terms(S, Rest)
    ; collect_terms(S, Terms)
    ).

to_str(V, S) :-
    ( atom(V) -> atom_string(V, S)
    ; string(V) -> S = V
    ; term_string(V, S)
    ).

passagem_fields(passagem(L, C, V), LS, C, V) :-
    to_str(L, LS),
    integer(C),
    integer(V).

term_to_json(dogma(Id, Nome), _{pred: dogma, id: IdS, nome: NomeS}) :-
    to_str(Id, IdS), to_str(Nome, NomeS).
term_to_json(significado(Id, Texto), _{pred: significado, id: IdS, texto: TextoS}) :-
    to_str(Id, IdS), to_str(Texto, TextoS).
term_to_json(definicao_dogmatica(Id, Texto, FonteId, Grau, Conexao),
             _{pred: definicao_dogmatica, dogma_id: IdS, texto: TextoS, fonte_id: FonteS, grau: GrauS, conexao_revelacao: ConS}) :-
    to_str(Id, IdS), to_str(Texto, TextoS), to_str(FonteId, FonteS), to_str(Grau, GrauS), to_str(Conexao, ConS).
term_to_json(fonte_magisterial(Id, Titulo, Autor, Ano, Ref, Url),
             _{pred: fonte_magisterial, id: IdS, titulo: TitS, autor: AutS, ano: AnoS, referencia: RefS, url: UrlS}) :-
    to_str(Id, IdS), to_str(Titulo, TitS), to_str(Autor, AutS), to_str(Ano, AnoS), to_str(Ref, RefS), to_str(Url, UrlS).
term_to_json(dogma_fonte(DogmaId, FonteId, Papel, Nota),
             _{pred: dogma_fonte, dogma_id: DS, fonte_id: FS, papel: PS, nota: NS}) :-
    to_str(DogmaId, DS), to_str(FonteId, FS), to_str(Papel, PS), to_str(Nota, NS).
term_to_json(citacao_fonte(FonteId, Ref, Texto),
             _{pred: citacao_fonte, fonte_id: FS, referencia: RS, texto: TS}) :-
    to_str(FonteId, FS), to_str(Ref, RS), to_str(Texto, TS).
term_to_json(status_revisao(FonteId, Status),
             _{pred: status_revisao, fonte_id: FS, status: SS}) :-
    to_str(FonteId, FS), to_str(Status, SS).
term_to_json(pressuposto_assentimento(Id, Nivel, Papel, Prop),
             _{pred: pressuposto_assentimento, id: IdS, nivel: NS, papel: PS, proposicao: PropS}) :-
    to_str(Id, IdS), to_str(Nivel, NS), to_str(Papel, PS), to_str(Prop, PropS).
term_to_json(pressuposto_essencial(DogmaId, PressId),
             _{pred: pressuposto_essencial, dogma_id: DS, pressuposto_id: PS}) :-
    to_str(DogmaId, DS), to_str(PressId, PS).
term_to_json(revelacao_base(Id, Prop, Tipo),
             _{pred: revelacao_base, id: IdS, proposicao: PropS, tipo: TipoS}) :-
    to_str(Id, IdS), to_str(Prop, PropS), to_str(Tipo, TipoS).
term_to_json(dogma_explica_revelacao(DogmaId, RevId, Modo, Nota),
             _{pred: dogma_explica_revelacao, dogma_id: DS, revelacao_id: RS, modo: MS, nota: NS}) :-
    to_str(DogmaId, DS), to_str(RevId, RS), to_str(Modo, MS), to_str(Nota, NS).
term_to_json(suporte(DogmaId, Passagem),
             _{pred: suporte, dogma_id: DS, livro: LS, capitulo: C, versiculo: V}) :-
    to_str(DogmaId, DS), passagem_fields(Passagem, LS, C, V).
term_to_json(fundamento_axiomatico(DogmaId, Texto),
             _{pred: fundamento_axiomatico, dogma_id: DS, texto: TS}) :-
    to_str(DogmaId, DS), to_str(Texto, TS).
term_to_json(suporte_documento(DogmaId, Doc),
             _{pred: suporte_documento, dogma_id: DS, documento: DocS}) :-
    to_str(DogmaId, DS), to_str(Doc, DocS).
term_to_json(concilio(DogmaId, Conc),
             _{pred: concilio, dogma_id: DS, concilio: CS}) :-
    to_str(DogmaId, DS), to_str(Conc, CS).
term_to_json(objecao(DogmaId, Passagem, Arg),
             _{pred: objecao, dogma_id: DS, livro: LS, capitulo: C, versiculo: V, argumento: ArgS}) :-
    to_str(DogmaId, DS), passagem_fields(Passagem, LS, C, V), to_str(Arg, ArgS).
term_to_json(tipo_heresia(Arg, Nome, Periodo),
             _{pred: tipo_heresia, argumento: ArgS, nome: NomeS, periodo: PerS}) :-
    to_str(Arg, ArgS), to_str(Nome, NomeS), to_str(Periodo, PerS).
term_to_json(suporte_argumento(Arg, Fonte),
             _{pred: suporte_argumento, argumento: ArgS, fonte: FS}) :-
    to_str(Arg, ArgS), to_str(Fonte, FS).
term_to_json(resolucao(Arg, Texto),
             _{pred: resolucao, argumento: ArgS, texto: TS}) :-
    to_str(Arg, ArgS), to_str(Texto, TS).

:- initialization(main).
"""


def _utf8_env():
    env = os.environ.copy()
    env['LC_ALL'] = 'C.UTF-8'
    env['LANG'] = 'C.UTF-8'
    return env


def swipl_executavel() -> str:
    """Caminho do SWI-Prolog, com uma mensagem clara quando ele não está instalado."""
    caminho = shutil.which('swipl')
    if not caminho:
        raise ValueError(
            'SWI-Prolog não encontrado. Instale-o (https://www.swi-prolog.org) e confirme '
            'que o comando "swipl" funciona no terminal; no Windows, marque a opção de '
            'adicionar ao PATH durante a instalação.'
        )
    return caminho


def executar_processo(comando, cwd, timeout):
    """Executa um programa externo lendo a saída como UTF-8 em qualquer sistema.

    Sem o encoding explícito, o Windows decodifica a saída com a página de
    código local e os acentos vindos do Prolog causam erro.
    """
    return subprocess.run(
        comando,
        cwd=cwd,
        capture_output=True,
        text=True,
        encoding='utf-8',
        errors='replace',
        timeout=timeout,
        env=_utf8_env(),
    )


@contextmanager
def arquivo_prolog_temporario(conteudo: str):
    """Grava `conteudo` num arquivo .pl temporário, já fechado, e devolve o caminho.

    O swipl precisa abrir o arquivo por conta própria, e no Windows um arquivo
    temporário ainda aberto pelo Python não pode ser aberto por outro processo.
    """
    with tempfile.TemporaryDirectory(prefix='dogmas-editor-') as pasta:
        caminho = Path(pasta) / 'conteudo.pl'
        caminho.write_text(conteudo, encoding='utf-8', newline='\n')
        yield caminho


SYNTAX_GOAL = (
    "current_prolog_flag(argv,[F]),"
    "setup_call_cleanup(open(F,read,S,[encoding(utf8)]),"
    "(repeat,read_term(S,T,[syntax_errors(error)]),(T==end_of_file->!;fail)),"
    "close(S))"
)


def verificar_sintaxe_prolog(root: Path, conteudo: str):
    """Lê os termos de `conteudo` com o swipl, sem executar as diretivas."""
    with arquivo_prolog_temporario(conteudo) as caminho:
        proc = executar_processo(
            [swipl_executavel(), '-q', '-f', 'none', '-g', SYNTAX_GOAL, '-t', 'halt', '--', str(caminho)],
            root,
            30,
        )
    output = (proc.stdout or '') + (proc.stderr or '')
    if proc.returncode != 0 or any(line.startswith('ERROR:') for line in output.splitlines()):
        raise ValueError(output[-20000:] or 'Erro de sintaxe Prolog.')


def _revision(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _read_terms_from_files(root: Path, rel_paths):
    abs_paths = [str((root / rel).resolve()) for rel in rel_paths]
    with arquivo_prolog_temporario(_READER_PL) as reader:
        proc = executar_processo(
            [swipl_executavel(), '-q', '-f', 'none', '-s', str(reader), '--', *abs_paths],
            root,
            30,
        )
    stdout = proc.stdout or ''
    stderr = proc.stderr or ''
    if proc.returncode != 0 or any(line.startswith('ERROR:') for line in stderr.splitlines()):
        raise ValueError(stderr.strip() or stdout.strip() or 'Falha ao ler bases Prolog.')
    raw_map = json.loads(stdout)
    return {rel: raw_map.get(abs_path, []) for rel, abs_path in zip(rel_paths, abs_paths)}


def compute_vereditos(modelo: dict):
    dogma_ids = {d['id'] for d in modelo.get('dogmas', [])}
    fontes = {f['id']: f for f in modelo.get('fontes', [])}
    pressuposto_ids = {p['id'] for p in modelo.get('pressupostos', [])}
    revelacao_ids = {r['id'] for r in modelo.get('revelacoes', [])}

    def fonte_aprovada(fid: str) -> bool:
        f = fontes.get(fid)
        return bool(f and f.get('url', '') != '' and f.get('aprovado_manual'))

    definicoes_por_dogma = {}
    for d in modelo.get('definicoes', []):
        definicoes_por_dogma.setdefault(d['dogma_id'], []).append(d)

    dogma_fontes_set = {df['dogma_id'] for df in modelo.get('dogma_fontes', [])}
    press_ess_por_dogma = {}
    for pe in modelo.get('pressupostos_essenciais', []):
        press_ess_por_dogma.setdefault(pe['dogma_id'], []).append(pe['pressuposto_id'])
    rev_por_dogma = {}
    for dr in modelo.get('dogma_revelacoes', []):
        rev_por_dogma.setdefault(dr['dogma_id'], []).append(dr['revelacao_id'])
    suportes_set = {s['dogma_id'] for s in modelo.get('suportes_biblicos', [])}
    fundamentos_set = {fa['dogma_id'] for fa in modelo.get('fundamentos_axiomaticos', [])}
    objecoes_por_dogma = {}
    for o in modelo.get('objecoes', []):
        objecoes_por_dogma.setdefault(o['dogma_id'], []).append(o)

    all_ids = sorted(
        dogma_ids
        | set(definicoes_por_dogma)
        | set(press_ess_por_dogma)
        | set(rev_por_dogma)
        | set(objecoes_por_dogma)
    )

    vereditos = {}
    diagnosticos = {}
    for did in all_ids:
        alerts = []
        if did not in dogma_ids:
            vereditos[did] = 'nao_modelado'
            alerts.append('Dogma não cadastrado em magisterio_definicoes.pl.')
            diagnosticos[did] = alerts
            continue

        defs = definicoes_por_dogma.get(did, [])
        for dfn in defs:
            if not fonte_aprovada(dfn.get('fonte_id', '')):
                alerts.append(
                    f"Definição referencia fonte '{dfn.get('fonte_id', '')}' sem aprovação manual ou URL."
                )
        for pid in press_ess_por_dogma.get(did, []):
            if pid not in pressuposto_ids:
                alerts.append(f"Pressuposto essencial '{pid}' não cadastrado.")
        for rid in rev_por_dogma.get(did, []):
            if rid not in revelacao_ids:
                alerts.append(f"Revelação base '{rid}' não cadastrada.")
        objs = objecoes_por_dogma.get(did, [])
        for obj in objs:
            if not str(obj.get('resolucao', '')).strip():
                alerts.append(f"Objeção '{obj.get('argumento', '')}' sem resolução.")

        def_aprovada = any(fonte_aprovada(dfn.get('fonte_id', '')) for dfn in defs)
        tem_parcial = (
            did in suportes_set
            or did in dogma_fontes_set
            or bool(press_ess_por_dogma.get(did))
            or bool(rev_por_dogma.get(did))
            or did in fundamentos_set
        )

        if alerts:
            veredito = 'conflito_nos_dados'
        elif def_aprovada and objs:
            veredito = 'definicao_magisterial_resistente'
        elif def_aprovada:
            veredito = 'definicao_magisterial_presente'
        elif tem_parcial:
            veredito = 'incompleto'
        else:
            veredito = 'nao_modelado'

        vereditos[did] = veredito
        diagnosticos[did] = alerts

    return vereditos, diagnosticos


def load_prolog_model(root: Path) -> dict:
    root = Path(root).resolve()
    revisoes = {}
    for rel in PROLOG_FILES:
        path = root / rel
        if path.is_file():
            revisoes[rel] = _revision(path.read_bytes())

    terms_by_file = _read_terms_from_files(root, PROLOG_FILES)

    # 1. magisterio_definicoes.pl
    significados = {}
    dogmas = []
    for t in terms_by_file['bases/nucleo/magisterio_definicoes.pl']:
        if t['pred'] == 'significado':
            significados[t['id']] = t['texto']
    for t in terms_by_file['bases/nucleo/magisterio_definicoes.pl']:
        if t['pred'] == 'dogma':
            dogmas.append({
                'id': t['id'],
                'nome': t['nome'],
                'significado': significados.get(t['id'], ''),
            })

    # 2. definicoes_dogmaticas.pl
    definicoes = [
        {
            'dogma_id': t['dogma_id'],
            'texto': t['texto'],
            'fonte_id': t['fonte_id'],
            'grau': t['grau'],
            'conexao_revelacao': t['conexao_revelacao'],
        }
        for t in terms_by_file['bases/nucleo/definicoes_dogmaticas.pl']
        if t['pred'] == 'definicao_dogmatica'
    ]

    # 3. fontes_magisteriais.pl
    fontes_map = {}
    fontes = []
    dogma_fontes = []
    citacoes_por_fonte = {}
    status_por_fonte = {}
    for t in terms_by_file['bases/nucleo/fontes_magisteriais.pl']:
        pred = t['pred']
        if pred == 'fonte_magisterial':
            entry = {
                'id': t['id'],
                'titulo': t['titulo'],
                'autor': t['autor'],
                'ano': t['ano'],
                'referencia': t['referencia'],
                'url': t['url'],
                'aprovado_manual': False,
                'status_revisao': '',
                'citacoes': [],
            }
            fontes_map[t['id']] = entry
            fontes.append(entry)
        elif pred == 'dogma_fonte':
            dogma_fontes.append({
                'dogma_id': t['dogma_id'],
                'fonte_id': t['fonte_id'],
                'papel': t['papel'],
                'nota': t['nota'],
            })
        elif pred == 'citacao_fonte':
            citacoes_por_fonte.setdefault(t['fonte_id'], []).append({
                'referencia': t['referencia'],
                'texto': t['texto'],
            })
        elif pred == 'status_revisao':
            status_por_fonte[t['fonte_id']] = t['status']

    for f in fontes:
        st = status_por_fonte.get(f['id'], '')
        f['status_revisao'] = st
        f['aprovado_manual'] = st == 'aprovado_manual'
        f['citacoes'] = citacoes_por_fonte.get(f['id'], [])

    # 4. pressupostos.pl
    pressupostos = []
    pressupostos_essenciais = []
    for t in terms_by_file['bases/revelacao/pressupostos.pl']:
        if t['pred'] == 'pressuposto_assentimento':
            pressupostos.append({
                'id': t['id'],
                'nivel': t['nivel'],
                'papel': t['papel'],
                'proposicao': t['proposicao'],
            })
        elif t['pred'] == 'pressuposto_essencial':
            pressupostos_essenciais.append({
                'dogma_id': t['dogma_id'],
                'pressuposto_id': t['pressuposto_id'],
            })

    # 5. revelacao.pl
    revelacoes = []
    dogma_revelacoes = []
    for t in terms_by_file['bases/revelacao/revelacao.pl']:
        if t['pred'] == 'revelacao_base':
            revelacoes.append({
                'id': t['id'],
                'proposicao': t['proposicao'],
                'tipo': t['tipo'],
            })
        elif t['pred'] == 'dogma_explica_revelacao':
            dogma_revelacoes.append({
                'dogma_id': t['dogma_id'],
                'revelacao_id': t['revelacao_id'],
                'modo': t['modo'],
                'nota': t['nota'],
            })

    # 6. magisterio_suportes.pl
    suportes_biblicos = []
    fundamentos_axiomaticos = []
    suportes_documentos = []
    concilios = []
    for t in terms_by_file['bases/sustentacao/magisterio_suportes.pl']:
        pred = t['pred']
        if pred == 'suporte':
            suportes_biblicos.append({
                'dogma_id': t['dogma_id'],
                'livro': t['livro'],
                'capitulo': t['capitulo'],
                'versiculo': t['versiculo'],
            })
        elif pred == 'fundamento_axiomatico':
            fundamentos_axiomaticos.append({
                'dogma_id': t['dogma_id'],
                'texto': t['texto'],
            })
        elif pred == 'suporte_documento':
            suportes_documentos.append({
                'dogma_id': t['dogma_id'],
                'documento': t['documento'],
            })
        elif pred == 'concilio':
            concilios.append({
                'dogma_id': t['dogma_id'],
                'concilio': t['concilio'],
            })

    # 7. objecoes.pl
    heresias = {}
    suportes_arg = {}
    resolucoes = {}
    raw_objecoes = []
    for t in terms_by_file['bases/debate/objecoes.pl']:
        pred = t['pred']
        if pred == 'objecao':
            raw_objecoes.append(t)
        elif pred == 'tipo_heresia':
            heresias[t['argumento']] = (t['nome'], t['periodo'])
        elif pred == 'suporte_argumento':
            suportes_arg[t['argumento']] = t['fonte']
        elif pred == 'resolucao':
            resolucoes[t['argumento']] = t['texto']

    objecoes = []
    for o in raw_objecoes:
        arg = o['argumento']
        nome_her, periodo_her = heresias.get(arg, ('', ''))
        objecoes.append({
            'dogma_id': o['dogma_id'],
            'livro': o['livro'],
            'capitulo': o['capitulo'],
            'versiculo': o['versiculo'],
            'argumento': arg,
            'tipo_heresia': nome_her,
            'periodo_heresia': periodo_her,
            'suporte_argumento': suportes_arg.get(arg, ''),
            'resolucao': resolucoes.get(arg, ''),
        })

    modelo = {
        'dogmas': dogmas,
        'definicoes': definicoes,
        'fontes': fontes,
        'dogma_fontes': dogma_fontes,
        'pressupostos': pressupostos,
        'pressupostos_essenciais': pressupostos_essenciais,
        'revelacoes': revelacoes,
        'dogma_revelacoes': dogma_revelacoes,
        'suportes_biblicos': suportes_biblicos,
        'fundamentos_axiomaticos': fundamentos_axiomaticos,
        'suportes_documentos': suportes_documentos,
        'concilios': concilios,
        'objecoes': objecoes,
    }
    vereditos, diagnosticos = compute_vereditos(modelo)
    return {
        'modelo': modelo,
        'revisoes': revisoes,
        'vereditos': vereditos,
        'diagnosticos': diagnosticos,
    }


def _check_ident(value, label, strict_dogma=False):
    if not isinstance(value, str) or not value:
        raise ValueError(f'{label}: identificador obrigatório.')
    pattern = DOGMA_ID_RE if strict_dogma else IDENT_RE
    if not pattern.match(value):
        if strict_dogma:
            raise ValueError(
                f"{label} '{value}' inválido: use apenas letras minúsculas sem acento, dígitos e sublinhado, iniciando com letra."
            )
        raise ValueError(f"{label} '{value}' inválido: não use espaços nem pontuação de sintaxe Prolog.")


def _check_str(value, label, required=False):
    if not isinstance(value, str):
        raise ValueError(f'{label}: deve ser texto.')
    if required and not value.strip():
        raise ValueError(f'{label}: campo obrigatório.')


def _check_passage(item, label):
    _check_str(item.get('livro', ''), f'{label} (livro)', required=True)
    for key in ('capitulo', 'versiculo'):
        val = item.get(key)
        if isinstance(val, bool) or not isinstance(val, int) or val < 1:
            raise ValueError(f'{label} ({key}): informe um inteiro >= 1.')


def validate_prolog_model(modelo: dict):
    if not isinstance(modelo, dict):
        raise ValueError('Modelo Prolog inválido.')

    required_lists = (
        'dogmas', 'definicoes', 'fontes', 'dogma_fontes',
        'pressupostos', 'pressupostos_essenciais',
        'revelacoes', 'dogma_revelacoes',
        'suportes_biblicos', 'fundamentos_axiomaticos',
        'suportes_documentos', 'concilios', 'objecoes',
    )
    for key in required_lists:
        if not isinstance(modelo.get(key), list):
            raise ValueError(f'Campo {key} deve ser uma lista.')

    dogma_ids = set()
    for d in modelo['dogmas']:
        if not isinstance(d, dict):
            raise ValueError('Item de dogma inválido.')
        did = d.get('id', '')
        _check_ident(did, 'ID do dogma', strict_dogma=True)
        if did in dogma_ids:
            raise ValueError(f"Dogma duplicado: '{did}'.")
        dogma_ids.add(did)
        _check_str(d.get('nome', ''), f'{did}: nome', required=True)
        _check_str(d.get('significado', ''), f'{did}: significado')

    fonte_ids = set()
    for f in modelo['fontes']:
        if not isinstance(f, dict):
            raise ValueError('Item de fonte inválido.')
        fid = f.get('id', '')
        _check_ident(fid, 'ID da fonte')
        if fid in fonte_ids:
            raise ValueError(f"Fonte duplicada: '{fid}'.")
        fonte_ids.add(fid)
        for field, req in (('titulo', True), ('autor', True), ('ano', False), ('referencia', False), ('url', False)):
            _check_str(f.get(field, ''), f'{fid}: {field}', required=req)
        url = f.get('url', '').strip()
        if url and urlsplit(url).scheme.lower() not in ('http', 'https'):
            raise ValueError(f"{fid}: URL pública deve começar com https:// ou http://.")
        if not isinstance(f.get('aprovado_manual', False), bool):
            raise ValueError(f'{fid}: aprovado_manual deve ser booleano.')
        citacoes = f.get('citacoes', [])
        if not isinstance(citacoes, list):
            raise ValueError(f'{fid}: citações inválidas.')
        for c in citacoes:
            if not isinstance(c, dict):
                raise ValueError(f'{fid}: citação inválida.')
            _check_str(c.get('referencia', ''), f'{fid}: referência da citação')
            _check_str(c.get('texto', ''), f'{fid}: texto da citação', required=True)

    press_ids = set()
    for p in modelo['pressupostos']:
        if not isinstance(p, dict):
            raise ValueError('Item de pressuposto inválido.')
        pid = p.get('id', '')
        _check_ident(pid, 'ID do pressuposto')
        if pid in press_ids:
            raise ValueError(f"Pressuposto duplicado: '{pid}'.")
        press_ids.add(pid)
        if p.get('nivel') not in NIVEIS_PRESSUPOSTO:
            raise ValueError(f"{pid}: nível de pressuposto inválido ({p.get('nivel')}).")
        _check_str(p.get('papel', ''), f'{pid}: papel', required=True)
        _check_str(p.get('proposicao', ''), f'{pid}: proposição', required=True)

    rev_ids = set()
    for r in modelo['revelacoes']:
        if not isinstance(r, dict):
            raise ValueError('Item de revelação inválido.')
        rid = r.get('id', '')
        _check_ident(rid, 'ID da revelação')
        if rid in rev_ids:
            raise ValueError(f"Revelação duplicada: '{rid}'.")
        rev_ids.add(rid)
        if r.get('tipo') not in TIPOS_REVELACAO:
            raise ValueError(f"{rid}: tipo de revelação inválido ({r.get('tipo')}).")
        _check_str(r.get('proposicao', ''), f'{rid}: proposição', required=True)

    seen_def_dogmas = set()
    for dfn in modelo['definicoes']:
        if not isinstance(dfn, dict):
            raise ValueError('Definição dogmática inválida.')
        did = dfn.get('dogma_id', '')
        if did not in dogma_ids:
            raise ValueError(f"Definição referencia dogma inexistente: '{did}'.")
        if did in seen_def_dogmas:
            raise ValueError(f"Dogma '{did}' possui mais de uma definição dogmática.")
        seen_def_dogmas.add(did)
        fid = dfn.get('fonte_id', '')
        if fid not in fonte_ids:
            raise ValueError(f"Definição de '{did}' referencia fonte inexistente: '{fid}'.")
        if dfn.get('grau') not in GRAUS:
            raise ValueError(f"Definição de '{did}': grau inválido ({dfn.get('grau')}).")
        _check_str(dfn.get('texto', ''), f'{did}: texto da definição', required=True)
        _check_str(dfn.get('conexao_revelacao', ''), f'{did}: conexão com a revelação', required=True)

    for df in modelo['dogma_fontes']:
        if not isinstance(df, dict):
            raise ValueError('Vínculo dogma-fonte inválido.')
        if df.get('dogma_id') not in dogma_ids:
            raise ValueError(f"Vínculo dogma_fonte referencia dogma inexistente: '{df.get('dogma_id')}'.")
        if df.get('fonte_id') not in fonte_ids:
            raise ValueError(f"Vínculo dogma_fonte referencia fonte inexistente: '{df.get('fonte_id')}'.")
        _check_str(df.get('papel', ''), 'papel da fonte', required=True)
        _check_str(df.get('nota', ''), 'nota da fonte')

    for pe in modelo['pressupostos_essenciais']:
        if not isinstance(pe, dict):
            raise ValueError('Vínculo de pressuposto inválido.')
        if pe.get('dogma_id') not in dogma_ids:
            raise ValueError(f"Pressuposto essencial referencia dogma inexistente: '{pe.get('dogma_id')}'.")
        if pe.get('pressuposto_id') not in press_ids:
            raise ValueError(f"Pressuposto essencial referencia pressuposto inexistente: '{pe.get('pressuposto_id')}'.")

    for dr in modelo['dogma_revelacoes']:
        if not isinstance(dr, dict):
            raise ValueError('Vínculo de revelação inválido.')
        if dr.get('dogma_id') not in dogma_ids:
            raise ValueError(f"Vínculo dogma_explica_revelacao referencia dogma inexistente: '{dr.get('dogma_id')}'.")
        if dr.get('revelacao_id') not in rev_ids:
            raise ValueError(f"Vínculo dogma_explica_revelacao referencia revelação inexistente: '{dr.get('revelacao_id')}'.")
        _check_str(dr.get('modo', ''), 'modo de explicitação', required=True)
        _check_str(dr.get('nota', ''), 'nota da revelação')

    for s in modelo['suportes_biblicos']:
        if not isinstance(s, dict) or s.get('dogma_id') not in dogma_ids:
            raise ValueError(f"Suporte bíblico referencia dogma inexistente: '{s.get('dogma_id') if isinstance(s, dict) else ''}'.")
        _check_passage(s, f"Suporte bíblico de '{s['dogma_id']}'")

    for fa in modelo['fundamentos_axiomaticos']:
        if not isinstance(fa, dict) or fa.get('dogma_id') not in dogma_ids:
            raise ValueError('Fundamento axiomático referencia dogma inexistente.')
        _check_str(fa.get('texto', ''), f"Fundamento axiomático de '{fa['dogma_id']}'", required=True)

    for sd in modelo['suportes_documentos']:
        if not isinstance(sd, dict) or sd.get('dogma_id') not in dogma_ids:
            raise ValueError('Documento de apoio referencia dogma inexistente.')
        _check_str(sd.get('documento', ''), f"Documento de apoio de '{sd['dogma_id']}'", required=True)

    for c in modelo['concilios']:
        if not isinstance(c, dict) or c.get('dogma_id') not in dogma_ids:
            raise ValueError('Concílio referencia dogma inexistente.')
        _check_str(c.get('concilio', ''), f"Concílio de '{c['dogma_id']}'", required=True)

    for o in modelo['objecoes']:
        if not isinstance(o, dict) or o.get('dogma_id') not in dogma_ids:
            raise ValueError('Objeção referencia dogma inexistente.')
        _check_ident(o.get('argumento', ''), f"Argumento de objeção em '{o['dogma_id']}'")
        _check_passage(o, f"Objeção '{o['argumento']}'")
        for field in ('tipo_heresia', 'periodo_heresia', 'suporte_argumento', 'resolucao'):
            _check_str(o.get(field, ''), f"Objeção '{o['argumento']}' ({field})")


def format_quoted(value: str) -> str:
    escaped = (
        value
        .replace('\\', '\\\\')
        .replace("'", "\\'")
        .replace('\r', '\\r')
        .replace('\n', '\\n')
        .replace('\t', '\\t')
    )
    return f"'{escaped}'"


def format_atom(value: str) -> str:
    if SIMPLE_ATOM_RE.fullmatch(value):
        return value
    return format_quoted(value)


def _norm_fontes(fontes):
    out = []
    for f in fontes:
        st = 'aprovado_manual' if f.get('aprovado_manual') else (
            '' if f.get('status_revisao') == 'aprovado_manual' else f.get('status_revisao', '')
        )
        out.append({
            'id': f['id'],
            'titulo': f['titulo'],
            'autor': f['autor'],
            'ano': f.get('ano', ''),
            'referencia': f.get('referencia', ''),
            'url': f.get('url', ''),
            'status': st,
            'citacoes': [{'referencia': c.get('referencia', ''), 'texto': c['texto']} for c in f.get('citacoes', [])],
        })
    return out


def _file_slice(rel_path: str, modelo: dict):
    if rel_path == 'bases/nucleo/magisterio_definicoes.pl':
        return [(d['id'], d['nome'], d.get('significado', '')) for d in modelo['dogmas']]
    if rel_path == 'bases/nucleo/definicoes_dogmaticas.pl':
        return [
            (d['dogma_id'], d['texto'], d['fonte_id'], d['grau'], d['conexao_revelacao'])
            for d in modelo['definicoes']
        ]
    if rel_path == 'bases/nucleo/fontes_magisteriais.pl':
        return {
            'fontes': _norm_fontes(modelo['fontes']),
            'dogma_fontes': [
                (df['dogma_id'], df['fonte_id'], df['papel'], df.get('nota', ''))
                for df in modelo['dogma_fontes']
            ],
        }
    if rel_path == 'bases/revelacao/pressupostos.pl':
        return {
            'pressupostos': [
                (p['id'], p['nivel'], p['papel'], p['proposicao'])
                for p in modelo['pressupostos']
            ],
            'essenciais': [
                (pe['dogma_id'], pe['pressuposto_id'])
                for pe in modelo['pressupostos_essenciais']
            ],
        }
    if rel_path == 'bases/revelacao/revelacao.pl':
        return {
            'revelacoes': [
                (r['id'], r['proposicao'], r['tipo'])
                for r in modelo['revelacoes']
            ],
            'explica': [
                (dr['dogma_id'], dr['revelacao_id'], dr['modo'], dr.get('nota', ''))
                for dr in modelo['dogma_revelacoes']
            ],
        }
    if rel_path == 'bases/sustentacao/magisterio_suportes.pl':
        return {
            'suportes': [
                (s['dogma_id'], s['livro'], s['capitulo'], s['versiculo'])
                for s in modelo['suportes_biblicos']
            ],
            'fundamentos': [
                (fa['dogma_id'], fa['texto'])
                for fa in modelo['fundamentos_axiomaticos']
            ],
            'documentos': [
                (sd['dogma_id'], sd['documento'])
                for sd in modelo['suportes_documentos']
            ],
            'concilios': [
                (c['dogma_id'], c['concilio'])
                for c in modelo['concilios']
            ],
        }
    if rel_path == 'bases/debate/objecoes.pl':
        return [
            (
                o['dogma_id'], o['livro'], o['capitulo'], o['versiculo'],
                o['argumento'], o.get('tipo_heresia', ''), o.get('periodo_heresia', ''),
                o.get('suporte_argumento', ''), o.get('resolucao', ''),
            )
            for o in modelo['objecoes']
        ]
    raise ValueError(f'Arquivo desconhecido: {rel_path}')


def render_file(rel_path: str, modelo: dict) -> str:
    if rel_path == 'bases/nucleo/magisterio_definicoes.pl':
        lines = [
            '% ==============================================================================',
            '% ARQUIVO: magisterio_definicoes.pl',
            '% DESCRIÇÃO: Definições essenciais dos dogmas da Igreja Católica.',
            '%            Cada dogma possui: identificador, nome legível e significado teológico.',
            '% ==============================================================================',
            '',
            ':- discontiguous dogma/2.',
            ':- discontiguous significado/2.',
            '',
        ]
        for d in modelo['dogmas']:
            lines.append(f"dogma({format_atom(d['id'])}, {format_quoted(d['nome'])}).")
        lines.append('')
        for d in modelo['dogmas']:
            sig = d.get('significado', '')
            if sig:
                lines.append(f"significado({format_atom(d['id'])}, {format_quoted(sig)}).")
        lines.append('')
        return '\n'.join(lines)

    if rel_path == 'bases/nucleo/definicoes_dogmaticas.pl':
        lines = [
            '% ==============================================================================',
            '% ARQUIVO: definicoes_dogmaticas.pl',
            '% DESCRIÇÃO: Definições dogmáticas aprovadas manualmente e ligadas a fontes.',
            '% ==============================================================================',
            '',
            ':- discontiguous definicao_dogmatica/5.',
            '',
        ]
        for dfn in modelo['definicoes']:
            lines.extend([
                'definicao_dogmatica(',
                f"    {format_atom(dfn['dogma_id'])},",
                f"    {format_quoted(dfn['texto'])},",
                f"    {format_atom(dfn['fonte_id'])},",
                f"    {format_atom(dfn['grau'])},",
                f"    {format_quoted(dfn['conexao_revelacao'])}",
                ').',
                '',
            ])
        return '\n'.join(lines)

    if rel_path == 'bases/nucleo/fontes_magisteriais.pl':
        lines = [
            '% ==============================================================================',
            '% ARQUIVO: fontes_magisteriais.pl',
            '% DESCRIÇÃO: Fontes magisteriais aprovadas manualmente para sustentar dogmas.',
            '% ==============================================================================',
            '',
            ':- discontiguous fonte_magisterial/6.',
            ':- discontiguous dogma_fonte/4.',
            ':- discontiguous citacao_fonte/3.',
            ':- discontiguous status_revisao/2.',
            '',
        ]
        for f in _norm_fontes(modelo['fontes']):
            fid = format_atom(f['id'])
            lines.extend([
                'fonte_magisterial(',
                f"    {fid},",
                f"    {format_quoted(f['titulo'])},",
                f"    {format_quoted(f['autor'])},",
                f"    {format_quoted(f['ano'])},",
                f"    {format_quoted(f['referencia'])},",
                f"    {format_quoted(f['url'])}",
                ').',
            ])
            for c in f['citacoes']:
                lines.extend([
                    'citacao_fonte(',
                    f"    {fid},",
                    f"    {format_quoted(c['referencia'])},",
                    f"    {format_quoted(c['texto'])}",
                    ').',
                ])
            if f['status']:
                lines.append(f"status_revisao({fid}, {format_atom(f['status'])}).")
            lines.append('')
        for df in modelo['dogma_fontes']:
            lines.extend([
                'dogma_fonte(',
                f"    {format_atom(df['dogma_id'])},",
                f"    {format_atom(df['fonte_id'])},",
                f"    {format_atom(df['papel'])},",
                f"    {format_quoted(df.get('nota', ''))}",
                ').',
                '',
            ])
        return '\n'.join(lines)

    if rel_path == 'bases/revelacao/pressupostos.pl':
        lines = [
            '% ==============================================================================',
            '% ARQUIVO: pressupostos.pl',
            '% DESCRIÇÃO: Pressupostos de assentimento e vínculos essenciais por dogma.',
            '% ==============================================================================',
            '',
            ':- discontiguous pressuposto_assentimento/4.',
            ':- discontiguous pressuposto_essencial/2.',
            '',
        ]
        for p in modelo['pressupostos']:
            lines.extend([
                'pressuposto_assentimento(',
                f"    {format_atom(p['id'])},",
                f"    {format_atom(p['nivel'])},",
                f"    {format_quoted(p['papel'])},",
                f"    {format_quoted(p['proposicao'])}",
                ').',
                '',
            ])
        for pe in modelo['pressupostos_essenciais']:
            lines.append(
                f"pressuposto_essencial({format_atom(pe['dogma_id'])}, {format_atom(pe['pressuposto_id'])})."
            )
        lines.append('')
        return '\n'.join(lines)

    if rel_path == 'bases/revelacao/revelacao.pl':
        lines = [
            '% ==============================================================================',
            '% ARQUIVO: revelacao.pl',
            '% DESCRIÇÃO: Verdades reveladas de base e relações de explicitação dogmática.',
            '% ==============================================================================',
            '',
            ':- discontiguous revelacao_base/3.',
            ':- discontiguous dogma_explica_revelacao/4.',
            '',
        ]
        for r in modelo['revelacoes']:
            lines.extend([
                'revelacao_base(',
                f"    {format_atom(r['id'])},",
                f"    {format_quoted(r['proposicao'])},",
                f"    {format_atom(r['tipo'])}",
                ').',
                '',
            ])
        for dr in modelo['dogma_revelacoes']:
            lines.extend([
                'dogma_explica_revelacao(',
                f"    {format_atom(dr['dogma_id'])},",
                f"    {format_atom(dr['revelacao_id'])},",
                f"    {format_atom(dr['modo'])},",
                f"    {format_quoted(dr.get('nota', ''))}",
                ').',
                '',
            ])
        return '\n'.join(lines)

    if rel_path == 'bases/sustentacao/magisterio_suportes.pl':
        lines = [
            '% ==============================================================================',
            '% ARQUIVO: magisterio_suportes.pl',
            '% DESCRIÇÃO: Suportes complementares dos dogmas (Escritura, documentos e concílios).',
            '% ==============================================================================',
            '',
            ':- discontiguous suporte/2.',
            ':- discontiguous fundamento_axiomatico/2.',
            ':- discontiguous suporte_documento/2.',
            ':- discontiguous concilio/2.',
            '',
        ]
        for s in modelo['suportes_biblicos']:
            lines.append(
                f"suporte({format_atom(s['dogma_id'])}, passagem({format_atom(s['livro'])}, {s['capitulo']}, {s['versiculo']}))."
            )
        if modelo['suportes_biblicos']:
            lines.append('')
        for fa in modelo['fundamentos_axiomaticos']:
            lines.append(
                f"fundamento_axiomatico({format_atom(fa['dogma_id'])}, {format_quoted(fa['texto'])})."
            )
        if modelo['fundamentos_axiomaticos']:
            lines.append('')
        for sd in modelo['suportes_documentos']:
            lines.append(
                f"suporte_documento({format_atom(sd['dogma_id'])}, {format_quoted(sd['documento'])})."
            )
        if modelo['suportes_documentos']:
            lines.append('')
        for c in modelo['concilios']:
            lines.append(
                f"concilio({format_atom(c['dogma_id'])}, {format_quoted(c['concilio'])})."
            )
        lines.append('')
        return '\n'.join(lines)

    if rel_path == 'bases/debate/objecoes.pl':
        lines = [
            '% ==============================================================================',
            '% ARQUIVO: objecoes.pl',
            '% DESCRIÇÃO: Objeções teológicas contra dogmas com resoluções.',
            '% ==============================================================================',
            '',
            ':- discontiguous objecao/3.',
            ':- discontiguous tipo_heresia/3.',
            ':- discontiguous suporte_argumento/2.',
            ':- discontiguous resolucao/2.',
            '',
        ]
        for o in modelo['objecoes']:
            lines.append(
                f"objecao({format_atom(o['dogma_id'])}, passagem({format_atom(o['livro'])}, {o['capitulo']}, {o['versiculo']}), {format_atom(o['argumento'])})."
            )
        lines.append('')

        seen_her = set()
        seen_sup = set()
        seen_res = set()
        for o in modelo['objecoes']:
            arg = o['argumento']
            arg_atom = format_atom(arg)
            nome_her = o.get('tipo_heresia', '')
            per_her = o.get('periodo_heresia', '')
            if (nome_her or per_her) and arg not in seen_her:
                seen_her.add(arg)
                lines.append(f"tipo_heresia({arg_atom}, {format_quoted(nome_her)}, {format_quoted(per_her)}).")
            sup = o.get('suporte_argumento', '')
            if sup and arg not in seen_sup:
                seen_sup.add(arg)
                lines.append(f"suporte_argumento({arg_atom}, {format_quoted(sup)}).")
        lines.append('')
        for o in modelo['objecoes']:
            arg = o['argumento']
            res = o.get('resolucao', '')
            if res and arg not in seen_res:
                seen_res.add(arg)
                lines.append(f"resolucao({format_atom(arg)}, {format_quoted(res)}).")
        lines.append('')
        return '\n'.join(lines)

    raise ValueError(f'Arquivo desconhecido: {rel_path}')


def _default_check_syntax(root: Path, rendered: str):
    verificar_sintaxe_prolog(root, rendered)


def save_prolog_model(root: Path, modelo: dict, expected_revisoes: dict, check_syntax_fn=None) -> dict:
    root = Path(root).resolve()
    if not isinstance(expected_revisoes, dict):
        raise ValueError('Revisões esperadas inválidas.')

    validate_prolog_model(modelo)
    current = load_prolog_model(root)
    current_modelo = current['modelo']
    current_revisoes = current['revisoes']

    changed_files = [
        rel for rel in PROLOG_FILES
        if _file_slice(rel, modelo) != _file_slice(rel, current_modelo)
    ]

    if not changed_files:
        vereditos, diagnosticos = compute_vereditos(current_modelo)
        return {
            'revisoes': current_revisoes,
            'arquivos_alterados': [],
            'vereditos': vereditos,
            'diagnosticos': diagnosticos,
        }

    for rel in changed_files:
        if expected_revisoes.get(rel) != current_revisoes.get(rel):
            raise ValueError(f'O arquivo {rel} mudou fora do editor. Recarregue antes de salvar para preservar as alterações.')

    syntax_checker = check_syntax_fn or (lambda content: _default_check_syntax(root, content))
    rendered_by_file = {}
    for rel in changed_files:
        rendered = render_file(rel, modelo)
        syntax_checker(rendered)
        rendered_by_file[rel] = rendered

    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    new_revisoes = dict(current_revisoes)

    for rel, content in rendered_by_file.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.is_file():
            previous = path.read_bytes()
            backup = root / '.editor-local/backups' / stamp / rel
            backup.parent.mkdir(parents=True, exist_ok=True)
            backup.write_bytes(previous)
            mode = path.stat().st_mode
        else:
            mode = 0o644

        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
            staged = Path(temp.name)
            temp.write(content.encode('utf-8'))
        try:
            staged.chmod(mode)
            staged.replace(path)
        finally:
            staged.unlink(missing_ok=True)
        new_revisoes[rel] = _revision(path.read_bytes())

    vereditos, diagnosticos = compute_vereditos(modelo)
    return {
        'revisoes': new_revisoes,
        'arquivos_alterados': changed_files,
        'vereditos': vereditos,
        'diagnosticos': diagnosticos,
    }
