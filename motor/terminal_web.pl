% ==============================================================================
% ARQUIVO: motor/terminal_web.pl
% DESCRIÇÃO: Apoio ao terminal web (terminalWeb.html + src/js/terminal.js).
%
% O terminal roda o SWI-Prolog compilado para WebAssembly dentro do navegador.
% Este módulo recebe o texto digitado, executa a consulta com limites e devolve
% as respostas já formatadas, para que o JavaScript só precise exibi-las.
%
% Não é carregado pelo main.pl: o uso no computador (swipl main.pl) não muda.
% ==============================================================================

:- module(terminal_web, [
    terminal_web_consultar/2,
    terminal_web_consultar/3,
    terminal_web_sugestoes/1
]).

% Os predicados deste módulo não devem aparecer no rastreio das consultas.
:- set_prolog_flag(generate_debug_info, false).

:- use_module(library(lists)).
:- use_module(library(solution_sequences)).

% Limites que impedem uma consulta de travar a aba do navegador.
limite_inferencias(20000000).   % por resposta
limite_respostas(200).          % respostas exibidas por consulta
limite_passos(600).             % linhas de rastreio exibidas por consulta
largura_passo(220).             % caracteres por linha de rastreio

% Caractere invisível que abre cada linha de rastreio, para o JavaScript
% distingui-la da saída normal da consulta (o mesmo valor está em terminal.js).
marca_passo(0x1F).

%!  terminal_web_consultar(+Texto, -Resultado) is det.
%!  terminal_web_consultar(+Texto, +Rastrear, -Resultado) is det.
%
%   Executa a consulta escrita em Texto no módulo user. Com Rastrear = true,
%   mostra o passo a passo da execução (ver "Rastreio" abaixo). Resultado é
%   um dict:
%
%     - respostas: lista de strings, uma por solução ("true" ou "X = a, Y = b")
%     - estado:    ok | mais | limite | erro
%                  mais   = havia mais respostas do que o limite exibido
%                  limite = a consulta excedeu o limite de inferências
%                  erro   = erro de sintaxe ou de execução
%     - erro:      mensagem do erro ("" quando não há)
%     - passos:    quantas linhas de rastreio foram mostradas
%     - rastreio_cortado: true se o rastreio passou do limite e foi cortado
%
%   O que a consulta escreve (write/format) sai pela saída padrão, que o
%   JavaScript captura à parte.
terminal_web_consultar(Texto, Resultado) :-
    terminal_web_consultar(Texto, false, Resultado).

terminal_web_consultar(Texto, Rastrear, Resultado) :-
    catch(consultar(Texto, Rastrear, Respostas, Estado),
          Erro,
          ( mensagem_de_erro(Erro, Mensagem),
            Respostas = [],
            Estado = erro )),
    ( var(Mensagem) -> Mensagem = "" ; true ),
    nb_getval(terminal_web_passos, Passos),
    nb_getval(terminal_web_cortado, Cortado),
    nb_setval(terminal_web_ativo, false),
    % Termina uma linha deixada pela metade, para o navegador não retê-la.
    format(user_output, "~N", []),
    flush_output(user_output),
    Resultado = _{respostas: Respostas, estado: Estado, erro: Mensagem,
                  passos: Passos, rastreio_cortado: Cortado}.

consultar(Texto, Rastrear, Respostas, Estado) :-
    nb_setval(terminal_web_passos, 0),
    nb_setval(terminal_web_cortado, false),
    nb_setval(terminal_web_nivel_base, nenhum),
    texto_sem_ponto_final(Texto, Limpo),
    term_string(Consulta, Limpo, [variable_names(Variaveis)]),
    limite_respostas(Max),
    limite_inferencias(Inferencias),
    Max1 is Max + 1,
    b_setval(terminal_web_variaveis, Variaveis),
    setup_call_cleanup(
        ( nb_setval(terminal_web_ativo, true),
          ( Rastrear == true -> trace ; true ) ),
        findall(R,
                limit(Max1, solucao(Consulta, Variaveis, Inferencias, R)),
                Brutas),
        ( notrace, nodebug )),
    classificar(Brutas, Max, Respostas, Estado).

solucao(Consulta, Variaveis, Inferencias, Resposta) :-
    call_with_inference_limit(user:Consulta, Inferencias, Situacao),
    (   Situacao == inference_limit_exceeded
    ->  Resposta = limite
    ;   resposta_formatada(Variaveis, Texto),
        Resposta = texto(Texto)
    ).

classificar(Brutas, Max, Respostas, Estado) :-
    (   append(Antes, [limite|_], Brutas)
    ->  textos(Antes, Respostas),
        Estado = limite
    ;   length(Brutas, N),
        N > Max
    ->  length(Primeiras, Max),
        append(Primeiras, _, Brutas),
        textos(Primeiras, Respostas),
        Estado = mais
    ;   textos(Brutas, Respostas),
        Estado = ok
    ).

textos([], []).
textos([texto(T)|Resto], [T|Ts]) :-
    textos(Resto, Ts).

% Como no terminal do SWI-Prolog, não são mostradas as variáveis iniciadas por
% "_" nem as que terminaram a consulta sem valor.
resposta_formatada(Variaveis, Texto) :-
    findall(Nome-Valor,
            ( member(Nome = Valor, Variaveis),
              nonvar(Valor),
              \+ sub_atom(Nome, 0, 1, _, '_') ),
            Visiveis),
    (   Visiveis == []
    ->  Texto = "true"
    ;   findall(Parte,
                ( member(Nome-Valor, Visiveis),
                  format(string(Parte), "~w = ~W",
                         [Nome, Valor, [quoted(true), numbervars(true)]]) ),
                Partes),
        atomic_list_concat(Partes, ', ', Atomo),
        atom_string(Atomo, Texto)
    ).

% Aceita a consulta com ou sem o ponto final.
texto_sem_ponto_final(Texto, Limpo) :-
    normalize_space(string(Normal), Texto),
    (   string_concat(SemPonto, ".", Normal)
    ->  Limpo = SemPonto
    ;   Limpo = Normal
    ),
    (   Limpo == ""
    ->  throw(error(syntax_error(consulta_vazia), _))
    ;   true
    ).

% Usa o mesmo texto que o SWI-Prolog mostraria; se não conseguir traduzir a
% mensagem, mostra o termo do erro.
mensagem_de_erro(error(syntax_error(consulta_vazia), _), "Digite uma consulta.") :- !.
mensagem_de_erro(Erro0, Mensagem) :-
    sem_predicado_de_contexto(Erro0, Erro),
    (   catch(( '$messages':translate_message(Erro, Linhas, []),
                with_output_to(string(Bruta),
                               print_message_lines(current_output, '', Linhas)) ),
              _, fail)
    ->  split_string(Bruta, "", "\n ", [Mensagem])
    ;   term_string(Erro, Mensagem, [quoted(true), max_depth(8)])
    ).

% Tira o "catch/3:" que antecederia a mensagem: é detalhe interno deste módulo.
sem_predicado_de_contexto(error(Formal, context(_, Texto)),
                          error(Formal, context(_, Texto))) :- !.
sem_predicado_de_contexto(Erro, Erro).

%!  terminal_web_sugestoes(-Sugestoes) is det.
%
%   Nomes para o autocompletar: predicados definidos nos arquivos do projeto
%   e identificadores dos dogmas.
terminal_web_sugestoes(Sugestoes) :-
    findall(Nome,
            ( source_file(user:Cabeca, _),
              functor(Cabeca, Nome, _) ),
            Predicados),
    findall(Id, user:dogma(Id, _), Dogmas),
    append(Predicados, Dogmas, Todos),
    sort(Todos, Sugestoes).

% ==============================================================================
% Rastreio (trace) passo a passo
%
% O rastreador do SWI-Prolog é interativo: a cada passo espera uma tecla. No
% navegador não há teclado ligado ao motor, então este gancho responde sempre
% "continue" e escreve o passo na saída. Vale enquanto uma consulta do terminal
% está em curso: tanto com Rastrear = true quanto se a pessoa digitar
% `trace, objetivo.`.
%
% Só aparecem predicados do projeto (módulo user); os internos do SWI-Prolog e
% deste módulo ficam de fora. As portas são as clássicas:
%   Call = entrou no predicado      Exit = saiu com sucesso
%   Fail = falhou                   Redo = voltou para tentar outra alternativa
% ==============================================================================

:- multifile user:prolog_trace_interception/4.

user:prolog_trace_interception(Porta, Quadro, _Escolha, Acao) :-
    nb_current(terminal_web_ativo, true),
    !,
    terminal_web:passo(Porta, Quadro, Acao).

passo(Porta, Quadro, Acao) :-
    nb_getval(terminal_web_passos, N),
    limite_passos(Max),
    (   N >= Max
    ->  nb_setval(terminal_web_cortado, true),
        Acao = nodebug
    ;   (   passo_visivel(Porta, Quadro, Rotulo, Objetivo, Nivel)
        ->  escrever_passo(Rotulo, Objetivo, Nivel),
            N1 is N + 1,
            nb_setval(terminal_web_passos, N1)
        ;   true
        ),
        Acao = continue
    ).

passo_visivel(Porta, Quadro, Rotulo, Objetivo, Nivel) :-
    rotulo_da_porta(Porta, Rotulo),
    prolog_frame_attribute(Quadro, predicate_indicator, Indicador),
    strip_module(Indicador, Modulo, _),
    Modulo == user,
    prolog_frame_attribute(Quadro, goal, Objetivo0),
    strip_module(Objetivo0, _, Objetivo),
    prolog_frame_attribute(Quadro, level, Nivel).

rotulo_da_porta(call, 'Call').
rotulo_da_porta(exit, 'Exit').
rotulo_da_porta(fail, 'Fail').
rotulo_da_porta(redo(_), 'Redo').
rotulo_da_porta(exception(_), 'Exception').

escrever_passo(Rotulo, Objetivo, Nivel) :-
    nb_getval(terminal_web_nivel_base, Base0),
    (   integer(Base0)
    ->  Base = Base0
    ;   Base = Nivel,
        nb_setval(terminal_web_nivel_base, Base)
    ),
    Profundidade is max(1, Nivel - Base + 1),
    Recuo is 2 * min(Profundidade - 1, 20),
    (   b_getval(terminal_web_variaveis, Variaveis)
    ->  true
    ;   Variaveis = []
    ),
    format(string(Linha0), "~*c~w: (~d) ~W",
           [Recuo, 0'\s, Rotulo, Profundidade, Objetivo,
            [quoted(true), variable_names(Variaveis), max_depth(12)]]),
    largura_passo(Largura),
    (   string_length(Linha0, Tamanho),
        Tamanho > Largura
    ->  sub_string(Linha0, 0, Largura, _, Inicio),
        string_concat(Inicio, "...", Linha)
    ;   Linha = Linha0
    ),
    marca_passo(Marca),
    format(user_output, "~N~c~s~n", [Marca, Linha]).
