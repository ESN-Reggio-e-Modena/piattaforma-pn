# Piattaforma PN — modello modulare

Modello della piattaforma per una Piattaforma Nazionale ESN: sito pubblico, area riservata,
Functions, regole Firestore e un generatore che compone tutto dai moduli accesi.

## Da leggere prima di lavorare

- `README.md` — installazione, comandi e struttura.
- `docs/NUOVA-EDIZIONE.md` — come partire con una nuova edizione.
- `docs/GUIDA-LAVORO.md` — il flusso di lavoro passo passo.

## Mappa dei file

- `edizione/` — **tutta** la configurazione dell'edizione (spiegata in `edizione/LEGGIMI.md`); `edizioni/esempio-2026/` è solo un esempio.
- `comunicazione/` — testi (`contenuti/`), colori e font (`tema/`), immagini e loghi (`immagini/`).
- `app/` sito Astro; `functions/` Functions; `firebase/` regole e test; `moduli/<id>/` moduli; `strumenti/` comandi da terminale (tutti rispondono a `--help`).
- Design: segue il design system ESN (`~/ESN/design-system`, skill `esn-design-system`): colori ESN in `comunicazione/tema/colori.yaml`, font Lato, logo ESN nel piè di pagina, aree toccabili ≥ 44 px, contrasti AA (li controlla `app/test/design.test.ts`).

## Regole

- **`generato/` non si modifica a mano**: lo riscrive `npm run genera`.
- I moduli vivono in `moduli/<id>/`; l'edizione in `edizione/`; il nucleo resta in `app/`, `functions/` e `firebase/`.
- L'esempio 2026 sta nei moduli `esempio-2026`, spenti per impostazione predefinita.
- Nessun dato personale e nessun segreto in repo. Non usare `--no-verify`.
- Codice, commenti, messaggi di errore e messaggi di commit in **italiano**.
- Mai chiavi, `.env`, Excel degli iscritti, badge, log di emulatori o percorsi personali (`/Users/...`) in repo.
- Niente valori dell'edizione nel codice: vanno in `edizione/`. Ogni nuovo comando in `strumenti/` deve avere in cima un commento con scopo e uso e importare `./lib/aiuto.mjs` (per `--help`).
- Chiedi conferma prima di `git push`, di qualunque deploy e di comandi che scrivono su Firebase (`--progetto prod`).

## Come spiegare le modifiche

Chi ti legge di solito non è un programmatore: usa italiano semplice, spiega **che cosa** è cambiato e **come verificarlo**
(per esempio «apri il sito con `npm run dev` e guarda la testata»), spiega ogni sigla la prima volta.
Prima di dire «fatto» lancia i controlli e riporta l'esito vero.

## Comandi

```
npm install            # dipendenze e hook di Git
npm run valida         # validatore dei contenuti
npm run tipi           # controllo dei tipi
npm test               # test completi (emulatori Firebase, serve Java 21)
npm run test:moduli    # Functions e regole con TUTTI i moduli accesi (la CI lo esegue; poi rilancia npm run genera)
npm run build          # costruisce il sito
npm run genera         # ricompone generato/ dai moduli accesi
```
