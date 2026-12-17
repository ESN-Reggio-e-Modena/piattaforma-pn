<p align="center"><img src="docs/assets/esn-logo.svg" alt="ESN" width="120"></p>

# Piattaforma PN — modello modulare

Il modello del sito e dell'app di una **Piattaforma Nazionale (PN)** ESN: sito pubblico, area riservata per
partecipanti e organizzatori (OC, l'Organising Committee), pannello `/admin`, Functions e regole del database.
Serve a chi organizza una PN (Board, OC, gruppo informatico) e vuole partire da una base pronta invece che da zero.

Il profilo predefinito è **neutro**: cambi i valori in `edizione/`, i testi in `comunicazione/` e accendi solo i
moduli che ti servono. Un generatore compone tutto da quello che hai scelto.

## Cosa serve

- **Node 22** o più recente (`node -v`; la versione consigliata è in `.nvmrc`).
- **Java 21**, solo per i test completi e per `npm run dev` (servono agli emulatori Firebase).
- **Firebase CLI**: `npm install -g firebase-tools`.
- **Git** e un account GitHub (per salvare e condividere il lavoro).
- Per pubblicare un'edizione vera: un **progetto Firebase** tuo (vedi [docs/NUOVA-EDIZIONE.md](docs/NUOVA-EDIZIONE.md)).
  Nessuna chiave o password va nella repo.

## Primo avvio

```bash
npm install                      # dipendenze e controlli automatici di Git
npm --prefix functions install
npm --prefix firebase/test install
npm run valida                   # i testi e le immagini sono a posto?
npm run build                    # costruisce il sito in app/dist
npm run dev                      # sito + emulatori Firebase (dati finti; l'indirizzo compare nel terminale)
```

Con `npm run dev` acceso, in un altro terminale puoi creare gli account di prova con
`npx tsx strumenti/semina-emulatore.ts`.

Se lavori con un agente (Claude Code, Codex…) o riprendi il progetto dopo mesi: [AGENTS.md](AGENTS.md) ha i comandi, la mappa dei moduli e le procedure per aggiungere un modulo e un test; [docs/audit.md](docs/audit.md) dice cosa è verificato e cosa resta aperto.

## Dove si cambia cosa

| Voglio cambiare… | File o cartella |
| --- | --- |
| Nome, sigla, città, date, fuso, dominio, email dell'edizione | `edizione/edizione.yaml` |
| Progetto Firebase e bucket | `edizione/firebase.yaml` |
| Quali moduli sono accesi (rooming, trasporti, check-in…) | `edizione/moduli.yaml` |
| Gruppi di persone e categorie dell'Excel iscritti | `edizione/gruppi.yaml`, `edizione/import.yaml` |
| Sezioni dell'area, link ai documenti, ruoli del pannello | `edizione/registro.yaml` |
| Blocchi del sito pubblico | `edizione/sito.yaml` |
| Testi del sito e dell'area (italiano e inglese) | `comunicazione/contenuti/*.yaml` |
| Programma dei giorni | `comunicazione/contenuti/programma.yaml` |
| Colori, font, logo ESN, immagini | `comunicazione/tema/`, `comunicazione/immagini/` |
| Informativa privacy | `app/public/informativa-privacy.pdf` e `versioneInformativa` in `comunicazione/contenuti/accesso.yaml` |
| Un modulo (testi, regole, funzioni) | `moduli/<nome>/` |

Tutta la configurazione dell'edizione è in `edizione/` ed è spiegata file per file in
[edizione/LEGGIMI.md](edizione/LEGGIMI.md). Il codice non contiene valori dell'edizione.

## Modificarlo con Claude

Apri la cartella con Claude Code e scrivi in italiano normale. Alcuni esempi da incollare:

- «Cambia nome, città e date della PN con questi valori: …»
- «Accendi il modulo trasporti e spegni quello del rooming.»
- «Aggiungi al programma del sabato una pausa caffè alle 11:00.»
- «Metti i colori della mia sezione nel tema del sito, mantenendo i colori ESN.»
- «Controlla che sia tutto a posto» (lancia i controlli e ti dice il risultato).

**Non fargli toccare**: la cartella `generato/` (si riscrive da sola), `firebase/*.rules` e `functions/` senza
test, `.githooks/` e `.github/` (i controlli automatici), e mai file con chiavi, Excel degli iscritti, badge o
dati personali. Il flusso guidato per salvare e pubblicare è in [docs/GUIDA-LAVORO.md](docs/GUIDA-LAVORO.md).

## Configurazione

- **Valori dell'edizione**: solo in `edizione/` (vedi sopra).
- **Sito in produzione**: variabili d'ambiente `PUBLIC_AMBIENTE=prod` e `PUBLIC_FIREBASE_API_KEY`,
  `PUBLIC_FIREBASE_AUTH_DOMAIN`, `PUBLIC_FIREBASE_PROJECT_ID`, `PUBLIC_FIREBASE_STORAGE_BUCKET`,
  `PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `PUBLIC_FIREBASE_APP_ID` (sono chiavi pubbliche del web, lette da
  `app/src/lib/config.ts`).
- **Script da terminale** (`strumenti/`): usano il progetto di `edizione/firebase.yaml` e il login
  `gcloud auth application-default login`; mai file di chiavi.
- **Design**: segue il design system ESN (`~/ESN/design-system`): colori ESN, font Lato, logo ESN nel piè di
  pagina, aree toccabili di almeno 44 px.

## Deploy

Questa repo **non pubblica nulla** e non contiene chiavi di servizio. Per mettere online un'edizione segui
la sezione «Firebase e pubblicazione» di [docs/NUOVA-EDIZIONE.md](docs/NUOVA-EDIZIONE.md): la pubblicazione si
configura nella repo della tua edizione.

## Test

```bash
npm run valida      # testi, email, link e immagini dei contenuti
npm run tipi        # controllo dei tipi
npm run test:veloci # test senza emulatori
npm test            # test completi (emulatori Firebase, Java 21)
npm run test:moduli # come npm test per le Functions e le regole, ma con TUTTI i moduli accesi (lo fa anche la CI)
npm run build       # sito statico in app/dist
npm run matrice     # prova i moduli accesi e spenti
npm run nuova-edizione      # procedura guidata: scrive edizione/ e .firebaserc
npm run nuovo-modulo       # crea lo scheletro di un modulo (sezione dell'area, testi IT/EN)
npm run controlla-edizione  # residui di un'altra edizione (valori d'esempio, nomi e link del 2026)
```

## Flusso di lavoro

```bash
npm run stato               # dove sei e cosa fare adesso
npm run nuovo -- "task"     # ramo di lavoro nuovo
npm run controlla           # controlli completi
npm run salva -- "msg"      # controlla e salva
npm run pubblica            # manda su GitHub
npm run aggiorna            # aggiorna il ramo da main
```

## Script

Ogni comando di `strumenti/` risponde a `--help` e dice a cosa serve e come si usa.

| Comando | A cosa serve |
| --- | --- |
| `npm run genera` | ricompone `generato/` da `edizione/` e dai moduli accesi |
| `npm run moduli` | elenca i moduli accesi, spenti o in attesa di dipendenze |
| `npm run nuova-edizione` | procedura guidata: fa le domande in italiano e scrive `edizione/edizione.yaml`, `edizione/firebase.yaml` e `.firebaserc` |
| `npx tsx strumenti/importa-iscritti.ts --progetto prod --file lista.xlsx` | importa gli iscritti (prima solo anteprima, poi `--conferma`) |
| `npx tsx strumenti/aggiungi-iscritti.ts …` | aggiunge persone senza togliere nessuno |
| `npx tsx strumenti/converti-riassunto.ts …` | prepara la lista unica per l'import dal «Riassunto iscrizioni» |
| `npx tsx strumenti/importa-rooming.ts …`, `importa-alloggi-oc.ts`, `importa-colazioni.ts`, `importa-turni.ts`, `aggiorna-pack-fee.ts`, `importa-consensi.ts` | caricano nel database i fogli del rispettivo gruppo di lavoro (`importa-turni` e `importa-alloggi-oc` usano il codice del loro modulo: serve il modulo acceso e `npm run genera`) |
| `npx tsx strumenti/carica-badge.ts …` | carica i badge (cartella fuori dalla repo) |
| `npx tsx strumenti/ruoli.ts …`, `primo-dev.ts`, `verifica-accessi.ts` | ruoli del pannello e controllo degli accessi |
| `npx tsx strumenti/semina-emulatore.ts` | dati finti per provare tutto in locale |
| `npm run stato`, `nuovo`, `controlla`, `salva`, `pubblica`, `aggiorna` | flusso guidato di lavoro (sopra; vedi [docs/GUIDA-LAVORO.md](docs/GUIDA-LAVORO.md)) |

Gli script che scrivono nel database vogliono sempre `--progetto prod` (per ricordare che si toccano dati
veri) e, senza `--conferma`, mostrano solo un'anteprima. I file con dati personali restano **fuori** dalla repo.

## Problemi comuni

| Problema | Cosa fare |
| --- | --- |
| «Unable to locate a Java Runtime» | Installa Java 21 e aggiungilo al percorso (macOS: `brew install openjdk@21`, poi `export PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH`) |
| «Port … is not open» o porta occupata | C'è un altro emulatore acceso: chiudilo e riprova |
| Manca `generato/` o errori strani dopo aver cambiato `edizione/` | `npm run genera` |
| `npm run valida` segnala un errore | Il messaggio dice file e riga: correggi il testo, oppure incollalo a Claude |
| I controlli di Git non partono | `npm run configura` (una volta per computer) |

## Struttura

- `app/` — sito Astro, area, pannello, script del client.
- `functions/` — Cloud Functions del nucleo.
- `moduli/<id>/` — un modulo per cartella, con manifesto, componente, Functions, regole e test.
- `edizione/` — profilo attivo (di partenza è quello neutro).
- `edizioni/esempio-2026/` — edizione di esempio 2026, da riattivare solo se serve.
- `comunicazione/` — testi, immagini, tema (colori e font).
- `strumenti/` — generatore, validatore, import e controlli.
- `docs/` — guide ([NUOVA-EDIZIONE](docs/NUOVA-EDIZIONE.md), [GUIDA-LAVORO](docs/GUIDA-LAVORO.md)) e
  [progettazione](docs/progettazione/LEGGIMI.md) per chi mantiene il modello.

## Avvertenze

- Non ci sono dati personali, telefoni o foto di persone.
- Le immagini in `app/public/assets/` non sono incluse: vengono copiate da `comunicazione/immagini/` con `strumenti/copia-asset.mjs` (lo fa da solo `npm run build`).
- Prima di usare Firebase in produzione crea un progetto tuo e cambia `edizione/firebase.yaml`.
- Il codice è distribuito con licenza MIT ([LICENSE](LICENSE)). Testi, immagini, font, audio e contenuti di esempio non sono coperti dalla licenza MIT: vedi [LICENZE-CONTENUTI.md](LICENZE-CONTENUTI.md) e verifica i crediti prima di una pubblicazione reale. I loghi e i marchi ESN appartengono ai rispettivi titolari.
- L'informativa privacy in `app/public/informativa-privacy.pdf` è un modello da sostituire con quella approvata dalla tua associazione prima di usare la piattaforma con persone reali.
- Contribuire e segnalare problemi di sicurezza: [CONTRIBUTING.md](CONTRIBUTING.md) e [SECURITY.md](SECURITY.md).
