# Licenze dei contenuti e degli asset

Il codice sorgente e la documentazione tecnica di questa repository sono distribuiti con
licenza **MIT** (vedi [LICENSE](LICENSE)).

La licenza MIT **non copre automaticamente**:

- i testi, le immagini, i PDF e gli altri contenuti di esempio o delle edizioni;
- i font in `comunicazione/tema/font/` (oggi Lato, con licenza SIL Open Font License);
- le immagini e gli altri asset del modulo di esempio `flappy`;
- i loghi, i marchi e i nomi ESN, che appartengono ai rispettivi titolari.

Questi materiali sono inclusi come esempio o come segnaposto e restano soggetti ai diritti dei
rispettivi autori o titolari. Prima di pubblicare un'edizione, sostituisci i contenuti di esempio
con materiali di cui hai i diritti e verifica le licenze di immagini, font, audio e documenti.

Le dipendenze di terze parti (pacchetti npm, strumenti e librerie) restano sotto le rispettive
licenze.

## Cosa non c'è nel modello

Perché non avevano una licenza verificata, **non sono inclusi**:

- i file audio del gioco (`app/public/gioco/audio/`): il motore li cerca, ma se mancano il gioco funziona lo stesso, solo senza quei suoni (restano i suoni sintetizzati). Per averli, mettici file di cui hai i diritti, con i nomi elencati in `moduli/flappy/app/gioco/motore/24-audio-campioni-e-scene.js`;
- il font «TAN Harmoni» del titolo: il sito usa i caratteri di ripiego (Bodoni Moda, Didot, Georgia). Per usarne uno tuo, aggiungi il `.woff2` in `comunicazione/tema/font/` e un `@font-face` in `app/src/styles/sito.css`;
- il font ESN «Kelson Sans» dei titoli del design system: la sua licenza va verificata prima di pubblicarlo fuori da ESN (vedi `~/ESN/design-system/README.md`).
