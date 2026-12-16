# Piattaforma PN modulare — documento di progetto

Data: 14/12/2026 · Stato: **bozza da approvare** · Autore: Claude, con Mario (Segretario ESN MoRe)
Base: la web app «Un aMoRe di App» della IV Piattaforma Nazionale (Modena, 11–13/12/2026), repo `UnAmoreDiPn`.

## 1. Perché

L'organizzatore della prossima PN vuole usare questa web app. Cambieranno organizzatore, logo, città, date e funzioni: navette e turni, per esempio, nel 2027 non ci saranno. La squadra che la erediterà **non è fatta di programmatori**: lavora con Claude e con file di testo, e sa usare un flusso guidato (`npm run salva`, `npm run pubblica`).

Oggi la web app funziona, ma è costruita su misura per il 2026:

- Il nome del progetto Firebase il progetto Firebase del 2026 è in 16 file; date, orari e il fuso «UTC+1 in dicembre» sono scritti a mano in circa 40 punti.
- `Contenuto.astro` (631 righe) contiene 25 sezioni dell'area con numeri di telefono e link Canva, Drive e Google Forms scritti dentro.
- Ogni funzione è agganciata in 5–8 punti condivisi: sezione dell'area, scheda del pannello, export delle Functions, regole Firestore, elenchi di sezioni e avvisi, guida a canarini. L'elenco delle sezioni è ripetuto in tre file e non coincide (vedi i bug al §10).
- La parte «push» dell'intera area si chiama «flappy», quindi non si può togliere il gioco senza rompere le notifiche (il push è poi stato eliminato dal modello, §2bis).

Quindi spegnere o togliere una funzione oggi vuol dire toccare molti file, e una squadra non tecnica non ci riesce.

## 2. Obiettivi, non-obiettivi, anti-obiettivi

**Obiettivi**

1. **Ogni funzione è un modulo**: una cartella con tutti i suoi pezzi. Per **spegnerla** si cambia una riga in `edizione/moduli.yaml`; per **toglierla del tutto** si cancella la cartella. In entrambi i casi sito, Functions e regole si ricompongono da soli e i test restano verdi.
2. **Tutto ciò che è dell'edizione sta in `edizione/`**: nome, sigla, anno, città, date, fuso, logo, colori, testi, contatti, link, progetto Firebase, gruppi di persone, elenco dei moduli accesi. Una squadra nuova cambia solo quella cartella.
3. **Nuova repo pubblica** nell'organizzazione GitHub `ESN-Reggio-e-Modena` (decisione di Mario, 14/12), a storia pulita, usabile come modello (template) da tutte le PN future, senza dati, chiavi, nomi di persone o identificativi del 2026.
4. **Codice spezzato**: nessun file di codice sopra le 400 righe (il gioco ha già il limite di 600), nessuna logica ripetuta tra client e server senza un test che le tenga uguali.
5. **Bug noti corretti** e un giro di revisione su ogni modulo mentre si sposta (elenco al §10).
6. **Una guida passo passo** per la squadra nuova, scritta per chi non programma, con una procedura guidata da terminale.

**Non-obiettivi**

- Non si riscrive da zero e non si cambia stack: Astro statico, JS senza framework negli elementi interattivi, Firebase JS SDK modulare, Functions in TypeScript.
- Non si cambia piattaforma: **Firebase resta** (Hosting, Auth, Firestore, Storage, Functions). Si tolgono solo i nostri identificativi, le nostre chiavi e le nostre decisioni.
- Niente app «multi-evento» (un'unica installazione che serve più PN insieme): ogni edizione ha la sua copia e il suo progetto Firebase.
- Niente motore versionato separato (strada 3 del confronto, §4): resta un'evoluzione possibile dopo il 2027.
- Non si migrano i dati del 2026 (restano nel progetto il progetto Firebase del 2026, che ha una sua chiusura a parte: retention e cancellazione).

**Anti-obiettivi** (sarebbe un fallimento anche se «funziona»)

- Un modulo spento che resta dentro il codice o nelle regole, o che lascia pezzi sparsi quando lo si toglie.
- Le **regole di sicurezza** indebolite o lasciate a mano: ogni collezione deve restare chiusa per default; un modulo spento non apre mai nulla.
- Una guida che richiede di capire il codice.
- Residui del 2026 (nomi, telefoni, link, date) nel modello.
- Più complessità per la squadra nuova di una squadra nuova.

## 2bis. Funzioni eliminate dal modello

Decisione di Mario (14/12), sull'elenco numerato delle funzioni dell'app. Si eliminano **del tutto**: codice, regole, test, testi, documenti e dati d'esempio. Restano solo nella repo 2026 archiviata.

| Funzione | Cosa sparisce | Cosa resta o cambia |
| --- | --- | --- |
| **Notifiche** | Push web (iscrizione, `notifiche-sw.js`, campanella, richiesta al primo accesso, casella al login), avvisi programmati, notifiche pronte, notifica «documento cambiato», callable `notificaMateriale`, `notificheGestione`, `avvisiProgrammati`, `flappyPush*`, collezioni `programmati`, `programmatiInviati`, `flappyPush`, `turniDaNotificare`, chiavi VAPID, scheda Notifiche del pannello, `docs/NOTIFICHE.md`, schema e file `notifiche-pronte` | La **Bacheca** resta: avvisi in tempo reale ad app aperta, scritti dal pannello, con link a una sezione. La **traduzione automatica IT→EN** degli avvisi oggi sta nello stesso trigger del push (`notificaAvviso`): si separa e resta nel nucleo |
| **Presenze e check-in** | Scheda Presenze, callable `statoPresenze`, `impostaPresenza`, `impostaOff`, `impostaNota`, ruolo `presenze`, collezione `presenzeNote`, campi `checkin`, `checkout`, `presenze`, CSV, `checkInOut.ts`, conteggi del check-in nel pannello Accessi | La sezione **informativa «Check-in»** dell'area (testo con finestra oraria) resta come contenuto |
| **Mappa dell'aMoRe** | Sezione con Google My Maps, segnaposto hotel/sconto, stili | — |
| **Aiuto** | Sezione con help desk, link alla community WhatsApp e pulsante «Rivedi la guida» | — |
| **Playlist** | Sezione con link Spotify e immagine | — |
| **Sezione Assemblea** | Sezione con testo introduttivo, avviso e visualizzazione dell'ODG | — |
| **ODG live** | Lettura dell'ordine del giorno da Drive (`odg.ts`, `odgOrari.ts`, `odg/corrente`, `impostazioni/odg`, `report/odg`), regola Firestore `odg`, interruttore e link `odgUrl` nei contenuti live, campo `assemblea` del `programma.yaml`, voce ODG di `sincronizzaFile`, `allineaAOdg`, script `odg*.ts` dell'area, dati d'esempio dell'emulatore | Il riquadro **«adesso/dopo»** resta e si calcola solo dal programma (la logica `conOdg` di `adessoDopo.ts` va tolta) |
| **Guida a canarini** | Tutorial al primo accesso (`guida.ts`, lista `GUIDA`, animazioni del tutorial), pulsante «Help» al login, chiavi `guida-*` dei testi | Le animazioni decorative del canarino nel titolo e nel conto alla rovescia sono grafica dell'edizione, non guida; l'avviso «Aggiungi alla Home» resta |

**Effetti a catena**

- `turni` perde la notifica «I tuoi turni sono cambiati» (`turniCambiati`, `notificaTurni`).
- `gioco` non ha più pause automatiche legate all'ODG: i periodi di stop si impostano a mano dal pannello. `drive-sync` serve ora solo a `turni`, `rooming`, `navette` e `alloggi-oc`.
- `gioco` perde le notifiche di ripresa e l'iscrizione push che oggi stanno nel suo file `flappy.ts`.
- Il pannello perde le schede Notifiche e Presenze; `RUOLI` e `RUOLI_PANNELLO` perdono `presenze`.
- Spariscono i bug B1 e una parte di B8 (§10): erano nel codice eliminato.

**Correzioni all'elenco che ti ho dato:** «Aiuto» non è un modulo «Scrivici» con messaggi letti dal pannello: è una sezione di testo con help desk e WhatsApp. Il blocco delle **sigle** sta oggi dentro la sezione Assemblea nel codice (`Contenuto.astro`, righe 189–232): va tirato fuori come sezione a sé, perché non è stato eliminato.

## 3. Vincoli

- Squadra utente non tecnica; lavora con Claude, `npm run controlla | salva | pubblica`, GitHub gratuito (nessuna protezione del branch: la fanno gli hook).
- Web app leggera da telefono (Firestore e Storage solo dopo l'accesso, immagini WebP, niente librerie pesanti).
- **Le Cloud Functions si pubblicano solo da una cartella autosufficiente** (con `package.json` e `package-lock.json` suoi, perché Cloud Build non vede la radice). Quindi le Functions dei moduli vanno **assemblate** in una cartella di pubblicazione: è il punto tecnico più delicato (§5.3, prova di fattibilità in Fase 0).
- La repo del modello è **pubblica**: chiunque legge tutto ciò che contiene, storia compresa. Conseguenze nel §9bis.
- Nessun dato personale e nessun segreto in repo. L'unico segreto è l'account di servizio del deploy, nei secret di GitHub.
- Nomi, commenti e documenti in **italiano**; testi del sito solo IT/EN.
- Il sito 2026 è già andato in scena: la repo attuale diventa archivio e **non si tocca** (salvo la voce «Subito» del §9). Resta congelata al tag `edizione-2026-finale`: i bug del §10 si correggono solo nella repo nuova.

## 4. Approcci considerati

| | Cosa è | Pro | Contro |
| --- | --- | --- | --- |
| **1. Interruttori** | Un `edizione.yaml` che nasconde le sezioni spente; il codice resta com'è | Velocissimo | La funzione spenta resta nel codice e nelle regole; nessun cleanup; non è «removibile». **Scartato** |
| **2. Moduli veri** (scelto) | `nucleo/` + `moduli/` + `edizione/`; un generatore compone sito, Functions e regole dai soli moduli accesi | Spegni con una riga, togli cancellando una cartella; risolve le duplicazioni e rende testabile ogni combinazione | Più lavoro iniziale; il generatore è codice nuovo da mantenere; va fatto a fasi |
| **3. Motore + repo di edizione sottile** | Il motore ha versioni e ogni PN lo importa | Gli aggiornamenti arrivano a tutti | Richiede gestire versioni e dipendenze: rischio alto per una squadra non tecnica. **Rimandato**: i moduli della strada 2 sono già il confine giusto |

Scelta di Mario (14/12): strada 2. **Repo nuova a storia pulita** (mia proposta: la storia attuale contiene dati e identificativi del 2026), creata come repo modello di GitHub; la repo 2026 resta come archivio.

**Come si arriva alla storia pulita** (scelta mia): per tutta la costruzione si lavora in una **repo privata provvisoria** (account o organizzazione di Mario, nome provvisorio), creata da un export senza storia della repo 2026. Contiene ancora il 2026 come edizione di esempio, quindi la sua storia **non** è quella del modello. A `v1.0`, dopo la Fase 6, il modello definitivo nasce da un nuovo export dell'albero finale in **un solo commit**; la storia di costruzione, con i dati del 2026, si butta. Ora che il modello è pubblico questo è essenziale: nulla di ciò che sta nella storia privata deve finire in quella pubblica.

## 5. Architettura

### 5.1 Struttura delle cartelle

```
edizione/                 tutto ciò che cambia da una PN all'altra
  edizione.yaml           nome, sigla, anno, città, date, fuso, dominio, lingue, email di contatto
  firebase.yaml           id del progetto, regione, bucket (nessun segreto)
  moduli.yaml             quali moduli sono accesi (e le loro opzioni)
  gruppi.yaml             i tipi di persona (es. partecipante, OC/staff): nome IT/EN, colore, categorie dell'Excel
  sito.yaml               quali blocchi del sito pubblico e in che ordine
  contatti.yaml           contatti dell'OC mostrati nell'area (vedi §8)
  tema/                   colori.yaml, font
  immagini/               logo, titolo, icone, foto
  contenuti/              testi IT/EN che sostituiscono quelli di default dei moduli
nucleo/                   ciò che serve sempre
  app/                    login, consensi, area (guscio), pannello (guscio), lingua, tema, bacheca/avvisi
  functions/              registraConsensi, import iscritti, ruoli, inviti, link accesso, export consensi, accessi
  regole/                 frammenti di regole del nucleo (partecipanti, consensi, live, avvisi…)
  lib/                    admin, claims, gruppi, permessi, uid, nomi, excel (lettori Excel condivisi)
moduli/<id>/              uno per funzione
  modulo.yaml             il manifesto (§5.2)
  app/                    componente della sezione, script, stili
  functions/              callable, trigger, logica pura
  regole/                 frammento Firestore e/o Storage
  test/                   test del modulo (app, functions, regole)
  testi.yaml              testi IT/EN di default (sostituibili da edizione/contenuti)
  strumenti/              eventuali script da terminale
  LEGGIMI.md              cosa fa, che dati usa, come si accende e si toglie
strumenti/                generatore, flusso guidato, validatore, procedura guidata «nuova edizione»
generato/                 NON si modifica a mano, non va in repo: functions assemblate, regole composte, elenchi
docs/                     guide (soprattutto NUOVA-EDIZIONE.md)
```

### 5.2 Il manifesto del modulo (`modulo.yaml`)

Un solo file dichiara tutti i punti di aggancio che oggi sono sparsi. Il generatore lo valida con uno schema `zod` (come già si fa per i contenuti del WG).

| Campo | A cosa serve | Sostituisce oggi |
| --- | --- | --- |
| `id`, `nome`, `descrizione`, `categoria` (`generico` o `esempio-2026`) | Elenco dei moduli e guida | — |
| `richiede: [...]` | Dipendenze tra moduli (es. `turni` richiede `drive-sync`); il generatore rifiuta di spegnere un modulo se un altro acceso lo richiede | accoppiamenti nascosti (turni↔navette) |
| `sezioneArea` | componente, `id` DOM, ordine, gruppi che la vedono, finestra di visibilità, etichetta nel menu | blocchi in `Contenuto.astro`, `SEZIONI` in `live.ts`, l'elenco delle sezioni raggiungibili dagli avvisi in `programmati.ts` |
| `schedaPannello` | nome, ruoli che la vedono, script caricato in modo pigro | card in `admin.astro` + import in `admin.ts` |
| `functions` | file e nomi delle callable/trigger/scheduler esportati | `index.ts` |
| `regole` | frammenti Firestore e Storage | `firestore.rules`, `storage.rules` |
| `collezioni`, `campiProfilo` | cosa legge e scrive, e come un import iscritti deve trattare i suoi campi (sempre / solo se presente nel file) | `lista.ts`, `confermaImport.ts` |
| `ruoli` | ruoli aggiuntivi (un modulo può portarne uno suo) | `RUOLI` in `claims.ts`, `RUOLI_PANNELLO` in `avvio.ts` |
| `interruttori`, `linkLive` | interruttori e link modificabili dal pannello | `INTERRUTTORI`, `LINK_DOCUMENTI` in `live.ts` |
| `fontiDrive` | file da sincronizzare da Drive: `id` della fonte e `file` (`drive/<nome>.ts`, che esporta `fonte`) | `FONTI` del motore `drive-sync` (generato in `fonti.generata.ts`) |
| `testi` | chiavi di testo richieste, con schema | `area.yaml` unico |
| `opzioni` | valori personalizzabili dall'edizione, con default e schema | costanti scritte nel codice |
| `indici`, `headerHosting` | indici Firestore e header di cache del modulo | `firestore.indexes.json`, `firebase.json` |
| `dipendenzeNpm` | librerie che usa (solo documentazione e controllo) | — |

**Personalizzazione dei moduli rimasti.** Ogni modulo dichiara nel manifesto un blocco `opzioni` con valori predefiniti e uno schema; la squadra li cambia in `edizione/moduli.yaml`, mai nel codice. Sono comuni a tutti i moduli con una sezione nell'area: **a quali gruppi è visibile**, **finestra di apertura e chiusura** (data e ora dell'edizione), **posizione nell'area**, **titolo e testi** (IT/EN, sostituiscono quelli di default), **link e immagini**, **interruttore dal pannello** (acceso/spento durante l'evento). In più ogni modulo ha le sue opzioni (per esempio `rooming`: colonne dell'Excel e testi dell'alloggio; `badge`: retro per gruppo; `programma`: giorni e orari mostrati). Le sezioni di solo contenuto (survival guide, trasporti, contatti, codice di condotta, sigle, volontariato, pranzo, social programme, lettera d'amore, check-in) sono **un unico componente configurabile da YAML**: si aggiunge o si toglie una sezione scrivendo un blocco, senza codice.

### 5.3 Il generatore (`npm run genera`)

Legge `edizione/` e i manifesti dei moduli accesi e produce, in `generato/`:

1. **Regole**: `firestore.rules` e `storage.rules` = funzioni comuni + frammenti del nucleo + frammenti dei moduli accesi + il blocco finale «tutto il resto è chiuso». Un modulo spento non ha nessun blocco, quindi i suoi dati sono chiusi per costruzione.
2. **Cartella delle Functions** (`generato/functions/`): copia del nucleo e dei moduli accesi, con `index.ts` che esporta solo ciò che serve, più `package.json` e lock del nucleo, più `edizione.generata.ts` (le costanti dell'edizione per il codice delle Functions, che non può leggere YAML fuori dalla sua cartella). `firebase.json` punta qui.
3. **Registro dell'app**: elenchi delle sezioni dell'area, delle schede del pannello, delle sezioni raggiungibili dagli avvisi della Bacheca, degli interruttori e link live e dei ruoli, **tutti derivati dai manifesti** (un'unica fonte al posto di tre). L'app li importa con alias di Vite (`@edizione`, `@moduli`) e `import.meta.glob`, senza copiare file.
4. **Testi**: unione dei testi di default dei moduli con quelli di `edizione/contenuti` (vince l'edizione) e controllo che nessuna chiave richiesta manchi.
5. `.firebaserc`, header di Hosting e indici Firestore composti dai manifesti.

`generato/` si rigenera da solo prima di `dev`, `build`, `test` e `deploy` e **non va in repo**: i file generati non si modificano a mano.

**Punto di rischio**: l'assemblaggio delle Functions in una cartella autosufficiente e il funzionamento dell'emulatore (`firebase emulators:exec`) su di essa. È la prima cosa da provare, in Fase 0, con un solo modulo (navette), prima di spostare gli altri.

### 5.4 Edizione, date e fuso

- Le date dell'evento stanno solo in `edizione.yaml` (inizio, fine, eventuali giorni extra Pre/Post). Ogni punto che oggi scrive `2026-12-11`, `"2026-12-12"`, `11–13`, il cron `* * 11-13 12 *`, `Date.UTC(2026, 11, …)` o la finestra `minInstances` del 5–13 dicembre diventa un'espressione calcolata dall'edizione (per il cron, scritta dal generatore).
- **Fuso**: un helper unico `oraLocale(giorno, "HH:MM")` basato su `Intl` con `Europe/Rome`, al posto dei «+1 ora» scritti a mano. La PN 2027 non è detto cada in inverno: con l'ora legale ogni orario del codice sarebbe sbagliato di un'ora (9 punti, elencati al §10).
- Il sito pubblico e l'area leggono contro-alla-rovescia, giorni del programma e «oggi alla PN» dalla stessa fonte.

### 5.5 Gruppi, ruoli e regole

- I **gruppi** si configurano in `edizione/gruppi.yaml` con una regola semplice (scelta mia): nel nucleo gli id **`partecipante` e `oc` sono fissi** (sono valori di claim, di regole e di campi dei profili, e non si rinominano); per ognuno si cambiano nome IT/EN, colore dell'area e categorie dell'Excel che vi confluiscono. Si possono **aggiungere** gruppi con id liberi (come `fee` nel 2026), ma per le regole sono «ordinari»: solo `oc` vede i dati completi. Un modulo che richiede un gruppo (`pack-fee` richiede `fee`) lo dichiara con `richiedeGruppi`: se la squadra non definisce quel gruppo, il generatore non permette di accendere il modulo. L'edizione di esempio del 2026 mantiene `oc`, `fee` e `partecipante`.
- I **ruoli** del pannello (`comunicazione`, `iscrizioni`, `organizzatore`, `dev`; un modulo può portarne uno suo, ma nel modello nessuno lo fa) restano gli stessi nomi, perché sono già comprensibili. Tutti passano da `claims.ts`.
- La scelta «chi può pubblicare su `main`» (`AUTORIZZATI_SU_MAIN`) diventa un'impostazione in `edizione/` con valore predefinito ragionevole, e il `CLAUDE.md` del modello è **generico**, senza le decisioni R1–R20 del 2026 (quelle restano nell'archivio).

### 5.6 Nucleo e moduli: dove finisce cosa

**Nucleo (sempre presente):** login e recupero password, consensi e informativa, claims/ruoli/gruppi, import iscritti (`lista.ts` ripulito, §5.7), inviti e link di accesso, export dei consensi, area (guscio, menu, lingua, tema, bacheca, «adesso/dopo»), pannello (guscio, schede Bacheca, Sezioni dell'area, Contenuti live, Ruoli, Accessi), lettori Excel condivisi (`lib/excel`: tipo `Foglio`, `roomingExcel`, `excelUnioni`), `nomi.ts` (abbinamento per nome).

**Moduli generici** (utili a qualunque PN, accesi di default nel modello): `programma` (sito + «adesso/dopo»), `badge` (badge e biglietti), `intolleranze`, `survival-guide` e altre pagine di contenuto (trasporti, contatti, codice di condotta, sigle, volontariato, lettera d'amore, social programme, pranzo, check-in) come blocchi guidati da YAML, `rooming`, `drive-sync` (registro di fonti da Drive).

**Moduli «esempio 2026»** (funzionano solo con il formato dei file 2026; spenti di default; da adattare o togliere): `turni` (Bibbia OC/Staff), `navette` (foglio navette del sabato), `alloggi-oc` (alloggi e cene OC), `colazioni`, `pack-fee` (pacchetti Pre/Post e pack Fee Feste), `gioco` (Flappy Canary, tema Modena).

**Tolto dal modello:** test con Arcigay e promemoria (`promemoria.ts`, sezione `test`, avviso `programmato-test-mst`): è un servizio locale del 2026. Resta nella repo archivio. Le altre funzioni eliminate sono nel §2bis.

### 5.7 Smontare i nodi condivisi

Questi sono i punti dove oggi le funzioni si intrecciano e che vanno sciolti prima o durante lo spostamento dei moduli:

| Nodo | Problema | Soluzione |
| --- | --- | --- |
| `lista.ts` (parser iscritti) | Contiene la logica di intolleranze, pacchetti, pack, off, alloggio | Parser generico con mappatura colonne in `edizione/`; i moduli dichiarano `campiProfilo` con regola di unione (sempre / solo se presente) |
| `rooming.ts` | Il tipo `Foglio` è importato da colazioni, packFee, alloggiCeneOc | Spostato in `nucleo/lib/excel` |
| `flappy.ts` + `flappyPush.ts` | Le callable globali di push si chiamano «flappy» | Il push è eliminato (§2bis): spariscono le callable globali e il gioco non ne dipende più |
| `notifiche.ts` (`notificaAvviso`) | Un solo trigger traduce gli avvisi della Bacheca e manda il push | La traduzione IT→EN resta nel nucleo, separata; il push sparisce |
| `sincronizzaFile.ts` | Importa direttamente 4 moduli | Registro di fonti: ogni modulo dichiara la sua in `fontiDrive`, `drive-sync` le scopre |
| `avvio.ts` (308 righe) e `liveArea.ts` | Guscio dell'area che chiama navetta, turni, alloggi, gioco, test | Il guscio chiama solo i moduli registrati dal generatore |
| `admin.astro` + `admin.ts` | Schede e import a mano | Schede dai manifesti |

## 6. Il sito pubblico

I blocchi attuali (Hero, Evento, Programma, Conferenza, Volontariato, Modena, EsnMore, Valori, Reggio, Oc) diventano blocchi configurabili in `edizione/sito.yaml`. Il blocco `Modena` e il blocco `Reggio` si fondono in un blocco **«Città»** con una lista di città scritta in YAML. Il titolo «Un aMoRe di PN», oggi disegnato a mano come SVG con la data dentro, diventa un componente titolo che usa un'immagine del logo da `edizione/immagini/` con un testo di ripiego. Il link «Aggiungi al calendario» e la descrizione della pagina sono generati dall'edizione. Le grafiche del titolo le produce chi organizza: il modello ne ha una neutra.

## 7. Cosa cambia per la squadra nuova (il risultato)

Senza toccare codice, in questo ordine:

1. `Use this template` su GitHub → nuova repo.
2. Creare un progetto Firebase (piano Blaze, regione europea) e il dominio.
3. `npm run nuova-edizione`: procedura guidata che chiede nome, sigla, anno, città, date, progetto Firebase e scrive `edizione/`, `.firebaserc` e le istruzioni per il secret di GitHub.
4. Sostituire logo, colori e foto in `edizione/`.
5. `npm run moduli`: elenca moduli accesi e spenti e le dipendenze; si accende o spegne cambiando `edizione/moduli.yaml`. `npm run nuovo-modulo -- nome` crea lo scheletro di un modulo.
6. Scrivere i testi in `edizione/contenuti/` (il validatore segnala ogni chiave mancante in italiano, con file e riga).
7. `npm run controlla-edizione`: **cacciatore di residui**; segnala segnaposto non compilati («DA FORNIRE») e valori del 2026 rimasti.
8. Importare i primi iscritti e pubblicare con `npm run salva` e `npm run pubblica`.

## 8. Dati personali e contatti

I numeri di telefono dell'OC sono oggi scritti in `Contenuto.astro`. Nel modello i contatti stanno in `edizione/contatti.yaml`, con segnaposto e un avviso: il validatore **rifiuta numeri e email personali** e ammette solo indirizzi `@dominio` dell'edizione e numeri marcati come pubblici dall'organizzatore. (Scelta mia: YAML, perché è come funziona già oggi ed evita una funzione nuova nel nucleo. L'alternativa, tenerli in Firestore modificabili dal pannello, aggiungerebbe callable, regole e una lettura dopo l'accesso: si può fare in seguito come modulo.)

## 9. Fasi

Ogni fase si chiude con `npm run controlla` verde. Fino alla Fase 5 il comportamento visibile dell'app 2026 non cambia: il 2026 diventa l'«edizione di esempio» dentro la repo nuova.

**Subito (ora, nella repo 2026, solo se serve):** riportare `REGISTRA_MIN_ISTANZE` a 0 (scadenza del 14/12 in `todo.md`), taggare la versione finale (`edizione-2026-finale`), decidere cosa succede a il progetto Firebase del 2026 (retention dei dati).

**Fase 0 — Preparazione e prova di fattibilità.**
Creare la repo nuova da un export pulito (`git archive`, senza storia); controllare `git ls-files` ed eliminare i residui di cartelle e script (`badge/`, `private/`, `public/`, `firestore-debug.log`, `todo.md`, `ristrutturazione/`, guide con schermate del 2026, `avvisi-aula-magna.ts`, `account-prova-prod.ts`, `crea-account-deploy.sh`). **Prova di fattibilità del generatore** con il solo modulo `navette`: sezione, Functions assemblate, regole composte, test; build con il modulo acceso e spento; emulatore su `generato/functions`. Se l'assemblaggio non regge, si ferma tutto qui e si cambia strada (cartella `functions/` unica con moduli dentro e generatore solo per `index.ts` e regole).

**Pubblicazione durante la costruzione:** la repo provvisoria **non pubblica nulla**. Il workflow `Pubblica` è sostituito da `Controlli` (generazione, build, test, matrice ridotta) e non contiene né `.firebaserc` di il progetto Firebase del 2026 né secret. Gli emulatori bastano fino alla Fase 5; in Fase 6 si usa un progetto Firebase usa-e-getta con il suo secret.

**Fase 1 — Scheletro.**
Cartelle `edizione/`, `nucleo/`, `moduli/`; schema del manifesto; generatore (regole, Functions, registro dell'app, testi); **test di matrice**: l'app si costruisce e i test passano con tutti i moduli accesi, con ciascun modulo spento da solo e con il solo nucleo. Il flusso guidato (`salva`, `pubblica`) funziona già sulla nuova struttura.

**Fase 2 — Nucleo.**
Edizione e fuso (`edizione.yaml`, `oraLocale`); gruppi e ruoli da configurazione; configurazione Firebase da `edizione/firebase.yaml`; ricomposizione di `Contenuto.astro`, `avvio.ts`, `liveArea.ts`, `admin.astro`, `admin.ts`, `area.css`, `sito.css` in file piccoli; `lista.ts` generico con mappatura colonne; `lib/excel` e `nomi`; eliminazione del push e della sua infrastruttura (oggi dentro il «flappy»), tenendo la traduzione automatica degli avvisi della Bacheca; test mancanti sul nucleo (§10).

**Fase 3 — Moduli, uno alla volta, dal più isolato.**
Ordine: `colazioni` → `navette` → `alloggi-oc` → `rooming` → `pack-fee` → `badge` → `intolleranze` → `turni` → `drive-sync` (registro) → `programma` → `gioco`. Per ognuno: sposta i file, scrive il manifesto e il `LEGGIMI.md`, corregge i bug noti, aggiunge i test mancanti, verifica «acceso» e «spento» nella matrice. Il modulo `gioco` è l'ultimo: 33 file del motore, di cui 22 citano luoghi di Modena. In questa fase **si isola e si lascia il tema Modena come tema di esempio**; renderlo tematizzabile è un lavoro a parte (Fase 7).

**Fase 4 — Sito pubblico a blocchi.**
`sito.yaml`, blocco «Città», titolo generico, calendario e meta tag dall'edizione, `sito.js` (countdown) dall'edizione.

**Fase 5 — Edizione zero e pulizia dei residui.**
Edizione d'esempio neutra (nome, città e date fittizi, testi segnaposto in IT/EN, immagini neutre); `controlla-edizione` (cacciatore di residui con elenco di parole e di forme di telefono/Canva/Drive/Forms), workflow GitHub parametrici (nessun il progetto Firebase del 2026 o `pn.esnmore.it` scritti dentro), `CLAUDE.md` e flusso generici, `docs/NUOVA-EDIZIONE.md`, `npm run nuova-edizione`, `npm run moduli`, `npm run nuovo-modulo`. **Audit per la pubblicazione** (§9bis).

**Fase 6 — Collaudo da zero.**
Seguire la guida con un progetto Firebase vero e usa-e-getta, come farebbe una squadra nuova: ideale una persona non tecnica o una sessione di Claude senza contesto. Tutto ciò che si inceppa diventa una correzione della guida o della procedura guidata. Poi `v1.0`: si crea la repo pubblica `ESN-Reggio-e-Modena/<nome>` con l'export finale in un solo commit, la si segna come repo modello (template) e si archivia la repo 2026.

**Fase 7 — Dopo (non nel perimetro iniziale).**
Gioco tematizzabile (motore separato dal tema); eventuale motore con versioni (strada 3).

## 9bis. Repo pubblica: controlli prima di `v1.0`

Decisione di Mario (14/12): il modello è una repo **pubblica** in `ESN-Reggio-e-Modena`. Va bene, ma impone un **audit** dell'albero finale prima di pubblicarlo (Fase 5). Cosa ho già visto nella repo 2026 che non può restare:

- **Foto e nomi dell'OC**: 17 immagini in `comunicazione/immagini/oc/` e `oc.yaml` con 16 persone. Nel modello solo segnaposto (sono dati personali di volontari).
- **Audio e immagini del gioco** (decine di `.mp3` in `app/public/gioco/audio/`, canarini, lettera, scene): serve verificare provenienza e licenza. Ciò che non ha un permesso chiaro non entra nel modello; il modulo `gioco` ci sta solo con asset di cui abbiamo i diritti, altrimenti resta nell'archivio.
- **Font**: `instrument-sans.woff2` (licenza OFL, da confermare) e `harmoni.woff2` (da verificare: se è commerciale o del marchio ESN non si pubblica).
- **Loghi e marchi**: logo ESN e mascotte di ESN MoRe seguono le linee guida del marchio ESN; il modello usa un logo neutro.
- **Guide con schermate del 2026** in `docs/`, link Canva/Drive/Forms, telefoni, email, nomi: fuori.
- **Chiavi**: la chiave web di Firebase è pubblica per natura, ma si toglie lo stesso; l'albero finale passa da una scansione dei segreti e da un controllo di email, telefoni e nomi.
- **Regole di sicurezza**: Firestore e Storage diventano leggibili da tutti. Non è un rischio se sono giuste, ma la revisione dedicata del §12 diventa **obbligatoria** prima di `v1.0`.

Cosa si aggiunge perché la repo sia utilizzabile da altre squadre: `LICENSE` (scelta al §13), `README` per le squadre nuove, `CONTRIBUTING.md`, modelli di segnalazione («segnala un bug», «proponi un modulo»), `SECURITY.md` (come segnalare una falla senza renderla pubblica). Poiché è pubblica, nel modello si può proteggere `main` (Pull Request e controlli verdi obbligatori); le **copie di edizione** sono repo proprie e consiglio che siano **private** (contengono contatti e testi dell'edizione), e non hanno segreti di altri: il deploy sta solo lì, con il loro secret. Le Pull Request da fork non ricevono mai i secret.

## 10. Bug e lacune accertati (dall'inventario del 14/12)

Elenco verificato dall'esame del codice; ognuno ha una fase assegnata.

| # | Cosa | Dove | Fase |
| --- | --- | --- | --- |
| B1 | `seme()` copia gli avvisi programmati in Firestore senza `sezione`, `url`, `traduci`: le notifiche seminate perdono il link alla sezione | `app/src/scripts/admin-messaggi.ts:64` | eliminato con le notifiche (§2bis) |
| B2 | La sezione «bacheca» negli avvisi punta a `#sez-bacheca` ma l'id nel DOM è `sez-live`: il tocco non fa nulla. Nessun test confronta `SEZIONI_AVVISO` con le sezioni vere | `programmati.ts:8`, `vaiSezione.ts`, `Contenuto.astro:50` | 1 (si elimina con il registro unico) |
| B3 | Un nuovo import iscritti azzera il campo `pack` scritto da `aggiorna-pack-fee.ts` (manca il controllo «solo se presente» che hanno `off` e `alloggio`) | `lista.ts`, `confermaImport.ts` | 2 |
| B4 | Orari del test duplicati tra client e server senza test (si toglie con il modulo, ma il principio vale per tutti) | `Contenuto.astro:20`, `promemoria.ts:8` | rimosso |
| B5 | Quattro copie dell'elenco dei gruppi; tre copie della regex degli URL; `RUOLI_PANNELLO` ripetuto; regola «chi è staff» incoerente tra `avvio.ts:286`, `:287` e `liveArea.ts:49` | vari | 2 |
| B6 | `social.ts:37` usa `<=` dove la riga 35 usa `<` | vari | 3 |
| B7 | Il calendario dei turni OC mostra solo l'11–13, ma i turni esistono dal 9 al 14 | `scripts/turni.ts:44` | 3 (turni) |
| B8 | Orari con «+1 ora» scritto a mano: sbagliati con l'ora legale | `programmati.ts:25`, `promemoria.ts`, `flappyLogica.ts:41`, `social.ts:56`, `liveArea.ts:181`, `conto.ts:7-9`, `sito.js` | 2 |
| B9 | Commenti obsoleti («inseriti a mano dalla console», «sincronizzaTurni.ts», «ogni ora» al posto di 5 minuti, scheda Ruoli «non nel pannello») | `firestore.rules`, `turniImport.ts`, `sincronizzaFile.ts`, `strumenti/ruoli.ts` | 3 |
| B10 | `leggiNavette` esiste due volte con significati diversi | `navette.ts`, `turniAltriFogli.ts` | 3 (navette) |
| L1 | Nessun test per: `social.ts`, `biglietto.ts`, `badge.ts`, `accessiAdmin.ts`, `avvio.ts`, `statoAccessi.ts`, `esportaConsensi.ts`, `invitaPartecipanti.ts`, `traduci.ts`, gli script `importa-*` | vari | 2–3 |
| L2 | Il validatore non segnala le chiavi dei testi non usate | `strumenti/valida.ts` | 1 |

Questo è l'elenco **accertato**; non è garanzia che non ce ne siano altri. Ogni modulo, mentre si sposta, passa un giro di revisione (`/code-review`) e riceve i test che mancano. Il risultato non è «zero bug» ma «bug noti chiusi e ogni modulo coperto».

## 11. Verifica e criteri di successo

- Build e test verdi **con ogni modulo spento da solo, con tutti accesi e con il solo nucleo** (test di matrice).
- **Quanto gira in CI**: le repo pubbliche hanno minuti di GitHub Actions gratuiti, quindi su ogni Pull Request verso `main` gira la **matrice completa** (tutti accesi, solo nucleo, ogni modulo spento da solo, circa 17 combinazioni). Durante la costruzione, nella repo provvisoria privata, che consuma i minuti del piano gratuito, gira solo il sottoinsieme (tutti accesi, solo nucleo, moduli toccati) e la matrice completa a mano con «Run workflow». `npm run controlla` in locale fa sempre il sottoinsieme ridotto.
- Nessun modulo spento ha blocchi nelle regole generate; ogni collezione nuova nasce chiusa e ha un test in `moduli/<id>/test` (resta la regola 4 del 2026).
- `controlla-edizione` non trova residui del 2026 fuori dalla cartella di esempio.
- Nessun file di codice sopra le 400 righe (eccetto i 33 file del motore del gioco, sotto le 600).
- Un elenco di punti di aggancio verificabile: per ogni modulo, `grep` del suo id fuori dalla sua cartella trova solo il registro generato.
- Collaudo della Fase 6 completato seguendo la sola guida.

## 12. Rischi

| Rischio | Effetto | Risposta |
| --- | --- | --- |
| Assemblaggio delle Functions non regge con emulatore o deploy | Il generatore va ripensato | Prova di fattibilità in Fase 0, prima di spostare altro |
| Il generatore diventa codice complicato che la squadra nuova non capisce | Si rompe al primo cambio | Piccolo (< 600 righe in file separati), testato, e con messaggi di errore in italiano; la squadra non lo modifica mai |
| Moduli «esempio 2026» che nessuno adatta | Codice morto nel modello | Etichetta `esempio-2026`, spenti di default; la guida spiega come toglierli |
| Una dipendenza tra moduli dimenticata | Un modulo spento rompe un altro | Test di matrice + campo `richiede` verificato dal generatore |
| Regola di sicurezza indebolita durante la ricomposizione | Dati esposti | I test delle regole del 2026 si spostano **per primi** e devono passare sulle regole generate; revisione dedicata prima del `v1.0` |
| Lavoro lungo | La PN 2027 parte dal vecchio | Le fasi sono consegnabili: dalla Fase 3 a metà il modello è già usabile con i moduli già spostati |
| Repo pubblica con dati personali o asset senza diritti | Problema di privacy o di licenza | Audit del §9bis; la repo pubblica nasce da un solo commit; nulla della storia provvisoria passa |

## 13. Decisioni aperte (nessuna blocca la Fase 0)

1. **Dove vive: deciso** (Mario, 14/12): repo pubblica in `ESN-Reggio-e-Modena`. Resta da scegliere il **nome** (proposta: `piattaforma-pn`), prima di `v1.0`.
2. **Visibilità: decisa**, pubblica. Le conseguenze sono nel §9bis.
3. **Chi la mantiene** dopo il 2027: la repo è dell'organizzazione, ma serve un referente che riveda le Pull Request e le segnalazioni delle altre squadre; correzioni e aggiornamenti non arrivano da soli alle copie già create.
4. Regole del modello per la pubblicazione su `main` (chi può pubblicare direttamente): si decide in Fase 5; fino ad allora vale il jolly attuale.
5. Quali moduli «esempio 2026» tenere nel modello e quali lasciare solo nell'archivio (la mia proposta: tenerli spenti, tranne il test Arcigay che si toglie; il gioco solo se i diritti degli asset sono chiari, §9bis).
6. **Licenza** del codice e di testi e immagini del modello (proposta mia: MIT o Apache-2.0 per il codice, con testi e immagini a parte). Si decide in Fase 5.
7. **ODG live: deciso** (Mario, 14/12): eliminato insieme alla sezione Assemblea (§2bis).

## 14. Cosa resta al costruttore

Scelta dei nomi esatti delle chiavi del manifesto (purché tutte validate da `zod`), formato preciso delle espressioni di data, struttura interna del generatore, scelta tra `import.meta.glob` e un elenco generato per il registro dell'app (purché la modifica di un modulo non richieda di toccare altri file), come scrivere i test di matrice in CI senza allungare troppo la durata, e la forma esatta della procedura guidata `nuova-edizione`. Nomi di collezioni, callable e file si possono cambiare liberamente (il modello è un progetto Firebase nuovo: nessuna compatibilità con i dati o con il client 2026): i test delle regole del 2026 si spostano con una tabella di corrispondenza dei nomi, ma **le verifiche** (chi legge e chi scrive cosa) restano identiche.

## 15. Approvazione e passo successivo

Dopo l'approvazione di questo documento si scrive il **piano di lavoro** (passi, file, test e comandi) con la skill di pianificazione, una fase alla volta, partendo dalla Fase 0.
