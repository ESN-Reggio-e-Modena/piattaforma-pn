// Legge tutte le schede dell'Excel del rooming (il file resta sul computer di chi importa: mai nella repo).
import readXlsxFile from "read-excel-file/node";
import { leggiUnioniExcel } from "./excelUnioni.js";
import type { Foglio } from "./rooming.js";

// Una cella con solo l'ora (Google Sheets salva «08:00» come ora vera) arriva come Date in UTC del 30/12/1899:
// String() la stamperebbe nell'ora locale (un'ora dopo in Italia), quindi si scrive "HH:MM" dai valori UTC.
// Il lettore converte il numero del foglio in millisecondi arrotondando: un «13:40» vero può arrivare come 13:39:59.999.
// Per questo si arrotonda al secondo prima di togliere i secondi (un 08:05:30 vero resta 08:05).
export const testoCella = (c: unknown): string => {
  if (c == null) return "";
  if (c instanceof Date && c.getUTCFullYear() <= 1900) {
    const secondi = c.getUTCHours() * 3600 + c.getUTCMinutes() * 60 + c.getUTCSeconds() + Math.round(c.getUTCMilliseconds() / 1000);
    const minuti = Math.floor(secondi / 60) % 1440;
    return `${String(Math.floor(minuti / 60)).padStart(2, "0")}:${String(minuti % 60).padStart(2, "0")}`;
  }
  return String(c).trim();
};

const colonna = (lettere: string) => [...lettere].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const cella = (ref: string) => { const m = /^([A-Z]+)(\d+)$/.exec(ref)!; return { riga: Number(m[2]) - 1, col: colonna(m[1]!) }; };

/** Rooming: «N° stanza» e «Tipo stanza» sono spesso uniti sulle righe della stessa camera, e `read-excel-file` dà il valore
 *  solo alla prima. Si ricopia nelle righe sotto, solo per le unioni in verticale (quelle in orizzontale restano come sono). */
export const leggiFogliRooming = async (file: Buffer): Promise<Foglio[]> => {
  const [fogli, unioni] = [await leggiFogliExcel(file), leggiUnioniExcel(file)];
  for (const f of fogli) {
    for (const u of unioni.get(f.nome) ?? []) {
      const [a, b] = u.split(":").map(cella) as [ReturnType<typeof cella>, ReturnType<typeof cella>];
      if (a.col !== b.col) continue;
      const valore = f.righe[a.riga]?.[a.col] ?? "";
      for (let r = a.riga + 1; r <= b.riga; r++) {
        const riga = (f.righe[r] ??= []);
        while (riga.length <= a.col) riga.push("");
        if (!riga[a.col]) riga[a.col] = valore;
      }
    }
  }
  return fogli;
};

export const leggiFogliExcel = async (file: Buffer): Promise<Foglio[]> => {
  const letto = (await readXlsxFile(file)) as unknown;
  if (!Array.isArray(letto) || !letto.every((s) => s && typeof s === "object" && "sheet" in s && Array.isArray((s as { data?: unknown }).data))) {
    throw new Error("Il file non è un Excel a schede leggibile (scarica il foglio Google come .xlsx).");
  }
  return (letto as { sheet: string; data: unknown[][] }[]).map((s) => ({ nome: s.sheet, righe: s.data.map((r) => r.map(testoCella)) }));
};
