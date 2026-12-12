import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from "firebase/auth";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  Timestamp
} from "firebase/firestore";
import { auth, firestore, isFirebaseConfigured } from "./firebase";

// User data type
export interface FirebaseUser {
  uid: string;
  email: string;
  username: string;
  createdAt: string;
  lastLogin: string;
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Register a new user with Firebase Authentication
 */
export const registerWithFirebase = async (
  username: string,
  email: string,
  password: string
): Promise<FirebaseUser | null> => {
  if (!isFirebaseConfigured()) {
    console.warn("Firebase not configured, skipping cloud registration");
    return null;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Save user data to Firestore
    const firebaseUser: FirebaseUser = {
      uid: user.uid,
      email: user.email || email,
      username,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    };

    await setDoc(doc(firestore, "users", user.uid), firebaseUser);
    console.log("✅ User registered in Firebase");
    return firebaseUser;
  } catch (error: unknown) {
    console.error("Firebase registration error:", errorMessage(error));
    throw error;
  }
};

/**
 * Sign in with Firebase Authentication
 */
export const signInWithFirebase = async (
  email: string,
  password: string
): Promise<FirebaseUser | null> => {
  if (!isFirebaseConfigured()) {
    console.warn("Firebase not configured, skipping cloud login");
    return null;
  }

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update last login
    const lastLogin = new Date().toISOString();
    if (user.uid) {
      await updateDoc(doc(firestore, "users", user.uid), { lastLogin });
    }

    // Use the profile saved at registration; fall back to the email prefix
    // only if the profile document is missing.
    const snap = user.uid ? await getDoc(doc(firestore, "users", user.uid)) : null;
    const stored = snap?.exists() ? (snap.data() as Partial<FirebaseUser>) : null;

    console.log("✅ User signed in with Firebase");
    return {
      uid: user.uid,
      email: user.email || email,
      username: stored?.username || email.split("@")[0],
      createdAt: stored?.createdAt || lastLogin,
      lastLogin,
    };
  } catch (error: unknown) {
    console.error("Firebase login error:", errorMessage(error));
    throw error;
  }
};

/**
 * Sign out from Firebase
 */
export const signOutFromFirebase = async () => {
  if (!isFirebaseConfigured()) {
    console.warn("Firebase not configured, skipping cloud logout");
    return;
  }

  try {
    await signOut(auth);
    console.log("✅ User signed out from Firebase");
  } catch (error: unknown) {
    console.error("Firebase logout error:", errorMessage(error));
  }
};

/**
 * Save user data to Firestore
 */
export const saveUserDataToFirebase = async (uid: string, data: Record<string, unknown>) => {
  if (!isFirebaseConfigured()) return;

  try {
    // setDoc with merge creates the document if it is missing; updateDoc would fail.
    await setDoc(doc(firestore, "users", uid), { data, lastUpdated: Timestamp.now() }, { merge: true });
    console.log("✅ User data saved to Firebase");
  } catch (error: unknown) {
    console.error("Firebase save error:", errorMessage(error));
  }
};

/**
 * Load user data from Firestore
 */
export const loadUserDataFromFirebase = async (uid: string) => {
  if (!isFirebaseConfigured()) return null;

  try {
    const docSnap = await getDoc(doc(firestore, "users", uid));
    if (docSnap.exists()) {
      console.log("✅ User data loaded from Firebase");
      return docSnap.data();
    }
    return null;
  } catch (error: unknown) {
    console.error("Firebase load error:", errorMessage(error));
    return null;
  }
};

/**
 * Listen for auth state changes
 */
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  if (!isFirebaseConfigured()) {
    callback(null);
    return () => {};
  }

  return onAuthStateChanged(auth, callback);
};

/**
 * Get current user
 */
export const getCurrentUser = (): User | null => {
  if (!isFirebaseConfigured()) return null;
  return auth.currentUser;
};
