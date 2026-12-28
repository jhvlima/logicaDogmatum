% ======================================================================
% tests/tracador_tests.pl
% Testes unitários para o módulo tracador.pl (versão simplificada)
% Uso: swipl -s tests/tracador_tests.pl
% ======================================================================

% Carrega as bases e o motor
:- dynamic dogma/2.
:- dynamic definicao_dogmatica/5.
:- dynamic fonte_magisterial/6.
:- dynamic status_revisao/2.
:- dynamic objecao/3.
:- dynamic resolucao/2.
:- use_module(library(dif)).
:- consult('../main.pl').

% ======================================================================
% Testes manuais
% ======================================================================

main :-
    write('=== TESTES DO TRAÇADOR ==='), nl,
    test1,
    test2,
    test3,
    test4,
    test5,
    test6,
    test7,
    test8,
    test9,
    test10,
    test11,
    test12,
    test13,
    test14,
    test15,
    test16,
    test17,
    test18,
    test19,
    test20,
    write('=== TODOS OS TESTES PASSARAM ==='), nl,
    halt.

% Teste 1: tracar_dogma para 'trindade' retorna veredito resistente
test1 :-
    write('Teste 1: Trindade deve retornar veredito resistente... '),
    tracar_dogma(trindade, Veredito, Prova),
    Veredito = definicao_magisterial_resistente,
    get_dict(sustentacao, Prova, Sustentacao),
    get_dict(biblicos, Sustentacao, Biblicos),
    length(Biblicos, N),
    N > 0,
    write('PASSOU'), nl.

% Teste 2: dogma sem definição magisterial aprovada retorna nao_modelado
test2 :-
    write('Teste 2: Unidade de Deus nao modelada... '),
    tracar_dogma(unidade_deus, Veredito, Prova),
    Veredito = nao_modelado,
    get_dict(sustentacao, Prova, Sustentacao),
    get_dict(biblicos, Sustentacao, []),
    write('PASSOU'), nl.

% Teste 3: Estrutura de prova completa com todos os campos
test3 :-
    write('Teste 3: Estrutura de prova completa... '),
    tracar_dogma(trindade, _, Prova),
    get_dict(dogma, Prova, _),
    get_dict(nome, Prova, _),
    get_dict(significado, Prova, _),
    get_dict(definicao_dogmatica, Prova, _),
    get_dict(pressupostos_assentimento, Prova, _),
    get_dict(revelacoes_base, Prova, _),
    get_dict(sustentacao, Prova, _),
    get_dict(axiomas, Prova, _),
    get_dict(referencias_magisteriais, Prova, _),
    get_dict(objecoes, Prova, _),
    get_dict(veredito, Prova, _),
    write('PASSOU'), nl.

% Teste 4: Fontes aprovadas devem ser exportadas para o dogma correto
test4 :-
    write('Teste 4: Referencias magisteriais aprovadas... '),
    tracar_dogma(trindade, _, Prova),
    get_dict(referencias_magisteriais, Prova, Refs),
    length(Refs, N),
    N > 0,
    member(Ref, Refs),
    get_dict(url, Ref, Url),
    Url \== '',
    write('PASSOU'), nl.

% Teste 5: Integridade referencial das fontes magisteriais
test5 :-
    write('Teste 5: Integridade das fontes magisteriais... '),
    forall(
        dogma_fonte(DogmaId, FonteId, _, _),
        (
            dogma(DogmaId, _),
            fonte_magisterial(FonteId, _, _, _, _, Url),
            Url \== '',
            status_revisao(FonteId, aprovado_manual)
        )
    ),
    write('PASSOU'), nl.

% Teste 6: Dogma com definição aprovada e sem objeções retorna presença magisterial
test6 :-
    write('Teste 6: Maternidade Divina com definicao presente... '),
    tracar_dogma(maternidade_divina, Veredito, Prova),
    Veredito = definicao_magisterial_presente,
    get_dict(definicao_dogmatica, Prova, Def),
    get_dict(fonte_aprovada, Def, true),
    write('PASSOU'), nl.

% Teste 7: Definição com fonte inexistente falha na validação de integridade
test7 :-
    write('Teste 7: Fonte inexistente falha integridade... '),
    \+ integridade_definicao_valida(trindade, fonte_inexistente),
    write('PASSOU'), nl.

% Teste 8: Pressupostos e revelações novas são exportados para Trindade
test8 :-
    write('Teste 8: Camadas novas exportadas... '),
    tracar_dogma(trindade, _, Prova),
    get_dict(pressupostos_assentimento, Prova, Pressupostos),
    get_dict(revelacoes_base, Prova, Revelacoes),
    length(Pressupostos, NP),
    length(Revelacoes, NR),
    NP > 0,
    NR > 0,
    write('PASSOU'), nl.

% Teste 9: Integridade referencial das novas camadas
test9 :-
    write('Teste 9: Integridade das novas camadas... '),
    \+ integridade_erro(_),
    write('PASSOU'), nl.

% Teste 10: Conferir um veredito só dá certo para o veredito real do dogma
test10 :-
    write('Teste 10: Veredito conferido bate com o calculado... '),
    veredito_modelagem(trindade, definicao_magisterial_resistente),
    \+ veredito_modelagem(trindade, nao_modelado),
    \+ veredito_modelagem(trindade, incompleto),
    \+ veredito_modelagem(trindade, definicao_magisterial_presente),
    veredito_modelagem(dogma_que_nao_existe, nao_modelado),
    \+ veredito_modelagem(dogma_que_nao_existe, incompleto),
    write('PASSOU'), nl.

% Teste 11: Cada dogma cadastrado tem exatamente um veredito, e a consulta
%           com o dogma livre percorre todos eles
test11 :-
    write('Teste 11: Um veredito por dogma... '),
    forall(dogma(Id, _), findall(V, veredito_modelagem(Id, V), [_])),
    findall(Id, dogma(Id, _), Dogmas),
    findall(Id, veredito_modelagem(Id, _), Percorridos),
    msort(Dogmas, Ordenados),
    msort(Percorridos, Ordenados),
    write('PASSOU'), nl.

% Teste 12: dogma_solido/1 com o dogma livre encontra todos os dogmas sólidos
test12 :-
    write('Teste 12: Dogmas solidos enumerados... '),
    findall(Id, dogma_solido(Id), Solidos),
    memberchk(trindade, Solidos),
    memberchk(maternidade_divina, Solidos),
    \+ memberchk(unidade_deus, Solidos),
    dogma_solido(maternidade_divina),
    \+ dogma_solido(unidade_deus),
    write('PASSOU'), nl.

% Teste 13: Os axiomas que justificam o dogma são exportados com a justificativa
test13 :-
    write('Teste 13: Axiomas exportados com justificativa... '),
    tracar_dogma(redencao, _, Prova),
    get_dict(axiomas, Prova, Axiomas),
    findall(Id, (member(A, Axiomas), get_dict(id, A, Id)), Ids),
    msort(Ids, [biblia_verdadeira, deus_existe, evangelhos_palavra_de_deus]),
    forall(member(A, Axiomas),
           ( get_dict(id, A, Id),
             axioma_def(Id, Descricao, Categorias, Peso),
             get_dict(descricao, A, Descricao),
             get_dict(categorias, A, Categorias),
             get_dict(peso, A, Peso),
             justifica(Id, redencao, Justificativa),
             get_dict(justificativa, A, Justificativa) )),
    % Um dogma sem justificativas cadastradas exporta a lista vazia.
    tracar_dogma(trindade, _, ProvaSemAxiomas),
    get_dict(axiomas, ProvaSemAxiomas, []),
    % Toda justificativa da base aponta para axioma e dogma que existem.
    \+ integridade_erro(justificativa_invalida(_, _)),
    write('PASSOU'), nl.

% Teste 14: Dossiê exemplar da Trindade usa CIC 253-254 como definição,
%           mantém CIC 232 como explicação e exporta metadados de procedência.
test14 :-
    write('Teste 14: Dossie exemplar da Trindade (CIC 253-254 e 232)... '),
    tracar_dogma(trindade, definicao_magisterial_resistente, Prova),
    get_dict(definicao_dogmatica, Prova, Def),
    get_dict(fonte_id, Def, mag_trindade_catecismo_253_254),
    get_dict(status_objecoes, Prova, objecoes_registradas_resolvidas),
    get_dict(referencias_magisteriais, Prova, Refs),
    member(RefDef, Refs),
    get_dict(id, RefDef, mag_trindade_catecismo_253_254),
    get_dict(papel, RefDef, definicao),
    get_dict(tipo_fonte, RefDef, catecismo),
    get_dict(status_revisao, RefDef, aprovado_manual),
    member(RefExp, Refs),
    get_dict(id, RefExp, mag_trindade_catecismo_232),
    get_dict(papel, RefExp, explicacao),
    write('PASSOU'), nl.

% Teste 15: Definição aprovada sem objeções nunca vira "resistente", e distingue
%           objeções não pesquisadas de pesquisa concluída sem registros.
test15 :-
    write('Teste 15: Definicao sem objecoes e status de pesquisa... '),
    tracar_dogma(maternidade_divina, definicao_magisterial_presente, ProvaAntes),
    get_dict(status_objecoes, ProvaAntes, objecoes_nao_pesquisadas),
    setup_call_cleanup(
        assertz(pesquisa_objecoes(maternidade_divina, concluida)),
        ( tracar_dogma(maternidade_divina, VereditoDepois, ProvaDepois),
          VereditoDepois = definicao_magisterial_presente,
          get_dict(status_objecoes, ProvaDepois, objecoes_pesquisadas_nao_registradas) ),
        retractall(pesquisa_objecoes(maternidade_divina, concluida))
    ),
    write('PASSOU'), nl.

% Teste 16: Objeção sem resolução gera falha_encontrada, conflito_nos_dados
%           e status objecoes_registradas_pendentes.
test16 :-
    write('Teste 16: Objecao sem resolucao detectada... '),
    D = teste_tmp_obj_pendente,
    Arg = arg_tmp_sem_resposta,
    setup_call_cleanup(
        ( assertz(dogma(D, 'Dogma Temporario')),
          assertz(definicao_dogmatica(D, 'Texto.', mag_trindade_catecismo_253_254, definitivo, 'Conexao.')),
          assertz(objecao(D, passagem(joao, 1, 1), Arg)) ),
        ( falha_encontrada(D, Arg, passagem(joao, 1, 1)),
          veredito_modelagem(D, conflito_nos_dados),
          status_objecoes(D, objecoes_registradas_pendentes) ),
        ( retractall(objecao(D, _, Arg)),
          retractall(definicao_dogmatica(D, _, _, _, _)),
          retractall(dogma(D, _)) )
    ),
    write('PASSOU'), nl.

% Teste 17: Fonte sem status aprovado_manual falha fonte_aprovada e gera
%           integridade_erro(definicao_sem_fonte_aprovada/2).
test17 :-
    write('Teste 17: Fonte sem revisao manual falha integridade... '),
    D = teste_tmp_fonte_pendente,
    F = fonte_tmp_nao_revisada,
    setup_call_cleanup(
        ( assertz(dogma(D, 'Dogma Temporario Fonte')),
          assertz(fonte_magisterial(F, 'Fonte Teste', 'Autor', '2026', '1', 'https://example.org/fonte')),
          assertz(definicao_dogmatica(D, 'Texto.', F, definitivo, 'Conexao.')) ),
        ( \+ fonte_aprovada(F),
          integridade_erro(definicao_sem_fonte_aprovada(D, F)),
          veredito_modelagem(D, conflito_nos_dados) ),
        ( retractall(definicao_dogmatica(D, _, F, _, _)),
          retractall(fonte_magisterial(F, _, _, _, _, _)),
          retractall(dogma(D, _)) )
    ),
    write('PASSOU'), nl.

% Teste 18: status_objecoes/2 enumera todos os dogmas 1-para-1, e dif/2
%           preserva restrição de desigualdade com variáveis livres.
test18 :-
    write('Teste 18: Variaveis livres (status_objecoes e dif/2)... '),
    forall(dogma(Id, _), findall(S, status_objecoes(Id, S), [_])),
    findall(Id, dogma(Id, _), Dogmas),
    findall(Id, status_objecoes(Id, _), Percorridos),
    msort(Dogmas, Ordenados),
    msort(Percorridos, Ordenados),
    \+ (X1 \= Y1, X1 = pai, Y1 = filho),
    ( dif(X2, Y2), X2 = pai, Y2 = filho ),
    \+ ( dif(X3, Y3), X3 = pai, Y3 = pai ),
    write('PASSOU'), nl.

% Teste 19: Relações tipadas dogma -> dogma são exportadas com justificativa e fonte.
test19 :-
    write('Teste 19: Relacoes dogmaticas tipadas exportadas... '),
    pressupoe_dogma(maternidade_divina, duas_naturezas),
    tracar_dogma(maternidade_divina, _, Prova),
    get_dict(relacoes_dogmaticas, Prova, Rels),
    member(R1, Rels),
    get_dict(alvo, R1, duas_naturezas),
    get_dict(tipo, R1, pressupoe_dogma),
    get_dict(justificativa, R1, J1), J1 \== '',
    get_dict(fonte, R1, F1), F1 \== '',
    member(R2, Rels),
    get_dict(alvo, R2, jesus_deus_essencia),
    get_dict(tipo, R2, pressupoe_dogma),
    write('PASSOU'), nl.

% Teste 20: Validador detecta relação dogmática com alvo ou tipo inválidos.
test20 :-
    write('Teste 20: Integridade de relacoes dogmaticas... '),
    \+ integridade_erro(relacao_dogmatica_invalida(_, _)),
    setup_call_cleanup(
        assertz(relacao_dogmatica(trindade, dogma_inexistente, pressupoe_dogma, 'Teste.', 'Ref.', revisado_editorial)),
        integridade_erro(relacao_dogmatica_invalida(trindade, dogma_inexistente)),
        retractall(relacao_dogmatica(trindade, dogma_inexistente, _, _, _, _))
    ),
    setup_call_cleanup(
        assertz(relacao_dogmatica(trindade, unidade_deus, tipo_invalido, 'Teste.', 'Ref.', revisado_editorial)),
        integridade_erro(relacao_dogmatica_invalida(trindade, unidade_deus)),
        retractall(relacao_dogmatica(trindade, unidade_deus, tipo_invalido, _, _, _))
    ),
    write('PASSOU'), nl.

:- initialization(main).
