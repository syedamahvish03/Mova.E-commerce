import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { Order } from "@/lib/types";
import { getProductById } from "@/lib/data/products";
import { apiPlaceOrder, apiValidatePromo } from "@/lib/services/api";
import { useShop } from "@/store/ShopContext";
import { useAuth } from "@/store/AuthContext";
import { SmartImage } from "@/components/ui/SmartImage";
import { EmptyState } from "@/components/ui/states";
import { Reveal } from "@/components/ui/Reveal";
import { IconCheck, IconLock, IconTruck } from "@/components/ui/icons";
import { estimateDelivery, formatPrice } from "@/lib/format";
import { cn } from "@/utils/cn";

const STEPS = ["Contact", "Delivery", "Payment", "Review"] as const;

const SHIPPING_METHODS = [
  { id: "standard", label: "Standard", detail: "2–4 working days", price: 0 },
  { id: "express", label: "Express", detail: "1–2 working days", price: 20 },
  { id: "white-glove", label: "Atelier delivery", detail: "Presented by courier, with the house's care set", price: 40 },
] as const;

const PAYMENT_METHODS = [
  { id: "card", label: "Card" },
  { id: "klarna", label: "Klarna" },
  { id: "bank", label: "Bank transfer" },
] as const;

interface FormState {
  email: string;
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  postal: string;
  country: string;
  phone: string;
}

const EMPTY_FORM: FormState = {
  email: "",
  firstName: "",
  lastName: "",
  street: "",
  city: "",
  postal: "",
  country: "Portugal",
  phone: "",
};

export function Checkout() {
  const { bag, bagSubtotal, profile, placeOrder, pushToast } = useShop();
  const { user } = useAuth();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>({
    ...EMPTY_FORM,
    email: profile.email,
    firstName: profile.firstName,
    lastName: profile.lastName,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [shipping, setShipping] = useState<(typeof SHIPPING_METHODS)[number]["id"]>("standard");
  const [payment, setPayment] = useState<(typeof PAYMENT_METHODS)[number]["id"]>("card");
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "", name: "" });
  const [promo, setPromo] = useState("");
  const [promoOk, setPromoOk] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const ship = SHIPPING_METHODS.find((s) => s.id === shipping)!;
  const discount = promoOk && promo.toUpperCase() === "MOVA10" ? Math.round(bagSubtotal * 0.1) : 0;
  const total = bagSubtotal + ship.price - discount;

  const items = useMemo(
    () =>
      bag
        .map((i) => ({ i, p: getProductById(i.productId)! }))
        .filter((x) => x.p),
    [bag]
  );

  /* ————— Validation ————— */

  const validateStep = (s: number): boolean => {
    const e: Partial<Record<keyof FormState, string>> = {};
    if (s === 0) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Enter a valid email address.";
      if (!form.firstName.trim()) e.firstName = "Required";
      if (!form.lastName.trim()) e.lastName = "Required";
    }
    if (s === 1) {
      if (!form.street.trim()) e.street = "Required";
      if (!form.city.trim()) e.city = "Required";
      if (!form.postal.trim()) e.postal = "Required";
      if (!form.phone.trim()) e.phone = "Required";
    }
    if (s === 2 && payment === "card") {
      if (!/^\d{16}$/.test(card.number.replace(/\s/g, ""))) {
        setErrors({});
        pushToast("Card number should be 16 digits", undefined, "neutral");
        return false;
      }
      if (!/^\d{2}\/\d{2}$/.test(card.expiry)) {
        pushToast("Expiry should read MM/YY", undefined, "neutral");
        return false;
      }
      if (!/^\d{3,4}$/.test(card.cvc)) {
        pushToast("Enter the 3-digit security code", undefined, "neutral");
        return false;
      }
      if (!card.name.trim()) {
        pushToast("Add the name on the card", undefined, "neutral");
        return false;
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, 3));
  };

  /* ————— Place order ————— */

  const confirmOrder = async () => {
    setPlacing(true);
    const order = await apiPlaceOrder({
      items: bag,
      email: form.email,
      address: {
        id: `a${Date.now()}`,
        label: "Delivery",
        firstName: form.firstName,
        lastName: form.lastName,
        street: form.street,
        city: form.city,
        postal: form.postal,
        country: form.country,
        phone: form.phone,
      },
      shippingMethod: ship.label,
      shippingCost: ship.price,
      promo: promoOk ? promo.toUpperCase() : undefined,
    });
    placeOrder(order);
    setPlacing(false);
    setPlacedOrder(order);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const applyPromo = async () => {
    if (!promo.trim()) return;
    const res = await apiValidatePromo(promo);
    setPromoOk(res.ok);
    pushToast(res.message, undefined, res.ok ? "success" : "neutral");
  };

  /* ————— Confirmation ————— */

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-5 pb-32 pt-40 text-center md:px-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 0.61, 0.36, 1] }}
        >
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-espresso text-ivory">
            <IconCheck className="h-6 w-6" />
          </span>
          <p className="label-luxe mt-8 text-espresso/50">Order {placedOrder.number}</p>
          <h1 className="serif mt-4 text-4xl font-medium leading-tight text-espresso md:text-5xl">
            The atelier has received your order.
          </h1>
          <p className="mx-auto mt-6 max-w-md text-[14.5px] font-light leading-[1.9] text-espresso/65">
            A confirmation has been sent to {form.email}. Your pieces will be
            finished, inspected and dispatched — estimated delivery{" "}
            {placedOrder.deliveryEstimate.toLowerCase()}.
          </p>
          <div className="mx-auto mt-10 max-w-sm border border-line bg-parchment p-6 text-left">
            {placedOrder.items.map((it) => (
              <div key={it.productId + it.size} className="flex items-center gap-4 py-2">
                <div className="h-14 w-11 shrink-0 overflow-hidden bg-ivory">
                  <SmartImage src={it.image} alt={it.name} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate serif text-[14.5px] text-espresso">{it.name}</p>
                  <p className="text-[11.5px] font-light text-espresso/55">
                    {it.colorName} · {it.size} · ×{it.qty}
                  </p>
                </div>
                <p className="text-[13px] text-espresso">{formatPrice(it.price * it.qty)}</p>
              </div>
            ))}
            <div className="mt-3 flex items-baseline justify-between border-t border-linedark pt-4">
              <span className="label-caps text-espresso/60">Total</span>
              <span className="serif text-xl text-espresso">{formatPrice(placedOrder.total)}</span>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-8">
            <Link
              to={`/account/orders/${placedOrder.id}`}
              className="bg-espresso px-8 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors hover:bg-bark"
            >
              Follow your order
            </Link>
            <Link
              to="/shop"
              className="text-[11px] font-medium uppercase tracking-[0.24em] text-espresso underline decoration-linedark underline-offset-4 hover:text-bronze"
            >
              Continue exploring
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  if (bag.length === 0) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-32 md:px-10">
        <EmptyState
          title="Nothing to check out"
          body="Your bag is empty. Return to the collection when you're ready."
          action={{ label: "Discover the collection", to: "/shop" }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <Reveal>
        <p className="label-luxe text-espresso/50">Checkout</p>
        <h1 className="serif mt-4 text-4xl font-medium text-espresso md:text-5xl">
          Almost yours.
        </h1>
      </Reveal>

      {/* Steps */}
      <div className="mt-10 flex flex-wrap items-center gap-3 sm:gap-5">
        {STEPS.map((s, i) => (
          <button
            key={s}
            onClick={() => i < step && setStep(i)}
            disabled={i > step}
            className={cn(
              "flex items-center gap-3",
              i > step && "cursor-not-allowed opacity-40"
            )}
            aria-current={i === step ? "step" : undefined}
          >
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full border text-[11px] transition-colors duration-400",
                i < step
                  ? "border-espresso bg-espresso text-ivory"
                  : i === step
                  ? "border-espresso text-espresso"
                  : "border-linedark text-espresso/50"
              )}
            >
              {i < step ? <IconCheck className="h-3.5 w-3.5" /> : `0${i + 1}`}
            </span>
            <span
              className={cn(
                "label-caps",
                i <= step ? "text-espresso" : "text-espresso/45"
              )}
            >
              {s}
            </span>
            {i < STEPS.length - 1 && <span className="h-px w-6 bg-linedark sm:w-10" />}
          </button>
        ))}
      </div>

      <div className="mt-12 grid gap-14 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
            >
              {step === 0 && (
                <section aria-label="Contact">
                  <StepHeading n="01" title="Contact" sub="Where we write to you about the order." />

                  {user ? (
                    <div className="mt-7 flex items-center justify-between border border-line bg-parchment px-5 py-4">
                      <p className="text-[13px] font-light text-espresso/75">
                        Ordering as <span className="text-espresso">{user.firstName} {user.lastName}</span> · {user.email}
                      </p>
                      <span className="label-caps text-espresso/45">Client profile</span>
                    </div>
                  ) : (
                    <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border border-line bg-parchment px-5 py-4">
                      <p className="text-[13px] font-light text-espresso/75">
                        Have a client account? Sign in for saved addresses and faster checkout.
                      </p>
                      <Link
                        to="/login?redirect=/checkout"
                        className="label-caps text-bronze underline decoration-linedark underline-offset-4 transition-colors hover:text-espresso"
                      >
                        Sign in
                      </Link>
                    </div>
                  )}

                  <div className="mt-7 grid gap-5 sm:grid-cols-2">
                    <Field label="First name" error={errors.firstName} value={form.firstName} onChange={(v) => setForm({ ...form, firstName: v })} />
                    <Field label="Last name" error={errors.lastName} value={form.lastName} onChange={(v) => setForm({ ...form, lastName: v })} />
                  </div>
                  <div className="mt-5">
                    <Field label="Email address" type="email" error={errors.email} value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
                  </div>
                </section>
              )}

              {step === 1 && (
                <section aria-label="Delivery address">
                  <StepHeading n="02" title="Delivery" sub="Where the courier leaves nothing to chance." />
                  <div className="mt-7 space-y-5">
                    <Field label="Street & number" error={errors.street} value={form.street} onChange={(v) => setForm({ ...form, street: v })} />
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="City" error={errors.city} value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
                      <Field label="Postal code" error={errors.postal} value={form.postal} onChange={(v) => setForm({ ...form, postal: v })} />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Country" value={form.country} onChange={(v) => setForm({ ...form, country: v })} />
                      <Field label="Phone" error={errors.phone} value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                    </div>
                  </div>

                  <div className="mt-9">
                    <p className="label-caps text-espresso/45">Shipping method</p>
                    <div className="mt-4 space-y-3">
                      {SHIPPING_METHODS.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => setShipping(s.id)}
                          className={cn(
                            "flex w-full items-center justify-between border px-5 py-4 text-left transition-colors duration-300",
                            shipping === s.id ? "border-espresso bg-parchment" : "border-linedark hover:border-espresso/60"
                          )}
                        >
                          <span className="flex items-center gap-4">
                            <IconTruck className="h-[17px] w-[17px] text-espresso/55" />
                            <span>
                              <span className="block text-[14px] font-normal text-espresso">{s.label}</span>
                              <span className="block text-[12px] font-light text-espresso/55">{s.detail}</span>
                            </span>
                          </span>
                          <span className="text-[13.5px] text-espresso">
                            {s.price === 0 ? "Complimentary" : formatPrice(s.price)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {step === 2 && (
                <section aria-label="Payment">
                  <StepHeading n="03" title="Payment" sub="Secure processing — connected to the payment provider in production." />
                  <div className="mt-7 grid grid-cols-3 gap-3">
                    {PAYMENT_METHODS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setPayment(p.id)}
                        className={cn(
                          "border px-4 py-4 text-[12px] uppercase tracking-[0.16em] transition-colors duration-300",
                          payment === p.id ? "border-espresso bg-parchment text-espresso" : "border-linedark text-espresso/60 hover:border-espresso/60"
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {payment === "card" && (
                    <div className="mt-7 space-y-5">
                      <Field label="Card number" placeholder="1234 5678 9012 3456" value={card.number} onChange={(v) => setCard({ ...card, number: v.replace(/[^\d]/g, "").replace(/(.{4})/g, "$1 ").trim() })} inputMode="numeric" />
                      <Field label="Name on card" value={card.name} onChange={(v) => setCard({ ...card, name: v })} />
                      <div className="grid grid-cols-2 gap-5">
                        <Field label="Expiry" placeholder="MM/YY" value={card.expiry} onChange={(v) => {
                          const digits = v.replace(/[^\d]/g, "");
                          const next = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}` : digits;
                          setCard({ ...card, expiry: next });
                        }} />
                        <Field label="Security code" placeholder="CVC" value={card.cvc} onChange={(v) => setCard({ ...card, cvc: v.replace(/[^\d]/g, "").slice(0, 4) })} inputMode="numeric" />
                      </div>
                      <p className="flex items-center gap-2.5 text-[12px] font-light text-espresso/50">
                        <IconLock className="h-4 w-4" /> Encrypted at checkout. The house never sees your card details.
                      </p>
                    </div>
                  )}

                  {payment === "klarna" && (
                    <p className="mt-7 border border-line bg-parchment px-6 py-6 text-[13.5px] font-light leading-relaxed text-espresso/65">
                      Pay in three interest-free instalments, or in full after
                      delivery. You'll be guided through Klarna's flow to
                      complete the order.
                    </p>
                  )}

                  {payment === "bank" && (
                    <p className="mt-7 border border-line bg-parchment px-6 py-6 text-[13.5px] font-light leading-relaxed text-espresso/65">
                      The house will email an invoice and transfer details. Your
                      pieces are reserved for 72 hours while payment is
                      arranged.
                    </p>
                  )}
                </section>
              )}

              {step === 3 && (
                <section aria-label="Review">
                  <StepHeading n="04" title="Review" sub="A last look before the atelier begins." />
                  <div className="mt-7 divide-y divide-line border-y border-line">
                    <ReviewRow label="Contact" value={`${form.firstName} ${form.lastName} · ${form.email}`} />
                    <ReviewRow label="Delivery" value={`${form.street}, ${form.postal} ${form.city}, ${form.country}`} />
                    <ReviewRow label="Shipping" value={`${ship.label} — ${ship.detail}`} />
                    <ReviewRow label="Payment" value={PAYMENT_METHODS.find((p) => p.id === payment)?.label ?? ""} />
                    {promoOk && <ReviewRow label="Promotion" value={`${promo.toUpperCase()} · −${formatPrice(discount)}`} />}
                  </div>
                  <p className="mt-5 text-[12.5px] font-light leading-relaxed text-espresso/55">
                    By placing this order you accept the house's terms. Complimentary
                    returns within 30 days — made-to-order pieces excluded.
                  </p>
                </section>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-10 flex items-center justify-between">
            <button
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className={cn(
                "border border-linedark px-7 py-4 text-[11px] uppercase tracking-[0.22em] text-espresso transition-colors hover:border-espresso",
                step === 0 && "pointer-events-none opacity-0"
              )}
            >
              Back
            </button>
            {step < 3 ? (
              <button
                onClick={next}
                className="bg-espresso px-10 py-4 text-[11px] font-medium uppercase tracking-[0.22em] text-ivory transition-colors hover:bg-bark"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={confirmOrder}
                disabled={placing}
                className="flex items-center gap-3 bg-espresso px-10 py-4 text-[11px] font-medium uppercase tracking-[0.22em] text-ivory transition-colors hover:bg-bark disabled:opacity-60"
              >
                {placing ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border border-ivory/30 border-t-ivory" />
                    Placing order…
                  </>
                ) : (
                  <>Place order · {formatPrice(total)}</>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Order summary */}
        <aside>
          <div className="sticky top-32 border border-line bg-parchment p-7">
            <h2 className="serif text-2xl font-medium text-espresso">Your order</h2>
            <ul className="mt-6 space-y-4">
              {items.map(({ i, p }) => {
                const color = p.colors.find((c) => c.id === i.colorId);
                return (
                  <li key={i.key} className="flex gap-4">
                    <div className="relative h-[76px] w-[60px] shrink-0 overflow-hidden bg-ivory">
                      <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                      <span className="absolute right-1 top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-espresso px-1 text-[9px] text-ivory">
                        {i.qty}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate serif text-[14.5px] leading-snug text-espresso">{p.name}</p>
                      <p className="mt-1 text-[11.5px] font-light text-espresso/55">
                        {color?.name} · {i.size}
                      </p>
                    </div>
                    <p className="text-[13px] text-espresso">{formatPrice(p.price * i.qty)}</p>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 flex gap-3 border-t border-linedark pt-6">
              <input
                value={promo}
                onChange={(e) => setPromo(e.target.value)}
                placeholder="Promotion code"
                aria-label="Promotion code"
                className="flex-1 border border-linedark bg-ivory px-4 py-3 text-[13px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none"
              />
              <button
                onClick={applyPromo}
                className="label-caps border border-linedark px-4 text-espresso transition-colors hover:border-espresso"
              >
                Apply
              </button>
            </div>

            <div className="mt-5 space-y-3 text-[13.5px] font-light">
              <div className="flex justify-between"><span className="text-espresso/60">Subtotal</span><span className="text-espresso">{formatPrice(bagSubtotal)}</span></div>
              <div className="flex justify-between"><span className="text-espresso/60">Shipping</span><span className="text-espresso">{ship.price === 0 ? "Complimentary" : formatPrice(ship.price)}</span></div>
              {discount > 0 && (
                <div className="flex justify-between text-bronze"><span>Promotion</span><span>−{formatPrice(discount)}</span></div>
              )}
              <div className="flex items-baseline justify-between border-t border-linedark pt-4">
                <span className="label-caps text-espresso/70">Total</span>
                <span className="serif text-3xl font-medium text-espresso">{formatPrice(total)}</span>
              </div>
            </div>
            <p className="mt-3 text-[11px] font-light text-espresso/45">
              Estimated delivery {estimateDelivery()} · Duties and taxes included for EU.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ————— helpers ————— */

function StepHeading({ n, title, sub }: { n: string; title: string; sub: string }) {
  return (
    <div>
      <div className="flex items-center gap-4">
        <span className="serif text-sm italic text-espresso/50">{n}</span>
        <h2 className="serif text-3xl font-medium text-espresso">{title}</h2>
      </div>
      <p className="mt-2 text-[13px] font-light text-espresso/55">{sub}</p>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-4 py-4">
      <span className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-espresso/45">{label}</span>
      <span className="text-[13.5px] font-light leading-relaxed text-espresso/80">{value}</span>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  inputMode?: "numeric" | "text";
}) {
  return (
    <div>
      <label className="label-caps text-espresso/50">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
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
