import { Link } from "react-router-dom";
import { useCatalogStore } from "@/store/catalogStore";
import { SmartImage } from "@/components/ui/SmartImage";
import { Reveal, RevealStagger, RevealItem } from "@/components/ui/Reveal";
import { IconArrowUpRight } from "@/components/ui/icons";

export function CollectionsIndex() {
  const collections = useCatalogStore((s) => s.collections);
  const products = useCatalogStore((s) => s.products);
  const publishedIds = products.filter((p) => p.status === "published").map((p) => p.id);

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <Reveal>
        <p className="label-luxe text-espresso/50">Collections</p>
        <h1 className="serif mt-4 max-w-2xl text-4xl font-light leading-[1.1] text-espresso md:text-6xl">
          Six ways into the house.
        </h1>
        <p className="mt-6 max-w-xl text-[14.5px] font-light leading-[1.9] text-espresso/65">
          Each collection is a small world — a season, a material, an idea —
          edited to its essentials and told as a story.
        </p>
      </Reveal>

      <RevealStagger className="mt-16 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((c, i) => {
          const count = c.productIds.filter((id) => publishedIds.includes(id)).length;
          return (
            <RevealItem key={c.id}>
              <Link
                to={`/collection/${c.slug}`}
                className={`group block ${i % 3 === 1 ? "lg:mt-16" : ""} ${i === 0 ? "sm:col-span-2 lg:col-span-3 lg:mt-0" : ""}`}
              >
                <div className="relative overflow-hidden">
                  <SmartImage
                    src={c.image}
                    alt={c.name}
                    className={`w-full ${i === 0 ? "aspect-[16/7]" : "aspect-[4/4.6]"}`}
                    imgClassName="transition-transform duration-[1600ms] ease-out group-hover:scale-[1.05]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-7">
                    <div>
                      <p className="label-luxe text-ivory/70">{c.season} · {count} pieces</p>
                      <h2 className="serif mt-2 text-3xl font-medium text-ivory">{c.name}</h2>
                      <p className="serif mt-1 text-[15.5px] italic text-ivory/80">{c.tagline}</p>
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-ivory/40 text-ivory transition-all duration-500 group-hover:bg-ivory group-hover:text-espresso">
                      <IconArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            </RevealItem>
          );
        })}
      </RevealStagger>

      {/* Full index */}
      <Reveal className="mt-24 border-t border-line pt-10">
        <p className="label-caps mb-2 text-espresso/45">Every piece, by collection</p>
        {collections.map((c) => (
          <Link
            key={c.id}
            to={`/collection/${c.slug}`}
            className="group flex items-baseline justify-between border-b border-line py-4"
          >
            <span className="serif text-2xl font-light text-espresso transition-transform duration-500 group-hover:translate-x-2">
              {c.name}
            </span>
            <span className="flex items-center gap-6">
              <span className="text-[11px] uppercase tracking-[0.18em] text-espresso/40">
                {c.season} · {c.productIds.filter((id) => publishedIds.includes(id)).length} pieces
              </span>
              <IconArrowUpRight className="h-4 w-4 text-espresso/30 transition-colors group-hover:text-bronze" />
            </span>
          </Link>
        ))}
      </Reveal>
    </div>
  );
}
