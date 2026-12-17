# AGENTS.md — guida per chi lavora sul progetto (agenti e persone)

Piattaforma PN: modello modulare del sito e dell'app di una Piattaforma Nazionale ESN (sito Astro statico, area riservata,
pannello `/admin`, Functions, regole Firestore e Storage). Le regole di lavoro, il tono e le cose da non fare stanno in
`CLAUDE.md`; l'installazione e il primo avvio in `README.md`; il flusso passo passo in `docs/GUIDA-LAVORO.md`;
lo stato di prontezza e i rilievi aperti in `docs/audit.md`. Questo file dà comandi, mappa e procedure.

## Comandi

Prima volta: `npm install`, poi `npm --prefix functions install` e `npm --prefix firebase/test install` (non sono workspace).
Node 22 (`.nvmrc`). Per emulatori e test completi serve **Java 21**: su macOS con Homebrew premetti `PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH` (altrove basta che `java -version` dica 21).
Tutti i comandi escono con 0 se va bene.

```
npm run genera          # ricompone generato/ dai moduli accesi in edizione/moduli.yaml (generato/ non si modifica a mano)
npm run valida          # testi, immagini e link di comunicazione/
npm run tipi            # tipi TypeScript di functions, app e strumenti
npm run build           # costruisce il sito in app/dist (riproducibile: stesso hash da un clone pulito)
npm run test:veloci     # test senza emulatori (qualche secondo)
npm test                # test completi con gli emulatori Firebase
npm run test:moduli     # Functions e regole con TUTTI i moduli accesi; poi rilancia npm run genera
npm run a11y            # accessibilità (axe-core) e responsive a 360, 768 e 1280 px, con emulatori e Chromium headless già in cache (se manca esce con 2 e indica come installarlo: è un download, chiedi prima)
npm run matrice         # prova ogni modulo acceso e spento
npm run dev             # sito + emulatori (dati finti; account con npx tsx strumenti/semina-emulatore.ts)
```

**Lint: non c'è** (ESLint non è installato, scelta dichiarata). I controlli statici sono `npm run tipi` e `npm run valida`.
**Copertura**: `firebase emulators:exec --project demo-pn --only auth,firestore,storage "npm --prefix generato/functions test -- --coverage; npm --workspace strumenti test -- --coverage; npm --workspace app test -- --coverage"` (dopo `npm run genera`).
Prima di dire «fatto» lancia almeno `npm run tipi`, `npm run valida` e `npm test`.

Flusso per chi non programma: `npm run stato`, `npm run nuovo`, `npm run controlla`, `npm run salva`, `npm run pubblica`, `npm run aggiorna`.
Nuova edizione: `npm run nuova-edizione`; residui di un'edizione vecchia: `npm run controlla-edizione`; moduli accesi: `npm run moduli`.

## Mappa dei moduli

Nucleo: `app/` (sito Astro, area riservata in `app/src/scripts/area/`, stili in `app/src/styles/`), `functions/` (Functions e
logica in `functions/src/lib/`), `firebase/` (regole `firebase/firestore.rules`, `firebase/storage.rules` e test in `firebase/test/`),
`edizione/` (tutti i valori dell'edizione), `comunicazione/` (testi YAML IT/EN, tema, immagini), `strumenti/` (comandi da terminale e
generatore in `strumenti/genera/`), `docs/`.
Ogni modulo è una cartella `moduli/<id>/` con `modulo.yaml` (sezione dell'area, Functions, regole, collezioni, testi, interruttori).
Categoria `generico` = modulo del modello, valido per qualunque edizione; `esempio-2026` = lì come esempio. Un modulo è acceso solo se compare in `edizione/moduli.yaml` (nel profilo neutro sono accesi 9 moduli: `badge`, `lettera` e `sconti` sono `generico` ma spenti).

| Modulo | Categoria | Cosa fa |
| --- | --- | --- |
| `badge` | generico | badge personale con fronte, retro e intolleranze |
| `checkin` | generico | dove e quando fare il check-in |
| `codice` | generico | codice di condotta |
| `contatti` | generico | email dell'edizione per scrivere agli organizzatori |
| `conto` | generico | timer dell'area con le date dell'edizione |
| `intolleranze` | generico | intolleranze e diete |
| `lettera` | generico | lettera del Comitato Organizzatore |
| `rooming` | generico | hotel, camera e compagni di stanza |
| `sconti` | generico | sconti hotel per le Fee Feste |
| `sigle` | generico | tabella delle sigle ESN con ricerca |
| `survival` | generico | guide in italiano e in inglese |
| `trasporti` | generico | come arrivare e muoversi |
| `alloggi-oc` | esempio-2026 | alloggi dello staff |
| `drive-sync` | esempio-2026 | legge da Drive i fogli dichiarati dagli altri moduli |
| `flappy` | esempio-2026 | il gioco della PN |
| `navette` | esempio-2026 | navetta del sabato nel profilo |
| `pack-fee` | esempio-2026 | serate comprese nel pack delle Fee Feste |
| `post` | esempio-2026 | city tour e apericena della domenica |
| `pranzo` | esempio-2026 | pranzo di sabato |
| `pre` | esempio-2026 | festa prima della PN |
| `prova` | esempio-2026 | modulo finto per provare il generatore (esempio completo di tutti i campi) |
| `social` | esempio-2026 | serate del Social Programme |
| `social-fee` | esempio-2026 | serate per le Fee Feste |
| `turni` | esempio-2026 | turni dello staff |
| `volontariato` | esempio-2026 | contenuto locale dell'edizione 2026 |

## Convenzioni

- Codice, commenti, messaggi di errore e commit in **italiano**; ogni errore mostrato a una persona dice cosa è successo e cosa fare.
- Nessun valore dell'edizione nel codice: va in `edizione/` (spiegato in `edizione/LEGGIMI.md`). Testi in `comunicazione/contenuti/`, sempre IT e EN.
- Nessun dato personale e nessun segreto in repo; mai `--no-verify`. `.env.example` elenca le variabili (nessun valore segreto).
- Sicurezza nelle regole, non nel client: ogni nuova collezione nasce chiusa in `firebase/firestore.rules` (o nel `modulo.yaml`) con un test in `firebase/test/`.
- Ogni comando in `strumenti/` ha in cima un commento con scopo e uso e importa `./lib/aiuto.mjs` subito dopo (risponde a `--help`); lo verifica `strumenti/test/aiuto.test.ts`.
- Una sola logica per le date: `app/src/lib/date.ts` e `functions/src/lib/date.ts` sono la stessa cosa in due copie, tenute uguali da `strumenti/test/paritaDate.test.ts`.
- Design ESN: colori in `comunicazione/tema/colori.yaml`, contrasti AA e aree toccabili ≥ 44 px controllati da `app/test/design.test.ts`; non disattivare una regola di `npm run a11y` per avere il verde.
- Piccole modifiche reversibili; un test che non fallisce prima della correzione non prova nulla.

## Aggiungere un modulo

1. `npm run nuovo-modulo -- "Mensa sociale" --accendi` crea la cartella del modulo (qui `moduli/<id>/` con id `mensa-sociale`: `modulo.yaml`, `testi.yaml`, la sezione `Sezione.astro` e `LEGGIMI.md`) e lo accende in `edizione/moduli.yaml`.
2. Completa `moduli/<id>/modulo.yaml`: i campi possibili sono tutti in `moduli/prova/modulo.yaml`, spiegati in `docs/progettazione/progetto.md`.
3. `npm run genera`: ricompone `generato/` (sezione dell'area, Functions, regole, indici, testi).
4. Scrivi i test nel modulo, in `moduli/<id>/test/functions/` e `moduli/<id>/test/regole/` (modello: `moduli/prova/test/`), prima il test e poi il codice. Attenzione: i test in `test/functions/` vengono copiati solo se il modulo dichiara `functions` in `modulo.yaml`; in `test/regole/` ogni modulo conta come un solo file di test (se ne scrivi due, ne resta uno senza avviso).
5. Verifica: `npm run valida`, `npm run tipi`, `npm run test:moduli`, `npm run matrice` (il modulo deve funzionare acceso e spento), poi `npm test`.
6. Per togliere un modulo: mettilo `acceso: false` in `edizione/moduli.yaml`, oppure cancella la cartella.

## Aggiungere un test

- **Dove**: logica del sito in `app/test/` (esempio: `app/test/errori.test.ts`); Functions in `functions/test/`; regole Firestore e Storage in `firebase/test/`;
  comandi e documentazione in `strumenti/test/` (esempio: `strumenti/test/documentazione.test.ts`); Functions e regole di un modulo in `moduli/<id>/test/`; codice del sito di un modulo in `app/test/` (esempio: `app/test/biglietto.test.ts`).
  Il nome finisce con `.test.ts` e usa Vitest (`describe`, `it`, `expect`).
- **Come si lancia un solo file**: `npm --workspace app test -- test/errori.test.ts` (idem `--workspace strumenti`); per le Functions dopo `npm run genera`: `npm --prefix generato/functions test -- test/uid.test.ts`.
  I test che toccano Firestore, Auth o Storage vanno lanciati dentro `firebase emulators:exec --project demo-pn --only auth,firestore,storage "<comando>"` (lo fa `npm test`).
- **Regola**: per una correzione scrivi prima il test, guardalo fallire per il motivo giusto, poi correggi e guardalo passare; poi `npm test` intero.
