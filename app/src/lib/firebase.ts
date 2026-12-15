// Inizializzazione unica del Firebase JS SDK lato browser.
import { initializeApp } from "firebase/app";
import { browserLocalPersistence, connectAuthEmulator, initializeAuth } from "firebase/auth";
import { connectFunctionsEmulator, getFunctions } from "firebase/functions";
import { connectStorageEmulator, getStorage } from "firebase/storage";
import { AMBIENTE, configFirebase } from "./config";

export const app = initializeApp(configFirebase);
// la sessione resta aperta finché il partecipante non preme "Esci"
export const auth = initializeAuth(app, { persistence: browserLocalPersistence });
// Firestore sta in ./db (caricato solo da chi lo usa)
export const storage = getStorage(app);
// con rete satura non aspettare i 2 minuti di default: si usa la copia in cache
storage.maxOperationRetryTime = 8_000;
export const functions = getFunctions(app, "europe-west1");

if (AMBIENTE === "locale") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}
