// La regola «meno della metà» della sincronizzazione automatica da Drive (e degli import a mano, R8). Logica pura.

/** Controllo di sicurezza della sincronizzazione automatica (drive-sync), che scrive senza che nessuno guardi l'anteprima:
 *  come R8 per gli import a mano, se il file nuovo ha meno della metà dei dati attuali (una scheda svuotata, la colonna dei nomi
 *  spostata…) non si scrive. Restituisce il motivo, che il pannello mostra con «Aggiorna comunque»; null se si può procedere.
 *  attuali = turni o profili con dati ora nel database · nuovi = quelli letti dal file. Il primo giro (attuali 0) non blocca. */
export const motivoBloccoAuto = (o: { attuali: number; nuovi: number }): string | null =>
  o.attuali > 0 && o.nuovi < o.attuali / 2
    ? `Il file ha meno della metà dei dati attuali (${o.nuovi} contro ${o.attuali}): controlla che non manchi una scheda o una colonna.`
    : null;
