import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Navigate, useLocation } from "react-router-dom";

/* ————————————————————————————————————————————————
   MOVA Atelier · mock admin authentication
   Frontend-only for Phase 1. The signIn signature
   mirrors the future Supabase admin auth call; only
   this provider changes when the backend arrives.
   ———————————————————————————————————————————————— */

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

const STORAGE_KEY = "mova-admin-session-v1";
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const loadSession = (): AdminSession | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AdminSession;
  } catch {
    /* fresh session */
  }
  return null;
};

export function AdminProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminSession | null>(loadSession);

  useEffect(() => {
    try {
      if (admin) localStorage.setItem(STORAGE_KEY, JSON.stringify(admin));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
  }, [admin]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      await new Promise((r) => setTimeout(r, 850));
      const errors: Record<string, string> = {};
      if (!EMAIL_RE.test(email.trim()))
        errors.email = "Enter a valid email address.";
      if (password.length < 6)
        errors.password = "Passwords are at least six characters.";
      if (Object.keys(errors).length > 0) return { ok: false, errors };

      const handle = email
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .trim();
      const name = handle
        ? handle.charAt(0).toUpperCase() + handle.slice(1)
        : "Atelier Director";
      setAdmin({ email: email.trim(), name });
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(() => setAdmin(null), []);

  return (
    <AdminContext.Provider value={{ admin, signIn, signOut }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}

/** Protects the atelier administration behind the mock session. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { admin } = useAdmin();
  const location = useLocation();
  if (!admin) {
    return (
      <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
    );
  }
  return <>{children}</>;
}
