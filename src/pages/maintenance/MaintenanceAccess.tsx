import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useDeveloper } from "@/store/DeveloperContext";
import { BRAND } from "@/lib/brand";

export function MaintenanceAccess() {
  const { developer, signIn, loading } = useDeveloper();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && developer) navigate("/maintenance", { replace: true });
  }, [developer, loading, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      navigate("/maintenance", { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Maintenance sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f3ed] px-5 py-12 text-[#302b25]">
      <section className="w-full max-w-md border border-[#d9d1c5] bg-[#fbf9f5] p-8 shadow-sm sm:p-10">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#9a7951]">{BRAND.name} · Restricted access</p>
        <h1 className="mt-4 font-serif text-3xl font-light">Maintenance portal</h1>
        <p className="mt-3 text-sm leading-6 text-[#756c61]">
          This private area is reserved for the assigned developer account. Brand administration and customer data are not available here.
        </p>

        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-[10px] uppercase tracking-[0.18em] text-[#756c61]">Developer email</span>
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full border border-[#d9d1c5] bg-transparent px-3 py-3 text-sm outline-none focus:border-[#80613d]"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-[10px] uppercase tracking-[0.18em] text-[#756c61]">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full border border-[#d9d1c5] bg-transparent px-3 py-3 text-sm outline-none focus:border-[#80613d]"
            />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={busy || loading}
            className="w-full bg-[#302b25] px-4 py-3 text-[10px] uppercase tracking-[0.2em] text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Verifying access…" : "Enter maintenance"}
          </button>
        </form>
        <p className="mt-6 text-[11px] leading-5 text-[#8b8175]">
          Access is verified with a server-issued Firebase developer claim. Knowing this URL or having a customer account does not grant access.
        </p>
      </section>
    </main>
  );
}
