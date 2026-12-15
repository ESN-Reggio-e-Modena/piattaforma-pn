// Fisica di Flappy Canary come funzioni pure (niente DOM, canvas, Firebase, orologio o casualità).
// Le usano il gioco nel browser (tramite FC.fisica, vedi app/src/scripts/gioco.ts) e il server per validare i punteggi:
// così la regola «quanto si va veloci» esiste una volta sola. I valori stanno in flappyConfig.ts.
import { FISICA, TOLLERANZA_SPAZIATURA } from "./flappyConfig.js";

/** Velocità di scorrimento dopo aver superato `colonne` colonne: cresce un poco a ogni colonna fino al massimo. */
export const velocita = (colonne: number): number =>
  Math.min(FISICA.velocitaMax, FISICA.velocitaIniziale + colonne * FISICA.incrementoVelocita);

/** Velocità verticale dopo un fotogramma di caduta: la gravità accelera il canarino fino al limite di caduta. */
export const cadutaVerticale = (vy: number): number => Math.min(vy + FISICA.gravita, FISICA.velocitaCadutaMax);

/** Secondi minimi per superare `colonne` colonne alla velocità massima, con la tolleranza sulla spaziatura. */
export const tempoMinimoCorsa = (colonne: number): number =>
  colonne <= 1 ? 0 : ((colonne - 1) * (FISICA.spaziatura - TOLLERANZA_SPAZIATURA)) / (FISICA.velocitaMax * FISICA.fps);
