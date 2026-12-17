# Audit di prontezza per il riuso in produzione

Ramo `riuso-produzione`, su `main` al commit `23f0ff7`. Cosa è stato eseguito: comandi di `AGENTS.md` su macchina con Node 24 (il progetto dichiara Node 22 in `.nvmrc`: non provato con la 22), Java 21, emulatori Firebase (progetto `demo-pn`) e Chromium headless già in cache. Nessun accesso a Firebase vero.

**Primo punto aperto: ESLint non c'è.** Non è stato aggiunto (scelta dichiarata). Il criterio «lint con codice 0» è non applicabile; come controlli statici valgono `npm run tipi` e `npm run valida`, entrambi a 0.

## Baseline e confronto

Stessi comandi prima e dopo. Copertura misurata con `@vitest/coverage-v8` (aggiunto nel commit `962d0f4`).

| Comando | Prima (`23f0ff7`) | Dopo |
| --- | --- | --- |
| `npm run valida` | 0, 3 s | 0, 1 s |
| `npm run tipi` | 0, 2 s | 0, 1 s |
| `npm run build` | 0, 4 s | 0, 2 s (5 pagine) |
| `npm test` | 0, 55 s, functions 120 + strumenti 192 + app 125 test (più 25 di regole Firestore) | 0, 20 s, functions 120 + strumenti 222 + app 147 test (più 25 di regole Firestore) |
| `npm run test:moduli` | 0, 53 s, 234 + 31 test | 0, 17 s, 234 + 31 test |
| Copertura functions / strumenti / app (statements) | 77,76 % / 90,64 % / 97,27 % | 77,76 % (invariata) / 90,77 % / 97,35 %: nessuna scende (rami degli strumenti 81,38 → 81,50 %; il corpo di `descriviOverflow` gira dentro Chromium e la copertura di Node non lo vede: è escluso con `v8 ignore` e provato da `strumenti/test/a11y.test.ts` solo dove un Chromium è già in cache: su una macchina senza, i 4 test «in un browser vero» si saltano, e così nella CI, che non lo installa) |
| `npm run a11y` | non esisteva; a mano: 6 violazioni serious nel profilo neutro | 0 serious/critical, 0 scorrimenti orizzontali, 5 schermate dichiarate non provate (vedi sotto), codice 0 in 59 s |

## Modularità

Il codice è già diviso in moduli (`moduli/`) e configurato in `edizione/`. Un solo difetto reale: la logica di fuso e giorni era duplicata in due copie senza un test che le tenesse uguali (la sola differenza era `formattaPeriodo`, che il sito aveva in più).

| Gravità | file:riga | Effetto | Stato / evidenza |
| --- | --- | --- | --- |
| Importante | `app/src/lib/date.ts:1`, `functions/src/lib/date.ts:1` | Orari del sito e delle Functions potevano smettere di coincidere senza che nessun test lo notasse | Risolto in `844ca0a`: `strumenti/test/paritaDate.test.ts` (rosso prima, verde dopo) |
| Minore | `app/src/styles/area.css:1` (1226 righe) | Un solo file CSS molto lungo | Aperto, backlog |

## Usabilità

| Gravità | file:riga | Effetto | Stato / evidenza |
| --- | --- | --- | --- |
| Importante | `app/src/scripts/area/avvio.ts:127` | Qualunque errore nel registrare il consenso (anche «account non in lista») diceva «Connessione assente o lenta: riprova» | Risolto in `844ca0a`: `app/test/errori.test.ts` (rosso prima, verde dopo) |
| Minore | `app/src/components/area/Login.astro:51`, `app/src/pages/accesso.astro:33` | Gli errori di accesso sono in `role="status"` `aria-live="polite"`: annunciati, ma non con urgenza | Aperto; `npm run a11y` verifica che il messaggio compaia ed sia annunciato |
| Nessuno | `app/src/scripts/area/stato.ts:10`, `avvio.ts:134` | I `catch` vuoti trovati sono fallback di memoria e cache, non errori nascosti all'utente | Letti uno per uno con `git grep` |

## Accessibilità e responsive

`npm run a11y` prova `/`, `/accesso`, le schermate di accesso di `/area` e `/admin` prima di entrare, `/area` (blu, rosso, giallo), `/admin` e `/gioco` a 360, 768 e 1280 px, con i moduli dell'edizione e con tutti. Dopo le correzioni: 0 violazioni serious o critical e nessun elemento che esce dalla finestra in entrambi i profili. `/gioco` nel profilo neutro è **non provata** (modulo `flappy` spento: la pagina mostra solo «Gioco non disponibile»). Sono dichiarate **non provate** anche il modulo del consenso al primo accesso (gli account di prova lo hanno già dato) e la scelta della password su `/accesso` (serve il codice monouso dell'email). Il controllo di larghezza guarda la barra di scorrimento e ogni elemento visibile che sfora a destra (anche dentro contenitori con `overflow-x: hidden`); sono esclusi i contenitori che scorrono da soli, gli elementi fissi e le decorazioni `aria-hidden`. Testo tagliato in altezza o sotto altri elementi non è verificato. Instabilità nota: in un giro su sei la home a 1280 px (profilo «tutti») ha dato `color-contrast` serious su 9 elementi, non riprodotta nei cinque giri successivi; causa non accertata.

| Gravità | file:riga | Effetto | Stato / evidenza |
| --- | --- | --- | --- |
| Importante | `app/src/styles/area.css:717` | A 360 px il pulsante del menu dell'area non aveva nome per lo screen reader (`button-name`) | Risolto in `8643f3c`: `app/test/design.test.ts` e `npm run a11y` |
| Importante | `app/src/styles/area.css:279` | Giallo delle Fee Feste con contrasto 1,9:1 (titoli, cifre, grassetto): `color-contrast` | Risolto in `8643f3c`: ora `#8C6B00`, almeno 4,5:1 |
| Importante | `app/src/styles/area.css:999` | Testo degli avvisi evidenziati nell'area gialla (`--evid` `#B07F00`) con contrasto 3,3:1 sul riquadro; il controllo automatico non lo vedeva | Risolto: ora `#7F6100`, almeno 5,1:1; `app/test/design.test.ts` |
| Importante | `strumenti/lib/a11y.ts` (`descriviOverflow`) | `overflow-x: hidden` su `.area` nascondeva la barra: un blocco largo tagliato passava come verde | Risolto: ora si guarda ogni elemento; `strumenti/test/a11y.test.ts` (prova con Chromium vero, saltata dove non c'è: non gira nella CI) |
| Importante | `app/src/styles/area.css:72,75` | A 360 px nome e titoli di sezione con una parola lunga («Partecipante», «Accommodation») uscivano dalla colonna e venivano tagliati | Risolto: `overflow-wrap: anywhere`; `app/test/design.test.ts` |
| Importante | `moduli/social/app/biglietto.ts:28` | Il nome accessibile del biglietto non conteneva il nome scritto sopra (WCAG 2.5.3) | Risolto in `8643f3c`: `app/test/biglietto.test.ts` |
| Minore | `app/src/pages/admin.astro:19` | axe: `page-has-heading-one` (moderate) sul pannello (entrambi i profili): l'unico `<h1>` è dentro `#login`, nascosto dopo l'accesso | Aperto |
| Minore | `app/src/pages/gioco.astro` | axe: `region` (moderate) sulla pagina del gioco | Aperto |

## Documentazione per agenti

| Gravità | file:riga | Effetto | Stato / evidenza |
| --- | --- | --- | --- |
| Importante | (radice) | Mancava `AGENTS.md` con comandi, mappa e procedure | Risolto: `AGENTS.md`; le procedure «aggiungere un modulo» e «aggiungere un test» sono state provate in una copia (`nuovo-modulo` poi `genera`, `valida`, `tipi`, `matrice` a 0; un test singolo con `npm --workspace app test -- test/errori.test.ts`) |
| Importante | `strumenti/test/documentazione.test.ts` | Nulla impediva a `AGENTS.md` di citare comandi o percorsi spariti | Risolto: il test controlla script, percorsi e moduli citati |

## Prontezza produzione

| Gravità | file:riga | Effetto | Stato / evidenza |
| --- | --- | --- | --- |
| Importante | (radice) | Mancava `.env.example`; `.gitignore:19` e `strumenti/flusso/regole.mjs:36` lo avrebbero anche bloccato | Risolto: `.env.example`, eccezione in `.gitignore:20` e nella regola dell'hook (`strumenti/test/flusso.test.ts`) |
| Importante | `package-lock.json`, `functions/package-lock.json` | `npm audit --omit=dev`: 6 avvisi gravi (firebase, `@grpc/grpc-js`, `websocket-driver`) | Risolto in `f3c44a0`: 0 gravi |
| Minore | `package-lock.json`, `functions/package.json:16` | Restano 13 avvisi moderati (4 negli strumenti di build di Astro, 9 in `firebase-admin`) | Aperto: servono `firebase-admin` 14 e un'altra versione di Astro, cioè versioni maggiori da confermare |
| Nessuno | — | Nessun segreto tracciato, regole Firestore e Storage chiuse per default | `git grep` sui pattern di chiavi e `firebase/firestore.rules:63` |

## Backlog

Aperti e non toccati: i tre rilievi minori sopra, i 13 avvisi moderati e le due violazioni moderate di axe. Non verificabili qui: licenza e provenienza di immagini e font in `app/public/`; il comportamento con un progetto Firebase vero (nessun accesso).

## Checklist di prontezza produzione

| Voce | Stato | Prova |
| --- | --- | --- |
| Nessun segreto nel repository | Verde | `git ls-files` per nomi sensibili: solo `app/src/env.d.ts` e `.env.example`; `git grep` sui pattern di chiavi: solo quelli dell'hook |
| `.env.example` con tutte le variabili usate | Verde | `strumenti/test/documentazione.test.ts`, commit di documentazione |
| README con avvio e build | Verde | `README.md` «Primo avvio»; rimando ad `AGENTS.md` |
| Build riproducibile | Verde | Due `npm run build` di fila: stessa impronta `f59b1f1f9a262d19` (SHA-256 dell'elenco dei file di `app/dist`: `find . -type f \| LC_ALL=C sort \| xargs shasum -a 256 \| shasum -a 256`); da clone pulito con `npm ci` provato prima delle ultime correzioni |
| Install, build, tipi, validatore a 0 | Verde | Tabella «Baseline e confronto» |
| Lint a 0 | Non applicabile | ESLint non installato (vedi sopra) |
| Test a 0, copertura non inferiore | Verde | Tabella «Baseline e confronto» |
| Accessibilità: 0 serious/critical | Verde nei profili provati | `npm run a11y` (a mano: la CI non lo esegue); non provate: `/gioco` (profilo neutro), consenso al primo accesso, scelta della password; 2 moderate aperte |
| Responsive 360, 768, 1280 px | Verde nei profili provati | `npm run a11y` (a mano: la CI non lo esegue): pagina e singoli elementi non escono a destra; testo tagliato in altezza non verificato |
| Gestione degli errori | Parziale | Un errore fuorviante corretto; un annuncio meno urgente aperto |
| Dipendenze senza avvisi gravi | Parziale | 0 gravi; 13 moderati aperti |
| `AGENTS.md` con comandi, mappa, convenzioni, due procedure | Verde | `strumenti/test/documentazione.test.ts`; procedure provate in una copia |
| Deploy, ambienti, DNS | Fuori perimetro | Non toccati |
