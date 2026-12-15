// Valori di Flappy Canary: UNICA fonte per il gioco (nel browser) e per il server (controllo dei punteggi).
// Per cambiare quanto è difficile o veloce il gioco si cambia solo qui: gioco.js li riceve da `FC.config` (app/src/scripts/gioco.ts)
// e il controllo anti-barare del server (flappyFisica.ts) li usa direttamente, quindi non possono più divergere.
// File puro: niente import, niente Firebase, niente DOM. Lo importano sia functions/ sia app/.

/** Fisica del canarino e delle colonne. Le unità sono i «pixel del gioco» (la tela è 180 x 320) e i fotogrammi a 60 al secondo. */
export const FISICA = {
  /** accelerazione verso il basso a ogni fotogramma */
  gravita: 0.26,
  /** velocità verticale subito dopo un tocco (negativa = verso l'alto) */
  salto: -4.4,
  /** velocità massima di caduta */
  velocitaCadutaMax: 6.6,
  /** distanza orizzontale tra due colonne */
  spaziatura: 198,
  /** fotogrammi al secondo della simulazione */
  fps: 60,
  /** velocità di scorrimento a inizio partita */
  velocitaIniziale: 1.25,
  /** velocità di scorrimento massima */
  velocitaMax: 1.65,
  /** quanto cresce la velocità a ogni colonna superata */
  incrementoVelocita: 0.012,
} as const;

/** Colonne del tour completo di Modena (45 luoghi). */
export const TOUR_COLONNE = 300;

/** Il server accetta punteggi un po' più rapidi del limite teorico: tolleranza sulla spaziatura, in pixel. */
export const TOLLERANZA_SPAZIATURA = 8;

/** Le sessioni della IV PN: durante queste il gioco si ferma. [giorno di dicembre 2026, ora di inizio, ora di fine], orario di Modena. */
export const SESSIONI_PN: readonly [giorno: number, da: string, a: string][] = [
  // dalle sessioni della PN; gli stop si possono modificare dal pannello
  [11, "10:30", "16:18"], [11, "16:43", "19:50"],
  [12, "08:00", "10:30"], [12, "10:50", "12:42"], [12, "14:03", "16:45"], [12, "17:06", "19:23"],
  [13, "08:00", "10:57"], [13, "11:17", "16:45"],
];
