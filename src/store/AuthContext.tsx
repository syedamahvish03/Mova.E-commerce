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
import { useShop } from "./ShopContext";

/* ————————————————————————————————————————————————
   MOVA · mock authentication
   Frontend-only sessions for Phase 1. `apiSignIn` /
   `apiSignUp` mirror the future auth endpoints; the
   provider itself will be swapped for real session
   management without touching the UI.
   ———————————————————————————————————————————————— */

interface AuthContextValue {
  user: AuthUser | null;
  authenticated: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  requestReset: (email: string) => Promise<{ ok: boolean; errors?: Record<string, string> }>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "mova-auth-v1";

const loadUser = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AuthUser;
  } catch {
    /* fresh session */
  }
  return null;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(loadUser);
  const { updateProfile } = useShop();

  useEffect(() => {
    try {
      if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
  }, [user]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const result = await apiSignIn(email, password);
      if (result.ok && result.user) {
        setUser(result.user);
        updateProfile({
          email: result.user.email,
          firstName: result.user.firstName || undefined,
        });
      }
      return result;
    },
    [updateProfile]
  );

  const signUp = useCallback(
    async (input: SignUpInput): Promise<AuthResult> => {
      const result = await apiSignUp(input);
      if (result.ok && result.user) {
        setUser(result.user);
        updateProfile({
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
        });
      }
      return result;
    },
    [updateProfile]
  );

  const requestReset = useCallback(
    async (email: string) => apiRequestReset(email),
    []
  );

  const signOut = useCallback(() => {
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authenticated: user !== null,
        signIn,
        signUp,
        requestReset,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
