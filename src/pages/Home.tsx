import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BRAND } from "@/lib/brand";
import { motion } from "framer-motion";
import type { EditorialStory, Product } from "@/lib/types";
import { apiFetchStories, apiForYou } from "@/lib/services/api";
import { useShop } from "@/store/ShopContext";
import { useCatalogStore } from "@/store/catalogStore";
import { ProductCard } from "@/components/ui/ProductCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { SectionHeading } from "@/components/ui/states";
import { TextLink } from "@/components/ui/controls";
import { Reveal, RevealItem, RevealStagger, LineReveal } from "@/components/ui/Reveal";
import { IconArrow, IconArrowUpRight, IconSpark } from "@/components/ui/icons";
import heroHome from "@/assets/hero-home.jpg";
import campaignLoafer from "@/assets/campaign-loafer.jpg";
import campaignSneaker from "@/assets/campaign-sneaker.jpg";
import atelier from "@/assets/atelier.jpg";
import velvetEvening from "@/assets/velvet-evening.jpg";
import { formatPrice } from "@/lib/format";

const EASE = [0.22, 0.61, 0.36, 1] as const;

export function Home() {
  const { profile, setOverlay } = useShop();
  const storeProducts = useCatalogStore((s) => s.products);
  const catalogProducts = useMemo(() => storeProducts.filter((p) => p.status === "published"), [storeProducts]);
  const catalogCollections = useCatalogStore((s) => s.collections);
  const catalogCategories = useCatalogStore((s) => s.categories);
  const [edit, setEdit] = useState<Product[] | null>(null);
  const [journalStories, setJournalStories] = useState<EditorialStory[]>([]);

  useEffect(() => {
    let mounted = true;
    apiForYou(profile)
      .then((p) => { if (mounted) setEdit(p); })
      .catch((error) => {
        console.error("[MOVA] Personalised recommendations could not be loaded:", error);
        if (mounted) setEdit([]);
      });
    return () => {
      mounted = false;
    };
  }, [profile]);

  useEffect(() => {
    let mounted = true;
    apiFetchStories()
      .then((items) => mounted && setJournalStories(items))
      .catch((error) => {
        console.error("[MOVA] Homepage journal stories could not be loaded:", error);
        if (mounted) setJournalStories([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const quietEdit = catalogCollections.find((c) => c.featured) ?? catalogCollections[0] ?? null;
  const featured = quietEdit
    ? quietEdit.productIds.map((id) => catalogProducts.find((product) => product.id === id)).filter(Boolean) as Product[]
    : [];
  const atelierOne = catalogProducts.find((product) => product.id === "p25");
  const [story, ...otherStories] = journalStories;
  const womenCats = catalogCategories.filter((c) => c.women);
  const menCats = catalogCategories.filter((c) => c.men);

  return (
    <div>
      {/* ————— 01 · Arrival ————— */}
      <section className="relative h-[100svh] min-h-[560px] overflow-hidden" aria-label={`${BRAND.name} — Autumn Winter campaign`}>
        <motion.div
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: EASE }}
          className="absolute inset-0"
        >
          <SmartImage
            src={heroHome}
            alt={`A woman in a camel coat descending stone steps, ${BRAND.name} loafers in focus`}
            className="h-full w-full"
            imgClassName="!scale-100"
            eager
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/10 to-ink/20" />

        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-16 md:px-10 md:pb-20">
          <RevealStagger>
            <RevealItem>
              <p className="label-luxe text-ivory/80">
                Autumn — Winter 2025 · The Quiet Edit
              </p>
            </RevealItem>
            <div className="mt-5">
              <LineReveal>
                <h1 className="serif text-[13vw] font-light leading-[0.95] text-ivory sm:text-7xl lg:text-[86px]">
                  Made for <em className="font-normal italic">movement.</em>
                </h1>
              </LineReveal>
            </div>
            <RevealItem>
              <p className="mt-6 max-w-md text-[14.5px] font-light leading-relaxed text-ivory/85">
                Footwear from the Porto atelier — cut by hand, finished by hand,
                and made to stay for years rather than seasons.
              </p>
            </RevealItem>
            <RevealItem>
              <div className="mt-9 flex flex-wrap items-center gap-9">
                <Link
                  to="/shop?gender=women"
                  className="group flex items-center gap-3 border-b border-ivory/40 pb-2 text-ivory transition-colors hover:border-ivory"
                >
                  <span className="label-luxe">Women</span>
                  <IconArrow className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1.5" />
                </Link>
                <Link
                  to="/shop?gender=men"
                  className="group flex items-center gap-3 border-b border-ivory/40 pb-2 text-ivory transition-colors hover:border-ivory"
                >
                  <span className="label-luxe">Men</span>
                  <IconArrow className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1.5" />
                </Link>
              </div>
            </RevealItem>
          </RevealStagger>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.6, duration: 1 }}
          className="absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 md:block"
          aria-hidden="true"
        >
          <div className="flex h-12 w-7 items-start justify-center rounded-full border border-ivory/40 p-2">
            <motion.span
              className="h-2 w-px bg-ivory/70"
              animate={{ y: [0, 12, 0], opacity: [1, 0.2, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        </motion.div>
      </section>

      {/* ————— 02 · The house ————— */}
      <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-36">
        <Reveal>
          <div className="flex items-center gap-4 text-espresso/60">
            <span className="serif text-sm italic">01</span>
            <span className="label-luxe">The House</span>
            <span className="h-px w-10 bg-espresso/30" />
          </div>
        </Reveal>
        <div className="mt-10 grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-24">
          <Reveal delay={0.08}>
            <h2 className="serif text-4xl font-light leading-[1.15] text-espresso md:text-[54px]">
              We build shoes the way houses are built —{" "}
              <em className="italic">slowly</em>, with intention, for lives
              measured in decades.
            </h2>
          </Reveal>
          <Reveal delay={0.18} className="flex flex-col justify-end">
            <p className="text-[15px] font-light leading-[1.95] text-espresso/70">
              {BRAND.name} is a footwear house with the soul of an atelier. Each pair
              begins in Porto, passes through the hands of craftspeople who
              have spent years learning one gesture, and leaves only when
              nothing more can be removed. The name is ours. The work is shared.
            </p>
            <div className="mt-8">
              <TextLink to="/journal/made-to-stay">The house philosophy</TextLink>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ————— 03 · The signatures ————— */}
      <section className="mx-auto max-w-[1440px] px-5 pb-24 md:px-10 md:pb-36" aria-label="Signature categories">
        <div className="grid gap-5 md:grid-cols-2">
          {[
            {
              to: "/collection/the-loafer",
              img: campaignLoafer,
              name: "The Loafer",
              line: "Heritage, softened.",
              alt: "A suede loafer on a stone pedestal",
            },
            {
              to: "/collection/the-sneaker",
              img: campaignSneaker,
              name: "The Sneaker",
              line: "Movement, refined.",
              alt: "A cream leather sneaker on warm stone",
            },
          ].map((s, i) => (
            <Reveal key={s.name} delay={i * 0.12}>
              <Link to={s.to} className="group relative block overflow-hidden">
                <div className="aspect-[4/5] md:aspect-[3/3.4]">
                  <SmartImage
                    src={s.img}
                    alt={s.alt}
                    className="h-full w-full"
                    imgClassName="transition-transform duration-[1600ms] ease-out group-hover:scale-[1.05]"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-7 md:p-9">
                  <div>
                    <p className="label-luxe text-ivory/70">Signature · 0{i + 1}</p>
                    <h3 className="serif mt-2 text-3xl font-medium text-ivory md:text-4xl">
                      {s.name}
                    </h3>
                    <p className="serif mt-1 text-lg italic text-ivory/80">{s.line}</p>
                  </div>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-ivory/40 text-ivory transition-all duration-500 group-hover:bg-ivory group-hover:text-espresso">
                    <IconArrowUpRight className="h-4.5 w-4.5" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ————— 04 · The Quiet Edit — current collection ————— */}
      {quietEdit && (
      <section className="border-y border-line bg-cream/60 py-20 md:py-28">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-wrap items-end justify-between gap-6 px-5 md:px-10">
            <Reveal>
              <SectionHeading
                index="04"
                label="Current collection"
                title={quietEdit.name}
              />
            </Reveal>
            <Reveal delay={0.1} className="mb-1">
              <TextLink to={`/collection/${quietEdit.slug}`}>View the edit</TextLink>
            </Reveal>
          </div>

          <Reveal delay={0.15} className="mt-12">
            <div className="thin-scroll flex snap-x gap-5 overflow-x-auto px-5 pb-2 md:px-10">
              {featured.slice(0, 7).map((p, i) => (
                <div
                  key={p.id}
                  className="w-[240px] shrink-0 snap-start sm:w-[270px] lg:w-[300px]"
                >
                  <ProductCard product={p} priority={i < 2} />
                </div>
              ))}
              <Link
                to={`/collection/${quietEdit.slug}`}
                className="group flex w-[200px] shrink-0 snap-start flex-col items-center justify-center gap-4 border border-linedark px-8 text-center"
              >
                <span className="serif text-xl italic text-espresso/60">
                  All {quietEdit.productIds.length} pieces
                </span>
                <IconArrow className="h-4 w-4 text-espresso/50 transition-transform duration-500 group-hover:translate-x-1.5" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
      )}

      {/* ————— 05 · Craft — the dark moment ————— */}
      <section className="bg-espresso py-24 text-ivory md:py-32">
        <div className="mx-auto grid max-w-[1440px] gap-14 px-5 md:px-10 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
          <Reveal>
            <div className="overflow-hidden">
              <SmartImage
                src={atelier}
                alt={`An artisan hand-stitching a leather shoe in the ${BRAND.name} atelier`}
                className="aspect-[4/3] w-full"
                imgClassName="transition-transform duration-[2000ms] hover:scale-[1.04]"
              />
            </div>
          </Reveal>
          <div className="flex flex-col justify-center">
            <Reveal>
              <div className="flex items-center gap-4 text-ivory/55">
                <span className="serif text-sm italic">05</span>
                <span className="label-luxe">Craft</span>
                <span className="h-px w-10 bg-ivory/30" />
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className="serif mt-8 text-4xl font-light leading-[1.12] md:text-[52px]">
                One hundred and forty-eight steps.{" "}
                <em className="italic">Twenty-two pairs of hands.</em>
              </h2>
            </Reveal>
            <RevealStagger className="mt-10 space-y-5">
              {[
                ["Hand-welted construction", "Seams sewn by hand, where the thread learns to yield."],
                ["Vegetable-tanned leather", "Forty days in oak and chestnut, coloured from within."],
                ["One inspection", "Nothing leaves the atelier until a single person signs it off."],
              ].map(([t, d]) => (
                <RevealItem key={t}>
                  <div className="flex gap-6 border-t border-ivory/15 pt-5">
                    <h3 className="w-52 shrink-0 serif text-xl text-ivory/90">{t}</h3>
                    <p className="text-[13.5px] font-light leading-relaxed text-ivory/60">{d}</p>
                  </div>
                </RevealItem>
              ))}
            </RevealStagger>
            <Reveal delay={0.2}>
              <div className="mt-10">
                <TextLink to="/journal/the-house-of-soft-structure" className="!text-ivory">
                  Enter the atelier
                </TextLink>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ————— 06 · Category index ————— */}
      <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <Reveal>
          <SectionHeading index="06" label="The complete house" title="Every form has a place." />
        </Reveal>
        <div className="mt-14 grid gap-14 md:grid-cols-2 md:gap-10">
          {[
            { g: "Women", cats: womenCats, image: velvetEvening },
            { g: "Men", cats: menCats, image: campaignSneaker },
          ].map((col, ci) => (
            <Reveal key={col.g} delay={ci * 0.12}>
              <div className="flex items-baseline justify-between border-b border-espresso/20 pb-4">
                <h3 className="serif text-2xl font-medium text-espresso">{col.g}</h3>
                <Link
                  to={`/shop?gender=${col.g.toLowerCase()}`}
                  className="label-caps text-espresso/50 transition-colors hover:text-bronze"
                >
                  All pieces
                </Link>
              </div>
              <ul>
                {col.cats.map((c) => {
                  const count = catalogProducts.filter(
                    (p) => p.category === c.id && (p.gender === col.g.toLowerCase() || p.gender === "unisex")
                  ).length;
                  return (
                    <li key={c.id} className="border-b border-line">
                      <Link
                        to={`/shop?gender=${col.g.toLowerCase()}&cat=${c.id}`}
                        className="group flex items-center justify-between py-4 transition-colors duration-300"
                      >
                        <span className="serif text-[21px] font-light text-espresso transition-transform duration-500 group-hover:translate-x-2">
                          {c.label}
                        </span>
                        <span className="flex items-center gap-5">
                          <span className="text-[11px] uppercase tracking-[0.18em] text-espresso/40">
                            {count} piece{count !== 1 ? "s" : ""}
                          </span>
                          <IconArrowUpRight className="h-4 w-4 text-espresso/30 transition-all duration-300 group-hover:text-bronze" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ————— 07 · Journal ————— */}
      {story && (
      <section className="border-t border-line bg-parchment py-24 md:py-32">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading index="07" label="The Journal" title="Stories from the house." />
              <TextLink to="/journal" className="mb-1">All stories</TextLink>
            </div>
          </Reveal>
          <div className="mt-14 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
            <Reveal>
              <Link to={`/journal/${story.slug}`} className="group block">
                <div className="overflow-hidden">
                  <SmartImage
                    src={story.image}
                    alt={story.title}
                    className="aspect-[16/10] w-full"
                    imgClassName="transition-transform duration-[1400ms] group-hover:scale-[1.04]"
                  />
                </div>
                <p className="label-caps mt-6 text-espresso/45">
                  {story.category} · {story.number} · {story.readTime}
                </p>
                <h3 className="serif mt-3 max-w-xl text-3xl font-medium leading-tight text-espresso transition-colors duration-300 group-hover:text-bronze md:text-4xl">
                  {story.title}
                </h3>
                <p className="mt-4 max-w-xl text-[14px] font-light leading-relaxed text-espresso/60">
                  {story.dek}
                </p>
              </Link>
            </Reveal>
            <div className="flex flex-col gap-10">
              {otherStories.slice(0, 2).map((s, i) => (
                <Reveal key={s.id} delay={0.1 + i * 0.1}>
                  <Link to={`/journal/${s.slug}`} className="group flex gap-6">
                    <div className="hidden w-36 shrink-0 overflow-hidden sm:block">
                      <SmartImage
                        src={s.image}
                        alt={s.title}
                        className="aspect-[4/5] w-full"
                        imgClassName="transition-transform duration-[1200ms] group-hover:scale-[1.05]"
                      />
                    </div>
                    <div className="border-b border-line pb-8">
                      <p className="label-caps text-espresso/45">
                        {s.category} · {s.number}
                      </p>
                      <h3 className="serif mt-3 text-2xl font-medium leading-snug text-espresso transition-colors duration-300 group-hover:text-bronze">
                        {s.title}
                      </h3>
                      <p className="mt-3 line-clamp-2 text-[13.5px] font-light leading-relaxed text-espresso/60">
                        {s.dek}
                      </p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* ————— 08 · Your edit — personalisation ————— */}
      <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-32">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-4 text-espresso/60">
                <span className="serif text-sm italic">08</span>
                <span className="label-luxe">Your edit</span>
                <span className="h-px w-10 bg-espresso/30" />
              </div>
              <h2 className="serif mt-5 text-4xl font-light leading-tight text-espresso md:text-[44px]">
                Curated for you, {profile.firstName}.
              </h2>
              <p className="mt-4 max-w-md text-[14px] font-light leading-relaxed text-espresso/60">
                Selected for your profile — your preferred materials, colours and
                occasions, quietly applied.
              </p>
            </div>
            <TextLink to="/account/preferences" className="mb-1">
              Refine your profile
            </TextLink>
          </div>
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {(edit ?? catalogProducts.filter((p) => p.isSignature || p.isNew).slice(0, 4)).map((p, i) => (
            <ProductCard key={p.id} product={p} className={i === 0 ? "col-span-2 lg:col-span-1" : ""} />
          ))}
        </div>
      </section>

      {/* ————— 09 · The Curator ————— */}
      <section className="border-y border-line bg-cream/50">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div className="flex flex-col justify-center">
            <Reveal>
              <div className="flex items-center gap-4 text-espresso/60">
                <span className="serif text-sm italic">09</span>
                <span className="label-luxe">The Curator</span>
                <span className="h-px w-10 bg-espresso/30" />
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className="serif mt-6 text-4xl font-light leading-[1.12] md:text-[52px]">
                A stylist, quietly at your service.
              </h2>
            </Reveal>
            <Reveal delay={0.14}>
              <p className="mt-6 max-w-lg text-[15px] font-light leading-[1.9] text-espresso/70">
                Describe the occasion in your own words. The Curator edits the
                house down to a handful of pieces — and explains why each one
                works for you.
              </p>
            </Reveal>
            <Reveal delay={0.2}>
              <blockquote className="mt-8 border-l border-bronze/60 pl-6">
                <p className="serif text-xl italic leading-relaxed text-espresso/80">
                  “A formal dinner next week. Elegant, but not traditional.”
                </p>
              </blockquote>
            </Reveal>
            <Reveal delay={0.26}>
              <button
                onClick={() => setOverlay("curatorOpen", true)}
                className="mt-9 inline-flex items-center gap-3 self-start bg-espresso px-8 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors duration-500 hover:bg-bark"
              >
                <IconSpark className="h-4 w-4" />
                Open The Curator
              </button>
            </Reveal>
          </div>
          <Reveal delay={0.15}>
            <div className="relative">
              <div className="overflow-hidden">
                <SmartImage
                  src={velvetEvening}
                  alt="A moss velvet mule in evening light"
                  className="aspect-[4/4.4] w-full"
                />
              </div>
              <div className="absolute -bottom-7 -left-4 max-w-[280px] border border-line bg-ivory p-6 shadow-[0_24px_60px_rgba(62,50,41,0.12)] md:-left-10">
                <p className="label-caps text-espresso/45">A note from the house</p>
                <p className="serif mt-3 text-[17px] italic leading-relaxed text-espresso">
                  “The moss velvet catches candlelight better than any material we
                  know.”
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ————— 10 · Philosophy ————— */}
      <section className="mx-auto max-w-[1440px] px-5 py-28 text-center md:px-10 md:py-36">
        <Reveal>
          <p className="label-luxe text-espresso/50">The house philosophy</p>
        </Reveal>
        <LineReveal delay={0.1}>
          <h2 className="serif mx-auto mt-8 max-w-4xl text-5xl font-light leading-[1.05] text-espresso md:text-7xl">
            Luxury without <em className="italic">noise.</em>
          </h2>
        </LineReveal>
        <Reveal delay={0.25}>
          <p className="mx-auto mt-8 max-w-md text-[14.5px] font-light leading-relaxed text-espresso/60">
            Nothing here shouts. Everything here is considered — the materials,
            the lines, the weight of a sole, the years it is built to carry.
          </p>
        </Reveal>
      </section>

      {/* ————— 11 · Final moment — the collector's piece ————— */}
      {atelierOne && (
        <section className="mx-auto max-w-[1440px] px-5 pb-28 md:px-10 md:pb-36">
          <Reveal>
            <div className="grid overflow-hidden border border-line bg-parchment lg:grid-cols-[1.1fr_1fr]">
              <Link
                to={`/product/${atelierOne.slug}`}
                className="group relative block overflow-hidden"
              >
                <SmartImage
                  src={atelierOne.images[0]}
                  alt={atelierOne.name}
                  className="aspect-[4/3] h-full w-full"
                  imgClassName="transition-transform duration-[1500ms] group-hover:scale-[1.04]"
                />
                <span className="absolute left-5 top-5 border border-ivory/30 bg-ink/40 px-3 py-1.5 text-[9px] uppercase tracking-[0.22em] text-ivory backdrop-blur-sm">
                  Limited · 400 pairs
                </span>
              </Link>
              <div className="flex flex-col justify-center p-9 md:p-14">
                <p className="label-luxe text-espresso/50">The collector's piece</p>
                <h3 className="serif mt-4 text-4xl font-medium leading-tight text-espresso">
                  {atelierOne.name}
                </h3>
                <p className="serif mt-2 text-lg italic text-espresso/60">
                  {atelierOne.subtitle}
                </p>
                <p className="mt-5 text-[14px] font-light leading-[1.9] text-espresso/70">
                  {atelierOne.story}
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-8">
                  <span className="serif text-3xl font-medium text-espresso">
                    {formatPrice(atelierOne.price)}
                  </span>
                  <TextLink to={`/product/${atelierOne.slug}`}>Discover the piece</TextLink>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      )}
    </div>
  );
}
