# v1.0 — Rapporto finale

Data: 15/12/2026 · Repo pubblica: <https://github.com/ESN-Reggio-e-Modena/piattaforma-pn> · Tag: `v1.0.0`

## Cosa contiene

- 25 moduli, di cui 8 generici accesi nel profilo neutro e gli altri disponibili (i moduli `esempio-2026`
  restano spenti di default).
- Edizione neutra predefinita in `edizione/` (2027, “La tua città”); esempio 2026 conservato in
  `edizioni/esempio-2026/`.
- Sito pubblico a blocchi: il profilo neutro mostra `hero` e `programma`.
- Area riservata con sezioni generate dai moduli accesi, conto alla rovescia, gruppi, consensi,
  rooming, intolleranze, trasporti, survival, codice di condotta, contatti, sigle e check-in.
- Pannello `/admin` con schede e link generati in base ai moduli accesi e ai ruoli.
- Functions, regole Firestore/Storage e matrice acceso/spento dei moduli.
- Repo pubblica con un solo commit pulito, tag `v1.0.0`, `CONTRIBUTING.md`, `SECURITY.md`,
  modelli di issue e informativa privacy segnaposto.

## Verifica del 15/12/2026

- Test locali: **409** (Functions 159, regole 28, strumenti 114, app 108).
- Matrice moduli: **27 combinazioni** verdi (tutti, solo nucleo, senza ciascun modulo).
- `npm run valida`, `npm run tipi`, `npm run build`: verdi.
- **Chrome 159** (headless, desktop 1440×1000 e mobile 390×844):
  - sito pubblico in italiano e inglese, conto alla rovescia, programma, cambio lingua, nessun
    overflow orizzontale e nessuna immagine rotta;
  - login errato e recupero password, accesso partecipante/Fee Feste/OC/Staff;
  - consenso al primo accesso con apertura dell'informativa e registrazione tramite Functions;
  - area partecipante, tema Fee Feste, menu a tendina desktop/mobile, ricerca sigle;
  - pannello `/admin` con schede filtrate per moduli accesi e ruoli, Accessi e Ruoli con Functions,
    aggiornamento in tempo reale dei link live;
  - pagina `/gioco` con messaggio dedicato quando il modulo gioco è spento;
  - nessun errore console o richiesta fallita nelle pagine pubbliche e nell'area (a parte il 400
    atteso del login con password errata e la richiesta annullata cambiando pagina).

## Correzioni della revisione

- Corretta l'interpolazione dei testi nelle componenti Astro (prima comparivano `$…` letterali).
- Logo e materiale grafico del profilo neutro senza “Modena 2026”; informativa privacy sostituita
  con un modello neutro; rimossi i link Canva/Drive/Google Sheets 2026 dai valori predefiniti.
- Testi dell'area neutra generici (check-in, rooming, trasporti, contatti, installazione app) e link
  configurabili dal pannello.
- Le sezioni di moduli spenti non compaiono più in area/pannello; il conto alla rovescia è un modulo;
  le intolleranze vengono mostrate nell'area; l'area OC funziona anche senza i moduli alloggi/turni.
- Aggiunti test della formattazione del periodo; il validatore ora cerca le chiavi usate anche nei
  moduli.

## Limiti dichiarati e punti aperti

- I moduli `esempio-2026` e i loro testi/immagini restano nel repository come esempio, spenti.
- Il nucleo contiene ancora librerie e una pagina del gioco; i moduli esempio non sono stati spostati
  in una cartella separata.
- Questa repo modello non contiene workflow di deploy/anteprima né i comandi guidati
  `nuova-edizione`, `nuovo-modulo`, `controlla-edizione`.
- Licenza scelta il 15/12: codice MIT ([LICENSE](../../LICENSE)), contenuti e asset di esempio esclusi e descritti in [LICENZE-CONTENUTI.md](../../LICENZE-CONTENUTI.md).
