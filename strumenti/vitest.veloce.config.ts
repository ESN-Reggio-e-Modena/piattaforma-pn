import { defineConfig } from "vitest/config";

// Controllo rapido: solo i test che NON hanno bisogno degli emulatori Firebase (vedi functions/vitest.veloce.config.ts).
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/importa-consensi.test.ts"],
    fileParallelism: false,
    testTimeout: 30000,
    env: { GCLOUD_PROJECT: "demo-pn", FIREBASE_STORAGE_BUCKET: "demo-pn.appspot.com" },
  },
});
