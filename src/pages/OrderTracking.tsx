import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import type { OrderStatus } from "@/lib/types";
import { useCatalogStore } from "@/store/catalogStore";
import { useShop } from "@/store/ShopContext";
import { BRAND } from "@/lib/brand";
import { useAuth } from "@/store/AuthContext";
import { SmartImage } from "@/components/ui/SmartImage";
import { Reveal } from "@/components/ui/Reveal";
import { ErrorState } from "@/components/ui/states";
import { IconCheck, IconMap, IconSpark, IconTruck } from "@/components/ui/icons";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/utils/cn";

/* ————————————————————————————————————————————————
   MOVA · Order tracking
   Fulfilment status is read from the trusted order record.
   Dates are estimated milestones, not live carrier scans.
   ———————————————————————————————————————————————— */

const STEPS: { id: OrderStatus; label: string; note: string; offsetDays: number }[] = [
  { id: "confirmed", label: "Order confirmed", note: "The atelier received your commission.", offsetDays: 0 },
  { id: "in-preparation", label: "In preparation", note: "Finishing, inspection and house wrapping.", offsetDays: 1 },
  { id: "shipped", label: "Shipped", note: "Handed to Atelier Logistics.", offsetDays: 2 },
  { id: "out-for-delivery", label: "Out for delivery", note: "On the way to your address.", offsetDays: 3 },
  { id: "delivered", label: "Delivered", note: "The journey is complete.", offsetDays: 5 },
];

export function OrderTracking() {
  const { orderId } = useParams();
  const { orders, addToBag, setOverlay } = useShop();
  const { authenticated } = useAuth();
  const storeProducts = useCatalogStore((s) => s.products);
  const publishedProducts = storeProducts.filter((product) => product.status === "published");
  const order = orders.find((o) => o.id === orderId);

  const timeline = useMemo(() => {
    if (!order) return [];
    const placed = new Date(order.placedAt);
    return STEPS.map((s) => {
      const d = new Date(placed);
      d.setDate(d.getDate() + s.offsetDays);
      return { ...s, date: d };
    });
  }, [order]);

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-32 md:px-10">
        <ErrorState
          title="Your client profile is closed"
          body="Sign in to follow your orders and see their journey from the atelier to your door."
        />
        <div className="flex justify-center gap-8">
          <Link
            to={`/login?redirect=${encodeURIComponent(`/account/orders/${orderId}`)}`}
            className="bg-espresso px-8 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors hover:bg-bark"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="pt-32">
        <ErrorState
          title="This order isn't in the ledger"
          body="We couldn't find an order with that reference. It may not have been recorded under this profile."
        />
      </div>
    );
  }

  const trackingStatus = order.status === "processing" ? "in-preparation" : order.status;
  const isCancelled = trackingStatus === "cancelled";
  const currentIdx = isCancelled ? -1 : STEPS.findIndex((s) => s.id === trackingStatus);
  const activeStep = STEPS[Math.max(0, currentIdx)];
  const progress = isCancelled ? 0 : trackingStatus === "delivered" ? 100 : Math.max(0, currentIdx / (STEPS.length - 1)) * 100;

  const reorder = () => {
    order.items.forEach((it) => {
      const p = publishedProducts.find((product) => product.id === it.productId);
      if (!p) return;
      const color = p.colors.find((c) => c.name === it.colorName) ?? p.colors[0];
      addToBag(p.id, color.id, it.size, it.qty);
    });
    setOverlay("bagOpen", true);
  };

  const askAtelier = () => {
    document.dispatchEvent(
      new CustomEvent("mova:open-curator", {
        detail: `I have a question about order ${order.number}.`,
      })
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      {/* Header */}
      <Reveal>
        <nav className="label-caps text-espresso/45" aria-label="Breadcrumb">
          <Link to="/account/orders" className="transition-colors hover:text-espresso">Orders</Link>
          <span className="mx-2">/</span>
          <span className="text-espresso/70">{order.number}</span>
        </nav>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="label-luxe text-espresso/50">Order {order.number}</p>
            <h1 className="serif mt-3 text-4xl font-medium text-espresso md:text-5xl">
              {order.status === "delivered"
                ? "Delivered, and now yours."
                : order.status === "out-for-delivery"
                ? "On its way to you."
                : "In the atelier's hands."}
            </h1>
            <p className="mt-3 text-[13.5px] font-light text-espresso/60">
              Placed {formatDate(order.placedAt)} · {order.deliveryEstimate}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={askAtelier}
              className="flex items-center gap-2.5 border border-linedark px-6 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso"
            >
              <IconSpark className="h-3.5 w-3.5 text-bronze" /> Ask the atelier
            </button>
            <button
              onClick={reorder}
              className="bg-espresso px-6 py-3.5 text-[10.5px] font-medium uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark"
            >
              Order these again
            </button>
          </div>
        </div>
      </Reveal>

      {/* Timeline */}
      <Reveal delay={0.1} className="mt-14 border border-line bg-parchment p-7 md:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="label-caps text-espresso/45">Estimated journey · {order.number}</p>
            <p className="serif mt-2 text-xl text-espresso">
              {isCancelled ? "Order cancelled" : activeStep.label}
            </p>
            <p className="mt-1 text-[12.5px] font-light text-espresso/55">{isCancelled ? "This order was cancelled by the atelier. If payment was collected, the team will contact you about the refund." : activeStep.note}</p>
          </div>
          <div className="flex items-center gap-3 border border-linedark bg-ivory px-5 py-3">
            <IconTruck className="h-4 w-4 text-espresso/55" />
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-espresso/60">{BRAND.name} order reference</p>
              <p className="text-[12px] font-light text-espresso">Ref. {order.number}</p>
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11px] font-light text-espresso/45">Milestone dates are estimates. The order status is updated by the {BRAND.name} atelier; live carrier tracking is not connected yet.</p>

        {/* Desktop timeline */}
        <div className="mt-12 hidden md:block">
          <div className="relative">
            <div className="absolute left-0 right-0 top-[13px] h-px bg-linedark" />
            <motion.div
              className="absolute left-0 top-[13px] h-px bg-espresso"
              initial={{ width: 0 }}
              whileInView={{ width: `${progress}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.4, ease: [0.22, 0.61, 0.36, 1], delay: 0.3 }}
            />
            <div className="relative flex justify-between">
              {timeline.map((s, i) => {
                const done = i <= currentIdx;
                const current = i === currentIdx;
                return (
                  <div key={s.id} className="flex w-1/5 flex-col items-center px-2 text-center">
                    <span
                      className={cn(
                        "flex h-[27px] w-[27px] items-center justify-center rounded-full border transition-colors duration-500",
                        done ? "border-espresso bg-espresso text-ivory" : "border-linedark bg-ivory text-espresso/35"
                      )}
                    >
                      {done && <IconCheck className="h-3 w-3" />}
                    </span>
                    <span className="relative mt-4">
                      {current && (
                        <span className="absolute -top-4 h-1.5 w-1.5 animate-pulse rounded-full bg-bronze" style={{ left: "50%", transform: "translateX(-50%)" }} />
                      )}
                      <p className={cn("text-[11px] font-medium uppercase tracking-[0.16em]", done ? "text-espresso" : "text-espresso/40")}>
                        {s.label}
                      </p>
                      <p className="mt-1.5 text-[11px] font-light text-espresso/50">{formatDate(s.date.toISOString())}</p>
                      <p className="mt-1 hidden text-[11px] font-light text-espresso/45 lg:block">{s.note}</p>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile timeline */}
        <div className="mt-10 space-y-0 md:hidden">
          {timeline.map((s, i) => {
            const done = i <= currentIdx;
            const current = i === currentIdx;
            return (
              <div key={s.id} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={cn(
                      "flex h-[26px] w-[26px] items-center justify-center rounded-full border",
                      done ? "border-espresso bg-espresso text-ivory" : "border-linedark bg-ivory text-espresso/35"
                    )}
                  >
                    {done && <IconCheck className="h-3 w-3" />}
                  </span>
                  {i < timeline.length - 1 && (
                    <span className={cn("w-px flex-1", i < currentIdx ? "bg-espresso" : "bg-linedark")} />
                  )}
                </div>
                <div className={cn("pb-7", current && "relative")}>
                  {current && <span className="absolute -left-7 top-1 h-1.5 w-1.5 animate-pulse rounded-full bg-bronze" />}
                  <p className={cn("text-[11px] font-medium uppercase tracking-[0.16em]", done ? "text-espresso" : "text-espresso/40")}>
                    {s.label}
                  </p>
                  <p className="mt-1 text-[11.5px] font-light text-espresso/55">{s.note}</p>
                  <p className="mt-1 text-[11px] font-light text-espresso/45">{formatDate(s.date.toISOString())}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Reveal>

      {/* Order content */}
      <div className="mt-12 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <Reveal>
          <div className="border border-line">
            <div className="border-b border-line px-6 py-5">
              <h2 className="serif text-2xl font-medium text-espresso">Your pieces</h2>
            </div>
            <ul className="divide-y divide-line">
              {order.items.map((it) => (
                <li key={it.productId + it.size} className="flex items-center gap-5 px-6 py-5">
                  <div className="h-[86px] w-[68px] shrink-0 overflow-hidden bg-parchment">
                    <SmartImage src={it.image} alt={it.name} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="serif truncate text-[17px] font-medium text-espresso">{it.name}</p>
                    <p className="mt-1 text-[12px] font-light text-espresso/55">
                      {it.colorName} · Size {it.size} · ×{it.qty}
                    </p>
                  </div>
                  <p className="text-[14px] text-espresso">{formatPrice(it.price * it.qty)}</p>
                </li>
              ))}
            </ul>
            <div className="flex items-baseline justify-between border-t border-line bg-parchment px-6 py-5">
              <span className="label-caps text-espresso/60">Order total</span>
              <span className="serif text-2xl font-medium text-espresso">{formatPrice(order.total)}</span>
            </div>
          </div>
        </Reveal>

        <div className="space-y-6">
          <Reveal delay={0.08}>
            <div className="border border-line bg-parchment p-6">
              <p className="label-caps flex items-center gap-2.5 text-espresso/45">
                <IconMap className="h-4 w-4" /> Delivery address
              </p>
              <p className="mt-4 text-[13.5px] font-light leading-[1.9] text-espresso/75">
                {order.address.firstName} {order.address.lastName} · {order.address.phone}
                <br />
                {order.address.street}
                <br />
                {order.address.postal} {order.address.city}, {order.address.country}
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.14}>
            <div className="border border-line bg-parchment p-6">
              <p className="label-caps text-espresso/45">The house notes</p>
              <p className="serif mt-4 text-[16px] italic leading-[1.8] text-espresso/70">
                “Your pieces leave the atelier in {BRAND.name}'s signature wrapping —
                a dust bag, cedar forms, and the care set for the material you chose.”
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.2}>
            <button
              onClick={askAtelier}
              className="w-full border border-linedark py-4 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors duration-400 hover:border-espresso"
            >
              Contact the atelier about this order
            </button>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
