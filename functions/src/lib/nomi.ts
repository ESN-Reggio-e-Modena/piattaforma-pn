// Abbinamento per nome e cognome, per i file che non hanno l'email (rooming e badge): logica pura.
// Il confronto ignora maiuscole, accenti, apostrofi e l'ordine di nome e cognome («Rossi Mario» = «Mario Rossi»).
// Non è mai approssimato: omonimi e nomi scritti in modo diverso non si abbinano da soli, si segnalano a chi importa.

export type Persona = { uid: string; nome: string; cognome: string };
export type Indice = Map<string, string[]>;
export type Abbinamento = { uid: string } | { ambiguo: string[] } | null;

/** Chiave di confronto: parole senza accenti né segni, in minuscolo e in ordine alfabetico. */
export const chiaveNome = (testo: string): string =>
  testo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).sort().join(" ");

/** Indice chiave → uid (più uid sotto la stessa chiave = omonimi). */
export const indicePersone = (persone: readonly Persona[]): Indice => {
  const indice: Indice = new Map();
  for (const p of persone) {
    const k = chiaveNome(`${p.nome} ${p.cognome}`);
    if (k) indice.set(k, [...(indice.get(k) ?? []), p.uid]);
  }
  return indice;
};

/** Correzioni decise a mano: nome come scritto nel file → nome come scritto nell'iscrizione, oppure `uid:<uid>` (scelta di un omonimo). */
export type Alias = ReadonlyMap<string, string>;

/** Da `--alias "Luke Rossi=Luca Rossi"` o `--alias "Mario Rossi=mario@example.com"` (l'email sceglie tra omonimi). */
export const leggiAlias = (voci: readonly string[], uidDaEmail: (email: string) => string): Map<string, string> => {
  const alias = new Map<string, string>();
  for (const v of voci) {
    const i = v.lastIndexOf("=");
    if (i < 1 || i === v.length - 1) throw new Error(`Alias non valido «${v}»: usa «Nome nel file=Nome nell'iscrizione» oppure «Nome nel file=email».`);
    const da = chiaveNome(v.slice(0, i)), a = v.slice(i + 1).trim();
    alias.set(da, a.includes("@") ? `uid:${uidDaEmail(a)}` : a);
  }
  return alias;
};

/** Parole del nome (senza accenti, minuscole): quelle sotto le 3 lettere («de», «di») non bastano a riconoscere una persona. */
const parole = (testo: string): string[] => chiaveNome(testo).split(" ").filter((p) => p.length >= 3);

/** Quante lettere separano due parole (una in più, in meno o diversa = 1): serve a riconoscere i refusi. */
const distanza = (a: string, b: string): number => {
  let prec = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const riga = [i];
    for (let j = 1; j <= b.length; j++) riga[j] = Math.min(prec[j]! + 1, riga[j - 1]! + 1, prec[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    prec = riga;
  }
  return prec[b.length]!;
};

/** Due parole sono «la stessa» se uguali, se una è l'inizio dell'altra (nome abbreviato: «Ale» / «Alessandro», da 4 lettere) o se
 *  differiscono per un refuso (1 lettera da 5 in su, 2 da 8 in su). Larga di proposito: sbagliare in questo senso costa solo una navetta tenuta. */
const stessaParola = (a: string, b: string): boolean => {
  const corta = Math.min(a.length, b.length);
  return a === b || (corta >= 4 && (a.startsWith(b) || b.startsWith(a))) || (corta >= 5 && distanza(a, b) <= 1) || (corta >= 8 && distanza(a, b) <= 2);
};

/** Tra i nomi rimasti senza abbinamento (come «Mario Rossi (navetta 2)»), quelli che potrebbero essere la stessa persona di `nome`:
 *  condividono almeno una parola, anche con un refuso. Vuoto = non somiglia a nessuno, quindi non è solo scritta male nel file. */
export const nomiSimili = (nome: string, dubbi: readonly string[]): string[] => {
  const mie = parole(nome);
  // in coda ai nomi non abbinati c'è la navetta «(navetta 2)» o la scheda «[Alloggi]»: non fanno parte del nome
  return dubbi.filter((d) => parole(d.replace(/\s*[([][^)\]]*[)\]]\s*$/, "")).some((p) => mie.some((m) => stessaParola(m, p))));
};

export const trovaPersona = (indice: Indice, nomeCompleto: string, alias?: Alias): Abbinamento => {
  const scelto = alias?.get(chiaveNome(nomeCompleto));
  if (scelto?.startsWith("uid:")) return { uid: scelto.slice(4) };
  const uids = indice.get(chiaveNome(scelto ?? nomeCompleto)) ?? [];
  return uids.length === 1 ? { uid: uids[0]! } : uids.length > 1 ? { ambiguo: uids } : null;
};
