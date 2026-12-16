// Attrezzi dei test di drive-sync e delle sue fonti: un finto Drive e un generatore di file Excel. Nomi inventati: nessun dato vero.
import { vi } from "vitest";
import writeXlsxFile from "write-excel-file/node";
import type { LettoreDrive } from "../../../src/moduli/drive-sync/index.js";

export type Cella = { value: string; columnSpan?: number; rowSpan?: number } | null;
export const T = (value: string, columnSpan?: number): Cella => ({ value, ...(columnSpan ? { columnSpan } : {}) });
export const xlsx = async (schede: { nome: string; righe: Cella[][] }[]) =>
  Buffer.from(await (writeXlsxFile as unknown as (d: unknown) => { toBuffer(): Promise<Uint8Array> })(schede.map((s) => ({ sheet: s.nome, data: s.righe }))).toBuffer());

export const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
export const ORG = { iscritto: true, consenso: true, gruppo: "oc", organizzatore: true };

/** Un finto Drive: un solo file, con la sua data di modifica e il suo contenuto. */
export const finto = (modificato: string, file: () => Promise<Buffer>, nome = "File di prova") => {
  const scarica = vi.fn(async () => file());
  const lettore: LettoreDrive = { info: async () => ({ nome, modificato, tipo: "application/vnd.google-apps.spreadsheet" }), scarica };
  return { lettore, scarica };
};
