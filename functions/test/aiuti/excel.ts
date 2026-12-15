// Genera file Excel in memoria per i test: nessun dato vero nella repo.
import writeXlsxFile from "write-excel-file/node";

export const xlsx = async (righe: (string | number | null)[][]): Promise<Buffer> => {
  const dati = righe.map((r) => r.map((v) => (v == null ? null : { value: String(v) })));
  return Buffer.from(await writeXlsxFile(dati as never).toBuffer());
};

/** Excel a più schede: `[{ nome, righe }]`. */
export const xlsxSchede = async (schede: { nome: string; righe: (string | number | null)[][] }[]): Promise<Buffer> => {
  const dati = schede.map((s) => ({ sheet: s.nome, data: s.righe.map((r) => r.map((v) => (v == null ? null : { value: String(v) }))) }));
  return Buffer.from(await (writeXlsxFile as unknown as (d: unknown) => { toBuffer(): Promise<Uint8Array> })(dati).toBuffer());
};
