// Badge personale: gate orario (si vede dall'ora decisa nel pannello) e caricamento di fronte e retro, più le intolleranze del profilo.
import { auth } from "../../../app/src/lib/firebase";
import { C, campo, coppia } from "../../../app/src/scripts/area/contesto";
import { fileProtetto } from "../../../app/src/scripts/area/fileProtetti";
import { etichettaIntolleranza } from "../../intolleranze/app/modulo";

// Il badge si vede appena è caricato nel profilo: nessun interruttore e nessun orario.
let badgeCaricato = false, haFronte = false, staff = false, erroreCaricamento = "";
/** Solo per chi organizza: perché il badge non si vede (nel riquadro d'attesa), così si capisce subito cosa manca. */
const motivo = (): string => {
  if (!haFronte) return "nel tuo profilo non risulta nessun badge caricato";
  if (!badgeCaricato) return `il badge risulta caricato ma il file non si riesce a scaricare${erroreCaricamento ? ` (${erroreCaricamento})` : ""}`;
  return "";
};
const applicaBadge = () => {
  const bb = C().querySelector<HTMLElement>(".badge-box"), vuoto = C().querySelector<HTMLElement>(".badge-vuoto");
  if (!bb || !vuoto) return;
  const aperto = badgeCaricato;
  bb.hidden = !aperto; vuoto.hidden = aperto;
  let nota = vuoto.querySelector<HTMLElement>(".badge-motivo");
  if (staff && !aperto) { if (!nota) { nota = document.createElement("small"); nota.className = "badge-motivo"; nota.style.cssText = "display:block;margin-top:8px;opacity:.75"; vuoto.appendChild(nota); } nota.textContent = `Solo per chi organizza: ${motivo()}.`; }
  else nota?.remove();
  if (!aperto) C().querySelector(".badge")?.setAttribute("aria-pressed", "false");
};

export const caricaBadge = async (p: Record<string, any>, gruppo: string) => {
  // intolleranze per prime (i ticket dei pasti sono cartacei, consegnati a mano): non devono aspettare il download del badge,
  // che con rete lenta (o getBlob bloccato su qualche telefono) può durare a lungo e le lasciava vuote
  const ib = campo("intolleranze");
  const intolleranze: string[] = p.intolleranze ?? [];
  if (ib) {
    ib.innerHTML = intolleranze.length ? "" : coppia({ it: "Nessuna", en: "None" });
    const nome = etichettaIntolleranza;
    if (intolleranze.length > 0) {   // sempre un elenco puntato (anche con una sola voce)
      ib.textContent = "";
      const ul = document.createElement("ul"); ul.className = "intoll-elenco";
      for (const i of intolleranze) { const li = document.createElement("li"); li.textContent = nome(i); ul.append(li); }
      ib.append(ul);
    }
  }

  // badge
  const bb = C().querySelector<HTMLElement>(".badge-box");
  haFronte = !!p.badge?.fronte;
  void auth.currentUser?.getIdTokenResult().then(({ claims }) => { staff = ["comunicazione", "organizzatore", "dev"].some((r) => claims[r] === true); applicaBadge(); });
  erroreCaricamento = "";
  if (p.badge?.fronte && bb) {
    try {
      const f = C().querySelector<HTMLImageElement>(".badge-f")!, r = C().querySelector<HTMLImageElement>(".badge-r")!;
      f.src = await fileProtetto(p.badge.fronte, "badge-v1", (u) => (f.src = u), true);
      // retro personalizzato per ogni iscritto; quello comune resta solo come ripiego se manca il file personale
      const retroComune = gruppo === "oc" ? "badge/retro-rosso.webp" : gruppo === "partecipante" ? "badge/retro-blu.webp" : undefined;
      if (p.badge.retro) r.src = await fileProtetto(p.badge.retro, "badge-v1", (u) => (r.src = u), true);
      else if (retroComune) r.src = await fileProtetto(retroComune, "badge-v1", (u) => (r.src = u), true).catch(() => "");
      badgeCaricato = true;
    } catch (e) {
      badgeCaricato = false;
      const err = e as { code?: string; message?: string };
      erroreCaricamento = err?.code || err?.message || "";
    }
  } else badgeCaricato = false;
  applicaBadge();
};
