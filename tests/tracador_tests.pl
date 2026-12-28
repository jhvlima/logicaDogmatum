% ======================================================================
% tests/tracador_tests.pl
% Testes unitários para o módulo tracador.pl (versão simplificada)
% Uso: swipl -s tests/tracador_tests.pl
% ======================================================================

% Carrega as bases e o motor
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

:- initialization(main).
