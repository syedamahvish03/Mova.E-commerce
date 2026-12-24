import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { Collection, ProductFilters, Product, SortOption } from "@/lib/types";
import { SORT_OPTIONS } from "@/lib/types";
import { apiFetchCollection, filterProducts, sortProducts } from "@/lib/services/api";
import { useCatalogStore } from "@/store/catalogStore";
import { COLOR_FILTERS, MATERIALS, OCCASIONS, PRICE_BANDS, SIZES, STYLES } from "@/lib/data/catalog";
import { ProductCard } from "@/components/ui/ProductCard";
import { ErrorState, SectionHeading, SkeletonGrid } from "@/components/ui/states";
import { EmptyState } from "@/components/ui/states";
import { Reveal } from "@/components/ui/Reveal";
import { IconChevron, IconClose, IconFilter } from "@/components/ui/icons";
import { cn } from "@/utils/cn";

const DEFAULT_FILTERS: ProductFilters = {
  categories: [],
  gender: null,
  materials: [],
  colors: [],
  occasions: [],
  sizes: [],
  styles: [],
  collectionId: null,
  price: [0, 1000],
  availability: [],
  inStockOnly: false,
};

export function Shop() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState(searchParams.get("sort") ?? "featured");
  const [loading, setLoading] = useState(true);
  const [collectionError, setCollectionError] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);

  /* Live catalogue — the atelier's published pieces. */
  const storeProducts = useCatalogStore((s) => s.products);
  const catalogStatus = useCatalogStore((s) => s.catalogStatus);
  const catalogLoading = catalogStatus === "loading";
  const liveCategories = useCatalogStore((s) => s.categories);
  const liveCollections = useCatalogStore((s) => s.collections);
  const publishedProducts = useMemo(
    () => storeProducts.filter((p) => p.status === "published"),
    [storeProducts]
  );

  /* seed from URL */
  useEffect(() => {
    const gender = searchParams.get("gender");
    const cat = searchParams.get("cat");
    setFilters({
      ...DEFAULT_FILTERS,
      gender: gender === "women" || gender === "men" ? gender : null,
      categories: cat ? [cat as ProductFilters["categories"][number]] : [],
    });
    setSort(searchParams.get("sort") ?? "featured");
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setCollectionError(false);
    (async () => {
      try {
        if (slug) {
          const c = await apiFetchCollection(slug);
          if (mounted) {
            setCollection(c);
            if (!c) setCollectionError(true);
          }
        } else {
          setCollection(null);
        }
      } catch (error) {
        console.error("[MOVA] Collection could not be loaded:", error);
        if (mounted) setCollectionError(true);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [slug]);

  const basePool = useMemo(() => {
    if (collection) {
      return collection.productIds
        .map((id) => publishedProducts.find((p) => p.id === id))
        .filter(Boolean) as Product[];
    }
    return publishedProducts;
  }, [collection, publishedProducts]);

  const filtered = useMemo(() => {
    if (loading || catalogLoading) return [];
    let pool = basePool;
    if (!slug && filters.collectionId) {
      const c = liveCollections.find((x) => x.id === filters.collectionId);
      if (c) {
        pool = c.productIds
          .map((id) => publishedProducts.find((p) => p.id === id))
          .filter(Boolean) as Product[];
      }
    }
    return sortProducts(filterProducts(pool, filters), sort);
  }, [basePool, filters, sort, loading, catalogLoading, slug, liveCollections, publishedProducts]);

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, value);
      else next.delete(key);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const toggle = (key: "categories" | "materials" | "colors" | "occasions" | "sizes" | "styles" | "availability", value: string) => {
    setFilters((f) => {
      const list = f[key] as unknown as string[];
      const next = list.includes(value)
        ? list.filter((v) => v !== value)
        : [...list, value];
      return { ...f, [key]: next } as ProductFilters;
    });
  };

  const activeCount =
    filters.categories.length +
    filters.materials.length +
    filters.colors.length +
    filters.occasions.length +
    filters.sizes.length +
    filters.styles.length +
    filters.availability.length +
    (filters.gender ? 1 : 0) +
    (filters.collectionId ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0) +
    (filters.price[1] < 1000 ? 1 : 0);

  const showFeaturedSpan = filters.categories.length === 0 && sort === "featured";

  if (collectionError) {
    return (
      <div className="pt-32">
        <ErrorState
          title="This collection is temporarily unavailable"
          body="We couldn’t reach the live collection. Please try again in a moment."
        />
      </div>
    );
  }

  const headerTitle = collection
    ? collection.name
    : slug
    ? "Collection"
    : "The Collection";

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      {/* Header */}
      <Reveal>
        <nav className="label-caps text-espresso/45" aria-label="Breadcrumb">
          {collection ? (
            <>
              Collections <span className="mx-2">/</span>{" "}
              <span className="text-espresso/70">{collection.name}</span>
            </>
          ) : (
            <>The House <span className="mx-2">/</span> <span className="text-espresso/70">The Collection</span></>
          )}
        </nav>
      </Reveal>

      <Reveal delay={0.08}>
        <div className="mt-6 max-w-3xl">
          <SectionHeading
            label={collection ? collection.season : "All pieces"}
            title={headerTitle}
          />
          {collection && (
            <p className="mt-6 max-w-xl text-[14.5px] font-light leading-[1.9] text-espresso/65">
              {collection.description}
            </p>
          )}
        </div>
      </Reveal>

      {collection && (
        <Reveal delay={0.12}>
          <p className="serif mt-6 border-l border-bronze/50 pl-5 text-lg italic text-espresso/70">
            “{collection.tagline}”
          </p>
        </Reveal>
      )}

      {/* Toolbar */}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
        <div className="flex items-center gap-5">
          <button
            onClick={() => setMobileFilters(true)}
            className="label-caps flex items-center gap-2.5 text-espresso/75 transition-colors hover:text-espresso lg:hidden"
          >
            <IconFilter className="h-4 w-4" />
            Filters
            {activeCount > 0 && (
              <span className="flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-espresso px-1 text-[9px] text-ivory">
                {activeCount}
              </span>
            )}
          </button>
          <p className="hidden text-[12.5px] font-light text-espresso/55 lg:block">
            {loading || catalogLoading ? "Curating…" : `${filtered.length} piece${filtered.length === 1 ? "" : "s"}`}
          </p>
        </div>

        <div className="flex items-center gap-6">
          {activeCount > 0 && (
            <button
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                setSort("featured");
              }}
              className="text-[11px] uppercase tracking-[0.18em] text-espresso/50 underline decoration-linedark underline-offset-4 transition-colors hover:text-espresso"
            >
              Clear all
            </button>
          )}
          <SortSelect value={sort} onChange={(v) => { setSort(v); setParam("sort", v); }} />
        </div>
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[230px_1fr]">
        {/* Sidebar filters */}
        <aside className="hidden lg:block">
          <div className="sticky top-32 space-y-9">
            {!slug && (
              <FilterGroup title="Collection">
                {[{ id: null, name: "All pieces" }, ...liveCollections].map((c) => (
                  <button
                    key={c.id ?? "all"}
                    onClick={() => setFilters((f) => ({ ...f, collectionId: c.id }))}
                    className={cn(
                      "flex w-full items-center justify-between py-1.5 text-left text-[13.5px] font-light transition-colors",
                      (filters.collectionId ?? null) === c.id ? "text-espresso" : "text-espresso/60 hover:text-espresso"
                    )}
                  >
                    {c.name}
                    {(filters.collectionId ?? null) === c.id && <span className="h-px w-5 bg-bronze" />}
                  </button>
                ))}
              </FilterGroup>
            )}
            <FilterGroup title="Categories">
              {liveCategories.map((c) => (
                <CheckRow
                  key={c.id}
                  label={c.label}
                  checked={filters.categories.includes(c.id)}
                  onChange={() => toggle("categories", c.id)}
                />
              ))}
            </FilterGroup>
            <FilterGroup title="Size">
              <div className="grid grid-cols-4 gap-1.5">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    onClick={() => toggle("sizes", s)}
                    aria-pressed={filters.sizes.includes(s)}
                    className={cn(
                      "py-2 text-[12px] font-light transition-colors duration-300",
                      filters.sizes.includes(s)
                        ? "bg-espresso text-ivory"
                        : "border border-linedark text-espresso/70 hover:border-espresso/60"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </FilterGroup>
            <FilterGroup title="Style">
              <div className="flex flex-wrap gap-2">
                {STYLES.map((s) => (
                  <button
                    key={s}
                    onClick={() => toggle("styles", s)}
                    aria-pressed={filters.styles.includes(s)}
                    className={cn(
                      "border px-3 py-1.5 text-[12px] font-light capitalize transition-colors duration-300",
                      filters.styles.includes(s)
                        ? "border-espresso bg-espresso text-ivory"
                        : "border-linedark text-espresso/65 hover:border-espresso/60"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </FilterGroup>
            <FilterGroup title="Material">
              {MATERIALS.map((m) => (
                <CheckRow
                  key={m}
                  label={m}
                  checked={filters.materials.includes(m)}
                  onChange={() => toggle("materials", m)}
                />
              ))}
            </FilterGroup>
            <FilterGroup title="Colour">
              <div className="flex flex-wrap gap-2.5">
                {COLOR_FILTERS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => toggle("colors", c.id)}
                    aria-label={`Filter by ${c.label}`}
                    className={cn(
                      "h-7 w-7 rounded-full border transition-all duration-300",
                      filters.colors.includes(c.id)
                        ? "scale-110 border-espresso ring-1 ring-espresso ring-offset-2 ring-offset-ivory"
                        : "border-linedark hover:scale-105"
                    )}
                    style={{ background: c.hex }}
                  />
                ))}
              </div>
            </FilterGroup>
            <FilterGroup title="Occasion">
              {OCCASIONS.map((o) => (
                <CheckRow
                  key={o.id}
                  label={o.label}
                  checked={filters.occasions.includes(o.id)}
                  onChange={() => toggle("occasions", o.id)}
                />
              ))}
            </FilterGroup>
            <FilterGroup title="Price">
              {PRICE_BANDS.map(([min, max, label]) => (
                <CheckRow
                  key={label}
                  label={label}
                  checked={filters.price[0] === min && filters.price[1] === max}
                  onChange={() =>
                    setFilters((f) => ({
                      ...f,
                      price: f.price[0] === min && f.price[1] === max ? [0, 1000] : [min, max],
                    }))
                  }
                />
              ))}
            </FilterGroup>
            <FilterGroup title="Availability">
              <CheckRow
                label="In stock & low stock"
                checked={filters.inStockOnly}
                onChange={() =>
                  setFilters((f) => ({ ...f, inStockOnly: !f.inStockOnly }))
                }
              />
              <CheckRow
                label="Made to order"
                checked={filters.availability.includes("made-to-order")}
                onChange={() => toggle("availability", "made-to-order")}
              />
            </FilterGroup>
          </div>
        </aside>

        {/* Grid */}
        <div>
          {loading || catalogLoading ? (
            <SkeletonGrid count={6} />
          ) : catalogStatus === "error" ? (
            <ErrorState title="The live catalogue is unavailable" body="Reconnect to the published MOVA catalogue using the notice above, then try again." />
          ) : slug && !collection ? (
            <EmptyState
              title="This collection isn't in the house"
              body="It may have been retired with its season. The current collections remain below."
              action={{ label: "View collections", to: "/collections" }}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Nothing in this drawer"
              body="No pieces match these preferences. Loosen a filter or two — the house is generous."
              action={{ label: "View everything", to: "/shop" }}
            />
          ) : (
            <motion.div layout className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {filtered.map((p, i) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
                    className={cn(
                      showFeaturedSpan && i === 0 && "col-span-2 lg:col-span-2 xl:col-span-2"
                    )}
                  >
                    <ProductCard
                      product={p}
                      priority={i < 3}
                      aspect={showFeaturedSpan && i === 0 ? "aspect-[16/10] xl:aspect-[2/1.1]" : "aspect-[4/5]"}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>

      {/* Mobile filter sheet */}
      <AnimatePresence>
        {mobileFilters && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px] lg:hidden"
              onClick={() => setMobileFilters(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[82vh] overflow-y-auto border-t border-line bg-ivory p-6 pb-10 lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
            >
              <div className="flex items-center justify-between">
                <h2 className="serif text-2xl font-medium text-espresso">Filters</h2>
                <button
                  onClick={() => setMobileFilters(false)}
                  aria-label="Close filters"
                  className="flex h-10 w-10 items-center justify-center text-espresso/70"
                >
                  <IconClose className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-8 space-y-8">
                <FilterGroup title="Categories">
                  <div className="grid grid-cols-2 gap-y-2.5">
                    {liveCategories.map((c) => (
                      <CheckRow
                        key={c.id}
                        label={c.label}
                        checked={filters.categories.includes(c.id)}
                        onChange={() => toggle("categories", c.id)}
                      />
                    ))}
                  </div>
                </FilterGroup>
                <FilterGroup title="Colour">
                  <div className="flex flex-wrap gap-3">
                    {COLOR_FILTERS.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => toggle("colors", c.id)}
                        aria-label={`Filter by ${c.label}`}
                        className={cn(
                          "h-9 w-9 rounded-full border",
                          filters.colors.includes(c.id) ? "border-espresso ring-1 ring-espresso ring-offset-2 ring-offset-ivory" : "border-linedark"
                        )}
                        style={{ background: c.hex }}
                      />
                    ))}
                  </div>
                </FilterGroup>
                <FilterGroup title="Material">
                  <div className="grid grid-cols-2 gap-y-2.5">
                    {MATERIALS.map((m) => (
                      <CheckRow
                        key={m}
                        label={m}
                        checked={filters.materials.includes(m)}
                        onChange={() => toggle("materials", m)}
                      />
                    ))}
                  </div>
                </FilterGroup>
                <FilterGroup title="Size">
                  <div className="grid grid-cols-6 gap-1.5">
                    {SIZES.map((s) => (
                      <button
                        key={s}
                        onClick={() => toggle("sizes", s)}
                        aria-pressed={filters.sizes.includes(s)}
                        className={cn(
                          "py-2.5 text-[12px] font-light transition-colors",
                          filters.sizes.includes(s)
                            ? "bg-espresso text-ivory"
                            : "border border-linedark text-espresso/70"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </FilterGroup>
                <FilterGroup title="Style">
                  <div className="flex flex-wrap gap-2">
                    {STYLES.map((s) => (
                      <button
                        key={s}
                        onClick={() => toggle("styles", s)}
                        aria-pressed={filters.styles.includes(s)}
                        className={cn(
                          "border px-3.5 py-2 text-[12px] font-light capitalize transition-colors",
                          filters.styles.includes(s)
                            ? "border-espresso bg-espresso text-ivory"
                            : "border-linedark text-espresso/65"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </FilterGroup>
                <FilterGroup title="Occasion">
                  <div className="grid grid-cols-2 gap-y-2.5">
                    {OCCASIONS.map((o) => (
                      <CheckRow
                        key={o.id}
                        label={o.label}
                        checked={filters.occasions.includes(o.id)}
                        onChange={() => toggle("occasions", o.id)}
                      />
                    ))}
                  </div>
                </FilterGroup>
              </div>
              <div className="mt-10 grid grid-cols-2 gap-3">
                <button
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="border border-linedark py-3.5 text-[11px] uppercase tracking-[0.2em] text-espresso"
                >
                  Clear
                </button>
                <button
                  onClick={() => setMobileFilters(false)}
                  className="bg-espresso py-3.5 text-[11px] uppercase tracking-[0.2em] text-ivory"
                >
                  Show pieces
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ————— subcomponents ————— */

function SortSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Sort products"
        className="appearance-none bg-transparent pr-8 text-[11px] font-medium uppercase tracking-[0.18em] text-espresso focus:outline-none"
      >
        {SORT_OPTIONS.map((o: SortOption) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <IconChevron className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-espresso/50" />
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="label-caps mb-4 text-espresso/45">{title}</legend>
      <div className="space-y-2.5">{children}</div>
    </fieldset>
  );
}

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="group flex cursor-pointer items-center gap-3">
      <span
        className={cn(
          "flex h-[15px] w-[15px] items-center justify-center border transition-colors duration-300",
          checked ? "border-espresso bg-espresso" : "border-linedark bg-transparent group-hover:border-espresso/60"
        )}
      >
        {checked && (
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 text-ivory" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="m2 6.5 2.7 2.7L10 3.5" />
          </svg>
        )}
      </span>
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      <span
        className={cn(
          "text-[13.5px] font-light transition-colors",
          checked ? "text-espresso" : "text-espresso/65 group-hover:text-espresso"
        )}
      >
        {label}
      </span>
    </label>
  );
}
