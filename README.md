# Piattaforma PN — modello modulare

Modello della piattaforma per una Piattaforma Nazionale ESN: sito pubblico, area riservata,
Functions, regole Firestore e un generatore che compone tutto dai moduli accesi.

Il profilo predefinito è **neutro** (`edizione/edizione.yaml`): cambia i suoi valori, i testi in
`comunicazione/contenuti/` e i moduli in `edizione/moduli.yaml`. L'edizione 2026 è conservata in
`edizioni/esempio-2026/` e i moduli `esempio-2026` sono spenti per impostazione predefinita.

## Per iniziare

- [docs/NUOVA-EDIZIONE.md](docs/NUOVA-EDIZIONE.md) — creare e personalizzare una nuova edizione.
- [docs/GUIDA-LAVORO.md](docs/GUIDA-LAVORO.md) — lavorare con i comandi guidati.
- [docs/progettazione/](docs/progettazione/LEGGIMI.md) — progetto, piano e rapporto della v1.0 (per chi mantiene il modello).
- [CONTRIBUTING.md](CONTRIBUTING.md) e [SECURITY.md](SECURITY.md) — come contribuire e come segnalare
  un problema di sicurezza.

## Installazione

```bash
npm install
npm --prefix functions install
npm --prefix firebase/test install
```

## Comandi

```bash
npm run valida      # validatore dei contenuti
npm run tipi        # controllo dei tipi
npm run test:veloci # test senza emulatori
npm test            # test completi (emulatori Firebase, Java 21)
npm run build       # sito statico in app/dist
npm run genera      # ricompone generato/ dai moduli accesi
npm run matrice     # prova acceso/spento dei moduli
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

## Struttura

- `app/` — sito Astro, area, pannello, script del client.
- `functions/` — Cloud Functions del nucleo.
- `moduli/<id>/` — un modulo per cartella, con manifesto, componente, Functions, regole e test.
- `edizione/` — profilo attivo (di partenza è quello neutro): valori dell'edizione e scelte di moduli, blocchi, gruppi, import.
- `edizioni/esempio-2026/` — edizione di esempio 2026, da riattivare solo se serve.
- `strumenti/` — generatore, validatore, import e controlli.

## Avvertenze

- Non ci sono dati personali, telefoni o foto di persone.
- Le immagini in `app/public/assets/` non sono incluse: vengono copiate da `comunicazione/immagini/` con `strumenti/copia-asset.mjs`.
- Prima di usare Firebase in produzione crea un progetto tuo, cambia `edizione/firebase.yaml` e imposta
  `PUBLIC_AMBIENTE=prod` con le variabili `PUBLIC_FIREBASE_API_KEY`, `PUBLIC_FIREBASE_AUTH_DOMAIN`,
  `PUBLIC_FIREBASE_PROJECT_ID`, `PUBLIC_FIREBASE_STORAGE_BUCKET`, `PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  e `PUBLIC_FIREBASE_APP_ID`.
- Il codice è distribuito con licenza MIT ([LICENSE](LICENSE)). Testi, immagini, font, audio e contenuti di esempio non sono coperti dalla licenza MIT: vedi [LICENZE-CONTENUTI.md](LICENZE-CONTENUTI.md) e verifica i crediti prima di una pubblicazione reale.
- L'informativa privacy in `app/public/informativa-privacy.pdf` è un modello da sostituire con quella approvata dalla tua associazione prima di usare la piattaforma con persone reali.

## Licenza

Il codice è rilasciato con licenza [MIT](LICENSE). Testi, immagini, font, audio e contenuti di
esempio seguono quanto indicato in [LICENZE-CONTENUTI.md](LICENZE-CONTENUTI.md).

## Stato

`v1.0` — modello modulare con moduli separati, API client, sito a blocchi, edizione neutra,
test e matrice acceso/spento. L'esempio 2026 è disponibile ma spento.
