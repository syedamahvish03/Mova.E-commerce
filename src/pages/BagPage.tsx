import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useShop } from "@/store/ShopContext";
import { useCatalogStore } from "@/store/catalogStore";
import { ProductCard } from "@/components/ui/ProductCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { EmptyState } from "@/components/ui/states";
import { Reveal } from "@/components/ui/Reveal";
import { IconClose, IconHeart, IconLock, IconMinus, IconPlus, IconTruck } from "@/components/ui/icons";
import { estimateDelivery, formatPrice } from "@/lib/format";

export function BagPage() {
  const {
    bag,
    bagSubtotal,
    updateBagQty,
    removeFromBag,
    moveBagToWishlist,
    saveForLater,
    savedForLater,
    moveSavedToBag,
    removeSaved,
  } = useShop();
  const navigate = useNavigate();

  const storeProducts = useCatalogStore((s) => s.products);
  const publishedProducts = useMemo(
    () => storeProducts.filter((product) => product.status === "published"),
    [storeProducts]
  );
  const unavailableBagItems = useMemo(
    () => bag.filter((item) => {
      const product = publishedProducts.find((candidate) => candidate.id === item.productId);
      return !product || !product.sizes.includes(item.size) || !product.colors.some((color) => color.id === item.colorId);
    }),
    [bag, publishedProducts]
  );
  const recs = useMemo(
    () =>
      storeProducts
        .filter(
          (p) =>
            p.status === "published" &&
            !bag.some((i) => i.productId === p.id) &&
            !savedForLater.includes(p.id)
        )
        .slice(0, 4),
    [storeProducts, bag, savedForLater]
  );

  if (bag.length === 0 && savedForLater.length === 0) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-32 md:px-10">
        <EmptyState
          title="Your bag is light"
          body="Nothing here yet. The house has a few pieces we think you'd travel with."
          action={{ label: "Discover the collection", to: "/shop" }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <Reveal>
        <div className="border-b border-line pb-8">
          <p className="label-luxe text-espresso/50">Shopping bag</p>
          <h1 className="serif mt-4 text-4xl font-medium text-espresso md:text-5xl">
            Your selection
            <span className="ml-4 text-xl italic text-espresso/45">
              {bag.reduce((n, i) => n + i.qty, 0)} piece
              {bag.reduce((n, i) => n + i.qty, 0) === 1 ? "" : "s"}
            </span>
          </h1>
        </div>
      </Reveal>

      <div className="mt-12 grid gap-14 lg:grid-cols-[1.5fr_1fr]">
        {/* Lines */}
        <div>
          {unavailableBagItems.length > 0 && (
            <div role="alert" className="mb-6 border border-amber-700/30 bg-amber-50/60 p-5">
              <p className="text-[13px] font-medium text-espresso">Some saved bag items are no longer available.</p>
              <p className="mt-1 text-[12px] font-light text-espresso/65">Remove these items before continuing to checkout.</p>
              <ul className="mt-3 space-y-2">
                {unavailableBagItems.map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-4 text-[12px] text-espresso/75">
                    <span>Unavailable product · Size {item.size}</span>
                    <button type="button" onClick={() => removeFromBag(item.key)} className="shrink-0 underline underline-offset-4">Remove</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {bag.length === 0 && (
            <EmptyState
              title="Everything is saved for later"
              body="Your bag is empty, but your saved pieces wait below."
            />
          )}
          <ul className="divide-y divide-line border-y border-line">
            <AnimatePresence>
              {bag.map((item) => {
                const p = publishedProducts.find((product) => product.id === item.productId);
                if (!p) return null;
                const color = p.colors.find((c) => c.id === item.colorId);
                return (
                  <motion.li
                    key={item.key}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
                    className="flex gap-5 py-7 md:gap-7"
                  >
                    <Link
                      to={`/product/${p.slug}`}
                      className="block h-[130px] w-[104px] shrink-0 overflow-hidden bg-parchment md:h-[150px] md:w-[120px]"
                    >
                      <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="label-caps text-espresso/45">{p.category}</p>
                          <Link to={`/product/${p.slug}`}>
                            <h3 className="serif mt-1.5 text-xl font-medium leading-snug text-espresso transition-colors hover:text-bronze">
                              {p.name}
                            </h3>
                          </Link>
                          <p className="mt-1.5 text-[12.5px] font-light text-espresso/55">
                            {color?.name} · Size {item.size}
                          </p>
                          <p className="mt-1 text-[11.5px] font-light text-espresso/45">
                            Estimated delivery {estimateDelivery()}
                          </p>
                        </div>
                        <p className="text-[15px] text-espresso">{formatPrice(p.price * item.qty)}</p>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-4">
                        <div className="flex items-center border border-linedark">
                          <button
                            onClick={() => updateBagQty(item.key, item.qty - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-9 w-9 items-center justify-center text-espresso/60 transition-colors hover:text-espresso"
                          >
                            <IconMinus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-[13px] text-espresso">{item.qty}</span>
                          <button
                            onClick={() => updateBagQty(item.key, item.qty + 1)}
                            aria-label="Increase quantity"
                            className="flex h-9 w-9 items-center justify-center text-espresso/60 transition-colors hover:text-espresso"
                          >
                            <IconPlus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-5">
                          <button
                            onClick={() => moveBagToWishlist(item.key)}
                            className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-espresso/55 transition-colors hover:text-espresso"
                          >
                            <IconHeart className="h-3.5 w-3.5" /> Save
                          </button>
                          <button
                            onClick={() => saveForLater(item.key)}
                            className="text-[10.5px] uppercase tracking-[0.16em] text-espresso/55 transition-colors hover:text-espresso"
                          >
                            Later
                          </button>
                          <button
                            onClick={() => removeFromBag(item.key)}
                            className="text-[10.5px] uppercase tracking-[0.16em] text-espresso/55 transition-colors hover:text-espresso"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>

          {/* Saved for later */}
          {savedForLater.length > 0 && (
            <div className="mt-14">
              <p className="label-caps text-espresso/45">Saved for later</p>
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {savedForLater.map((id) => {
                  const p = publishedProducts.find((product) => product.id === id);
                  if (!p) return null;
                  return (
                    <li key={id} className="flex items-center gap-5 py-5">
                      <Link to={`/product/${p.slug}`} className="block h-[70px] w-[56px] shrink-0 overflow-hidden bg-parchment">
                        <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="serif truncate text-[16px] text-espresso">{p.name}</p>
                        <p className="mt-0.5 text-[12px] font-light text-espresso/55">
                          {p.colors[0].name} · {formatPrice(p.price)}
                        </p>
                      </div>
                      <button
                        onClick={() => moveSavedToBag(p.id, p.sizes[0], p.colors[0].id)}
                        className="shrink-0 border border-linedark px-4 py-2.5 text-[10px] uppercase tracking-[0.18em] text-espresso transition-colors hover:border-espresso"
                      >
                        Move to bag
                      </button>
                      <button
                        onClick={() => removeSaved(p.id)}
                        aria-label="Remove saved item"
                        className="shrink-0 text-espresso/45 transition-colors hover:text-espresso"
                      >
                        <IconClose className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Summary */}
        <aside>
          <div className="sticky top-32 border border-line bg-parchment p-7 md:p-8">
            <h2 className="serif text-2xl font-medium text-espresso">Summary</h2>

            <div className="mt-7 space-y-3.5 text-[13.5px] font-light">
              <div className="flex justify-between">
                <span className="text-espresso/60">Subtotal</span>
                <span className="text-espresso">{formatPrice(bagSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-espresso/60">Delivery, promotions and tax</span>
                <span className="text-espresso/60">Calculated at checkout</span>
              </div>
            </div>

            <div className="mt-7 flex items-baseline justify-between border-t border-linedark pt-6">
              <span className="label-caps text-espresso/70">Estimated total</span>
              <span className="serif text-2xl font-medium text-espresso">At checkout</span>
            </div>
            <p className="mt-2 text-[11px] font-light text-espresso/45">
              The secure server confirms delivery, promotions and applicable tax before you place an order.
            </p>

            <button
              onClick={() => navigate("/checkout")}
              disabled={bag.length === 0 || unavailableBagItems.length > 0}
              className="mt-6 w-full bg-espresso py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors duration-500 hover:bg-bark disabled:opacity-40"
            >
              Proceed to checkout
            </button>

            <div className="mt-6 space-y-3 text-[11.5px] font-light text-espresso/55">
              <p className="flex items-center gap-3">
                <IconTruck className="h-4 w-4 text-espresso/45" />
                Delivery options and timing confirmed at checkout
              </p>
              <p className="flex items-center gap-3">
                <IconLock className="h-4 w-4 text-espresso/45" />
                Secure checkout · 30-day returns
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Complete the look */}
      {recs.length > 0 && (
        <section className="mt-24 border-t border-line pt-16">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="label-luxe text-espresso/50">Complete the look</p>
                <h2 className="serif mt-4 text-3xl font-light text-espresso">
                  Pieces that travel well together
                </h2>
              </div>
              <Link to="/shop" className="label-caps text-bronze underline decoration-linedark underline-offset-4">
                Browse the house
              </Link>
            </div>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {recs.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
