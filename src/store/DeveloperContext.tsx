import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase";
import {
  authenticateIdentity,
  hasDeveloperClaim,
  identityErrorMessage,
  signOutIdentity,
} from "@/lib/services/firebaseIdentity";

interface DeveloperSession {
  uid: string;
  email: string;
}

interface DeveloperContextValue {
  developer: DeveloperSession | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const DeveloperContext = createContext<DeveloperContextValue | null>(null);

export function DeveloperProvider({ children }: { children: ReactNode }) {
  const [developer, setDeveloper] = useState<DeveloperSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false);
      return;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (identity) => {
      if (!identity) {
        if (active) {
          setDeveloper(null);
          setLoading(false);
        }
        return;
      }

      try {
        const allowed = await hasDeveloperClaim(identity);
        if (active) {
          setDeveloper(allowed ? { uid: identity.uid, email: identity.email ?? "" } : null);
        }
      } catch {
        if (active) setDeveloper(null);
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!firebaseAuth) throw new Error("Firebase Authentication is not configured.");
    try {
      await authenticateIdentity(email, password);
      const identity = firebaseAuth.currentUser;
      if (!identity || !(await hasDeveloperClaim(identity))) {
        await signOutIdentity();
        throw new Error("This account does not have the developer maintenance role.");
      }
      setDeveloper({ uid: identity.uid, email: identity.email ?? email });
    } catch (error) {
      if (error instanceof Error && error.message.includes("developer maintenance role")) throw error;
      throw new Error(identityErrorMessage(error));
    }
  };

  const signOut = async () => {
    await signOutIdentity();
    setDeveloper(null);
  };

  return (
    <DeveloperContext.Provider value={{ developer, loading, signIn, signOut }}>
      {children}
    </DeveloperContext.Provider>
  );
}

export function useDeveloper() {
  const value = useContext(DeveloperContext);
  if (!value) throw new Error("useDeveloper must be used within DeveloperProvider");
  return value;
}

export function RequireDeveloper({ children }: { children: ReactNode }) {
  const { developer, loading } = useDeveloper();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f6f3ed] text-sm text-[#554d43]">Checking maintenance access…</div>;
  }
  if (!developer) return <Navigate to="/maintenance/access" replace />;
  return <>{children}</>;
}
