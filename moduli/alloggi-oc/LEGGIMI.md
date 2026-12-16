# Modulo Alloggi OC

Sezione dell'area: contenuto in app/Sezione.astro. Si accende con acceso: true in edizione/moduli.yaml.

Cosa c'è nel modulo:

- `functions/alloggiCeneOc.ts`: legge il foglio «Alloggi e cene OC Staff» e abbina le persone. Solo librerie,
  nessuna Function (nel manifesto `functions: {}`).
- `functions/drive/alloggiOc.ts`: la fonte per drive-sync, che scrive i campi `ocNotti`, `ocOspiti` e `ocCene`
  nei profili. Si aggancia solo se drive-sync è acceso (moduli/drive-sync/LEGGIMI.md).
- `test/`: i test della libreria (`functions/`) e della fonte (`drive/`).

Il comando da terminale `npx tsx strumenti/importa-alloggi-oc.ts` (piano B) carica questo codice dalla cartella
generata: serve il modulo acceso e `npm run genera`.
