# Configurazione dell'edizione

Qui sta **tutto ciò che cambia da una PN all'altra** (nome, date, progetto Firebase, gruppi di persone,
moduli accesi). Il codice non contiene mai questi valori: `npm run genera` li legge da questi file e ne
ricava le costanti usate dal sito, dalle Functions e dalle regole (cartella `generato/`, che non si tocca).

Dopo ogni modifica lancia `npm run valida` e `npm run build`: se un valore è sbagliato, il messaggio dice
quale file e quale campo.

| File | Cosa controlla |
| --- | --- |
| `edizione.yaml` | Nome, sigla, anno, città, date di inizio e fine, fuso orario, dominio, lingue ed email degli organizzatori |
| `firebase.yaml` | Progetto Firebase, regione e bucket. `demo-pn` è il progetto di prova degli emulatori: per un'edizione vera metti il tuo |
| `moduli.yaml` | Quali moduli sono accesi (`acceso: true`) e le opzioni di ciascuno; un modulo spento non compare nell'area |
| `gruppi.yaml` | I gruppi di persone (partecipanti, OC e staff, fee), i loro colori e le categorie dell'Excel che ci finiscono dentro |
| `import.yaml` | Come si chiamano le colonne dell'Excel degli iscritti (la prima intestazione che corrisponde vince) |
| `registro.yaml` | Aree dell'area riservata, sezioni, interruttori del pannello, ruoli e link predefiniti dei documenti |
| `sito.yaml` | Blocchi del sito pubblico e loro ordine (`hero`, `programma`) |

Altre impostazioni dell'edizione, in altre cartelle:

| Dove | Cosa controlla |
| --- | --- |
| `comunicazione/contenuti/*.yaml` | Tutti i testi, in italiano e in inglese |
| `comunicazione/tema/colori.yaml` | I colori del sito. I cinque colori `esn-*` sono quelli ufficiali ESN: non si cambiano |
| `comunicazione/tema/font/` | I font (Lato è il font di testo ESN) |
| `comunicazione/immagini/` | Immagini e loghi (`esn-logo.svg` è il logo ESN del piè di pagina) |
| `app/src/lib/config.ts` | Chiavi **pubbliche** del web (non va modificato: legge le variabili `PUBLIC_FIREBASE_*` e il progetto da `firebase.yaml`) |

## Da sapere

- La **regione** delle Functions è oggi `europe-west1` scritta nel codice delle Functions: cambiare `regione`
  in `firebase.yaml` non basta. Lascia `europe-west1`.
- Le **variabili d'ambiente** (solo per il sito in produzione) sono `PUBLIC_AMBIENTE=prod` e le
  `PUBLIC_FIREBASE_*` elencate in `app/src/lib/config.ts`. Non sono segreti, ma non vanno nella repo.
- Gli **script da terminale** (`strumenti/`) leggono il progetto da `firebase.yaml`: non c'è un nome di
  progetto da cambiare dentro gli script.
- L'**esempio 2026** (`edizioni/esempio-2026/`) è una copia di questi file con i valori del 2026: serve da
  modello, non è attivo.
