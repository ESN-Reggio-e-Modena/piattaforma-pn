# Modulo Turni OC

I turni di OC e Staff: la sezione dell'area (app/Sezione.astro), il pannello «Turni» per l'organizzatore e
tutto ciò che li legge e li scrive. Si accende con acceso: true in edizione/moduli.yaml.

Cosa c'è nel modulo:

- `functions/turni.ts`, `turniBibbia.ts`, `turniAltriFogli.ts`, `turniImport.ts`: dalla «Bibbia» (Excel) ai turni
  da scrivere in `turni/{id}`. Logica pura, senza Firebase.
- `functions/turniGestione.ts`: la callable del pannello (elenco dei turni, sola lettura).
- `functions/drive/turni.ts`: la fonte per drive-sync (si aggancia solo se drive-sync è acceso, vedi
  moduli/drive-sync/LEGGIMI.md).
- `regole/firestore.rules`: i turni li leggono il gruppo oc e l'organizzatore; nessun client li scrive.
- `test/`: i test delle funzioni, della fonte Drive e delle regole.

Il comando da terminale `npm run … importa-turni` (piano B della sincronizzazione) carica questo codice dalla
cartella generata: serve il modulo acceso e `npm run genera`.
