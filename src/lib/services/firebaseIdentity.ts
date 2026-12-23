import {
  createUserWithEmailAndPassword,
  getIdTokenResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";

export interface IdentityProfile {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
}

export const isIdentityConfigured = firebaseAuth !== null;

export function observeIdentity(
  callback: (user: User | null) => void,
  onError?: (error: Error) => void
) {
  if (!firebaseAuth) return () => undefined;
  return onAuthStateChanged(firebaseAuth, callback, onError);
}

export async function hasStaffClaim(user: User): Promise<boolean> {
  const token = await getIdTokenResult(user, true);
  return token.claims.brandAdmin === true || token.claims.developer === true;
}

export async function hasBrandAdminClaim(user: User): Promise<boolean> {
  const token = await getIdTokenResult(user, true);
  return token.claims.brandAdmin === true;
}

export async function hasDeveloperClaim(user: User): Promise<boolean> {
  const token = await getIdTokenResult(user, true);
  return token.claims.developer === true;
}

export async function signOutIdentity(): Promise<void> {
  if (firebaseAuth) await signOut(firebaseAuth);
}

/**
 * Creates or refreshes the signed-in customer's basic profile.
 * Role fields are intentionally never written by the client.
 */
export async function syncCustomerProfile(user: User): Promise<void> {
  if (!firestore || !user.email) return;
  const profileRef = doc(firestore, "users", user.uid);
  const existing = await getDoc(profileRef);
  const existingData = existing.exists() ? existing.data() : {};
  const profile = identityProfile(user);

  await setDoc(
    profileRef,
    {
      uid: user.uid,
      email: user.email,
      // Firebase displayName is only an initial value. Never overwrite a
      // customer's saved Firestore names during a later sign-in.
      firstName: typeof existingData.firstName === "string" ? existingData.firstName : profile.firstName,
      lastName: typeof existingData.lastName === "string" ? existingData.lastName : profile.lastName,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function identityProfile(user: User): IdentityProfile {
  const parts = (user.displayName ?? "").trim().split(/\s+/).filter(Boolean);
  return {
    uid: user.uid,
    email: user.email ?? "",
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
}

export async function createIdentity(
  email: string,
  password: string,
  firstName: string,
  lastName: string
): Promise<IdentityProfile> {
  if (!firebaseAuth) throw new Error("Firebase Authentication is not configured.");
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  const displayName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
  await updateProfile(credential.user, { displayName });
  return { uid: credential.user.uid, email: credential.user.email ?? email, firstName: firstName.trim(), lastName: lastName.trim() };
}

export async function authenticateIdentity(
  email: string,
  password: string
): Promise<IdentityProfile> {
  if (!firebaseAuth) throw new Error("Firebase Authentication is not configured.");
  const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
  return identityProfile(credential.user);
}

export async function requestIdentityReset(email: string): Promise<void> {
  if (!firebaseAuth) throw new Error("Firebase Authentication is not configured.");
  await sendPasswordResetEmail(firebaseAuth, email);
}

export function identityErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : "";
  switch (code) {
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/user-disabled": return "This account has been disabled. Contact support.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential": return "The email address or password is incorrect.";
    case "auth/email-already-in-use": return "An account already exists for this email address.";
    case "auth/weak-password": return "Choose a stronger password with at least eight characters.";
    case "auth/too-many-requests": return "Too many attempts. Please wait and try again.";
    case "auth/network-request-failed": return "A network error occurred. Check your connection and try again.";
    case "auth/operation-not-allowed": return "Email and password sign-in is not enabled in Firebase yet.";
    default: return "We couldn't complete that request. Please try again.";
  }
}
