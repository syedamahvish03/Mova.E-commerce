import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { Order, Product } from "@/lib/types";
import { apiForYou } from "@/lib/services/api";
import { fetchCustomerReturnRequests, submitCustomerReturnRequest, type ReturnRequestRecord, type ReturnRequestReason } from "@/lib/services/commerceApi";
import { useShop } from "@/store/ShopContext";
import { BRAND } from "@/lib/brand";
import { useAuth } from "@/store/AuthContext";
import { CATEGORIES, COLOR_FILTERS, OCCASIONS, PRICE_BANDS } from "@/lib/data/catalog";
import { ProductCard } from "@/components/ui/ProductCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { Reveal } from "@/components/ui/Reveal";
import { IconCheck, IconChevron, IconSpark } from "@/components/ui/icons";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/utils/cn";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "orders", label: "Orders" },
  { id: "returns", label: "Returns" },
  { id: "profile", label: "Profile" },
  { id: "sizes", label: "Saved sizes" },
  { id: "addresses", label: "Addresses" },
  { id: "preferences", label: "Style preferences" },
  { id: "settings", label: "Settings" },
];

const STATUS_FLOW: Order["status"][] = [
  "confirmed",
  "in-preparation",
  "shipped",
  "out-for-delivery",
  "delivered",
];

export function Account() {
  const { section } = useParams();
  const { profile, syncStatus, syncError, retryCustomerSync } = useShop();
  const { user } = useAuth();
  const active = SECTIONS.some((s) => s.id === section) ? section! : "overview";

  if (!user) return <AccountGate />;

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <Reveal>
        <div className="border-b border-line pb-9">
          <p className="label-luxe text-espresso/50">Private client space</p>
          <h1 className="serif mt-4 text-4xl font-medium text-espresso md:text-5xl">
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, {profile.firstName}.
          </h1>
          <p className="mt-4 max-w-lg text-[13.5px] font-light leading-relaxed text-espresso/55">
            Your profile, preferences, saved pieces and order history — securely
            associated with your client account.
          </p>
        </div>
      </Reveal>

      {syncStatus !== "guest" && (
        <div
          role={syncStatus === "error" ? "alert" : "status"}
          aria-live="polite"
          className={cn(
            "mt-6 flex flex-wrap items-center justify-between gap-3 border px-5 py-3.5 text-[12px]",
            syncStatus === "error" ? "border-[#b66b58]/50 bg-[#b66b58]/5 text-espresso" : "border-line bg-parchment text-espresso/65"
          )}
        >
          <span>
            {syncStatus === "loading" && "Loading your saved account details…"}
            {syncStatus === "saving" && "Saving your latest account changes…"}
            {syncStatus === "synced" && "Your account details are synchronised."}
            {syncStatus === "error" && syncError}
          </span>
          {syncStatus === "error" && (
            <button onClick={retryCustomerSync} className="shrink-0 border border-linedark px-4 py-2 text-[10px] uppercase tracking-[0.18em] hover:border-espresso">
              Retry sync
            </button>
          )}
        </div>
      )}

      <div className={cn(
        "mt-10 grid gap-12 lg:grid-cols-[220px_1fr]",
        (syncStatus === "loading" || syncStatus === "error") && "pointer-events-none opacity-60"
      )}>
        {/* Nav */}
        <nav className="thin-scroll -mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0" aria-label="Account sections">
          <div className="flex gap-6 lg:flex-col lg:gap-1">
            {SECTIONS.map((s) => (
              <Link
                key={s.id}
                to={s.id === "overview" ? "/account" : `/account/${s.id}`}
                className={cn(
                  "label-caps whitespace-nowrap border-b pb-3 transition-colors duration-300 lg:border-b-0 lg:border-l-2 lg:py-2.5 lg:pl-4",
                  active === s.id
                    ? "border-espresso text-espresso"
                    : "border-transparent text-espresso/45 hover:text-espresso/80"
                )}
                aria-current={active === s.id ? "page" : undefined}
              >
                {s.label}
              </Link>
            ))}
          </div>
        </nav>

        {/* Content */}
        <div>
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
            >
              {active === "overview" && <Overview />}
              {active === "orders" && <Orders />}
              {active === "returns" && <ReturnsHistory />}
              {active === "profile" && <ProfileSection />}
              {active === "sizes" && <SizesSection />}
              {active === "addresses" && <AddressesSection />}
              {active === "preferences" && <PreferencesSection />}
              {active === "settings" && <SettingsSection />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ————— Gate ————— */

function AccountGate() {
  return (
    <div className="mx-auto flex max-w-[1440px] flex-col items-center px-5 pb-32 pt-44 text-center md:px-10">
      <span className="serif text-7xl font-light italic text-espresso/15">M</span>
      <p className="label-luxe mt-8 text-espresso/50">Private client space</p>
      <h1 className="serif mt-4 text-4xl font-medium leading-[1.08] text-espresso md:text-5xl">
        Your profile is behind the salon door.
      </h1>
      <p className="mx-auto mt-5 max-w-md text-[14px] font-light leading-[1.9] text-espresso/60">
        Sign in to see your orders, saved sizes, addresses and personal edit —
        or create a client profile in a minute.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/login?redirect=/account"
          className="bg-espresso px-9 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors duration-500 hover:bg-bark"
        >
          Sign in
        </Link>
        <Link
          to="/signup"
          className="border border-linedark px-9 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-espresso transition-colors duration-500 hover:border-espresso"
        >
          Create an account
        </Link>
      </div>
    </div>
  );
}

/* ————— Overview ————— */

function Overview() {
  const { profile, orders, wishlist } = useShop();
  const [edit, setEdit] = useState<Product[]>([]);
  const last = orders[0];

  useEffect(() => {
    apiForYou(profile).then(setEdit);
  }, [profile]);

  return (
    <div className="space-y-14">
      {last && (
        <section className="border border-line bg-parchment p-7 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="label-caps text-espresso/45">Latest order · {last.number}</p>
              <p className="serif mt-2.5 text-2xl text-espresso">{last.items[0]?.name}{last.items.length > 1 ? ` and ${last.items.length - 1} more` : ""}</p>
              <p className="mt-1.5 text-[12.5px] font-light text-espresso/55">
                Placed {formatDate(last.placedAt)} · {last.deliveryEstimate}
              </p>
            </div>
            <div className="flex flex-col items-start gap-3">
              <StatusChip status={last.status} />
              <div className="flex flex-wrap items-center gap-5">
                <Link
                  to={`/account/orders/${last.id}`}
                  className="label-caps bg-espresso px-5 py-2.5 text-ivory transition-colors hover:bg-bark"
                >
                  Track
                </Link>
                <Link to="/account/orders" className="label-caps text-bronze underline decoration-linedark underline-offset-4">
                  All orders
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="label-luxe text-espresso/50">Your edit</p>
            <h2 className="serif mt-3 text-3xl font-light text-espresso">
              Selected for your profile
            </h2>
          </div>
          <Link to="/account/preferences" className="label-caps text-bronze underline decoration-linedark underline-offset-4">
            Refine preferences
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {edit.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
      {[
        { label: "Saved size", value: profile.savedSizes.find((s) => s.category === "all")?.size ?? "—", to: "/account/sizes" },
        { label: "Wishlist pieces", value: String(wishlist.length), to: "/wishlist" },
        { label: "Orders placed", value: String(orders.length), to: "/account/orders" },
      ].map((c) => (
          <Link key={c.label} to={c.to} className="border border-line p-6 transition-colors duration-300 hover:border-espresso">
            <p className="label-caps text-espresso/45">{c.label}</p>
            <p className="serif mt-3 text-3xl font-medium text-espresso">{c.value}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}

/* ————— Orders ————— */

function Orders() {
  const { orders } = useShop();
  const [openId, setOpenId] = useState<string | null>(orders[0]?.id ?? null);

  return (
    <div className="space-y-4">
      {orders.length === 0 && (
        <p className="py-16 text-center text-[14px] font-light text-espresso/55">
          No orders yet. When you commission a piece, its journey appears here.
        </p>
      )}
      {orders.map((o) => (
        <div key={o.id} className="border border-line">
          <button
            onClick={() => setOpenId(openId === o.id ? null : o.id)}
            className="flex w-full flex-wrap items-center justify-between gap-4 px-6 py-5 text-left"
            aria-expanded={openId === o.id}
          >
            <div>
              <p className="label-caps text-espresso/45">{o.number} · {formatDate(o.placedAt)}</p>
              <p className="serif mt-1.5 text-lg text-espresso">
                {o.items.length} piece{o.items.length > 1 ? "s" : ""} · {formatPrice(o.total)}
              </p>
            </div>
            <div className="flex items-center gap-5">
              <StatusChip status={o.status} />
              <IconChevron className={cn("h-4 w-4 text-espresso/50 transition-transform duration-300", openId === o.id && "rotate-180")} />
            </div>
          </button>
          <AnimatePresence initial={false}>
            {openId === o.id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="border-t border-line px-6 py-6">
                  {/* Status timeline */}
                  <div className="flex flex-wrap items-center gap-2">
                    {STATUS_FLOW.map((s, i) => (
                      <span key={s} className="flex items-center gap-2">
                        <span
                          className={cn(
                            "px-3 py-1.5 text-[10px] uppercase tracking-[0.18em]",
                            STATUS_FLOW.indexOf(o.status) >= i
                              ? "bg-espresso text-ivory"
                              : "border border-line text-espresso/40"
                          )}
                        >
                          {s.replace("-", " ")}
                        </span>
                        {i < STATUS_FLOW.length - 1 && <span className="h-px w-4 bg-linedark" />}
                      </span>
                    ))}
                  </div>

                  <ul className="mt-6 space-y-4">
                    {o.items.map((it) => (
                      <li key={it.productId + it.size} className="flex items-center gap-4">
                        <div className="h-[70px] w-[56px] shrink-0 overflow-hidden bg-parchment">
                          <SmartImage src={it.image} alt={it.name} className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate serif text-[15.5px] text-espresso">{it.name}</p>
                          <p className="text-[12px] font-light text-espresso/55">
                            {it.colorName} · Size {it.size} · ×{it.qty}
                          </p>
                        </div>
                        <p className="text-[13.5px] text-espresso">{formatPrice(it.price * it.qty)}</p>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 grid gap-6 border-t border-line pt-5 text-[13px] font-light sm:grid-cols-2">
                    <div>
                      <p className="label-caps mb-2 text-espresso/45">Delivered to</p>
                      <p className="leading-relaxed text-espresso/70">
                        {o.address.firstName} {o.address.lastName}<br />
                        {o.address.street}<br />
                        {o.address.postal} {o.address.city}, {o.address.country}
                      </p>
                    </div>
                    <div>
                      <p className="label-caps mb-2 text-espresso/45">Order totals</p>
                      <p className="leading-relaxed text-espresso/70">
                        Subtotal {formatPrice(o.subtotal)}<br />
                        Shipping {o.shipping === 0 ? "complimentary" : formatPrice(o.shipping)}
                        {o.discount > 0 && <> · Discount −{formatPrice(o.discount)}</>}
                        <br />
                        <span className="text-espresso">Total {formatPrice(o.total)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-7 border-t border-line pt-5">
                    <Link
                      to={`/account/orders/${o.id}`}
                      className="bg-espresso px-6 py-3 text-[10.5px] font-medium uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark"
                    >
                      Track this order
                    </Link>
                    <button
                      onClick={() =>
                        document.dispatchEvent(
                          new CustomEvent("mova:open-curator", {
                            detail: `I have a question about order ${o.number}.`,
                          })
                        )
                      }
                      className="text-[10.5px] uppercase tracking-[0.2em] text-espresso/60 underline decoration-linedark underline-offset-4 transition-colors hover:text-espresso"
                    >
                      Ask the atelier
                    </button>
                  </div>
                  {o.status === "delivered" && <ReturnRequestForm order={o} /> }
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}


function ReturnsHistory() {
  const [requests, setRequests] = useState<ReturnRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try { setRequests(await fetchCustomerReturnRequests()); }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : "Return history could not be loaded."); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label-caps text-espresso/45">Aftercare</p>
          <h2 className="serif mt-2 text-2xl text-espresso">Your return requests</h2>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="border border-linedark px-4 py-2.5 text-[10px] uppercase tracking-[0.16em] text-espresso disabled:opacity-50">
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      {error && <p role="alert" className="border border-line bg-parchment p-4 text-[12px] text-espresso/70">{error}</p>}
      {loading && <p className="py-8 text-[13px] text-espresso/55">Loading your return history…</p>}
      {!loading && !error && requests.length === 0 && <p className="border border-line px-6 py-12 text-center text-[13px] text-espresso/55">No return requests yet. Eligible delivered orders can be submitted from your Orders section.</p>}
      {requests.map((request) => (
        <article key={request.id} className="border border-line p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label-caps text-espresso/45">{request.orderNumber} · {new Date(request.createdAt).toLocaleDateString()}</p>
              <p className="mt-2 text-[13px] text-espresso">{request.reason.replaceAll("_", " ")}</p>
            </div>
            <span className="border border-linedark px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-espresso/70">{request.status}</span>
          </div>
          <ul className="mt-4 space-y-1 text-[12px] text-espresso/60">
            {request.items.map((item, index) => <li key={item.productId + item.size + index}>{item.name} · Size {item.size} · Qty {item.quantity}</li>)}
          </ul>
          {request.note && <p className="mt-3 text-[12px] leading-relaxed text-espresso/55">{request.note}</p>}
          <p className="mt-4 text-[11px] leading-relaxed text-espresso/45">Status updates appear here after the atelier reviews your request. A return label or refund is not issued automatically.</p>
        </article>
      ))}
    </section>
  );
}

function ReturnRequestForm({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReturnRequestReason>("size_or_fit");
  const [itemIndex, setItemIndex] = useState("0");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const selected = order.items[Number(itemIndex)];

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || submitting) return;
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const result = await submitCustomerReturnRequest({
        orderId: order.id,
        reason,
        note,
        items: [{ productId: selected.productId, size: selected.size, quantity: Number(quantity) }],
      });
      setMessage(`Return request ${result.id} received. It is awaiting review; no return label or refund has been issued.`);
      setOpen(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Your return request could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-6 border-t border-line pt-5">
      {message ? (
        <p role="status" className="text-[12px] leading-relaxed text-espresso/65">{message}</p>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="text-[10.5px] uppercase tracking-[0.2em] text-bronze underline decoration-linedark underline-offset-4 hover:text-espresso"
          aria-expanded={open}
        >
          {open ? "Close return request" : "Request a return"}
        </button>
      )}
      {error && <p role="alert" className="mt-3 text-[12px] text-[#8a4030]">{error}</p>}
      {open && (
        <form onSubmit={submit} className="mt-5 max-w-xl space-y-4 border border-line bg-parchment p-5">
          <p className="label-caps text-espresso/50">Return request · {order.number}</p>
          <div>
            <label className="label-caps text-espresso/50" htmlFor={`return-item-${order.id}`}>Item</label>
            <select
              id={`return-item-${order.id}`}
              value={itemIndex}
              onChange={(event) => { setItemIndex(event.target.value); setQuantity("1"); }}
              className="mt-2 w-full border border-linedark bg-ivory px-3 py-3 text-[13px] text-espresso"
            >
              {order.items.map((item, index) => (
                <option key={`${item.productId}-${item.size}-${index}`} value={String(index)}>
                  {item.name} · Size {item.size} · ×{item.qty}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-caps text-espresso/50" htmlFor={`return-reason-${order.id}`}>Reason</label>
              <select
                id={`return-reason-${order.id}`}
                value={reason}
                onChange={(event) => setReason(event.target.value as ReturnRequestReason)}
                className="mt-2 w-full border border-linedark bg-ivory px-3 py-3 text-[13px] text-espresso"
              >
                <option value="size_or_fit">Size or fit</option>
                <option value="wrong_item">Wrong item received</option>
                <option value="damaged_or_defective">Damaged or defective</option>
                <option value="changed_mind">Changed my mind</option>
              </select>
            </div>
            <div>
              <label className="label-caps text-espresso/50" htmlFor={`return-quantity-${order.id}`}>Quantity</label>
              <select
                id={`return-quantity-${order.id}`}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                className="mt-2 w-full border border-linedark bg-ivory px-3 py-3 text-[13px] text-espresso"
              >
                {Array.from({ length: Math.max(1, selected?.qty ?? 1) }, (_, index) => index + 1).map((value) => (
                  <option key={value} value={String(value)}>{value}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label-caps text-espresso/50" htmlFor={`return-note-${order.id}`}>Additional details (optional)</label>
            <textarea
              id={`return-note-${order.id}`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              rows={3}
              className="mt-2 w-full resize-y border border-linedark bg-ivory px-3 py-3 text-[13px] text-espresso"
              placeholder="Tell us a little more about the issue."
            />
          </div>
          <p className="text-[11px] leading-relaxed text-espresso/55">
            Submitting a request does not approve the return or automatically issue a label or refund. The atelier will review it under the final published returns policy.
          </p>
          <button
            type="submit"
            disabled={submitting || !selected}
            className="bg-espresso px-6 py-3 text-[10.5px] uppercase tracking-[0.2em] text-ivory disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting…" : "Submit return request"}
          </button>
        </form>
      )}
    </div>
  );
}

function StatusChip({ status }: { status: Order["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 border px-3 py-1.5 text-[10px] uppercase tracking-[0.18em]",
        status === "delivered" ? "border-[#7d8f6f] text-[#5c6f4f]" : "border-linedark text-espresso/70"
      )}
    >
      <span className={cn("h-[5px] w-[5px] rounded-full", status === "delivered" ? "bg-[#7d8f6f]" : "bg-bronze")} />
      {status.replace("-", " ")}
    </span>
  );
}

/* ————— Profile ————— */

function ProfileSection() {
  const { profile, updateProfile, pushToast } = useShop();
  const [form, setForm] = useState({ firstName: profile.firstName, lastName: profile.lastName, email: profile.email });

  useEffect(() => {
    setForm({ firstName: profile.firstName, lastName: profile.lastName, email: profile.email });
  }, [profile.firstName, profile.lastName, profile.email]);

  return (
    <section className="max-w-lg">
      <p className="label-luxe text-espresso/50">Profile</p>
      <h2 className="serif mt-3 text-3xl font-light text-espresso">Who we write to</h2>
      <div className="mt-7 space-y-5">
        <AccountField label="First name" value={form.firstName} onChange={(v) => setForm({ ...form, firstName: v })} />
        <AccountField label="Last name" value={form.lastName} onChange={(v) => setForm({ ...form, lastName: v })} />
        <AccountField label="Account email" value={form.email} onChange={() => undefined} disabled />
        <p className="text-[11.5px] font-light text-espresso/50">Your sign-in email is managed by your secure account. Email changes require a separate verification step.</p>
      </div>
      <button
        onClick={() => {
          updateProfile({ firstName: form.firstName, lastName: form.lastName });
          pushToast("Profile updated", "Your details are saved", "neutral");
        }}
        className="mt-8 bg-espresso px-8 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors hover:bg-bark"
      >
        Save changes
      </button>
    </section>
  );
}

/* ————— Sizes ————— */

function SizesSection() {
  const { profile, updateProfile, pushToast } = useShop();
  const [sizes, setSizes] = useState(profile.savedSizes);

  useEffect(() => {
    setSizes(profile.savedSizes);
  }, [profile.savedSizes]);

  const update = (cat: string, size: string) => {
    const existing = sizes.find((s) => s.category === cat);
    const next = existing
      ? sizes.map((s) => (s.category === cat ? { ...s, size } : s))
      : [...sizes, { category: cat, size }];
    setSizes(next);
  };

  return (
    <section className="max-w-xl">
      <p className="label-luxe text-espresso/50">Saved sizes</p>
      <h2 className="serif mt-3 text-3xl font-light text-espresso">Your fit, remembered</h2>
      <p className="mt-3 text-[13px] font-light leading-relaxed text-espresso/55">
        Sizes are suggested on product pages and refined by the future fit
        intelligence as your profile learns.
      </p>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {[
          { id: "all" as const, label: "General" },
          ...CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
        ].map((row) => {
          const saved = sizes.find((s) => s.category === row.id);
          return (
            <div key={row.id} className="flex items-center justify-between py-4">
              <span className="serif text-lg text-espresso">{row.label}</span>
              <select
                value={saved?.size ?? ""}
                onChange={(e) => update(row.id, e.target.value)}
                aria-label={`Size for ${row.label}`}
                className="border border-linedark bg-parchment px-4 py-2.5 text-[13px] font-light text-espresso focus:border-espresso focus:outline-none"
              >
                <option value="" disabled>Not set</option>
                {Array.from({ length: 12 }, (_, i) => 35 + i).map((n) => (
                  <option key={n} value={String(n)}>EU {n}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
      <button
        onClick={() => {
          updateProfile({ savedSizes: sizes });
          pushToast("Sizes saved", "They'll be suggested on product pages", "neutral");
        }}
        className="mt-8 bg-espresso px-8 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors hover:bg-bark"
      >
        Save sizes
      </button>
    </section>
  );
}

/* ————— Addresses ————— */

function AddressesSection() {
  const { profile, updateProfile, pushToast } = useShop();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ label: "", firstName: "", lastName: "", street: "", city: "", postal: "", country: "", phone: "" });

  return (
    <section className="max-w-2xl">
      <p className="label-luxe text-espresso/50">Addresses</p>
      <h2 className="serif mt-3 text-3xl font-light text-espresso">Where the courier calls</h2>
      <div className="mt-8 space-y-4">
        {profile.addresses.map((a) => (
          <div key={a.id} className="border border-line bg-parchment p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="label-caps text-espresso/45">{a.label}</p>
                <p className="mt-2.5 text-[14px] font-light leading-relaxed text-espresso/75">
                  {a.firstName} {a.lastName} · {a.phone}<br />
                  {a.street}<br />
                  {a.postal} {a.city}, {a.country}
                </p>
              </div>
              <span className="border border-linedark px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-espresso/60">Default</span>
            </div>
          </div>
        ))}

        {adding && (
          <div className="border border-line p-6">
            <p className="label-caps mb-5 text-espresso/45">New address</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <AccountField label="Label" value={form.label} onChange={(v) => setForm({ ...form, label: v })} placeholder="e.g. Atelier / Office" />
              <AccountField label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
              <AccountField label="First name" value={form.firstName} onChange={(v) => setForm({ ...form, firstName: v })} />
              <AccountField label="Last name" value={form.lastName} onChange={(v) => setForm({ ...form, lastName: v })} />
              <div className="sm:col-span-2"><AccountField label="Street & number" value={form.street} onChange={(v) => setForm({ ...form, street: v })} /></div>
              <AccountField label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
              <AccountField label="Postal code" value={form.postal} onChange={(v) => setForm({ ...form, postal: v })} />
              <AccountField label="Country" value={form.country} onChange={(v) => setForm({ ...form, country: v })} />
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  const requiredFields = [
                    form.firstName,
                    form.lastName,
                    form.street,
                    form.city,
                    form.postal,
                    form.country,
                    form.phone,
                  ];
                  if (requiredFields.some((value) => !value.trim())) {
                    pushToast("Complete every address field before saving", undefined, "neutral");
                    return;
                  }
                  if (!/^[A-Za-z]{2}$/.test(form.country.trim())) {
                    pushToast("Enter the two-letter country code, such as PT or IN", undefined, "neutral");
                    return;
                  }
                  if (!/^[+0-9(). -]{7,32}$/.test(form.phone.trim())) {
                    pushToast("Enter a valid delivery phone number", undefined, "neutral");
                    return;
                  }
                  updateProfile({
                    addresses: [
                      ...profile.addresses,
                      { ...form, id: `a${Date.now()}`, label: form.label || "Address" },
                    ],
                  });
                  setAdding(false);
                  setForm({ label: "", firstName: "", lastName: "", street: "", city: "", postal: "", country: "", phone: "" });
                  pushToast("Address added", undefined, "neutral");
                }}
                className="bg-espresso px-7 py-3.5 text-[11px] uppercase tracking-[0.22em] text-ivory hover:bg-bark"
              >
                Add address
              </button>
              <button onClick={() => setAdding(false)} className="border border-linedark px-7 py-3.5 text-[11px] uppercase tracking-[0.22em] text-espresso">
                Cancel
              </button>
            </div>
          </div>
        )}

        {!adding && (
          <button
            onClick={() => setAdding(true)}
            className="border border-dashed border-linedark px-7 py-4 text-[11px] uppercase tracking-[0.22em] text-espresso/60 transition-colors hover:border-espresso hover:text-espresso"
          >
            + Add an address
          </button>
        )}
      </div>
    </section>
  );
}

/* ————— Preferences ————— */

function PreferencesSection() {
  const { profile, updateProfile, pushToast } = useShop();
  const [prefs, setPrefs] = useState(profile.preferences);

  useEffect(() => {
    setPrefs(profile.preferences);
  }, [profile.preferences]);

  const toggle = (key: "colors" | "occasions" | "categories" | "styles", value: string) => {
    setPrefs((p) => {
      const list = p[key] as string[];
      return { ...p, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });
  };

  return (
    <section className="max-w-2xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-luxe text-espresso/50">Style preferences</p>
          <h2 className="serif mt-3 text-3xl font-light text-espresso">What your edit is made of</h2>
          <p className="mt-3 max-w-md text-[13px] font-light leading-relaxed text-espresso/55">
            These quietly shape “Curated for you” across the house — on the
            homepage, in suggestions, and in The Curator's selections.
          </p>
        </div>
        <span className="flex items-center gap-2 border border-line px-4 py-2 text-[10.5px] uppercase tracking-[0.18em] text-espresso/55">
          <IconSpark className="h-3.5 w-3.5 text-bronze" /> Learns as you browse
        </span>
      </div>

      <PreferenceGroup title="Preferred colours">
        <div className="flex flex-wrap gap-2.5">
          {COLOR_FILTERS.map((c) => (
            <ChipButton
              key={c.id}
              label={c.label}
              active={prefs.colors.includes(c.id)}
              onClick={() => toggle("colors", c.id)}
              swatch={c.hex}
            />
          ))}
        </div>
      </PreferenceGroup>

      <PreferenceGroup title="Occasions you dress for">
        <div className="flex flex-wrap gap-2.5">
          {OCCASIONS.map((o) => (
            <ChipButton
              key={o.id}
              label={o.label}
              active={prefs.occasions.includes(o.id)}
              onClick={() => toggle("occasions", o.id)}
            />
          ))}
        </div>
      </PreferenceGroup>

      <PreferenceGroup title="Categories you wear">
        <div className="flex flex-wrap gap-2.5">
          {CATEGORIES.map((c) => (
            <ChipButton
              key={c.id}
              label={c.label}
              active={prefs.categories.includes(c.id)}
              onClick={() => toggle("categories", c.id)}
            />
          ))}
        </div>
      </PreferenceGroup>

      <PreferenceGroup title="Styles that feel like you">
        <div className="flex flex-wrap gap-2.5">
          {["quiet luxury", "classic", "minimal", "evening", "textural", "soft", "structured", "versatile"].map((s) => (
            <ChipButton key={s} label={s} active={prefs.styles.includes(s)} onClick={() => toggle("styles", s)} />
          ))}
        </div>
      </PreferenceGroup>

      <PreferenceGroup title="Usual price range">
        <div className="flex flex-wrap gap-2.5">
          {PRICE_BANDS.map(([, , label]) => (
            <ChipButton
              key={label}
              label={label}
              active={prefs.budget === label}
              onClick={() => setPrefs((p) => ({ ...p, budget: label }))}
            />
          ))}
        </div>
      </PreferenceGroup>

      <button
        onClick={() => {
          updateProfile({ preferences: prefs });
          pushToast("Preferences saved", "Your edit will reflect them", "neutral");
        }}
        className="mt-10 bg-espresso px-8 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors hover:bg-bark"
      >
        Save preferences
      </button>
    </section>
  );
}

/* ————— Settings ————— */

function SettingsSection() {
  const { profile, updateProfile, pushToast } = useShop();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [lang, setLang] = useState("English");
  const [currency, setCurrency] = useState("EUR €");

  return (
    <section className="max-w-lg">
      <p className="label-luxe text-espresso/50">Settings</p>
      <h2 className="serif mt-3 text-3xl font-light text-espresso">The house, your way</h2>
      <div className="mt-8 space-y-7">
        <div className="flex items-center justify-between border-b border-line pb-6">
          <div>
            <p className="text-[14px] text-espresso">The {BRAND.name} Letter</p>
            <p className="mt-1 text-[12px] font-light text-espresso/55">One letter a month, no more.</p>
          </div>
          <button
            onClick={() => updateProfile({ newsletter: !profile.newsletter })}
            aria-label="Toggle newsletter"
            className={cn(
              "relative h-6 w-11 rounded-full border transition-colors duration-300",
              profile.newsletter ? "border-espresso bg-espresso" : "border-linedark bg-sand"
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 h-4.5 w-4.5 h-[18px] w-[18px] rounded-full bg-ivory transition-all duration-300",
                profile.newsletter ? "left-[24px]" : "left-0.5"
              )}
            />
          </button>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="label-caps mb-2.5 text-espresso/50">Language</p>
            <select value={lang} onChange={(e) => setLang(e.target.value)} className="w-full border border-linedark bg-parchment px-4 py-3 text-[13.5px] font-light text-espresso focus:border-espresso focus:outline-none">
              {["English", "Português", "Français", "Italiano", "Deutsch", "日本語"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <p className="label-caps mb-2.5 text-espresso/50">Currency</p>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full border border-linedark bg-parchment px-4 py-3 text-[13.5px] font-light text-espresso focus:border-espresso focus:outline-none">
              {["EUR €", "USD $", "GBP £", "CHF ₣", "JPY ¥"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-line pt-7">
          <button
            onClick={() => {
              signOut();
              pushToast("You've left the client space", "Your account details remain saved to your account", "neutral");
              navigate("/");
            }}
            className="border border-linedark px-7 py-3.5 text-[11px] uppercase tracking-[0.22em] text-espresso transition-colors hover:border-espresso"
          >
            Sign out
          </button>
        </div>
      </div>
    </section>
  );
}

/* ————— small bits ————— */

function AccountField({ label, value, onChange, placeholder, disabled = false }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; disabled?: boolean }) {
  return (
    <div>
      <label className="label-caps text-espresso/50">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={disabled}
        className="mt-2 w-full border border-linedark bg-parchment px-4 py-3.5 text-[14px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none disabled:cursor-not-allowed disabled:opacity-65"
      />
    </div>
  );
}

function PreferenceGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-9 border-t border-line pt-7">
      <p className="label-caps mb-4 text-espresso/45">{title}</p>
      {children}
    </div>
  );
}

function ChipButton({
  label,
  active,
  onClick,
  swatch,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  swatch?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 border px-4 py-2.5 text-[12.5px] font-light transition-colors duration-300",
        active ? "border-espresso bg-espresso text-ivory" : "border-linedark text-espresso/70 hover:border-espresso/60"
      )}
    >
      {swatch && (
        <span className="h-3.5 w-3.5 rounded-full border border-ivory/30" style={{ background: swatch }} />
      )}
      {label}
      {active && <IconCheck className="h-3 w-3" />}
    </button>
  );
}
