import { Link } from "react-router-dom";
import { cn } from "@/utils/cn";
import type { ReactNode } from "react";

/* ————— Buttons ————— */

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "outline" | "ghost" | "light";
  size?: "md" | "lg" | "sm";
  className?: string;
  disabled?: boolean;
  busy?: boolean;
  "aria-label"?: string;
}

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  size = "md",
  className,
  disabled,
  busy,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || busy}
      aria-busy={busy}
      className={cn(
        "group/btn relative inline-flex items-center justify-center gap-3 font-sans uppercase text-[11px] font-medium",
        "transition-all duration-500 ease-out disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-espresso text-ivory hover:bg-bark active:bg-ink",
        variant === "outline" &&
          "border border-linedark text-espresso hover:border-espresso hover:bg-espresso hover:text-ivory",
        variant === "ghost" &&
          "text-espresso hover:bg-espresso/5",
        variant === "light" &&
          "bg-ivory text-espresso hover:bg-cream",
        size === "md" && "px-7 py-[15px]",
        size === "lg" && "px-9 py-[18px]",
        size === "sm" && "px-4 py-2.5",
        className
      )}
      {...rest}
    >
      <span className={cn("relative z-10 tracking-[0.22em]", busy && "opacity-0")}>
        {children}
      </span>
      {busy && (
        <span className="absolute inset-0 z-10 flex items-center justify-center">
          <span className="h-4 w-4 animate-spin rounded-full border border-ivory/30 border-t-ivory" />
        </span>
      )}
    </button>
  );
}

/* ————— Text link with underline slide ————— */

export function TextLink({
  to,
  children,
  className,
  onClick,
}: {
  to?: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const inner = (
    <span className="relative inline-flex items-center gap-2">
      <span className="label-luxe transition-colors duration-300 group-hover/link:text-bronze">
        {children}
      </span>
      <span className="block h-px w-6 bg-current transition-all duration-500 group-hover/link:w-10" />
    </span>
  );
  const cls = cn("group/link inline-flex text-espresso", className);
  return to ? (
    <Link to={to} className={cls} onClick={onClick}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

/* ————— Small bits ————— */

export function SectionLabel({
  index,
  children,
  tone = "light",
  className,
}: {
  index?: string;
  children: ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-4",
        tone === "light" ? "text-espresso/60" : "text-ivory/60",
        className
      )}
    >
      {index && <span className="serif text-sm italic">{index}</span>}
      <span className="label-luxe">{children}</span>
      <span
        className={cn(
          "h-px w-10",
          tone === "light" ? "bg-espresso/30" : "bg-ivory/30"
        )}
      />
    </div>
  );
}

export function PriceTag({
  price,
  compareAt,
  className,
  size = "md",
}: {
  price: number;
  compareAt?: number;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <span className={cn("inline-flex items-baseline gap-2.5", className)}>
      <span
        className={cn(
          "font-sans font-normal text-espresso",
          size === "md" ? "text-[14px]" : "text-[13px]"
        )}
      >
        €{price.toLocaleString("en-IE")}
      </span>
      {compareAt && (
        <span className="text-[12px] text-espresso/45 line-through">
          €{compareAt.toLocaleString("en-IE")}
        </span>
      )}
    </span>
  );
}

export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className={cn(
            "h-3 w-3",
            i <= Math.round(rating) ? "fill-bronze" : "fill-linedark"
          )}
          aria-hidden="true"
        >
          <path d="m12 4.5 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 9.8l5-.7L12 4.5Z" />
        </svg>
      ))}
    </span>
  );
}

export function AvailabilityDot({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const tone =
    status === "low-stock"
      ? "bg-bronze"
      : status === "out-of-stock"
      ? "bg-[#9a4b3a]"
      : status === "made-to-order"
      ? "bg-espresso/40"
      : "bg-[#7d8f6f]";
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className={cn("h-[5px] w-[5px] rounded-full", tone)} />
      <span className="text-[11px] uppercase tracking-[0.16em] text-espresso/60">
        {status === "low-stock"
          ? "Low stock"
          : status === "out-of-stock"
          ? "Out of stock"
          : status === "made-to-order"
          ? "Made to order"
          : "In stock"}
      </span>
    </span>
  );
}
