% ==============================================================================
% ARQUIVO: fontes_magisteriais.pl
% DESCRIÇÃO: Fontes magisteriais aprovadas manualmente para sustentar dogmas.
%
% IMPORTANTE:
% - A API do Magisterium gera apenas candidatos de pesquisa.
% - Somente registros revisados pelo autor devem receber status aprovado_manual.
% - Textos citados devem ser curtos e acompanhados de referência e URL pública.
% ==============================================================================

:- discontiguous fonte_magisterial/6.
:- discontiguous dogma_fonte/4.
:- discontiguous citacao_fonte/3.
:- discontiguous status_revisao/2.

% fonte_magisterial(FonteId, Titulo, Autor, Ano, Referencia, UrlPublica).
% dogma_fonte(DogmaId, FonteId, Papel, Nota).
% citacao_fonte(FonteId, Referencia, TextoCurto).
% status_revisao(FonteId, aprovado_manual).

fonte_magisterial(
    mag_trindade_catecismo_253_254,
    'Catecismo da Igreja Catolica',
    'Igreja Catolica',
    '1992',
    '253-254',
    'https://www.vatican.va/archive/cathechism_po/index_new/p1s2cap1_198-421_po.html'
).

dogma_fonte(
    trindade,
    mag_trindade_catecismo_253_254,
    definicao,
    'Enuncia expressamente a unidade da Trindade, a integridade da divindade em cada Pessoa e a distinção real entre as Pessoas divinas.'
).

citacao_fonte(
    mag_trindade_catecismo_253_254,
    '253',
    'A Trindade é una. Nós não confessamos três deuses, mas um só Deus em três pessoas: "a Trindade consubstancial". As pessoas divinas não dividem entre Si a divindade única: cada uma delas é Deus por inteiro.'
).

citacao_fonte(
    mag_trindade_catecismo_253_254,
    '254',
    'As pessoas divinas são realmente distintas entre Si. "Pai", "Filho", "Espírito Santo" não são meros nomes que designam modalidades do ser divino, porque são realmente distintos entre Si.'
).

status_revisao(mag_trindade_catecismo_253_254, aprovado_manual).

fonte_magisterial(
    mag_trindade_catecismo_232,
    'Catecismo da Igreja Catolica',
    'Igreja Catolica',
    '1992',
    '232',
    'https://www.vatican.va/archive/cathechism_po/index_new/p1s2cap1_198-421_po.html'
).

dogma_fonte(
    trindade,
    mag_trindade_catecismo_232,
    explicacao,
    'Apresenta a fórmula batismal trinitária na introdução do Catecismo sobre a Santíssima Trindade.'
).

citacao_fonte(
    mag_trindade_catecismo_232,
    '232',
    'Os cristãos são batizados em nome do Pai e do Filho e do Espírito Santo.'
).

status_revisao(mag_trindade_catecismo_232, aprovado_manual).

fonte_magisterial(
    mag_maternidade_divina_catecismo_495,
    'Catecismo da Igreja Catolica',
    'Igreja Catolica',
    '1992',
    '495',
    'https://www.vatican.va/archive/cathechism_po/index_new/p1s2cap2_422-682_po.html'
).

dogma_fonte(
    maternidade_divina,
    mag_maternidade_divina_catecismo_495,
    definicao,
    'Fonte aprovada manualmente para a Maternidade Divina de Maria.'
).

citacao_fonte(
    mag_maternidade_divina_catecismo_495,
    '495',
    'A Igreja confessa que Maria e verdadeiramente Mae de Deus.'
).

status_revisao(mag_maternidade_divina_catecismo_495, aprovado_manual).
