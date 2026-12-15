import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"], fileParallelism: false, testTimeout: 30000,
    env: { GCLOUD_PROJECT: "demo-pn", FIREBASE_STORAGE_BUCKET: "demo-pn.appspot.com" },
  },
});
