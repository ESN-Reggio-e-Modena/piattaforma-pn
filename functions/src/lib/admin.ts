// Inizializzazione unica dell'Admin SDK, condivisa da tutte le funzioni.
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

export const app = getApps()[0] ?? initializeApp(
  process.env.FIREBASE_STORAGE_BUCKET ? { storageBucket: process.env.FIREBASE_STORAGE_BUCKET } : undefined,
);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const bucket = getStorage(app).bucket();
// Riesportati per gli script in strumenti/, così usano la stessa copia di firebase-admin.
export { FieldValue, Timestamp } from "firebase-admin/firestore";
