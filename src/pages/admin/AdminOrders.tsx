import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCatalogStore } from "@/store/catalogStore";
import { useShop } from "@/store/ShopContext";
import type { AdminOrder, AdminOrderStatus } from "@/lib/types/admin";
import { ADMIN_ORDER_STATUSES, ADMIN_STATUS_LABELS } from "@/lib/types/admin";
import {
  OrderStatusPill,
  PaymentPill,
  AdminEmpty,
  PageHeader,
} from "@/components/admin/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { IconCheck, IconChevron, IconSearch } from "@/components/ui/icons";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/utils/cn";

/* ————— Atelier order management (frontend mock) ————— */

export function AdminOrders() {
  const { id } = useParams();
  const orders = useCatalogStore((s) => s.orders);
  const refreshOrders = useCatalogStore((s) => s.refreshOrders);
  const order = orders.find((o) => o.id === id);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");

  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setLoadError("");
    try {
      await refreshOrders();
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Live orders could not be loaded.");
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  if (order) return <OrderDetail order={order} />;
  return <OrderList orders={orders} onRefresh={() => void refresh()} refreshing={refreshing} loadError={loadError} />;
}

function OrderList({
  orders,
  onRefresh,
  refreshing,
  loadError,
}: {
  orders: AdminOrder[];
  onRefresh: () => void;
  refreshing: boolean;
  loadError: string;
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<AdminOrderStatus | "all">("all");

  const filtered = useMemo(() => {
    const lower = q.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (lower) {
        const hay = `${o.number} ${o.customer.name} ${o.customer.email}`.toLowerCase();
        if (!hay.includes(lower)) return false;
      }
      return true;
    });
  }, [orders, q, status]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader label="Atelier · Orders" title="Orders" />
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="border border-linedark px-5 py-3 text-[10px] uppercase tracking-[0.18em] text-espresso transition-colors hover:border-espresso disabled:opacity-50"
        >
          {refreshing ? "Refreshing…" : "Refresh live orders"}
        </button>
      </div>
      {loadError && (
        <p role="alert" className="border border-line bg-parchment/60 p-4 text-[12px] leading-relaxed text-espresso/70">
          {loadError}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setStatus("all")}
          className={cn(
            "border px-4 py-2 text-[10.5px] uppercase tracking-[0.16em] transition-colors",
            status === "all"
              ? "border-espresso bg-espresso text-ivory"
              : "border-linedark text-espresso/60 hover:border-espresso/60"
          )}
        >
          All · {orders.length}
        </button>
        {ADMIN_ORDER_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={cn(
              "border px-4 py-2 text-[10.5px] uppercase tracking-[0.16em] transition-colors",
              status === s
                ? "border-espresso bg-espresso text-ivory"
                : "border-linedark text-espresso/60 hover:border-espresso/60"
            )}
          >
            {ADMIN_STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="relative max-w-sm">
        <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso/40" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search orders or customers…"
          aria-label="Search orders"
          className="w-full border border-linedark bg-parchment py-3 pl-10 pr-4 text-[13px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <AdminEmpty title="No orders here" body="No orders match these filters." action={{ label: "Show all", onClick: () => { setQ(""); setStatus("all"); } }} />
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => (
            <Link
              key={o.id}
              to={`/admin/orders/${o.id}`}
              className="group flex flex-wrap items-center gap-x-6 gap-y-3 border border-line p-5 transition-colors hover:border-espresso/60"
            >
              <div className="min-w-0 flex-1 basis-56">
                <p className="label-caps text-espresso/45">{o.number}</p>
                <p className="mt-1.5 truncate text-[14px] font-light text-espresso">
                  {o.customer.name}
                </p>
                <p className="text-[11px] font-light text-espresso/45">
                  {formatDate(o.placedAt)} · {o.items.length} piece{o.items.length > 1 ? "s" : ""} · {o.deliveryEstimate}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <span className="text-[14px] text-espresso">{formatPrice(o.total)}</span>
                <PaymentPill payment={o.payment} />
                <OrderStatusPill status={o.status} />
                <IconChevron className="h-4 w-4 -rotate-90 text-espresso/35 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function OrderDetail({ order }: { order: AdminOrder }) {
  const navigate = useNavigate();
  const updateOrderStatus = useCatalogStore((s) => s.updateOrderStatus);
  const updateOrderPayment = useCatalogStore((s) => s.updateOrderPayment);
  const { pushToast } = useShop();
  const currentIdx = ADMIN_ORDER_STATUSES.indexOf(order.status);

  const [savingStatus, setSavingStatus] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const recordCashCollection = async () => {
    if (savingPayment) return;
    setSavingPayment(true);
    try {
      await updateOrderPayment(order.id);
      pushToast("Cash collection recorded", `${order.number} · payment settled`, "success");
    } catch (error) {
      pushToast("Cash collection was not recorded", error instanceof Error ? error.message : "Please try again.", "neutral");
    } finally {
      setSavingPayment(false);
    }
  };
  const setStatus = async (status: AdminOrderStatus) => {
    if (savingStatus || status === order.status) return;
    setSavingStatus(true);
    try {
      await updateOrderStatus(order.id, status);
      pushToast("Order updated", `${order.number} · ${ADMIN_STATUS_LABELS[status]}`, "success");
    } catch (error) {
      pushToast("Order was not updated", error instanceof Error ? error.message : "The secure order service could not update this order.", "neutral");
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
        <div>
          <button
            onClick={() => navigate("/admin/orders")}
            className="label-caps mb-3 text-bronze underline decoration-linedark underline-offset-4"
          >
            ← All orders
          </button>
          <p className="label-luxe text-espresso/45">Order {order.number}</p>
          <h1 className="serif mt-2 text-4xl font-medium text-espresso">
            {order.customer.name}
          </h1>
          <p className="mt-1.5 text-[12.5px] font-light text-espresso/55">
            {order.customer.email} · placed {formatDate(order.placedAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PaymentPill payment={order.payment} />
          <OrderStatusPill status={order.status} />
        </div>
      </div>

      {/* Status control */}
      <div className="border border-line bg-parchment/50 p-6">
        <p className="label-caps text-espresso/50">Fulfilment status</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {ADMIN_ORDER_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => void setStatus(s)}
              disabled={savingStatus || order.status === s}
              className={cn(
                "border px-4 py-2.5 text-[10.5px] uppercase tracking-[0.16em] transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                order.status === s
                  ? "border-espresso bg-espresso text-ivory"
                  : "border-linedark text-espresso/60 hover:border-espresso/60"
              )}
            >
              {ADMIN_STATUS_LABELS[s]}
            </button>
          ))}
        </div>

        {/* Mini timeline */}
        <div className="mt-7 flex flex-wrap items-center gap-2">
          {ADMIN_ORDER_STATUSES.filter((s) => s !== "cancelled").map((s, i) => (
            <span key={s} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em]",
                  order.status !== "cancelled" && i <= currentIdx
                    ? "bg-espresso text-ivory"
                    : "border border-line text-espresso/40"
                )}
              >
                {order.status !== "cancelled" && i <= currentIdx && (
                  <IconCheck className="h-3 w-3" />
                )}
                {ADMIN_STATUS_LABELS[s]}
              </span>
              {i < 5 && <span className="h-px w-3 bg-linedark" />}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        {/* Items */}
        <div className="border border-line">
          <div className="border-b border-line px-6 py-4">
            <h2 className="serif text-xl font-medium text-espresso">
              Pieces · {order.items.length}
            </h2>
          </div>
          <ul className="divide-y divide-line">
            {order.items.map((it) => (
              <li key={it.productId + it.size} className="flex items-center gap-4 px-6 py-4">
                <div className="h-[72px] w-[58px] shrink-0 overflow-hidden bg-parchment">
                  <SmartImage src={it.image} alt={it.name} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-light text-espresso">{it.name}</p>
                  <p className="mt-0.5 text-[11.5px] font-light text-espresso/50">
                    {it.colorName} · Size {it.size} · ×{it.qty}
                  </p>
                </div>
                <p className="text-[13.5px] text-espresso">{formatPrice(it.price * it.qty)}</p>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-line bg-parchment/60 px-6 py-5 text-[13px] font-light">
            <div className="flex justify-between"><span className="text-espresso/55">Subtotal</span><span className="text-espresso">{formatPrice(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-espresso/55">Shipping</span><span className="text-espresso">{order.shipping === 0 ? "Complimentary" : formatPrice(order.shipping)}</span></div>
            {(order.discount ?? 0) > 0 && <div className="flex justify-between"><span className="text-espresso/55">Promotion</span><span className="text-espresso">−{formatPrice(order.discount ?? 0)}</span></div>}
            {(order.tax ?? 0) > 0 && <div className="flex justify-between"><span className="text-espresso/55">Tax</span><span className="text-espresso">{formatPrice(order.tax ?? 0)}</span></div>}
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <span className="label-caps text-espresso/60">Total</span>
              <span className="serif text-2xl font-medium text-espresso">{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Side */}
        <div className="space-y-6">
          <div className="border border-line bg-parchment/50 p-6">
            <p className="label-caps text-espresso/45">Delivery</p>
            <p className="mt-3 text-[13px] font-light leading-[1.9] text-espresso/75">
              {order.address}
            </p>
            {order.phone && <p className="mt-2 text-[12px] font-light text-espresso/65">Phone · {order.phone}</p>}
            <p className="mt-2 text-[11.5px] font-light text-espresso/50">
              {order.deliveryEstimate}
            </p>
          </div>
          <div className="border border-line bg-parchment/50 p-6">
            <p className="label-caps text-espresso/45">Payment</p>
            <p className="mt-3 text-[13px] font-light text-espresso/75">
              {order.payment === "paid" && (order.paymentMethod === "cash_on_delivery" ? "Cash collection confirmed by the atelier." : "Paid in full — settled by the payment provider.")}
              {order.payment === "pending" && (order.paymentMethod === "cash_on_delivery"
                ? "Cash payment is due to the courier on delivery."
                : "Awaiting settlement from the selected payment method.")}
              {order.payment === "refunded" && "Refunded in full to the original method."}
            </p>
            {order.paymentMethod === "cash_on_delivery" && order.status === "delivered" && order.payment === "pending" && (
              <button
                type="button"
                onClick={() => void recordCashCollection()}
                disabled={savingPayment}
                className="mt-5 border border-espresso bg-espresso px-5 py-3 text-[10px] font-medium uppercase tracking-[0.18em] text-ivory transition-colors hover:bg-bark disabled:opacity-50"
              >
                {savingPayment ? "Recording…" : "Confirm cash collected"}
              </button>
            )}
            <p className="mt-2 text-[11.5px] font-light text-espresso/50">
              Cash-on-delivery payment is marked settled only after an administrator confirms collection. Online payment provider integration remains disabled.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
