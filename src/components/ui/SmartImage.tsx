import { useState } from "react";
import { cn } from "@/utils/cn";
import { BRAND } from "@/lib/brand";

/* Image with warm house grade + graceful failure state. */

const FALLBACK_GRADES = [
  "linear-gradient(135deg,#efe6d4 0%,#e2d4bb 100%)",
  "linear-gradient(135deg,#e7dcc8 0%,#d8c8ab 100%)",
];

export function SmartImage({
  src,
  alt,
  className,
  imgClassName,
  eager,
  fallbackLabel = BRAND.name,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden",
          className
        )}
        style={{
          background:
            FALLBACK_GRADES[(fallbackLabel.length + (src?.length ?? 0)) % 2],
        }}
        role="img"
        aria-label={alt}
      >
        <span className="serif text-2xl tracking-[0.3em] text-espresso/40 uppercase">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden", className)}>
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        onError={() => setFailed(true)}
        className={cn("h-full w-full object-cover img-warm", imgClassName)}
      />
    </div>
  );
}
