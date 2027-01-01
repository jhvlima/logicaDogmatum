        /* -------------------------------------------------------------------
           Terminal web: SWI-Prolog compilado para WebAssembly (pacote swipl-wasm).

           É o mesmo motor usado para exportar as provas e rodar os testes, então
           a base não precisa ser escrita num dialeto à parte para o navegador.
           Tudo roda no navegador do visitante: o site continua estático.
           ------------------------------------------------------------------- */
        const terminal = document.getElementById('terminal-content');
        const statusEl = document.getElementById('status');
        const queryInput = document.getElementById('query-input');
        const suggestionsContainer = document.getElementById('suggestions');
        const runQueryBtn = document.getElementById('run-query-btn');
        const engineBadge = document.getElementById('engine-version');
        const traceToggle = document.getElementById('trace-toggle');

        // Pasta, dentro do sistema de arquivos virtual do motor, que recebe as fontes.
        const RAIZ = '/dogmas';
        // Ponto de entrada da base: o mesmo de `swipl main.pl`.
        const ENTRADA = 'main.pl';
        // Módulo que executa as consultas com limites e formata as respostas.
        const APOIO = 'motor/terminal_web.pl';
        // Caractere invisível com que motor/terminal_web.pl abre cada linha de
        // rastreio (trace), para distingui-la da saída normal da consulta.
        const MARCA_PASSO = '\u001F';

        let prolog = null;
        let ocupado = false;
        let blocoSaida = null;
        let errosNaSaida = 0;
        let allSuggestions = [];

        /* ---------------------------- Saída na tela --------------------------- */

        function rolarParaOFim() {
            terminal.scrollTop = terminal.scrollHeight;
        }

        // Mensagem do próprio terminal (não é saída do Prolog).
        function linha(texto, classes) {
            blocoSaida = null;
            const el = document.createElement('div');
            el.className = classes;
            el.style.whiteSpace = 'pre-wrap';
            el.textContent = texto;
            terminal.appendChild(el);
            rolarParaOFim();
            return el;
        }

        // Classes escritas por extenso: o Tailwind só gera as que encontra literalmente.
        const CLASSES_SAIDA = {
            saida: 'font-mono',
            erro: 'text-[#f3a697] font-mono',
            passo: 'text-[#b8c4bc] font-mono'
        };

        // Saída do Prolog, linha a linha: o que a consulta escreve (write/format),
        // mensagens de erro e passos do rastreio. Linhas seguidas do mesmo tipo
        // ficam num bloco só, com os espaços preservados.
        function escrever(texto, erro) {
            let tipo = erro ? 'erro' : 'saida';
            if (!erro && texto.startsWith(MARCA_PASSO)) {
                tipo = 'passo';
                texto = texto.slice(MARCA_PASSO.length);
            }
            if (erro && /^ERROR/.test(texto)) errosNaSaida += 1;
            if (!blocoSaida || blocoSaida.dataset.tipo !== tipo) {
                blocoSaida = document.createElement('div');
                blocoSaida.dataset.tipo = tipo;
                blocoSaida.className = CLASSES_SAIDA[tipo];
                blocoSaida.style.whiteSpace = 'pre-wrap';
                terminal.appendChild(blocoSaida);
            }
            blocoSaida.appendChild(document.createTextNode(texto + '\n'));
        }

        function setStatus(texto, pronto) {
            // Classes escritas por extenso: o Tailwind só gera as que encontra literalmente.
            statusEl.replaceChildren();
            const ponto = document.createElement('span');
            ponto.className = pronto
                ? 'w-2.5 h-2.5 bg-[#1e3a2f] rounded-full shrink-0'
                : 'w-2.5 h-2.5 bg-[#8f3a2b] rounded-full shrink-0';
            const rotulo = document.createElement('span');
            rotulo.className = pronto
                ? 'text-[#132820] font-semibold'
                : 'text-[#8f3a2b] font-semibold';
            rotulo.textContent = texto;
            statusEl.append(ponto, rotulo);
        }

        function handleError(type, message) {
            setStatus(type, false);
            linha(message, 'text-[#f3a697] font-mono mt-2');
        }

        function setQuery(query) {
            queryInput.value = query;
            queryInput.focus();
        }

        function clearTerminal() {
            terminal.replaceChildren();
            linha('[OK] Terminal limpo. Motor pronto.', 'text-[#9fe6c3] font-mono text-xs');
        }

        /* --------------------------- Carga das fontes -------------------------- */

        // Resolve "." e ".." e recusa caminhos que saiam da raiz do site.
        function normalizar(caminho) {
            const partes = [];
            for (const parte of caminho.split('/')) {
                if (parte === '' || parte === '.') continue;
                if (parte === '..') {
                    if (partes.length === 0) throw new Error(`caminho fora do projeto: '${caminho}'`);
                    partes.pop();
                } else {
                    partes.push(parte);
                }
            }
            return partes.join('/');
        }

        // Parte do main.pl e segue as diretivas `:- consult('...').` de cada arquivo,
        // com caminhos relativos ao arquivo que as contém (como faz o SWI-Prolog).
        // Assim a lista de arquivos da base vive só em main.pl e bases/load.pl.
        async function coletarFontes() {
            const fontes = new Map();
            const diretiva = /^:-\s*consult\(\s*'([^']+)'\s*\)\s*\./gm;

            async function buscar(caminho) {
                if (fontes.has(caminho)) return;
                fontes.set(caminho, '');
                const resposta = await fetch(caminho);
                if (!resposta.ok) {
                    throw new Error(`'${caminho}' não encontrado (${resposta.status})`);
                }
                const texto = await resposta.text();
                fontes.set(caminho, texto);
                const pasta = caminho.includes('/') ? caminho.slice(0, caminho.lastIndexOf('/') + 1) : '';
                const citados = [...texto.matchAll(diretiva)].map((m) => normalizar(pasta + m[1]));
                await Promise.all(citados.map(buscar));
            }

            await Promise.all([buscar(ENTRADA), buscar(APOIO)]);
            return fontes;
        }

        function gravarFontes(FS, fontes) {
            const criarPasta = (pasta) => {
                try {
                    FS.mkdir(pasta);
                } catch (e) {
                    // A pasta já existe.
                }
            };
            criarPasta(RAIZ);
            for (const [caminho, texto] of fontes) {
                const partes = caminho.split('/');
                partes.pop();
                let pasta = RAIZ;
                for (const parte of partes) {
                    pasta += '/' + parte;
                    criarPasta(pasta);
                }
                FS.writeFile(`${RAIZ}/${caminho}`, texto);
            }
        }

        /* ------------------------------- Motor -------------------------------- */

        // Executa um objetivo fixo (não vindo do usuário) e exige que tenha sucesso.
        function chamar(objetivo) {
            const resultado = prolog.query(objetivo).once();
            if (!resultado || resultado.error) {
                throw new Error((resultado && resultado.message) || `falhou: ${objetivo}`);
            }
            if (resultado.success === false) throw new Error(`falhou: ${objetivo}`);
            return resultado;
        }

        function mostrarVersao() {
            if (!engineBadge) return;
            try {
                const v = Number(chamar('current_prolog_flag(version, V)').V);
                const maior = Math.floor(v / 10000);
                const menor = Math.floor(v / 100) % 100;
                const correcao = v % 100;
                engineBadge.textContent = `SWI-Prolog ${maior}.${menor}.${correcao}`;
            } catch (e) {
                // Mantém o rótulo genérico do HTML.
            }
        }

        async function initializeApp() {
            if (typeof SWIPL !== 'function') {
                handleError('Erro de Motor', 'Não foi possível baixar o SWI-Prolog (WebAssembly). Verifique a conexão e recarregue a página.');
                return;
            }
            const scriptMotor = document.querySelector('script[data-swipl]');
            const baseMotor = new URL('.', scriptMotor.src).href;

            try {
                linha('Baixando o motor e a base de conhecimento teológico...', 'text-[#b8c4bc] font-mono');
                const [modulo, fontes] = await Promise.all([
                    SWIPL({
                        arguments: ['-q'],
                        locateFile: (arquivo) => baseMotor + arquivo,
                        print: (texto) => escrever(texto, false),
                        printErr: (texto) => escrever(texto, true)
                    }),
                    coletarFontes()
                ]);
                prolog = modulo.prolog;
                gravarFontes(modulo.FS, fontes);

                errosNaSaida = 0;
                chamar(`working_directory(_, '${RAIZ}')`);
                chamar(`consult('${ENTRADA}')`);
                chamar(`use_module('${APOIO}')`);
                // halt/0 encerraria o motor e deixaria a página sem resposta.
                chamar('at_halt(cancel_halt(terminal_web))');
                mostrarVersao();

                if (errosNaSaida > 0) {
                    setStatus('Motor pronto, base com erros', false);
                    linha('[!] A base foi carregada com erros (veja acima). Algumas consultas podem falhar.', 'text-[#f3a697] font-mono mt-2');
                } else {
                    setStatus('Motor Pronto', true);
                    linha(`[OK] Base de conhecimento carregada com sucesso (${fontes.size - 1} arquivos).`, 'text-[#9fe6c3] font-mono font-semibold mt-2');
                }
                linha('Dica: digite "analisar(trindade)." ou escolha um dos atalhos à esquerda. Marque "Mostrar passo a passo" para ver como o Prolog chega à resposta.', 'text-[#e8c982] font-mono text-xs mt-1');
                setupAutocomplete();
                setupQueryControls();
                const urlQuery = new URLSearchParams(window.location.search).get('q');
                if (urlQuery && urlQuery.trim()) {
                    setQuery(urlQuery.trim());
                    runQueryFromInput();
                }
            } catch (error) {
                prolog = null;
                handleError('Erro na Carga', `Erro ao carregar a base de conhecimento: ${error.message}.`);
            }
        }

        /* ----------------------------- Autocompletar --------------------------- */

        function setupAutocomplete() {
            try {
                allSuggestions = chamar('terminal_web_sugestoes(L)').L.map(String);
            } catch (e) {
                allSuggestions = [];
            }

            queryInput.addEventListener('input', () => {
                const inputText = queryInput.value.split('(')[0];
                if (inputText.length === 0) {
                    suggestionsContainer.classList.add('hidden');
                    return;
                }
                const filteredSuggestions = allSuggestions.filter(s => s.toLowerCase().startsWith(inputText.toLowerCase()));
                suggestionsContainer.innerHTML = '';
                if (filteredSuggestions.length > 0) {
                    filteredSuggestions.forEach(suggestion => {
                        const item = document.createElement('div');
                        item.textContent = suggestion;
                        item.classList.add('suggestion-item');
                        item.onclick = () => {
                            queryInput.value = suggestion + '()';
                            suggestionsContainer.classList.add('hidden');
                            queryInput.focus();
                            setTimeout(() => { queryInput.selectionStart = queryInput.selectionEnd = queryInput.value.length - 1; }, 0);
                        };
                        suggestionsContainer.appendChild(item);
                    });
                    suggestionsContainer.classList.remove('hidden');
                } else {
                    suggestionsContainer.classList.add('hidden');
                }
            });
        }

        /* ------------------------------- Consultas ----------------------------- */

        function setupQueryControls() {
            runQueryBtn.addEventListener('click', runQueryFromInput);
            queryInput.addEventListener('keyup', (e) => {
                if (e.key === 'Enter') runQueryFromInput();
            });
        }

        function runQueryFromInput() {
            const queryString = queryInput.value.trim();
            if (!prolog || !queryString || ocupado) return;

            suggestionsContainer.classList.add('hidden');
            linha(`?- ${queryString}`, 'text-[#e8c982] font-mono font-semibold mt-3');

            ocupado = true;
            runQueryBtn.disabled = true;
            const btnLabel = runQueryBtn.querySelector('span');
            if (btnLabel) btnLabel.textContent = 'Processando...';

            // A consulta roda na mesma thread da página: espera a tela ser
            // redesenhada antes, para o "Processando..." aparecer.
            requestAnimationFrame(() => setTimeout(() => {
                try {
                    executarConsulta(queryString);
                } finally {
                    ocupado = false;
                    runQueryBtn.disabled = false;
                    if (btnLabel) btnLabel.textContent = 'Executar Consulta';
                    rolarParaOFim();
                }
            }, 0));
        }

        function executarConsulta(queryString) {
            const rastrear = Boolean(traceToggle && traceToggle.checked);
            let resultado;
            try {
                resultado = prolog.query('terminal_web_consultar(Texto, Rastrear, Resultado)', {
                    Texto: queryString,
                    Rastrear: rastrear
                }).once();
            } catch (e) {
                prolog = null;
                handleError('Motor Parado', 'O motor Prolog parou de responder. Recarregue a página para reiniciá-lo.');
                return;
            }

            const r = resultado && resultado.Resultado;
            if (!r) {
                linha(`Erro: ${(resultado && resultado.message) || 'a consulta não pôde ser executada.'}`, 'text-[#f3a697] font-mono');
                return;
            }
            // Vale também para quem digita `trace, objetivo.` sem marcar a caixa.
            if (Number(r.passos) > 0) {
                const cortado = String(r.rastreio_cortado) === 'true';
                linha(cortado
                    ? `[!] Passo a passo cortado nas primeiras ${r.passos} linhas; a consulta continuou sem mostrá-lo.`
                    : `[${r.passos} passos] Call = entrou no predicado · Exit = saiu com sucesso · Fail = falhou · Redo = voltou para tentar outra alternativa`,
                    'text-[#e8c982] font-mono text-xs mt-1');
            }
            if (r.estado === 'erro') {
                linha(`Erro: ${r.erro}`, 'text-[#f3a697] font-mono');
                return;
            }

            const respostas = (r.respostas || []).map(String);
            if (respostas.length > 0) {
                const final = r.estado === 'ok' ? '.' : ' ;';
                linha(respostas.join(' ;\n') + final, 'text-[#9fe6c3] font-mono');
            } else if (r.estado === 'ok') {
                linha('false.', 'text-[#f3a697] font-mono');
            }
            if (r.estado === 'mais') {
                linha(`[!] Exibindo apenas as primeiras ${respostas.length} respostas; a consulta tem mais.`, 'text-[#e8c982] font-mono text-xs mt-1');
            }
            if (r.estado === 'limite') {
                linha('[!] Consulta interrompida: excedeu o limite de processamento do terminal web.', 'text-[#f3a697] font-mono');
            }
        }

        window.onload = initializeApp;
