// Porta i consensi già dati sul vecchio sito (Excel di /api/consensi) in consensi/{uid}, con la data originale.
import { Timestamp } from "../../functions/src/lib/admin.js";
import readXlsxFile from "read-excel-file/node";
import { auth, db } from "../../functions/src/lib/admin.js"; // stessa istanza
import { aggiornaClaims } from "../../functions/src/lib/claims.js";
import { normalizzaEmail, uidDa } from "../../functions/src/lib/uid.js";

/** "20/11/2026, 10:30:00" (ora di Roma, formato it-IT) → Date; null se vuota o illeggibile. */
export const dataRoma = (testo: string): Date | null => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(testo ?? "").trim());
  if (!m) return null;
  const [g, me, a, h, mi, s] = m.slice(1).map((v) => Number(v ?? 0));
  const comeUtc = Date.UTC(a, me - 1, g, h, mi, s);
  // scarto di Roma rispetto a UTC in quel momento (1 h d'inverno, 2 h d'estate)
  const roma = new Date(new Date(comeUtc).toLocaleString("en-US", { timeZone: "Europe/Rome" }));
  const utc = new Date(new Date(comeUtc).toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(comeUtc - (roma.getTime() - utc.getTime()));
};

export const importaConsensi = async (file: Buffer) => {
  const fogli = (await readXlsxFile(file)) as unknown as { data?: unknown[][] }[] | unknown[][];
  const dati = (Array.isArray((fogli[0] as { data?: unknown[][] })?.data) ? (fogli[0] as { data: unknown[][] }).data : fogli) as unknown[][];
  const tabella = dati.map((r) => r.map((c) => (c == null ? "" : String(c).trim())));
  const testa = tabella[0].map((h) => h.toLowerCase());
  const col = (nome: string) => testa.indexOf(nome);
  const [iE, iP, iI, iD] = ["email", "informativa privacy", "liberatoria immagini", "data consenso"].map(col);
  if ([iE, iP, iI, iD].some((i) => i < 0)) throw new Error("L'Excel non ha le colonne dell'export consensi");

  const righe = tabella.slice(1).filter((r) => r[iE]?.includes("@"));
  let importati = 0;
  const nonTrovati: string[] = [];
  for (const r of righe) {
    if (r[iP] !== "Sì") continue;
    const email = normalizzaEmail(r[iE]);
    const uid = uidDa(email);
    try { await auth.getUser(uid); } catch { nonTrovati.push(email); continue; }
    const data = dataRoma(r[iD]) ?? new Date();
    await db.doc(`consensi/${uid}`).set({
      privacy: true, immagini: r[iI] === "Sì", versioneInformativa: "sito-precedente-2026-11",
      data: Timestamp.fromDate(data), origine: "sito-precedente",
    });
    await aggiornaClaims(uid, { consenso: true });
    importati++;
  }
  return { righe: righe.length, importati, nonTrovati };
};
