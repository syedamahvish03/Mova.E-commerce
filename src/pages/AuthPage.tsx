import { useMemo, useState } from "react";
import { BRAND } from "@/lib/brand";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/store/AuthContext";
import { useShop } from "@/store/ShopContext";
import { SmartImage } from "@/components/ui/SmartImage";
import { Reveal } from "@/components/ui/Reveal";
import { IconEye, IconEyeOff, IconLock, IconRefresh, IconTruck } from "@/components/ui/icons";
import { cn } from "@/utils/cn";
import portoStreet from "@/assets/porto-street.jpg";

/* ————————————————————————————————————————————————
   MOVA · Client entry — login, create account, recovery.
   Frontend-only mock authentication for Phase 1; the
   forms mirror the future auth API request shapes.
   ———————————————————————————————————————————————— */

type Mode = "login" | "signup" | "forgot";

export function AuthPage({ mode }: { mode: Mode }) {
  const { signIn, signUp, requestReset } = useAuth();
  const { pushToast } = useShop();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");

  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [sent, setSent] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [confirm, setConfirm] = useState("");
  const [remember, setRemember] = useState(true);
  const [newsletter, setNewsletter] = useState(true);

  const go = (path: string) => navigate(path, { replace: false });

  const copy = useMemo(
    () =>
      ({
        login: {
          label: "Client entry",
          title: "Welcome back.",
          sub: "Sign in to your client profile — orders, saved sizes and your edit, kept in one place.",
          submit: "Sign in",
          alt: { question: "New to the house?", link: "Create an account", to: "/signup" },
          foot: "Forgotten your password?",
        },
        signup: {
          label: "Create your account",
          title: "Join the house.",
          sub: "A client profile remembers your fit, your preferences and your pieces — so the house can serve you properly.",
          submit: "Create account",
          alt: { question: "Already a client?", link: "Sign in", to: "/login" },
          foot: "",
        },
        forgot: {
          label: "Recover access",
          title: "A new letter, coming.",
          sub: "Enter your email and we'll send a private link to reset your password.",
          submit: "Send the link",
          alt: { question: "Remembered it?", link: "Back to sign in", to: "/login" },
          foot: "",
        },
      })[mode],
    [mode]
  );

  const setField = (name: string, value: string) => {
    setFormError(null);
    setFieldErrors((e) => {
      const next = { ...e };
      delete next[name];
      return next;
    });
    switch (name) {
      case "email":
        setEmail(value);
        break;
      case "password":
        setPassword(value);
        break;
      case "firstName":
        setFirstName(value);
        break;
      case "lastName":
        setLastName(value);
        break;
      case "confirm":
        setConfirm(value);
        break;
    }
  };

  const afterSuccess = (name: string) => {
    pushToast(`Welcome back, ${name}`, "Your client profile is open", "success");
    go(redirect && redirect.startsWith("/") ? redirect : "/account");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await signIn(email, password);
    setBusy(false);
    if (!res.ok) {
      setFieldErrors(Object.fromEntries(Object.entries(res.errors ?? {}).filter(([key]) => key !== "general")));
      setFormError(res.errors?.general ?? (!res.errors ? "We couldn't sign you in. Please try again." : null));
      return;
    }
    afterSuccess(res.user!.firstName);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (confirm !== password) errors.confirm = "The two passwords don't match.";
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }
    setBusy(true);
    const res = await signUp({ firstName, lastName, email, password });
    setBusy(false);
    if (!res.ok) {
      setFieldErrors(Object.fromEntries(Object.entries(res.errors ?? {}).filter(([key]) => key !== "general")));
      setFormError(res.errors?.general ?? null);
      return;
    }
    pushToast(`Welcome to the house, ${res.user!.firstName}`, "Your profile has been created", "success");
    go(redirect && redirect.startsWith("/") ? redirect : "/account");
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await requestReset(email);
    setBusy(false);
    if (!res.ok) {
      setFieldErrors(Object.fromEntries(Object.entries(res.errors ?? {}).filter(([key]) => key !== "general")));
      setFormError(res.errors?.general ?? null);
      return;
    }
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <div className="grid gap-14 lg:grid-cols-[1.02fr_1fr] lg:gap-20">
        {/* Editorial panel */}
        <Reveal className="hidden lg:block">
          <div className="relative h-full min-h-[640px] overflow-hidden">
            <SmartImage
              src={portoStreet}
              alt="Two figures walking a cobbled Porto street at golden hour"
              className="h-full w-full"
              imgClassName="!scale-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/5 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-10 text-ivory">
              <p className="label-luxe text-ivory/70">The House · Porto</p>
              <p className="serif mt-4 max-w-md text-3xl font-light italic leading-[1.3]">
                “A client profile is not an account. It is a conversation that
                begins the moment you arrive.”
              </p>
            </div>
          </div>
        </Reveal>

        {/* Form */}
        <div className="flex flex-col justify-center">
          <div className="mx-auto w-full max-w-md">
            <Reveal>
              <p className="label-luxe text-espresso/50">{copy.label}</p>
              <h1 className="serif mt-4 text-5xl font-medium leading-[1.05] text-espresso">
                {copy.title}
              </h1>
              <p className="mt-4 text-[14px] font-light leading-[1.85] text-espresso/60">
                {copy.sub}
              </p>
            </Reveal>

            {mode === "forgot" && sent ? (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1] }}
                className="mt-10 border border-line bg-parchment p-8"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-espresso text-ivory">
                  <IconRefresh className="h-4.5 w-4.5" />
                </span>
                <h2 className="serif mt-6 text-2xl font-medium text-espresso">
                  The letter is on its way
                </h2>
                <p className="mt-3 text-[13.5px] font-light leading-[1.9] text-espresso/65">
                  If a client profile exists for <span className="text-espresso">{email}</span>,
                  a private reset link will arrive within a few minutes.
                </p>
                <Link
                  to="/login"
                  className="label-caps mt-7 inline-block text-bronze underline decoration-linedark underline-offset-4"
                >
                  Return to sign in
                </Link>
              </motion.div>
            ) : (
              <form onSubmit={mode === "login" ? handleLogin : mode === "signup" ? handleSignup : handleForgot} noValidate className="mt-10">
                {formError && (
                  <div role="alert" className="mb-6 border border-[#9a4b3a] bg-[#f3e4dd] px-5 py-4 text-[13px] font-light text-[#7c3526]">
                    {formError}
                  </div>
                )}

                <div className="space-y-5">
                  {mode === "signup" && (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <AuthField
                        label="First name"
                        value={firstName}
                        error={fieldErrors.firstName}
                        onChange={(v) => setField("firstName", v)}
                        autoComplete="given-name"
                      />
                      <AuthField
                        label="Last name"
                        value={lastName}
                        error={fieldErrors.lastName}
                        onChange={(v) => setField("lastName", v)}
                        autoComplete="family-name"
                      />
                    </div>
                  )}

                  <AuthField
                    label="Email address"
                    type="email"
                    value={email}
                    error={fieldErrors.email}
                    onChange={(v) => setField("email", v)}
                    autoComplete="email"
                  />

                  {mode !== "forgot" && (
                    <div>
                      <label htmlFor="auth-password" className="label-caps text-espresso/50">
                        Password
                      </label>
                      <div className="relative mt-2">
                        <input
                          id="auth-password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setField("password", e.target.value)}
                          autoComplete={mode === "login" ? "current-password" : "new-password"}
                          aria-invalid={!!fieldErrors.password}
                          aria-describedby={fieldErrors.password ? "password-error" : undefined}
                          className={cn(
                            "w-full border border-linedark bg-parchment px-4 py-3.5 pr-12 text-[14px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none",
                            fieldErrors.password && "border-[#9a4b3a]"
                          )}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-espresso/45 transition-colors hover:text-espresso"
                        >
                          {showPassword ? <IconEyeOff className="h-[17px] w-[17px]" /> : <IconEye className="h-[17px] w-[17px]" />}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p id="password-error" className="mt-1.5 text-[11.5px] font-light text-[#8a4030]">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>
                  )}

                  {mode === "signup" && (
                    <div>
                      <label htmlFor="auth-confirm" className="label-caps text-espresso/50">
                        Confirm password
                      </label>
                      <input
                        id="auth-confirm"
                        type={showPassword ? "text" : "password"}
                        value={confirm}
                        onChange={(e) => setField("confirm", e.target.value)}
                        autoComplete="new-password"
                        aria-invalid={!!fieldErrors.confirm}
                        className={cn(
                          "mt-2 w-full border border-linedark bg-parchment px-4 py-3.5 text-[14px] font-light text-espresso focus:border-espresso focus:outline-none",
                          fieldErrors.confirm && "border-[#9a4b3a]"
                        )}
                      />
                      {fieldErrors.confirm && (
                        <p className="mt-1.5 text-[11.5px] font-light text-[#8a4030]">{fieldErrors.confirm}</p>
                      )}
                    </div>
                  )}
                </div>

                {mode === "login" && (
                  <div className="mt-5 flex items-center justify-between">
                    <label className="flex cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="h-[15px] w-[15px] accent-espresso"
                      />
                      <span className="text-[12.5px] font-light text-espresso/65">Keep me signed in</span>
                    </label>
                    <Link to="/forgot-password" className="text-[12px] font-light text-espresso/55 underline decoration-linedark underline-offset-4 transition-colors hover:text-espresso">
                      {copy.foot}
                    </Link>
                  </div>
                )}

                {mode === "signup" && (
                  <label className="mt-5 flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={newsletter}
                      onChange={(e) => setNewsletter(e.target.checked)}
                      className="mt-0.5 h-[15px] w-[15px] accent-espresso"
                    />
                    <span className="text-[12.5px] font-light leading-relaxed text-espresso/65">
                      I would like The {BRAND.name} Letter — one letter a month, no more.
                    </span>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-8 flex w-full items-center justify-center gap-3 bg-espresso py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors duration-500 hover:bg-bark disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border border-ivory/30 border-t-ivory" />
                      {mode === "signup" ? "Creating your profile…" : mode === "forgot" ? "Sending…" : "Signing in…"}
                    </>
                  ) : (
                    copy.submit
                  )}
                </button>

                <div className="mt-7 flex items-center justify-between">
                  <p className="text-[13px] font-light text-espresso/55">{copy.alt.question}</p>
                  <Link to={copy.alt.to} className="label-caps text-bronze underline decoration-linedark underline-offset-4 transition-colors hover:text-espresso">
                    {copy.alt.link}
                  </Link>
                </div>

                <Link
                  to={redirect && redirect.startsWith("/") ? redirect : "/shop"}
                  className="mt-5 block text-center text-[12px] font-light text-espresso/45 underline decoration-line underline-offset-4 transition-colors hover:text-espresso/70"
                >
                  Continue as guest
                </Link>
              </form>
            )}

            <div className="mt-10 flex items-center justify-center gap-8 border-t border-line pt-6 text-[11px] font-light text-espresso/45">
              <span className="flex items-center gap-2"><IconLock className="h-3.5 w-3.5" /> Private & secure</span>
              <span className="flex items-center gap-2"><IconTruck className="h-3.5 w-3.5" /> Complimentary returns</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuthField({
  label,
  value,
  onChange,
  error,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="label-caps text-espresso/50">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        aria-invalid={!!error}
        aria-describedby={error ? `${label}-error` : undefined}
        className={cn(
          "mt-2 w-full border border-linedark bg-parchment px-4 py-3.5 text-[14px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none",
          error && "border-[#9a4b3a]"
        )}
      />
      {error && (
        <p id={`${label}-error`} className="mt-1.5 text-[11.5px] font-light text-[#8a4030]">
          {error}
        </p>
      )}
    </div>
  );
}
