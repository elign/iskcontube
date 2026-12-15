import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  getPublicFirebaseConfig,
  isFirebaseClientConfigured,
} from "@/lib/config/public-env";

let cachedApp: FirebaseApp | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp;

  if (getApps().length > 0) {
    cachedApp = getApp();
    return cachedApp;
  }

  const config = getPublicFirebaseConfig();
  if (!config) {
    throw new Error(
      "Firebase client configuration is missing. Check NEXT_PUBLIC_FIREBASE_* environment variables."
    );
  }

  cachedApp = initializeApp(config);
  return cachedApp;
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

export { isFirebaseClientConfigured };
