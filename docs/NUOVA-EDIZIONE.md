# Nuova edizione

Questa repository è il modello di una Piattaforma Nazionale: sito pubblico, area riservata, pannello
organizzatori e Functions. Non è legata a una città o a un anno. Il profilo attivo è in `edizione/`;
l'esempio 2026 è in `edizioni/esempio-2026/` e i moduli `esempio-2026` sono spenti.

## 1. Crea la tua copia

1. Su GitHub apri la repository del modello e premi **Use this template** → **Create a new repository**.
2. Scegli l'organizzazione e un nome, per esempio `pn-2027`. Per un'edizione reale è consigliata una
   repository **privata**: contiene i testi e i contatti della tua PN.
3. Clona la repository sul computer ed entra nella cartella.
4. Installa le dipendenze:

```bash
npm install
npm --prefix functions install
npm --prefix firebase/test install
```

## 2. Scegli i valori dell'edizione

Il modo più semplice è la procedura guidata:

```bash
npm run nuova-edizione
```

Ti fa le domande una alla volta (nome, sigla, città, date, dominio, email, progetto Firebase…), propone un
valore dove può (premi Invio per accettarlo), ti dice in italiano cosa non va in una risposta e prima di
scrivere mostra il riepilogo e chiede conferma. Scrive `edizione/edizione.yaml`, `edizione/firebase.yaml` e
`.firebaserc`, poi ti elenca i passi successivi (creare il progetto Firebase, `npm run genera`, ecc.). Non
tocca moduli, testi o grafica. Puoi rilanciarla quante volte vuoi. Per usarla senza terminale (per esempio da
Claude) dai ogni valore come `--nome="PN Bologna" --sigla=PN …` più `--conferma`.

A mano, i file da guardare sono:

- Tutti questi file sono spiegati in `edizione/LEGGIMI.md`.
- `edizione/edizione.yaml`: nome, sigla, anno, città, date di inizio e fine, fuso orario, dominio,
  lingue ed email degli organizzatori.
- `edizione/firebase.yaml`: progetto, regione e bucket Firebase. Per le prove locali va bene
  `demo-pn`; per la pubblicazione usa un progetto tuo.
- `edizione/gruppi.yaml`: categorie di partecipanti, OC e staff. Gli identificativi dei gruppi
  `partecipante`, `oc` e `fee` sono fissi; le categorie sono personalizzabili.
- `edizione/import.yaml`: nomi delle colonne dei fogli iscritti.
- `edizione/registro.yaml`: aree, ruoli del pannello e link predefiniti dei documenti.
- `edizione/sito.yaml`: blocchi del sito pubblico. Qui sono disponibili `hero` e `programma`.

## 3. Personalizza testi e grafica

- I testi sono in `comunicazione/contenuti/`: `home.yaml`, `programma.yaml`, `area.yaml` e
  `accesso.yaml`. Ogni testo ha una versione italiana (`it`) e una inglese (`en`).
- I colori sono in `comunicazione/tema/colori.yaml` (i cinque colori `esn-*` sono quelli ufficiali ESN: non cambiarli); i font in `comunicazione/tema/font/` (Lato è il font ESN di testo).
- Il logo ESN (`comunicazione/immagini/esn-logo.svg`) compare nel piè di pagina: lascialo. Sostituisci invece il logo della tua PN (`logo-pn.svg`, `marchio.svg`).
- Le immagini sono in `comunicazione/immagini/`: sostituiscile mantenendo i nomi dei file usati
  dalle sezioni che vuoi mostrare.
- **Informativa privacy:** `app/public/informativa-privacy.pdf` è un modello da sostituire con
  l'informativa approvata dalla tua associazione. Aggiorna anche `versioneInformativa` in
  `comunicazione/contenuti/accesso.yaml` quando cambi il documento.
- Non inserire nel repository dati personali, telefoni, foto di persone, chiavi o password.

## 4. Scegli i moduli

In `edizione/moduli.yaml` accendi solo i moduli che servono. I moduli spenti non aggiungono sezioni
all'area né comandi al pannello. I moduli `esempio-2026` restano spenti salvo che tu voglia
partire dall'esempio.

Per un modulo tuo, che il modello non ha:

```bash
npm run nuovo-modulo -- "Mensa sociale"
```

Crea `moduli/mensa-sociale/` con il manifesto, i testi in italiano e inglese, un componente per la sezione
dell'area e un `LEGGIMI.md`, e si può accendere subito (`--accendi`) per vederlo con `npm run dev`. La sezione
parte in fondo all'area; con `--gruppi=oc,fee` la vedono solo quei gruppi, con `--ordine=35` la sposti.
Una scheda del pannello, Functions, regole e collezioni si aggiungono dopo, nel `modulo.yaml`: guarda
`moduli/prova/` (scheda del pannello, Functions, regole, collezioni) e, per un file da leggere da Drive,
`moduli/navette/` (la fonte più corta).

Ogni modulo ha il suo `modulo.yaml` e un `LEGGIMI.md` con le istruzioni; `npm run moduli` mostra
quali sono accesi, spenti o in attesa di dipendenze.

## 5. Controlla e costruisci

```bash
npm run valida       # testi, email, link e chiavi dei contenuti
npm run controlla-edizione  # residui: valori d'esempio, segnaposto, nomi e link del 2026
npm run tipi         # controllo dei tipi
npm test             # test completi con gli emulatori Firebase (serve Java 21)
npm run build        # sito statico in app/dist
npm run matrice      # prova i moduli accesi e spenti
```

`npm run controlla-edizione` è il cacciatore di residui: è solo un avviso, non blocca mai la pubblicazione. Elenca, con file e riga, ciò che hai dimenticato di
cambiare (valori d'esempio in `edizione/`, segnaposto «DA FORNIRE», nomi e date del 2026, telefoni ed email
personali, link a Canva, Drive o Google Forms). Guarda `edizione/`, i contenuti, l'app e i soli moduli accesi.
Se una riga è giusta così, scrivi `controlla-edizione: ok` in un commento sulla stessa riga (nei file JSON, che
non hanno commenti, non si può: spostane il valore in un file YAML).

Per lo sviluppo locale con gli emulatori e il sito in continua ricarica c'è `npm run dev`.

## 6. Firebase e pubblicazione

Per un'edizione reale:

1. Crea un progetto Firebase tuo e attiva Authentication (email/password), Firestore, Storage,
   Functions e Hosting.
2. Inserisci i suoi identificativi in `edizione/firebase.yaml`, poi rigenera con `npm run genera`.
3. Per il sito in produzione imposta `PUBLIC_AMBIENTE=prod` e le variabili
   `PUBLIC_FIREBASE_API_KEY`, `PUBLIC_FIREBASE_AUTH_DOMAIN`, `PUBLIC_FIREBASE_PROJECT_ID`,
   `PUBLIC_FIREBASE_STORAGE_BUCKET`, `PUBLIC_FIREBASE_MESSAGING_SENDER_ID` e
   `PUBLIC_FIREBASE_APP_ID`.
4. Questa repository modello **non contiene un workflow di deploy automatico** né chiavi di servizio:
   la pubblicazione si configura nella repository dell'edizione secondo le regole della tua
   organizzazione. Non salvare mai chiavi o segreti nella repository.

## Esempio 2026

L'edizione 2026 è conservata in `edizioni/esempio-2026/`: copia i suoi file in `edizione/` e
`comunicazione/contenuti/programma.yaml`, poi accendi in `edizione/moduli.yaml` i moduli
`esempio-2026` che servono. Attenzione: è un esempio storico e contiene riferimenti al 2026.
