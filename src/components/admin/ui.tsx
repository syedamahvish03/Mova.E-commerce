import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";
import type { AdminOrderStatus, PublishStatus } from "@/lib/types/admin";
import { ADMIN_STATUS_LABELS, PUBLISH_LABELS } from "@/lib/types/admin";
import { IconClose } from "@/components/ui/icons";
import { cn } from "@/utils/cn";

/* ————— Status pills ————— */

export function PublishPill({ status }: { status: PublishStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.16em]",
        status === "published" && "border-espresso bg-espresso text-ivory",
        status === "draft" && "border-linedark bg-sand/50 text-espresso/70",
        status === "out-of-stock" && "border-bronze/50 text-bronze",
        status === "archived" && "border-line text-espresso/40"
      )}
    >
      <span
        className={cn(
          "h-[4px] w-[4px] rounded-full",
          status === "published" && "bg-ivory",
          status === "draft" && "bg-espresso/50",
          status === "out-of-stock" && "bg-bronze",
          status === "archived" && "bg-espresso/25"
        )}
      />
      {PUBLISH_LABELS[status]}
    </span>
  );
}

export function OrderStatusPill({ status }: { status: AdminOrderStatus }) {
  const tone =
    status === "delivered"
      ? "border-[#7d8f6f]/60 text-[#5c6f4f]"
      : status === "cancelled"
      ? "border-[#9a4b3a]/50 text-[#8a4030]"
      : status === "out-for-delivery"
      ? "border-bronze/60 text-bronze"
      : status === "shipped" || status === "in-preparation"
      ? "border-linedark text-espresso/75"
      : "border-line text-espresso/55";
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.16em]",
        tone
      )}
    >
      {ADMIN_STATUS_LABELS[status]}
    </span>
  );
}

export function PaymentPill({ payment }: { payment: "paid" | "pending" | "refunded" }) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap border px-2.5 py-1 text-[9.5px] uppercase tracking-[0.16em]",
        payment === "paid" && "border-linedark text-espresso/70",
        payment === "pending" && "border-bronze/50 text-bronze",
        payment === "refunded" && "border-[#9a4b3a]/50 text-[#8a4030]"
      )}
    >
      {payment === "paid" ? "Paid" : payment === "pending" ? "Pending" : "Refunded"}
    </span>
  );
}

/* ————— Confirmation dialog ————— */

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[2px]"
            onClick={onCancel}
          />
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-5">
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.99 }}
              transition={{ duration: 0.35, ease: [0.22, 0.61, 0.36, 1] }}
              className="w-full max-w-md border border-line bg-ivory shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-label={title}
            >
              <div className="p-7">
                <div className="flex items-start justify-between gap-6">
                  <h3 className="serif text-2xl font-medium text-espresso">{title}</h3>
                  <button
                    onClick={onCancel}
                    aria-label="Close dialog"
                    className="flex h-8 w-8 shrink-0 items-center justify-center text-espresso/50 hover:text-espresso"
                  >
                    <IconClose className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-4 text-[13.5px] font-light leading-[1.85] text-espresso/70">
                  {body}
                </div>
                <div className="mt-8 flex justify-end gap-3">
                  <button
                    onClick={onCancel}
                    className="border border-linedark px-6 py-3 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={onConfirm}
                    className={cn(
                      "px-6 py-3 text-[10.5px] font-medium uppercase tracking-[0.2em] transition-colors",
                      danger
                        ? "bg-[#7c3526] text-ivory hover:bg-[#5f281c]"
                        : "bg-espresso text-ivory hover:bg-bark"
                    )}
                  >
                    {confirmLabel}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ————— Form primitives ————— */

export function AdminField({
  label,
  value,
  onChange,
  error,
  type = "text",
  placeholder,
  hint,
  textarea,
  rows = 4,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  hint?: string;
  textarea?: boolean;
  rows?: number;
  className?: string;
}) {
  const cls = cn(
    "mt-2 w-full border bg-parchment px-4 py-3 text-[13.5px] font-light text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none",
    error ? "border-[#9a4b3a]" : "border-linedark",
    className
  );
  return (
    <div>
      <label className="label-caps text-espresso/50">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          rows={rows}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cls}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cls}
        />
      )}
      {error && <p className="mt-1.5 text-[11.5px] font-light text-[#8a4030]">{error}</p>}
      {!error && hint && <p className="mt-1.5 text-[11px] font-light text-espresso/45">{hint}</p>}
    </div>
  );
}

export function AdminSelect({
  label,
  value,
  onChange,
  options,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  error?: string;
}) {
  return (
    <div>
      <label className="label-caps text-espresso/50">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "mt-2 w-full appearance-none border bg-parchment px-4 py-3 text-[13.5px] font-light text-espresso focus:border-espresso focus:outline-none",
          error ? "border-[#9a4b3a]" : "border-linedark"
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1.5 text-[11.5px] font-light text-[#8a4030]">{error}</p>}
    </div>
  );
}

export function AdminToggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className="flex w-full items-center justify-between gap-4 border border-line bg-parchment px-4 py-3.5 text-left transition-colors hover:border-linedark"
    >
      <span>
        <span className="block text-[13px] font-light text-espresso">{label}</span>
        {hint && <span className="mt-0.5 block text-[11px] font-light text-espresso/45">{hint}</span>}
      </span>
      <span
        className={cn(
          "relative h-5.5 h-[22px] w-10 shrink-0 rounded-full border transition-colors duration-300",
          checked ? "border-espresso bg-espresso" : "border-linedark bg-sand"
        )}
      >
        <span
          className={cn(
            "absolute top-[2px] h-4 w-4 rounded-full bg-ivory transition-all duration-300",
            checked ? "left-[21px]" : "left-[2px]"
          )}
        />
      </span>
    </button>
  );
}

export function SectionCard({
  title,
  hint,
  children,
  className,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border border-line bg-parchment/40", className)}>
      <div className="border-b border-line px-6 py-4">
        <h3 className="label-caps text-espresso/70">{title}</h3>
        {hint && <p className="mt-1 text-[11.5px] font-light text-espresso/45">{hint}</p>}
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

export function AdminEmpty({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <span className="serif text-5xl font-light italic text-espresso/15">A</span>
      <h3 className="serif mt-5 text-2xl font-medium text-espresso">{title}</h3>
      <p className="mt-2.5 max-w-sm text-[13px] font-light leading-relaxed text-espresso/55">
        {body}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-7 border border-linedark px-6 py-3 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

export function PageHeader({
  label,
  title,
  actions,
}: {
  label: string;
  title: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-7">
      <div>
        <p className="label-luxe text-espresso/45">{label}</p>
        <h1 className="serif mt-3 text-4xl font-medium text-espresso md:text-[42px]">
          {title}
        </h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
