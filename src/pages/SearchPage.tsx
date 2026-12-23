import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { SearchResults } from "@/lib/types";
import { apiSearchCatalog } from "@/lib/services/api";
import { ProductCard } from "@/components/ui/ProductCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { ErrorState, SkeletonGrid } from "@/components/ui/states";
import { Reveal } from "@/components/ui/Reveal";
import { IconArrowUpRight, IconSpark } from "@/components/ui/icons";
import { categoryLabel } from "@/lib/format";

export function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get("q") ?? "";
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError(false);
    apiSearchCatalog(q)
      .then((r) => {
        if (mounted) setResults(r);
      })
      .catch((error) => {
        console.error("[MOVA] Search results could not be loaded:", error);
        if (mounted) {
          setResults(null);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [q]);

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <Reveal>
        <p className="label-luxe text-espresso/50">Search</p>
        <h1 className="serif mt-4 text-4xl font-medium text-espresso md:text-5xl">
          “{q}”
        </h1>
        {results?.naturalQuery && (
          <p className="serif mt-4 text-lg italic text-espresso/60">
            Understood — these pieces answer the occasion.
          </p>
        )}
      </Reveal>

      {loading && (
        <div className="mt-14">
          <SkeletonGrid count={6} />
        </div>
      )}

      {!loading && loadError && (
        <div className="mt-14">
          <ErrorState
            title="Search is temporarily unavailable"
            body="We couldn’t reach the live collection. Please try again in a moment."
          />
        </div>
      )}

      {!loading && !loadError && results && (
        <div className="mt-14 space-y-20">
          {/* Products */}
          {results.products.length > 0 ? (
            <section>
              <div className="flex items-baseline justify-between border-b border-line pb-4">
                <h2 className="serif text-2xl font-medium text-espresso">
                  Pieces · {results.products.length}
                </h2>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
                {results.products.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 2} />
                ))}
              </div>
            </section>
          ) : (
            <section className="flex flex-col items-center py-14 text-center">
              <p className="serif text-3xl text-espresso">Nothing in the house matches “{q}”.</p>
              <p className="mx-auto mt-4 max-w-md text-[14px] font-light leading-relaxed text-espresso/60">
                Try a material, a category — or describe the occasion to The Curator in your own words.
              </p>
              <button
                onClick={() => {
                  document.dispatchEvent(new CustomEvent("mova:open-curator", { detail: q }));
                }}
                className="mt-8 flex items-center gap-3 bg-espresso px-8 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors hover:bg-bark"
              >
                <IconSpark className="h-4 w-4" /> Ask The Curator
              </button>
            </section>
          )}

          {/* Collections */}
          {results.collections.length > 0 && (
            <section>
              <div className="border-b border-line pb-4">
                <h2 className="serif text-2xl font-medium text-espresso">Collections</h2>
              </div>
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {results.collections.map((c) => (
                  <Link key={c.id} to={`/collection/${c.slug}`} className="group relative block overflow-hidden">
                    <div className="aspect-[16/10]">
                      <SmartImage
                        src={c.image}
                        alt={c.name}
                        className="h-full w-full"
                        imgClassName="transition-transform duration-[1300ms] group-hover:scale-[1.05]"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/55 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6">
                      <div>
                        <p className="label-luxe text-ivory/70">{c.season}</p>
                        <p className="serif mt-1.5 text-2xl text-ivory">{c.name}</p>
                      </div>
                      <IconArrowUpRight className="h-4 w-4 text-ivory/80" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Stories */}
          {results.stories.length > 0 && (
            <section>
              <div className="border-b border-line pb-4">
                <h2 className="serif text-2xl font-medium text-espresso">Journal</h2>
              </div>
              <div className="mt-6">
                {results.stories.map((s) => (
                  <Link
                    key={s.id}
                    to={`/journal/${s.slug}`}
                    className="group flex items-center justify-between border-b border-line/70 py-4"
                  >
                    <div>
                      <p className="label-caps text-espresso/45">{s.category} · {s.number}</p>
                      <p className="serif mt-1 text-xl text-espresso transition-colors group-hover:text-bronze">
                        {s.title}
                      </p>
                    </div>
                    <IconArrowUpRight className="h-4 w-4 text-espresso/35 transition-colors group-hover:text-bronze" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Categories */}
          {results.categories.length > 0 && (
            <section>
              <div className="border-b border-line pb-4">
                <h2 className="serif text-2xl font-medium text-espresso">Categories</h2>
              </div>
              <div className="mt-6 flex flex-wrap gap-2.5">
                {results.categories.map((c) => (
                  <Link
                    key={c}
                    to={`/shop?cat=${c}`}
                    className="border border-linedark px-5 py-2.5 text-[13px] font-light text-espresso/75 transition-colors hover:border-espresso"
                  >
                    {categoryLabel(c)}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
