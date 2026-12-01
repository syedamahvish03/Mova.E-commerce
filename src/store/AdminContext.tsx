import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  authenticateIdentity,
  hasBrandAdminClaim,
  identityErrorMessage,
  observeIdentity,
  signOutIdentity,
} from "@/lib/services/firebaseIdentity";

export interface AdminSession {
  email: string;
  name: string;
}

interface AdminContextValue {
  admin: AdminSession | null;
  signIn: (email: string, password: string) => Promise<{
    ok: boolean;
    errors?: Record<string, string>;
  }>;
  signOut: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminSession | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let active = true;
    return observeIdentity(async (identity) => {
      if (!identity) {
        if (active) setAdmin(null);
        return;
      }
      try {
        const allowed = await hasBrandAdminClaim(identity);
        if (!active) return;
        if (!allowed) {
          // A normal customer session must not be logged out merely because
          // the staff-only provider is also observing Firebase Auth.
          setAdmin(null);
          return;
        }
        const email = identity.email ?? "";
        const name = identity.displayName || email.split("@")[0] || "Atelier Director";
        setAdmin({ email, name });
      } catch {
        if (active) setAdmin(null);
        await signOutIdentity();
      }
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isFirebaseConfigured) {
      return { ok: false, errors: { general: "Atelier sign-in is unavailable until Firebase Authentication is configured. Demo administrator access has been disabled for security." } };
    }
    try {
      const profile = await authenticateIdentity(email.trim(), password);
      const { firebaseAuth } = await import("@/lib/firebase");
      const identity = firebaseAuth?.currentUser;
      if (!identity || !(await hasBrandAdminClaim(identity))) {
        await signOutIdentity();
        setAdmin(null);
        return { ok: false, errors: { general: "This account is not authorized for brand administration." } };
      }
      setAdmin({ email: profile.email, name: [profile.firstName, profile.lastName].filter(Boolean).join(" ") || profile.email.split("@")[0] });
      return { ok: true };
    } catch (error) {
      return { ok: false, errors: { general: identityErrorMessage(error) } };
    }
  }, []);

  const signOut = useCallback(() => {
    setAdmin(null);
    if (isFirebaseConfigured) void signOutIdentity();
  }, []);

  return <AdminContext.Provider value={{ admin, signIn, signOut }}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { admin } = useAdmin();
  const location = useLocation();
  if (!admin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
