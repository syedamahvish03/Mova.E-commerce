import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { Product } from "@/lib/types";
import { BRAND } from "@/lib/brand";
import { useCatalogStore } from "@/store/catalogStore";
import { apiFetchProduct, apiBecauseYouViewed } from "@/lib/services/api";
import { useShop } from "@/store/ShopContext";
import { categoryLabel, estimateDelivery } from "@/lib/format";
import { ProductCard } from "@/components/ui/ProductCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { Button, PriceTag, Stars, AvailabilityDot, TextLink } from "@/components/ui/controls";
import { SectionHeading, ErrorState } from "@/components/ui/states";
import { Reveal } from "@/components/ui/Reveal";
import {
  IconCheck,
  IconChevron,
  IconClose,
  IconHeart,
  IconRuler,
  IconTruck,
  IconRefresh,
} from "@/components/ui/icons";
import { cn } from "@/utils/cn";
import atelierImg from "@/assets/atelier.jpg";

export function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const { touchRecentlyViewed, recentlyViewed } = useShop();
  const [becauseViewed, setBecauseViewed] = useState<Product[]>([]);
  const storeProducts = useCatalogStore((s) => s.products);
  const publishedProducts = useMemo(() => storeProducts.filter((p) => p.status === "published"), [storeProducts]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(false);
    apiFetchProduct(slug ?? "")
      .then((p) => {
        if (!mounted) return;
        if (!p) {
          setError(true);
        } else {
          setProduct(p);
          touchRecentlyViewed(p.id);
        }
        setLoading(false);
      })
      .catch(() => mounted && (setError(true), setLoading(false)));
    return () => {
      mounted = false;
    };
  }, [slug, touchRecentlyViewed]);

  useEffect(() => {
    let mounted = true;
    apiBecauseYouViewed(recentlyViewed.slice(0, 3))
      .then((list) => {
        if (mounted) setBecauseViewed(list);
      })
      .catch((error) => {
        console.error("[MOVA] Related recommendations could not be loaded:", error);
        if (mounted) setBecauseViewed([]);
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <ProductSkeleton />;
  if (error || !product)
    return (
      <div className="pt-32">
        <ErrorState
          title="This piece has left the house"
          body="The product you're looking for isn't in the current collection. It may have sold through its final pairs."
        />
      </div>
    );

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <ProductHero product={product} />
      <ProductStory product={product} />
      <CraftBand />
      <CompleteTheLook product={product} />
      <RelatedRail title="In the same family" pool={publishedProducts.filter((p) => p.category === product.category && p.id !== product.id)} />
      <RelatedRail
        title="Because you viewed…"
        pool={becauseViewed.filter((p) => p.id !== product.id).slice(0, 4)}
      />
    </div>
  );
}

/* ————————————————— Gallery + info ————————————————— */

const GALLERY_LABELS = ["Main", "Side", "Back", "Top", "Sole", "Detail", "Editorial"];

function ProductHero({ product }: { product: Product }) {
  const { addToBag, toggleWishlist, isWishlisted, setOverlay, profile } = useShop();
  const storeProducts = useCatalogStore((s) => s.products);
  const catalogStatus = useCatalogStore((s) => s.catalogStatus);
  const publishedProduct = storeProducts.find((item) => item.id === product.id && item.status === "published");
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [imageIdx, setImageIdx] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [sizeModal, setSizeModal] = useState(false);
  const [openAcc, setOpenAcc] = useState<string | null>("desc");
  const [zoom, setZoom] = useState({ x: 50, y: 50, active: false });
  const imgRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  const color = product.colors[colorIdx];
  const saved = isWishlisted(product.id);
  const recommendedSize =
    profile.savedSizes.find((s) => s.category === product.category)?.size ??
    profile.savedSizes.find((s) => s.category === "all")?.size ??
    null;

  const handleAdd = useCallback(() => {
    if (!size || catalogStatus !== "ready" || !publishedProduct) return;
    setAdding(true);
    window.setTimeout(() => {
      addToBag(product.id, color.id, size);
      setAdding(false);
      setAdded(true);
      setOverlay("bagOpen", true);
      window.setTimeout(() => setAdded(false), 2600);
    }, 650);
  }, [size, product.id, color.id, addToBag, setOverlay, catalogStatus, publishedProduct]);

  const moveZoom = (e: React.MouseEvent) => {
    const rect = imgRef.current?.getBoundingClientRect();
    if (!rect) return;
    setZoom({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const gallery = useMemo(
    () =>
      product.images.map((src, i) => ({
        src,
        label: GALLERY_LABELS[i] ?? `View ${i + 1}`,
      })),
    [product.images]
  );

  const nextImage = () => setImageIdx((i) => (i + 1) % gallery.length);
  const prevImage = () => setImageIdx((i) => (i - 1 + gallery.length) % gallery.length);

  /** Per-size pairs from the atelier inventory (fallback: available). */
  const pairsFor = (s: string): number | undefined => {
    const managed = storeProducts.find((x) => x.id === product.id);
    return managed ? managed.inventory[s] : undefined;
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[1.12fr_1fr] lg:gap-20">
      {/* Gallery */}
      <div>
        <div
          ref={imgRef}
          className="relative cursor-zoom-in overflow-hidden bg-parchment"
          onMouseMove={moveZoom}
          onMouseLeave={() => setZoom((z) => ({ ...z, active: false }))}
          onMouseDown={() => setZoom((z) => ({ ...z, active: !z.active }))}
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (dx < -48) nextImage();
            else if (dx > 48) prevImage();
            touchX.current = null;
          }}
        >
          <div className="aspect-[4/4.6]">
            <SmartImage
              src={gallery[imageIdx].src}
              alt={`${product.name} — ${gallery[imageIdx].label}`}
              className="h-full w-full"
              imgClassName={cn(
                "transition-transform duration-500",
                zoom.active ? "scale-[1.8]" : "scale-100"
              )}
              eager
            />
            {zoom.active && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  transformOrigin: `${zoom.x}% ${zoom.y}%`,
                }}
              />
            )}
          </div>
          <div className="absolute left-4 top-4 flex flex-col gap-2">
            {product.isLimited && (
              <span className="border border-espresso/20 bg-ivory/90 px-3 py-1.5 text-[9px] uppercase tracking-[0.22em] text-espresso/80">
                Limited · 400 pairs
              </span>
            )}
            {product.madeToOrder && (
              <span className="border border-espresso/20 bg-ivory/90 px-3 py-1.5 text-[9px] uppercase tracking-[0.22em] text-espresso/80">
                Made to order
              </span>
            )}
          </div>
          <button
            onClick={() => toggleWishlist(product.id)}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center border border-line bg-ivory/90 text-espresso/75 backdrop-blur-sm transition-all duration-300 hover:text-espresso"
          >
            <IconHeart className="h-[17px] w-[17px]" filled={saved} />
          </button>

          {/* Gallery controls */}
          {gallery.length > 1 && (
            <>
              <button
                onClick={prevImage}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-ivory/30 bg-ivory/80 text-espresso backdrop-blur-sm transition-all duration-300 hover:bg-ivory"
              >
                <IconChevron className="h-4 w-4 rotate-90" />
              </button>
              <button
                onClick={nextImage}
                aria-label="Next image"
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-ivory/30 bg-ivory/80 text-espresso backdrop-blur-sm transition-all duration-300 hover:bg-ivory"
              >
                <IconChevron className="h-4 w-4 -rotate-90" />
              </button>
              <span className="absolute bottom-3 right-3 bg-ink/45 px-2.5 py-1 text-[10px] tracking-[0.2em] text-ivory backdrop-blur-sm">
                {String(imageIdx + 1).padStart(2, "0")} /{" "}
                {String(gallery.length).padStart(2, "0")}
              </span>
            </>
          )}
        </div>

        {/* Thumbs */}
        <div className="mt-4 flex gap-3 overflow-x-auto no-scrollbar">
          {gallery.map((g, i) => (
            <button
              key={g.src}
              onClick={() => setImageIdx(i)}
              aria-label={`View ${g.label.toLowerCase()}`}
              className={cn(
                "h-20 w-16 shrink-0 overflow-hidden border transition-all duration-300",
                imageIdx === i ? "border-espresso opacity-100" : "border-transparent opacity-60 hover:opacity-100"
              )}
            >
              <SmartImage src={g.src} alt="" className="h-full w-full" />
            </button>
          ))}
          <p className="ml-3 self-end pb-1 text-[10.5px] uppercase tracking-[0.18em] text-espresso/40">
            {gallery[imageIdx].label} · Hover to inspect
          </p>
        </div>
      </div>

      {/* Info rail */}
      <div className="lg:pt-2">
        <nav className="label-caps text-espresso/45" aria-label="Breadcrumb">
          {product.gender === "unisex" ? "The House" : product.gender === "women" ? "Women" : "Men"}
          <span className="mx-2">/</span>
          <Link to={`/shop?cat=${product.category}`} className="transition-colors hover:text-espresso">
            {categoryLabel(product.category)}
          </Link>
        </nav>

        <h1 className="serif mt-5 text-4xl font-medium leading-[1.05] text-espresso md:text-[46px]">
          {product.name}
        </h1>
        <p className="serif mt-2.5 text-lg italic text-espresso/60">{product.subtitle}</p>

        <div className="mt-5 flex items-center gap-5">
          <PriceTag price={product.price} compareAt={product.compareAtPrice} />
          <AvailabilityDot status={product.availability} />
        </div>
        <div className="mt-2.5 flex items-center gap-3">
          <Stars rating={product.rating} />
          <span className="text-[11.5px] font-light text-espresso/50">
            {product.rating} · {product.reviews} client notes
          </span>
        </div>

        <p className="mt-7 text-[14.5px] font-light leading-[1.9] text-espresso/75">
          {product.description}
        </p>

        {/* Colour */}
        <div className="mt-9">
          <div className="flex items-baseline justify-between">
            <span className="label-caps text-espresso/45">Colour</span>
            <span className="serif text-[15px] italic text-espresso/70">{color.name}</span>
          </div>
          <div className="mt-4 flex gap-3">
            {product.colors.map((c, i) => (
              <button
                key={c.id}
                onClick={() => setColorIdx(i)}
                aria-label={`Colour ${c.name}`}
                className={cn(
                  "h-9 w-9 rounded-full border transition-all duration-300",
                  colorIdx === i
                    ? "scale-110 border-espresso ring-1 ring-espresso ring-offset-2 ring-offset-ivory"
                    : "border-linedark hover:scale-105"
                )}
                style={{ background: c.hex }}
              />
            ))}
          </div>
        </div>

        {/* Size */}
        <div className="mt-9">
          <div className="flex items-center justify-between">
            <span className="label-caps text-espresso/45">Size · EU</span>
            <button
              onClick={() => setSizeModal(true)}
              className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-bronze underline decoration-linedark underline-offset-4 transition-colors hover:text-espresso"
            >
              <IconRuler className="h-3.5 w-3.5" />
              Find your size
            </button>
          </div>
          {product.madeToOrder ? (
            <p className="mt-4 border border-line bg-parchment px-5 py-4 text-[13px] font-light leading-relaxed text-espresso/70">
              Made to your measurements after ordering. The atelier will write
              to you within 48 hours to confirm your fitting.
            </p>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6">
                {product.sizes.map((s) => {
                  const unavailable = !product.madeToOrder && pairsFor(s) === 0;
                  return (
                    <button
                      key={s}
                      onClick={() => !unavailable && setSize(s)}
                      disabled={unavailable}
                      aria-label={`Size ${s}${unavailable ? ", unavailable" : ""}`}
                      className={cn(
                        "relative py-3.5 text-[13px] font-light transition-all duration-300",
                        unavailable
                          ? "cursor-not-allowed text-espresso/25 line-through decoration-linedark"
                          : size === s
                          ? "bg-espresso text-ivory"
                          : "border border-linedark text-espresso hover:border-espresso"
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              {recommendedSize && !size && (
                <p className="mt-4 text-[12px] font-light text-espresso/60">
                  Your saved size is <span className="font-normal text-espresso">{recommendedSize}</span> —
                  <button
                    onClick={() => setSize(recommendedSize)}
                    className="ml-2 text-[11px] uppercase tracking-[0.16em] text-bronze underline decoration-linedark underline-offset-4"
                  >
                    select it
                  </button>
                </p>
              )}
              {product.fitNote && (
                <p className="mt-4 text-[12px] font-light italic text-espresso/55">
                  Fit note — {product.fitNote}
                </p>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button
            onClick={handleAdd}
            busy={adding}
            disabled={(!size && !product.madeToOrder) || catalogStatus !== "ready" || !publishedProduct}
            className="flex-1"
            size="lg"
          >
            {added ? (
              <span className="flex items-center gap-2.5">
                <IconCheck className="h-4 w-4" /> In your bag
              </span>
            ) : product.madeToOrder ? (
              "Commission a pair"
            ) : catalogStatus !== "ready" || !publishedProduct ? (
              "Checking availability…"
            ) : !size ? (
              "Select a size"
            ) : (
              `Add to bag · €${product.price.toLocaleString("en-IE")}`
            )}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => toggleWishlist(product.id)}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            className="sm:w-[64px]"
          >
            <IconHeart className="h-[17px] w-[17px]" filled={saved} />
          </Button>
        </div>

        {/* Reassurance */}
        <div className="mt-6 grid grid-cols-3 gap-4 border-y border-line py-5">
          {[
            { icon: IconTruck, label: "Delivery", value: "2–4 working days" },
            { icon: IconRefresh, label: "Returns", value: "30 days, complimentary" },
            { icon: IconRuler, label: "Fit", value: "True to EU sizing" },
          ].map((r) => (
            <div key={r.label} className="flex flex-col items-center gap-2 text-center">
              <r.icon className="h-[17px] w-[17px] text-espresso/50" />
              <span className="text-[10px] uppercase tracking-[0.18em] text-espresso/45">{r.label}</span>
              <span className="text-[11px] font-light leading-snug text-espresso/75">{r.value}</span>
            </div>
          ))}
        </div>

        {/* Accordions */}
        <div className="mt-7 border-b border-line">
          {[
            {
              id: "desc",
              title: "Description & construction",
              body: (
                <>
                  <p className="text-[13.5px] font-light leading-[1.9] text-espresso/70">{product.description}</p>
                  <ul className="mt-4 space-y-2">
                    {product.details.map((d) => (
                      <li key={d} className="flex items-start gap-3 text-[13px] font-light text-espresso/65">
                        <span className="mt-[9px] h-px w-5 shrink-0 bg-bronze/60" />
                        {d}
                      </li>
                    ))}
                  </ul>
                </>
              ),
            },
            {
              id: "mat",
              title: "Materials & care",
              body: (
                <>
                  <p className="text-[13.5px] font-light leading-[1.9] text-espresso/70">
                    {product.materials.join(" · ")}. Condition leather twice a year
                    with a neutral cream; brush suede with a soft brush only; store
                    with the provided cedar forms.
                  </p>
                </>
              ),
            },
            {
              id: "del",
              title: "Delivery & returns",
              body: (
                <>
                  <p className="text-[13.5px] font-light leading-[1.9] text-espresso/70">
                    Complimentary delivery over €300, arriving {estimateDelivery()}. Complimentary
                    returns within 30 days. Made-to-order pieces are commissioned
                    individually and are final.
                  </p>
                </>
              ),
            },
          ].map((a) => (
            <div key={a.id} className="border-t border-line">
              <button
                onClick={() => setOpenAcc(openAcc === a.id ? null : a.id)}
                aria-expanded={openAcc === a.id}
                className="flex w-full items-center justify-between py-5 text-left"
              >
                <span className="label-caps text-espresso/80">{a.title}</span>
                <IconChevron
                  className={cn(
                    "h-4 w-4 text-espresso/50 transition-transform duration-400",
                    openAcc === a.id && "rotate-180"
                  )}
                />
              </button>
              <AnimatePresence initial={false}>
                {openAcc === a.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pb-6">{a.body}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky mobile bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ivory/95 px-5 py-3.5 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate serif text-[15px] text-espresso">{product.name}</p>
            <p className="text-[12px] font-light text-espresso/55">
              {product.madeToOrder ? "Made to order" : size ? `Size ${size} · ${color.name}` : "Select a size"}
            </p>
          </div>
          <button
            onClick={handleAdd}
            disabled={(!size && !product.madeToOrder) || catalogStatus !== "ready" || !publishedProducts.some((item) => item.id === product.id)}
            className="shrink-0 bg-espresso px-7 py-3.5 text-[10.5px] font-medium uppercase tracking-[0.2em] text-ivory disabled:opacity-40"
          >
            {product.madeToOrder ? "Commission" : `Add · €${product.price.toLocaleString("en-IE")}`}
          </button>
        </div>
      </div>

      <SizeFinderModal
        open={sizeModal}
        onClose={() => setSizeModal(false)}
        product={product}
        onApply={(s) => {
          setSize(s);
          setSizeModal(false);
        }}
      />
    </div>
  );
}

/* ————————————————— Find Your Size ————————————————— */

function SizeFinderModal({
  open,
  onClose,
  product,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  product: Product;
  onApply: (size: string) => void;
}) {
  const [step, setStep] = useState(0);
  const [usual, setUsual] = useState<string | null>(null);
  const [fit, setFit] = useState<string | null>(null);
  const [width, setWidth] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep(0);
      setUsual(null);
      setFit(null);
      setWidth(null);
    }
  }, [open]);

  const result = useMemo(() => {
    if (!usual) return null;
    let size = parseInt(usual);
    if (fit === "fitted" && width === "wide") size += 1;
    if (fit === "roomy" && width === "narrow") size -= 1;
    if (!product.sizes.includes(String(size))) {
      const nearest = [...product.sizes].sort(
        (a, b) => Math.abs(parseInt(a) - size) - Math.abs(parseInt(b) - size)
      )[0];
      size = parseInt(nearest);
    }
    return String(size);
  }, [usual, fit, width, product.sizes]);

  const canNext = step === 0 ? !!usual : step === 1 ? !!fit : step === 2 ? !!width : true;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
              className="w-full max-w-lg border border-line bg-ivory p-7 shadow-2xl md:p-9"
              role="dialog"
              aria-modal="true"
              aria-label="Find your size"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="label-caps text-espresso/45">Find your size</p>
                  <h3 className="serif mt-2 text-2xl font-medium text-espresso">{product.name}</h3>
                </div>
                <button onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center text-espresso/60 hover:text-espresso">
                  <IconClose className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* progress */}
              <div className="mt-6 flex gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-[3px] flex-1 transition-colors duration-500",
                      i <= step ? "bg-espresso" : "bg-line"
                    )}
                  />
                ))}
              </div>

              <div className="mt-8 min-h-[200px]">
                {step === 0 && (
                  <>
                    <p className="serif text-lg italic text-espresso/80">What size do you usually wear?</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {product.sizes.map((s) => (
                        <button
                          key={s}
                          onClick={() => setUsual(s)}
                          className={cn(
                            "min-w-[54px] py-3 text-[13px] transition-colors",
                            usual === s ? "bg-espresso text-ivory" : "border border-linedark text-espresso hover:border-espresso"
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {step === 1 && (
                  <>
                    <p className="serif text-lg italic text-espresso/80">How do you prefer a shoe to feel?</p>
                    <div className="mt-5 space-y-2.5">
                      {[
                        { id: "fitted", label: "Fitted — close to the foot" },
                        { id: "true", label: "True — exactly as expected" },
                        { id: "roomy", label: "Roomy — a little space to move" },
                      ].map((o) => (
                        <button
                          key={o.id}
                          onClick={() => setFit(o.id)}
                          className={cn(
                            "flex w-full items-center justify-between border px-5 py-4 text-left text-[13.5px] font-light transition-colors",
                            fit === o.id ? "border-espresso bg-parchment text-espresso" : "border-linedark text-espresso/70 hover:border-espresso/60"
                          )}
                        >
                          {o.label}
                          {fit === o.id && <IconCheck className="h-4 w-4 text-espresso" />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <p className="serif text-lg italic text-espresso/80">And your foot itself?</p>
                    <div className="mt-5 space-y-2.5">
                      {[
                        { id: "narrow", label: "Narrow through the forefoot" },
                        { id: "standard", label: "Standard width" },
                        { id: "wide", label: "Wide or high instep" },
                      ].map((o) => (
                        <button
                          key={o.id}
                          onClick={() => setWidth(o.id)}
                          className={cn(
                            "flex w-full items-center justify-between border px-5 py-4 text-left text-[13.5px] font-light transition-colors",
                            width === o.id ? "border-espresso bg-parchment text-espresso" : "border-linedark text-espresso/70 hover:border-espresso/60"
                          )}
                        >
                          {o.label}
                          {width === o.id && <IconCheck className="h-4 w-4 text-espresso" />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {step === 3 && result && (
                  <div className="flex flex-col items-center py-4 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-espresso text-ivory">
                      <IconCheck className="h-5 w-5" />
                    </span>
                    <p className="label-caps mt-5 text-espresso/50">Your {BRAND.name} size</p>
                    <p className="serif mt-3 text-6xl font-medium text-espresso">{result}</p>
                    <p className="mt-4 max-w-xs text-[13px] font-light leading-relaxed text-espresso/60">
                      Based on your usual {usual}, a {fit} fit and a {width} foot.
                      {product.fitNote && ` ${product.fitNote}`}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-8 flex justify-between gap-4">
                <button
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className={cn(
                    "border border-linedark px-6 py-3.5 text-[11px] uppercase tracking-[0.2em] text-espresso transition-opacity",
                    step === 0 && "pointer-events-none opacity-0"
                  )}
                >
                  Back
                </button>
                {step < 3 ? (
                  <button
                    onClick={() => setStep((s) => s + 1)}
                    disabled={!canNext}
                    className="bg-espresso px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark disabled:opacity-35"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    onClick={() => result && onApply(result)}
                    className="bg-espresso px-8 py-3.5 text-[11px] uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark"
                  >
                    Apply size {result}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ————————————————— Below-the-fold sections ————————————————— */

function ProductStory({ product }: { product: Product }) {
  if (!product.story) return null;
  return (
    <section className="mt-28 border-y border-line bg-parchment md:mt-36">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-2 lg:gap-24">
        <Reveal>
          <p className="label-luxe text-espresso/50">The story</p>
          <h2 className="serif mt-5 text-3xl font-light leading-[1.15] text-espresso md:text-4xl">
            How this piece came to be.
          </h2>
        </Reveal>
        <Reveal delay={0.12}>
          <p className="text-[15px] font-light leading-[2] text-espresso/75">{product.story}</p>
          <p className="serif mt-8 border-l border-bronze/60 pl-5 text-lg italic text-espresso/70">
            “Each pair is patinated individually — no two leave the atelier alike.”
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function CraftBand() {
  return (
    <section className="mt-28 md:mt-36">
      <div className="grid overflow-hidden border border-line lg:grid-cols-[1.1fr_1fr]">
        <Reveal>
          <SmartImage
            src={atelierImg}
            alt="Hand-stitching in the MOVA atelier"
            className="aspect-[4/3] h-full w-full"
          />
        </Reveal>
        <div className="flex flex-col justify-center bg-espresso p-9 text-ivory md:p-14">
          <Reveal>
            <p className="label-luxe text-ivory/50">Construction</p>
            <h3 className="serif mt-5 text-3xl font-light leading-[1.15] md:text-[38px]">
              Made the long way, because the short way doesn't last.
            </h3>
            <div className="mt-8 space-y-4">
              {[
                "Upper cut from a single hide, matched for grain",
                "Seams sewn with waxed linen thread",
                "Sole attached, hand-finished, inspected once",
              ].map((s) => (
                <p key={s} className="flex items-start gap-4 text-[13.5px] font-light leading-relaxed text-ivory/70">
                  <span className="mt-[10px] h-px w-6 shrink-0 bg-bronze/70" />
                  {s}
                </p>
              ))}
            </div>
            <div className="mt-9">
              <TextLink to="/journal/the-house-of-soft-structure" className="!text-ivory">
                The atelier in detail
              </TextLink>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function CompleteTheLook({ product }: { product: Product }) {
  const storeProducts = useCatalogStore((s) => s.products);
  const pool = storeProducts
    .filter(
      (p) =>
        p.status === "published" &&
        p.id !== product.id &&
        (p.occasions.some((o) => product.occasions.includes(o)) ||
          p.category === product.category) &&
        p.gender !== (product.gender === "women" ? "men" : "women")
    )
    .slice(0, 3);

  return <RelatedRail title="Complete the look" pool={pool} />;
}

function RelatedRail({
  title,
  pool,
}: {
  title: string;
  pool: Product[];
}) {
  if (pool.length === 0) return null;
  return (
    <section className="mt-24 md:mt-32">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading label="Selected for you" title={title} />
          <TextLink to="/shop" className="mb-1">Browse the house</TextLink>
        </div>
      </Reveal>
      <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
        {pool.slice(0, 4).map((p, i) => (
          <ProductCard key={`${title}-${p.id}`} product={p} priority={i < 2} />
        ))}
      </div>
    </section>
  );
}

/* ————————————————— Skeleton ————————————————— */

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-28 pt-28 md:px-10 md:pt-32 lg:grid-cols-[1.12fr_1fr] lg:gap-20">
      <div className="space-y-4">
        <div className="skeleton aspect-[4/4.6] w-full" />
        <div className="flex gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-20 w-16" />
          ))}
        </div>
      </div>
      <div className="space-y-5 pt-2">
        <div className="skeleton h-3 w-32" />
        <div className="skeleton h-11 w-3/4" />
        <div className="skeleton h-4 w-1/2" />
        <div className="skeleton h-4 w-40" />
        <div className="skeleton h-28 w-full" />
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-9 w-9 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-6 gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton h-12" />
          ))}
        </div>
        <div className="skeleton h-14 w-full" />
      </div>
    </div>
  );
}
