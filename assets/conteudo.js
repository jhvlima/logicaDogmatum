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
  return { load, find, render, escape };
})();
