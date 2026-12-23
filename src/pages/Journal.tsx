import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { EditorialStory } from "@/lib/types";
import { BRAND } from "@/lib/brand";
import { apiFetchStories } from "@/lib/services/api";
import { SmartImage } from "@/components/ui/SmartImage";
import { Reveal, RevealStagger, RevealItem } from "@/components/ui/Reveal";
import { IconArrowUpRight } from "@/components/ui/icons";

export function Journal() {
  const [stories, setStories] = useState<EditorialStory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetchStories()
      .then((items) => { if (active) setStories(items); })
      .catch((error) => {
        console.error("[MOVA] Published journal stories could not be loaded:", error);
        if (active) setStories([]);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const [featured, ...rest] = stories;

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
        <p className="label-luxe text-espresso/50">The {BRAND.name} Journal</p>
        <p className="mt-12 text-sm font-light text-espresso/55" role="status">Opening the journal…</p>
      </div>
    );
  }

  if (!featured) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
        <p className="label-luxe text-espresso/50">The {BRAND.name} Journal</p>
        <h1 className="serif mt-4 max-w-2xl text-4xl font-light leading-[1.1] text-espresso md:text-6xl">
          A publication from the house — on craft, material, and the way we move.
        </h1>
        <p className="mt-10 border-t border-line pt-8 text-sm font-light text-espresso/55">
          New stories are being prepared for the journal. Please return soon.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-28 md:px-10 md:pt-32">
      <Reveal>
        <p className="label-luxe text-espresso/50">The {BRAND.name} Journal</p>
        <h1 className="serif mt-4 max-w-2xl text-4xl font-light leading-[1.1] text-espresso md:text-6xl">
          A publication from the house — on craft, material, and the way we move.
        </h1>
      </Reveal>

      {/* Featured */}
      <Reveal delay={0.1} className="mt-16">
        <Link to={`/journal/${featured.slug}`} className="group block">
          <div className="relative overflow-hidden">
            <SmartImage
              src={featured.image}
              alt={featured.title}
              className="aspect-[16/8.5] w-full md:aspect-[16/7.5]"
              imgClassName="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-ivory md:p-12">
              <p className="label-luxe text-ivory/75">
                {featured.number} · {featured.category} · {featured.readTime}
              </p>
              <h2 className="serif mt-3 max-w-2xl text-4xl font-medium leading-[1.08] md:text-6xl">
                {featured.title}
              </h2>
              <p className="mt-4 max-w-xl text-[14.5px] font-light leading-relaxed text-ivory/85">
                {featured.dek}
              </p>
            </div>
          </div>
        </Link>
      </Reveal>

      {/* Grid */}
      <RevealStagger className="mt-16 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((s, i) => (
          <RevealItem key={s.id}>
            <Link to={`/journal/${s.slug}`} className={`group block ${i % 3 === 1 ? "lg:mt-14" : ""}`}>
              <div className="overflow-hidden">
                <SmartImage
                  src={s.image}
                  alt={s.title}
                  className="aspect-[4/3] w-full"
                  imgClassName="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]"
                />
              </div>
              <p className="label-caps mt-6 text-espresso/45">
                {s.number} · {s.category} · {s.readTime}
              </p>
              <div className="mt-3 flex items-start justify-between gap-4">
                <h2 className="serif text-[26px] font-medium leading-[1.15] text-espresso transition-colors duration-300 group-hover:text-bronze">
                  {s.title}
                </h2>
                <IconArrowUpRight className="mt-2 h-4 w-4 shrink-0 text-espresso/35 transition-all duration-300 group-hover:text-bronze" />
              </div>
              <p className="mt-3 text-[13.5px] font-light leading-relaxed text-espresso/60 line-clamp-3">
                {s.dek}
              </p>
            </Link>
          </RevealItem>
        ))}
      </RevealStagger>
    </div>
  );
}
