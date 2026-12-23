import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAdmin } from "@/store/AdminContext";
import { BRAND } from "@/lib/brand";
import { SmartImage } from "@/components/ui/SmartImage";
import { IconEye, IconEyeOff, IconLock, IconStore } from "@/components/ui/icons";
import { cn } from "@/utils/cn";
import atelierImg from "@/assets/atelier.jpg";

/* ————————————————————————————————————————————————
   MOVA Atelier · Firebase custom-claim administration sign-in.
   Customer accounts cannot enter the private atelier.
   ———————————————————————————————————————————————— */

export function AdminLogin() {
  const { admin, signIn } = useAdmin();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (admin) return <Navigate to="/admin" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await signIn(email, password);
    setBusy(false);
    if (!res.ok) {
      setErrors(res.errors ?? {});
      return;
    }
    navigate("/admin", { replace: true });
  };

  const field = (name: string, value: string) => {
    setErrors((er) => {
      const next = { ...er };
      delete next[name];
      return next;
    });
    if (name === "email") setEmail(value);
    if (name === "password") setPassword(value);
  };

  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-[1.05fr_1fr]">
      {/* Editorial panel */}
      <div className="relative hidden lg:block">
        <SmartImage src={atelierImg} alt="" className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/20 to-ink/30" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-ivory">
          <p className="label-luxe text-ivory/70">{BRAND.name} Atelier · Administration</p>
          <p className="serif mt-4 max-w-md text-3xl font-light italic leading-[1.35]">
            “The house runs on what the customer never sees. This is where it
            begins.”
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 0.61, 0.36, 1] }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="serif text-2xl font-semibold uppercase tracking-[0.4em] text-espresso">
                  {BRAND.name}
                </p>
                <p className="label-caps mt-1.5 text-bronze">Atelier administration</p>
              </div>
              <Link
                to="/"
                className="label-caps flex items-center gap-2 text-espresso/55 transition-colors hover:text-espresso"
              >
                <IconStore className="h-4 w-4" /> Storefront
              </Link>
            </div>

            <h1 className="serif mt-12 text-4xl font-medium leading-[1.1] text-espresso md:text-5xl">
              Enter the atelier.
            </h1>
            <p className="mt-4 text-[13.5px] font-light leading-[1.85] text-espresso/60">
              Private access for the people who manage the catalogue. Only an
              account provisioned with the Firebase brand-admin permission can enter.
            </p>

            <form onSubmit={submit} noValidate className="mt-10 space-y-5">
              {errors.general && (
                <div role="alert" className="border border-[#9a4b3a] bg-[#f3e4dd] px-5 py-4 text-[13px] font-light text-[#7c3526]">
                  {errors.general}
                </div>
              )}
              <div>
                <label htmlFor="admin-email" className="label-caps text-espresso/50">
                  Email address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => field("email", e.target.value)}
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  className={cn(
                    "mt-2 w-full border bg-parchment px-4 py-3.5 text-[14px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none",
                    errors.email ? "border-[#9a4b3a]" : "border-linedark"
                  )}
                  placeholder="owner@yourbrand.com"
                />
                {errors.email && (
                  <p className="mt-1.5 text-[11.5px] font-light text-[#8a4030]">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="admin-password" className="label-caps text-espresso/50">
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="admin-password"
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => field("password", e.target.value)}
                    autoComplete="current-password"
                    aria-invalid={!!errors.password}
                    className={cn(
                      "w-full border bg-parchment px-4 py-3.5 pr-12 text-[14px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none",
                      errors.password ? "border-[#9a4b3a]" : "border-linedark"
                    )}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-espresso/45 transition-colors hover:text-espresso"
                  >
                    {show ? <IconEyeOff className="h-[17px] w-[17px]" /> : <IconEye className="h-[17px] w-[17px]" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-[11.5px] font-light text-[#8a4030]">{errors.password}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-3 bg-espresso py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors duration-500 hover:bg-bark disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border border-ivory/30 border-t-ivory" />
                    Checking credentials…
                  </>
                ) : (
                  "Enter the atelier"
                )}
              </button>
            </form>

            <div className="mt-7 border border-line bg-parchment px-5 py-4">
              <p className="label-caps text-espresso/45">Secure staff access</p>
              <p className="mt-1.5 text-[12.5px] font-light leading-relaxed text-espresso/60">
                Access is restricted to accounts provisioned by the {BRAND.name} owner. Customer accounts cannot enter the atelier, and staff roles cannot be assigned from this screen.
              </p>
            </div>

            <p className="mt-8 flex items-center justify-center gap-2.5 text-[11px] font-light text-espresso/45">
              <IconLock className="h-3.5 w-3.5" /> Atelier access · {BRAND.name} administration
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
