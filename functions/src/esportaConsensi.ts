// Callable (organizzatore): Excel iscritti + consensi.
// Il file torna direttamente in base64 (niente link firmati, R12).
import { onCall, type CallableRequest } from "firebase-functions/v2/https";
import writeXlsxFile from "write-excel-file/node";
import { db } from "./lib/admin.js";
import { richiediRuolo } from "./lib/permessi.js";

const ROMA = { timeZone: "Europe/Rome" } as const;
const BLU = "#2E3192";

export const esportaConsensiGestore = async (req: CallableRequest<unknown>) => {
  richiediRuolo(req, "organizzatore");
  const [partecipanti, consensi] = await Promise.all([
    db.collection("partecipanti").where("attivo", "==", true).get(),
    db.collection("consensi").get(),
  ]);
  const perUid = new Map(consensi.docs.map((d) => [d.id, d.data()]));
  const testa = ["email", "nome", "cognome", "sezione", "categoria", "intolleranze", "informativa privacy", "liberatoria immagini", "data consenso"]
    .map((v) => ({ value: v, fontWeight: "bold", color: "#FFFFFF", backgroundColor: BLU }));
  const righe: unknown[][] = [testa];
  let si = 0, foto = 0;
  const ordinati = [...partecipanti.docs].sort((a, b) => String(a.get("email")).localeCompare(String(b.get("email"))));
  for (const p of ordinati) {
    const c = perUid.get(p.id);
    if (c?.privacy) si++;
    if (c?.immagini) foto++;
    const sn = (ok: boolean) => (c ? { value: ok ? "Sì" : "No", backgroundColor: ok ? "#D9F2DD" : "#FBE0DA" } : { value: "non ancora", color: "#888888" });
    const data = c?.data?.toDate ? c.data.toDate() : c?.data ? new Date(c.data) : null;
    righe.push([
      p.get("email"), p.get("nome"), p.get("cognome"), p.get("sezione"), p.get("categoria"),
      (p.get("intolleranze") ?? []).join(", "), sn(!!c?.privacy), sn(!!c?.immagini),
      data ? data.toLocaleString("it-IT", ROMA) : "",
    ].map((v) => (typeof v === "object" && v !== null ? v : { value: String(v ?? "") })));
  }
  righe.push([]);
  righe.push([{ value: `Totale iscritti: ${ordinati.length} · privacy accettata: ${si} · liberatoria immagini: ${foto} · aggiornato il ${new Date().toLocaleString("it-IT", ROMA)}`, fontWeight: "bold" }]);
  const buf = await writeXlsxFile(righe as never, {
    sheet: "Iscritti", stickyRowsCount: 1,
    columns: [36, 14, 16, 30, 30, 24, 20, 22, 20].map((width) => ({ width })),
  } as never).toBuffer();
  const ora = new Date().toLocaleString("sv-SE", ROMA).slice(0, 16).replace(/[-: ]/g, "");
  return { nomeFile: `iscritti-consensi-${ora}.xlsx`, base64: Buffer.from(buf).toString("base64") };
};

export const esportaConsensi = onCall({ region: "europe-west1", cors: true, invoker: "public", memory: "512MiB" }, esportaConsensiGestore);
