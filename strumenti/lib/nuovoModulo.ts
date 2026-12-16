// Crea lo scheletro di un modulo (moduli/<id>/) e, se si vuole, lo accende in edizione/moduli.yaml.
// Logica pura (nessuna domanda al terminale, che sta in strumenti/nuovo-modulo.ts): ogni passo si prova con un test.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMap, parseDocument } from "yaml";
import { GRUPPI_MODULO, trovaManifesti, type GruppoModulo } from "../genera/manifesto.js";

export type OpzioniModulo = { nome: string; descrizione?: string; ordine?: number; gruppi?: GruppoModulo[] };

const slug = (testo: string) =>
  testo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** L'id del modulo ricavato dal nome: minuscolo, senza accenti, con i trattini al posto degli spazi. */
export const idDaNome = (nome: string): string => {
  const id = slug(nome);
  if (!id) throw new Error("manca il nome del modulo (usa lettere o numeri)");
  if (!/^[a-z]/.test(id)) throw new Error(`il nome «${nome.trim()}» deve iniziare con una lettera`);
  if (id.length < 2) throw new Error("il nome deve avere almeno 2 caratteri");
  return id;
};

/** Un nome leggibile dall'id: «mensa-sociale» → «Mensa sociale». */
export const nomeDaId = (id: string): string => {
  const parole = id.replace(/-/g, " ");
  return parole.charAt(0).toUpperCase() + parole.slice(1);
};

const manifestoYaml = (o: { id: string; nome: string; descrizione: string; ordine: number; gruppi: GruppoModulo[] }) =>
  [
    `id: ${o.id}`,
    `nome: ${o.nome}`,
    `descrizione: ${JSON.stringify(o.descrizione)}`,
    "categoria: generico",
    "sezioneArea:",
    `  id: ${o.id}`,
    "  componente: app/Sezione.astro",
    `  ordine: ${o.ordine}`,
    `  gruppi: [${o.gruppi.join(", ")}]`,
    `  etichetta: ${o.nome}`,
    "",
  ].join("\n");

const testiYaml = (id: string, nome: string) =>
  [
    "# Testi di default del modulo: l'edizione può sovrascriverli in edizione/contenuti/area.yaml.",
    `${id}-titolo:`,
    `  it: ${nome}`,
    `  en: ${nome}`,
    `${id}-testo:`,
    "  it: Scrivi qui il testo di questa sezione.",
    "  en: Write the text of this section here.",
    "",
  ].join("\n");

const sezioneAstro = (id: string) =>
  [
    "---",
    'import { t } from "../../../app/src/lib/contenuti";',
    `const titolo = t("area.yaml", "${id}-titolo");`,
    `const testo = t("area.yaml", "${id}-testo");`,
    "---",
    '<h2><span class="it" set:html={titolo.it} /><span class="en" lang="en" set:html={titolo.en} /></h2>',
    '<div class="ar-griglia">',
    '  <article class="ar-card">',
    '    <p><span class="it" set:html={testo.it} /><span class="en" lang="en" set:html={testo.en} /></p>',
    "  </article>",
    "</div>",
    "",
  ].join("\n");

const leggimi = (id: string, nome: string) =>
  [
    `# Modulo ${nome}`,
    "",
    `Sezione dell'area: il contenuto sta in app/Sezione.astro e i testi in testi.yaml (nella cartella del modulo;`,
    "l'edizione può cambiarli in edizione/contenuti/area.yaml). Si accende e si spegne da edizione/moduli.yaml.",
    "",
    "Per aggiungere altro (una scheda del pannello, Functions, regole, collezioni, un file da leggere da Drive) guarda",
    "moduli/prova/ (un modulo di esempio: scheda del pannello, Functions, regole, collezioni) e moduli/drive-sync/LEGGIMI.md:",
    "tutto si dichiara in modulo.yaml.",
    "",
  ].join("\n");

/** Controlla le opzioni e, solo se vanno bene, crea moduli/<id>/ con manifesto, testi, sezione e LEGGIMI. */
export const creaModulo = (radice: string, o: OpzioniModulo): { id: string; cartella: string } => {
  if (!existsSync(join(radice, "moduli"))) throw new Error("manca la cartella moduli/ (sei nella cartella del progetto?)");
  const id = idDaNome(o.nome);
  const cartella = join(radice, "moduli", id);
  if (existsSync(cartella)) throw new Error(`il modulo «${id}» esiste già (moduli/${id}/)`);

  const gruppi = o.gruppi ?? [...GRUPPI_MODULO];
  if (!gruppi.length || gruppi.some((g) => !(GRUPPI_MODULO as readonly string[]).includes(g))) {
    throw new Error(`i gruppi ammessi sono ${GRUPPI_MODULO.join(", ")} (almeno uno)`);
  }
  if (o.ordine !== undefined && !Number.isInteger(o.ordine)) throw new Error("l'ordine della sezione deve essere un numero intero");

  const esistenti = trovaManifesti(radice);
  if (esistenti.some((m) => m.sezioneArea?.id === id)) throw new Error(`la sezione «${id}» esiste già in un altro modulo`);
  const ordine = o.ordine ?? Math.max(90, ...esistenti.filter((m) => m.categoria !== "esempio-2026").map((m) => m.sezioneArea?.ordine ?? 0)) + 10;

  const scritto = o.nome.trim();
  const nome = scritto.charAt(0).toUpperCase() + scritto.slice(1); // come l'ha scritto lui, con l'iniziale maiuscola
  const descrizione = o.descrizione?.trim() || `Sezione ${nome}.`;
  mkdirSync(join(cartella, "app"), { recursive: true });
  writeFileSync(join(cartella, "modulo.yaml"), manifestoYaml({ id, nome, descrizione, ordine, gruppi }));
  writeFileSync(join(cartella, "testi.yaml"), testiYaml(id, nome));
  writeFileSync(join(cartella, "app", "Sezione.astro"), sezioneAstro(id));
  writeFileSync(join(cartella, "LEGGIMI.md"), leggimi(id, nome));
  return { id, cartella };
};

/** Mette «acceso: true» per il modulo in edizione/moduli.yaml, tenendo commenti e resto del file come sono. */
export const accendiModulo = (radice: string, id: string): void => {
  const file = join(radice, "edizione", "moduli.yaml");
  if (!existsSync(file)) throw new Error("manca edizione/moduli.yaml");
  const doc = parseDocument(readFileSync(file, "utf8"));
  if (doc.errors.length) throw new Error("edizione/moduli.yaml non è YAML valido");
  if (!isMap(doc.get("moduli"))) doc.set("moduli", doc.createNode({}));
  doc.setIn(["moduli", id, "acceso"], true);
  writeFileSync(file, String(doc));
};

export const istruzioniModulo = (o: { id: string; acceso: boolean }): string =>
  [
    `Fatto: ho creato moduli/${o.id}/ (modulo.yaml, testi.yaml, app/Sezione.astro, LEGGIMI.md).`,
    "",
    "Adesso:",
    ...(o.acceso
      ? [`1. Il modulo è già acceso in edizione/moduli.yaml.`]
      : [`1. Per accenderlo, in edizione/moduli.yaml aggiungi sotto «moduli:»:  ${o.id}: { acceso: true }`]),
    `2. Scrivi i testi in moduli/${o.id}/testi.yaml e il contenuto in moduli/${o.id}/app/Sezione.astro.`,
    "3. npm run dev — la sezione compare nell'area riservata.",
    "4. npm run matrice — controlla che il modulo acceso e spento non rompa niente.",
    "",
    "Per aggiungere una scheda del pannello, Functions, regole o collezioni: guarda moduli/prova/.",
  ].join("\n");
