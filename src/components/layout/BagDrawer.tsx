import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useShop } from "@/store/ShopContext";
import { useCatalogStore } from "@/store/catalogStore";
import { estimateDelivery, formatPrice } from "@/lib/format";
import { SmartImage } from "@/components/ui/SmartImage";
import { EmptyState } from "@/components/ui/states";
import { IconClose, IconHeart, IconMinus, IconPlus } from "@/components/ui/icons";

export function BagDrawer() {
  const {
    overlays,
    setOverlay,
    bag,
    bagSubtotal,
    updateBagQty,
    removeFromBag,
    saveForLater,
    moveBagToWishlist,
  } = useShop();
  const navigate = useNavigate();

  const goCheckout = () => {
    setOverlay("bagOpen", false);
    navigate("/checkout");
  };

  const storeProducts = useCatalogStore((s) => s.products);
  const catalogStatus = useCatalogStore((s) => s.catalogStatus);
  const catalogLoading = catalogStatus === "loading";
  const catalogReady = catalogStatus === "ready";
  const publishedProducts = storeProducts.filter((product) => product.status === "published");
  const unavailableItems = !catalogReady ? [] : bag.filter((item) => {
    const product = publishedProducts.find((candidate) => candidate.id === item.productId);
    return !product || !product.sizes.includes(item.size) || !product.colors.some((color) => color.id === item.colorId);
  });
  const recommendations = publishedProducts
    .filter(
      (p) =>
        !bag.some((i) => i.productId === p.id) &&
        (p.isSignature || p.isNew)
    )
    .slice(0, 2);

  return (
    <AnimatePresence>
      {overlays.bagOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px]"
            onClick={() => setOverlay("bagOpen", false)}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
            className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-[430px] flex-col bg-ivory shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <h2 className="serif text-xl font-medium text-espresso">
                Your bag
                <span className="ml-3 text-sm italic text-espresso/45">
                  {bag.length === 0 ? "" : `${bag.length} piece${bag.length > 1 ? "s" : ""}`}
                </span>
              </h2>
              <button
                onClick={() => setOverlay("bagOpen", false)}
                aria-label="Close bag"
                className="flex h-9 w-9 items-center justify-center text-espresso/70 hover:text-espresso"
              >
                <IconClose className="h-4.5 w-4.5" />
              </button>
            </div>

            {bag.length === 0 ? (
              <div className="flex-1">
                <EmptyState
                  title="Your bag is light"
                  body="Nothing here yet. The house has a few pieces we think you'd travel with."
                  action={{ label: "Discover the collection", to: "/shop" }}
                />
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-6">
                  <ul className="space-y-7">
                    {bag.map((item) => {
                      const p = publishedProducts.find((product) => product.id === item.productId && product.sizes.includes(item.size) && product.colors.some((color) => color.id === item.colorId));
                      if (!p && !catalogReady) return (
                        <li key={item.key} className="border border-line bg-parchment p-3 text-[12px] text-espresso/60" role="status">{catalogLoading ? "Checking this item against the live catalogue…" : "The live catalogue is unavailable. Reconnect before changing this item."}</li>
                      );
                      if (!p) return (
                        <li key={item.key} className="flex items-center justify-between gap-3 border border-amber-700/25 bg-amber-50/60 p-3 text-[12px] text-espresso/75">
                          <span>This item is no longer available. Remove it to continue.</span>
                          <button type="button" onClick={() => removeFromBag(item.key)} className="shrink-0 underline underline-offset-4">Remove</button>
                        </li>
                      );
                      const color = p.colors.find((c) => c.id === item.colorId);
                      return (
                        <motion.li
                          key={item.key}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="flex gap-4"
                        >
                          <Link
                            to={`/product/${p.slug}`}
                            onClick={() => setOverlay("bagOpen", false)}
                            className="block h-[104px] w-[84px] shrink-0 overflow-hidden bg-parchment"
                          >
                            <SmartImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                          </Link>
                          <div className="flex flex-1 flex-col">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="serif text-[16px] font-medium leading-snug text-espresso">
                                  {p.name}
                                </p>
                                <p className="mt-1 text-[12px] font-light text-espresso/55">
                                  {color?.name} · Size {item.size}
                                </p>
                              </div>
                              <p className="text-[13.5px] text-espresso">
                                {formatPrice(p.price * item.qty)}
                              </p>
                            </div>
                            <div className="mt-auto flex items-center justify-between pt-2">
                              <div className="flex items-center border border-line">
                                <button
                                  onClick={() => updateBagQty(item.key, item.qty - 1)}
                                  aria-label="Decrease quantity"
                                  className="flex h-8 w-8 items-center justify-center text-espresso/60 hover:text-espresso"
                                >
                                  <IconMinus className="h-3 w-3" />
                                </button>
                                <span className="w-7 text-center text-[13px] text-espresso">
                                  {item.qty}
                                </span>
                                <button
                                  onClick={() => updateBagQty(item.key, item.qty + 1)}
                                  aria-label="Increase quantity"
                                  className="flex h-8 w-8 items-center justify-center text-espresso/60 hover:text-espresso"
                                >
                                  <IconPlus className="h-3 w-3" />
                                </button>
                              </div>
                              <div className="flex gap-4">
                                <button
                                  onClick={() => moveBagToWishlist(item.key)}
                                  aria-label="Save to wishlist"
                                  className="flex h-8 w-8 items-center justify-center text-espresso/50 hover:text-espresso"
                                >
                                  <IconHeart className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => saveForLater(item.key)}
                                  className="text-[10.5px] uppercase tracking-[0.16em] text-espresso/50 underline decoration-linedark underline-offset-4 hover:text-espresso"
                                >
                                  Later
                                </button>
                                <button
                                  onClick={() => removeFromBag(item.key)}
                                  aria-label="Remove from bag"
                                  className="text-[10.5px] uppercase tracking-[0.16em] text-espresso/50 underline decoration-linedark underline-offset-4 hover:text-espresso"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </ul>

                  {recommendations.length > 0 && (
                    <div className="mt-9 border-t border-line pt-7">
                      <p className="label-caps text-espresso/45">Complete the look</p>
                      <div className="mt-4 flex gap-4">
                        {recommendations.map((p) => (
                          <Link
                            key={p.id}
                            to={`/product/${p.slug}`}
                            onClick={() => setOverlay("bagOpen", false)}
                            className="group flex-1"
                          >
                            <div className="aspect-[4/5] overflow-hidden bg-parchment">
                              <SmartImage
                                src={p.images[0]}
                                alt={p.name}
                                className="h-full w-full"
                                imgClassName="transition-transform duration-700 group-hover:scale-[1.05]"
                              />
                            </div>
                            <p className="serif mt-2.5 text-[14px] text-espresso">{p.name}</p>
                            <p className="text-[12px] font-light text-espresso/55">
                              {formatPrice(p.price)}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-line bg-parchment px-6 py-6">
                  <p className="text-[12px] font-light text-espresso/55">
                    Complimentary delivery & returns
                  </p>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="label-caps text-espresso/70">Subtotal</span>
                    <span className="serif text-2xl font-medium text-espresso">
                      {formatPrice(bagSubtotal)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] font-light text-espresso/50">
                    Estimated delivery {estimateDelivery()}
                  </p>
                  <button
                    onClick={goCheckout}
                    disabled={unavailableItems.length > 0}
                    className="mt-5 w-full bg-espresso py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors duration-500 hover:bg-bark disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Proceed to checkout
                  </button>
                  <Link
                    to="/bag"
                    onClick={() => setOverlay("bagOpen", false)}
                    className="mt-3 block text-center text-[11px] uppercase tracking-[0.2em] text-espresso/60 underline decoration-linedark underline-offset-4 hover:text-espresso"
                  >
                    View the full bag
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
