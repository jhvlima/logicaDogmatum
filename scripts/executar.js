#!/usr/bin/env node
/*
 * Executa Python ou SWI-Prolog do mesmo jeito em Linux, macOS e Windows.
 * Usado pelos scripts do package.json:
 *
 *   node scripts/executar.js python tools/editor_local/servidor.py --port 8765
 *   node scripts/executar.js swipl -q -s tests/tracador_tests.pl
 *
 * Resolve duas diferenças entre os sistemas:
 *   - o nome do Python ("python3" no Linux; "python" ou "py" no Windows);
 *   - a saída em UTF-8 (LC_ALL no Linux; PYTHONUTF8 no Windows).
 *
 * Para forçar um interpretador específico, defina PYTHON ou SWIPL com o caminho.
 */
const { spawnSync } = require('child_process');

const [programa, ...argumentos] = process.argv.slice(2);

const env = {
    ...process.env,
    LC_ALL: 'C.UTF-8',
    LANG: 'C.UTF-8',
    PYTHONUTF8: '1',
};

function responde(comando, prefixo, padrao) {
    const teste = spawnSync(comando, [...prefixo, '--version'], { encoding: 'utf8' });
    if (teste.error || teste.status !== 0) return false;
    return padrao.test(`${teste.stdout || ''}${teste.stderr || ''}`);
}

// Cada candidato é [comando, argumentos fixos antes dos do usuário].
function escolherPython() {
    const candidatos = [];
    if (process.env.PYTHON) candidatos.push([process.env.PYTHON, []]);
    candidatos.push(['python3', []], ['python', []], ['py', ['-3']]);
    // No Windows, "python3" pode ser só o atalho da loja, que não executa nada:
    // por isso cada candidato precisa responder com "Python 3".
    return candidatos.find(([comando, prefixo]) => responde(comando, prefixo, /^Python 3/));
}

function escolherSwipl() {
    const candidatos = [];
    if (process.env.SWIPL) candidatos.push([process.env.SWIPL, []]);
    candidatos.push(['swipl', []]);
    return candidatos.find(([comando, prefixo]) => responde(comando, prefixo, /SWI-Prolog/));
}

const programas = {
    python: {
        escolher: escolherPython,
        ajuda: 'Python 3 não encontrado. Instale-o (https://www.python.org) ou defina a variável PYTHON com o caminho do interpretador.',
    },
    swipl: {
        escolher: escolherSwipl,
        ajuda: 'SWI-Prolog não encontrado. Instale-o (https://www.swi-prolog.org), marcando a opção de adicionar ao PATH, ou defina a variável SWIPL com o caminho do executável.',
    },
};

const escolhido = programas[programa];
if (!escolhido) {
    console.error('Uso: node scripts/executar.js <python|swipl> [argumentos...]');
    process.exit(2);
}

const encontrado = escolhido.escolher();
if (!encontrado) {
    console.error(escolhido.ajuda);
    process.exit(127);
}

const [comando, prefixo] = encontrado;
const resultado = spawnSync(comando, [...prefixo, ...argumentos], { stdio: 'inherit', env });
if (resultado.error) {
    console.error(`Não foi possível executar ${comando}: ${resultado.error.message}`);
    process.exit(1);
}
// Sinal (Ctrl+C no editor, por exemplo) não tem código de saída.
process.exit(resultado.status === null ? 1 : resultado.status);
