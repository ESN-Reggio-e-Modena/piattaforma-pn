// Il client del modulo turni: l'area (liveArea.ts) e il pannello (admin.ts) lo chiamano da area/moduli.ts.
// Il codice si carica solo quando serve (turni dell'OC nell'area, scheda del pannello): chi non ne ha bisogno non lo scarica.
import type { Fs } from "../../../app/src/scripts/area/liveArea";

let corsa = 0;   // conta le chiamate: se l'area riparte mentre il codice si scarica, vale solo l'ultima (niente ascolti doppi)

export const avviaTurniLive = (fs: Fs, uid: string): void => {
  const n = ++corsa;
  import("./turniLive.js")
    .then((m) => { if (n === corsa) m.avviaTurniLive(fs, uid); })
    .catch((e) => console.warn("turni: non riesco a caricare l'elenco", e));
};

export const avviaTurniAdmin = (radice: HTMLElement): void => {
  import("./turniAdmin.js")
    .then((m) => m.avviaTurniAdmin(radice))
    .catch(() => { radice.textContent = "Non riesco a caricare la scheda: ricarica la pagina."; });
};
