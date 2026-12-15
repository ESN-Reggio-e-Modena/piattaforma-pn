// Traduzione automatica italiano → inglese degli avvisi della bacheca, con Cloud Translation (API v2) dello stesso progetto.
// Si entra con l'account di servizio della Function (nessuna chiave nella repo). Se qualcosa va storto si lascia l'italiano.
import { GoogleAuth } from "google-auth-library";

export type Traduttore = (testi: string[]) => Promise<string[]>;

let auth: GoogleAuth | undefined;

/** Traduce i testi dall'italiano all'inglese (stesso ordine); i testi vuoti restano vuoti. */
export const traduciInInglese: Traduttore = async (testi) => {
  const pieni = testi.filter((t) => t.trim());
  if (!pieni.length) return testi.map(() => "");
  auth ??= new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
  const token = await auth.getAccessToken();
  const r = await fetch("https://translation.googleapis.com/language/translate/v2", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ q: pieni, source: "it", target: "en", format: "text" }),
  });
  if (!r.ok) throw new Error(`Traduzione non riuscita (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const tradotti = ((await r.json()) as { data?: { translations?: { translatedText?: string }[] } }).data?.translations?.map((x) => x.translatedText ?? "") ?? [];
  if (tradotti.length !== pieni.length) throw new Error("Traduzione incompleta");
  let i = 0;
  return testi.map((t) => (t.trim() ? tradotti[i++]! : ""));
};
