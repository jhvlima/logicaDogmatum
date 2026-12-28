% ======================================================================
% tests/terminal_web_tests.pl
% Testes do módulo de apoio ao terminal web (motor/terminal_web.pl).
% Uso: swipl -q -s tests/terminal_web_tests.pl
%
% Sai com código 0 se tudo passou, 1 se algum teste falhou e 2 em caso
% de erro inesperado, para que `npm test` e o CI percebam a falha.
% ======================================================================

% Caminhos relativos a este arquivo: funciona de qualquer pasta de trabalho.
:- consult('../main.pl').
:- use_module('../motor/terminal_web.pl').

% Executa a consulta sem despejar na tela o que ela escreve.
consultar(Texto, Resultado) :-
    with_output_to(string(_), terminal_web_consultar(Texto, Resultado)).

estado(Resultado, Estado) :- get_dict(estado, Resultado, Estado0), Estado0 == Estado.
respostas(Resultado, Respostas) :- get_dict(respostas, Resultado, Respostas0), Respostas0 = Respostas.
erro(Resultado, Mensagem) :- get_dict(erro, Resultado, Mensagem).
passos(Resultado, Passos) :- get_dict(passos, Resultado, Passos).

% Consulta com rastreio (trace). As linhas do passo a passo vão direto para a
% saída padrão, por isso aparecem no meio do relatório dos testes.
rastrear(Texto, Resultado) :-
    with_output_to(string(_), terminal_web_consultar(Texto, true, Resultado)).

% teste(Nome, Objetivo): o teste passa quando Objetivo tem sucesso.

teste('consulta sem variaveis responde true',
      ( consultar("analisar(trindade).", R),
        estado(R, ok),
        respostas(R, ["true"]) )).

teste('ponto final e opcional',
      ( consultar("dogma(trindade, N)", R),
        estado(R, ok),
        respostas(R, [Resposta]),
        sub_string(Resposta, 0, _, _, "N = ") )).

teste('consulta sem solucao devolve lista vazia',
      ( consultar("dogma(dogma_que_nao_existe, _).", R),
        estado(R, ok),
        respostas(R, []) )).

teste('variavel iniciada por _ nao aparece na resposta',
      ( consultar("dogma(trindade, _Nome).", R),
        respostas(R, ["true"]) )).

teste('erro de sintaxe vira mensagem',
      ( consultar("dogma(X", R),
        estado(R, erro),
        erro(R, Mensagem),
        Mensagem \== "" )).

teste('predicado inexistente vira mensagem',
      ( consultar("predicado_que_nao_existe(1).", R),
        estado(R, erro),
        erro(R, Mensagem),
        sub_string(Mensagem, _, _, _, "predicado_que_nao_existe") )).

teste('consulta vazia pede uma consulta',
      ( consultar("   ", R),
        estado(R, erro) )).

teste('consulta sem fim e interrompida pelo limite',
      ( consultar("between(1, inf, X), X < 0.", R),
        estado(R, limite) )).

teste('muitas respostas sao cortadas',
      ( consultar("between(1, inf, X).", R),
        estado(R, mais),
        respostas(R, Respostas),
        length(Respostas, 200) )).

% Os comandos anunciados na mensagem de boas-vindas precisam funcionar.
teste('comandos de boas-vindas funcionam',
      forall(member(Texto, [ "analisar(trindade).",
                             "dogma(X, Desc).",
                             "analisar_tracado(trindade).",
                             "cadeia_axioma(redencao)." ]),
             ( consultar(Texto, R),
               estado(R, ok),
               respostas(R, Respostas),
               Respostas \== [] ))).

teste('sem rastreio nao ha passos',
      ( consultar("dogma(trindade, N).", R),
        passos(R, 0) )).

teste('rastreio mostra Call e Exit e preserva a resposta',
      ( rastrear("dogma(trindade, N).", R),
        estado(R, ok),
        passos(R, 2),
        respostas(R, [Resposta]),
        sub_string(Resposta, 0, _, _, "N = ") )).

teste('rastreio tambem funciona digitando trace',
      ( consultar("trace, dogma(trindade, _).", R),
        estado(R, ok),
        passos(R, Passos),
        Passos > 0 )).

teste('rastreio e desligado ao fim da consulta',
      ( rastrear("dogma(trindade, _).", _),
        \+ tracing,
        current_prolog_flag(debug, false) )).

teste('erro durante o rastreio vira mensagem',
      ( rastrear("predicado_que_nao_existe(1).", R),
        estado(R, erro),
        \+ tracing )).

teste('sugestoes incluem predicados e dogmas',
      ( terminal_web_sugestoes(S),
        memberchk(analisar, S),
        memberchk(cadeia_axioma, S),
        memberchk(trindade, S) )).

executar(Nome, Objetivo, Situacao) :-
    (   catch(Objetivo, Erro, (print_message(error, Erro), fail))
    ->  Situacao = passou
    ;   Situacao = falhou
    ),
    upcase_atom(Situacao, Rotulo),
    format('~w... ~w~n', [Nome, Rotulo]).

main :-
    format('=== TESTES DO TERMINAL WEB ===~n'),
    findall(Situacao,
            ( teste(Nome, Objetivo),
              executar(Nome, Objetivo, Situacao) ),
            Situacoes),
    (   memberchk(falhou, Situacoes)
    ->  format('=== HA TESTES FALHANDO ===~n'),
        fail
    ;   format('=== TODOS OS TESTES PASSARAM ===~n')
    ).

:- initialization(( catch(main, Erro, (print_message(error, Erro), halt(2)))
                  ->  halt(0)
                  ;   halt(1)
                  )).
