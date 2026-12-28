/* Conteúdo editorial independente das provas geradas pelo Prolog. */
window.ConteudoDogmas = (() => {
  let pending;
  const escape = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const load = () =>
    (pending ||= fetch("data/conteudo.json").then((response) => {
      if (!response.ok)
        throw new Error("Não foi possível carregar o conteúdo editorial.");
      return response.json();
    }));
  const find = (data, id) =>
    Object.values(data.categorias)
      .flat()
      .find((item) => item.id === id);
  function render(item) {
    if (!item) return "";
    let html = item.explicacao
      ? `<section class="mt-5"><h3 class="font-bold mb-2">Explicação e notas de estudo</h3><p style="white-space:pre-wrap">${escape(item.explicacao)}</p></section>`
      : "";
    if (item.fontes?.length) {
      html +=
        '<section class="mt-5"><h3 class="font-bold mb-2">Fontes para estudo</h3>';
      for (const source of item.fontes) {
        const url = /^https?:\/\//i.test(source.url || "") ? source.url : "";
        html += `<article class="border rounded-xl p-4 mb-3"><h4 class="font-semibold">${url ? `<a class="underline" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(source.titulo)}</a>` : escape(source.titulo)}</h4><p>${escape([source.autor, source.referencia].filter(Boolean).join(" · "))}</p>${source.trecho ? `<blockquote class="border-l-2 pl-3 my-3" style="white-space:pre-wrap">${escape(source.trecho)}</blockquote>` : ""}${source.nota ? `<p style="white-space:pre-wrap">${escape(source.nota)}</p>` : ""}</article>`;
      }
      html += "</section>";
    }
    if (item.heresias?.length) {
      html +=
        '<section class="mt-5"><h3 class="font-bold mb-2">Notas sobre objeções e heresias</h3>';
      for (const note of item.heresias)
        html += `<article class="mb-3"><h4 class="font-semibold">${escape(note.argumento)}</h4><p style="white-space:pre-wrap">${escape(note.explicacao)}</p></article>`;
      html += "</section>";
    }
    return html;
  }

  /* Ordem cronológica das objeções (heresias).
     O período vem das bases como texto livre: "Século IV", "Século II-III",
     "Século XVI+", "Diversos períodos". Vale o século em que a objeção surgiu;
     no empate, vem antes a que se encerra antes. Sem século reconhecível
     ("Diversos períodos"), a objeção vai para o fim, na ordem original. */
  const ROMANOS = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  const deRomano = (texto) => {
    let total = 0;
    const letras = texto.toUpperCase();
    for (let i = 0; i < letras.length; i++) {
      const valor = ROMANOS[letras[i]];
      total += valor < (ROMANOS[letras[i + 1]] || 0) ? -valor : valor;
    }
    return total;
  };
  const seculosDoPeriodo = (periodo) => {
    const texto = String(periodo ?? "");
    const seculo =
      /s[ée]culos?\s+([IVXLC]+)(?:\s*(?:[-–—]|a|e)\s*([IVXLC]+))?\s*(\+)?/i.exec(texto);
    if (seculo) {
      const inicio = deRomano(seculo[1]);
      const fim = seculo[3] ? Infinity : seculo[2] ? deRomano(seculo[2]) : inicio;
      return [inicio, fim];
    }
    // Também aceita um ano escrito por extenso, como "325" ou "1547".
    const ano = /\b(\d{3,4})\b/.exec(texto);
    if (ano) {
      const inicio = Math.ceil(Number(ano[1]) / 100);
      return [inicio, inicio];
    }
    return [Infinity, Infinity];
  };
  const ordenarObjecoes = (objecoes) =>
    (objecoes || [])
      .map((objecao, posicao) => ({
        objecao,
        posicao,
        seculos: seculosDoPeriodo(objecao.periodo_heresia),
      }))
      .sort((a, b) => {
        for (const i of [0, 1]) {
          if (a.seculos[i] !== b.seculos[i])
            return a.seculos[i] < b.seculos[i] ? -1 : 1;
        }
        return a.posicao - b.posicao;
      })
      .map((item) => item.objecao);

  return { load, find, render, escape, ordenarObjecoes };
})();
