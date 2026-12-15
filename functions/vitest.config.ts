import { defineConfig } from "vitest/config";

// I test girano dentro `firebase emulators:exec`, che imposta le variabili *_EMULATOR_HOST.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 20000,
    env: { GCLOUD_PROJECT: "demo-pn", FIREBASE_STORAGE_BUCKET: "demo-pn.appspot.com" },
  },
});
