# Flappy Canary su Firebase

Il gioco sta nel progetto del sito. Chi ha accesso all'area riservata (claim `iscritto` + `consenso`) può giocare;
chi ha un ruolo del pannello (`comunicazione`, `organizzatore`, `dev`) lo gestisce dalla scheda **Flappy Canary** del pannello organizzatori (`/admin`).

## Dove sta cosa

| Pezzo | File |
| --- | --- |
| Pagina del gioco (`/gioco`) | `app/src/pages/gioco.astro`, `app/src/components/gioco/corpo.html` |
| **Il gioco vero** (canvas, scene, suoni, interfaccia; ~10.000 righe) | `moduli/flappy/app/gioco/gioco.js` (punto d'ingresso) e i **33 moduli** in `moduli/flappy/app/gioco/motore/` (uno per tema, tutti sotto le 600 righe, vedi la mappa sotto), più `gioco.css`: sono **moduli dell'app**, li compila la build |
| Audio e immagini del gioco | `app/public/gioco/` (solo file, nessun codice) |
| Avvio della pagina e ponte `FC` | `app/src/scripts/gioco.ts`: prepara `FC` (rete, valori, fisica) e avvia il gioco con `avviaGioco()`. Il file compilato prende da solo un'impronta nel nome: non c'è nessun numero di versione da aggiornare |
| **Unico accesso a Firebase del gioco** | `moduli/flappy/app/gioco/dati/datiGioco.ts` (accesso, claim, letture di Firestore, callable). Il gioco chiama `FC.api(...)` come prima chiamava `/api/...` |
| **Valori del gioco** (gravità, salto, velocità, spaziatura, colonne del tour, sessioni della PN) | `moduli/flappy/functions/lib/flappyConfig.ts`: l'unico posto dove si cambiano; il gioco li riceve da `FC.config` e il server li usa per controllare i punteggi |
| Fisica pura (velocità, caduta, tempo minimo) | `moduli/flappy/functions/lib/flappyFisica.ts`, provata in `moduli/flappy/test/functions/flappyFisica.test.ts` |
| Anteprima nell'area e apertura a tutto schermo | `Contenuto.astro` (sezione `#sez-flappy`), `moduli/flappy/app/flappyGioca.ts`, immagine `comunicazione/immagini/area/gioco-telefono.webp` (il menu dentro un cellulare; da rifare quando il menu cambia) e `app/public/gioco/icon-192.png` |
| Pannello di gestione (scheda del pannello organizzatori) | `moduli/flappy/app/flappyAdmin.ts`, scheda `#scheda-flappy` in `app/src/pages/admin.astro` |
| Backend (Cloud Functions, `europe-west1`) | `moduli/flappy/functions/index.ts`, `moduli/flappy/functions/lib/flappy*.ts` |
| Regole Firestore + test | `firebase/firestore.rules`, `firebase/test/firestore.test.ts` |

## Differenze rispetto al gioco originale

- **Accesso:** niente più email e password admin proprie. Si entra con l'account dell'area (l'email è già quella registrata): il gioco chiede solo il nome in classifica, una volta (3–12 caratteri, filtro parolacce).
- **Primo avvio:** schermata «Un aMoRe di PN presenta», poi termini e condizioni, poi il nome. L'accettazione si ricorda sul server (`flappyConsensi/{uid}`), quindi non si ripete su un altro dispositivo.
- **Suoni:** il gioco originale è muto; i suoni (cinguettio delicato al tocco, punto, urto, caduta, pulsanti, record, tempo scaduto) sono sintetizzati con Web Audio, senza file (sezione «suoni» di `moduli/flappy/app/gioco/gioco.js`).
- **Suoni ambientali:** ogni luogo del tour ha il suo ambiente (uccelli nei parchi, annunci e brusio alla stazione, motori a Ferrari/Maserati/autodromo, campane in piazza e al Duomo, traffico sulle strade, voci al mercato, grilli all'acetaia, vento e gabbiani sui tetti). In Aula Plenaria un oratore che parla, brusio e applausi; in stazione il rombo dei treni (nasce insieme al treno disegnato, con i giunti dei binari e a volte il fischio); al social programme del sabato, dopo il DJ, Envolver (`app/public/gioco/audio/coffee.mp3`, 92 battiti al minuto; se il file manca resta una techno sintetizzata), con quattro ragazzi in plank che sculettano e battono il pugno a terra a tempo (al coffee break non c'è più) (sezione «scene» di `moduli/flappy/app/gioco/gioco.js`, stesso orologio della musica). Ogni veicolo ha il suo suono, che nasce con lui e attraversa lo schermo: clacson delle auto, sirena dell’ambulanza, vespe e moto, campanello delle biciclette, abbai dei cani. Il traffico in strada è più vario (clacson, bus, moto, sirene, frenate) e in stazione i treni hanno il loro clacson, con campanelle del passaggio a livello. Tacciono in pausa e a gioco fermo; si regolano da «Ambiente» nelle impostazioni (sezione «ambiente» di `moduli/flappy/app/gioco/gioco.js`). Suoni veri (file in `app/public/gioco/audio/`, tagliati per tenerli piccoli; si caricano solo dove servono, in `motore/24-audio-campioni-e-scene.js`): corno del treno (`treno.mp3`), officina dentro la Maserati (`officina.mp3`), uccelli nei parchi (`uccelli.mp3`), traffico (`citta.mp3`) e voci dei passanti (`strada-voci.mp3`) sulle strade, abbai dei cani (`cane.mp3`), base della discoteca al club del sabato (`discoteca.mp3`, 123 battiti al minuto; Envolver resta sopra). Piazza della Pomposa ha una strada stretta (`traffico.mp3` più voci) e Via Gallucci, pedonale, quasi solo voci. In stazione ogni minuto circa l'annuncio vero (`annuncio.mp3`). Al social programme il brindisino va a tempo con la base: la canzone (≈140 bpm) viene rallentata fino a combaciare con i 123 bpm della base e parte esattamente su un inizio di battuta, senza dissolvenze, cantando quasi tutta la canzone (40 colpi per giro; `brindisinoATempo` in `24-audio-campioni-e-scene.js`); Envolver e i ragazzi in plank stanno dopo il DJ. Mercato Albinelli e Piazza XX Settembre: solo il brusio del mercato (`mercato.mp3`), niente traffico. Accademia Militare: la marcia dei cadetti (`marcia-militare.mp3`). Teatro Storchi: l'orchestra che si accorda (`orchestra.mp3`). Dentro il Teatro Pavarotti: la lirica (`lirica.mp3`, «O mio babbino caro»). Dove si vede il flash di una macchina fotografica (museo Ferrari, plenaria, coffee break) c'è lo scatto (`scatto.mp3`, via `SUONI.scatto()` di `00-fondamenta.js`). Via Battisti è pedonale (poche voci, nessun traffico) e ha l'imbocco più stretto; il campanello suona a una bici su cinque; il gruppo che canta il brindisi al social programme fa partire la canzone (`brindisino.mp3`) e abbassa la base. Se il luogo successivo non è ancora pronto la si prepara con più fretta avvicinandosi alla fine del luogo, così i palazzi non sembrano bloccarsi (Piazza XX Settembre). Dentro il Duomo suona il coro (`coro.mp3`, con dissolvenza incrociata; l'organo sintetizzato non c'è più); fuori dal Duomo e in Piazza Grande lo scampanio della Ghirlandina (due campane a distesa, `AMB_EVENTI.scampanio`). Ettore ed Enea compaiono una volta sola nella sede ESN. Dove si vede ballare (Partybag, pista, chiosco, tour in città) parte la musica da ballo: techno (`cassa.mp3`, al club `discoteca.mp3`) o, davanti al Savage, reggaeton (`reggaeton.mp3`); entra e esce con una dissolvenza (`BALLO` in `00-fondamenta.js`: chi disegna i ballerini lo segna, l'audio lo legge). Al club del sabato i ragazzi di Envolver stanno davanti alle colonne (coda `DAVANTI` di `00-fondamenta.js`, disegnata da 27 dopo le colonne), con la Partybag a terra e gente che balla attorno; la canzone parte solo nella scena vera, non nel passaggio da Via Gallucci. Il brindisino parte appena arriva il gruppo con i bicchieri, senza dissolvenza. Dopo il Parco Novi Sad c'è il Social Programme del venerdì, all'Osteria Modenese dentro la Bocciofila di Modena: cena ai tavoli con la tovaglia a quadretti, vetrata sui campi da bocce, karaoke con la Partybag e il furto della mascotte (spostato qui dalla plenaria). Al museo Ferrari lo scatto delle foto si sente solo ogni tanto. **Libro degli eventi** (`33-libro-eventi.js`): otto scene ESN da collezionare (c'è anche il brindisino), mostrate come polaroid in un libro rosso aperto. Chi disegna la scena chiama `segnalaEvento(id)` di `00-fondamenta.js` quando è nell'inquadratura; se si sta giocando il libro la sblocca (si ricorda sul telefono, chiave `fc_libro_eventi`) e mostra l'avviso «Nuovo nel libro!». Si apre dall'icona del libro nel menu (pallino giallo se ci sono eventi nuovi) e dalla pausa: indice con le figurine e una pagina animata per evento. Il furto della bandiera è al coffee break (non più in plenaria); Patricia ha la parrucca bionda, è più in carne e cammina piano. Dentro il Savage ci sono bandierine gialle, rosse e blu al soffitto. La salita ai tetti non fa più la panoramica all'indietro: l'inquadratura resta ferma e sale. I suoni di moto, vespe, bici e campanelli nascono solo insieme al veicolo disegnato (niente eventi a caso), e la bici ha solo il campanello. Al social programme del sabato la gente in piedi fa il brindisi: bicchieri in alto, braccia alzate, canta e balla. I letti lunghi si ripetono con una dissolvenza incrociata, senza stacchi. In stazione i treni passano dietro l'edificio (strati `stazFar` case lontane con il cielo, `stazBack`, treno, `stazMid` edificio, `stazFront` banchina).
- **Impostazioni nel gioco:** ingranaggio in alto a sinistra nel menu, oppure «Impostazioni» dal menu pausa (la partita resta com'è): suoni on/off e tre volumi a parte (generale, effetti: cinguettio, urto, morte, punti; ambiente: luoghi, traffico, treni, canzone), con − / + o tocco sulla barra, ricordati sul dispositivo, rilettura dei termini (sezione «impostazioni» di `moduli/flappy/app/gioco/gioco.js`).
- **Nell'area:** la sezione mostra un'anteprima del gioco; «Gioca» lo apre a tutto schermo sopra l'area (✕ Chiudi per tornare). «Aggiungi il gioco alla Home» sta solo nell'area (non nel menu del gioco): porta a `/gioco?installa=1`, dove si aspetta fino a 6 s che Android offra l'installazione e poi si mostrano le istruzioni. Il manifest del gioco ha scope `/gioco`, così non si confonde con l'app del sito (scope `/`).
- **Mappa del tour:** ogni luogo ha la sua anteprima, il pezzo della scena vera con il monumento (strati allineati come nel gioco, preparati a fette se non sono ancora pronti): a colori se scoperto, in bianco e nero con il lucchetto se da scoprire.
- **Admin:** i ruoli del sito. La password e la chiave segreta di `privato/` non servono più.
- **Lista email:** eliminata (era l'elenco di chi poteva giocare: ora è la lista iscritti dell'area).
- **Dati:** Firestore (`flappy/*`, `flappyGiocatori`, `flappyNomi`, `flappyCorse`). La classifica del vecchio sito **non** si porta: si riparte da zero.
- **Stop e ripresa:** una Function programmata ogni minuto (`flappyRipresaAuto`) manda l'avviso quando finisce uno stop.

## Il pannello di gestione

Si apre da `/admin` → scheda **Flappy Canary** (non compare nell'area di chi gioca). Controllo del gioco (attivo/disattivo, classifica visibile), stop programmati, avvisi di ripresa (iscritti e invio manuale),
teletrasporto admin, statistiche, tabella giocatori (partite, rinomina, azzera, blocca, elimina), CSV della classifica,
azzera tutti. Tutte le azioni passano dalla callable `flappyGestione`, che ricontrolla il ruolo.

## Da fare prima di spegnere il vecchio sito del gioco

1. Pubblicare (Functions, regole, Hosting) e provare con un account di prova: nome, partita, record, classifica.
2. Provare uno stop programmato.
3. Solo dopo, spegnere il vecchio sito del gioco. **Non** mettere in repo la cartella `privato/` del vecchio progetto: ha password, segreti e una lista di email.

## Come il gioco si integra con l'area

- **Eredita il login.** L'area, appena l'accesso è verificato, prepara `window.__pnGioco` (uid, ruolo e il modulo dati). Il gioco, aperto a tutto schermo nell'iframe dell'area,
  lo usa: non rifà l'accesso, non scarica né avvia Firebase una seconda volta (la pagina `/gioco` è uno script di 2 KB). Se `/gioco` si apre da solo
  (app sulla Home), fa l'accesso da sé con gli stessi claim (`moduli/flappy/app/gioco/dati/datiGioco.ts`). Le regole di accesso sono in `moduli/flappy/app/gioco/accesso.ts`.
- **Eredita la lingua.** La prima volta il gioco parte nella lingua scelta nell'area (`pn-lang`); poi vale la scelta fatta dentro il gioco.
- **Parte subito.** Quando la sezione del gioco sta per comparire nell'area, un iframe nascosto (`/gioco?precarica=1`) scarica e interpreta il gioco in anticipo, senza avviarlo, e sparisce
  (non con il risparmio dati attivo): al tocco su «Gioca» il codice è già in cache e il gioco parte subito.
- **Leggero.** Il gioco è un modulo dell'app: la build lo minifica (953 → 638 KB) e gli dà un nome con l'impronta del contenuto (`/_astro/…`), che resta in cache per un anno senza mai rischiare una copia vecchia.
  Audio una settimana, immagini un giorno (`firebase.json`). Gli audio (7,5 MB in tutto) si scaricano solo quando servono.

## Regole di dipendenza (le controlla `npm test`, in `app/test/dipendenze.test.ts`)

1. La logica e i valori (`flappyConfig`, `flappyFisica`, `flappyLogica`, `flappyNomi`) non importano nulla di esterno: niente Firebase, niente DOM.
2. Solo `moduli/flappy/app/gioco/dati/datiGioco.ts` importa Firebase tra i file del gioco nell'app.
3. `moduli/flappy/app/gioco/gioco.js` non importa Firebase, non chiama il server da solo e non ripete i numeri della fisica: li riceve da `FC.config` e `FC.fisica`.
4. Le scorciatoie di prova (`#debug` nell'indirizzo) funzionano solo sugli emulatori (`FC.debug`), mai in produzione.

## Modificare il gioco

Il gioco è **codice dell'app come tutto il resto**: si modifica direttamente, con Claude, su un ramo o su `main` (guida: `docs/GUIDA-LAVORO.md`).
Non esistono script di aggiornamento né versioni da portare da fuori: quello che c'è in `main` è la versione del gioco.
I numeri del gioco non vanno scritti dentro: stanno in `moduli/flappy/functions/lib/flappyConfig.ts`. Dopo ogni modifica: `npm run controlla`.

### Come è fatto il motore

`moduli/flappy/app/gioco/gioco.js` è solo il punto d'ingresso: importa i moduli di `motore/` e `avviaGioco()` chiama l'avvio di ciascuno nell'ordine in cui il gioco li ha sempre eseguiti.
Ogni modulo è un tema (una scena, l'audio, le regole, la piantina…) e ha una **mappa** qui sotto. I moduli si numerano nell'ordine di avvio: il numero serve a trovarli, non a dire chi dipende da chi (si importano a vicenda dove serve).

| Modulo (`moduli/flappy/app/gioco/motore/`) | Cosa contiene | Righe |
| --- | --- | --- |
| `00-fondamenta.js` | Fondamenta: impostazioni, canvas, memoria del browser, lingua, timer, strumenti di disegno, font pixel e canarino. | 452 |
| `01-veicoli-e-meteo.js` | Veicoli (auto, vespe, moto, bici, treni), traffico, stagioni e meteo, ostacoli. | 462 |
| `02-sfondo-cielo-e-citta.js` | Sfondo: cielo, nuvole, colline, case di Modena; Gallucci, Taglio, Duomo e Ghirlandina. | 360 |
| `03-sfondo-teatro-e-terreno.js` | Sfondo: teatro, museo, stadio, strato di mezzo e terreno; scene che si disegnano solo quando servono. | 345 |
| `04-rasterizzazione-e-duomo.js` | Rasterizzazione a fette, ancoraggi e bici parcheggiate; Duomo e teatro da vicino. | 350 |
| `05-scene-palazzina-e-museo.js` | Scene: Palazzina dei Giardini Ducali, esterni del Museo Enzo Ferrari, Duomo in proporzione. | 345 |
| `06-scene-ghirlandina-e-gallucci.js` | Scene: Ghirlandina in proporzione, Duomo di fianco, locali di Via Gallucci. | 343 |
| `07-scene-savage-e-plenaria.js` | Scene: Savage Love, sede ESN, Viali, Largo Garibaldi e maxischermo della Plenaria. | 348 |
| `08-scene-gallucci-taglio-e-ferrari.js` | Scene: folla di Via Gallucci, Via Taglio, Via del Teatro, monumento a Enzo Ferrari. | 429 |
| `09-museo-ferrari-auto-3d.js` | Museo Ferrari e Maserati: auto in stile 3D, sala principale, visitatori e riflessi. | 387 |
| `10-stazione-e-circuito.js` | Stazione (treni e binari), autodromo, commissari di pista e fontane. | 334 |
| `11-stadio-e-tetti.js` | Logo in pixel, sede ESN, stadio Braglia con bandiere e partita, tetti di Modena. | 350 |
| `12-tetti-mercato-e-piazza-xx.js` | Fumo dei tetti, piccioni, ombrelli di Via Battisti, Mercato Albinelli e Piazza XX Settembre. | 399 |
| `13-albinelli-pomposa-e-viali.js` | Mercato Albinelli vivo, Piazza della Pomposa, Foro Boario, Viali (semafori e monumento). | 358 |
| `14-teatri-e-largo-garibaldi.js` | Teatro Storchi, Teatro Comunale, opera e Largo Garibaldi con la fontana. | 368 |
| `15-acetaia.js` | Acetaia: cantina a volta, batterie di botti. | 333 |
| `16-aula-plenaria-e-club.js` | Aula Plenaria, coffee break, festa e club del Social Programme. | 416 |
| `16-osteria-social-venerdi.js` | Social Programme del venerdì all'Osteria Modenese (Bocciofila di Modena): sala con i tavoli, brindisino alla tavolata, karaoke con la Partybag; qui sta anche il furto della mascotte, disegnato in Via Gallucci (08). | 161 |
| `17-persone-esn-e-palazzo-ducale.js` | Persone alte 16 px, festa alla sede ESN, portici con la gente, Palazzo Ducale e Via Farini. | 339 |
| `18-cani-giostra-e-bus.js` | Cani, alberi, Palazzo dei Portici, giostra, Savage Love dal vivo e autobus. | 361 |
| `19-ambulanza-e-tour-in-citta.js` | Ambulanza, autobus, monopattini, tour in città e personaggi di contorno. | 465 |
| `20-musei-e-via-battisti.js` | Quadri dei musei, visitatori, laghetto e Via Battisti in prospettiva. | 486 |
| `21-luci-e-giorno-notte.js` | Luci notturne, ciclo giorno e notte, aggiornamento delle zone e bagliore dello stadio. | 450 |
| `22-disegno-zone.js` | Disegno a livelli: zone, strati, nebbia e piastrelle del terreno. | 181 |
| `23-audio-base.js` | Audio: contesto, volumi, effetti, cinguettio e suoni ambientali dei luoghi. | 203 |
| `24-audio-campioni-e-scene.js` | Audio: campioni veri (clacson, brusio, folla) e suoni delle scene (treni, plenaria, coffee break, veicoli). | 360 |
| `25-stato-e-regole.js` | Stato del gioco: partita, cambio di stato, cuori, volo, urti, punteggio e aggiornamento a ogni fotogramma. | 388 |
| `26-elementi-grafici.js` | Elementi grafici dell'interfaccia: canarino disegnato, pannelli, pulsanti, icone, medaglie e timer. | 142 |
| `27-schermate.js` | Schermate: intro, menu, impostazioni, installazione, come si gioca, HUD e stati di gioco. | 442 |
| `28-rete-e-notifiche.js` | Rete (FC.api): termini, classifica, salvataggio dei punteggi e iscrizione. | 299 |
| `29-piantina.js` | Piantina di Modena: dati, geometria, zoom, tocchi e disegno. | 509 |
| `30-mappa-del-tour-e-form.js` | Mappa del tour, miniature, forma del nome in classifica. | 259 |
| `31-comandi-e-dimensioni.js` | Comandi (tocco e tastiera) e dimensioni dello schermo. | 136 |
| `32-avvio.js` | Ritorno dal pannello admin, ripresa della partita e avvio del ciclo di gioco. | 220 |
| `33-libro-eventi.js` | Libro degli eventi da collezionare (Nono, furti di mascotte e bandiera, Patricia, Brindisino, Envolver, Ettore ed Enea, statua di Pavarotti): sblocco, avviso, libro aperto a due pagine per evento (a sinistra la foto grande animata, con molto sfondo e figure in scala; a destra titolo, luogo e racconto; senza indice) con le pagine che si girano: i disegni della pagina nuova compaiono a giro finito. | 262 |

**Regole per modificare un modulo** (le controlla `app/test/dipendenze.test.ts`):

1. **A livello del file si dichiara soltanto**: funzioni, costanti letterali (numeri, testi, elenchi). Tutto ciò che *fa* qualcosa all'avvio — disegna, chiama funzioni, legge la pagina, `FC`, il browser — va dentro la funzione `inizia…()` del modulo, che il gioco chiama quando FC e la pagina sono pronti. Un modulo importato non deve eseguire nulla (il test lo prova importando tutto senza pagina).
2. **Una variabile condivisa** (per esempio `X`, il contesto su cui si disegna, o `state`) si **legge** da dove si vuole; per **assegnarla da un altro modulo** si usa la funzione `assegna…` che il modulo di origine esporta (`assegnaX(c)` al posto di `X = c`): un import non si può riassegnare.
3. **Un modulo nuovo** si crea con il nome `NN-tema.js` in `motore/`, si importa in `gioco.js` e si chiama la sua funzione `inizia…()` nell'ordine giusto: il test fallisce se se ne dimentica una.
4. **Ogni file resta sotto le 600 righe**: se un modulo cresce, si divide per tema.
5. Niente `eval`, niente Firebase, niente numeri della fisica scritti dentro (vedi le regole sotto).

### Quale file aprire

- Una **scena** (un luogo del tour, le persone, i veicoli): il modulo del luogo nella mappa; l'elenco e l'ordine dei luoghi sono in `20-musei-e-via-battisti.js` (`ROUTE`, `ZONES`).
- **Suoni**: `23-audio-base.js` e `24-audio-campioni-e-scene.js` (i file audio veri vanno in `app/public/gioco/audio/`, ma il modello non li include: vedi `LICENZE-CONTENUTI.md`; se mancano il gioco funziona lo stesso, con i soli suoni sintetizzati).
- **Regole di gioco** (volo, urti, punteggio, stati): `25-stato-e-regole.js`; i numeri in `moduli/flappy/functions/lib/flappyConfig.ts`.
- **Menu, impostazioni, come si gioca, HUD**: `26-elementi-grafici.js` e `27-schermate.js`.
- **Classifica e collegamento al server**: `28-rete-e-notifiche.js` (passa sempre da `FC.api`).
- **Piantina e mappa del tour**: `29-piantina.js` e `30-mappa-del-tour-e-form.js`.

Ultima novità descritta (30/11/2026: Envolver più bassa con dissolvenze lunghe; plenaria senza tiro alla fune; piantina a disco con solo autodromo e acetaia fuori e pianura più ricca; tre volumi nelle impostazioni; morte con amici che cinguettano; più suoni di traffico e clacson dei treni).
