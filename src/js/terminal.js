        const terminal = document.getElementById('terminal-content');
        const statusEl = document.getElementById('status');
        const queryInput = document.getElementById('query-input');
        const suggestionsContainer = document.getElementById('suggestions');
        const runQueryBtn = document.getElementById('run-query-btn');

        let session;
        let allSuggestions = [];

        function escapeHtml(str) {
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function setQuery(query) {
            queryInput.value = query;
            queryInput.focus();
        }

        function clearTerminal() {
            terminal.innerHTML = '<div class="text-[#9fe6c3] font-mono text-xs">[OK] Terminal limpo. Motor pronto.</div>';
        }

        async function initializeApp() {
            terminal.innerHTML += '<div class="text-[#b8c4bc] font-mono">Biblioteca Tau-Prolog carregada com sucesso.</div>';
            session = pl.create();

            session.standard_output = {
                put_char: function (char) {
                    terminal.innerHTML += char === '\n' ? '<br>' : escapeHtml(char);
                },
                flush: function () { }
            };

            try {
                terminal.innerHTML += '<div class="text-[#b8c4bc] font-mono">Carregando base de conhecimento teológico...</div>';
                const program = await loadPrologSource();
                session.consult(program, {
                    success: function () {
                        statusEl.innerHTML = '<span class="w-2.5 h-2.5 bg-[#1e3a2f] rounded-full shrink-0"></span><span class="text-[#132820] font-semibold">Motor Pronto</span>';
                        terminal.innerHTML += '<div class="text-[#9fe6c3] font-mono font-semibold mt-2">[OK] Base de conhecimento carregada com sucesso.</div>';
                        terminal.innerHTML += '<div class="text-[#e8c982] font-mono text-xs mt-1">Dica: digite "analisar(trindade)." ou escolha um dos atalhos à esquerda.</div>';
                        setupAutocomplete();
                        setupQueryControls();
                    },
                    error: function (err) {
                        handleError("Erro na Carga", "Erro ao carregar base de conhecimento: " + session.format_answer(err));
                    }
                });
            } catch (error) {
                handleError("Erro de Arquivo", `Erro ao carregar arquivos Prolog: ${error.message}.`);
            }
        }

        async function loadPrologSource() {
            const files = [
                'bases/nucleo/magisterio_definicoes.pl',
                'bases/nucleo/fontes_magisteriais.pl',
                'bases/nucleo/definicoes_dogmaticas.pl',
                'bases/revelacao/escrituras.pl',
                'bases/revelacao/pressupostos.pl',
                'bases/revelacao/revelacao.pl',
                'bases/sustentacao/axiomas.pl',
                'bases/sustentacao/fundamentos.pl',
                'bases/sustentacao/magisterio_suportes.pl',
                'bases/debate/objecoes.pl',
                'bases/pessoal/hipoteses.pl',
                'motor/validador.pl',
                'main.pl'
            ];
            let combinedCode = `
                :- use_module(library(charsio)).
                :- use_module(library(lists)).
            `;
            for (const file of files) {
                try {
                    const response = await fetch(file);
                    if (!response.ok) {
                        throw new Error(`'${file}' not found (${response.status})`);
                    }
                    combinedCode += await response.text() + '\n';
                } catch (e) {
                    if (file !== 'main.pl') {
                        throw e;
                    }
                }
            }
            return combinedCode;
        }

        function setupAutocomplete() {
            const predicates = Object.keys(session.rules).map(rule => rule.split('/')[0]).filter((v, i, a) => a.indexOf(v) === i);
            getAllAnswers("dogma(Id, Name).", (answers) => {
                const dogmas = answers.map(ans => ans.lookup('Id').toString());
                allSuggestions = [...new Set([...predicates, ...dogmas])];
            });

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

        function setupQueryControls() {
            runQueryBtn.addEventListener('click', runQueryFromInput);
            queryInput.addEventListener('keyup', (e) => {
                if (e.key === 'Enter') runQueryFromInput();
            });
        }

        function runQueryFromInput() {
            const queryString = queryInput.value.trim();
            if (!session || !queryString) return;

            terminal.innerHTML += `<div class="text-[#e8c982] font-mono font-semibold mt-3">?- ${escapeHtml(queryString)}</div>`;

            runQueryBtn.disabled = true;
            const btnLabel = runQueryBtn.querySelector('span');
            if (btnLabel) btnLabel.textContent = 'Processando...';

            getAllAnswers(queryString, (answers, err) => {
                if (err) {
                    terminal.innerHTML += `<span class="text-[#f3a697] font-mono">Erro: ${escapeHtml(session.format_answer(err))}</span><br>`;
                } else if (answers.length === 0 && !queryString.includes('diagnostico') && !queryString.includes('analisar')) {
                    terminal.innerHTML += '<span class="text-[#f3a697] font-mono">false.</span><br>';
                } else if (answers.length > 0) {
                    const output = answers.map(answer => escapeHtml(session.format_answer(answer))).join('<br>');
                    terminal.innerHTML += `<div class="text-[#9fe6c3] font-mono">${output}</div>`;
                }
                terminal.scrollTop = terminal.scrollHeight;
                runQueryBtn.disabled = false;
                if (btnLabel) btnLabel.textContent = 'Executar Consulta';
            });
        }

        function getAllAnswers(query, onResult) {
            let answers = [];
            session.query(query, {
                success: function (goal) {
                    function getNext() {
                        session.answer({
                            success: function (answer) {
                                answers.push(answer);
                                getNext();
                            },
                            fail: function () { onResult(answers); },
                            error: function (err) { onResult([], err); }
                        });
                    }
                    getNext();
                },
                error: function (err) { onResult([], err); }
            });
        }

        function handleError(type, message) {
            statusEl.innerHTML = `<span class="w-2.5 h-2.5 bg-[#8f3a2b] rounded-full shrink-0"></span><span class="text-[#8f3a2b] font-semibold">${escapeHtml(type)}</span>`;
            terminal.innerHTML += `<div class="text-[#f3a697] font-mono mt-2">${escapeHtml(message)}</div>`;
        }

        window.onload = initializeApp;
    
