% ==============================================================================
% ARQUIVO: relacoes_dogmaticas.pl
% DESCRIÇÃO: Relações tipadas e explícitas entre dogmas (dogma -> dogma).
%
% Cada fato registra o tipo de conexão lógica/teológica, uma justificativa
% editorial, a fonte de referência e o status de revisão — evitando misturar
% pressuposição conceitual com associação temática ou dedução privada.
% ==============================================================================

:- discontiguous relacao_dogmatica/6.

% relacao_dogmatica(DogmaOrigem, DogmaAlvo, TipoRelacao, Justificativa, FonteRef, StatusRevisao).
%
% Tipos permitidos:
% - pressupoe_dogma: DogmaOrigem pressupõe conceitualmente DogmaAlvo.
% - iluminado_por:   DogmaOrigem é iluminado ou aprofundado à luz de DogmaAlvo.
% - desenvolvido_em: A compreensão/formulação de DogmaOrigem explicita-se em DogmaAlvo.

% Projeção binária auxiliar para análise de topologia (docs/hipoteses_topologia_grafo.md).
pressupoe_dogma(DogmaDerivado, DogmaBase) :-
    relacao_dogmatica(DogmaDerivado, DogmaBase, pressupoe_dogma, _, _, _).

relacao_dogmatica(
    maternidade_divina,
    duas_naturezas,
    pressupoe_dogma,
    'Maria é Mãe de Deus porque a única Pessoa do Verbo subsiste em natureza divina e humana (união hipostática).',
    'Concílio de Éfeso (431); CIC §§ 466, 495',
    revisado_editorial
).

relacao_dogmatica(
    maternidade_divina,
    jesus_deus_essencia,
    pressupoe_dogma,
    'O título Theotokos só tem sentido pleno se aquele que nasceu de Maria segundo a carne é verdadeiramente Deus.',
    'Concílio de Éfeso (431); CIC § 495',
    revisado_editorial
).

relacao_dogmatica(
    duas_naturezas,
    jesus_deus_essencia,
    pressupoe_dogma,
    'A confissão das duas naturezas (divina e humana) em uma só Pessoa pressupõe a verdadeira divindade do Filho.',
    'Concílio de Calcedônia (451); CIC §§ 467–468',
    revisado_editorial
).

relacao_dogmatica(
    jesus_deus_essencia,
    trindade,
    iluminado_por,
    'A divindade do Filho é compreendida no seio da comunhão trinitária como consubstancial ao Pai e ao Espírito Santo.',
    'Concílio de Niceia I (325); CIC §§ 242, 465',
    revisado_editorial
).

relacao_dogmatica(
    unidade_deus,
    trindade,
    desenvolvido_em,
    'O monoteísmo bíblico não é revogado, mas explicitado na revelação de um único Deus em três Pessoas realmente distintas.',
    'CIC §§ 200–202, 253–254',
    revisado_editorial
).

relacao_dogmatica(
    imaculada_conceicao,
    maternidade_divina,
    iluminado_por,
    'A preservação preventiva de Maria é entendida em vista da sua vocação de Mãe do Verbo encarnado.',
    'Bula Ineffabilis Deus (1854); CIC §§ 490–492',
    revisado_editorial
).

relacao_dogmatica(
    imaculada_conceicao,
    pecado_original,
    pressupoe_dogma,
    'Afirmar que Maria foi preservada de toda mancha do pecado original pressupõe o conceito doutrinal de pecado original.',
    'Bula Ineffabilis Deus (1854); CIC § 491',
    revisado_editorial
).

relacao_dogmatica(
    assuncao_maria,
    maternidade_divina,
    iluminado_por,
    'A glorificação integral de Maria em corpo e alma vincula-se à sua íntima união com Cristo como Mãe de Deus.',
    'Const. Apost. Munificentissimus Deus (1950); CIC § 966',
    revisado_editorial
).

relacao_dogmatica(
    presenca_real,
    eucaristia_sacramento,
    pressupoe_dogma,
    'A doutrina da presença real e substancial diz respeito diretamente à realidade do sacramento da Eucaristia.',
    'Concílio de Trento (1551); CIC §§ 1373–1377',
    revisado_editorial
).

relacao_dogmatica(
    primado_pedro,
    fundacao_igreja,
    pressupoe_dogma,
    'O ministério de Pedro como princípio de unidade supõe a fundação da própria Igreja por Cristo.',
    'Concílio Vaticano I (Pastor Aeternus); CIC §§ 552, 881',
    revisado_editorial
).

relacao_dogmatica(
    infalibilidade_papa,
    primado_pedro,
    pressupoe_dogma,
    'O carisma da infalibilidade pontifícia ex cathedra é exercício do primado de Pedro na confirmação dos irmãos.',
    'Concílio Vaticano I (Pastor Aeternus); CIC § 891',
    revisado_editorial
).

relacao_dogmatica(
    infalibilidade_papa,
    infalibilidade_igreja,
    iluminado_por,
    'A infalibilidade do Romano Pontífice é participação na infalibilidade prometida por Cristo à Igreja inteira.',
    'Concílio Vaticano I (Pastor Aeternus); CIC §§ 889–891',
    revisado_editorial
).

relacao_dogmatica(
    redencao,
    sacrificio_cruz,
    pressupoe_dogma,
    'A compreensão católica da redenção passa pelo sacrifício único e redentor de Cristo na cruz.',
    'Concílio de Trento; CIC §§ 613–617',
    revisado_editorial
).

relacao_dogmatica(
    existencia_deus_fe,
    existencia_deus_razao,
    iluminado_por,
    'A fé na existência de Deus harmoniza-se com o conhecimento racional que reconhece o Criador pelas obras criadas.',
    'Concílio Vaticano I (Dei Filius); CIC §§ 36, 159',
    revisado_editorial
).
