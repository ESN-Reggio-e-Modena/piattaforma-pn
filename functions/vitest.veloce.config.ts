import { defineConfig } from "vitest/config";

// Controllo rapido: solo i test che NON hanno bisogno degli emulatori Firebase (sono quelli che girano subito, senza Java).
// I test completi (con gli emulatori) li esegue `npm test` e, a ogni Pull Request, GitHub (.github/workflows/controlli.yml).
// Se aggiungi un test che usa l'emulatore, mettilo anche qui nell'elenco `exclude`.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: [
      "test/accessi.test.ts", "test/anteprimaImport.test.ts", "test/claims.test.ts", "test/confermaImport.test.ts",
      "test/registraConsensi.test.ts", "test/revisione.test.ts", "test/salute.test.ts", "test/moduli/drive-sync/turniGestione.test.ts", "test/sincronizzaFile.test.ts", "test/moduli/drive-sync/sincronizzaFile.test.ts", "test/ruoli.test.ts",
    ],
    fileParallelism: false,
    testTimeout: 20000,
    env: { GCLOUD_PROJECT: "demo-pn", FIREBASE_STORAGE_BUCKET: "demo-pn.appspot.com" },
  },
});
