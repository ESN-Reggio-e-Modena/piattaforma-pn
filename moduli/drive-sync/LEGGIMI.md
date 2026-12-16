# Modulo drive-sync

Il motore che legge i fogli Drive dell'OC e del WG e li scrive su Firestore, in automatico ogni 5 minuti
(oppure subito, con «Aggiorna ora» nel pannello). Si accende da `edizione/moduli.yaml`.

Il motore non sa niente di turni, alloggi o navette: si occupa di Drive (sola lettura), del blocco di sicurezza
(se il file ha meno della metà dei dati attuali non scrive, salvo «Aggiorna comunque»), del lease (una sola
lettura alla volta per file) e del pannello «File da Drive». Cosa leggere e cosa scrivere lo decidono le
**fonti**, che portano i moduli.

## Le fonti dei moduli

Una fonte sta nel modulo che possiede i dati: `moduli/<modulo>/functions/drive/<nome>.ts` ed esporta `fonte`
(il tipo `Fonte` è in `functions/aiuti.ts`). Il modulo la dichiara nel suo `modulo.yaml`:

```yaml
fontiDrive:
  - id: turni
    file: drive/turni.ts
```

`npm run genera` mette nel motore solo le fonti dei moduli accesi (`fonti.generata.ts`, non si modifica). Se
drive-sync è spento, la cartella `drive/` dei moduli non viene nemmeno copiata, e se un modulo è spento la sua
fonte sparisce dal pannello. I test di una fonte stanno in `moduli/<modulo>/test/drive/` e valgono solo con
drive-sync acceso.

Un modulo che porta solo la fonte (senza Function proprie) non ha bisogno di `functions:` nel manifesto, ma se la
sua fonte importa una libreria dello stesso modulo (per esempio `../navette.js`) deve dichiarare `functions: {}`,
altrimenti `functions/` non viene copiata per intero e la compilazione fallisce. L'`id` di una fonte ha solo lettere
e cifre (`alloggiOc`, non `alloggi-oc`): è anche il nome del documento `impostazioni/{id}`.

Fonti già presenti: `turni` (Bibbia OC/Staff), `rooming`, `alloggiOc` (alloggi e cene OC), `navette`.
Per una nuova fonte copia quella più simile (`moduli/navette/functions/drive/navette.ts` è la più corta). Una
fonte può avere `rilettura: false` (si rilegge solo quando il file cambia), `senzaAlias` e `soloOrganizzatore`
(link e «Aggiorna ora» solo per l'organizzazione).

I dati di ogni fonte stanno in `impostazioni/<id>` (configurazione e ultimo esito, chiuso ai client) e
`report/<id>`.
