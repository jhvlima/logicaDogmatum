% ==============================================================================
% ARQUIVO: bases/load.pl
% DESCRIÇÃO: Carregador central das bases Prolog por domínio.
%
% Os caminhos são relativos a este arquivo (pasta bases/), não à pasta de
% trabalho. O terminal web (src/js/terminal.js) lê estas diretivas consult/1
% para saber quais arquivos buscar: mantenha uma por linha, com aspas simples.
% ==============================================================================

% Núcleo dogmático: dogmas, fontes aprovadas e definições magisteriais.
:- consult('nucleo/magisterio_definicoes.pl').
:- consult('nucleo/fontes_magisteriais.pl').
:- consult('nucleo/definicoes_dogmaticas.pl').
:- consult('nucleo/relacoes_dogmaticas.pl').

% Revelação e pressupostos de assentimento.
:- consult('revelacao/escrituras.pl').
:- consult('revelacao/pressupostos.pl').
:- consult('revelacao/revelacao.pl').

% Sustentação complementar e rastreamento causal.
:- consult('sustentacao/axiomas.pl').
:- consult('sustentacao/fundamentos.pl').
:- consult('sustentacao/magisterio_suportes.pl').

% Debate teológico e hipóteses pessoais.
:- consult('debate/objecoes.pl').
:- consult('pessoal/hipoteses.pl').
