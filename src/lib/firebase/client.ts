import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  browserLocalPersistence,
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  type Firestore,
} from "firebase/firestore";
import {
  getFirebaseClientConfig,
  isFirebaseConfigured,
  shouldUseFirestoreEmulator,
} from "./config";

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let emulatorsConnected = false;

export function getFirebaseServices(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  googleProvider: GoogleAuthProvider;
} | null {
  if (!isFirebaseConfigured()) return null;

  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(getFirebaseClientConfig());
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
    if (typeof window !== "undefined") {
      void setPersistence(cachedAuth, browserLocalPersistence).catch(() => undefined);
    }
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp);
  }

  if (!emulatorsConnected && shouldUseFirestoreEmulator() && typeof window !== "undefined") {
    emulatorsConnected = true;
    try {
      connectAuthEmulator(cachedAuth, "http://127.0.0.1:9099", { disableWarnings: true });
      connectFirestoreEmulator(cachedDb, "127.0.0.1", 8080);
    } catch {
      // Ignore if already connected during HMR.
    }
  }

  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  return { app: cachedApp, auth: cachedAuth, db: cachedDb, googleProvider };
}
