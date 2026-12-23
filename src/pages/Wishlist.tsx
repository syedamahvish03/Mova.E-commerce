import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { Product } from "@/lib/types";
import { apiSuggestionsForWishlist } from "@/lib/services/api";
import { useShop } from "@/store/ShopContext";
import { useCatalogStore } from "@/store/catalogStore";
import { ProductCard } from "@/components/ui/ProductCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { EmptyState } from "@/components/ui/states";
import { Reveal } from "@/components/ui/Reveal";
import { IconClose, IconCompare } from "@/components/ui/icons";
import { availabilityLabel, categoryLabel, formatPrice } from "@/lib/format";
import { cn } from "@/utils/cn";

export function Wishlist() {
  const {
    wishlist,
    toggleWishlist,
    moveWishlistToBag,
  } = useShop();
  const [compareMode, setCompareMode] = useState(false);
  const [compareSet, setCompareSet] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [sizePick, setSizePick] = useState<Record<string, string>>({});
  const storeProducts = useCatalogStore((s) => s.products);
  const publishedProducts = useMemo(() => storeProducts.filter((p) => p.status === "published"), [storeProducts]);

  useEffect(() => {
    let active = true;
    apiSuggestionsForWishlist(wishlist)
      .then((items) => { if (active) setSuggestions(items); })
      .catch((error) => {
        console.error("[MOVA] Wishlist recommendations could not be loaded:", error);
        if (active) setSuggestions([]);
      });
    return () => { active = false; };
  }, [wishlist]);

  const items = useMemo(
    () => wishlist.map((id) => publishedProducts.find((product) => product.id === id)).filter(Boolean) as Product[],
    [wishlist, publishedProducts]
  );

  const toggleCompare = (id: string) => {
    setCompareSet((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : s.length < 3 ? [...s, id] : s
    );
  };

  const compareItems = compareSet
    .map((id) => publishedProducts.find((product) => product.id === id))
    .filter(Boolean) as Product[];

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-32 md:px-10">
        <EmptyState
          title="Your collection is waiting"
          body="Pieces you save appear here — a private shelf of everything you're considering, with availability kept current."
          action={{ label: "Discover the collection", to: "/shop" }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
          <div>
            <p className="label-luxe text-espresso/50">Wishlist</p>
            <h1 className="serif mt-4 text-4xl font-medium text-espresso md:text-5xl">
              Your collection
              <span className="ml-4 text-xl italic text-espresso/45">
                {items.length} piece{items.length === 1 ? "" : "s"}
              </span>
            </h1>
          </div>
          <button
            onClick={() => {
              setCompareMode((m) => !m);
              setCompareSet([]);
            }}
            className={cn(
              "label-caps flex items-center gap-2.5 border px-6 py-3.5 transition-colors duration-400",
              compareMode
                ? "border-espresso bg-espresso text-ivory"
                : "border-linedark text-espresso hover:border-espresso"
            )}
          >
            <IconCompare className="h-4 w-4" />
            {compareMode ? "Close comparison" : "Compare pieces"}
          </button>
        </div>
      </Reveal>

      {compareMode && (
        <Reveal>
          <p className="mt-6 text-[13px] font-light text-espresso/60">
            Select up to three pieces to compare — materials, occasions and
            silhouettes side by side. {compareSet.length}/3 selected.
          </p>
        </Reveal>
      )}

      {/* Grid */}
      <div className="mt-10 grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {items.map((p) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
              className="group relative"
            >
              {compareMode && (
                <button
                  onClick={() => toggleCompare(p.id)}
                  className={cn(
                    "absolute -top-3 right-3 z-10 border px-4 py-1.5 text-[10px] uppercase tracking-[0.18em] transition-colors",
                    compareSet.includes(p.id)
                      ? "border-espresso bg-espresso text-ivory"
                      : "border-line bg-ivory text-espresso/70 hover:border-espresso"
                  )}
                >
                  {compareSet.includes(p.id) ? "Selected" : "Compare"}
                </button>
              )}
              <ProductCard product={p} />

              {/* Actions */}
              <div className="mt-4 flex items-center gap-2">
                <div className="relative flex-1">
                  <select
                    value={sizePick[p.id] ?? p.sizes[0]}
                    onChange={(e) => setSizePick((s) => ({ ...s, [p.id]: e.target.value }))}
                    aria-label={`Size for ${p.name}`}
                    className="w-full appearance-none border border-linedark bg-parchment px-3 py-2.5 text-[12.5px] font-light text-espresso focus:border-espresso focus:outline-none"
                  >
                    {p.sizes.map((s) => (
                      <option key={s} value={s}>Size {s}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() =>
                    moveWishlistToBag(p.id, sizePick[p.id] ?? p.sizes[0], p.colors[0].id)
                  }
                  className="flex-1 bg-espresso px-4 py-2.5 text-[10.5px] font-medium uppercase tracking-[0.2em] text-ivory transition-colors duration-400 hover:bg-bark"
                >
                  Move to bag
                </button>
                <button
                  onClick={() => toggleWishlist(p.id)}
                  aria-label={`Remove ${p.name} from wishlist`}
                  className="flex h-[41px] w-[41px] shrink-0 items-center justify-center border border-linedark text-espresso/60 transition-colors hover:border-espresso hover:text-espresso"
                >
                  <IconClose className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Comparison table */}
      <AnimatePresence>
        {compareMode && compareItems.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1] }}
            className="mt-20 border border-line bg-parchment"
          >
            <div className="border-b border-line px-6 py-5">
              <h2 className="serif text-2xl font-medium text-espresso">Side by side</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-line">
                    <th className="w-44 px-6 py-4 text-[10px] font-medium uppercase tracking-[0.2em] text-espresso/45" />
                    {compareItems.map((p) => (
                      <th key={p.id} className="px-4 py-4">
                        <div className="flex items-center gap-4">
                          <div className="h-16 w-13 w-[52px] shrink-0 overflow-hidden bg-ivory">
                            <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                          </div>
                          <div>
                            <p className="serif text-[16px] font-medium text-espresso">{p.name}</p>
                            <p className="mt-0.5 text-[11px] font-light text-espresso/55">
                              {formatPrice(p.price)}
                            </p>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-[13px] font-light text-espresso/75">
                  {[
                    { label: "Category", get: (p: Product) => categoryLabel(p.category) },
                    { label: "Materials", get: (p: Product) => p.materials.join(", ") },
                    { label: "Occasions", get: (p: Product) => p.occasions.map((o) => o[0].toUpperCase() + o.slice(1)).join(" · ") },
                    { label: "Colours", get: (p: Product) => p.colors.map((c) => c.name).join(", ") },
                    { label: "Availability", get: (p: Product) => availabilityLabel(p.availability) },
                    { label: "Fit note", get: (p: Product) => p.fitNote ?? "True to size" },
                  ].map((row) => (
                    <tr key={row.label} className="border-b border-line/70">
                      <td className="px-6 py-3.5 align-top text-[10px] font-medium uppercase tracking-[0.2em] text-espresso/45">
                        {row.label}
                      </td>
                      {compareItems.map((p) => (
                        <td key={p.id} className="px-4 py-3.5 leading-relaxed">
                          {row.get(p)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Suggestions */}
      {suggestions.length > 0 && !compareMode && (
        <section className="mt-24 border-t border-line pt-16">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="label-luxe text-espresso/50">You may appreciate</p>
                <h2 className="serif mt-4 text-3xl font-light text-espresso">
                  Alongside your collection
                </h2>
              </div>
              <Link
                to="/shop"
                className="label-caps text-bronze underline decoration-linedark underline-offset-4"
              >
                Browse the house
              </Link>
            </div>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {suggestions.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
