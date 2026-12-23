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
import { firebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import {
  authenticateIdentity,
  createIdentity,
  identityErrorMessage,
  hasStaffClaim,
  identityProfile,
  observeIdentity,
  requestIdentityReset,
  signOutIdentity,
  syncCustomerProfile,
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
  const { updateProfile, setAccountId } = useShop();

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return observeIdentity(async (identity) => {
      if (!identity) {
        setUser(null);
        setAccountId(null);
        return;
      }
      try {
        if (await hasStaffClaim(identity)) {
          setUser(null);
          setAccountId(null);
          return;
        }
        const profile = identityProfile(identity);
        setUser(profile);
        setAccountId(identity.uid, { email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
        updateProfile({ email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
        void syncCustomerProfile(identity).catch(() => undefined);
      } catch {
        setUser(null);
        setAccountId(null);
      }
    });
  }, [setAccountId, updateProfile]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!isFirebaseConfigured) {
      if (!import.meta.env.DEV) return { ok: false, errors: { general: "Customer sign-in is not configured yet. Please try again later." } };
      const result = await apiSignIn(email, password);
      if (result.ok && result.user) {
        setUser(result.user);
        setAccountId(null);
        updateProfile({ email: result.user.email, firstName: result.user.firstName, lastName: result.user.lastName });
      }
      return result;
    }
    try {
      const profile = await authenticateIdentity(email.trim(), password);
      const identity = firebaseAuth?.currentUser;
      if (identity && await hasStaffClaim(identity)) {
        await signOutIdentity();
        setAccountId(null);
        return { ok: false, errors: { general: "Staff accounts must use the private atelier sign-in." } };
      }
      setUser(profile);
      setAccountId(profile.uid, { email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
      updateProfile({ email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
      if (identity) void syncCustomerProfile(identity).catch(() => undefined);
      return { ok: true, user: profile };
    } catch (error) {
      return { ok: false, errors: { general: identityErrorMessage(error) } };
    }
  }, [setAccountId, updateProfile]);

  const signUp = useCallback(async (input: SignUpInput): Promise<AuthResult> => {
    if (!isFirebaseConfigured) {
      if (!import.meta.env.DEV) return { ok: false, errors: { general: "Customer registration is not configured yet. Please try again later." } };
      const result = await apiSignUp(input);
      if (result.ok && result.user) {
        setUser(result.user);
        setAccountId(null);
        updateProfile({ email: result.user.email, firstName: result.user.firstName, lastName: result.user.lastName });
      }
      return result;
    }
    try {
      const profile = await createIdentity(input.email.trim(), input.password, input.firstName, input.lastName);
      const identity = firebaseAuth?.currentUser;
      setUser(profile);
      setAccountId(profile.uid, { email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
      updateProfile({ email: profile.email, firstName: profile.firstName, lastName: profile.lastName });
      if (identity) void syncCustomerProfile(identity).catch(() => undefined);
      return { ok: true, user: profile };
    } catch (error) {
      return { ok: false, errors: { general: identityErrorMessage(error) } };
    }
  }, [setAccountId, updateProfile]);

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
    setAccountId(null);
    if (isFirebaseConfigured) void signOutIdentity();
  }, [setAccountId]);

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
