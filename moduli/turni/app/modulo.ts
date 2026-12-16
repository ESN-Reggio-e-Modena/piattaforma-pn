// Il client del modulo turni: l'area (liveArea.ts) e il pannello (admin.ts) lo chiamano da area/moduli.ts.
// Il codice si carica solo quando serve (turni dell'OC nell'area, scheda del pannello): chi non ne ha bisogno non lo scarica.
import type { Fs } from "../../../app/src/scripts/area/liveArea";

export const avviaTurniLive = (fs: Fs, uid: string): void => { void import("./turniLive.js").then((m) => m.avviaTurniLive(fs, uid)); };
export const avviaTurniAdmin = (radice: HTMLElement): void => { void import("./turniAdmin.js").then((m) => m.avviaTurniAdmin(radice)); };
