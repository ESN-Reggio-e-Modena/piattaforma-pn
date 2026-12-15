// Celle unite di un Excel, scheda per scheda (`read-excel-file` legge i valori ma non le unioni).
// Nella «Bibbia» dei turni la larghezza di una cella unita è la durata del turno, quindi serve saperla.
// Un .xlsx è uno zip di XML: si leggono solo l'elenco delle schede e i tag <mergeCell ref="C5:H5"/>.
import { strFromU8, unzipSync } from "fflate";

const xml = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");

/** Nome della scheda → riferimenti delle celle unite (es. `["C5:H5", "M5:P5"]`). */
export const leggiUnioniExcel = (file: Uint8Array): Map<string, string[]> => {
  const zip = unzipSync(file, { filter: (f) => f.name === "xl/workbook.xml" || f.name === "xl/_rels/workbook.xml.rels" || f.name.startsWith("xl/worksheets/sheet") });
  const testo = (nome: string) => (zip[nome] ? strFromU8(zip[nome]) : "");
  // relazione rId → file della scheda
  const percorsi = new Map<string, string>();
  for (const m of testo("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /\bId="([^"]+)"/.exec(m[0])?.[1], dove = /\bTarget="([^"]+)"/.exec(m[0])?.[1];
    if (id && dove) percorsi.set(id, `xl/${dove.replace(/^\/?xl\//, "").replace(/^\//, "")}`);
  }
  const unioni = new Map<string, string[]>();
  for (const m of testo("xl/workbook.xml").matchAll(/<sheet\b[^>]*>/g)) {
    const nome = /\bname="([^"]*)"/.exec(m[0])?.[1], id = /\br:id="([^"]+)"/.exec(m[0])?.[1];
    if (nome == null || !id) continue;
    unioni.set(xml(nome), [...testo(percorsi.get(id) ?? "").matchAll(/<mergeCell\b[^>]*\bref="([A-Z]+\d+:[A-Z]+\d+)"/g)].map((r) => r[1]!));
  }
  return unioni;
};
