import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import type { Product } from "@/lib/types";
import { categoryLabel } from "@/lib/format";
import { useShop } from "@/store/ShopContext";
import { SmartImage } from "./SmartImage";
import { PriceTag, AvailabilityDot } from "./controls";
import { IconHeart } from "./icons";
import { cn } from "@/utils/cn";

/* The MOVA product card — quiet, tactile, unhurried. */

export function ProductCard({
  product,
  className,
  priority = false,
  aspect = "aspect-[4/5]",
}: {
  product: Product;
  className?: string;
  priority?: boolean;
  aspect?: string;
}) {
  const { isWishlisted, toggleWishlist } = useShop();
  const saved = isWishlisted(product.id);
  const color = product.colors[0];

  return (
    <motion.article
      className={cn("group relative flex flex-col", className)}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.85, ease: [0.22, 0.61, 0.36, 1] }}
    >
      <Link
        to={`/product/${product.slug}`}
        className="relative block overflow-hidden bg-parchment"
        aria-label={`${product.name} — ${categoryLabel(product.category)}`}
      >
        <div className={`${aspect} w-full`}>
          <SmartImage
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full"
            imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
            eager={priority}
            fallbackLabel="MOVA"
          />
          {product.images[1] && (
            <div className="absolute inset-0 opacity-0 transition-opacity duration-700 ease-out group-hover:opacity-100">
              <SmartImage
                src={product.images[1]}
                alt={`${product.name}, alternate view`}
                className="h-full w-full"
              />
            </div>
          )}
        </div>

        {/* Sparse, meaningful markers only */}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.isLimited && (
            <span className="border border-espresso/20 bg-ivory/90 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-espresso/80 backdrop-blur-sm">
              Limited · {`${400}`}
            </span>
          )}
          {product.isNew && !product.isLimited && (
            <span className="border border-espresso/20 bg-ivory/90 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-espresso/80 backdrop-blur-sm">
              New
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id);
          }}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className={cn(
            "absolute right-3 top-3 flex h-9 w-9 items-center justify-center border border-transparent bg-ivory/85 backdrop-blur-sm transition-all duration-300",
            "md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100",
            saved
              ? "translate-y-0 opacity-100 text-espresso border-espresso/15"
              : "text-espresso/70 hover:text-espresso"
          )}
        >
          <IconHeart className="h-[15px] w-[15px]" filled={saved} />
        </button>

        {/* Low stock whisper */}
        {product.availability === "low-stock" && (
          <span className="absolute bottom-3 left-3 bg-espresso/80 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-ivory/90">
            Few pairs remain
          </span>
        )}
      </Link>

      <div className="flex flex-col gap-1 pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="label-caps text-espresso/50">
            {categoryLabel(product.category)}
            {product.gender === "women" && " · Women"}
            {product.gender === "men" && " · Men"}
            {product.gender === "unisex" && " · Unisex"}
          </span>
          <PriceTag price={product.price} size="sm" />
        </div>
        <Link to={`/product/${product.slug}`} className="mt-0.5 inline-block">
          <h3 className="serif text-[19px] font-medium leading-snug text-espresso transition-colors duration-300 group-hover:text-bronze">
            {product.name}
          </h3>
        </Link>
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-light tracking-wide text-espresso/55">
            {color.name}
          </p>
          <AvailabilityDot status={product.availability} />
        </div>
      </div>
    </motion.article>
  );
}
