// Compone le regole di sicurezza: i frammenti dei moduli accesi entrano al posto del segnaposto,
// sempre prima della regola finale che chiude tutto il resto.
export const SEGNAPOSTO = "// @@MODULI@@";

export type FrammentoRegole = { id: string; testo: string };

const SENZA_COMMENTI = (testo: string): string =>
  testo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");

const WILDCARD_DOCUMENT = /match\s*\/\s*\{\s*document\s*=\s*\*\*\s*\}/;
const WILDCARD_ALL = /match\s*\/\s*\{\s*all\s*=\s*\*\*\s*\}/;
const WILDCARD_RICORSIVA = /match\s*\/\s*\{\s*[A-Za-z_]\w*\s*=\s*\*\*\s*\}/;
const IF_TRUE = /\bif\s*\(?\s*true\s*\)?/;
const CONDIZIONE_VERA =
  /\bif\s*\(?\s*(?:true|!false|[1-9]\d*|["'][^"']*["']|-?\d+\s*(?:==|!=)\s*-?\d+|["'][^"']*["']\s*(?:==|!=)\s*["'][^"']*["'])\s*\)?|\|\|\s*\(?\s*true\b/;
const INTESTAZIONE = /\brules_version\b|\bservice\s+/;

/** Sostituisce il segnaposto con i frammenti (ognuno preceduto da «// modulo: <id>»). */
export const componiRegole = (sorgente: string, frammenti: FrammentoRegole[]): string => {
  if (!sorgente.includes(SEGNAPOSTO)) {
    throw new Error("manca il segnaposto // @@MODULI@@ nel file delle regole");
  }
  for (const frammento of frammenti) {
    const testo = SENZA_COMMENTI(frammento.testo);
    if (WILDCARD_DOCUMENT.test(testo)) {
      throw new Error(`il frammento di «${frammento.id}» non può contenere la regola «match /{document=**}»`);
    }
    if (WILDCARD_ALL.test(testo)) {
      throw new Error(`il frammento di «${frammento.id}» non può contenere la regola «match /{all=**}»`);
    }
    const wildcard = testo.match(WILDCARD_RICORSIVA);
    if (wildcard) {
      throw new Error(`il frammento di «${frammento.id}» non può contenere una wildcard ricorsiva «${wildcard[0]}»`);
    }
    if (IF_TRUE.test(testo)) {
      throw new Error(`il frammento di «${frammento.id}» contiene «if true»`);
    }
    if (CONDIZIONE_VERA.test(testo)) {
      throw new Error(`il frammento di «${frammento.id}» contiene una condizione sempre vera`);
    }
    if (INTESTAZIONE.test(testo)) {
      throw new Error(`il frammento di «${frammento.id}» non deve ripetere l'intestazione del file`);
    }
  }
  const blocchi = frammenti.map((f) => `// modulo: ${f.id}\n${f.testo.trim()}`).join("\n\n");
  return sorgente.replace(SEGNAPOSTO, () => blocchi);
};
