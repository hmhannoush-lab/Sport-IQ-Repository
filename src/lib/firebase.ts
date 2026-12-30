import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { CustomProvider, initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

declare global {
  // eslint-disable-next-line no-var
  var FIREBASE_APPCHECK_DEBUG_TOKEN: boolean | string | undefined;
}

// Firebase configuration
// 🔑 To get these credentials:
// 1. Go to https://console.firebase.google.com
// 2. Create a new project (or use existing)
// 3. Register a web app
// 4. Copy these values from Project Settings
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "YOUR_API_KEY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "YOUR_AUTH_DOMAIN",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "YOUR_PROJECT_ID",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "YOUR_STORAGE_BUCKET",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "YOUR_MESSAGING_ID",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "YOUR_APP_ID",
};

// Initialize Firebase
let app: FirebaseApp | undefined;
let auth: Auth;
let firestore: Firestore;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  firestore = getFirestore(app);
  // App Check protects the AI coach (Firebase AI Logic) from misuse. It turns on when a
  // reCAPTCHA Enterprise site key is set. In local development a debug token is used
  // instead: register the token printed in the browser console under
  // Firebase console > App Check > Apps > Manage debug tokens.
  const appCheckSiteKey = import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY;
  const appCheckDebugToken = import.meta.env.DEV ? import.meta.env.VITE_APPCHECK_DEBUG_TOKEN : undefined;
  if (appCheckSiteKey || appCheckDebugToken) {
    if (import.meta.env.DEV) {
      globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN = appCheckDebugToken || true;
    }
    initializeAppCheck(app, {
      // With a debug token and no site key (local development), the SDK uses the debug
      // token and never calls this provider.
      provider: appCheckSiteKey
        ? new ReCaptchaEnterpriseProvider(appCheckSiteKey)
        : new CustomProvider({ getToken: () => Promise.reject(new Error("App Check debug mode only")) }),
      isTokenAutoRefreshEnabled: true,
    });
  }
  console.log("✅ Firebase initialized successfully");
} catch (error) {
  console.warn("⚠️ Firebase not configured. Using localStorage only. Set environment variables to enable Firebase.");
}

export { auth, firestore, app };

// Helper to check if Firebase is configured and actually initialized.
// Checking only the config values let callers reach an undefined `auth`/`firestore`
// when initializeApp threw.
export const isFirebaseConfigured = () => {
  return (
    firebaseConfig.apiKey !== "YOUR_API_KEY" &&
    firebaseConfig.projectId !== "YOUR_PROJECT_ID" &&
    auth !== undefined &&
    firestore !== undefined
  );
};
