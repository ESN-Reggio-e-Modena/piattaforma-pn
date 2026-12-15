// Funzioni pure sui testi dell'area (nessun accesso alla pagina, quindi si provano con i test).

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Rende cliccabili i link https in un testo GIÀ reso innocuo con esc(): niente HTML dall'esterno, solo `<a>` costruiti qui. */
export const collegaLink = (testoEscapato: string): string =>
  testoEscapato.replace(/https:\/\/[^\s<]+/g, (u) => {
    const fine = /[.,;:!?)]+$/.exec(u)?.[0] ?? "";
    const url = fine ? u.slice(0, -fine.length) : u;
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>${fine}`;
  });
