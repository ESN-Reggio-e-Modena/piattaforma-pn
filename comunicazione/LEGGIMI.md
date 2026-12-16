# Comunicazione

Qui ci sono testi, immagini, colori, font e PDF del sito. Niente codice.

## Testi

I testi sono in `contenuti/`: `home.yaml` per il sito pubblico, `programma.yaml` per il programma,
`area.yaml` per l'area riservata e `accesso.yaml` per l'accesso e i consensi.

- Ogni testo ha sempre `it` e `en`.
- Si possono usare `<b>`, `<strong>`, `<em>`, `<i>`, `<br>`, `<a>`, `<span>`, `<small>` e `<u>`;
  nient'altro.
- Niente email o telefoni di persone. Sono ammessi solo i contatti pubblici dell'edizione.
- Se un testo contiene due punti all'inizio o caratteri particolari, mettilo tra virgolette.
- `npm run valida` controlla i file e segnala errori con il nome del file e la riga.

## Programma

`contenuti/programma.yaml` contiene i giorni dell'evento, ognuno con le sue voci: `inizio`,
`titolo` in italiano e inglese, e facoltativi `fine`, `luogo` e `link`. Lo stesso file alimenta il
programma del sito e il riquadro «adesso / dopo» dell'area riservata.

## Area riservata

`contenuti/area.yaml` contiene i testi delle sezioni dell'area. Quali sezioni vede ogni gruppo
dipende dai moduli accesi e dal registro dell'edizione. I link ai documenti si inseriscono dal
pannello `/admin` oppure in `edizione/registro.yaml`, non nei testi pubblici.

## Immagini e PDF

- Immagini in `immagini/`: WebP, PNG o JPG, massimo 2 MB. Per sostituirne una, carica un file con
  lo stesso nome.
- L'informativa privacy del sito è `app/public/informativa-privacy.pdf`: il file nella repository
  modello è un segnaposto da sostituire con quella della tua associazione.
- Non caricare file di codice o archivi (`.js`, `.html`, `.css`, `.zip`, `.xlsx`): il validatore
  li rifiuta.

## Colori e font

`tema/colori.yaml` contiene i colori del sito nel formato `#RRGGBB` (quelli `esn-*` sono i colori ufficiali
ESN: non cambiarli) e `tema/font/` i font utilizzati dal tema (Lato). Il logo ESN è `immagini/esn-logo.svg`.
Per usare un font dei titoli tuo: aggiungi il `.woff2` in `tema/font/`, un `@font-face` in `app/src/styles/sito.css` e il nome in `--display`.

## Cosa non si fa qui

Nuove sezioni, animazioni e cambi di comportamento vanno proposti come issue o modifiche al codice.
Non inserire dati personali, chiavi o segreti.
