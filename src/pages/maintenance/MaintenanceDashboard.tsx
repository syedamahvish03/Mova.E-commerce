import { useCallback, useEffect, useState } from "react";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { firestore, isFirebaseConfigured } from "@/lib/firebase";
import { useDeveloper } from "@/store/DeveloperContext";
import { BRAND } from "@/lib/brand";

type HealthState = "checking" | "connected" | "unavailable" | "not-configured";

export function MaintenanceDashboard() {
  const { developer, signOut } = useDeveloper();
  const navigate = useNavigate();
  const [health, setHealth] = useState<HealthState>("checking");
  const [checkedAt, setCheckedAt] = useState<string>("");

  const checkFirestore = useCallback(async () => {
    setHealth("checking");
    if (!firestore || !isFirebaseConfigured) {
      setHealth("not-configured");
      return;
    }
    try {
      await getDocs(query(collection(firestore, "products"), limit(1)));
      setHealth("connected");
    } catch {
      setHealth("unavailable");
    }
    setCheckedAt(new Date().toLocaleString());
  }, []);

  useEffect(() => {
    void checkFirestore();
  }, [checkFirestore]);

  const leave = async () => {
    await signOut();
    navigate("/maintenance/access", { replace: true });
  };

  const healthLabel = {
    checking: "Checking",
    connected: "Connected",
    unavailable: "Unavailable or access denied",
    "not-configured": "Not configured",
  }[health];

  return (
    <main className="min-h-screen bg-[#f6f3ed] px-5 py-10 text-[#302b25] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-start justify-between gap-5 border-b border-[#d9d1c5] pb-7">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#9a7951]">{BRAND.name} · Private maintenance</p>
            <h1 className="mt-3 font-serif text-3xl font-light sm:text-4xl">System health</h1>
            <p className="mt-2 text-sm text-[#756c61]">Signed in as {developer?.email}</p>
          </div>
          <button onClick={leave} className="border border-[#cfc5b7] px-4 py-2 text-[10px] uppercase tracking-[0.18em] hover:border-[#302b25]">
            Sign out
          </button>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <article className="border border-[#d9d1c5] bg-[#fbf9f5] p-6">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8b8175]">Firebase project</p>
            <p className="mt-3 break-all text-sm">{import.meta.env.VITE_FIREBASE_PROJECT_ID || "Not configured"}</p>
            <p className="mt-2 text-xs text-[#8b8175]">Client configuration only; no private service-account key is exposed.</p>
          </article>
          <article className="border border-[#d9d1c5] bg-[#fbf9f5] p-6">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8b8175]">Firestore connectivity</p>
            <p className="mt-3 text-sm">{healthLabel}</p>
            {checkedAt && <p className="mt-2 text-xs text-[#8b8175]">Checked {checkedAt}</p>}
            <button onClick={() => void checkFirestore()} className="mt-4 text-[10px] uppercase tracking-[0.16em] text-[#9a7951] underline underline-offset-4">
              Run check again
            </button>
          </article>
          <article className="border border-[#d9d1c5] bg-[#fbf9f5] p-6">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8b8175]">Maintenance role</p>
            <p className="mt-3 text-sm">Developer · restricted</p>
            <p className="mt-2 text-xs leading-5 text-[#8b8175]">Read-only technical diagnostics. No product, price, stock, order, or customer-profile administration.</p>
          </article>
          <article className="border border-[#d9d1c5] bg-[#fbf9f5] p-6">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8b8175]">Storage capability</p>
            <p className="mt-3 text-sm">Firebase Spark · no Cloud Storage</p>
            <p className="mt-2 text-xs leading-5 text-[#8b8175]">Product images must use hosted HTTPS URLs until a free storage provider is selected and verified.</p>
          </article>
        </section>

        <div className="mt-8 border border-[#d9d1c5] bg-[#eee8de] p-5 text-xs leading-6 text-[#756c61]">
          This dashboard reports only checks that the browser can safely perform. It does not claim to monitor server logs, payment webhooks, or background jobs; those require the trusted backend and hosting environment.
        </div>
      </div>
    </main>
  );
}
