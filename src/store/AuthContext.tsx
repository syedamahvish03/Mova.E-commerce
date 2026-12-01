import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AuthUser } from "@/lib/types";
import {
  apiRequestReset,
  apiSignIn,
  apiSignUp,
  type AuthResult,
  type SignUpInput,
} from "@/lib/services/api";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  authenticateIdentity,
  createIdentity,
  identityErrorMessage,
  identityProfile,
  observeIdentity,
  requestIdentityReset,
  signOutIdentity,
} from "@/lib/services/firebaseIdentity";
import { useShop } from "./ShopContext";

interface AuthContextValue {
  user: AuthUser | null;
  authenticated: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  requestReset: (email: string) => Promise<{ ok: boolean; errors?: Record<string, string> }>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const { updateProfile } = useShop();

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return observeIdentity((identity) => {
      const profile = identity ? identityProfile(identity) : null;
      setUser(profile);
      if (profile) updateProfile({ email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
    });
  }, [updateProfile]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!isFirebaseConfigured) {
      if (!import.meta.env.DEV) return { ok: false, errors: { general: "Customer sign-in is not configured yet. Please try again later." } };
      return apiSignIn(email, password);
    }
    try {
      const profile = await authenticateIdentity(email.trim(), password);
      setUser(profile);
      updateProfile({ email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
      return { ok: true, user: profile };
    } catch (error) {
      return { ok: false, errors: { general: identityErrorMessage(error) } };
    }
  }, [updateProfile]);

  const signUp = useCallback(async (input: SignUpInput): Promise<AuthResult> => {
    if (!isFirebaseConfigured) {
      if (!import.meta.env.DEV) return { ok: false, errors: { general: "Customer registration is not configured yet. Please try again later." } };
      return apiSignUp(input);
    }
    try {
      const profile = await createIdentity(input.email.trim(), input.password, input.firstName, input.lastName);
      setUser(profile);
      updateProfile({ email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
      return { ok: true, user: profile };
    } catch (error) {
      return { ok: false, errors: { general: identityErrorMessage(error) } };
    }
  }, [updateProfile]);

  const requestReset = useCallback(async (email: string) => {
    if (!isFirebaseConfigured) {
      if (!import.meta.env.DEV) return { ok: false, errors: { general: "Password recovery is not configured yet." } };
      return apiRequestReset(email);
    }
    try {
      await requestIdentityReset(email.trim());
      return { ok: true };
    } catch (error) {
      return { ok: false, errors: { general: identityErrorMessage(error) } };
    }
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    if (isFirebaseConfigured) void signOutIdentity();
  }, []);

  return (
    <AuthContext.Provider value={{ user, authenticated: user !== null, signIn, signUp, requestReset, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
