import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useCatalogStore } from "@/store/catalogStore";
import { createCashOnDeliveryOrder, fetchCommerceHealth, requestCheckoutQuote, requestIndiaPricingPreview, requestIndiaShippingRates, requestIndiaCodCourierRates, type IndiaCodCourierRates, type IndiaShippingRates, type CheckoutQuote, type CheckoutRequest, type CommerceHealth, type IndiaPricingPreview } from "@/lib/services/commerceApi";
import { useShop } from "@/store/ShopContext";
import { BRAND } from "@/lib/brand";
import { useAuth } from "@/store/AuthContext";
import { SmartImage } from "@/components/ui/SmartImage";
import { EmptyState } from "@/components/ui/states";
import { Reveal } from "@/components/ui/Reveal";
import { IconCheck, IconTruck } from "@/components/ui/icons";
import { formatPrice } from "@/lib/format";
import { cn } from "@/utils/cn";
import type { Order } from "@/lib/types";

const STEPS = ["Contact", "Delivery", "Payment", "Review"] as const;

const SHIPPING_METHODS = [
  { id: "standard", label: "Standard", detail: "Delivery estimate to be confirmed", price: 0 },
  { id: "express", label: "Express", detail: "Delivery estimate to be confirmed", price: 20 },
] as const;

const PAYMENT_METHODS = [
  { id: "card", label: "Card" },
  { id: "cod", label: "Cash on delivery" },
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
  stateCode: string;
  phone: string;
}

const EMPTY_FORM: FormState = {
  email: "",
  firstName: "",
  lastName: "",
  street: "",
  city: "",
  postal: "",
  country: "",
  stateCode: "36",
  phone: "",
};

export function Checkout() {
  const { bag, bagSubtotal, profile, pushToast, placeOrder } = useShop();
  const { user } = useAuth();
  const storeProducts = useCatalogStore((s) => s.products);
  const catalogStatus = useCatalogStore((s) => s.catalogStatus);
  const publishedProducts = useMemo(() => storeProducts.filter((product) => product.status === "published"), [storeProducts]);

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>({
    ...EMPTY_FORM,
    email: profile.email,
    firstName: profile.firstName,
    lastName: profile.lastName,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [shipping, setShipping] = useState<(typeof SHIPPING_METHODS)[number]["id"]>("standard");
  const [promo, setPromo] = useState("");
  const [promoOk, setPromoOk] = useState(false);
  const [commerceHealth, setCommerceHealth] = useState<CommerceHealth | null>(null);
  const [commerceHealthLoading, setCommerceHealthLoading] = useState(true);
  const [commerceError, setCommerceError] = useState("");
  const [serverQuote, setServerQuote] = useState<CheckoutQuote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [indiaPricingPreview, setIndiaPricingPreview] = useState<IndiaPricingPreview | null>(null);
  const [indiaPricingError, setIndiaPricingError] = useState("");
  const [indiaShippingRates, setIndiaShippingRates] = useState<IndiaShippingRates | null>(null);
  const [indiaShippingError, setIndiaShippingError] = useState("");
  const [indiaCodRates, setIndiaCodRates] = useState<IndiaCodCourierRates | null>(null);
  const [indiaCodRatesError, setIndiaCodRatesError] = useState("");
  const [isPlacing, setIsPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const idempotencyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const destinationShipping = commerceHealth?.countryShippingRates?.[form.country] ?? commerceHealth?.shippingRates;
  const destinationDelivery = commerceHealth?.countryDeliveryEstimates?.[form.country] ?? commerceHealth?.deliveryEstimates;
  const shippingMethods = SHIPPING_METHODS.map((method) => ({
    ...method,
    price: destinationShipping?.[method.id as "standard" | "express"] ?? method.price,
    detail: destinationDelivery?.[method.id as "standard" | "express"] ?? method.detail,
  }));
  const ship = shippingMethods.find((s) => s.id === shipping)!;
  const cashOnDeliveryAvailable = Boolean(
    commerceHealth?.cashOnDeliveryConfigured &&
    form.country &&
    commerceHealth.codAllowedCountries?.includes(form.country)
  );
  const discount = promoOk && promo.toUpperCase() === "MOVA10" ? Math.round(bagSubtotal * 0.1) : 0;
  const total = bagSubtotal + ship.price - discount;

  const items = useMemo(
    () =>
      bag.flatMap((i) => {
        const product = publishedProducts.find(
          (candidate) =>
            candidate.id === i.productId &&
            candidate.sizes.includes(i.size) &&
            candidate.colors.some((color) => color.id === i.colorId)
        );
        return product ? [{ i, p: product }] : [];
      }),
    [bag, publishedProducts]
  );

  const checkoutRequest = useMemo<CheckoutRequest>(() => ({
    items: bag.map((item) => ({
      productId: item.productId,
      size: item.size,
      colorId: item.colorId,
      quantity: item.qty,
    })),
    shippingAddress: {
      firstName: form.firstName,
      lastName: form.lastName,
      street: form.street,
      city: form.city,
      postal: form.postal,
      country: form.country.trim().toUpperCase(),
      stateCode: form.country.trim().toUpperCase() === "IN" ? form.stateCode : "",
      phone: form.phone,
    },
    shippingMethod: shipping as "standard" | "express",
    promoCode: promoOk ? promo.trim().toUpperCase() : "",
  }), [bag, form.firstName, form.lastName, form.street, form.city, form.postal, form.country, form.stateCode, form.phone, shipping, promoOk, promo]);

  const hasUnavailableItems = catalogStatus === "ready" && items.length !== bag.length;
  const quoteReady = catalogStatus === "ready" && commerceHealth?.commerceConfigured === true && Boolean(user?.uid) && !hasUnavailableItems;
  const checkoutReady = quoteReady && cashOnDeliveryAvailable;

  useEffect(() => {
    let active = true;
    fetchCommerceHealth()
      .then((health) => {
        if (!active) return;
        setCommerceHealth(health);
        const origin = health?.originCountry;
        if (origin && health.allowedCountries?.includes(origin)) {
          setForm((current) => current.country ? current : { ...current, country: origin });
        }
      })
      .catch((error) => { if (active) setCommerceError(error instanceof Error ? error.message : "Commerce API unavailable."); })
      .finally(() => { if (active) setCommerceHealthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (step !== 3 || !quoteReady) {
      setServerQuote(null);
      setQuoteError("");
      return;
    }
    let active = true;
    setServerQuote(null);
    setQuoteError("");
    requestCheckoutQuote(checkoutRequest)
      .then((quote) => { if (active) setServerQuote(quote); })
      .catch((error) => { if (active) setQuoteError(error instanceof Error ? error.message : "The server could not verify this order."); });
    return () => { active = false; };
  }, [step, quoteReady, checkoutRequest]);

  const displayedSubtotal = serverQuote?.subtotal ?? bagSubtotal;
  const displayedDiscount = serverQuote?.discount ?? (checkoutReady ? 0 : discount);
  const displayedShipping = serverQuote?.shipping ?? ship.price;
  const displayedTax = serverQuote?.tax ?? 0;
  const displayedTotal = serverQuote?.total ?? total;

  useEffect(() => {
    if (step !== 3 || form.country.trim().toUpperCase() !== "IN" || !user?.uid || hasUnavailableItems) {
      setIndiaPricingPreview(null);
      setIndiaPricingError("");
      return;
    }
    let active = true;
    setIndiaPricingPreview(null);
    setIndiaPricingError("");
    requestIndiaPricingPreview(bag.map((item) => ({ productId: item.productId, quantity: item.qty })), form.stateCode)
      .then((preview) => { if (active) setIndiaPricingPreview(preview); })
      .catch((error) => { if (active) setIndiaPricingError(error instanceof Error ? error.message : "India retail pricing is not yet configured for every item."); });
    return () => { active = false; };
  }, [step, form.country, form.stateCode, user?.uid, hasUnavailableItems, bag]);

  useEffect(() => {
    const postcode = form.postal.trim();
    if (step !== 3 || form.country.trim().toUpperCase() !== "IN" || !user?.uid || hasUnavailableItems || !/^[0-9]{6}$/.test(postcode)) {
      setIndiaShippingRates(null);
      setIndiaShippingError("");
      return;
    }
    let active = true;
    setIndiaShippingRates(null);
    setIndiaShippingError("");
    requestIndiaShippingRates(bag.map((item) => ({ productId: item.productId, quantity: item.qty })), postcode)
      .then((rates) => { if (active) setIndiaShippingRates(rates); })
      .catch((error) => { if (active) setIndiaShippingError(error instanceof Error ? error.message : "Live India courier rates are unavailable."); });
    return () => { active = false; };
  }, [step, form.country, form.postal, user?.uid, hasUnavailableItems, bag]);

  useEffect(() => {
    const postcode = form.postal.trim();
    if (step !== 3 || !cashOnDeliveryAvailable || form.country.trim().toUpperCase() !== "IN" || !user?.uid || hasUnavailableItems || !/^[0-9]{6}$/.test(postcode)) {
      setIndiaCodRates(null);
      setIndiaCodRatesError("");
      return;
    }
    let active = true;
    setIndiaCodRates(null);
    setIndiaCodRatesError("");
    requestIndiaCodCourierRates(bag.map((item) => ({ productId: item.productId, quantity: item.qty })), postcode)
      .then((rates) => { if (active) setIndiaCodRates(rates); })
      .catch((error) => { if (active) setIndiaCodRatesError(error instanceof Error ? error.message : "COD courier serviceability is unavailable."); });
    return () => { active = false; };
  }, [step, cashOnDeliveryAvailable, form.country, form.postal, user?.uid, hasUnavailableItems, bag]);

  /* ————— Validation ————— */

  const validateStep = (s: number): boolean => {
    const e: Partial<Record<keyof FormState, string>> = {};
    if (s === 0) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Enter a valid email address.";
      if (!form.firstName.trim()) e.firstName = "Required";
      if (!form.lastName.trim()) e.lastName = "Required";
    }
    if (s === 1) {
      if (form.country.trim().toUpperCase() === "IN" && !form.stateCode) e.stateCode = "Select your Indian state or union territory.";
      if (!form.street.trim()) e.street = "Required";
      if (!form.city.trim()) e.city = "Required";
      if (!form.postal.trim()) e.postal = "Required";
      if (!form.phone.trim()) e.phone = "Required";
      if (!form.country.trim()) e.country = "Select a country.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, 3));
  };

  const applyPromo = async () => {
    if (!promo.trim()) return;
    if (!quoteReady) {
      pushToast("Promotion validation is not available yet", "Codes are checked by the secure server when checkout is enabled.", "neutral");
      return;
    }
    try {
      const quote = await requestCheckoutQuote({ ...checkoutRequest, promoCode: promo.trim().toUpperCase() });
      setServerQuote(quote);
      setPromoOk(quote.discount > 0);
      pushToast(quote.discount > 0 ? "Promotion applied" : "Code accepted with no discount", undefined, quote.discount > 0 ? "success" : "neutral");
    } catch (error) {
      setPromoOk(false);
      setServerQuote(null);
      pushToast(error instanceof Error ? error.message : "This promotion could not be verified.", undefined, "neutral");
    }
  };

  const confirmOrder = async () => {
    if (!checkoutReady || !serverQuote || isPlacing) return;
    setIsPlacing(true);
    try {
      const fingerprint = JSON.stringify(checkoutRequest);
      if (!idempotencyRef.current || idempotencyRef.current.fingerprint !== fingerprint) {
        idempotencyRef.current = { fingerprint, key: crypto.randomUUID() };
      }
      const order = await createCashOnDeliveryOrder(checkoutRequest, idempotencyRef.current.key);
      idempotencyRef.current = null;
      placeOrder(order);
      setPlacedOrder(order);
      pushToast("Order placed", `Your order ${order.number} has been confirmed.`, "success");
    } catch (error) {
      pushToast("Order could not be placed", error instanceof Error ? error.message : "Please try again.", "neutral");
    } finally {
      setIsPlacing(false);
    }
  };

  if (placedOrder) {
    return (
      <main className="min-h-screen bg-ivory px-6 pb-24 pt-36 text-espresso">
        <div className="mx-auto max-w-2xl border border-line bg-parchment px-8 py-12 text-center">
          <p className="label-caps text-espresso/50">{BRAND.name} · Order confirmed</p>
          <h1 className="serif mt-5 text-4xl font-medium">Thank you.</h1>
          <p className="mt-4 text-sm font-light leading-7 text-espresso/65">
            Your order <strong>{placedOrder.number}</strong> has been accepted. Payment is due on delivery.
          </p>
          <p className="mt-2 text-sm text-espresso/65">Order total: {formatPrice(placedOrder.total)}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/account" className="btn-primary">View your account</Link>
            <Link to="/shop" className="btn-secondary">Continue exploring</Link>
          </div>
        </div>
      </main>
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
                    {form.country.toUpperCase() === "IN" && (
                      <div>
                        <label className="label-caps text-espresso/50" htmlFor="checkout-state">State / union territory</label>
                        <select id="checkout-state" value={form.stateCode} onChange={(event) => setForm({ ...form, stateCode: event.target.value })} aria-invalid={!!errors.stateCode} className="mt-2 w-full border border-linedark bg-parchment px-4 py-3.5 text-[14px] font-light text-espresso">
                          <option value="">Select state / UT</option>
                          {[
                            ["01","Jammu & Kashmir"],["02","Himachal Pradesh"],["03","Punjab"],["04","Chandigarh"],["05","Uttarakhand"],["06","Haryana"],["07","Delhi"],["08","Rajasthan"],["09","Uttar Pradesh"],["10","Bihar"],["11","Sikkim"],["12","Arunachal Pradesh"],["13","Nagaland"],["14","Manipur"],["15","Mizoram"],["16","Tripura"],["17","Meghalaya"],["18","Assam"],["19","West Bengal"],["20","Jharkhand"],["21","Odisha"],["22","Chhattisgarh"],["23","Madhya Pradesh"],["24","Gujarat"],["25","Daman & Diu"],["26","Dadra & Nagar Haveli"],["27","Maharashtra"],["28","Andhra Pradesh"],["29","Karnataka"],["30","Goa"],["31","Lakshadweep"],["32","Kerala"],["33","Tamil Nadu"],["34","Puducherry"],["35","Andaman & Nicobar Islands"],["36","Telangana"],["37","Andhra Pradesh (new code)"],["38","Ladakh"],["97","Other Territory"]
                          ].map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                        </select>
                        {errors.stateCode && <p className="mt-1.5 text-[11.5px] text-[#8a4030]">{errors.stateCode}</p>}
                      </div>
                    )}
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="City" error={errors.city} value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
                      <Field label="Postal code" error={errors.postal} value={form.postal} onChange={(v) => setForm({ ...form, postal: v })} />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className="label-caps text-espresso/50" htmlFor="checkout-country">Delivery country</label>
                        <select
                          id="checkout-country"
                          value={form.country}
                          onChange={(event) => setForm({ ...form, country: event.target.value })}
                          disabled={!commerceHealth?.allowedCountries?.length}
                          aria-invalid={!!errors.country}
                          aria-describedby={errors.country ? "checkout-country-error" : "checkout-country-help"}
                          className={cn(
                            "mt-2 w-full border border-linedark bg-parchment px-4 py-3.5 text-[14px] font-light text-espresso focus:border-espresso focus:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                            errors.country && "border-[#9a4b3a]"
                          )}
                        >
                          <option value="">Select your country</option>
                          {(commerceHealth?.allowedCountries ?? []).map((code) => {
                            const name = new Intl.DisplayNames(["en"], { type: "region" }).of(code);
                            return <option key={code} value={code}>{name && name !== code ? `${name} (${code})` : code}</option>;
                          })}
                        </select>
                        {errors.country ? (
                          <p id="checkout-country-error" className="mt-1.5 text-[11.5px] font-light text-[#8a4030]">{errors.country}</p>
                        ) : (
                          <p id="checkout-country-help" className="mt-1.5 text-[11px] font-light text-espresso/45">
                            {commerceHealth?.allowedCountries?.length
                              ? "Delivery is available only to the countries listed here."
                              : "Available destinations will appear when international shipping is configured."}
                          </p>
                        )}
                      </div>
                      <Field label="Phone" error={errors.phone} value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                    </div>
                  </div>

                  <div className="mt-9">
                    <p className="label-caps text-espresso/45">Shipping method</p>
                    <div className="mt-4 space-y-3">
                      {shippingMethods.map((s) => (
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
                            {commerceHealth?.commerceConfigured ? (s.price === 0 ? "Complimentary" : formatPrice(s.price)) : "To be confirmed"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {step === 2 && (
                <section aria-label="Payment">
                  <StepHeading n="03" title="Payment" sub="Cash on delivery is offered only when the server confirms it is configured." />
                  <div className="mt-7 border border-line bg-parchment px-6 py-7">
                    <p className="label-caps text-espresso/50">Secure payment options</p>
                    <p className="serif mt-3 text-2xl text-espresso">
                      {commerceHealthLoading ? "Checking checkout availability." : cashOnDeliveryAvailable ? "Cash on delivery is available for this destination." : "Cash on delivery is not enabled for this destination."}
                    </p>
                    <p className="mt-3 text-[13px] font-light leading-7 text-espresso/65">
                      {cashOnDeliveryAvailable
                        ? `Your order will be verified by ${BRAND.name}'s server, stock will be reserved securely, and payment will be collected on delivery. Online payment integration is prepared, but customer payment collection remains disabled until the owner approves activation.`
                        : `${BRAND.name} does not currently offer cash on delivery to this destination. This page never collects card numbers, expiry dates or security codes.`}
                    </p>
                    <div className="mt-6 grid gap-2 sm:grid-cols-3">
                      {PAYMENT_METHODS.map((method) => {
                        const available = method.id === "cod" && cashOnDeliveryAvailable;
                        return (
                          <div key={method.id} className={cn("border px-3 py-3 text-center", available ? "border-espresso bg-ivory" : "border-linedark")}>
                            <p className="text-[12px] text-espresso">{method.label}</p>
                            <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-espresso/40">{available ? "Available" : "Not connected"}</p>
                          </div>
                        );
                      })}
                    </div>
                    {commerceError && <p className="mt-4 text-[11px] text-espresso/55">{commerceError}</p>}
                    {!user?.uid && <p className="mt-4 text-[11px] text-espresso/55">Sign in with a customer account before placing an order.</p>}
                  </div>
                </section>
              )}

              {step === 3 && (
                <section aria-label="Review">
                  <StepHeading n="04" title="Review" sub="A last look before the atelier begins." />
                  <div className="mt-7 divide-y divide-line border-y border-line">
                    <ReviewRow label="Contact" value={`${form.firstName} ${form.lastName} · ${form.email}`} />
                    <ReviewRow label="Delivery" value={`${form.street}, ${form.postal} ${form.city}, ${form.country}`} />
                    <ReviewRow label="Shipping" value={`${ship.label} — ${ship.detail}`} />
                    <ReviewRow label="Payment" value={checkoutReady ? "Cash on delivery" : "Secure checkout unavailable"} />
                    {form.country.toUpperCase() === "IN" && cashOnDeliveryAvailable && (
                      <div className="py-4 text-[12px]">
                        <p className="label-caps text-espresso/50">COD courier check</p>
                        {indiaCodRates && <p className="mt-2 text-espresso/65">{indiaCodRates.parcelCount} parcel(s) · {indiaCodRates.parcels.map((parcel) => parcel.couriers.length).reduce((sum, count) => sum + count, 0)} serviceable COD courier option(s). A courier will be selected only after the store's fulfilment workflow is activated.</p>}
                        {!indiaCodRates && !indiaCodRatesError && <p className="mt-2 text-espresso/50">Checking COD courier serviceability…</p>}
                        {indiaCodRatesError && <p role="status" className="mt-2 text-espresso/55">{indiaCodRatesError}</p>}
                      </div>
                    )}
                    {promoOk && <ReviewRow label="Promotion" value={`${promo.toUpperCase()} · −${formatPrice(displayedDiscount)}`} />}
                    {serverQuote && serverQuote.displayCurrency && serverQuote.displayCurrency !== "EUR" && serverQuote.displayConversionAvailable && (
                      <ReviewRow
                        label="Approx. local equivalent"
                        value={`${new Intl.NumberFormat("en", { style: "currency", currency: serverQuote.displayCurrency }).format(serverQuote.displayTotal ?? serverQuote.total)} · reference rate ${serverQuote.displayRateDate ?? "unavailable"}`}
                      />
                    )}
                    {serverQuote && <ReviewRow label="Order total (EUR)" value={formatPrice(serverQuote.total)} />}
                    {indiaPricingPreview && <ReviewRow label="India retail (INR)" value={`${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(indiaPricingPreview.total)} · GST included ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(indiaPricingPreview.taxIncluded)}`} />}
                    {indiaPricingError && <ReviewRow label="India pricing" value={indiaPricingError} />}
                    {indiaShippingRates && <ReviewRow label="India standard shipping" value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(indiaShippingRates.standard)} />}
                    {indiaShippingRates && <ReviewRow label="India express shipping" value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(indiaShippingRates.express)} />}
                    {indiaShippingError && <ReviewRow label="India carrier quote" value={indiaShippingError} />}
                    {form.country.toUpperCase() === "IN" && !/^[0-9]{6}$/.test(form.postal.trim()) && <ReviewRow label="India carrier quote" value="Enter a valid six-digit postcode to request live courier rates." />}
                    {indiaPricingPreview && <ReviewRow label="India price note" value="GST-inclusive product preview; shipping is shown separately. Freight tax and final invoice treatment still require accountant verification." />}
                  </div>
                  {quoteError && <p role="alert" className="mt-5 text-[12px] leading-relaxed text-espresso/70">{quoteError}</p>}
                  {!serverQuote && checkoutReady && !quoteError && <p className="mt-5 text-[12px] text-espresso/50">Verifying prices, stock, shipping and tax with the secure server…</p>}
                  {!checkoutReady && <p className="mt-5 text-[12px] leading-relaxed text-espresso/55">No order can be placed until the secure commerce service is configured and your customer account is signed in.</p>}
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
              <div className="text-right">
                <button
                  type="button"
                  onClick={confirmOrder}
                  disabled={!checkoutReady || !serverQuote || isPlacing}
                  className="bg-espresso px-10 py-4 text-[11px] font-medium uppercase tracking-[0.22em] text-ivory transition-colors hover:bg-bark disabled:cursor-not-allowed disabled:bg-espresso/40"
                >
                  {isPlacing ? "Placing order…" : checkoutReady ? "Place cash-on-delivery order" : "Secure checkout unavailable"}
                </button>
                <p className="mt-2 max-w-xs text-[11px] leading-5 text-espresso/50">
                  {hasUnavailableItems
                    ? "One or more bag items are no longer published. Return to your bag and remove them before checkout."
                    : !user?.uid
                    ? "Sign in to place an order."
                    : !commerceHealth?.cashOnDeliveryConfigured
                      ? "Orders remain disabled until the store's delivery configuration is verified."
                      : quoteError || "Prices and stock are verified by the server before an order is accepted."}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Order summary */}
        <aside>
          <div className="sticky top-32 border border-line bg-parchment p-7">
            <h2 className="serif text-2xl font-medium text-espresso">Your order</h2>
            {hasUnavailableItems && (
              <p role="alert" className="mt-4 border border-amber-700/25 bg-amber-50/60 p-3 text-[12px] leading-relaxed text-espresso/75">
                One or more items are no longer available in the published collection. Remove them from your bag before placing an order.
              </p>
            )}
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
                onChange={(e) => { setPromo(e.target.value); setPromoOk(false); setServerQuote(null); }}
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
              <div className="flex justify-between"><span className="text-espresso/60">Subtotal</span><span className="text-espresso">{formatPrice(displayedSubtotal)}</span></div>
              <div className="flex justify-between"><span className="text-espresso/60">Shipping</span><span className="text-espresso">{serverQuote ? (displayedShipping === 0 ? "Complimentary" : formatPrice(displayedShipping)) : "Verified at checkout"}</span></div>
              {displayedDiscount > 0 && (
                <div className="flex justify-between text-bronze"><span>Promotion</span><span>−{formatPrice(displayedDiscount)}</span></div>
              )}
              {displayedTax > 0 && <div className="flex justify-between"><span className="text-espresso/60">Tax</span><span className="text-espresso">{formatPrice(displayedTax)}</span></div>}
              <div className="flex items-baseline justify-between border-t border-linedark pt-4">
                <span className="label-caps text-espresso/70">Total (EUR)</span>
                <span className="serif text-3xl font-medium text-espresso">{serverQuote ? formatPrice(displayedTotal) : "Verified at checkout"}</span>
              </div>
              {serverQuote?.displayCurrency && serverQuote.displayCurrency !== "EUR" && serverQuote.displayConversionAvailable && (
                <div className="flex justify-between border-t border-linedark/60 pt-3 text-[12px]">
                  <span className="text-espresso/55">Approx. local equivalent</span>
                  <span className="text-espresso">
                    {new Intl.NumberFormat("en", { style: "currency", currency: serverQuote.displayCurrency }).format(serverQuote.displayTotal ?? serverQuote.total)}
                  </span>
                </div>
              )}
            </div>
            {indiaPricingPreview && (
              <div className="mt-4 border-t border-linedark/60 pt-4 text-[12px]">
                <div className="flex justify-between"><span className="text-espresso/55">India retail preview · GST included</span><span className="text-espresso">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(indiaPricingPreview.total)}</span></div>
                <p className="mt-2 text-[11px] leading-relaxed text-espresso/50">Embedded GST: {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(indiaPricingPreview.taxIncluded)} ({indiaPricingPreview.supplyType === "intra_state" ? "CGST + SGST" : "IGST"}). This preview uses the selected state and SKU tax metadata; it is not a tax invoice. Freight tax and final invoice treatment are not included.</p>
              </div>
            )}
            <p className="mt-3 text-[11px] font-light text-espresso/45">
              Orders and payments remain in EUR. Any local-currency amount is an approximate reference conversion, not a payment quote.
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
