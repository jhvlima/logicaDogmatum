        const esc = (v) => window.ConteudoDogmas ? window.ConteudoDogmas.escape(v) : String(v ?? '');
        const safeUrl = (u) => /^https?:\/\//i.test(String(u || '')) ? String(u) : '';
        const noStraggler = (value) => {
            const text = String(value ?? '').trim();
            const parts = text.split(/\s+/);
            if (parts.length < 4) return text;
            const last = parts[parts.length - 1];
            const prev = parts[parts.length - 2];
            if ((prev.length + 1 + last.length) > 26) return text;
            return text.replace(/\s+([^\s]+)$/, '\u00A0$1');
        };

        const CATEGORIAS_MAP = {
            "Sobre Deus": [
                "A Existencia de Deus (conhecivel pela razao)", "A Existencia de Deus como Objeto de Fe", "A Unidade de Deus", "Deus e Eterno", "A Santissima Trindade"
            ],
            "Sobre Jesus Cristo": [
                "Jesus Cristo e verdadeiro Deus e Filho de Deus por Essencia", "Jesus possui duas naturezas (divina e humana) sem confusao", "Cada natureza em Cristo possui uma vontade e operacao proprias", "Jesus Cristo e o Filho Natural de Deus", "O sacrificio de Cristo na Cruz foi um verdadeiro sacrificio", "Cristo redimiu e reconciliou a humanidade com Deus", "Cristo ressuscitou dos mortos ao terceiro dia", "Cristo ascendeu em Corpo e Alma aos Ceus"
            ],
            "Sobre a Criação": [
                "Tudo o que existe foi criado por Deus a partir do Nada (ex nihilo)", "O mundo teve um inicio no tempo", "Deus conserva todas as coisas criadas na existencia"
            ],
            "Sobre o Ser Humano": [
                "O ser humano e composto de corpo material e alma espiritual", "O pecado de Adao propaga-se por geracao (Pecado Original)", "O homem caido nao pode redimir-se a si mesmo"
            ],
            "Dogmas Marianos": [
                "A Maternidade Divina de Maria (Theotokos)", "A Virgindade Perpetua de Maria", "A Imaculada Conceicao de Maria", "A Assuncao de Maria em Corpo e Alma"
            ],
            "Sobre o Papa e a Igreja": [
                "A Igreja foi fundada por Jesus Cristo", "Cristo conferiu a Pedro o primado de jurisdicao sobre toda a Igreja", "O Papa possui poder de jurisdicao pleno e supremo sobre a Igreja", "O Papa e infalivel quando fala ex cathedra", "A Igreja e infalivel ao definir materia de fe e costumes"
            ],
            "Sobre os Sacramentos": [
                "O Batismo e um verdadeiro Sacramento instituido por Cristo", "A Confirmacao e um verdadeiro Sacramento", "A Igreja tem o poder de perdoar os pecados cometidos apos o Batismo", "A Confissao Sacramental e de direito divino e necessaria para a salvacao", "A Eucaristia e um verdadeiro Sacramento instituido por Cristo", "A Presenca Real de Cristo na Eucaristia pela Transubstanciacao", "A Uncao dos Enfermos e um verdadeiro Sacramento", "A Ordem e um verdadeiro Sacramento", "O Matrimonio e um verdadeiro Sacramento"
            ],
            "Sobre as Últimas Coisas": [
                "A Morte e consequencia do pecado", "O Ceu (visao beatifica) e o destino dos justos", "O Inferno existe e e eterno", "O Purgatorio existe como estado de purificacao", "No fim do mundo, Cristo voltara para julgar", "A Ressurreicao dos mortos no Ultimo Dia", "Havera um Juizo Universal"
            ]
        };

        function categoryTone(cat) {
            if (cat === 'Sobre Deus' || cat === 'Sobre a Criação') return { dot: 'cat-dot-abbey', badge: 'badge-abbey' };
            if (cat === 'Sobre Jesus Cristo' || cat === 'Sobre o Ser Humano') return { dot: 'cat-dot-rubric', badge: 'badge-rubric' };
            if (cat === 'Dogmas Marianos' || cat === 'Sobre o Papa e a Igreja') return { dot: 'cat-dot-marian', badge: 'badge-marian' };
            return { dot: 'cat-dot-gold', badge: 'badge-gold' };
        }

        let currentProof = null;
        let currentView = 'text';
        let allDogmas = [];
        let globalGraphData = null;
        let globalSimulation = null;
        let activeFilters = {
            dogma: true,
            revelacao: true,
            pressuposto: true,
            magisterio: true,
            axioma: true,
            objecao: true
        };
        let hideIsolatedNodes = false;

        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const mobileCloseBtn = document.getElementById('mobile-close-btn');
        const sidebar = document.getElementById('sidebar');
        const sidebarBackdrop = document.getElementById('sidebar-backdrop');
        const desktopSidebarToggle = document.getElementById('desktop-sidebar-toggle');
        const iconSidebarCollapse = document.getElementById('icon-sidebar-collapse');
        const iconSidebarExpand = document.getElementById('icon-sidebar-expand');
        const SIDEBAR_STORAGE_KEY = 'prova-sidebar-collapsed';
        let desktopSidebarCollapsed = false;
        let resizeTimer;

        function scheduleLayoutRefresh(delay = 150) {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (currentView === 'tree' && currentProof) {
                    renderArgumentTree(currentProof, document.getElementById('tree-container'));
                } else if (currentView === 'global') {
                    renderGlobalGraph(document.getElementById('global-graph-container'));
                }
            }, delay);
        }

        function syncSidebarInert() {
            if (sidebar) {
                sidebar.inert = window.innerWidth >= 768 && desktopSidebarCollapsed;
            }
        }

        function applyDesktopSidebarState(collapsed, { refresh = true, persist = true } = {}) {
            desktopSidebarCollapsed = Boolean(collapsed);
            if (sidebar) {
                sidebar.classList.toggle('is-collapsed', desktopSidebarCollapsed);
            }
            syncSidebarInert();

            if (desktopSidebarToggle) {
                const label = desktopSidebarCollapsed ? 'Expandir barra lateral' : 'Recuar barra lateral';
                desktopSidebarToggle.setAttribute('aria-expanded', String(!desktopSidebarCollapsed));
                desktopSidebarToggle.setAttribute('aria-label', label);
                desktopSidebarToggle.setAttribute('title', label);
            }
            if (iconSidebarCollapse) iconSidebarCollapse.classList.toggle('hidden', desktopSidebarCollapsed);
            if (iconSidebarExpand) iconSidebarExpand.classList.toggle('hidden', !desktopSidebarCollapsed);

            if (persist) {
                try {
                    localStorage.setItem(SIDEBAR_STORAGE_KEY, desktopSidebarCollapsed ? '1' : '0');
                } catch {}
            }

            if (refresh) {
                const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                scheduleLayoutRefresh(reduceMotion ? 0 : 240);
            }
        }

        function toggleMobileMenu() {
            const isOpen = !sidebar.classList.contains('-translate-x-full');
            if (isOpen) {
                sidebar.classList.add('-translate-x-full');
                sidebarBackdrop.classList.add('hidden');
            } else {
                sidebar.classList.remove('-translate-x-full');
                sidebarBackdrop.classList.remove('hidden');
            }
        }

        if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', toggleMobileMenu);
        if (mobileCloseBtn) mobileCloseBtn.addEventListener('click', toggleMobileMenu);
        if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', toggleMobileMenu);
        if (desktopSidebarToggle) {
            desktopSidebarToggle.addEventListener('click', () => applyDesktopSidebarState(!desktopSidebarCollapsed));
        }

        let initialSidebarCollapsed = false;
        try {
            initialSidebarCollapsed = localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
        } catch {}
        applyDesktopSidebarState(initialSidebarCollapsed, { refresh: false, persist: false });

        const categoryLookup = {};
        Object.keys(CATEGORIAS_MAP).forEach((cat) => {
            CATEGORIAS_MAP[cat].forEach((dogmaName) => {
                categoryLookup[dogmaName] = cat;
            });
        });

        let editorialContent;
        async function loadIndex() {
            try {
                const res = await fetch('data/proofs/index.json');
                if (!res.ok) throw new Error('Não foi possível carregar o índice de dogmas');
                allDogmas = await res.json();
                editorialContent = await ConteudoDogmas.load();
                for (const item of Object.values(editorialContent.categorias).flat()) {
                    const existing = allDogmas.find((d) => d.id === item.id);
                    if (existing) existing.nome = item.title;
                    else allDogmas.push({ id: item.id, nome: item.title });
                }
                renderCategories(allDogmas);
                checkUrlRoute();
            } catch (e) {
                document.getElementById('dogma-list-container').innerHTML =
                    `<p class="text-rubric text-xs p-4">Erro ao carregar o índice de dogmas: ${esc(e.message)}</p>`;
            }
        }

        function renderCategories(dogmas) {
            const container = document.getElementById('dogma-list-container');
            container.innerHTML = '';

            const categorized = Object.create(null);
            dogmas.forEach((d) => {
                const cat = Object.entries(editorialContent.categorias).find(([, items]) => items.some((item) => item.id === d.id))?.[0]
                    || categoryLookup[d.nome]
                    || 'Outros Dogmas';
                if (!categorized[cat]) categorized[cat] = [];
                categorized[cat].push(d);
            });

            const order = [...new Set([...Object.keys(editorialContent.categorias), ...Object.keys(CATEGORIAS_MAP), 'Outros Dogmas'])];

            order.forEach((catName) => {
                if (!categorized[catName] || categorized[catName].length === 0) return;
                const tone = categoryTone(catName);

                const catDiv = document.createElement('div');
                catDiv.className = 'bg-sheet border border-rule';

                const header = document.createElement('button');
                header.type = 'button';
                header.className = 'category-header w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 bg-paper-alt transition-colors text-left';
                header.setAttribute('aria-expanded', 'false');
                header.innerHTML = `
                    <span class="font-display text-[1rem] font-semibold text-ink flex items-center gap-2 min-w-0">
                        <span class="w-2 h-2 shrink-0 ${tone.dot}" aria-hidden="true"></span>
                        <span class="truncate">${esc(catName)}</span>
                        <span class="font-mono text-[11px] font-normal text-ink-muted">(${categorized[catName].length})</span>
                    </span>
                    <svg class="chevron w-4 h-4 text-ink-muted shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 9l-7 7-7-7"></path>
                    </svg>
                `;

                const content = document.createElement('div');
                content.className = 'category-content bg-sheet divide-y divide-rule/70 border-t border-rule';

                categorized[catName].forEach((d) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'w-full min-h-[40px] text-left px-3.5 py-2 text-xs text-ink-muted hover:bg-paper hover:text-ink transition-colors dogma-item';
                    btn.textContent = d.nome || d.id;
                    btn.dataset.id = d.id;
                    btn.dataset.name = d.nome || d.id;
                    btn.onclick = () => {
                        document.querySelectorAll('.dogma-item').forEach((b) => {
                            b.classList.remove('bg-abbey', 'text-sheet', 'font-semibold');
                            b.classList.add('text-ink-muted', 'hover:bg-paper', 'hover:text-ink');
                        });
                        btn.classList.remove('text-ink-muted', 'hover:bg-paper', 'hover:text-ink');
                        btn.classList.add('bg-abbey', 'text-sheet', 'font-semibold');
                        loadProof(d.id, d.nome || d.id);
                        if (window.innerWidth < 768) toggleMobileMenu();
                    };
                    content.appendChild(btn);
                });

                header.onclick = () => {
                    const isOpen = content.classList.contains('open');
                    if (!isOpen) {
                        content.classList.add('open');
                        header.classList.add('is-open');
                        header.setAttribute('aria-expanded', 'true');
                    } else {
                        content.classList.remove('open');
                        header.classList.remove('is-open');
                        header.setAttribute('aria-expanded', 'false');
                    }
                };

                catDiv.appendChild(header);
                catDiv.appendChild(content);
                container.appendChild(catDiv);
            });
        }

        function checkUrlRoute() {
            const urlParams = new URLSearchParams(window.location.search);
            const paramDogma = urlParams.get('dogma');
            const hashDogma = window.location.hash.replace('#', '');
            const targetId = paramDogma || hashDogma;

            if (targetId === 'global') {
                showView('global');
                return;
            }

            if (targetId && allDogmas.length > 0) {
                const found = allDogmas.find((d) => d.id === targetId);
                if (found) {
                    const btn = document.querySelector(`.dogma-item[data-id="${found.id}"]`);
                    if (btn) {
                        const content = btn.parentElement;
                        const header = content.previousElementSibling;
                        content.classList.add('open');
                        if (header) {
                            header.classList.add('is-open');
                            header.setAttribute('aria-expanded', 'true');
                        }
                        btn.click();
                    }
                }
            }
        }

        window.addEventListener('hashchange', checkUrlRoute);

        async function loadProof(id, nome) {
            document.getElementById('welcome-state').style.display = 'none';
            document.getElementById('toggle-container').style.display = 'inline-flex';

            if (window.location.hash !== `#${id}`) {
                history.pushState(null, '', `#${id}`);
            }

            const res = await fetch(`data/proofs/${id}.json`);
            const textContainer = document.getElementById('text-container');
            const title = document.getElementById('selected-title');

            const editorial = ConteudoDogmas.find(editorialContent, id);
            if (!res.ok && !editorial) {
                textContainer.innerHTML = '<div class="max-w-3xl mx-auto callout-rubric p-6 text-sm text-rubric font-semibold">Erro: Prova lógica não encontrada ou não gerada no servidor.</div>';
                title.textContent = nome;
                showView('text');
                return;
            }

            const data = res.ok ? await res.json() : { dogma: id, nome: editorial.title, significado: editorial.def, veredito: 'nao_modelado' };
            currentProof = data;
            title.textContent = editorial?.title || data.nome || id;

            showView(currentView === 'global' ? 'text' : currentView);
        }

        function showView(view) {
            currentView = view;
            const treeContainer = document.getElementById('tree-container');
            const textContainer = document.getElementById('text-container');
            const globalGraphContainer = document.getElementById('global-graph-container');
            const welcomeState = document.getElementById('welcome-state');
            const title = document.getElementById('selected-title');

            document.getElementById('view-text').classList.remove('active');
            document.getElementById('view-tree').classList.remove('active');
            document.getElementById('view-global').classList.remove('active');

            treeContainer.classList.add('hidden');
            textContainer.classList.add('hidden');
            globalGraphContainer.classList.add('hidden');

            if (view === 'tree') {
                document.getElementById('view-tree').classList.add('active');
                treeContainer.classList.remove('hidden');
                if (welcomeState && currentProof) welcomeState.style.display = 'none';
                if (currentProof) renderArgumentTree(currentProof, treeContainer);
            } else if (view === 'global') {
                document.getElementById('view-global').classList.add('active');
                globalGraphContainer.classList.remove('hidden');
                if (welcomeState) welcomeState.style.display = 'none';
                title.textContent = 'Grafo Geral da Doutrina';
                renderGlobalGraph(globalGraphContainer);
            } else {
                document.getElementById('view-text').classList.add('active');
                textContainer.classList.remove('hidden');
                if (welcomeState && currentProof) welcomeState.style.display = 'none';
                if (currentProof) {
                    title.textContent = ConteudoDogmas.find(editorialContent, currentProof.dogma)?.title || currentProof.nome || currentProof.dogma;
                    textContainer.innerHTML = renderProofText(currentProof);
                }
            }
        }

        function vereditoLabel(veredito) {
            const labels = {
                solido: 'Sólido',
                objecao_nao_resolvida: 'Em disputa',
                sem_fundamento: 'Sem fundamento modelado',
                nao_modelado: 'Não modelado',
                incompleto: 'Incompleto',
                definicao_magisterial_presente: 'Definição presente',
                definicao_magisterial_resistente: 'Resistente nos dados',
                conflito_nos_dados: 'Conflito nos dados'
            };
            return labels[veredito] || String(veredito || 'indefinido').replace(/_/g, ' ');
        }

        function vereditoBadgeClass(veredito) {
            if (veredito === 'definicao_magisterial_resistente' || veredito === 'solido') return 'bg-[#f6f2e9] text-[#132820]';
            if (veredito === 'definicao_magisterial_presente') return 'bg-[#e8c982] text-[#17201c]';
            if (veredito === 'conflito_nos_dados' || veredito === 'objecao_nao_resolvida') return 'bg-[#8f3a2b] text-[#fbf9f4]';
            return 'bg-[#f5edd9] text-[#5b410f]';
        }

        function renderProofText(data) {
            const presentation = ConteudoDogmas.find(editorialContent, data.dogma);
            const titleText = presentation?.title || data.nome || data.dogma;
            const summaryText = presentation?.def || data.significado || 'Nenhuma definição teológica adicional registrada.';

            let html = `
            <div class="max-w-4xl mx-auto bg-sheet border border-rule mb-12">

                <!-- Focal Abbey Header -->
                <div class="focal-abbey p-6 sm:p-10 space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <span class="folio-label text-[#e8c982] inline-flex items-center gap-2">
                            <svg class="w-3.5 h-4 shrink-0" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                                <path d="M8 1.5v17M3 6.5h10"/>
                            </svg>
                            <span>Dossiê Epistêmico · ${esc(data.dogma)}</span>
                        </span>
                        <span class="inline-flex items-center px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${vereditoBadgeClass(data.veredito)}">
                            ${esc(vereditoLabel(data.veredito))}
                        </span>
                    </div>
                    <h2 class="font-display text-3xl sm:text-4xl font-semibold text-[#f6f2e9] leading-tight">
                        ${esc(titleText)}
                    </h2>
                    <p class="editorial-prose text-[#e7e2d6] max-w-[65ch]">
                        ${esc(noStraggler(summaryText))}
                    </p>
                    ${EXPLICACAO_VEREDITO[data.veredito] ? `<p class="text-xs text-[#d8e2dc] leading-relaxed border-l-2 border-[#e8c982] pl-3 max-w-[65ch]">${esc(noStraggler(EXPLICACAO_VEREDITO[data.veredito]))}</p>` : ''}
                </div>
            `;

            if (data.definicao_dogmatica && Object.keys(data.definicao_dogmatica).length > 0) {
                const def = data.definicao_dogmatica;
                html += `
                <section class="p-6 sm:p-10 border-b border-rule space-y-4">
                    <div class="flex items-center gap-2.5">
                        <span id="dossie-01" class="folio-label text-rubric scroll-mt-6">01 · Núcleo Doutrinário</span>
                    </div>
                    <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Definição Magisterial</h3>
                    <div class="callout-gold p-5 sm:p-6 space-y-3">
                        <span class="folio-label text-[11px] text-[#6e5013] block">Formulação editorial do projeto vinculada à fonte magisterial abaixo</span>
                        <p class="editorial-prose text-[1.16rem] text-ink font-medium leading-relaxed">${esc(noStraggler(def.texto))}</p>
                        <div class="flex flex-wrap gap-2 pt-1">
                            ${def.grau ? `<span class="badge-abbey">${esc(String(def.grau).replace(/_/g, ' '))}</span>` : ''}
                            ${def.fonte_id ? `<span class="badge-marian">Fonte: ${esc(def.fonte_id)}</span>` : ''}
                            ${def.fonte_aprovada ? `<span class="badge-abbey">Fonte aprovada</span>` : `<span class="badge-rubric">Fonte pendente</span>`}
                        </div>
                        ${def.conexao_revelacao ? `<p class="text-sm text-ink-muted leading-relaxed pt-3 border-t border-[#dcc48e]">${esc(noStraggler(def.conexao_revelacao))}</p>` : ''}
                    </div>
                </section>
                `;
            }

            if (data.pressupostos_assentimento && data.pressupostos_assentimento.length > 0) {
                html += `
                <section class="p-6 sm:p-10 border-b border-rule bg-paper space-y-5">
                    <div class="space-y-1">
                        <span id="dossie-02" class="folio-label text-rubric scroll-mt-6">02 · Condições Prévias</span>
                        <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Pressupostos de Assentimento</h3>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                `;
                data.pressupostos_assentimento.forEach((p) => {
                    html += `
                        <div class="bg-sheet border border-rule border-t-2 border-t-marian p-4 sm:p-5 space-y-2">
                            <div class="flex items-start justify-between gap-2">
                                <strong class="text-ink text-xs font-mono break-all">${esc(String(p.id).replace(/_/g, ' '))}</strong>
                                <span class="badge-marian shrink-0">${esc(p.nivel)}</span>
                            </div>
                            <p class="editorial-prose text-[0.98rem] text-ink leading-relaxed">${esc(noStraggler(p.proposicao))}</p>
                            <p class="text-xs text-ink-muted italic">${esc(noStraggler(p.papel))}</p>
                        </div>
                    `;
                });
                html += `</div></section>`;
            }

            if (data.revelacoes_base && data.revelacoes_base.length > 0) {
                html += `
                <section class="p-6 sm:p-10 border-b border-rule space-y-5">
                    <div class="space-y-1">
                        <span id="dossie-03" class="folio-label text-rubric scroll-mt-6">03 · Depósito da Fé</span>
                        <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Revelações Base</h3>
                    </div>
                    <div class="space-y-3">
                `;
                data.revelacoes_base.forEach((r) => {
                    html += `
                        <div class="bg-paper border border-rule p-4 sm:p-5 space-y-2">
                            <div class="flex flex-wrap items-center gap-2">
                                <strong class="text-ink text-xs font-mono">${esc(String(r.id).replace(/_/g, ' '))}</strong>
                                <span class="badge-rubric">${esc(r.tipo)}</span>
                                <span class="badge-gold">${esc(String(r.modo).replace(/_/g, ' '))}</span>
                            </div>
                            <p class="editorial-prose text-[1rem] text-ink leading-relaxed">${esc(noStraggler(r.proposicao))}</p>
                            ${r.nota ? `<p class="text-xs text-ink-muted italic">${esc(noStraggler(r.nota))}</p>` : ''}
                        </div>
                    `;
                });
                html += `</div></section>`;
            }

            if (data.sustentacao) {
                html += `
                <section class="p-6 sm:p-10 border-b border-rule bg-paper space-y-5">
                    <div class="space-y-1">
                        <span id="dossie-04" class="folio-label text-rubric scroll-mt-6">04 · Escritura, Tradição &amp; Concílios</span>
                        <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Bases de Sustentação</h3>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                `;

                if (data.sustentacao.axioma) {
                    html += `
                        <div class="md:col-span-2 callout-abbey p-5 space-y-1.5">
                            <span class="folio-label text-abbey block">Fundamento Axiomático Principal</span>
                            <p class="editorial-prose text-[1.08rem] text-ink font-medium leading-relaxed">${esc(noStraggler(data.sustentacao.axioma))}</p>
                        </div>`;
                }

                if (data.sustentacao.biblicos && data.sustentacao.biblicos.length > 0) {
                    html += `
                        <div class="bg-sheet border border-rule p-5 space-y-3">
                            <span class="folio-label text-rubric block border-b border-rule pb-2">Sagrada Escritura</span>
                            <ul class="space-y-2">`;
                    data.sustentacao.biblicos.forEach((b) => {
                        html += `<li class="flex items-start gap-2 text-ink text-xs leading-relaxed"><span class="text-rubric font-bold shrink-0" aria-hidden="true">·</span><span>${esc(formatarPassagem(b))}</span></li>`;
                    });
                    html += `</ul></div>`;
                }

                if (data.sustentacao.documentos && data.sustentacao.documentos.length > 0) {
                    html += `
                        <div class="bg-sheet border border-rule p-5 space-y-3">
                            <span class="folio-label text-abbey block border-b border-rule pb-2">Magistério / Documentos</span>
                            <ul class="space-y-2">`;
                    data.sustentacao.documentos.forEach((d) => {
                        html += `<li class="flex items-start gap-2 text-ink text-xs leading-relaxed"><span class="text-abbey font-bold shrink-0" aria-hidden="true">·</span><span>${esc(noStraggler(d))}</span></li>`;
                    });
                    html += `</ul></div>`;
                }

                if (data.sustentacao.concilios && data.sustentacao.concilios.length > 0) {
                    html += `
                        <div class="md:col-span-2 bg-sheet border border-rule p-5 space-y-3">
                            <span class="folio-label text-ink-muted block">Concílios Ecumênicos</span>
                            <div class="flex flex-wrap gap-2">`;
                    data.sustentacao.concilios.forEach((c) => {
                        html += `<span class="folio-label text-[11px] bg-paper-alt border border-rule px-2.5 py-1 text-rubric">${esc(c)}</span>`;
                    });
                    html += `</div></div>`;
                }

                html += `</div></section>`;
            }

            if (data.referencias_magisteriais && data.referencias_magisteriais.length > 0) {
                html += `
                <section class="p-6 sm:p-10 border-b border-rule space-y-5">
                    <div class="space-y-1">
                        <span id="dossie-05" class="folio-label text-rubric scroll-mt-6">05 · Conferência Primária</span>
                        <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Referências Magisteriais Aprovadas</h3>
                    </div>
                    <div class="space-y-4">
                `;

                data.referencias_magisteriais.forEach((ref) => {
                    const meta = [ref.autor, ref.ano, ref.referencia].filter(Boolean).join(' · ');
                    const linkUrl = safeUrl(ref.url);
                    html += `
                        <article class="border border-rule bg-paper">
                            <div class="p-5 border-b border-rule flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                                <div class="space-y-1.5">
                                    <p class="font-display text-xl font-semibold text-ink leading-snug">${esc(ref.titulo || ref.id)}</p>
                                    ${meta ? `<p class="folio-label text-[11px] text-ink-muted">${esc(meta)}</p>` : ''}
                                    <div class="flex flex-wrap gap-2 pt-0.5">
                                        ${ref.tipo_fonte ? `<span class="badge-marian">Tipo: ${esc(ROTULOS_TIPO_FONTE[ref.tipo_fonte] || humanizar(ref.tipo_fonte))}</span>` : ''}
                                        ${ref.papel ? `<span class="badge-gold">Função: ${esc(ROTULOS_PAPEL_FONTE[ref.papel] || humanizar(ref.papel))}</span>` : ''}
                                        ${ref.status_revisao === 'aprovado_manual' ? `<span class="badge-abbey">Revisão: conferida manualmente</span>` : ''}
                                    </div>
                                    ${ref.nota ? `<p class="text-xs text-ink-muted mt-1 leading-relaxed">${esc(noStraggler(ref.nota))}</p>` : ''}
                                </div>
                                ${linkUrl ? `<a href="${esc(linkUrl)}" target="_blank" rel="noopener noreferrer" class="shrink-0 min-h-[40px] px-4 bg-abbey text-sheet text-xs font-semibold hover:bg-abbey-dark transition-colors inline-flex items-center self-start">Abrir fonte ↗</a>` : ''}
                            </div>
                    `;

                    if (ref.citacoes && ref.citacoes.length > 0) {
                        html += `<div class="p-5 bg-sheet space-y-3"><span class="folio-label text-[11px] text-ink-muted block">Texto magisterial</span>`;
                        ref.citacoes.forEach((cit) => {
                            html += `
                                <blockquote class="border-l border-rubric pl-4 editorial-prose text-[0.98rem] text-ink italic leading-relaxed">
                                    «${esc(noStraggler(cit.texto))}»
                                    ${cit.referencia ? `<footer class="mt-1.5 folio-label text-[11px] text-abbey not-italic">Referência: ${esc(cit.referencia)}</footer>` : ''}
                                </blockquote>
                            `;
                        });
                        html += `</div>`;
                    }

                    html += `</article>`;
                });

                html += `</div></section>`;
            }

            if (data.axiomas && data.axiomas.length > 0) {
                html += `
                <section class="p-6 sm:p-10 border-b border-rule space-y-5">
                    <div class="space-y-1">
                        <span id="dossie-06" class="folio-label text-rubric scroll-mt-6">06 · Premissas do Modelo</span>
                        <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Axiomas que Justificam o Dogma</h3>
                        <p class="text-sm text-ink-muted leading-relaxed max-w-[64ch]">Verdades primeiras que o modelo toma como ponto de partida, sem demonstrá-las, e das quais este dogma decorre.</p>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                `;
                data.axiomas.forEach((a) => {
                    html += `
                        <div class="bg-sheet border border-rule border-t-2 border-t-abbey p-4 sm:p-5 space-y-2">
                            <div class="flex items-start justify-between gap-2">
                                <strong class="text-ink text-xs font-mono break-all">${esc(String(a.id).replace(/_/g, ' '))}</strong>
                                <span class="badge-abbey shrink-0">axioma</span>
                            </div>
                            <p class="editorial-prose text-[0.98rem] text-ink leading-relaxed">${esc(noStraggler(a.descricao))}</p>
                            ${a.justificativa ? `<p class="text-xs text-ink-muted leading-relaxed"><strong class="text-ink">Por que sustenta este dogma:</strong> ${esc(noStraggler(a.justificativa))}</p>` : ''}
                        </div>
                    `;
                });
                html += `</div></section>`;
            }

            if (data.objecoes && data.objecoes.length > 0) {
                html += `
                <section class="p-6 sm:p-10 bg-paper space-y-5">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div class="space-y-1">
                            <span id="dossie-07" class="folio-label text-rubric scroll-mt-6">07 · Dialética Histórica</span>
                            <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Objeções Identificadas (${data.objecoes.length})</h3>
                        </div>
                        ${data.status_objecoes ? `<span class="${data.status_objecoes === 'objecoes_registradas_resolvidas' ? 'badge-abbey' : 'badge-gold'}">${esc(ROTULOS_STATUS_OBJECOES[data.status_objecoes] || data.status_objecoes)}</span>` : ''}
                    </div>
                    <div class="space-y-4">
                `;

                ConteudoDogmas.ordenarObjecoes(data.objecoes).forEach((obj) => {
                    html += `
                        <div class="border border-rule bg-sheet overflow-hidden">
                            <div class="callout-rubric border-x-0 border-b border-b-[#dec1b6] p-5 space-y-2">
                                <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                    <div class="space-y-1">
                                        <span class="folio-label text-[11px] text-rubric block">Argumento Opositor</span>
                                        <p class="font-display text-xl font-semibold text-ink leading-tight">${esc(String(obj.argumento || '').replace(/_/g, ' '))}</p>
                                        ${obj.versiculo ? `<p class="text-xs text-ink-muted"><strong class="text-ink">Referência Bíblica:</strong> ${esc(formatarPassagem(obj.versiculo))}</p>` : ''}
                                        ${obj.suporte_argumento ? `<p class="text-xs text-ink-muted"><strong class="text-ink">Suporte:</strong> ${esc(noStraggler(obj.suporte_argumento))}</p>` : ''}
                                    </div>
                                    ${obj.tipo_heresia ? `<span class="badge-rubric shrink-0 self-start">${esc(obj.tipo_heresia)}</span>` : ''}
                                </div>
                            </div>
                    `;

                    if (obj.resolucao) {
                        const resText = typeof obj.resolucao === 'object' ? (obj.resolucao.texto || '') : String(obj.resolucao);
                        html += `
                            <div class="callout-abbey border-x-0 border-b-0 p-5 space-y-1.5">
                                <span class="folio-label text-[11px] text-abbey block">Resolução Teológica Oficial</span>
                                <p class="editorial-prose text-[0.98rem] text-ink leading-relaxed">${esc(noStraggler(resText))}</p>
                            </div>
                        `;
                    }

                    html += `</div>`;
                });

                html += `</div></section>`;
            } else if (data.veredito !== 'nao_modelado' && data.status_objecoes) {
                html += `
                <section class="p-6 sm:p-10 bg-paper space-y-4">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div class="space-y-1">
                            <span id="dossie-07" class="folio-label text-rubric scroll-mt-6">07 · Dialética Histórica</span>
                            <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Objeções Identificadas (0)</h3>
                        </div>
                        <span class="badge-gold">${esc(ROTULOS_STATUS_OBJECOES[data.status_objecoes] || data.status_objecoes)}</span>
                    </div>
                    <p class="editorial-prose text-sm text-ink-muted max-w-[65ch]">
                        Ainda não há objeções cadastradas para este dogma. A ausência de objeções registradas não equivale a pesquisa concluída nem à resolução exaustiva de objeções históricas.
                    </p>
                </section>`;
            }

            html += `<div class="p-6 sm:p-10 border-t border-rule editorial-content-block text-sm text-ink-muted">${ConteudoDogmas.render(ConteudoDogmas.find(editorialContent, data.dogma))}</div>`;
            html += `</div>`;
            return html;
        }

        /* -------------------------------------------------------------------
           Árvore do argumento

           Lê-se da esquerda para a direita: o dogma, as sete perguntas do
           dossiê (as mesmas seções numeradas de 01 a 07) e os itens cadastrados
           em cada uma, com o texto de verdade no lugar de rótulos genéricos.
           Em telas estreitas o desenho vira uma árvore recuada, de cima para baixo.

           A forma e a cor da marca dizem o papel do item no argumento (sustenta,
           objeta, responde, ainda não cadastrado); a categoria vem escrita no ramo.
           Clicar num item abre a ficha com o texto completo; clicar numa pergunta
           recolhe ou abre o ramo.
           ------------------------------------------------------------------- */
        const LIVROS_BIBLICOS = {
            genesis: 'Gênesis', exodo: 'Êxodo', levitico: 'Levítico', numeros: 'Números', deuteronomio: 'Deuteronômio',
            salmos: 'Salmos', proverbios: 'Provérbios', sabedoria: 'Sabedoria', isaias: 'Isaías', jeremias: 'Jeremias',
            ezequiel: 'Ezequiel', daniel: 'Daniel', malaquias: 'Malaquias', '2_macabeus': '2 Macabeus',
            mateus: 'Mateus', marcos: 'Marcos', lucas: 'Lucas', joao: 'João', atos: 'Atos', romanos: 'Romanos',
            '1_corintios': '1 Coríntios', '2_corintios': '2 Coríntios', galatas: 'Gálatas', efesios: 'Efésios',
            filipenses: 'Filipenses', colossenses: 'Colossenses', '1_tessalonicenses': '1 Tessalonicenses',
            '2_tessalonicenses': '2 Tessalonicenses', '1_timoteo': '1 Timóteo', '2_timoteo': '2 Timóteo', tito: 'Tito',
            hebreus: 'Hebreus', tiago: 'Tiago', '1_pedro': '1 Pedro', '2_pedro': '2 Pedro', '1_joao': '1 João',
            judas: 'Judas', apocalipse: 'Apocalipse'
        };

        const humanizar = (valor) => {
            const texto = String(valor ?? '').replace(/_/g, ' ').trim();
            return texto ? texto[0].toUpperCase() + texto.slice(1) : '';
        };

        // "passagem(joao,1,1)" (como o Prolog exporta) -> "João 1,1".
        function formatarPassagem(valor) {
            const achado = /^passagem\(\s*'?([^',]+)'?\s*,\s*(\d+)\s*,\s*(\d+)/.exec(String(valor ?? ''));
            if (!achado) return String(valor ?? '');
            return `${LIVROS_BIBLICOS[achado[1]] || humanizar(achado[1])} ${achado[2]},${achado[3]}`;
        }

        const ROTULOS_NIVEL = { natural: 'natural', historico: 'histórico', revelacional: 'revelacional', eclesial: 'eclesial' };
        const ROTULOS_TIPO_REVELACAO = { explicita: 'explícita', implicita: 'implícita', virtual: 'virtual' };
        const ROTULOS_GRAU = { definicao_solene: 'definição solene', definitivo: 'definitivo', ordinario: 'ordinário', a_confirmar: 'a confirmar' };
        const ROTULOS_PAPEL_FONTE = {
            definicao: 'definição',
            explicacao: 'explicação',
            fundamento_biblico: 'fundamento bíblico',
            contexto_historico: 'contexto histórico'
        };
        const ROTULOS_TIPO_FONTE = {
            catecismo: 'Catecismo',
            definicao_conciliar: 'definição conciliar',
            ensinamento_pontificio: 'ensinamento pontifício',
            compendio: 'compêndio',
            referencia_teologica: 'referência teológica'
        };
        const ROTULOS_STATUS_OBJECOES = {
            objecoes_nao_pesquisadas: 'Objeções ainda não pesquisadas',
            objecoes_pesquisadas_nao_registradas: 'Pesquisa concluída sem objeções registradas',
            objecoes_registradas_pendentes: 'Há objeções pendentes de resolução',
            objecoes_registradas_resolvidas: 'Objeções registradas com resposta'
        };
        const rotular = (mapa, valor) => mapa[valor] || humanizar(valor).toLowerCase();

        const EXPLICACAO_VEREDITO = {
            definicao_magisterial_resistente: 'Há definição com fonte magisterial conferida e todas as objeções cadastradas têm resposta. O resultado mede a cobertura atual dos dados — não demonstra toda a doutrina nem garante que todas as objeções possíveis foram examinadas.',
            definicao_magisterial_presente: 'Há definição com fonte magisterial conferida; ainda não há objeções cadastradas (ausência de objeção não equivale a pesquisa concluída).',
            incompleto: 'Há dados parciais, mas falta uma definição com fonte magisterial conferida.',
            nao_modelado: 'Ainda não há definição dogmática cadastrada. O veredito descreve o estado da modelagem, não a verdade do dogma.',
            conflito_nos_dados: 'Há inconsistência nos dados: uma referência que não existe ou uma objeção sem resposta.'
        };

        const LEGENDA_ARVORE = [
            ['sustenta', 'sustenta o dogma'],
            ['objeta', 'objeção'],
            ['responde', 'resposta à objeção'],
            ['lacuna', 'ainda não cadastrado']
        ];

        const estadoArvore = { dogma: null, recolhidos: new Set(), selecionado: null, fontesAguardadas: false };

        function montarArvoreArgumento(proof, titulo, apresentacao) {
            const detalhes = (pares) => pares.filter(([, valor]) => String(valor ?? '').trim() !== '');
            const folha = (campos) => ({ tipo: 'folha', papel: 'sustenta', filhos: [], detalhes: [], ...campos });
            const referencias = proof.referencias_magisteriais || [];
            const ramos = [];

            const def = proof.definicao_dogmatica || {};
            const fonteDaDefinicao = referencias.find((ref) => ref.id === def.fonte_id);
            ramos.push({
                n: '01', nome: 'Definição', pergunta: 'O que a Igreja define?', vazio: 'Sem definição dogmática cadastrada',
                filhos: def.texto ? [folha({
                    meta: rotular(ROTULOS_GRAU, def.grau),
                    texto: def.texto,
                    tituloFicha: 'Definição dogmática',
                    detalhes: detalhes([
                        ['Grau', rotular(ROTULOS_GRAU, def.grau)],
                        ['Fonte', fonteDaDefinicao ? `${fonteDaDefinicao.titulo} (${fonteDaDefinicao.referencia})` : humanizar(def.fonte_id)],
                        ['Situação da fonte', def.fonte_aprovada ? 'conferida manualmente' : 'pendente de conferência'],
                        ['Ligação com a Revelação', def.conexao_revelacao]
                    ]),
                    url: fonteDaDefinicao?.url
                })] : []
            });

            ramos.push({
                n: '02', nome: 'Pressupostos', pergunta: 'O que é preciso aceitar antes?', vazio: 'Sem pressupostos cadastrados',
                filhos: (proof.pressupostos_assentimento || []).map((p) => folha({
                    meta: rotular(ROTULOS_NIVEL, p.nivel),
                    texto: p.proposicao,
                    tituloFicha: `Pressuposto ${rotular(ROTULOS_NIVEL, p.nivel)}`,
                    detalhes: detalhes([['Por que importa', p.papel]])
                }))
            });

            ramos.push({
                n: '03', nome: 'Revelação', pergunta: 'Que verdades reveladas ele explicita?', vazio: 'Sem verdades reveladas cadastradas',
                filhos: (proof.revelacoes_base || []).map((r) => folha({
                    meta: rotular(ROTULOS_TIPO_REVELACAO, r.tipo),
                    texto: r.proposicao,
                    tituloFicha: `Verdade revelada ${rotular(ROTULOS_TIPO_REVELACAO, r.tipo)}`,
                    detalhes: detalhes([['Como o dogma a explicita', r.nota], ['Via', humanizar(r.modo).toLowerCase()]])
                }))
            });

            const sustentacao = proof.sustentacao || {};
            ramos.push({
                n: '04', nome: 'Sustentação', pergunta: 'Em que textos se apoia?', vazio: 'Sem Escritura, concílios ou documentos cadastrados',
                filhos: [
                    ...(sustentacao.biblicos || []).map((b) => folha({ meta: 'Escritura', texto: formatarPassagem(b), tituloFicha: 'Sagrada Escritura' })),
                    ...(sustentacao.axioma ? [folha({ meta: 'síntese', texto: sustentacao.axioma, tituloFicha: 'Síntese do fundamento' })] : []),
                    ...(sustentacao.concilios || []).map((c) => folha({ meta: 'concílio', texto: c, tituloFicha: 'Concílio' })),
                    ...(sustentacao.documentos || []).map((doc) => folha({ meta: 'documento', texto: doc, tituloFicha: 'Documento da Igreja' }))
                ]
            });

            ramos.push({
                n: '05', nome: 'Magistério', pergunta: 'Que fontes foram conferidas?', vazio: 'Sem fonte magisterial conferida',
                filhos: referencias.map((ref) => folha({
                    meta: rotular(ROTULOS_PAPEL_FONTE, ref.papel),
                    texto: ref.referencia ? `${ref.titulo} (${ref.referencia})` : (ref.titulo || humanizar(ref.id)),
                    tituloFicha: 'Fonte magisterial conferida',
                    detalhes: detalhes([
                        ['Autor', ref.autor],
                        ['Ano', ref.ano],
                        ...(ref.citacoes || []).map((c) => [`Citação (${c.referencia})`, `«${c.texto}»`]),
                        ['Nota', ref.nota]
                    ]),
                    url: ref.url
                }))
            });

            ramos.push({
                n: '06', nome: 'Axiomas', pergunta: 'De que verdades primeiras ele parte?', vazio: 'Sem axiomas ligados a este dogma',
                filhos: (proof.axiomas || []).map((a) => folha({
                    texto: a.descricao,
                    tituloFicha: `Axioma: ${humanizar(a.id).toLowerCase()}`,
                    detalhes: detalhes([
                        ['Por que sustenta este dogma', a.justificativa],
                        ['Temas', (a.categorias || []).map((c) => humanizar(c).toLowerCase()).join(', ')],
                        ['Peso no modelo', a.peso ? `${a.peso} de 10` : '']
                    ])
                }))
            });

            ramos.push({
                n: '07', nome: 'Objeções', pergunta: 'O que se objeta, e qual a resposta?', vazio: 'Sem objeções cadastradas',
                filhos: ConteudoDogmas.ordenarObjecoes(proof.objecoes).map((o) => {
                    const temResposta = Boolean(o.resolvida && o.resolucao && o.resolucao.texto);
                    const nome = o.tipo_heresia || humanizar(o.argumento);
                    return folha({
                        papel: 'objeta',
                        texto: nome,
                        sufixo: o.periodo_heresia || '',
                        tituloFicha: `Objeção: ${nome}`,
                        detalhes: detalhes([
                            ['Período', o.periodo_heresia],
                            ['Quem a sustentou', o.suporte_argumento],
                            ['Passagem invocada', formatarPassagem(o.versiculo)],
                            ['Situação', temResposta ? 'respondida' : 'sem resposta cadastrada']
                        ]),
                        filhos: [temResposta
                            ? folha({ papel: 'responde', texto: o.resolucao.texto, tituloFicha: `Resposta a: ${nome}` })
                            : folha({ papel: 'lacuna', texto: 'Sem resposta cadastrada', tituloFicha: `Objeção sem resposta: ${nome}` })]
                    });
                })
            });

            ramos.forEach((ramo) => {
                ramo.tipo = 'ramo';
                ramo.papel = ramo.filhos.length ? 'sustenta' : 'lacuna';
                ramo.id = `ramo-${ramo.n}`;
                ramo.filhos.forEach((filho, i) => {
                    filho.id = `${ramo.id}-${i}`;
                    filho.secao = ramo;
                    filho.filhos.forEach((neto) => {
                        neto.id = `${filho.id}-resposta`;
                        neto.secao = ramo;
                    });
                });
            });

            return {
                id: 'raiz', tipo: 'raiz', papel: 'raiz', texto: titulo, tituloFicha: titulo,
                apresentacao: apresentacao || proof.significado || '',
                detalhes: detalhes([
                    ['Veredito de modelagem', vereditoLabel(proof.veredito)],
                    ['O que o veredito diz', EXPLICACAO_VEREDITO[proof.veredito]]
                ]),
                filhos: ramos
            };
        }

        /* ---- Medição e quebra de texto (o SVG não quebra linhas sozinho) ---- */
        const medidorTexto = document.createElement('canvas').getContext('2d');
        // As mesmas fontes do CSS (.arg-titulo, .arg-ramo, .arg-nota, .arg-texto, .arg-meta).
        const FONTE = {
            titulo: { css: '600 22px "Cormorant Garamond", Georgia, serif', alt: 25 },
            ramo: { css: '600 13px "Plus Jakarta Sans", system-ui, sans-serif', alt: 18 },
            nota: { css: '400 11.5px "Plus Jakarta Sans", system-ui, sans-serif', alt: 15 },
            texto: { css: '400 13px "Plus Jakarta Sans", system-ui, sans-serif', alt: 18 },
            forte: { css: '600 13px "Plus Jakarta Sans", system-ui, sans-serif', alt: 18 },
            meta: { css: '500 10px "IBM Plex Mono", ui-monospace, monospace', alt: 18, espacamento: 0.6 }
        };

        function medir(texto, fonte) {
            medidorTexto.font = fonte.css;
            return medidorTexto.measureText(texto).width + (fonte.espacamento || 0) * texto.length;
        }

        // Quebra em linhas que caibam; a primeira pode ser mais curta (quando divide
        // o espaço com um prefixo). O que passar de maxLinhas termina em reticências.
        function quebrar(texto, fonte, larguraPrimeira, largura, maxLinhas) {
            const palavras = String(texto ?? '').trim().split(/\s+/).filter(Boolean);
            const linhas = [];
            let atual = '';
            for (const palavra of palavras) {
                const limite = linhas.length === 0 ? larguraPrimeira : largura;
                const tentativa = atual ? `${atual} ${palavra}` : palavra;
                if (!atual || medir(tentativa, fonte) <= limite) {
                    atual = tentativa;
                } else {
                    linhas.push(atual);
                    atual = palavra;
                }
            }
            if (atual) linhas.push(atual);
            if (linhas.length <= maxLinhas) return linhas;

            const visiveis = linhas.slice(0, maxLinhas);
            const limite = maxLinhas === 1 ? larguraPrimeira : largura;
            let ultima = visiveis[maxLinhas - 1];
            while (ultima.includes(' ') && medir(`${ultima}…`, fonte) > limite) {
                ultima = ultima.slice(0, ultima.lastIndexOf(' '));
            }
            visiveis[maxLinhas - 1] = `${ultima.replace(/[.,;:—-]+$/, '')}…`;
            return visiveis;
        }

        // Cada linha de rótulo: partes [{ t: texto, c: classe, dx: recuo }], largura e altura.
        const linha = (partes, fonte) => ({
            partes,
            alt: fonte.alt,
            largura: partes.reduce((soma, p) => soma + (p.dx || 0) + medir(p.t, p.f || fonte), 0)
        });
        const alturaDasLinhas = (linhas) => linhas.reduce((soma, l) => soma + l.alt, 0);
        const larguraDasLinhas = (linhas) => Math.max(0, ...linhas.map((l) => l.largura));

        function linhasDoTitulo(no, largura, maxLinhas) {
            return quebrar(no.data.texto, FONTE.titulo, largura, largura, maxLinhas)
                .map((t) => linha([{ t, c: 'arg-titulo' }], FONTE.titulo));
        }

        function linhasDoRamo(no, largura) {
            const dado = no.data;
            const primeira = [
                { t: dado.n, c: 'arg-num', f: FONTE.meta },
                { t: dado.nome, c: 'arg-ramo', dx: 6 }
            ];
            const recolhido = estadoArvore.recolhidos.has(dado.id);
            if (recolhido) primeira.push({ t: `(${dado.filhos.length})`, c: 'arg-nota', dx: 5, f: FONTE.nota });
            const nota = dado.filhos.length ? dado.pergunta : dado.vazio;
            return [
                linha(primeira, FONTE.ramo),
                ...quebrar(nota, FONTE.nota, largura, largura, 2)
                    .map((t) => linha([{ t, c: dado.filhos.length ? 'arg-nota' : 'arg-nota arg-vazio' }], FONTE.nota))
            ];
        }

        function linhasDaFolha(no, largura, maxLinhas) {
            const dado = no.data;
            const fonte = dado.papel === 'objeta' ? FONTE.forte : FONTE.texto;
            const classe = dado.papel === 'objeta' ? 'arg-texto arg-forte' : dado.papel === 'lacuna' ? 'arg-texto arg-vazio' : 'arg-texto';
            const prefixo = dado.meta ? dado.meta.toUpperCase() : '';
            const larguraPrefixo = prefixo ? medir(prefixo, FONTE.meta) + 7 : 0;
            const textos = quebrar(dado.texto, fonte, largura - larguraPrefixo, largura, maxLinhas);
            const linhas = textos.map((t, i) => linha(
                i === 0 && prefixo
                    ? [{ t: prefixo, c: 'arg-meta', f: FONTE.meta }, { t, c: classe, dx: 7 }]
                    : [{ t, c: classe }],
                fonte
            ));
            if (dado.sufixo) {
                const parte = { t: `· ${dado.sufixo}`, c: 'arg-nota', dx: 6, f: FONTE.nota };
                const ultima = linhas[linhas.length - 1];
                if (ultima.largura + 6 + medir(parte.t, FONTE.nota) <= largura) {
                    linhas[linhas.length - 1] = linha([...ultima.partes, parte], fonte);
                } else {
                    linhas.push(linha([{ ...parte, dx: 0 }], FONTE.nota));
                }
            }
            return linhas;
        }

        /* ---- Disposição em colunas (telas largas) ---- */
        function disporEmColunas(raiz, largura) {
            const margem = { topo: 20, base: 28, esq: 20, dir: 24 };
            const ramos = raiz.children || [];
            const larguraTitulo = Math.max(150, Math.min(210, largura * 0.17));

            ramos.forEach((ramo) => { ramo.linhas = linhasDoRamo(ramo, 220); });
            const larguraRamos = Math.max(...ramos.map((ramo) => larguraDasLinhas(ramo.linhas)));

            const xRaiz = margem.esq + larguraTitulo + 18;
            const xRamo = xRaiz + 46 + larguraRamos + 14;
            const xFolha = xRamo + 40;
            const xTexto = xFolha + 13;
            const larguraFolha = Math.max(220, Math.min(620, largura - margem.dir - xTexto));

            const objecoes = ramos.flatMap((ramo) => (ramo.children || []).filter((f) => f.data.papel === 'objeta'));
            objecoes.forEach((o) => { o.linhas = linhasDaFolha(o, Math.max(170, Math.min(230, largura * 0.19)), 2); });
            const larguraObjecoes = Math.max(0, ...objecoes.map((o) => larguraDasLinhas(o.linhas)));
            const xResposta = xTexto + larguraObjecoes + 46;
            const larguraResposta = Math.max(210, Math.min(470, largura - margem.dir - (xResposta + 14)));

            let y = margem.topo;
            ramos.forEach((ramo) => {
                const folhas = ramo.children || [];
                const inicio = y;
                folhas.forEach((folha) => {
                    if (!folha.linhas) folha.linhas = linhasDaFolha(folha, larguraFolha, 2);
                    let alt = alturaDasLinhas(folha.linhas);
                    const resposta = (folha.children || [])[0];
                    if (resposta) {
                        resposta.linhas = linhasDaFolha(resposta, larguraResposta, 3);
                        alt = Math.max(alt, alturaDasLinhas(resposta.linhas));
                    }
                    const bloco = Math.max(22, alt) + 9;
                    folha.x = xFolha;
                    folha.y = y + bloco / 2;
                    folha.rotuloX = xTexto;
                    folha.entrada = { x: xFolha - 9, y: folha.y };
                    if (resposta) {
                        folha.saida = { x: xTexto + larguraDasLinhas(folha.linhas) + 9, y: folha.y };
                        resposta.x = xResposta;
                        resposta.y = folha.y;
                        resposta.rotuloX = xResposta + 14;
                        resposta.entrada = { x: xResposta - 11, y: folha.y };
                    }
                    y += bloco;
                });
                // Um ramo ocupa pelo menos a altura do próprio rótulo.
                const minimo = alturaDasLinhas(ramo.linhas) + 12;
                if (y - inicio < minimo) {
                    const sobra = (minimo - (y - inicio)) / 2;
                    folhas.forEach((folha) => {
                        folha.y += sobra;
                        folha.entrada.y += sobra;
                        if (folha.saida) folha.saida.y += sobra;
                        (folha.children || []).forEach((resposta) => {
                            resposta.y += sobra;
                            resposta.entrada.y += sobra;
                        });
                    });
                    y = inicio + minimo;
                }
                ramo.x = xRamo;
                ramo.y = folhas.length ? (folhas[0].y + folhas[folhas.length - 1].y) / 2 : inicio + minimo / 2;
                ramo.rotuloX = xRamo - 14;
                ramo.ancora = 'end';
                ramo.entrada = { x: xRamo - 14 - larguraDasLinhas(ramo.linhas) - 9, y: ramo.y };
                ramo.saida = { x: xRamo + 8, y: ramo.y };
                y += 14;
            });

            raiz.linhas = linhasDoTitulo(raiz, larguraTitulo, 4);
            raiz.x = xRaiz;
            raiz.y = ramos.length ? (ramos[0].y + ramos[ramos.length - 1].y) / 2 : margem.topo + 40;
            raiz.rotuloX = xRaiz - 18;
            raiz.ancora = 'end';
            raiz.saida = { x: xRaiz + 11, y: raiz.y };

            const direita = Math.max(
                xTexto + larguraFolha,
                objecoes.length ? xResposta + 14 + larguraResposta : 0
            );
            return {
                modo: 'colunas',
                largura: Math.max(largura, direita + margem.dir),
                altura: Math.max(y - 14 + margem.base, raiz.y + alturaDasLinhas(raiz.linhas) / 2 + margem.base)
            };
        }

        /* ---- Disposição recuada (telas estreitas) ---- */
        function disporRecuada(raiz, largura) {
            const margem = { topo: 18, base: 26, esq: 22, dir: 14 };
            const passo = 20;
            let y = margem.topo;
            raiz.eachBefore((no) => {
                no.x = margem.esq + no.depth * passo;
                const disponivel = Math.max(150, largura - margem.dir - (no.x + 14));
                if (no.depth === 0) no.linhas = linhasDoTitulo(no, disponivel, 4);
                else if (no.data.tipo === 'ramo') no.linhas = linhasDoRamo(no, disponivel);
                else no.linhas = linhasDaFolha(no, disponivel, no.data.papel === 'responde' ? 5 : 3);
                const primeira = no.linhas[0].alt;
                no.y = y + Math.max(primeira, 20) / 2 + 3;
                no.rotuloX = no.x + 14;
                no.topoDoRotulo = no.y - primeira / 2;
                no.entrada = { x: no.x - 9, y: no.y };
                no.saida = { x: no.x, y: no.y + 9 };
                y += Math.max(24, alturaDasLinhas(no.linhas)) + (no.depth === 0 ? 16 : no.data.tipo === 'ramo' ? 10 : 8);
            });
            return { modo: 'recuada', largura, altura: y + margem.base };
        }

        /* ---- Desenho ---- */
        function desenharMarca(grupo, tipo, papel, recolhido) {
            if (tipo === 'raiz') {
                grupo.append('circle').attr('class', 'arg-marca-raiz').attr('r', 8);
            } else if (papel === 'lacuna') {
                grupo.append('circle').attr('class', 'arg-marca-lacuna').attr('r', 5);
            } else if (tipo === 'ramo') {
                grupo.append('circle').attr('class', recolhido ? 'arg-marca-ramo is-recolhido' : 'arg-marca-ramo').attr('r', 6);
                if (recolhido) grupo.append('path').attr('class', 'arg-sinal').attr('d', 'M-2.8,0H2.8M0,-2.8V2.8');
            } else if (papel === 'objeta') {
                grupo.append('rect').attr('class', 'arg-marca-objecao')
                    .attr('x', -4.6).attr('y', -4.6).attr('width', 9.2).attr('height', 9.2).attr('transform', 'rotate(45)');
            } else if (papel === 'responde') {
                grupo.append('circle').attr('class', 'arg-marca-resposta').attr('r', 7);
                grupo.append('path').attr('class', 'arg-sinal').attr('d', 'M-3.2,0.3L-1,2.6L3.3,-2.4');
            } else {
                grupo.append('circle').attr('class', 'arg-marca-sustenta').attr('r', 4.5);
            }
        }

        function descricaoDoNo(no) {
            const dado = no.data;
            if (dado.tipo === 'raiz') return `Dogma: ${dado.texto}. Abrir a ficha.`;
            if (dado.tipo === 'ramo') {
                return dado.filhos.length
                    ? `${dado.n}, ${dado.nome}. ${dado.pergunta} ${dado.filhos.length} ${dado.filhos.length === 1 ? 'item' : 'itens'}.`
                    : `${dado.n}, ${dado.nome}. ${dado.vazio}.`;
            }
            const papel = { sustenta: '', objeta: 'Objeção: ', responde: 'Resposta: ', lacuna: '' }[dado.papel] || '';
            return `${dado.secao.nome}. ${papel}${dado.meta ? `${dado.meta}: ` : ''}${dado.texto}${dado.sufixo ? `, ${dado.sufixo}` : ''}`;
        }

        function renderArgumentTree(proof, container) {
            const largura = container.clientWidth;
            if (largura === 0 || container.clientHeight === 0) return;

            if (estadoArvore.dogma !== proof.dogma) {
                estadoArvore.dogma = proof.dogma;
                estadoArvore.recolhidos = new Set();
                estadoArvore.selecionado = null;
            }
            // As larguras dependem das fontes da página: redesenha quando terminarem de carregar.
            if (!estadoArvore.fontesAguardadas && document.fonts && document.fonts.status !== 'loaded') {
                estadoArvore.fontesAguardadas = true;
                document.fonts.ready.then(() => {
                    if (currentView === 'tree' && currentProof) renderArgumentTree(currentProof, container);
                });
            }

            const editorial = ConteudoDogmas.find(editorialContent, proof.dogma);
            const titulo = editorial?.title || proof.nome || proof.dogma;
            const dados = montarArvoreArgumento(proof, titulo, editorial?.def);
            const raiz = d3.hierarchy(dados, (d) => (estadoArvore.recolhidos.has(d.id) ? [] : d.filhos));
            const disposicao = largura >= 880 ? disporEmColunas(raiz, largura) : disporRecuada(raiz, largura);
            const emColunas = disposicao.modo === 'colunas';

            const rolagemAnterior = container.querySelector('.arg-tree-rolagem');
            const posicao = rolagemAnterior ? [rolagemAnterior.scrollLeft, rolagemAnterior.scrollTop] : [0, 0];
            container.replaceChildren();

            const moldura = document.createElement('div');
            moldura.className = 'arg-tree';
            container.appendChild(moldura);

            /* Cabeçalho: veredito, legenda e instrução de leitura. */
            const cabecalho = document.createElement('div');
            cabecalho.className = 'arg-tree-cabecalho';
            const veredito = document.createElement('p');
            veredito.className = 'arg-tree-veredito';
            const selo = document.createElement('span');
            selo.className = 'arg-tree-selo';
            selo.dataset.veredito = proof.veredito || '';
            selo.textContent = vereditoLabel(proof.veredito);
            const explicacao = document.createElement('span');
            explicacao.textContent = EXPLICACAO_VEREDITO[proof.veredito] || '';
            veredito.append(selo, explicacao);

            const legenda = document.createElement('ul');
            legenda.className = 'arg-tree-legenda';
            legenda.setAttribute('aria-label', 'Legenda da árvore');
            LEGENDA_ARVORE.forEach(([papel, rotulo]) => {
                const item = document.createElement('li');
                const icone = d3.create('svg').attr('viewBox', '-9 -9 18 18').attr('aria-hidden', 'true');
                desenharMarca(icone.append('g'), 'folha', papel, false);
                const texto = document.createElement('span');
                texto.textContent = rotulo;
                item.append(icone.node(), texto);
                legenda.appendChild(item);
            });
            const instrucao = document.createElement('li');
            instrucao.className = 'arg-tree-instrucao';
            instrucao.textContent = emColunas
                ? 'Leia da esquerda para a direita. Clique num item para ver o texto completo; numa pergunta, para recolher o ramo.'
                : 'Toque num item para ver o texto completo; numa pergunta, para recolher o ramo.';
            legenda.appendChild(instrucao);
            cabecalho.append(veredito, legenda);

            const rolagem = document.createElement('div');
            rolagem.className = 'arg-tree-rolagem custom-scrollbar';
            const ficha = document.createElement('aside');
            ficha.className = 'arg-ficha';
            ficha.hidden = true;
            ficha.setAttribute('aria-live', 'polite');
            // Em telas estreitas o cabeçalho rola junto, para sobrar altura para a árvore.
            if (emColunas) moldura.append(cabecalho, rolagem, ficha);
            else {
                rolagem.appendChild(cabecalho);
                moldura.append(rolagem, ficha);
            }

            const svg = d3.create('svg')
                .attr('class', 'arg-tree-svg')
                .attr('width', disposicao.largura)
                .attr('height', disposicao.altura)
                .attr('viewBox', [0, 0, disposicao.largura, disposicao.altura])
                .attr('role', 'group')
                .attr('aria-label', `Árvore do argumento: ${titulo}`);
            rolagem.appendChild(svg.node());

            /* Ligações em cotovelo de cantos arredondados: um tronco vertical por nó
               e um trecho horizontal até cada filho, sem curvas que se cruzem. */
            const caminho = (ligacao) => {
                const o = ligacao.source.saida;
                const d = ligacao.target.entrada;
                if (!emColunas) {
                    const r = Math.min(7, Math.abs(d.y - o.y), Math.abs(d.x - o.x));
                    return `M${o.x},${o.y}V${d.y - r}Q${o.x},${d.y} ${o.x + r},${d.y}H${d.x}`;
                }
                if (Math.abs(o.y - d.y) < 0.5) return `M${o.x},${o.y}H${d.x}`;
                const tronco = o.x + (ligacao.source.depth === 0 ? 22 : 12);
                const r = Math.min(8, Math.abs(d.y - o.y) / 2, Math.abs(d.x - tronco));
                const s = d.y > o.y ? 1 : -1;
                return `M${o.x},${o.y}H${tronco - r}Q${tronco},${o.y} ${tronco},${o.y + s * r}V${d.y - s * r}Q${tronco},${d.y} ${tronco + r},${d.y}H${d.x}`;
            };
            const ligacoes = svg.append('g').attr('aria-hidden', 'true')
                .selectAll('path')
                .data(raiz.links())
                .join('path')
                .attr('class', 'arg-link')
                .attr('d', caminho);

            /* Nós: área de clique, marca e rótulo. */
            const nos = svg.append('g')
                .selectAll('g')
                .data(raiz.descendants())
                .join('g')
                .attr('class', (no) => `arg-node arg-node-${no.data.tipo}`)
                .attr('data-id', (no) => no.data.id)
                .attr('tabindex', 0)
                .attr('role', 'button')
                .attr('aria-label', descricaoDoNo)
                .attr('aria-expanded', (no) => (no.data.tipo === 'ramo' && no.data.filhos.length
                    ? String(!estadoArvore.recolhidos.has(no.data.id)) : null));

            nos.each(function (no) {
                const grupo = d3.select(this);
                const alt = alturaDasLinhas(no.linhas);
                const larguraRotulo = larguraDasLinhas(no.linhas);
                const ancoraFim = no.ancora === 'end';
                const topo = emColunas ? no.y - alt / 2 : no.topoDoRotulo;

                const esquerda = ancoraFim ? no.rotuloX - larguraRotulo - 6 : no.x - 12;
                const direita = ancoraFim ? no.x + 12 : no.rotuloX + larguraRotulo + 6;
                const cima = Math.min(topo - 4, no.y - 14);
                const baixo = Math.max(topo + alt + 4, no.y + 14);
                grupo.append('rect').attr('class', 'arg-hit')
                    .attr('x', esquerda).attr('y', cima)
                    .attr('width', direita - esquerda).attr('height', baixo - cima);

                desenharMarca(
                    grupo.append('g').attr('transform', `translate(${no.x},${no.y})`),
                    no.data.tipo, no.data.papel, estadoArvore.recolhidos.has(no.data.id)
                );

                let base = topo;
                no.linhas.forEach((l) => {
                    const texto = grupo.append('text')
                        .attr('x', no.rotuloX)
                        .attr('y', base + l.alt * 0.72)
                        .attr('text-anchor', ancoraFim ? 'end' : 'start');
                    l.partes.forEach((parte) => {
                        texto.append('tspan').attr('class', parte.c).attr('dx', parte.dx || null).text(parte.t);
                    });
                    base += l.alt;
                });
            });

            /* Trilha até o dogma ao passar o mouse ou focar. */
            const marcarTrilha = (no) => {
                const trilha = new Set(no ? no.ancestors() : []);
                ligacoes.classed('is-trilha', (ligacao) => trilha.has(ligacao.target));
                nos.classed('is-trilha', (outro) => trilha.has(outro));
            };

            /* Ficha com o texto completo. */
            const fecharFicha = () => {
                estadoArvore.selecionado = null;
                ficha.hidden = true;
                ficha.replaceChildren();
                nos.classed('is-selecionado', false);
            };

            const abrirFicha = (no) => {
                const dado = no.data;
                estadoArvore.selecionado = dado.id;
                nos.classed('is-selecionado', (outro) => outro === no);
                ficha.replaceChildren();

                const topo = document.createElement('div');
                topo.className = 'arg-ficha-topo';
                const secao = document.createElement('span');
                secao.className = 'folio-label text-rubric';
                secao.textContent = dado.tipo === 'raiz' ? 'Dogma' : `${dado.secao.n} · ${dado.secao.nome}`;
                const fechar = document.createElement('button');
                fechar.type = 'button';
                fechar.className = 'arg-ficha-fechar';
                fechar.setAttribute('aria-label', 'Fechar a ficha');
                fechar.textContent = 'Fechar';
                fechar.addEventListener('click', () => {
                    fecharFicha();
                    svg.select(`[data-id="${dado.id}"]`).node()?.focus();
                });
                topo.append(secao, fechar);

                const tituloFicha = document.createElement('h3');
                tituloFicha.className = 'arg-ficha-titulo';
                tituloFicha.textContent = dado.tituloFicha || dado.texto;
                const principal = document.createElement('div');
                principal.className = 'arg-ficha-principal';
                principal.append(topo, tituloFicha);
                ficha.appendChild(principal);

                const corpo = dado.tipo === 'raiz' ? dado.apresentacao : dado.texto;
                if (corpo && corpo !== tituloFicha.textContent) {
                    const paragrafo = document.createElement('p');
                    paragrafo.className = 'arg-ficha-texto';
                    paragrafo.textContent = corpo;
                    principal.appendChild(paragrafo);
                }

                if (dado.detalhes && dado.detalhes.length) {
                    const lista = document.createElement('dl');
                    lista.className = 'arg-ficha-detalhes';
                    dado.detalhes.forEach(([rotulo, valor]) => {
                        const dt = document.createElement('dt');
                        dt.textContent = rotulo;
                        const dd = document.createElement('dd');
                        dd.textContent = valor;
                        lista.append(dt, dd);
                    });
                    ficha.appendChild(lista);
                }

                const acoes = document.createElement('div');
                acoes.className = 'arg-ficha-acoes';
                const fonte = safeUrl(dado.url);
                if (fonte) {
                    const link = document.createElement('a');
                    link.href = fonte;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = 'Abrir a fonte ↗';
                    acoes.appendChild(link);
                }
                const dossie = document.createElement('button');
                dossie.type = 'button';
                dossie.textContent = dado.tipo === 'raiz' ? 'Ler o dossiê completo' : 'Ler esta parte no dossiê';
                dossie.addEventListener('click', () => {
                    showView('text');
                    if (dado.tipo !== 'raiz') {
                        requestAnimationFrame(() => document.getElementById(`dossie-${dado.secao.n}`)?.scrollIntoView({ block: 'start' }));
                    }
                });
                acoes.appendChild(dossie);
                principal.appendChild(acoes);
                ficha.hidden = false;
                // A ficha ocupa a parte de baixo: garante que o item escolhido continue à vista.
                requestAnimationFrame(() => {
                    svg.select(`[data-id="${dado.id}"]`).node()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                });
            };

            const ativar = (no) => {
                if (no.data.tipo === 'ramo') {
                    if (!no.data.filhos.length) return;
                    if (estadoArvore.recolhidos.has(no.data.id)) estadoArvore.recolhidos.delete(no.data.id);
                    else estadoArvore.recolhidos.add(no.data.id);
                    if (estadoArvore.selecionado && estadoArvore.selecionado.startsWith(`${no.data.id}-`)) estadoArvore.selecionado = null;
                    renderArgumentTree(proof, container);
                    container.querySelector(`[data-id="${no.data.id}"]`)?.focus();
                    return;
                }
                if (estadoArvore.selecionado === no.data.id) fecharFicha();
                else abrirFicha(no);
            };

            nos.on('click', (evento, no) => ativar(no))
                .on('keydown', (evento, no) => {
                    if (evento.key === 'Enter' || evento.key === ' ') {
                        evento.preventDefault();
                        ativar(no);
                    } else if (evento.key === 'Escape' && estadoArvore.selecionado) {
                        fecharFicha();
                    }
                })
                .on('mouseenter focus', (evento, no) => marcarTrilha(no))
                .on('mouseleave blur', () => marcarTrilha(null));

            rolagem.scrollLeft = posicao[0];
            rolagem.scrollTop = posicao[1];
            const selecionado = estadoArvore.selecionado && raiz.descendants().find((no) => no.data.id === estadoArvore.selecionado);
            if (selecionado) abrirFicha(selecionado);
            else estadoArvore.selecionado = null;
        }

        document.getElementById('view-tree').addEventListener('click', () => showView('tree'));
        document.getElementById('view-text').addEventListener('click', () => showView('text'));
        document.getElementById('view-global').addEventListener('click', () => showView('global'));

        document.getElementById('btn-open-global-graph')?.addEventListener('click', () => {
            showView('global');
            if (window.innerWidth < 768) toggleMobileMenu();
        });

        document.getElementById('welcome-global-btn')?.addEventListener('click', () => showView('global'));

        const EDGE_META = {
            definido_em: {
                label: 'Definido em',
                cls: 'badge-marian',
                stroke: '#23435c',
                dash: 'none',
                width: 2.2,
                note: 'Vínculo documental entre o dogma e uma fonte magisterial ou concílio.'
            },
            explicita_revelacao: {
                label: 'Explicita revelação',
                cls: 'badge-rubric',
                stroke: '#8f3a2b',
                dash: 'none',
                width: 1.8,
                note: 'Mostra qual verdade revelada de base o dogma explicita ou conserva.'
            },
            pressupoe: {
                label: 'Pressupõe assentimento',
                cls: 'badge-gold',
                stroke: '#b88b35',
                dash: '4,3',
                width: 1.5,
                note: 'Condição de inteligibilidade ou assentimento — não é causa da verdade objetiva do dogma.'
            },
            pressupoe_dogma: {
                label: 'Pressupõe dogma',
                cls: 'badge-abbey',
                stroke: '#1e3a2f',
                dash: 'none',
                width: 2.4,
                note: 'Dependência conceitual explícita entre dois enunciados dogmáticos na base canônica.'
            },
            fundamentado_em: {
                label: 'Fundamentado em',
                cls: 'badge-abbey',
                stroke: '#3d6352',
                dash: '6,3',
                width: 1.6,
                note: 'Ligação a um axioma adotado no modelo lógico interno.'
            },
            responde_a: {
                label: 'Responde à objeção',
                cls: 'badge-rubric',
                stroke: '#7a2222',
                dash: '2,3',
                width: 1.6,
                note: 'Associa o dogma a uma objeção histórica registrada e à respectiva resposta.'
            },
            iluminado_por: {
                label: 'Iluminado por',
                cls: 'badge-gold',
                stroke: '#6e5013',
                dash: '5,3',
                width: 1.8,
                note: 'Relação teológica explicativa (nexus mysteriorum), não uma dedução necessária isolada.'
            },
            desenvolvido_em: {
                label: 'Desenvolvido em',
                cls: 'badge-abbey',
                stroke: '#2b5c49',
                dash: '8,3',
                width: 2.0,
                note: 'Mostra o desenvolvimento ou explicitação doutrinal de um enunciado em outro.'
            }
        };

        async function prepareGlobalGraphData() {
            if (globalGraphData) return globalGraphData;

            const proofPromises = allDogmas.map((d) =>
                fetch(`data/proofs/${d.id}.json`)
                    .then((res) => res.ok ? res.json() : null)
                    .catch(() => null)
            );
            const proofs = await Promise.all(proofPromises);

            const nodes = [];
            const links = [];
            const nodeMap = new Map();
            const linkKeys = new Set();

            function addNode(id, label, type, extra = {}) {
                if (!id) return null;
                const key = `${type}:${id}`;
                if (!nodeMap.has(key)) {
                    const node = { id: key, rawId: id, label: label || id, type, ...extra };
                    nodeMap.set(key, node);
                    nodes.push(node);
                }
                return nodeMap.get(key);
            }

            function addLink(sourceKey, targetKey, relType, meta = {}) {
                if (!sourceKey || !targetKey || sourceKey === targetKey) return;
                const edgeKey = `${sourceKey}|${relType}|${targetKey}`;
                if (linkKeys.has(edgeKey)) return;
                linkKeys.add(edgeKey);
                links.push({
                    id: edgeKey,
                    source: sourceKey,
                    target: targetKey,
                    relType,
                    justificativa: meta.justificativa || '',
                    fonte: meta.fonte || '',
                    status_revisao: meta.status_revisao || '',
                    url: meta.url || ''
                });
            }

            // Pré-cadastra todos os dogmas para garantir que arestas dogma -> dogma resolvam sempre.
            proofs.forEach((proof, idx) => {
                const item = allDogmas[idx];
                const dogmaId = proof?.dogma || item?.id;
                if (!dogmaId) return;
                addNode(dogmaId, proof?.nome || item?.nome || dogmaId, 'dogma', {
                    veredito: proof?.veredito || 'nao_modelado',
                    significado: proof?.significado || '',
                    categoria: categoryLookup[proof?.nome] || categoryLookup[dogmaId] || 'Geral'
                });
            });

            proofs.forEach((proof, idx) => {
                if (!proof) return;

                const dogmaId = proof.dogma || allDogmas[idx]?.id;
                const dogmaNode = nodeMap.get(`dogma:${dogmaId}`);
                if (!dogmaNode) return;

                if (Array.isArray(proof.pressupostos_assentimento)) {
                    proof.pressupostos_assentimento.forEach((p) => {
                        const pNode = addNode(p.id, p.proposicao || p.id, 'pressuposto', { nivel: p.nivel, papel: p.papel });
                        if (pNode) {
                            addLink(dogmaNode.id, pNode.id, 'pressupoe', {
                                justificativa: p.papel || p.proposicao,
                                fonte: 'bases/revelacao/pressupostos.pl',
                                status_revisao: 'Base canônica'
                            });
                        }
                    });
                }

                if (Array.isArray(proof.revelacoes_base)) {
                    proof.revelacoes_base.forEach((r) => {
                        const rNode = addNode(r.id, r.proposicao || r.id, 'revelacao', { tipo: r.tipo, modo: r.modo, nota: r.nota });
                        if (rNode) {
                            addLink(dogmaNode.id, rNode.id, 'explicita_revelacao', {
                                justificativa: r.nota || r.proposicao,
                                fonte: 'bases/revelacao/revelacao.pl',
                                status_revisao: 'Base canônica'
                            });
                        }
                    });
                }

                if (Array.isArray(proof.referencias_magisteriais)) {
                    proof.referencias_magisteriais.forEach((m) => {
                        const magId = m.id || m.titulo;
                        const mNode = addNode(magId, `${m.titulo || m.id}${m.referencia ? ` (${m.referencia})` : ''}`, 'magisterio', {
                            ano: m.ano,
                            autor: m.autor,
                            referencia: m.referencia,
                            tipo_fonte: m.tipo_fonte,
                            url: m.url
                        });
                        if (mNode) {
                            const relType = m.papel === 'definicao' ? 'definido_em' : 'iluminado_por';
                            addLink(dogmaNode.id, mNode.id, relType, {
                                justificativa: m.nota || 'Referência magisterial vinculada ao dogma.',
                                fonte: `${m.titulo || m.id}${m.referencia ? ` (${m.referencia})` : ''}`,
                                status_revisao: m.status_revisao === 'aprovado_manual' ? 'Conferida manualmente' : 'Base canônica',
                                url: m.url
                            });
                        }
                    });
                }

                if (proof.sustentacao && Array.isArray(proof.sustentacao.concilios)) {
                    proof.sustentacao.concilios.forEach((c) => {
                        const cNode = addNode(c, c, 'magisterio', { tipo: 'concilio' });
                        if (cNode) {
                            addLink(dogmaNode.id, cNode.id, 'definido_em', {
                                justificativa: 'Concílio ecumênico registrado como sustentação documental do dogma.',
                                fonte: c,
                                status_revisao: 'Base canônica'
                            });
                        }
                    });
                }

                if (Array.isArray(proof.axiomas)) {
                    proof.axiomas.forEach((a) => {
                        const aNode = addNode(a.id, a.descricao || a.id, 'axioma', { peso: a.peso, categorias: a.categorias });
                        if (aNode) {
                            addLink(dogmaNode.id, aNode.id, 'fundamentado_em', {
                                justificativa: a.justificativa || a.descricao,
                                fonte: 'bases/sustentacao/axiomas.pl',
                                status_revisao: 'Modelo axiomático'
                            });
                        }
                    });
                }

                if (Array.isArray(proof.objecoes)) {
                    proof.objecoes.forEach((o) => {
                        const objLabel = o.tipo_heresia || o.argumento;
                        const oNode = addNode(objLabel, objLabel, 'objecao', {
                            periodo: o.periodo_heresia,
                            suporte: o.suporte_argumento,
                            resolucao: o.resolucao?.texto
                        });
                        if (oNode) {
                            addLink(dogmaNode.id, oNode.id, 'responde_a', {
                                justificativa: o.resolucao?.texto || 'Objeção ainda sem resolução cadastrada.',
                                fonte: o.suporte_argumento || formatarPassagem(o.versiculo),
                                status_revisao: o.resolvida ? 'Resposta cadastrada' : 'Pendente de resposta'
                            });
                        }
                    });
                }

                if (Array.isArray(proof.relacoes_dogmaticas)) {
                    proof.relacoes_dogmaticas.forEach((rel) => {
                        const targetNode = nodeMap.get(`dogma:${rel.alvo}`);
                        if (targetNode && EDGE_META[rel.tipo]) {
                            addLink(dogmaNode.id, targetNode.id, rel.tipo, {
                                justificativa: rel.justificativa,
                                fonte: rel.fonte,
                                status_revisao: rel.status_revisao === 'revisado_editorial' ? 'Revisão editorial' : rel.status_revisao
                            });
                        }
                    });
                }
            });

            globalGraphData = { nodes, links };
            return globalGraphData;
        }

        async function renderGlobalGraph(container) {
            const data = await prepareGlobalGraphData();
            if (!data || !data.nodes.length) return;

            const typeFilteredNodes = data.nodes.filter((n) => activeFilters[n.type]);
            const typeFilteredNodeIds = new Set(typeFilteredNodes.map((n) => n.id));
            const filteredLinks = data.links.filter((l) =>
                typeFilteredNodeIds.has(typeof l.source === 'object' ? l.source.id : l.source) &&
                typeFilteredNodeIds.has(typeof l.target === 'object' ? l.target.id : l.target)
            );

            const degreeMap = new Map();
            typeFilteredNodes.forEach((n) => degreeMap.set(n.id, 0));
            filteredLinks.forEach((l) => {
                const sId = typeof l.source === 'object' ? l.source.id : l.source;
                const tId = typeof l.target === 'object' ? l.target.id : l.target;
                degreeMap.set(sId, (degreeMap.get(sId) || 0) + 1);
                degreeMap.set(tId, (degreeMap.get(tId) || 0) + 1);
            });
            const isolatedCount = typeFilteredNodes.filter((n) => (degreeMap.get(n.id) || 0) === 0).length;
            const filteredNodes = (hideIsolatedNodes && isolatedCount > 0)
                ? typeFilteredNodes.filter((n) => (degreeMap.get(n.id) || 0) > 0)
                : typeFilteredNodes;

            container.innerHTML = `
                <div class="flex flex-col h-full relative overflow-hidden">
                    <div class="p-3 sm:p-4 bg-paper border-b border-rule z-10 flex flex-wrap items-center justify-between gap-3 shrink-0">
                        <div class="flex flex-wrap items-center gap-2 text-xs font-semibold">
                            <span class="folio-label text-ink-muted mr-1 hidden sm:inline">Filtros:</span>
                            <button type="button" data-type="dogma" class="filter-chip min-h-[36px] ${activeFilters.dogma ? 'bg-[#e4ede8] border-abbey text-ink' : 'opacity-45 bg-sheet border-rule text-ink-muted'} flex items-center gap-2 px-3 border transition-opacity">
                                <span class="w-2.5 h-2.5 rounded-full bg-abbey" aria-hidden="true"></span> Dogmas
                            </button>
                            <button type="button" data-type="revelacao" class="filter-chip min-h-[36px] ${activeFilters.revelacao ? 'bg-[#f3e4de] border-rubric text-ink' : 'opacity-45 bg-sheet border-rule text-ink-muted'} flex items-center gap-2 px-3 border transition-opacity">
                                <span class="w-2.5 h-2.5 rounded-full bg-rubric" aria-hidden="true"></span> Revelações
                            </button>
                            <button type="button" data-type="pressuposto" class="filter-chip min-h-[36px] ${activeFilters.pressuposto ? 'bg-[#f5edd9] border-gold text-ink' : 'opacity-45 bg-sheet border-rule text-ink-muted'} flex items-center gap-2 px-3 border transition-opacity">
                                <span class="w-2.5 h-2.5 rounded-full bg-gold" aria-hidden="true"></span> Pressupostos
                            </button>
                            <button type="button" data-type="magisterio" class="filter-chip min-h-[36px] ${activeFilters.magisterio ? 'bg-[#e5ecf2] border-marian text-ink' : 'opacity-45 bg-sheet border-rule text-ink-muted'} flex items-center gap-2 px-3 border transition-opacity">
                                <span class="w-2.5 h-2.5 rounded-full bg-marian" aria-hidden="true"></span> Magistério
                            </button>
                            <button type="button" data-type="axioma" class="filter-chip min-h-[36px] ${activeFilters.axioma ? 'bg-[#e6efe9] border-[#3d6352] text-ink' : 'opacity-45 bg-sheet border-rule text-ink-muted'} flex items-center gap-2 px-3 border transition-opacity">
                                <span class="w-2.5 h-2.5 rounded-full bg-[#3d6352]" aria-hidden="true"></span> Axiomas
                            </button>
                            <button type="button" data-type="objecao" class="filter-chip min-h-[36px] ${activeFilters.objecao ? 'bg-[#efe1e1] border-[#7a2222] text-ink' : 'opacity-45 bg-sheet border-rule text-ink-muted'} flex items-center gap-2 px-3 border transition-opacity">
                                <span class="w-2.5 h-2.5 rounded-full bg-[#7a2222]" aria-hidden="true"></span> Objeções
                            </button>
                            ${isolatedCount > 0 ? `
                            <button id="toggle-isolated-nodes" type="button"
                                class="min-h-[36px] px-3 border text-xs font-semibold transition-colors ${hideIsolatedNodes ? 'bg-abbey border-abbey text-sheet' : 'bg-sheet border-rule text-ink-muted hover:border-abbey hover:text-ink'}"
                                title="Ocultar ou mostrar dogmas ainda sem ligações cadastradas">
                                ${hideIsolatedNodes ? `Mostrar isolados (${isolatedCount})` : `Só conectados`}
                            </button>` : ''}
                        </div>
                        <div class="flex items-center gap-2">
                            <label for="global-graph-search" class="sr-only">Filtrar nós do grafo</label>
                            <input type="search" id="global-graph-search" placeholder="Filtrar nós…"
                                class="min-h-[38px] px-3 bg-sheet border border-rule text-xs font-medium text-ink placeholder-ink-muted/80 focus:border-abbey">
                            <div class="inline-flex border border-rule bg-paper-alt shrink-0" role="group" aria-label="Zoom do grafo">
                                <button id="zoom-out-global" type="button"
                                    class="min-h-[36px] w-[34px] text-sm font-semibold text-ink hover:bg-sheet transition-colors border-r border-rule"
                                    title="Afastar zoom" aria-label="Afastar zoom">−</button>
                                <button id="zoom-in-global" type="button"
                                    class="min-h-[36px] w-[34px] text-sm font-semibold text-ink hover:bg-sheet transition-colors border-r border-rule"
                                    title="Aproximar zoom" aria-label="Aproximar zoom">+</button>
                                <button id="reset-global-zoom" type="button"
                                    class="min-h-[36px] px-3 text-xs font-semibold text-ink hover:bg-sheet transition-colors inline-flex items-center gap-1.5"
                                    title="Enquadrar e centralizar todo o grafo">
                                    <svg class="w-3.5 h-3.5 text-abbey shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                                        <circle cx="12" cy="12" r="7"/>
                                        <path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>
                                        <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>
                                    </svg>
                                    <span>Centralizar</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="px-3 sm:px-4 py-2 bg-paper-alt border-b border-rule z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted shrink-0">
                        <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
                            ${Object.entries(EDGE_META).map(([, m]) => `
                                <span class="inline-flex items-center gap-1.5">
                                    <svg width="20" height="8" aria-hidden="true"><line x1="0" y1="4" x2="20" y2="4" stroke="${m.stroke}" stroke-width="${Math.min(m.width, 2.2)}" stroke-dasharray="${m.dash === 'none' ? '' : m.dash}"/></svg>
                                    <span>${esc(m.label)}</span>
                                </span>
                            `).join('')}
                        </div>
                        <span class="italic">Use o scroll para zoom. Clique em um nó ou em uma aresta para inspecionar.</span>
                    </div>

                    <div id="global-graph-canvas" class="flex-1 w-full h-full relative cursor-grab active:cursor-grabbing"></div>

                    <div id="node-inspector"
                        class="absolute bottom-4 right-4 max-w-sm w-[calc(100%-2rem)] bg-sheet border border-rule border-t-2 border-t-abbey p-5 z-20 text-xs hidden space-y-2.5">
                        <div class="flex items-center justify-between border-b border-rule pb-2 gap-2">
                            <span id="inspector-badge"></span>
                            <button id="close-inspector" type="button"
                                class="w-[34px] h-[34px] border border-rule bg-paper text-ink flex items-center justify-center hover:border-ink transition-colors shrink-0"
                                aria-label="Fechar inspetor">
                                <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                                    <path d="M5 5l10 10M15 5L5 15"/>
                                </svg>
                            </button>
                        </div>
                        <h4 id="inspector-title" class="font-display text-xl font-semibold text-ink leading-snug"></h4>
                        <p id="inspector-desc" class="editorial-prose text-[0.95rem] text-ink-muted leading-relaxed"></p>
                        <div id="inspector-meta" class="space-y-1 text-[11px] text-ink-muted empty:hidden"></div>
                        <div id="inspector-action" class="pt-1"></div>
                    </div>
                </div>
            `;

            const canvas = document.getElementById('global-graph-canvas');
            const width = canvas.clientWidth || 800;
            const height = canvas.clientHeight || 600;

            const colorMap = {
                dogma: { fill: '#1e3a2f', stroke: '#b88b35', radius: 12 },
                revelacao: { fill: '#8f3a2b', stroke: '#fbf9f4', radius: 8 },
                pressuposto: { fill: '#b88b35', stroke: '#fbf9f4', radius: 8 },
                magisterio: { fill: '#23435c', stroke: '#fbf9f4', radius: 7 },
                axioma: { fill: '#3d6352', stroke: '#fbf9f4', radius: 7 },
                objecao: { fill: '#7a2222', stroke: '#f3e4de', radius: 7 }
            };

            canvas.innerHTML = '';
            const svg = d3.select(canvas)
                .append('svg')
                .attr('width', '100%')
                .attr('height', '100%')
                .attr('viewBox', `0 0 ${width} ${height}`);

            const defs = svg.append('defs');
            Object.entries(EDGE_META).forEach(([relType, meta]) => {
                defs.append('marker')
                    .attr('id', `arrow-${relType}`)
                    .attr('viewBox', '0 -4 8 8')
                    .attr('refX', 18)
                    .attr('refY', 0)
                    .attr('markerWidth', 5)
                    .attr('markerHeight', 5)
                    .attr('orient', 'auto')
                    .append('path')
                    .attr('d', 'M0,-3.5L8,0L0,3.5')
                    .attr('fill', meta.stroke);
            });

            const g = svg.append('g');
            const zoom = d3.zoom()
                .scaleExtent([0.15, 4])
                .on('zoom', (event) => g.attr('transform', event.transform));
            svg.call(zoom);

            const simNodes = JSON.parse(JSON.stringify(filteredNodes)).map((n) => ({
                ...n,
                degree: degreeMap.get(n.id) || 0
            }));
            const simLinks = JSON.parse(JSON.stringify(filteredLinks));
            let lockedSelection = false;

            const outerRingRadius = Math.max(Math.min(width, height) * 0.72, 420);

            if (globalSimulation) globalSimulation.stop();

            globalSimulation = d3.forceSimulation(simNodes)
                .force('link', d3.forceLink(simLinks).id((d) => d.id)
                    .distance((d) => (d.relType === 'pressupoe_dogma' || d.relType === 'iluminado_por' || d.relType === 'desenvolvido_em') ? 185 : 145)
                    .strength(0.45))
                .force('charge', d3.forceManyBody()
                    .strength((d) => d.type === 'dogma' ? -580 : -380)
                    .distanceMax(700))
                .force('collide', d3.forceCollide()
                    .radius((d) => d.type === 'dogma' ? 58 : 42)
                    .iterations(3))
                .force('radial', d3.forceRadial(outerRingRadius, width / 2, height / 2)
                    .strength((d) => d.degree === 0 ? 0.22 : 0))
                .force('x', d3.forceX(width / 2).strength((d) => d.degree > 0 ? 0.045 : 0.01))
                .force('y', d3.forceY(height / 2).strength((d) => d.degree > 0 ? 0.045 : 0.01));

            // Pré-estabiliza a simulação para abrir espaçado e sem tremores.
            globalSimulation.stop();
            for (let i = 0; i < 180; i += 1) {
                globalSimulation.tick();
            }

            const linkGroup = g.append('g').selectAll('g').data(simLinks).join('g');

            const link = linkGroup.append('line')
                .attr('class', 'edge-line')
                .attr('stroke', (d) => EDGE_META[d.relType]?.stroke || '#c7bda8')
                .attr('stroke-opacity', 0.72)
                .attr('stroke-width', (d) => EDGE_META[d.relType]?.width || 1.2)
                .attr('stroke-dasharray', (d) => {
                    const dash = EDGE_META[d.relType]?.dash;
                    return dash && dash !== 'none' ? dash : null;
                })
                .attr('marker-end', (d) => EDGE_META[d.relType] ? `url(#arrow-${d.relType})` : null);

            const edgeHit = linkGroup.append('line')
                .attr('class', 'edge-hit cursor-pointer')
                .attr('stroke', 'transparent')
                .attr('stroke-width', 16);

            const node = g.append('g')
                .selectAll('g')
                .data(simNodes)
                .join('g')
                .attr('class', 'global-node cursor-pointer')
                .style('opacity', (d) => d.degree === 0 ? 0.78 : 1)
                .call(d3.drag()
                    .on('start', dragstarted)
                    .on('drag', dragged)
                    .on('end', dragended));

            node.append('circle')
                .attr('r', (d) => colorMap[d.type]?.radius || 8)
                .attr('fill', (d) => colorMap[d.type]?.fill || '#45524c')
                .attr('stroke', (d) => colorMap[d.type]?.stroke || '#fbf9f4')
                .attr('stroke-width', 2)
                .style('transition', 'r 0.2s, stroke-width 0.2s');

            node.append('text')
                .text((d) => d.label.length > 26 ? d.label.substring(0, 24) + '…' : d.label)
                .attr('text-anchor', 'middle')
                .attr('x', 0)
                .attr('y', (d) => (colorMap[d.type]?.radius || 8) + 14)
                .attr('font-size', (d) => d.type === 'dogma' ? '12px' : '10px')
                .attr('font-weight', (d) => d.type === 'dogma' ? '600' : '500')
                .attr('font-family', (d) => d.type === 'dogma' ? '"Cormorant Garamond", Georgia, serif' : '"Plus Jakarta Sans", system-ui, sans-serif')
                .attr('fill', '#17201c')
                .style('paint-order', 'stroke')
                .style('stroke', '#f6f2e9')
                .style('stroke-width', '4.5px')
                .style('stroke-linejoin', 'round')
                .style('pointer-events', 'none');

            const edgeHoverLabel = g.append('text')
                .attr('id', 'edge-hover-label')
                .attr('text-anchor', 'middle')
                .attr('font-size', '11px')
                .attr('font-weight', '600')
                .attr('font-family', '"Plus Jakarta Sans", system-ui, sans-serif')
                .style('paint-order', 'stroke')
                .style('stroke', '#f6f2e9')
                .style('stroke-width', '5px')
                .style('stroke-linejoin', 'round')
                .style('pointer-events', 'none')
                .style('opacity', 0);

            const showEdgeLabelAt = (d) => {
                const em = EDGE_META[d.relType];
                if (!em || !d.source || !d.target) return;
                edgeHoverLabel
                    .text(em.label)
                    .attr('x', (d.source.x + d.target.x) / 2)
                    .attr('y', (d.source.y + d.target.y) / 2 - 6)
                    .attr('fill', em.stroke)
                    .style('opacity', 1);
            };

            const hideEdgeLabel = () => {
                edgeHoverLabel.style('opacity', 0);
            };

            const resetStyles = () => {
                link
                    .style('stroke-opacity', 0.72)
                    .style('stroke', (l) => EDGE_META[l.relType]?.stroke || '#c7bda8')
                    .style('stroke-width', (l) => EDGE_META[l.relType]?.width || 1.2);
                node.style('opacity', (d) => d.degree === 0 ? 0.78 : 1);
                hideEdgeLabel();
            };

            const updatePositions = () => {
                link
                    .attr('x1', (d) => d.source.x)
                    .attr('y1', (d) => d.source.y)
                    .attr('x2', (d) => d.target.x)
                    .attr('y2', (d) => d.target.y);
                edgeHit
                    .attr('x1', (d) => d.source.x)
                    .attr('y1', (d) => d.source.y)
                    .attr('x2', (d) => d.target.x)
                    .attr('y2', (d) => d.target.y);
                node.attr('transform', (d) => `translate(${d.x},${d.y})`);
            };

            const fitGraphToView = (animate = true) => {
                if (!simNodes.length) return;
                let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                simNodes.forEach((n) => {
                    if (n.x < minX) minX = n.x;
                    if (n.x > maxX) maxX = n.x;
                    if (n.y < minY) minY = n.y;
                    if (n.y > maxY) maxY = n.y;
                });
                const pad = 72;
                const boxW = Math.max(maxX - minX, 1);
                const boxH = Math.max(maxY - minY, 1);
                const k = Math.max(0.2, Math.min(1.15, Math.min((width - pad * 2) / boxW, (height - pad * 2) / boxH)));
                const tx = width / 2 - k * (minX + maxX) / 2;
                const ty = height / 2 - k * (minY + maxY) / 2;
                const transform = d3.zoomIdentity.translate(tx, ty).scale(k);
                if (animate) {
                    svg.transition().duration(450).call(zoom.transform, transform);
                } else {
                    svg.call(zoom.transform, transform);
                }
            };

            updatePositions();
            fitGraphToView(false);

            document.getElementById('reset-global-zoom')?.addEventListener('click', () => fitGraphToView(true));
            document.getElementById('zoom-in-global')?.addEventListener('click', () => {
                svg.transition().duration(250).call(zoom.scaleBy, 1.3);
            });
            document.getElementById('zoom-out-global')?.addEventListener('click', () => {
                svg.transition().duration(250).call(zoom.scaleBy, 1 / 1.3);
            });
            document.getElementById('toggle-isolated-nodes')?.addEventListener('click', () => {
                hideIsolatedNodes = !hideIsolatedNodes;
                renderGlobalGraph(document.getElementById('global-graph-container'));
            });

            edgeHit
                .on('mouseover', function (event, d) {
                    if (lockedSelection) return;
                    link.style('stroke-opacity', (l) => l.id === d.id ? 1 : 0.14)
                        .style('stroke-width', (l) => l.id === d.id ? (EDGE_META[l.relType]?.width || 1.5) + 1.6 : 1);
                    node.style('opacity', (n) => (n.id === d.source.id || n.id === d.target.id) ? 1 : 0.25);
                    showEdgeLabelAt(d);
                    showEdgeInspector(d);
                })
                .on('mouseout', function () {
                    if (lockedSelection) return;
                    resetStyles();
                })
                .on('click', function (event, d) {
                    event.stopPropagation();
                    lockedSelection = true;
                    link.style('stroke-opacity', (l) => l.id === d.id ? 1 : 0.14)
                        .style('stroke-width', (l) => l.id === d.id ? (EDGE_META[l.relType]?.width || 1.5) + 1.8 : 1);
                    node.style('opacity', (n) => (n.id === d.source.id || n.id === d.target.id) ? 1 : 0.25);
                    showEdgeLabelAt(d);
                    showEdgeInspector(d, () => { lockedSelection = false; resetStyles(); });
                });

            node.on('mouseover', function (event, d) {
                if (lockedSelection) return;
                const connectedNodeIds = new Set([d.id]);
                link.style('stroke-opacity', (l) => {
                    if (l.source.id === d.id || l.target.id === d.id) {
                        connectedNodeIds.add(l.source.id);
                        connectedNodeIds.add(l.target.id);
                        return 1;
                    }
                    return 0.12;
                }).style('stroke-width', (l) => (l.source.id === d.id || l.target.id === d.id) ? (EDGE_META[l.relType]?.width || 1.2) + 1 : 1);

                node.style('opacity', (n) => connectedNodeIds.has(n.id) ? 1 : 0.2);
                d3.select(this).select('circle').attr('r', (colorMap[d.type]?.radius || 8) + 4);
                showNodeInspector(d);
            }).on('mouseout', function (event, d) {
                d3.select(this).select('circle').attr('r', colorMap[d.type]?.radius || 8);
                if (lockedSelection) return;
                resetStyles();
            }).on('click', function (event, d) {
                event.stopPropagation();
                if (d.type === 'dogma') {
                    loadProof(d.rawId, d.label);
                } else {
                    lockedSelection = true;
                    showNodeInspector(d, () => { lockedSelection = false; resetStyles(); });
                }
            });

            svg.on('click', () => {
                if (lockedSelection) {
                    lockedSelection = false;
                    resetStyles();
                    document.getElementById('node-inspector')?.classList.add('hidden');
                }
            });

            globalSimulation.on('tick', updatePositions);

            function dragstarted(event, d) {
                if (!event.active) globalSimulation.alphaTarget(0.25).restart();
                d.fx = d.x;
                d.fy = d.y;
            }
            function dragged(event, d) {
                d.fx = event.x;
                d.fy = event.y;
            }
            function dragended(event, d) {
                if (!event.active) globalSimulation.alphaTarget(0);
                d.fx = null;
                d.fy = null;
            }

            document.querySelectorAll('.filter-chip').forEach((btn) => {
                btn.onclick = () => {
                    const type = btn.getAttribute('data-type');
                    activeFilters[type] = !activeFilters[type];
                    renderGlobalGraph(document.getElementById('global-graph-container'));
                };
            });

            document.getElementById('global-graph-search')?.addEventListener('input', function (e) {
                const query = e.target.value.toLowerCase();
                if (!query) {
                    resetStyles();
                    return;
                }
                const matchedIds = new Set();
                simNodes.forEach((n) => {
                    if (n.label.toLowerCase().includes(query) || (n.significado && n.significado.toLowerCase().includes(query))) {
                        matchedIds.add(n.id);
                    }
                });
                node.style('opacity', (n) => matchedIds.has(n.id) ? 1 : 0.15);
                link.style('stroke-opacity', 0.05);
                hideEdgeLabel();
            });
        }

        function showEdgeInspector(edge, onClose) {
            const inspector = document.getElementById('node-inspector');
            const badge = document.getElementById('inspector-badge');
            const title = document.getElementById('inspector-title');
            const desc = document.getElementById('inspector-desc');
            const metaEl = document.getElementById('inspector-meta');
            const action = document.getElementById('inspector-action');
            if (!inspector) return;

            const em = EDGE_META[edge.relType] || { label: edge.relType, cls: 'badge-gold', note: '' };
            badge.textContent = `${em.label} · ${edge.relType}`;
            badge.className = em.cls;

            const srcLabel = edge.source?.label || String(edge.source);
            const tgtLabel = edge.target?.label || String(edge.target);
            title.textContent = `${srcLabel} → ${tgtLabel}`;
            desc.textContent = noStraggler(edge.justificativa || em.note || 'Relação registrada na base canônica.');

            metaEl.replaceChildren();
            if (edge.fonte) {
                const p = document.createElement('p');
                p.innerHTML = `<strong class="text-ink">Fonte:</strong> ${esc(edge.fonte)}`;
                metaEl.appendChild(p);
            }
            if (edge.status_revisao) {
                const p = document.createElement('p');
                p.innerHTML = `<strong class="text-ink">Status:</strong> ${esc(edge.status_revisao)}`;
                metaEl.appendChild(p);
            }
            if (em.note) {
                const p = document.createElement('p');
                p.className = 'italic border-l-2 border-rule pl-2 pt-0.5';
                p.textContent = em.note;
                metaEl.appendChild(p);
            }

            action.replaceChildren();
            const btnWrap = document.createElement('div');
            btnWrap.className = 'flex flex-wrap gap-2';
            if (edge.source?.type === 'dogma') {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'flex-1 min-h-[38px] px-3 bg-abbey text-sheet font-semibold text-xs hover:bg-abbey-dark transition-colors';
                b.textContent = 'Abrir origem →';
                b.addEventListener('click', () => loadProof(edge.source.rawId, edge.source.label));
                btnWrap.appendChild(b);
            }
            if (edge.target?.type === 'dogma') {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'flex-1 min-h-[38px] px-3 border border-abbey text-abbey font-semibold text-xs hover:bg-[#e4ede8] transition-colors';
                b.textContent = 'Abrir destino →';
                b.addEventListener('click', () => loadProof(edge.target.rawId, edge.target.label));
                btnWrap.appendChild(b);
            }
            const linkUrl = safeUrl(edge.url);
            if (linkUrl) {
                const a = document.createElement('a');
                a.href = linkUrl;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.className = 'w-full min-h-[36px] px-3 border border-rule text-ink font-semibold text-xs hover:border-abbey inline-flex items-center justify-center';
                a.textContent = 'Abrir fonte primária ↗';
                btnWrap.appendChild(a);
            }
            if (btnWrap.children.length) action.appendChild(btnWrap);

            inspector.classList.remove('hidden');
            document.getElementById('close-inspector').onclick = () => {
                inspector.classList.add('hidden');
                if (typeof onClose === 'function') onClose();
            };
        }

        function showNodeInspector(d, onClose) {
            const inspector = document.getElementById('node-inspector');
            const badge = document.getElementById('inspector-badge');
            const title = document.getElementById('inspector-title');
            const desc = document.getElementById('inspector-desc');
            const metaEl = document.getElementById('inspector-meta');
            const action = document.getElementById('inspector-action');
            if (!inspector) return;

            const typeLabels = {
                dogma: { text: 'Dogma Doutrinário', cls: 'badge-abbey' },
                revelacao: { text: 'Verdade Revelada', cls: 'badge-rubric' },
                pressuposto: { text: 'Pressuposto Epistêmico', cls: 'badge-gold' },
                magisterio: { text: 'Magistério / Concílio', cls: 'badge-marian' },
                axioma: { text: 'Axioma do Modelo', cls: 'badge-abbey' },
                objecao: { text: 'Heresia / Objeção', cls: 'badge-rubric' }
            };

            const meta = typeLabels[d.type] || { text: d.type, cls: 'badge-gold' };
            badge.textContent = meta.text;
            badge.className = meta.cls;

            title.textContent = d.label;
            desc.textContent = noStraggler(d.significado || d.nota || d.papel || d.resolucao || (d.type === 'dogma' ? 'Clique para abrir o dossiê epistêmico.' : 'Conexão estrutural na base lógica.'));
            if (metaEl) metaEl.replaceChildren();

            action.replaceChildren();
            if (d.type === 'dogma') {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'w-full min-h-[42px] px-4 bg-abbey text-sheet font-semibold text-xs hover:bg-abbey-dark transition-colors';
                btn.textContent = 'Abrir Dossiê Epistêmico →';
                btn.addEventListener('click', () => loadProof(d.rawId, d.label));
                action.appendChild(btn);
            }

            inspector.classList.remove('hidden');
            document.getElementById('close-inspector').onclick = () => {
                inspector.classList.add('hidden');
                if (typeof onClose === 'function') onClose();
            };
        }

        window.addEventListener('resize', () => {
            syncSidebarInert();
            scheduleLayoutRefresh(150);
        });

        document.getElementById('search-dogma').addEventListener('input', function (e) {
            const query = e.target.value.toLowerCase();

            document.querySelectorAll('.category-content').forEach((content) => {
                let categoryHasMatch = false;
                content.querySelectorAll('.dogma-item').forEach((btn) => {
                    const text = btn.textContent.toLowerCase();
                    if (text.includes(query)) {
                        btn.style.display = 'block';
                        categoryHasMatch = true;
                    } else {
                        btn.style.display = 'none';
                    }
                });

                const header = content.previousElementSibling;
                if (categoryHasMatch) {
                    header.style.display = 'flex';
                    if (query !== '') {
                        content.classList.add('open');
                        header.classList.add('is-open');
                        header.setAttribute('aria-expanded', 'true');
                    }
                } else {
                    header.style.display = 'none';
                    content.classList.remove('open');
                    header.classList.remove('is-open');
                    header.setAttribute('aria-expanded', 'false');
                }
            });

            if (query === '') {
                document.querySelectorAll('.category-content').forEach((c) => c.classList.remove('open'));
                document.querySelectorAll('.category-header').forEach((h) => {
                    h.style.display = 'flex';
                    h.classList.remove('is-open');
                    h.setAttribute('aria-expanded', 'false');
                });
            }
        });

        loadIndex();
    
