# Modulo Turni OC

I turni di OC e Staff: la sezione dell'area (app/Sezione.astro), il pannello «Turni» per l'organizzatore e
tutto ciò che li legge e li scrive. Si accende con acceso: true in edizione/moduli.yaml.

Cosa c'è nel modulo:

- `functions/turni.ts`, `turniBibbia.ts`, `turniAltriFogli.ts`, `turniImport.ts`: dalla «Bibbia» (Excel) ai turni
  da scrivere in `turni/{id}`. Logica pura, senza Firebase.
- `functions/turniGestione.ts`: la callable del pannello (elenco dei turni, sola lettura).
- `functions/drive/turni.ts`: la fonte per drive-sync (si aggancia solo se drive-sync è acceso, vedi
  moduli/drive-sync/LEGGIMI.md).
- `app/`: il client. `Sezione.astro` è la sezione dell'area; `turniLive.ts` disegna i miei turni (elenco e calendario, in
  tempo reale) e `turniAdmin.ts` è la scheda del pannello; `turni.ts` è la logica pura (raggruppare, calendario, stato).
  `modulo.ts` li aggancia a area/moduli.ts (`avviaTurniLive`, `avviaTurniAdmin`) e li carica solo quando servono.
  Restano nel nucleo la scheda «Turni» in admin.astro (accesa da `moduloAcceso("turni")`) e gli stili `.turni-*`/`.cal-*`
  in area.css, perché i moduli non hanno ancora un posto per gli stili.
- `regole/firestore.rules`: i turni li leggono il gruppo oc e l'organizzatore; nessun client li scrive.
- `test/`: i test delle funzioni, della fonte Drive e delle regole.

Il comando da terminale `npx tsx strumenti/importa-turni.ts` (piano B della sincronizzazione) carica questo codice dalla
cartella generata: serve il modulo acceso e `npm run genera`.
