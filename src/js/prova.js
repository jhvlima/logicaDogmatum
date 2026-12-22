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
            objecao: true
        };

        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const mobileCloseBtn = document.getElementById('mobile-close-btn');
        const sidebar = document.getElementById('sidebar');
        const sidebarBackdrop = document.getElementById('sidebar-backdrop');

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
                if (!res.ok) throw new Error('Não foi possível carregar index.json');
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
                if (currentProof) renderTree(currentProof, treeContainer);
            } else if (view === 'global') {
                document.getElementById('view-global').classList.add('active');
                globalGraphContainer.classList.remove('hidden');
                if (welcomeState) welcomeState.style.display = 'none';
                title.textContent = 'Grafo Geral da Doutrina (Obsidian View)';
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
                </div>
            `;

            if (data.definicao_dogmatica && Object.keys(data.definicao_dogmatica).length > 0) {
                const def = data.definicao_dogmatica;
                html += `
                <section class="p-6 sm:p-10 border-b border-rule space-y-4">
                    <div class="flex items-center gap-2.5">
                        <span class="folio-label text-rubric">01 · Núcleo Doutrinário</span>
                    </div>
                    <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Definição Magisterial</h3>
                    <div class="callout-gold p-5 sm:p-6 space-y-3">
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
                        <span class="folio-label text-rubric">02 · Condições Prévias</span>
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
                        <span class="folio-label text-rubric">03 · Depósito da Fé</span>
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
                        <span class="folio-label text-rubric">04 · Escritura, Tradição &amp; Concílios</span>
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
                        html += `<li class="flex items-start gap-2 text-ink text-xs leading-relaxed"><span class="text-rubric font-bold shrink-0" aria-hidden="true">·</span><span>${esc(noStraggler(b))}</span></li>`;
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
                        <span class="folio-label text-rubric">05 · Conferência Primária</span>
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
                                <div class="space-y-1">
                                    <p class="font-display text-xl font-semibold text-ink leading-snug">${esc(ref.titulo || ref.id)}</p>
                                    ${meta ? `<p class="folio-label text-[11px] text-ink-muted">${esc(meta)}</p>` : ''}
                                    ${ref.nota ? `<p class="text-xs text-ink-muted mt-1 leading-relaxed">${esc(noStraggler(ref.nota))}</p>` : ''}
                                </div>
                                ${linkUrl ? `<a href="${esc(linkUrl)}" target="_blank" rel="noopener noreferrer" class="shrink-0 min-h-[40px] px-4 bg-abbey text-sheet text-xs font-semibold hover:bg-abbey-dark transition-colors inline-flex items-center self-start">Abrir fonte ↗</a>` : ''}
                            </div>
                    `;

                    if (ref.citacoes && ref.citacoes.length > 0) {
                        html += `<div class="p-5 bg-sheet space-y-3">`;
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

            if (data.objecoes && data.objecoes.length > 0) {
                html += `
                <section class="p-6 sm:p-10 bg-paper space-y-5">
                    <div class="space-y-1">
                        <span class="folio-label text-rubric">06 · Dialética Histórica</span>
                        <h3 class="font-display text-2xl sm:text-3xl font-semibold text-ink">Objeções Identificadas (${data.objecoes.length})</h3>
                    </div>
                    <div class="space-y-4">
                `;

                data.objecoes.forEach((obj) => {
                    html += `
                        <div class="border border-rule bg-sheet overflow-hidden">
                            <div class="callout-rubric border-x-0 border-b border-b-[#dec1b6] p-5 space-y-2">
                                <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                    <div class="space-y-1">
                                        <span class="folio-label text-[11px] text-rubric block">Argumento Opositor</span>
                                        <p class="font-display text-xl font-semibold text-ink leading-tight">${esc(String(obj.argumento || '').replace(/_/g, ' '))}</p>
                                        ${obj.versiculo ? `<p class="text-xs text-ink-muted"><strong class="text-ink">Referência Bíblica:</strong> ${esc(obj.versiculo)}</p>` : ''}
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
            }

            html += `<div class="p-6 sm:p-10 border-t border-rule editorial-content-block text-sm text-ink-muted">${ConteudoDogmas.render(ConteudoDogmas.find(editorialContent, data.dogma))}</div>`;
            html += `</div>`;
            return html;
        }

        function renderTree(data, container) {
            container.innerHTML = '';
            d3.selectAll('.tree-tooltip').remove();

            const width = container.clientWidth;
            const height = container.clientHeight;
            if (width === 0 || height === 0) return;

            const margin = { top: 40, right: 24, bottom: 40, left: 24 };

            const svg = d3.select(container).append('svg')
                .attr('width', '100%')
                .attr('height', '100%')
                .attr('viewBox', [0, 0, width, height]);

            const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
            svg.call(d3.zoom().on('zoom', (event) => {
                g.attr('transform', event.transform);
            }));

            const treeData = buildTreeData(data);
            const tree = d3.tree().size([width - margin.left - margin.right, height - margin.top - margin.bottom - 80]);
            const root = d3.hierarchy(treeData);
            tree(root);

            const linkGenerator = d3.linkVertical()
                .x((d) => d.x)
                .y((d) => d.y);

            g.selectAll('.link')
                .data(root.links())
                .enter().append('path')
                .attr('class', 'link')
                .attr('fill', 'none')
                .attr('d', linkGenerator);

            const nodes = g.selectAll('.node')
                .data(root.descendants())
                .enter().append('g')
                .attr('class', (d) => {
                    let cls = 'node';
                    if (d.data.type === 'raiz') cls += ' node-raiz';
                    else if (d.data.type === 'support') cls += ' node-support';
                    else if (d.data.type === 'objection') cls += ' node-objecao';
                    else if (d.data.type === 'resolution') cls += ' node-resolucao';
                    return cls;
                })
                .attr('transform', (d) => `translate(${d.x},${d.y})`);

            nodes.append('circle').attr('r', (d) => d.data.type === 'raiz' ? 9 : 7);

            nodes.append('text')
                .attr('dy', (d) => d.children ? -13 : 20)
                .attr('text-anchor', 'middle')
                .text((d) => d.data.label);

            const tooltipDiv = d3.select('body').append('div')
                .attr('class', 'tree-tooltip fixed hidden bg-sheet border border-rule border-t-2 border-t-abbey p-3.5 max-w-xs z-50 text-xs text-ink pointer-events-none');

            nodes.on('mouseover', function (e, d) {
                if (d.data.tooltip) {
                    tooltipDiv.classed('hidden', false)
                        .html(`<strong class="font-display text-base font-semibold text-ink block">${esc(d.data.label)}</strong><span class="text-ink-muted mt-1 block leading-relaxed">${esc(d.data.tooltip)}</span>`)
                        .style('left', `${Math.min(e.clientX + 16, window.innerWidth - 330)}px`)
                        .style('top', `${Math.max(e.clientY - 12, 12)}px`);
                }
            }).on('mousemove', function (e) {
                tooltipDiv
                    .style('left', `${Math.min(e.clientX + 16, window.innerWidth - 330)}px`)
                    .style('top', `${Math.max(e.clientY - 12, 12)}px`);
            }).on('mouseout', function () {
                tooltipDiv.classed('hidden', true);
            });
        }

        function buildTreeData(proof) {
            const root = {
                label: proof.nome ? proof.nome.substring(0, 18) + (proof.nome.length > 18 ? '…' : '') : proof.dogma,
                type: 'raiz',
                tooltip: `Dogma Central: ${proof.nome || proof.dogma}`,
                children: []
            };

            if (proof.definicao_dogmatica && Object.keys(proof.definicao_dogmatica).length > 0) {
                const d = proof.definicao_dogmatica;
                root.children.push({
                    label: 'Definição',
                    type: 'support',
                    tooltip: d.texto || 'Definição magisterial cadastrada.',
                    children: [
                        { label: d.grau ? String(d.grau).replace(/_/g, ' ') : 'grau', type: 'support-leaf', tooltip: d.conexao_revelacao || '' },
                        { label: d.fonte_aprovada ? 'Fonte aprovada' : 'Fonte pendente', type: 'support-leaf', tooltip: d.fonte_id || '' }
                    ]
                });
            }

            if (proof.pressupostos_assentimento && proof.pressupostos_assentimento.length > 0) {
                root.children.push({
                    label: `Pressupostos (${proof.pressupostos_assentimento.length})`,
                    type: 'support',
                    tooltip: 'Condições de assentimento.',
                    children: proof.pressupostos_assentimento.map((p) => ({
                        label: p.nivel,
                        type: 'support-leaf',
                        tooltip: `${p.id}: ${p.proposicao}`
                    }))
                });
            }

            if (proof.revelacoes_base && proof.revelacoes_base.length > 0) {
                root.children.push({
                    label: `Revelações (${proof.revelacoes_base.length})`,
                    type: 'support',
                    tooltip: 'Verdades reveladas elementares.',
                    children: proof.revelacoes_base.map((r) => ({
                        label: r.tipo,
                        type: 'support-leaf',
                        tooltip: `${r.id}: ${r.proposicao}`
                    }))
                });
            }

            if (proof.sustentacao) {
                const s = proof.sustentacao;
                const children = [];
                if (s.axioma && s.axioma !== '') children.push({ label: 'Axioma', type: 'support-leaf', tooltip: s.axioma });
                if (s.biblicos && s.biblicos.length > 0) {
                    s.biblicos.forEach((b) => children.push({ label: 'Escritura', type: 'support-leaf', tooltip: String(b) }));
                }
                if (s.documentos && s.documentos.length > 0) children.push({ label: `Documentos (${s.documentos.length})`, type: 'support-leaf', tooltip: s.documentos.join(', ') });
                if (s.concilios && s.concilios.length > 0) children.push({ label: `Concílios (${s.concilios.length})`, type: 'support-leaf', tooltip: s.concilios.join(', ') });
                if (children.length > 0) {
                    root.children.push({ label: 'Fundamentos', type: 'support', tooltip: 'Bases axiomáticas e bíblicas.', children });
                }
            }

            if (proof.referencias_magisteriais && proof.referencias_magisteriais.length > 0) {
                root.children.push({
                    label: `Magistério (${proof.referencias_magisteriais.length})`,
                    type: 'support',
                    tooltip: 'Referências magisteriais aprovadas.',
                    children: proof.referencias_magisteriais.map((ref) => ({
                        label: ref.titulo ? ref.titulo.substring(0, 14) + '…' : 'Fonte',
                        type: 'support-leaf',
                        tooltip: `${ref.titulo || ref.id}`
                    }))
                });
            }

            if (proof.objecoes && proof.objecoes.length > 0) {
                root.children.push({
                    label: 'Objeções',
                    type: 'objection',
                    tooltip: 'Desafios lógicos e heresias.',
                    children: proof.objecoes.map((o) => ({
                        label: String(o.argumento || '').replace(/_/g, ' ').substring(0, 14) + '…',
                        type: o.resolvida ? 'resolution' : 'objection',
                        tooltip: `${String(o.argumento || '').replace(/_/g, ' ')} — ${o.resolvida ? '(Resolvida pela Igreja)' : '(Em Disputa)'}`,
                        children: o.resolvida && o.resolucao && o.resolucao.texto ? [
                            { label: 'Resolução', type: 'resolution-leaf', tooltip: o.resolucao.texto }
                        ] : []
                    }))
                });
            }

            root.children.push({
                label: `Veredito: ${vereditoLabel(proof.veredito)}`,
                type: 'raiz',
                tooltip: `Veredito da modelagem: ${vereditoLabel(proof.veredito)}`
            });

            return root;
        }

        document.getElementById('view-tree').addEventListener('click', () => showView('tree'));
        document.getElementById('view-text').addEventListener('click', () => showView('text'));
        document.getElementById('view-global').addEventListener('click', () => showView('global'));

        document.getElementById('btn-open-global-graph')?.addEventListener('click', () => {
            showView('global');
            if (window.innerWidth < 768) toggleMobileMenu();
        });

        document.getElementById('welcome-global-btn')?.addEventListener('click', () => showView('global'));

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

            function addLink(sourceKey, targetKey, relType) {
                if (sourceKey && targetKey && sourceKey !== targetKey) {
                    links.push({ source: sourceKey, target: targetKey, relType });
                }
            }

            proofs.forEach((proof, idx) => {
                if (!proof) {
                    const item = allDogmas[idx];
                    if (item) addNode(item.id, item.nome, 'dogma');
                    return;
                }

                const dogmaId = proof.dogma || allDogmas[idx]?.id;
                const dogmaNode = addNode(dogmaId, proof.nome || proof.dogma, 'dogma', {
                    veredito: proof.veredito,
                    significado: proof.significado,
                    categoria: categoryLookup[proof.nome] || categoryLookup[proof.dogma] || 'Geral'
                });

                if (Array.isArray(proof.pressupostos_assentimento)) {
                    proof.pressupostos_assentimento.forEach((p) => {
                        const pNode = addNode(p.id, p.proposicao || p.id, 'pressuposto', { nivel: p.nivel, papel: p.papel });
                        if (pNode && dogmaNode) addLink(dogmaNode.id, pNode.id, 'pressupostos');
                    });
                }

                if (Array.isArray(proof.revelacoes_base)) {
                    proof.revelacoes_base.forEach((r) => {
                        const rNode = addNode(r.id, r.proposicao || r.id, 'revelacao', { tipo: r.tipo, modo: r.modo, nota: r.nota });
                        if (rNode && dogmaNode) addLink(dogmaNode.id, rNode.id, 'revelacao');
                    });
                }

                if (Array.isArray(proof.referencias_magisteriais)) {
                    proof.referencias_magisteriais.forEach((m) => {
                        const magId = m.id || m.titulo;
                        const mNode = addNode(magId, m.titulo || m.id, 'magisterio', { ano: m.ano, autor: m.autor, referencia: m.referencia });
                        if (mNode && dogmaNode) addLink(dogmaNode.id, mNode.id, 'magisterio');
                    });
                }

                if (proof.sustentacao && Array.isArray(proof.sustentacao.concilios)) {
                    proof.sustentacao.concilios.forEach((c) => {
                        const cNode = addNode(c, c, 'magisterio', { tipo: 'concilio' });
                        if (cNode && dogmaNode) addLink(dogmaNode.id, cNode.id, 'concilio');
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
                        if (oNode && dogmaNode) addLink(dogmaNode.id, oNode.id, 'objecao');
                    });
                }
            });

            const dogmaNodes = nodes.filter((n) => n.type === 'dogma');
            const categoryGroups = {};
            dogmaNodes.forEach((dn) => {
                if (!categoryGroups[dn.categoria]) categoryGroups[dn.categoria] = [];
                categoryGroups[dn.categoria].push(dn);
            });

            Object.values(categoryGroups).forEach((group) => {
                for (let i = 0; i < group.length - 1; i++) {
                    addLink(group[i].id, group[i + 1].id, 'inter-dogma');
                }
            });

            const specificConnections = [
                ['trindade', 'jesus_deus_essencia'],
                ['trindade', 'unidade_deus'],
                ['jesus_deus_essencia', 'duas_naturezas'],
                ['duas_naturezas', 'maternidade_divina'],
                ['maternidade_divina', 'imaculada_conceicao'],
                ['imaculada_conceicao', 'assuncao_maria'],
                ['imaculada_conceicao', 'pecado_original'],
                ['fundacao_igreja', 'primado_pedro'],
                ['primado_pedro', 'jurisdicao_papa'],
                ['jurisdicao_papa', 'infalibilidade_papa'],
                ['infalibilidade_papa', 'infalibilidade_igreja'],
                ['eucaristia_sacramento', 'presenca_real'],
                ['criacao_ex_nihilo', 'existencia_deus_razao'],
                ['existencia_deus_razao', 'existencia_deus_fe'],
                ['redencao', 'sacrificio_cruz'],
                ['ressurreicao', 'ascensao'],
                ['ascensao', 'volta_cristo'],
                ['volta_cristo', 'juizo_universal'],
                ['juizo_universal', 'ressurreicao_mortos'],
                ['ceu_justos', 'purgatorio_existencia'],
                ['purgatorio_existencia', 'inferno_eterno']
            ];

            specificConnections.forEach(([id1, id2]) => {
                const k1 = `dogma:${id1}`;
                const k2 = `dogma:${id2}`;
                if (nodeMap.has(k1) && nodeMap.has(k2)) {
                    addLink(k1, k2, 'thematic-dogma');
                }
            });

            globalGraphData = { nodes, links };
            return globalGraphData;
        }

        async function renderGlobalGraph(container) {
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
                            <button type="button" data-type="objecao" class="filter-chip min-h-[36px] ${activeFilters.objecao ? 'bg-[#efe1e1] border-[#7a2222] text-ink' : 'opacity-45 bg-sheet border-rule text-ink-muted'} flex items-center gap-2 px-3 border transition-opacity">
                                <span class="w-2.5 h-2.5 rounded-full bg-[#7a2222]" aria-hidden="true"></span> Objeções
                            </button>
                        </div>
                        <div class="flex items-center gap-2">
                            <label for="global-graph-search" class="sr-only">Filtrar nós do grafo</label>
                            <input type="search" id="global-graph-search" placeholder="Filtrar nós…"
                                class="min-h-[38px] px-3 bg-sheet border border-rule text-xs font-medium text-ink placeholder-ink-muted/80 focus:border-abbey">
                            <button id="reset-global-zoom" type="button"
                                class="min-h-[38px] px-3 bg-paper-alt border border-rule text-xs font-semibold text-ink hover:border-abbey transition-colors inline-flex items-center gap-1.5"
                                title="Centralizar Grafo">
                                <svg class="w-3.5 h-3.5 text-abbey shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                                    <circle cx="12" cy="12" r="7"/>
                                    <path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>
                                    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>
                                </svg>
                                <span>Centralizar</span>
                            </button>
                        </div>
                    </div>

                    <div id="global-graph-canvas" class="flex-1 w-full h-full relative cursor-grab active:cursor-grabbing"></div>

                    <div id="node-inspector"
                        class="absolute bottom-4 right-4 max-w-sm w-[calc(100%-2rem)] bg-sheet border border-rule border-t-2 border-t-abbey p-5 z-20 text-xs hidden space-y-2.5">
                        <div class="flex items-center justify-between border-b border-rule pb-2">
                            <span id="inspector-badge"></span>
                            <button id="close-inspector" type="button"
                                class="w-[34px] h-[34px] border border-rule bg-paper text-ink flex items-center justify-center hover:border-ink transition-colors"
                                aria-label="Fechar inspetor">
                                <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                                    <path d="M5 5l10 10M15 5L5 15"/>
                                </svg>
                            </button>
                        </div>
                        <h4 id="inspector-title" class="font-display text-xl font-semibold text-ink leading-snug"></h4>
                        <p id="inspector-desc" class="editorial-prose text-[0.95rem] text-ink-muted leading-relaxed"></p>
                        <div id="inspector-action" class="pt-1"></div>
                    </div>
                </div>
            `;

            const data = await prepareGlobalGraphData();
            if (!data || !data.nodes.length) return;

            const canvas = document.getElementById('global-graph-canvas');
            const width = canvas.clientWidth || 800;
            const height = canvas.clientHeight || 600;

            const filteredNodes = data.nodes.filter((n) => activeFilters[n.type]);
            const filteredNodeIds = new Set(filteredNodes.map((n) => n.id));
            const filteredLinks = data.links.filter((l) =>
                filteredNodeIds.has(typeof l.source === 'object' ? l.source.id : l.source) &&
                filteredNodeIds.has(typeof l.target === 'object' ? l.target.id : l.target)
            );

            const colorMap = {
                dogma: { fill: '#1e3a2f', stroke: '#b88b35', radius: 12 },
                revelacao: { fill: '#8f3a2b', stroke: '#fbf9f4', radius: 8 },
                pressuposto: { fill: '#b88b35', stroke: '#fbf9f4', radius: 8 },
                magisterio: { fill: '#23435c', stroke: '#fbf9f4', radius: 7 },
                objecao: { fill: '#7a2222', stroke: '#f3e4de', radius: 7 }
            };

            canvas.innerHTML = '';
            const svg = d3.select(canvas)
                .append('svg')
                .attr('width', '100%')
                .attr('height', '100%')
                .attr('viewBox', `0 0 ${width} ${height}`);

            const g = svg.append('g');
            const zoom = d3.zoom()
                .scaleExtent([0.15, 4])
                .on('zoom', (event) => g.attr('transform', event.transform));
            svg.call(zoom);

            document.getElementById('reset-global-zoom')?.addEventListener('click', () => {
                svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity);
            });

            const simNodes = JSON.parse(JSON.stringify(filteredNodes));
            const simLinks = JSON.parse(JSON.stringify(filteredLinks));

            if (globalSimulation) globalSimulation.stop();

            globalSimulation = d3.forceSimulation(simNodes)
                .force('link', d3.forceLink(simLinks).id((d) => d.id).distance((d) => d.relType === 'thematic-dogma' ? 85 : 48))
                .force('charge', d3.forceManyBody().strength(-120))
                .force('collide', d3.forceCollide().radius((d) => (colorMap[d.type]?.radius || 8) + 8))
                .force('center', d3.forceCenter(width / 2, height / 2));

            const link = g.append('g')
                .attr('stroke', '#c7bda8')
                .attr('stroke-opacity', 0.65)
                .selectAll('line')
                .data(simLinks)
                .join('line')
                .attr('stroke-width', (d) => d.relType === 'thematic-dogma' ? 2 : 1)
                .attr('stroke-dasharray', (d) => d.relType === 'thematic-dogma' ? 'none' : '3,3');

            const node = g.append('g')
                .selectAll('g')
                .data(simNodes)
                .join('g')
                .attr('class', 'global-node cursor-pointer')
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
                .text((d) => d.label.length > 22 ? d.label.substring(0, 20) + '…' : d.label)
                .attr('x', (d) => (colorMap[d.type]?.radius || 8) + 5)
                .attr('y', 4)
                .attr('font-size', (d) => d.type === 'dogma' ? '12px' : '9.5px')
                .attr('font-weight', (d) => d.type === 'dogma' ? '600' : '500')
                .attr('font-family', (d) => d.type === 'dogma' ? '"Cormorant Garamond", Georgia, serif' : '"Plus Jakarta Sans", system-ui, sans-serif')
                .attr('fill', '#17201c')
                .style('pointer-events', 'none');

            node.on('mouseover', function (event, d) {
                const connectedNodeIds = new Set([d.id]);
                link.style('stroke-opacity', (l) => {
                    if (l.source.id === d.id || l.target.id === d.id) {
                        connectedNodeIds.add(l.source.id);
                        connectedNodeIds.add(l.target.id);
                        return 1;
                    }
                    return 0.12;
                }).style('stroke', (l) => (l.source.id === d.id || l.target.id === d.id) ? '#1e3a2f' : '#c7bda8')
                    .style('stroke-width', (l) => (l.source.id === d.id || l.target.id === d.id) ? 2.4 : 1);

                node.style('opacity', (n) => connectedNodeIds.has(n.id) ? 1 : 0.2);
                d3.select(this).select('circle').attr('r', (colorMap[d.type]?.radius || 8) + 4);
                showNodeInspector(d);
            }).on('mouseout', function (event, d) {
                link.style('stroke-opacity', 0.65).style('stroke', '#c7bda8').style('stroke-width', (l) => l.relType === 'thematic-dogma' ? 2 : 1);
                node.style('opacity', 1);
                d3.select(this).select('circle').attr('r', colorMap[d.type]?.radius || 8);
            }).on('click', function (event, d) {
                if (d.type === 'dogma') loadProof(d.rawId, d.label);
            });

            globalSimulation.on('tick', () => {
                link
                    .attr('x1', (d) => d.source.x)
                    .attr('y1', (d) => d.source.y)
                    .attr('x2', (d) => d.target.x)
                    .attr('y2', (d) => d.target.y);
                node.attr('transform', (d) => `translate(${d.x},${d.y})`);
            });

            function dragstarted(event, d) {
                if (!event.active) globalSimulation.alphaTarget(0.3).restart();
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
                    node.style('opacity', 1);
                    link.style('stroke-opacity', 0.65);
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
            });
        }

        function showNodeInspector(d) {
            const inspector = document.getElementById('node-inspector');
            const badge = document.getElementById('inspector-badge');
            const title = document.getElementById('inspector-title');
            const desc = document.getElementById('inspector-desc');
            const action = document.getElementById('inspector-action');
            if (!inspector) return;

            const typeLabels = {
                dogma: { text: 'Dogma Doutrinário', cls: 'badge-abbey' },
                revelacao: { text: 'Verdade Revelada', cls: 'badge-rubric' },
                pressuposto: { text: 'Pressuposto Epistêmico', cls: 'badge-gold' },
                magisterio: { text: 'Magistério / Concílio', cls: 'badge-marian' },
                objecao: { text: 'Heresia / Objeção', cls: 'badge-rubric' }
            };

            const meta = typeLabels[d.type] || { text: d.type, cls: 'badge-gold' };
            badge.textContent = meta.text;
            badge.className = meta.cls;

            title.textContent = d.label;
            desc.textContent = noStraggler(d.significado || d.nota || d.papel || d.resolucao || (d.type === 'dogma' ? 'Clique para abrir o dossiê epistêmico.' : 'Conexão estrutural na teologia.'));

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
            document.getElementById('close-inspector').onclick = () => inspector.classList.add('hidden');
        }

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (currentView === 'tree' && currentProof) {
                    renderTree(currentProof, document.getElementById('tree-container'));
                } else if (currentView === 'global') {
                    renderGlobalGraph(document.getElementById('global-graph-container'));
                }
            }, 150);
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
    
