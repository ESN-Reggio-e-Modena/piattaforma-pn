# Contribuire

Grazie per voler migliorare la Piattaforma PN. Questo repository è il modello usato dalle varie
Piattaforme Nazionali; le modifiche devono restare generiche e non contenere dati di una singola
edizione.

## Segnalazioni e proposte

- Usa i modelli di issue disponibili su GitHub per segnalare un bug o proporre un modulo.
- Per problemi di sicurezza segui [SECURITY.md](SECURITY.md) e non aprire una issue pubblica.
- Prima di aprire una Pull Request grossa, apri una issue per confrontare l'approccio.

## Modifiche al codice o ai moduli

1. Crea un ramo dal ramo `main` aggiornato.
2. Mantieni i moduli in `moduli/<id>/` e l'edizione in `edizione/`; non modificare a mano `generato/`.
3. Scrivi codice, commenti, messaggi di errore e messaggi di commit in italiano.
4. Aggiungi o aggiorna i test: una correzione senza un test che prima fallisce non è completa.
5. Esegui i controlli indicati nel README (almeno `npm run valida`, `npm run tipi`, `npm test`,
   `npm run build`; se tocchi i moduli, anche `npm run matrice`).
6. Apri una Pull Request compilando il modello e descrivendo cosa cambia e perché.

## Dati e segreti

- Non inserire dati personali, email o telefoni di persone, foto di partecipanti, chiavi di servizio,
  token o file `.env`.
- I testi delle edizioni di esempio e i dati dimostrativi devono usare nomi e indirizzi fittizi
  (per esempio `example.org`).
- Alcune immagini e font possono avere licenze proprie: verifica i diritti prima di aggiungerne.

## Contenuti e guide

- I testi e le immagini dell'edizione stanno in `comunicazione/`; i testi dell'area sono in
  `comunicazione/contenuti/`.
- Le guide per le squadre sono in `docs/`: aggiornale quando cambia un procedimento.
