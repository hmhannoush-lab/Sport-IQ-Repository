import { initializeApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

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
let app;
let auth: Auth;
let firestore: Firestore;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  firestore = getFirestore(app);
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
