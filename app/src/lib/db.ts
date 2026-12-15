// Firestore separato da lib/firebase.ts: è il pezzo più pesante dell'SDK. Admin e area lo importano quando serve;
// l'area solo dopo l'accesso, così il login non contende la banda al resto della pagina.
import {
  connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
} from "firebase/firestore";
import { AMBIENTE } from "./config";
import { app } from "./firebase";

// cache locale: le riaperture leggono dal telefono, anche offline
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
if (AMBIENTE === "locale") connectFirestoreEmulator(db, "127.0.0.1", 8080);
