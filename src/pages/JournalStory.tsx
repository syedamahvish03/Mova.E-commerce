import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { EditorialStory } from "@/lib/types";
import { BRAND } from "@/lib/brand";
import { EDITORIALS, getStory } from "@/lib/data/editorials";
import { getProductById } from "@/lib/data/products";
import { ProductCard } from "@/components/ui/ProductCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { ErrorState } from "@/components/ui/states";
import { Reveal } from "@/components/ui/Reveal";
import { IconArrow } from "@/components/ui/icons";

export function JournalStory() {
  const { slug } = useParams();
  const [story, setStory] = useState<EditorialStory | null>(() => getStory(slug ?? "") ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setStory(getStory(slug ?? "") ?? null);
    setFailed(!getStory(slug ?? ""));
    window.scrollTo({ top: 0 });
  }, [slug]);

  if (failed || !story) {
    return (
      <div className="pt-32">
        <ErrorState
          title="This page has not been written"
          body="The story you're looking for isn't in the journal. Perhaps it's still in the atelier."
        />
      </div>
    );
  }

  const next = EDITORIALS[(EDITORIALS.findIndex((s) => s.id === story.id) + 1) % EDITORIALS.length];
  const products = (story.productIds ?? [])
    .map((id) => getProductById(id))
    .filter(Boolean);

  return (
    <article>
      {/* Header */}
      <header className="mx-auto max-w-3xl px-5 pb-14 pt-32 text-center md:pt-40">
        <Reveal>
          <p className="label-luxe text-espresso/50">
            The Journal · {story.number} · {story.category} · {story.readTime}
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="serif mt-6 text-4xl font-medium leading-[1.08] text-espresso md:text-6xl">
            {story.title}
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="serif mt-7 text-xl italic leading-relaxed text-espresso/65 md:text-2xl">
            {story.dek}
          </p>
        </Reveal>
        <Reveal delay={0.22}>
          <p className="label-caps mt-8 text-espresso/40">
            By the House of {BRAND.name} · {story.date}
          </p>
        </Reveal>
      </header>

      {/* Hero image */}
      <Reveal className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SmartImage src={story.image} alt={story.title} className="aspect-[16/8] w-full md:aspect-[16/7]" />
      </Reveal>

      {/* Body */}
      <div className="mx-auto max-w-2xl px-5 py-16 md:py-20">
        <Reveal>
          <div className="prose-mova drop-cap">
            {story.body.map((b, i) => (
              <div key={i}>
                {b.heading && <h3>{b.heading}</h3>}
                <p className={i === 0 ? "first" : ""}>{b.text}</p>
              </div>
            ))}
          </div>
        </Reveal>

        {story.pullQuote && (
          <Reveal className="my-16 border-y border-line py-12 text-center">
            <p className="serif text-2xl font-light italic leading-relaxed text-espresso md:text-3xl">
              “{story.pullQuote}”
            </p>
          </Reveal>
        )}
      </div>

      {/* Shop the story */}
      {products.length > 0 && (
        <section className="border-t border-line bg-parchment py-20">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="label-luxe text-espresso/50">Shop the story</p>
                  <h2 className="serif mt-3 text-3xl font-light text-espresso md:text-4xl">
                    The pieces mentioned
                  </h2>
                </div>
              </div>
            </Reveal>
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p!.id} product={p!} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Next story */}
      <Link
        to={`/journal/${next.slug}`}
        className="group flex items-center justify-between border-t border-line px-5 py-14 md:px-10"
      >
        <div>
          <p className="label-caps text-espresso/45">Next · {next.number}</p>
          <p className="serif mt-2 text-2xl font-medium text-espresso transition-colors group-hover:text-bronze md:text-3xl">
            {next.title}
          </p>
        </div>
        <IconArrow className="h-6 w-6 text-espresso/40 transition-all duration-500 group-hover:translate-x-2 group-hover:text-bronze" />
      </Link>
    </article>
  );
}
