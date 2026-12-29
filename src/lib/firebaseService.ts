import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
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

/** Turn a Firebase Auth error into a message a user can act on. */
export const describeAuthError = (error: unknown): string => {
  const code = (error as { code?: string } | null)?.code ?? "";
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return "Email or password is incorrect.";
    case "auth/invalid-email":
      return "That email address isn't valid.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
};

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

    // The Auth account already exists at this point, so a failed profile write
    // must not fail registration (the user could not retry: the email is taken).
    try {
      await setDoc(doc(firestore, "users", user.uid), firebaseUser);
    } catch (cloudError: unknown) {
      console.warn("Could not save Firebase profile:", errorMessage(cloudError));
    }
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
    // The sign-in already succeeded; a profile read/write problem must not fail it.
    const lastLogin = new Date().toISOString();
    let stored: Partial<FirebaseUser> | null = null;
    try {
      await updateDoc(doc(firestore, "users", user.uid), { lastLogin });
      const snap = await getDoc(doc(firestore, "users", user.uid));
      stored = snap.exists() ? (snap.data() as Partial<FirebaseUser>) : null;
    } catch (cloudError: unknown) {
      console.warn("Could not read Firebase profile:", errorMessage(cloudError));
    }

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
 * Emails a password reset link. Firebase answers the same way whether or not
 * the address has an account, so the UI can't be used to find out who has one.
 */
export const sendPasswordResetWithFirebase = async (email: string): Promise<void> => {
  if (!isFirebaseConfigured()) throw new Error("Firebase is not configured");
  await sendPasswordResetEmail(auth, email);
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
