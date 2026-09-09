import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCatalogStore, stockTotal } from "@/store/catalogStore";
import { PublishPill, AdminEmpty } from "@/components/admin/ui";
import { SmartImage } from "@/components/ui/SmartImage";
import { IconChevron, IconEdit, IconHeart } from "@/components/ui/icons";
import { categoryLabel, formatPrice } from "@/lib/format";
import { cn } from "@/utils/cn";

/* ————————————————————————————————————————————————
   Atelier · customer-facing preview of a piece —
   uses the same design language as the storefront
   product page, including drafts before publishing.
   ———————————————————————————————————————————————— */

const GALLERY_LABELS = ["Main", "Side", "Back", "Top", "Sole", "Detail", "Editorial"];

export function ProductPreview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const product = useCatalogStore((s) => s.products.find((p) => p.id === id));
  const [idx, setIdx] = useState(0);

  const gallery = useMemo(
    () =>
      product
        ? product.images.map((src, i) => ({
            src,
            label: GALLERY_LABELS[i] ?? `View ${i + 1}`,
          }))
        : [],
    [product]
  );

  if (!product) {
    return (
      <AdminEmpty
        title="Piece not found"
        body="This product isn't in the catalogue."
        action={{ label: "Back to products", onClick: () => navigate("/admin/products") }}
      />
    );
  }

  const stock = stockTotal(product);
  const next = () => setIdx((i) => (i + 1) % gallery.length);
  const prev = () => setIdx((i) => (i - 1 + gallery.length) % gallery.length);

  return (
    <div className="space-y-8">
      {/* Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="label-caps text-espresso/45">Atelier · Preview</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <h1 className="serif text-3xl font-medium text-espresso">{product.name}</h1>
            <PublishPill status={product.status} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {product.status === "published" && (
            <Link
              to={`/product/${product.slug}`}
              className="border border-linedark px-5 py-3.5 text-[10.5px] uppercase tracking-[0.2em] text-espresso transition-colors hover:border-espresso"
            >
              Open storefront page
            </Link>
          )}
          <Link
            to={`/admin/products/${product.id}/edit`}
            className="flex items-center gap-2.5 bg-espresso px-6 py-3.5 text-[10.5px] font-medium uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-bark"
          >
            <IconEdit className="h-3.5 w-3.5" /> Edit piece
          </Link>
        </div>
      </div>

      {product.status !== "published" && (
        <p className="border border-bronze/40 bg-sand/30 px-5 py-3.5 text-[12.5px] font-light text-bronze">
          This piece is {product.status.replace("-", " ")} — customers will only
          see it once it is published.
        </p>
      )}

      {/* Customer-style layout */}
      <div className="grid gap-10 lg:grid-cols-[1.12fr_1fr] lg:gap-16">
        <div>
          <div className="relative overflow-hidden bg-parchment">
            <div className="aspect-[4/4.6]">
              <SmartImage
                src={gallery[idx]?.src ?? ""}
                alt={`${product.name} — ${gallery[idx]?.label}`}
                className="h-full w-full"
                eager
              />
            </div>
            <span className="absolute bottom-3 right-3 bg-ink/45 px-2.5 py-1 text-[10px] tracking-[0.2em] text-ivory backdrop-blur-sm">
              {String(idx + 1).padStart(2, "0")} / {String(gallery.length).padStart(2, "0")}
            </span>
            <button
              onClick={prev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-ivory/30 bg-ivory/80 text-espresso backdrop-blur-sm transition-colors hover:bg-ivory"
            >
              <IconChevron className="h-4 w-4 rotate-90" />
            </button>
            <button
              onClick={next}
              aria-label="Next image"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-ivory/30 bg-ivory/80 text-espresso backdrop-blur-sm transition-colors hover:bg-ivory"
            >
              <IconChevron className="h-4 w-4 -rotate-90" />
            </button>
          </div>
          <div className="mt-4 flex gap-3 overflow-x-auto no-scrollbar">
            {gallery.map((g, i) => (
              <button
                key={g.src}
                onClick={() => setIdx(i)}
                aria-label={`View ${g.label}`}
                className={cn(
                  "h-20 w-16 shrink-0 overflow-hidden border transition-all duration-300",
                  idx === i ? "border-espresso opacity-100" : "border-transparent opacity-60 hover:opacity-100"
                )}
              >
                <SmartImage src={g.src} alt="" className="h-full w-full" />
              </button>
            ))}
          </div>
        </div>

        <div className="pt-1">
          <p className="label-caps text-espresso/45">
            {product.gender === "unisex" ? "Unisex" : product.gender === "women" ? "Women" : "Men"}
            {" · "}
            {categoryLabel(product.category)}
          </p>
          <h2 className="serif mt-4 text-4xl font-medium leading-[1.05] text-espresso md:text-[42px]">
            {product.name}
          </h2>
          <p className="serif mt-2 text-lg italic text-espresso/60">{product.subtitle}</p>

          <div className="mt-5 flex items-center gap-5">
            <span className="text-[14px] text-espresso">{formatPrice(product.price)}</span>
            {product.compareAtPrice && (
              <span className="text-[12px] text-espresso/45 line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
            <span className="text-[11px] uppercase tracking-[0.16em] text-espresso/55">
              {product.madeToOrder
                ? "Made to order"
                : stock <= 0
                ? "No stock"
                : stock <= 3
                ? "Low stock"
                : "In stock"}
            </span>
          </div>

          <p className="mt-6 text-[14px] font-light leading-[1.9] text-espresso/75">
            {product.description}
          </p>

          <div className="mt-8">
            <p className="label-caps text-espresso/45">Colours</p>
            <div className="mt-3 flex gap-3">
              {product.colors.map((c) => (
                <span
                  key={c.id}
                  title={c.name}
                  className="h-8 w-8 rounded-full border border-linedark"
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="mt-8">
            <p className="label-caps text-espresso/45">Sizes · EU</p>
            <div className="mt-3 grid grid-cols-6 gap-2">
              {product.sizes.map((s) => {
                const pairs = product.inventory[s] ?? 0;
                return (
                  <span
                    key={s}
                    title={`${pairs} pairs`}
                    className={cn(
                      "relative py-3 text-center text-[12.5px] font-light",
                      product.madeToOrder || pairs > 0
                        ? "border border-linedark text-espresso"
                        : "border border-line text-espresso/30 line-through"
                    )}
                  >
                    {s}
                  </span>
                );
              })}
            </div>
            <p className="mt-2.5 text-[11px] font-light text-espresso/45">
              {product.madeToOrder
                ? "Commissioned per order"
                : `${stock} pairs across sizes`}
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {product.details.map((d) => (
              <p key={d} className="flex items-start gap-3 text-[12.5px] font-light text-espresso/65">
                <span className="mt-[9px] h-px w-5 shrink-0 bg-bronze/60" />
                {d}
              </p>
            ))}
          </div>

          <div className="mt-9 flex items-center gap-3">
            <span className="flex-1 border border-linedark py-3.5 text-center text-[10.5px] uppercase tracking-[0.2em] text-espresso/40">
              Add to bag — storefront only
            </span>
            <span className="flex h-[46px] w-[52px] items-center justify-center border border-linedark text-espresso/40">
              <IconHeart className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
