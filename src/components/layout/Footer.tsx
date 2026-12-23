import { useState } from "react";
import { Link } from "react-router-dom";
import { useShop } from "@/store/ShopContext";
import { BRAND } from "@/lib/brand";
import { useCatalogStore } from "@/store/catalogStore";
import { SmartImage } from "@/components/ui/SmartImage";
import { Reveal } from "@/components/ui/Reveal";
import { IconCheck, IconSpark } from "@/components/ui/icons";
import atelierImg from "@/assets/atelier.jpg";

export function Footer() {
  const { pushToast } = useShop();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const collections = useCatalogStore((s) => s.collections);

  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) {
      pushToast("Please enter a valid email", undefined, "neutral");
      return;
    }
    setSubscribed(true);
  };

  return (
    <footer className="bg-bark text-ivory">
      {/* The {BRAND.name} Letter — editorial invitation over the atelier */}
      <div className="relative overflow-hidden border-b border-ivory/10">
        <div className="absolute inset-0">
          <SmartImage
            src={atelierImg}
            alt=""
            className="h-full w-full"
          />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/50 to-ink/75"
          aria-hidden="true"
        />

        <Reveal className="relative mx-auto flex max-w-[1440px] flex-col items-center px-5 py-24 text-center md:px-10 md:py-32">
          <p className="label-luxe text-ivory/65">The {BRAND.name} Letter</p>
          <h2 className="serif mt-6 max-w-3xl text-4xl font-light leading-[1.12] text-ivory md:text-[54px]">
            One letter a month.
            <br />
            <em className="italic">The house, without the noise.</em>
          </h2>
          <p className="mt-6 max-w-md text-[14px] font-light leading-[1.9] text-ivory/70">
            Collection notes, atelier stories and early access to limited
            pieces — written in Porto, sent rarely.
          </p>

          {subscribed ? (
            <p className="mt-10 flex items-center gap-3.5 border border-ivory/25 bg-ink/25 px-7 py-4 text-[14px] font-light text-ivory/90 backdrop-blur-[2px]">
              <IconCheck className="h-4 w-4 shrink-0 text-taupe" />
              Welcome to the house. The next letter arrives in early December.
            </p>
          ) : (
            <form
              onSubmit={subscribe}
              className="mt-10 flex w-full max-w-lg flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="flex-1 border border-ivory/25 bg-ink/25 px-5 py-4 text-[14px] font-light text-ivory placeholder:text-ivory/45 backdrop-blur-[2px] focus:border-ivory/70 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-ivory px-9 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-espresso transition-colors duration-500 hover:bg-cream"
              >
                Subscribe
              </button>
            </form>
          )}

          <p className="mt-6 text-[10.5px] uppercase tracking-[0.22em] text-ivory/45">
            No more than twelve letters a year
          </p>
        </Reveal>
      </div>

      {/* Columns */}
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 md:grid-cols-2 md:px-10 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <div className="pr-8">
          <p className="serif text-2xl font-semibold uppercase tracking-[0.4em]">{BRAND.logoUrl ? <img src={BRAND.logoUrl} alt={BRAND.name} className="max-h-8 max-w-[170px] object-contain" /> : BRAND.name}</p>
          <p className="mt-5 max-w-xs text-[13.5px] font-light leading-relaxed text-ivory/60">
            A footwear house with the soul of an atelier. Designed in Porto,
            finished by hand, made for movement — and made to stay.
          </p>
          <button
            onClick={() => document.dispatchEvent(new CustomEvent("mova:open-curator"))}
            className="label-caps mt-7 flex items-center gap-2 text-taupe transition-colors hover:text-ivory"
          >
            <IconSpark className="h-3.5 w-3.5" /> The Curator
          </button>
        </div>

        <FooterCol
          title="House"
          links={[
            { label: "Our story", to: "/journal/made-to-stay" },
            { label: "The atelier", to: "/journal/the-house-of-soft-structure" },
            { label: "Journal", to: "/journal" },
            { label: "Careers", to: "/journal" },
          ]}
        />
        <FooterCol
          title="Collections"
          links={collections.slice(0, 5).map((c) => ({ label: c.name, to: `/collection/${c.slug}` }))}
        />
        <FooterCol
          title="Client care"
          links={[
            { label: "Contact", to: "/journal" },
            { label: "Delivery & returns", to: "/journal/leather-memory" },
            { label: "Size guide", to: "/product/vittoria-penny-loafer" },
            { label: "Care guide", to: "/journal/leather-memory" },
            { label: "Made to order", to: "/product/sarto-made-to-order-loafer" },
          ]}
        />
        <FooterCol
          title="Account"
          links={[
            { label: "Your profile", to: "/account" },
            { label: "Orders", to: "/account/orders" },
            { label: "Wishlist", to: "/wishlist" },
            { label: "Preferences", to: "/account/preferences" },
          ]}
        />
      </div>

      {/* Legal */}
      <div className="border-t border-ivory/10">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-7 text-[11px] uppercase tracking-[0.18em] text-ivory/40 md:px-10">
          <p>© 2026 {BRAND.name} · Porto — Milan — New York</p>
          <div className="flex gap-6">
            <Link to="/journal" className="transition-colors hover:text-ivory/80">Terms</Link>
            <Link to="/journal" className="transition-colors hover:text-ivory/80">Privacy</Link>
            <Link to="/journal" className="transition-colors hover:text-ivory/80">Cookies</Link>
          </div>
          <p>Portugal · English · EUR €</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { label: string; to: string }[];
}) {
  return (
    <div>
      <p className="label-caps text-ivory/45">{title}</p>
      <ul className="mt-5 space-y-3">
        {links.map((l) => (
          <li key={l.label}>
            <Link
              to={l.to}
              className="text-[13.5px] font-light text-ivory/70 transition-colors duration-300 hover:text-ivory"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
