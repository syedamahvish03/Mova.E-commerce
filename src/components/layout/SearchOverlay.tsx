import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useShop } from "@/store/ShopContext";
import { apiSearchCatalog } from "@/lib/services/api";
import type { SearchResults } from "@/lib/types";
import { categoryLabel, formatPrice } from "@/lib/format";
import { CATEGORIES } from "@/lib/data/catalog";
import { SmartImage } from "@/components/ui/SmartImage";
import { IconArrowUpRight, IconClose, IconSearch, IconSpark } from "@/components/ui/icons";

const POPULAR = [
  "Loafers",
  "Camel suede",
  "Evening",
  "Chelsea boot",
  "Wedding guest",
  "Quiet luxury",
];

const RECENT_KEY = "mova-recent-searches";

function loadRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function SearchOverlay() {
  const { overlays, setOverlay } = useShop();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (overlays.searchOpen) {
      setQ("");
      setResults(null);
      window.setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [overlays.searchOpen]);

  useEffect(() => {
    if (!overlays.searchOpen) return;
    const t = window.setTimeout(async () => {
      if (q.trim().length < 2) {
        setResults(null);
        return;
      }
      setLoading(true);
      const r = await apiSearchCatalog(q);
      setResults(r);
      setLoading(false);
    }, 280);
    return () => window.clearTimeout(t);
  }, [q, overlays.searchOpen]);

  const submit = (value?: string) => {
    const term = (value ?? q).trim();
    if (!term) return;
    const next = [term, ...recent.filter((r) => r !== term)].slice(0, 5);
    setRecent(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setOverlay("searchOpen", false);
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const askCurator = (seed?: string) => {
    setOverlay("searchOpen", false);
    window.setTimeout(() => {
      document.dispatchEvent(
        new CustomEvent("mova:open-curator", { detail: seed ?? q })
      );
    }, 250);
  };

  const hasResults =
    results &&
    (results.products.length > 0 ||
      results.collections.length > 0 ||
      results.stories.length > 0);

  return (
    <AnimatePresence>
      {overlays.searchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-50 flex flex-col bg-ivory"
          role="dialog"
          aria-modal="true"
          aria-label="Search"
        >
          <div className="border-b border-line">
            <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-5 py-5 md:px-10">
              <IconSearch className="h-5 w-5 shrink-0 text-espresso/50" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                placeholder="What are you looking for?"
                aria-label="Search products, collections and stories"
                className="serif flex-1 bg-transparent text-2xl font-light text-espresso placeholder:text-espresso/30 focus:outline-none md:text-3xl"
              />
              <button
                onClick={() => setOverlay("searchOpen", false)}
                aria-label="Close search"
                className="flex h-10 w-10 items-center justify-center text-espresso/70 hover:text-espresso"
              >
                <IconClose className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-[1440px] px-5 py-8 md:px-10">
              {/* Idle state */}
              {!q.trim() && (
                <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
                  <div>
                    {recent.length > 0 && (
                      <>
                        <p className="label-caps text-espresso/45">Recent</p>
                        <div className="mt-4 flex flex-wrap gap-2.5">
                          {recent.map((r) => (
                            <button
                              key={r}
                              onClick={() => submit(r)}
                              className="border border-line bg-parchment px-4 py-2 text-[13px] font-light text-espresso/80 transition-colors hover:border-espresso"
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    <p className="label-caps mt-10 text-espresso/45">Popular now</p>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      {POPULAR.map((p) => (
                        <button
                          key={p}
                          onClick={() => submit(p)}
                          className="border border-line bg-parchment px-4 py-2 text-[13px] font-light text-espresso/80 transition-colors hover:border-espresso"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <p className="label-caps mt-10 text-espresso/45">Categories</p>
                    <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2.5 sm:grid-cols-3">
                      {CATEGORIES.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => submit(categoryLabel(c.id))}
                          className="flex items-center justify-between border-b border-line/60 py-2.5 text-left text-[14px] font-light text-espresso/80 transition-colors hover:text-bronze"
                        >
                          {c.label}
                          <IconArrowUpRight className="h-3.5 w-3.5 text-espresso/35" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col justify-center border border-line bg-parchment p-8 md:p-10">
                    <IconSpark className="h-5 w-5 text-bronze" />
                    <h3 className="serif mt-5 text-2xl font-medium text-espresso">
                      Prefer to describe it?
                    </h3>
                    <p className="mt-3 text-[14px] font-light leading-relaxed text-espresso/65">
                      Tell The Curator what you need in your own words — an
                      occasion, a feeling, a city. The house will be edited down
                      for you, with an explanation of each choice.
                    </p>
                    <button
                      onClick={() => askCurator()}
                      className="mt-6 self-start border border-espresso px-6 py-3 text-[11px] uppercase tracking-[0.22em] text-espresso transition-colors duration-500 hover:bg-espresso hover:text-ivory"
                    >
                      Ask The Curator
                    </button>
                  </div>
                </div>
              )}

              {/* Live results */}
              {q.trim() && (
                <>
                  {loading && (
                    <div className="space-y-3">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="skeleton h-16 w-full" />
                      ))}
                    </div>
                  )}
                  {!loading && results?.naturalQuery && (
                    <p className="serif mb-6 text-lg italic text-espresso/60">
                      Understood — these pieces answer the occasion.
                    </p>
                  )}
                  {!loading && results && !hasResults && (
                    <div className="py-16 text-center">
                      <p className="serif text-2xl text-espresso">
                        Nothing in the house matches “{q}”.
                      </p>
                      <p className="mx-auto mt-3 max-w-sm text-[14px] font-light text-espresso/60">
                        Try a material, a category — or describe it to The Curator
                        in your own words.
                      </p>
                      <button
                        onClick={() => askCurator()}
                        className="mt-7 border border-espresso px-6 py-3 text-[11px] uppercase tracking-[0.22em] text-espresso transition-colors duration-500 hover:bg-espresso hover:text-ivory"
                      >
                        Ask The Curator
                      </button>
                    </div>
                  )}
                  {!loading && results && (
                    <div className="space-y-10">
                      {results.products.length > 0 && (
                        <div>
                          <p className="label-caps mb-5 text-espresso/45">Pieces</p>
                          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                            {results.products.slice(0, 5).map((p) => (
                              <button
                                key={p.id}
                                onClick={() => {
                                  setOverlay("searchOpen", false);
                                  navigate(`/product/${p.slug}`);
                                }}
                                className="group text-left"
                              >
                                <div className="aspect-[4/5] overflow-hidden bg-parchment">
                                  <SmartImage
                                    src={p.images[0]}
                                    alt={p.name}
                                    className="h-full w-full"
                                    imgClassName="transition-transform duration-700 group-hover:scale-[1.05]"
                                  />
                                </div>
                                <p className="serif mt-2.5 text-[15px] leading-snug text-espresso">
                                  {p.name}
                                </p>
                                <p className="mt-1 text-[12px] font-light text-espresso/55">
                                  {categoryLabel(p.category)} · {formatPrice(p.price)}
                                </p>
                              </button>
                            ))}
                          </div>
                          <button
                            onClick={() => submit()}
                            className="label-caps mt-5 text-bronze underline decoration-linedark underline-offset-4"
                          >
                            See all results
                          </button>
                        </div>
                      )}
                      {(results.collections.length > 0 || results.stories.length > 0) && (
                        <div className="grid gap-10 border-t border-line pt-8 md:grid-cols-2">
                          {results.collections.length > 0 && (
                            <div>
                              <p className="label-caps mb-4 text-espresso/45">Collections</p>
                              {results.collections.map((c) => (
                                <button
                                  key={c.id}
                                  onClick={() => {
                                    setOverlay("searchOpen", false);
                                    navigate(`/collection/${c.slug}`);
                                  }}
                                  className="flex w-full items-center justify-between border-b border-line/60 py-3 text-left"
                                >
                                  <span className="serif text-lg text-espresso">{c.name}</span>
                                  <span className="text-[11px] uppercase tracking-[0.16em] text-espresso/45">
                                    {c.season}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                          {results.stories.length > 0 && (
                            <div>
                              <p className="label-caps mb-4 text-espresso/45">Journal</p>
                              {results.stories.map((s) => (
                                <button
                                  key={s.id}
                                  onClick={() => {
                                    setOverlay("searchOpen", false);
                                    navigate(`/journal/${s.slug}`);
                                  }}
                                  className="flex w-full items-center justify-between border-b border-line/60 py-3 text-left"
                                >
                                  <span className="serif text-lg text-espresso">{s.title}</span>
                                  <span className="text-[11px] uppercase tracking-[0.16em] text-espresso/45">
                                    {s.category}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
