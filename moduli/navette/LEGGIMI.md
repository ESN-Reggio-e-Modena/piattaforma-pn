# Modulo navette

Renderer della navetta del sabato. Si accende da edizione/moduli.yaml; senza modulo il
Social Programme non mostra la navetta.

Cosa c'è nel modulo:

- `app/modulo.ts`: il riquadro «La tua navetta» (dal campo `navettaSab` del profilo).
- `functions/navette.ts`: legge il foglio «Turni navette» e calcola le corse. Solo librerie, nessuna Function
  (nel manifesto `functions: {}`).
- `functions/drive/navette.ts`: la fonte per drive-sync, che scrive `navettaSab` nei profili. Si aggancia solo se
  drive-sync è acceso (moduli/drive-sync/LEGGIMI.md).
- `test/`: i test della libreria (`functions/`) e della fonte (`drive/`).
