        const esc = (v) => window.ConteudoDogmas ? window.ConteudoDogmas.escape(v) : String(v ?? '');
        const noStraggler = (value) => {
            const text = String(value ?? '').trim();
            const parts = text.split(/\s+/);
            if (parts.length < 4) return text;
            const last = parts[parts.length - 1];
            const prev = parts[parts.length - 2];
            if ((prev.length + 1 + last.length) > 26) return text;
            return text.replace(/\s+([^\s]+)$/, '\u00A0$1');
        };

        /* -------------------------------------------------------------------
           Scroll progress bar + Mobile menu + Scroll-spy
           ------------------------------------------------------------------- */
        const progressBar = document.getElementById('scroll-progress');
        window.addEventListener('scroll', () => {
            const doc = document.documentElement;
            const total = doc.scrollHeight - doc.clientHeight;
            const pct = total > 0 ? Math.min(100, Math.max(0, (doc.scrollTop / total) * 100)) : 0;
            progressBar.style.width = `${pct}%`;
        }, { passive: true });

        const mobileToggle = document.getElementById('mobile-nav-toggle');
        const mobilePanel = document.getElementById('mobile-nav-panel');
        if (mobileToggle && mobilePanel) {
            mobileToggle.addEventListener('click', () => {
                const isHidden = mobilePanel.classList.toggle('hidden');
                mobileToggle.setAttribute('aria-expanded', String(!isHidden));
            });
            mobilePanel.querySelectorAll('a').forEach((a) => {
                a.addEventListener('click', () => {
                    mobilePanel.classList.add('hidden');
                    mobileToggle.setAttribute('aria-expanded', 'false');
                });
            });
        }

        const topLinks = document.querySelectorAll('.top-nav-link');
        const trackedSections = document.querySelectorAll('main section[id]');
        const spy = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const id = entry.target.id;
                topLinks.forEach((link) => {
                    link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                });
            });
        }, { rootMargin: '-25% 0px -60% 0px', threshold: 0 });
        trackedSections.forEach((sec) => spy.observe(sec));

        /* -------------------------------------------------------------------
           Prolog Pieces Tabs (Fato / Regra / Consulta)
           ------------------------------------------------------------------- */
        const pieceTabs = document.querySelectorAll('.prolog-piece-tab');
        const piecePanels = document.querySelectorAll('.prolog-piece-panel');
        pieceTabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                const target = tab.dataset.piece;
                pieceTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
                piecePanels.forEach((p) => {
                    p.classList.toggle('hidden', p.dataset.piecePanel !== target);
                });
            });
        });

        /* -------------------------------------------------------------------
           Interactive Prolog Lab (Dark Studio Band)
           ------------------------------------------------------------------- */
        const labCases = {
            trinity: {
                file: 'modelo_trindade.pl',
                code: `% --- FATOS (Axiomas do exemplo) ---\nsubstancia(divina).\npessoa(pai).\npessoa(filho).\npessoa(espirito_santo).\n\npossui_substancia(pai, divina).\npossui_substancia(filho, divina).\npossui_substancia(espirito_santo, divina).\n\n% --- REGRAS ---\ne_deus(X) :- pessoa(X), possui_substancia(X, divina).\nconsubstancial(X, Y) :- pessoa(X), pessoa(Y), possui_substancia(X, S), possui_substancia(Y, S).\ndistinto(X, Y) :- X \\= Y.`,
                note: 'Nota didática: este exemplo simplifica a relação entre Pessoa e essência para apresentar a sintaxe do Prolog. O predicado possui_substancia/2 não sugere três indivíduos que dividem uma natureza comum (cf. CIC § 253: cada Pessoa é Deus inteiro). A consulta com findall/3 conta apenas os fatos cadastrados neste trecho; e \\=/2 em distinto/2 pressupõe termos já fornecidos (com variáveis livres, recorre-se a dif/2 ou a geradores de domínio).',
                queries: [
                    { text: 'O Filho é Deus?', query: '?- e_deus(filho).', result: 'true.', explanation: 'A regra e_deus/1 é satisfeita porque filho é pessoa e possui a substância divina.' },
                    { text: 'O Pai e o Filho são distintos?', query: '?- distinto(pai, filho).', result: 'true.', explanation: 'Os átomos pai e filho já estão instanciados e não unificam (\\=). Com variáveis ainda livres, \\=/2 não gera pares — seria preciso usar dif/2 ou gerar pessoa/1 antes.' },
                    { text: 'O Pai e o Filho são consubstanciais?', query: '?- consubstancial(pai, filho).', result: 'true.', explanation: 'No exemplo didático, ambos vinculam-se ao mesmo átomo divina. Teologicamente, cada Pessoa é a única essência divina por inteiro (CIC § 253).' },
                    { text: 'Quantas substâncias divinas existem?', query: '?- findall(S, substancia(S), L), length(L, N).', result: 'L = [divina], N = 1.', explanation: 'Conta quantas soluções para substancia/1 existem nos fatos deste exemplo (N = 1). Trata-se de contagem em mundo fechado sobre a base local, não de demonstração filosófica da unicidade divina.' }
                ]
            },
            hypostatic: {
                file: 'modelo_uniao_hipostatica.pl',
                code: `% --- FATOS ---\npessoa(jesus).\nnatureza(divina).\nnatureza(humana).\npossui_natureza(jesus, divina).\npossui_natureza(jesus, humana).\n\npropriedade(divina, eterno).\npropriedade(humana, mortal).\n\n% --- REGRAS ---\npode_fazer(jesus, Acao) :-\n    possui_natureza(jesus, Nat),\n    acao_possivel(Nat, Acao).\nacao_possivel(divina, perdoar_pecados).\nacao_possivel(humana, sofrer_na_cruz).`,
                note: 'Nota didática: micro-modelo ilustrativo para demonstrar regras sobre operações atribuídas a cada natureza de Cristo em uma única Pessoa; não esgota a teologia de Calcedônia.',
                queries: [
                    { text: 'Jesus pode perdoar pecados?', query: '?- pode_fazer(jesus, perdoar_pecados).', result: 'true.', explanation: 'Operação própria da natureza divina de Cristo.' },
                    { text: 'Jesus pode sofrer na cruz?', query: '?- pode_fazer(jesus, sofrer_na_cruz).', result: 'true.', explanation: 'Operação própria da natureza humana de Cristo.' },
                    { text: 'A natureza humana é eterna?', query: '?- propriedade(humana, eterno).', result: 'false.', explanation: 'Preserva a distinção das naturezas definida em Calcedônia (451).' }
                ]
            },
            baptism: {
                file: 'modelo_batismo.pl',
                code: `% --- ESTADO INICIAL ---\nhumano(joao).\npossui_pecado(P, original) :- humano(P), \\+ batizado(P).\n\n% --- REGRA SACRAMENTAL ---\nremove_pecado(joao) :- assertz(batizado(joao)).`,
                note: 'Nota didática: ilustra mudança de estado em Prolog com negação por falha (\\+) e assertz/1; não pretende formalizar exaustivamente a graça sacramental.',
                queries: [
                    { text: 'João possui pecado original (antes)?', query: '?- possui_pecado(joao, original).', result: 'true.', explanation: 'Pois ainda não foi registrado o fato batizado(joao).' },
                    { text: 'Administrar o batismo a João.', query: '?- remove_pecado(joao).', result: 'true.', explanation: 'Acrescenta dinamicamente batizado(joao) à base.' },
                    { text: 'João possui pecado original (depois)?', query: '?- possui_pecado(joao, original).', result: 'false.', explanation: 'Ilustra a eficácia do sacramento no estado lógico do modelo.' }
                ]
            }
        };

        const labFileEl = document.getElementById('lab-filename');
        const labCodeEl = document.getElementById('prolog-code-display');
        const labNoteEl = document.getElementById('lab-note');
        const labQueriesEl = document.getElementById('queries-container');
        const labResultEl = document.getElementById('result-display');
        const labButtons = document.querySelectorAll('.lab-case-btn');

        function renderLabCase(key) {
            const c = labCases[key];
            if (!c) return;
            labFileEl.textContent = c.file;
            labCodeEl.textContent = c.code;
            if (labNoteEl) labNoteEl.textContent = c.note || '';
            labQueriesEl.replaceChildren();
            c.queries.forEach((q) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'w-full min-h-[52px] text-left py-3 px-2 -mx-2 hover:bg-[#1c2b24] transition-colors flex flex-col gap-0.5';
                btn.innerHTML = `<span class="text-sm font-medium text-studio-ink">${esc(q.text)}</span><span class="font-mono text-xs text-studio-code break-all">${esc(q.query)}</span>`;
                btn.addEventListener('click', () => {
                    const isFalse = String(q.result).trim().toLowerCase() === 'false.';
                    const resultColor = isFalse ? 'text-[#f0bfb3]' : 'text-studio-code';
                    labResultEl.className = 'not-italic space-y-2';
                    labResultEl.innerHTML = `
                        <div class="font-mono text-xs text-studio-muted break-all">${esc(q.query)}</div>
                        <div class="font-mono text-base font-semibold ${resultColor}">${esc(q.result)}</div>
                        <p class="text-sm text-studio-ink/95 leading-relaxed">${esc(noStraggler(q.explanation))}</p>
                    `;
                });
                labQueriesEl.appendChild(btn);
            });
            labResultEl.className = 'text-sm text-studio-muted italic';
            labResultEl.textContent = 'Selecione uma consulta acima para disparar a inferência.';
        }

        labButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                labButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
                renderLabCase(btn.dataset.case);
            });
        });
        renderLabCase('trinity');

        /* -------------------------------------------------------------------
           Library & Sources (Editorial 2-column hairline list)
           ------------------------------------------------------------------- */
        const readingItems = [
            {
                categoria: 'Encíclicas',
                titulo: 'Fides et Ratio',
                autor: 'São João Paulo II (1998)',
                papel: 'Alicerce epistemológico do projeto: harmonia entre fé e razão, auditus/intellectus fidei (§§ 65–66) e não-contradição (§ 34).',
                url: 'https://www.vatican.va/content/john-paul-ii/pt/encyclicals/documents/hf_jp-ii_enc_14091998_fides-et-ratio.html'
            },
            {
                categoria: 'Encíclicas',
                titulo: 'Magnifica Humanitas',
                autor: 'Papa Leão XIV (2026)',
                papel: 'Reflexão sobre dignidade humana, verdade como bem comum e discernimento ético diante da inteligência artificial e da técnica.',
                url: 'https://www.vatican.va/content/leo-xiv/pt/encyclicals/documents/20260515-magnifica-humanitas.html'
            },
            {
                categoria: 'Clássicos',
                titulo: 'Proslogion',
                autor: 'Santo Anselmo de Cantuária',
                papel: 'Tradição clássica de fides quaerens intellectum: a fé que busca compreender o que já acolhe, presente na biblioteca de referência do projeto.',
                url: ''
            },
            {
                categoria: 'Clássicos',
                titulo: 'Suma Teológica I, Q1–Q3 & Cinco Vias',
                autor: 'São Tomás de Aquino',
                papel: 'Distinção entre evidência em si e para nós e demonstração pelos efeitos; base filosófica para os pressupostos naturais.',
                url: ''
            },
            {
                categoria: 'Compêndios',
                titulo: 'Fundamentals of Catholic Dogma',
                autor: 'Ludwig Ott (1952)',
                papel: 'Sistematização clássica das definições dogmáticas nas 8 categorias e notas teológicas que orientam as fichas de estudo.',
                url: ''
            },
            {
                categoria: 'Compêndios',
                titulo: 'Denzinger–Hünermann (DH)',
                autor: 'Enchiridion Symbolorum',
                papel: 'Coletânea documental bilíngue de credos, cânones conciliares e definições pontifícias usada para conferência primária.',
                url: ''
            }
        ];

        const readingShelfEl = document.getElementById('reading-shelf');
        const readingFilterBtns = document.querySelectorAll('#reading-filters button');

        function renderReadingShelf(filter) {
            const list = filter === 'Todas'
                ? readingItems
                : readingItems.filter((item) => item.categoria === filter);
            readingShelfEl.replaceChildren();
            list.forEach((item) => {
                const entry = document.createElement('article');
                entry.className = 'py-7 border-b border-rule flex flex-col justify-between gap-3';
                const catClass = item.categoria === 'Encíclicas'
                    ? 'badge-rubric'
                    : item.categoria === 'Clássicos'
                        ? 'badge-abbey'
                        : 'badge-gold';
                entry.innerHTML = `
                    <div class="space-y-2.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="${catClass}">${esc(item.categoria)}</span>
                            <span class="text-xs text-ink-muted font-medium">${esc(item.autor)}</span>
                        </div>
                        <h4 class="font-display text-2xl font-semibold text-ink leading-snug">${esc(item.titulo)}</h4>
                        <p class="editorial-prose text-[0.98rem] text-ink-muted max-w-[54ch]">${esc(noStraggler(item.papel))}</p>
                    </div>
                    ${item.url
                        ? `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center min-h-[44px] text-sm font-semibold text-abbey hover:text-rubric underline underline-offset-4 self-start">Ler no site do Vaticano ↗</a>`
                        : `<span class="folio-label text-xs text-ink-muted pt-2">Acervo de referência</span>`}
                `;
                readingShelfEl.appendChild(entry);
            });
        }

        if (readingShelfEl) {
            readingFilterBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    readingFilterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
                    renderReadingShelf(btn.dataset.filter);
                });
            });
            renderReadingShelf('Todas');
        }

        /* -------------------------------------------------------------------
           Sala de Leitura — Tufte-style Monograph Sheet (Live Proof JSON)
           ------------------------------------------------------------------- */
        const readingRoomEl = document.getElementById('reading-room-body');
        const roomBtns = document.querySelectorAll('.room-btn');
        const verdictLabels = {
            definicao_magisterial_resistente: 'Definição magisterial resistente',
            definicao_magisterial_presente: 'Definição magisterial presente',
            incompleto: 'Modelagem incompleta',
            nao_modelado: 'Ainda não modelado',
            conflito_nos_dados: 'Conflito nos dados'
        };
        const verdictExplanations = {
            definicao_magisterial_resistente: 'O que este resultado significa: a definição e as objeções cadastradas atendem às regras atuais de documentação do projeto. Ele não demonstra, por si só, a consistência de toda a doutrina nem garante que todas as objeções possíveis foram examinadas.',
            definicao_magisterial_presente: 'O que este resultado significa: há definição com fonte magisterial conferida manualmente, mas ainda não há objeções cadastradas neste dogma.',
            incompleto: 'O que este resultado significa: há registros parciais, mas ainda falta uma definição com fonte magisterial conferida manualmente.',
            nao_modelado: 'O que este resultado significa: este enunciado ainda não foi documentado na base; isso descreve o estado da modelagem, nunca uma negação da doutrina.',
            conflito_nos_dados: 'O que este resultado significa: foi detectada inconsistência estrutural ou objeção cadastrada sem resolução revisada.'
        };
        const sourceTypeLabels = {
            catecismo: 'Catecismo',
            definicao_conciliar: 'Definição conciliar',
            ensinamento_pontificio: 'Ensinamento pontifício',
            compendio: 'Compêndio',
            referencia_teologica: 'Referência teológica'
        };
        const sourceRoleLabels = {
            definicao: 'Definição',
            explicacao: 'Explicação',
            fundamento_biblico: 'Fundamento bíblico',
            contexto_historico: 'Contexto histórico'
        };
        const objectionStatusLabels = {
            objecoes_nao_pesquisadas: 'Objeções ainda não pesquisadas',
            objecoes_pesquisadas_nao_registradas: 'Pesquisa concluída sem objeções registradas',
            objecoes_registradas_pendentes: 'Há objeções pendentes de resolução',
            objecoes_registradas_resolvidas: 'Objeções registradas com resposta'
        };

        async function loadReadingRoom(proofId) {
            readingRoomEl.innerHTML = '<p class="editorial-prose italic text-ink-muted">Carregando folha de leitura…</p>';
            try {
                const res = await fetch(`data/proofs/${proofId}.json`);
                if (!res.ok) throw new Error('Arquivo de prova indisponível.');
                const p = await res.json();
                const def = p.definicao_dogmatica || {};
                const refs = p.referencias_magisteriais || [];
                const press = p.pressupostos_assentimento || [];
                const revs = p.revelacoes_base || [];
                const objs = window.ConteudoDogmas.ordenarObjecoes(p.objecoes);
                const resolvedCount = objs.filter((o) => o.resolvida).length;
                const safeUrl = (u) => /^https?:\/\//i.test(u || '') ? u : '';

                const isStrongVerdict = p.veredito === 'definicao_magisterial_resistente' || p.veredito === 'definicao_magisterial_presente';
                const verdictBadgeClass = isStrongVerdict ? 'badge-abbey' : 'badge-gold';
                readingRoomEl.innerHTML = `
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                        <!-- Main Reading Column -->
                        <div class="lg:col-span-8 space-y-8 max-w-[64ch]">
                            <header class="space-y-2.5">
                                <div class="flex flex-wrap items-center gap-3">
                                    <span class="${verdictBadgeClass}">${esc(verdictLabels[p.veredito] || p.veredito)}</span>
                                    <span class="font-mono text-xs text-ink-muted">id: ${esc(p.dogma)}</span>
                                </div>
                                <h4 class="font-display text-3xl sm:text-4xl font-semibold text-ink leading-tight">${esc(p.nome)}</h4>
                                ${verdictExplanations[p.veredito] ? `<p class="text-xs text-ink-muted leading-relaxed border-l-2 border-rule pl-3">${esc(noStraggler(verdictExplanations[p.veredito]))}</p>` : ''}
                            </header>

                            ${def.texto ? `
                            <section class="callout-gold p-6 space-y-2.5">
                                <div class="folio-label text-xs text-[#6e5013]">Formulação do projeto · Definição Dogmática · ${esc(def.grau || '—')}</div>
                                <p class="editorial-prose text-[1.18rem] text-ink leading-relaxed">${esc(noStraggler(def.texto))}</p>
                                ${def.conexao_revelacao ? `<p class="text-sm text-ink-muted leading-relaxed">${esc(noStraggler(def.conexao_revelacao))}</p>` : ''}
                            </section>` : ''}

                            ${refs.length ? `
                            <section class="space-y-4">
                                <h5 class="folio-label text-xs text-ink-muted">Texto magisterial · Fontes Conferidas Manualmente</h5>
                                ${refs.map((r) => `
                                    <div class="space-y-2 pb-4 border-b border-rule last:border-b-0">
                                        <div class="font-display text-xl font-semibold text-ink">
                                            ${safeUrl(r.url)
                                                ? `<a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener noreferrer" class="underline decoration-abbey/40 hover:text-rubric">${esc(r.titulo)} (${esc(r.referencia)}) ↗</a>`
                                                : `${esc(r.titulo)} (${esc(r.referencia)})`}
                                        </div>
                                        <div class="flex flex-wrap items-center gap-2">
                                            ${r.tipo_fonte ? `<span class="badge-marian">${esc(sourceTypeLabels[r.tipo_fonte] || r.tipo_fonte)}</span>` : ''}
                                            ${r.papel ? `<span class="badge-gold">${esc(sourceRoleLabels[r.papel] || r.papel)}</span>` : ''}
                                            ${r.status_revisao === 'aprovado_manual' ? `<span class="badge-abbey">Conferida manualmente</span>` : ''}
                                        </div>
                                        <div class="folio-label text-xs text-ink-muted">${esc(r.autor)} · ${esc(r.ano)}</div>
                                        ${(r.citacoes || []).map((c) => `<blockquote class="editorial-prose italic text-ink border-l border-rubric pl-4 my-2">«${esc(noStraggler(c.texto))}»${c.referencia ? ` <span class="not-italic font-mono text-xs text-ink-muted">(§ ${esc(c.referencia)})</span>` : ''}</blockquote>`).join('')}
                                    </div>
                                `).join('')}
                            </section>` : ''}

                            <section class="space-y-3">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <h5 class="folio-label text-xs text-ink-muted">Objeções &amp; Resoluções (${resolvedCount}/${objs.length})</h5>
                                    ${p.status_objecoes ? `<span class="${p.status_objecoes === 'objecoes_registradas_resolvidas' ? 'badge-abbey' : 'badge-gold'}">${esc(objectionStatusLabels[p.status_objecoes] || p.status_objecoes)}</span>` : ''}
                                </div>
                                ${objs.length
                                    ? `<div class="divide-y divide-rule border-t border-b border-rule">${objs.map((o) => `
                                        <details class="monograph-note py-1">
                                            <summary class="min-h-[44px] flex items-center justify-between gap-4 text-sm font-semibold text-ink hover:text-rubric transition-colors">
                                                <span>${esc(o.tipo_heresia || o.argumento)} <span class="font-normal text-ink-muted">(${esc(o.periodo_heresia || '—')})</span></span>
                                                <span class="disc-sign font-mono text-base text-rubric shrink-0" aria-hidden="true"></span>
                                            </summary>
                                            <div class="pb-4 pr-6 space-y-1.5">
                                                ${o.suporte_argumento ? `<p class="text-xs text-ink-muted"><strong class="font-semibold text-ink">Fonte/contexto da objeção:</strong> ${esc(noStraggler(o.suporte_argumento))}</p>` : ''}
                                                <p class="editorial-prose text-[0.98rem] text-ink-muted">${esc(noStraggler(o.resolucao?.texto || 'Sem resolução cadastrada.'))}</p>
                                            </div>
                                        </details>`).join('')}</div>`
                                    : `<p class="editorial-prose italic text-ink-muted text-sm">${esc(objectionStatusLabels[p.status_objecoes] || 'Nenhuma objeção registrada para este dogma até o momento.')}</p>`}
                            </section>

                            <div class="pt-2">
                                <a href="prova.html#${esc(p.dogma)}" target="_blank" rel="noopener noreferrer"
                                    class="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 bg-abbey text-sheet text-sm font-semibold hover:bg-abbey-dark transition-colors">
                                    <span>Ver prova completa</span><span aria-hidden="true">→</span>
                                </a>
                            </div>
                        </div>

                        <!-- Tufte-style Marginalia Column -->
                        <aside class="lg:col-span-4 bg-paper border border-rule p-6 space-y-8 text-sm">
                            <section class="space-y-3">
                                <h5 class="folio-label text-xs text-rubric border-b border-rule pb-2">Marginalia · Pressupostos (${press.length})</h5>
                                <ul class="space-y-3 text-ink-muted">
                                    ${press.map((pr) => `
                                        <li class="leading-relaxed">
                                            <span class="folio-label text-xs text-abbey block">${esc(pr.nivel)}</span>
                                            <span class="text-xs text-ink">${esc(noStraggler(pr.proposicao))}</span>
                                        </li>`).join('')}
                                </ul>
                            </section>

                            <section class="space-y-3">
                                <h5 class="folio-label text-xs text-rubric border-b border-rule pb-2">Revelações Base (${revs.length})</h5>
                                <ul class="space-y-3 text-ink-muted">
                                    ${revs.map((rv) => `
                                        <li class="leading-relaxed">
                                            <span class="folio-label text-xs text-abbey block">${esc(rv.tipo)}</span>
                                            <span class="text-xs text-ink">${esc(noStraggler(rv.proposicao))}</span>
                                        </li>`).join('')}
                                </ul>
                            </section>
                        </aside>
                    </div>
                `;
            } catch (err) {
                readingRoomEl.innerHTML = `<p class="text-sm text-rubric">Não foi possível carregar a folha de leitura (${esc(err.message)}). Consulte o <a class="underline font-semibold" href="prova.html#${esc(proofId)}">Explorador de Provas</a>.</p>`;
            }
        }

        if (readingRoomEl) {
            roomBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    roomBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
                    loadReadingRoom(btn.dataset.proof);
                });
            });
            loadReadingRoom('trindade');
        }

        /* -------------------------------------------------------------------
           Dogmas Index (Indexed Hairline List)
           ------------------------------------------------------------------- */
        let categoriasMap = {};
        let selectedCategory = 'Todas';
        let showAllDogmas = false;
        const INITIAL_DOGMA_LIMIT = 5;

        const searchEl = document.getElementById('dogma-search');
        const catBarEl = document.getElementById('dogma-categories');
        const countEl = document.getElementById('dogma-count');
        const gridEl = document.getElementById('dogma-grid');
        const toggleWrapEl = document.getElementById('dogma-toggle-wrap');
        const showAllBtn = document.getElementById('dogma-show-all');

        function flattenDogmas() {
            return Object.entries(categoriasMap).flatMap(([category, items]) =>
                items.map((item) => ({ ...item, category }))
            );
        }

        function categoryDotClass(cat) {
            if (cat === 'Todas') return 'cat-dot-rubric';
            if (cat === 'Sobre Deus' || cat === 'Sobre a Criação') return 'cat-dot-abbey';
            if (cat === 'Sobre Jesus Cristo' || cat === 'Sobre o Ser Humano') return 'cat-dot-rubric';
            if (cat === 'Dogmas Marianos' || cat === 'Sobre o Papa e a Igreja') return 'cat-dot-marian';
            return 'cat-dot-gold';
        }

        function renderCategoryPills() {
            catBarEl.replaceChildren();
            const cats = ['Todas', ...Object.keys(categoriasMap)];
            cats.forEach((cat) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'dogma-cat-btn';
                btn.dataset.cat = cat;
                btn.setAttribute('aria-pressed', String(cat === selectedCategory));
                const total = cat === 'Todas'
                    ? flattenDogmas().length
                    : (categoriasMap[cat]?.length || 0);
                const countLabel = String(total).padStart(2, '0');
                const dotCls = categoryDotClass(cat);
                btn.innerHTML = `
                    <span class="dogma-cat-label">
                        <span class="dogma-cat-dot ${dotCls}" aria-hidden="true"></span>
                        <span class="truncate">${esc(cat)}</span>
                    </span>
                    <span class="dogma-cat-count">${countLabel}</span>
                `;
                btn.addEventListener('click', () => {
                    selectedCategory = cat;
                    showAllDogmas = false;
                    renderCategoryPills();
                    renderDogmaGrid();
                });
                catBarEl.appendChild(btn);
            });
        }

        function renderDogmaGrid() {
            const term = searchEl.value.trim().toLocaleLowerCase();
            const all = flattenDogmas();
            const filtered = all.filter((d) => {
                if (selectedCategory !== 'Todas' && d.category !== selectedCategory) return false;
                if (!term) return true;
                return `${d.title} ${d.ref} ${d.def} ${d.category} ${d.id}`.toLocaleLowerCase().includes(term);
            });

            const limitApplied = selectedCategory === 'Todas' && !term && !showAllDogmas && filtered.length > INITIAL_DOGMA_LIMIT;
            const visible = limitApplied ? filtered.slice(0, INITIAL_DOGMA_LIMIT) : filtered;

            countEl.textContent = filtered.length === 0
                ? 'Nenhum dogma encontrado para este filtro.'
                : `Exibindo ${visible.length} de ${filtered.length} dogma(s)`;

            gridEl.replaceChildren();
            visible.forEach((item, idx) => {
                const row = document.createElement('article');
                row.className = 'py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-sheet/80 transition-colors -mx-2 px-2';
                const num = String(idx + 1).padStart(2, '0');
                const dotCls = categoryDotClass(item.category);
                row.innerHTML = `
                    <div class="space-y-1.5 min-w-0 flex-1">
                        <div class="flex items-baseline gap-2.5">
                            <span class="font-mono text-xs text-rubric font-semibold shrink-0">${num}</span>
                            <h3 class="font-display text-2xl font-semibold text-ink leading-snug">${esc(item.title)}</h3>
                        </div>
                        <p class="text-sm text-ink-muted line-clamp-2 leading-relaxed max-w-[64ch] pl-6">${esc(noStraggler(item.def))}</p>
                        <div class="dogma-meta-line pl-6">
                            <span class="dogma-meta-cat">
                                <span class="dogma-cat-dot ${dotCls}" aria-hidden="true"></span>
                                <span>${esc(item.category)}</span>
                            </span>
                            <span class="text-rule" aria-hidden="true">·</span>
                            <span class="dogma-meta-ref">${esc(item.ref)}</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-2.5 shrink-0 pl-6 sm:pl-0">
                        <button type="button" class="open-dossier-btn dogma-btn-sec">
                            Ler dossiê
                        </button>
                        <a href="prova.html#${esc(item.id)}" target="_blank" rel="noopener noreferrer"
                            class="dogma-btn-pri">
                            <span>Prova</span><span aria-hidden="true">→</span>
                        </a>
                    </div>
                `;
                row.querySelector('.open-dossier-btn').addEventListener('click', () => openDogmaDialog(item));
                gridEl.appendChild(row);
            });

            if (selectedCategory === 'Todas' && !term && filtered.length > INITIAL_DOGMA_LIMIT) {
                toggleWrapEl.classList.remove('hidden');
                showAllBtn.textContent = showAllDogmas
                    ? `Mostrar apenas os ${INITIAL_DOGMA_LIMIT} primeiros`
                    : `Mostrar todos os ${filtered.length} dogmas`;
            } else {
                toggleWrapEl.classList.add('hidden');
            }
        }

        searchEl.addEventListener('input', renderDogmaGrid);
        showAllBtn.addEventListener('click', () => {
            showAllDogmas = !showAllDogmas;
            renderDogmaGrid();
        });

        /* -------------------------------------------------------------------
           Native <dialog> Monograph Modal
           ------------------------------------------------------------------- */
        const dialog = document.getElementById('dogma-dossier-modal');
        function openDogmaDialog(item) {
            document.getElementById('modal-dogma-cat').textContent = item.category;
            document.getElementById('modal-dogma-ref').textContent = item.ref || '—';
            document.getElementById('modal-dogma-title').textContent = item.title;
            document.getElementById('modal-dogma-def').textContent = noStraggler(item.def || '');
            document.getElementById('modal-dogma-quote').textContent = noStraggler(item.quote || '');
            document.getElementById('modal-editorial').innerHTML = window.ConteudoDogmas
                ? window.ConteudoDogmas.render(item)
                : '';
            document.getElementById('modal-proof-link').href = `prova.html#${item.id}`;
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else dialog.setAttribute('open', '');
        }
        function closeDogmaDialog() {
            if (typeof dialog.close === 'function') dialog.close();
            else dialog.removeAttribute('open');
        }
        document.getElementById('modal-close-btn').addEventListener('click', closeDogmaDialog);
        document.getElementById('modal-close-secondary').addEventListener('click', closeDogmaDialog);
        dialog.addEventListener('click', (event) => {
            if (event.target === dialog) closeDogmaDialog();
        });

        /* -------------------------------------------------------------------
           Bootstrap Editorial Content
           ------------------------------------------------------------------- */
        (async () => {
            try {
                const data = await window.ConteudoDogmas.load();
                categoriasMap = data.categorias || {};
                renderCategoryPills();
                renderDogmaGrid();
            } catch (error) {
                countEl.textContent = '';
                gridEl.innerHTML = `<div class="py-8 text-sm text-rubric">Não foi possível carregar os dogmas (${esc(error.message)}).</div>`;
            }
        })();
    
