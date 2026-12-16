# Modulo Rooming

Sezione dell'area: contenuto in app/Sezione.astro. Si accende con acceso: true in edizione/moduli.yaml.

La fonte per drive-sync sta in `functions/drive/rooming.ts` (con il test in `test/drive/`): legge il foglio del
rooming e scrive l'alloggio nei profili. Si aggancia solo se drive-sync è acceso (moduli/drive-sync/LEGGIMI.md).
La logica del rooming (`lib/rooming.ts`, `roomingExcel.ts`) resta nel nucleo perché la usano anche pack-fee e colazioni.
