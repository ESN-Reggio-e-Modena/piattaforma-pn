# Guida: lavorare sul progetto con Claude, senza errori

Questa guida è scritta per chi non è programmatore. Non devi sapere cos'è Git: ti bastano pochi comandi
e sapere cosa fare se qualcosa si ferma.

Ogni modifica passa dai controlli automatici. Se un controllo fallisce, il lavoro non viene salvato
e il ramo principale resta com'era.

## La prima volta su un computer (una volta sola)

Dopo aver scaricato le novità (`git pull`), scrivi nel terminale, dentro la cartella del progetto:

```bash
npm install
npm --prefix functions install
npm --prefix firebase/test install
```

Serve ad attivare i **controlli automatici**: fermano un Excel, una chiave o un messaggio vuoto prima
che finiscano nel repository. Se non sei sicuro di averli attivi, scrivi `npm run stato`: se non lo
sono te lo dice e ti suggerisce `npm run configura`.

## Il giro in tre passi

```
1. ...lavori con Claude...                     Claude modifica i file
2. npm run salva -- "cosa hai cambiato"        controlla che sia tutto a posto e salva
3. npm run pubblica                            manda su GitHub
```

In qualsiasi momento, se non sai dove sei: **`npm run stato`**. Ti dice in che punto sei e quale
comando scrivere dopo.

Dopo `npm run pubblica` puoi guardare l'esito nella pagina **Actions** di GitHub, nel workflow
**Controlli**: verde = i controlli sono passati; rosso = c'è un errore da correggere.

Questa repository modello non include un workflow che porti il sito online né un'anteprima
automatica. Se la tua organizzazione li configura, compariranno nella pagina Actions.

### Se vuoi far rivedere il lavoro prima di unirlo

Per un lavoro grosso o rischioso usa un ramo tutto tuo, con la richiesta di unione:

```bash
npm run nuovo -- "correzione della sezione Trasporti"
```

Si crea un ramo come `lavoro/correzione-della-sezione-trasporti`, partito dall'ultima versione di
`main`. Poi lavori, `npm run salva`, `npm run pubblica`: il comando ti stampa un indirizzo per
creare la **Pull Request**. Chi rivede il lavoro lo guarda e lo unisce: solo allora entra in `main`.
Nel frattempo i controlli automatici girano sulla Pull Request.

### Lavorare con Claude

Di' a Claude cosa vuoi, in italiano normale. Per esempio:

- «Cambia il testo della home» → i testi pubblici sono in `comunicazione/contenuti/home.yaml`.
- «Accendi la sezione Trasporti» → si sceglie in `edizione/moduli.yaml`.
- «Cambia le date della PN» → si cambiano in `edizione/edizione.yaml`.
- «Aggiungi il programma del sabato» → si modifica `comunicazione/contenuti/programma.yaml`.

Prima di dire «ho finito», chiedi a Claude: **«Controlla che sia tutto a posto»**. Lui lancia
`npm run controlla` e ti dice il risultato.

### Salvare

```bash
npm run salva -- "Aggiunta la sezione Trasporti"
```

Il messaggio spiega, in una frase, **cosa hai cambiato**. Va bene scrivere in italiano normale. Non
vanno bene messaggi come «fix» o «prova».

Il comando fa i controlli rapidi e salva solo se è tutto a posto. Puoi salvare tante volte: ogni
salvataggio è un punto da cui si può tornare indietro.

### Pubblicare e chiedere l'unione (solo se usi un ramo)

```bash
npm run pubblica
```

Su un ramo il comando manda il lavoro su GitHub e ti stampa un **indirizzo**. Aprilo: è la pagina per
creare la **Pull Request** (la richiesta di unione). Compila le due caselle («Cosa cambia»,
«Perché»), conferma, poi avvisa chi rivede.

- GitHub fa partire da solo i **Controlli**. Devono essere tutti verdi.
- **`main` non cambia finché chi rivede non preme «Merge».** Se vuoi correggere qualcosa dopo aver
  pubblicato: lavora, `npm run salva`, `npm run pubblica` di nuovo. La richiesta si aggiorna da sola.
- In questa repository modello non ci sono anteprima o deploy automatici.

## Cosa succede se qualcosa si ferma

I comandi non si fermano mai senza dirti **perché** e **cosa fare**. I casi più comuni:

| Messaggio | Cosa significa | Cosa fare |
| --- | --- | --- |
| «Sei sul ramo main: qui non si salva» | Compare solo se la pubblicazione diretta è limitata a certe persone e tu non ci sei | `npm run nuovo -- "cosa vuoi fare"` (porta con sé le tue modifiche), oppure chiedi a chi gestisce il repository di aggiungerti |
| «Questi file NON vanno salvati» | C'è un Excel, un CSV, un badge, una chiave o un file con dati personali | Togli quel file dalla cartella del progetto, o chiedi a Claude |
| «Il messaggio è troppo corto / generico» | Il messaggio di salvataggio non spiega nulla | Riscrivilo in una frase: cosa hai cambiato |
| «Il controllo … non è riuscito» | C'è un errore nel codice o nei testi | Copia il messaggio d'errore e incollalo a Claude: ti dice cosa correggere |
| «Stai per mandare modifiche direttamente su main» | Compare solo se la pubblicazione diretta è limitata a certe persone e tu non ci sei | Usa un ramo (`npm run nuovo`) e la richiesta di unione |
| «I controlli automatici di Git NON sono attivi» | Su questo computer non hai ancora fatto `npm install` | Scrivi `npm run configura` (una volta sola) |
| «Conflitto» durante `npm run aggiorna` | Le novità di `main` toccano gli stessi punti dei tuoi | Non toccare nulla: ho annullato l'unione. Chiedi a Claude o a chi gestisce il repository |
| Il collegamento a GitHub non funziona | Manca la rete o l'accesso | Controlla la connessione e riprova |

**Quando non sai cosa fare, fermati e chiedi a Claude** incollando il messaggio che vedi. Non
cancellare cartelle, non usare comandi che non conosci.

## Le cose da non fare mai

- **Mai** pubblicare con i controlli saltati o con un controllo rosso: se `npm run salva` si ferma,
  correggi prima.
- **Mai** usare `--force`, `--no-verify` o `PN_PUBBLICA=si`: servono a saltare i controlli, e sono
  per chi gestisce il repository.
- **Mai** salvare file con dati dei partecipanti (nomi, email, telefoni, Excel iscritti, badge) né
  chiavi e password.
- Modifica i file in `comunicazione/` solo se stai lavorando ai contenuti dell'edizione e non
  inserire dati personali.
- **Mai** cancellare la cartella `node_modules` o i file in `app/dist`: si ricreano, ma ti fanno
  perdere tempo.

## Se hai fatto un errore

Quasi tutto si rimedia. Ecco i casi tipici, da dire a Claude con queste parole:

- «Ho cambiato dei file per sbaglio e voglio tornare a come erano prima del mio ultimo salvataggio.»
  (Claude usa `git restore`.)
- «Ho salvato una cosa che non volevo.» (Claude usa `git revert`, che crea un salvataggio che annulla
  quello sbagliato, senza cancellare la storia.)
- «Ho pubblicato per sbaglio.» Se era su un ramo e la Pull Request non è unita, non è successo nulla
  in `main`: chiedi a chi gestisce il repository di chiuderla. Se era su `main`, dillo a Claude:
  crea un salvataggio che annulla quello sbagliato (`git revert`) e lo pubblica.
- «Il sito online è rotto.» Avvisa **subito** chi gestisce il repository e Claude: si annulla l'ultimo
  salvataggio con un `git revert` pubblicato, oppure con «Revert» dalla pagina della Pull Request se
  era stata unita.

## Parole che trovi nei messaggi

| Parola | In parole semplici |
| --- | --- |
| **Ramo** (branch) | Una copia di lavoro tutta tua: puoi cambiare quello che vuoi senza toccare `main` |
| **Salvare** (commit) | Un punto di salvataggio con un messaggio, da cui si può sempre tornare indietro |
| **Pubblicare** (push) | Mandare i tuoi salvataggi su GitHub. Su un ramo non cambia `main` |
| **Pull Request** | La richiesta di mettere il tuo lavoro in `main`. La rivede e la unisce chi gestisce il repository |
| **Merge / unire** | Mettere il tuo lavoro nel ramo `main` |
| **main** | Il ramo principale del progetto |
| **Controlli** | Prove automatiche: se una è rossa, non unire |

## Se usate il modulo di esempio Flappy

- I **numeri** del gioco (gravità, salto, velocità, durata del tour) stanno tutti in
  `moduli/flappy/functions/lib/flappyConfig.ts`. Cambiandoli, il gioco e il controllo anti-barare
  del server restano d'accordo da soli.
- Il **gioco vero** sta in `moduli/flappy/app/gioco/`: `gioco.js` è l'ingresso e la cartella
  `motore/` ha un file per tema. Per sapere quale aprire c'è la mappa in
  `moduli/flappy/FLAPPY-CANARY.md`.
- La **guida tecnica** del gioco è `moduli/flappy/FLAPPY-CANARY.md`.
