import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { TextLink } from "./controls";
import { cn } from "@/utils/cn";

/* ————— Section heading ————— */

export function SectionHeading({
  index,
  label,
  title,
  className,
  tone = "light",
  aside,
}: {
  index?: string;
  label: string;
  title: string;
  className?: string;
  tone?: "light" | "dark";
  aside?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-6", className)}>
      <div className="max-w-2xl">
        <div
          className={cn(
            "flex items-center gap-4",
            tone === "light" ? "text-espresso/60" : "text-ivory/60"
          )}
        >
          {index && <span className="serif text-sm italic">{index}</span>}
          <span className="label-luxe">{label}</span>
          <span
            className={cn(
              "h-px w-10",
              tone === "light" ? "bg-espresso/30" : "bg-ivory/30"
            )}
          />
        </div>
        <h2
          className={cn(
            "serif mt-5 text-4xl font-medium leading-[1.08] md:text-5xl",
            tone === "light" ? "text-espresso" : "text-ivory"
          )}
        >
          {title}
        </h2>
      </div>
      {aside}
    </div>
  );
}

/* ————— Empty state ————— */

export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body: string;
  action?: { label: string; to: string };
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-24 text-center",
        className
      )}
    >
      <span className="serif text-6xl font-light italic text-espresso/15">M</span>
      <h2 className="serif mt-6 text-3xl font-medium text-espresso">{title}</h2>
      <p className="mt-3 max-w-sm text-[14px] font-light leading-relaxed text-espresso/60">
        {body}
      </p>
      {action && (
        <div className="mt-8">
          <TextLink to={action.to}>{action.label}</TextLink>
        </div>
      )}
    </div>
  );
}

/* ————— Loading skeleton ————— */

export function SkeletonCard() {
  return (
    <div className="flex flex-col gap-4">
      <div className="skeleton aspect-[4/5] w-full" />
      <div className="space-y-2.5">
        <div className="skeleton h-2.5 w-1/3" />
        <div className="skeleton h-3.5 w-2/3" />
        <div className="skeleton h-2.5 w-1/4" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

/* ————— Error state ————— */

export function ErrorState({
  title = "A thread has come loose",
  body = "Something interrupted the connection. Our artisans have been notified — please try once more.",
  retry,
  className,
}: {
  title?: string;
  body?: string;
  retry?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-24 text-center", className)}>
      <h2 className="serif text-3xl font-medium text-espresso">{title}</h2>
      <p className="mt-3 max-w-md text-[14px] font-light leading-relaxed text-espresso/60">
        {body}
      </p>
      <div className="mt-8 flex items-center gap-8">
        {retry && (
          <button
            onClick={retry}
            className="label-luxe text-espresso underline decoration-linedark underline-offset-8 transition-colors hover:text-bronze"
          >
            Try again
          </button>
        )}
        <Link
          to="/"
          className="label-luxe text-espresso underline decoration-linedark underline-offset-8 transition-colors hover:text-bronze"
        >
          Return to the house
        </Link>
      </div>
    </div>
  );
}
