// Configurazione web (pubblica: sta comunque nel sito).
// In locale (PUBLIC_AMBIENTE = locale) si usano gli emulatori; in produzione servono le variabili
// PUBLIC_FIREBASE_API_KEY, PUBLIC_FIREBASE_AUTH_DOMAIN, PUBLIC_FIREBASE_PROJECT_ID,
// PUBLIC_FIREBASE_STORAGE_BUCKET, PUBLIC_FIREBASE_MESSAGING_SENDER_ID e PUBLIC_FIREBASE_APP_ID.
import { FIREBASE } from "./edizione";

const locale = {
  apiKey: "chiave-emulatore",
  authDomain: "localhost",
  projectId: FIREBASE.progetto,
  storageBucket: FIREBASE.bucket,
  messagingSenderId: "0",
  appId: "1:0:web:0",
} as const;

const prod = {
  apiKey: (import.meta.env.PUBLIC_FIREBASE_API_KEY as string | undefined) ?? "",
  authDomain: (import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN as string | undefined) ?? `${FIREBASE.progetto}.firebaseapp.com`,
  projectId: (import.meta.env.PUBLIC_FIREBASE_PROJECT_ID as string | undefined) ?? FIREBASE.progetto,
  storageBucket: (import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET as string | undefined) ?? FIREBASE.bucket,
  messagingSenderId: (import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID as string | undefined) ?? "",
  appId: (import.meta.env.PUBLIC_FIREBASE_APP_ID as string | undefined) ?? "",
} as const;

const CONFIG = { prod, locale } as const;
export type Ambiente = keyof typeof CONFIG;
const scelto = import.meta.env.PUBLIC_AMBIENTE as string | undefined;
export const AMBIENTE: Ambiente = scelto && scelto in CONFIG ? (scelto as Ambiente) : "locale";
export const configFirebase = CONFIG[AMBIENTE];
