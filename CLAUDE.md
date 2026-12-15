# Piattaforma PN — modello modulare

Modello della piattaforma per una Piattaforma Nazionale ESN: sito pubblico, area riservata,
Functions, regole Firestore e un generatore che compone tutto dai moduli accesi.

## Da leggere prima di lavorare

- `README.md` — installazione, comandi e struttura.
- `docs/NUOVA-EDIZIONE.md` — come partire con una nuova edizione.
- `docs/GUIDA-LAVORO.md` — il flusso di lavoro passo passo.

## Regole

- **`generato/` non si modifica a mano**: lo riscrive `npm run genera`.
- I moduli vivono in `moduli/<id>/`; l'edizione in `edizione/`; il nucleo resta in `app/`, `functions/` e `firebase/`.
- L'esempio 2026 sta nei moduli `esempio-2026`, spenti per impostazione predefinita.
- Nessun dato personale e nessun segreto in repo. Non usare `--no-verify`.
- Codice, commenti, messaggi di errore e messaggi di commit in **italiano**.

## Comandi

```
npm install            # dipendenze e hook di Git
npm run valida         # validatore dei contenuti
npm run tipi           # controllo dei tipi
npm test               # test completi (emulatori Firebase, serve Java 21)
npm run build          # costruisce il sito
npm run genera         # ricompone generato/ dai moduli accesi
```
