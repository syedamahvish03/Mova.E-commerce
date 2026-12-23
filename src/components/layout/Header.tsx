import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useShop } from "@/store/ShopContext";
import { useAuth } from "@/store/AuthContext";
import { CATEGORIES } from "@/lib/data/catalog";
import type { EditorialStory } from "@/lib/types";
import { apiFetchStories } from "@/lib/services/api";
import { SmartImage } from "@/components/ui/SmartImage";
import {
  IconArrowUpRight,
  IconBag,
  IconChevron,
  IconClose,
  IconHeart,
  IconMenu,
  IconSearch,
  IconSpark,
  IconUser,
} from "@/components/ui/icons";
import { cn } from "@/utils/cn";
import { BRAND } from "@/lib/brand";
import campaignLoafer from "@/assets/campaign-loafer.jpg";
import campaignSneaker from "@/assets/campaign-sneaker.jpg";
import atelierImg from "@/assets/atelier.jpg";

interface NavPanel {
  id: string;
  label: string;
  href?: string;
  to?: string;
  columns?: { title: string; links: { label: string; to: string; note?: string }[] }[];
  image?: { src: string; label: string; to: string };
}

const NAV: NavPanel[] = [
  { id: "new", label: "New Arrivals", to: "/shop?sort=newest" },
  {
    id: "women",
    label: "Women",
    columns: [
      {
        title: "Categories",
        links: CATEGORIES.filter((c) => c.women).map((c) => ({
          label: c.label,
          to: `/shop?gender=women&cat=${c.id}`,
        })),
      },
      {
        title: "Stories",
        links: [
          { label: "The Quiet Edit", to: "/collection/the-quiet-edit" },
          { label: "The Velvet Chapter", to: "/collection/the-velvet-chapter" },
          { label: "The Loafer — signature", to: "/collection/the-loafer" },
          { label: "All women's pieces", to: "/shop?gender=women" },
        ],
      },
    ],
    image: { src: campaignLoafer, label: "The Vittoria Loafer", to: "/product/vittoria-penny-loafer" },
  },
  {
    id: "men",
    label: "Men",
    columns: [
      {
        title: "Categories",
        links: CATEGORIES.filter((c) => c.men).map((c) => ({
          label: c.label,
          to: `/shop?gender=men&cat=${c.id}`,
        })),
      },
      {
        title: "Stories",
        links: [
          { label: "The Quiet Edit", to: "/collection/the-quiet-edit" },
          { label: "The Sneaker — signature", to: "/collection/the-sneaker" },
          { label: "Atelier One", to: "/collection/atelier-one" },
          { label: "All men's pieces", to: "/shop?gender=men" },
        ],
      },
    ],
    image: { src: campaignSneaker, label: "The Marcher Sneaker", to: "/product/marcher-court-sneaker" },
  },
  {
    id: "collections",
    label: "Collections",
    columns: [
      {
        title: "Signatures",
        links: [
          { label: "The Loafer", note: "Signature", to: "/collection/the-loafer" },
          { label: "The Sneaker", note: "Signature", to: "/collection/the-sneaker" },
          { label: "Atelier One", note: "Limited", to: "/collection/atelier-one" },
        ],
      },
      {
        title: "Seasons & edits",
        links: [
          { label: "The Quiet Edit", note: "AW 2025", to: "/collection/the-quiet-edit" },
          { label: "The Velvet Chapter", note: "Evening", to: "/collection/the-velvet-chapter" },
          { label: "Essentials", note: "Everyday", to: "/collection/essentials" },
          { label: "All collections", to: "/collections" },
        ],
      },
      {
        title: "House",
        links: [
          { label: "New arrivals", to: "/shop?sort=newest" },
          { label: "All pieces", to: "/shop" },
          { label: "Made to order", to: "/product/sarto-made-to-order-loafer" },
          { label: "The Journal", to: "/journal" },
        ],
      },
    ],
    image: { src: atelierImg, label: "Atelier One — limited", to: "/collection/atelier-one" },
  },
  { id: "journal", label: "Journal", to: "/journal" },
];

export function Header() {
  const { bagCount, wishlistCount, setOverlay, overlays } = useShop();
  const { authenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [journalStories, setJournalStories] = useState<EditorialStory[]>([]);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    apiFetchStories().then((stories) => { if (mounted) setJournalStories(stories); }).catch((error) => {
      console.error("[MOVA] Header journal links could not be loaded:", error);
      if (mounted) setJournalStories([]);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setActive(null);
  }, [location.pathname, location.search]);

  /* lock body scroll while an overlay is open */
  useEffect(() => {
    const anyOpen = Object.values(overlays).some(Boolean);
    document.body.style.overflow = anyOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [overlays]);

  const onHome = location.pathname === "/";

  const panel = useMemo(() => NAV.find((n) => n.id === active), [active]);

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {/* Announcement */}
      <div
        className={cn(
          "overflow-hidden bg-espresso text-ivory transition-all duration-500",
          scrolled ? "max-h-0" : "max-h-9"
        )}
      >
        <p className="flex items-center justify-center gap-6 px-4 py-2 text-[10px] uppercase tracking-[0.26em] text-ivory/85">
          <span className="hidden sm:inline">Complimentary delivery over €300</span>
          <span className="hidden md:inline">·</span>
          <span>30-day returns</span>
          <span className="hidden md:inline">·</span>
          <span className="hidden sm:inline">Hand-finished in Porto</span>
        </p>
      </div>

      {/* Main bar */}
      <div
        onMouseLeave={() => setActive(null)}
        className={cn(
          "transition-all duration-500",
          scrolled || active
            ? "border-b border-line bg-ivory/92 shadow-[0_1px_24px_rgba(62,50,41,0.05)] backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
        )}
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-5 md:px-10">
          {/* Left — desktop nav */}
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
            {NAV.map((n) => (
              <div key={n.id} className="relative">
                <button
                  onMouseEnter={() => setActive(n.id)}
                  onClick={() => n.to && navigate(n.to)}
                  className={cn(
                    "label-caps py-6 transition-colors duration-300",
                    active === n.id ? "text-bronze" : "text-espresso/80 hover:text-espresso"
                  )}
                  aria-expanded={active === n.id}
                >
                  {n.label}
                </button>
              </div>
            ))}
          </nav>

          {/* Mobile: menu button */}
          <div className="flex items-center lg:hidden">
            <button
              onClick={() => setOverlay("menuOpen", true)}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center text-espresso"
            >
              <IconMenu className="h-[19px] w-[19px]" />
            </button>
          </div>

          {/* Wordmark */}
          <Link
            to="/"
            aria-label={`${BRAND.name} — home`}
            className={cn(
              "serif justify-self-center px-4 py-5 text-[26px] font-semibold uppercase tracking-[0.42em] transition-colors duration-500",
              onHome && !scrolled && !active ? "text-ivory" : "text-espresso"
            )}
            style={{ textShadow: onHome && !scrolled && !active ? "0 1px 24px rgba(30,24,18,0.35)" : "none" }}
          >
            {BRAND.logoUrl ? <img src={BRAND.logoUrl} alt={BRAND.name} className="max-h-8 max-w-[170px] object-contain" /> : BRAND.name}
          </Link>

          {/* Right — actions */}
          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <button
              onClick={() => setOverlay("curatorOpen", true)}
              className={cn(
                "label-caps mr-1 hidden items-center gap-2 px-2 py-2 transition-colors duration-300 xl:flex",
                onHome && !scrolled && !active ? "text-ivory/90 hover:text-ivory" : "text-espresso/75 hover:text-espresso"
              )}
            >
              <IconSpark className="h-3.5 w-3.5" />
              The Curator
            </button>
            <HeaderIcon
              label="Search"
              onClick={() => setOverlay("searchOpen", true)}
              light={onHome && !scrolled && !active}
            >
              <IconSearch className="h-[17px] w-[17px]" />
            </HeaderIcon>
            <HeaderIcon label="Wishlist" to="/wishlist" light={onHome && !scrolled && !active} badge={wishlistCount}>
              <IconHeart className="h-[17px] w-[17px]" />
            </HeaderIcon>
            <HeaderIcon label="Account" to="/account" light={onHome && !scrolled && !active} dot={authenticated}>
              <IconUser className="h-[17px] w-[17px]" />
            </HeaderIcon>
            <HeaderIcon
              label="Shopping bag"
              onClick={() => setOverlay("bagOpen", true)}
              light={onHome && !scrolled && !active}
              badge={bagCount}
            >
              <IconBag className="h-[17px] w-[17px]" />
            </HeaderIcon>
          </div>
        </div>

        {/* Mega panel */}
        <AnimatePresence>
          {panel && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.22, 0.61, 0.36, 1] }}
              className="absolute inset-x-0 top-full hidden border-b border-line bg-ivory/97 shadow-[0_24px_60px_rgba(62,50,41,0.08)] backdrop-blur-md lg:block"
            >
              {panel.columns ? (
                <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_1fr_1.4fr] gap-14 px-10 py-12">
                  {panel.columns.map((col) => (
                    <div key={col.title}>
                      <p className="label-caps text-espresso/45">{col.title}</p>
                      <ul className="mt-6 space-y-3.5">
                        {col.links.map((l) => (
                          <li key={l.label}>
                            <Link
                              to={l.to}
                              className="group/l flex items-baseline gap-3 text-[14.5px] font-light text-espresso/85 transition-colors hover:text-bronze"
                            >
                              {l.label}
                              {l.note && (
                                <span className="serif text-[12.5px] italic text-espresso/40">{l.note}</span>
                              )}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <div className="relative">
                    <Link to={panel.image!.to} className="group relative block h-full min-h-[240px] overflow-hidden">
                      <SmartImage
                        src={panel.image!.src}
                        alt={panel.image!.label}
                        className="h-full w-full"
                        imgClassName="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent" />
                      <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-ivory">
                        <span className="serif text-lg italic">{panel.image!.label}</span>
                        <IconArrowUpRight className="h-4 w-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      </div>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mx-auto flex max-w-[1440px] gap-10 px-10 py-8">
                  <p className="label-caps pt-1 text-espresso/45">The Journal</p>
                  <ul className="flex flex-1 flex-wrap gap-x-14 gap-y-3">
                    {journalStories.map((s) => (
                      <li key={s.id}>
                        <Link to={`/journal/${s.slug}`} className="text-[14.5px] font-light text-espresso/85 transition-colors hover:text-bronze">
                          {s.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link to="/journal" className="label-caps text-bronze">View all</Link>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <MobileMenu />
    </header>
  );
}

function HeaderIcon({
  children,
  label,
  onClick,
  to,
  badge,
  light,
  dot,
}: {
  children: React.ReactNode;
  label: string;
  onClick?: () => void;
  to?: string;
  badge?: number;
  light?: boolean;
  dot?: boolean;
}) {
  const cls = cn(
    "relative flex h-10 w-10 items-center justify-center transition-colors duration-300",
    light ? "text-ivory hover:text-cream" : "text-espresso/80 hover:text-espresso"
  );
  const inner = (
    <>
      {children}
      {dot && (
        <span className="absolute bottom-1 right-1 h-[5px] w-[5px] rounded-full bg-bronze" aria-hidden="true" />
      )}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-bronze px-1 text-[9px] font-medium text-ivory">
          {badge}
        </span>
      )}
    </>
  );
  return to ? (
    <Link to={to} aria-label={label} className={cls}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} aria-label={label} className={cls}>
      {inner}
    </button>
  );
}

/* ————— Mobile menu ————— */

function MobileMenu() {
  const { overlays, setOverlay, bagCount, wishlistCount } = useShop();
  const { user, signOut } = useAuth();
  const [openSection, setOpenSection] = useState<string | null>("women");
  const navigate = useNavigate();

  useEffect(() => {
    if (overlays.menuOpen) setOpenSection("women");
  }, [overlays.menuOpen]);

  const go = (to: string) => {
    setOverlay("menuOpen", false);
    navigate(to);
  };

  return (
    <AnimatePresence>
      {overlays.menuOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-50 flex flex-col bg-ivory lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="serif text-[22px] font-semibold uppercase tracking-[0.4em] text-espresso">
              MOVA
            </span>
            <button
              onClick={() => setOverlay("menuOpen", false)}
              aria-label="Close menu"
              className="flex h-10 w-10 items-center justify-center text-espresso"
            >
              <IconClose className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-10 pt-8">
            <nav className="space-y-1" aria-label="Mobile">
              {user ? (
                <div className="flex items-center justify-between border-b border-line pb-5">
                  <div>
                    <p className="label-caps text-espresso/45">Signed in as</p>
                    <p className="serif mt-1 text-lg text-espresso">
                      {user.firstName} {user.lastName}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      signOut();
                      setOverlay("menuOpen", false);
                      navigate("/");
                    }}
                    className="label-caps text-espresso/55 underline decoration-linedark underline-offset-4"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setOverlay("menuOpen", false)}
                  className="flex items-center justify-between border-b border-line pb-5"
                >
                  <span className="serif text-3xl font-medium text-espresso">Sign in</span>
                  <span className="label-caps text-bronze">Create account</span>
                </Link>
              )}
              {[
                { label: "New arrivals", to: "/shop?sort=newest" },
                { label: "Collections", to: "/collections" },
                { label: "The Curator", action: () => setOverlay("curatorOpen", true) },
                { label: "Journal", to: "/journal" },
              ].map((l, i) => (
                <motion.button
                  key={l.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 * i, duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
                  onClick={() =>
                    l.action ? (setOverlay("menuOpen", false), l.action()) : go(l.to!)
                  }
                  className="block w-full py-3 text-left"
                >
                  <span className="serif text-3xl font-medium text-espresso">{l.label}</span>
                </motion.button>
              ))}

              <div className="mt-8 space-y-3 border-t border-line pt-6">
                {["women", "men"].map((g, gi) => (
                  <motion.div
                    key={g}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + 0.05 * gi, duration: 0.5 }}
                  >
                    <button
                      onClick={() => setOpenSection(openSection === g ? null : g)}
                      className="flex w-full items-center justify-between py-2.5"
                      aria-expanded={openSection === g}
                    >
                      <span className="label-luxe text-espresso/70">{g}</span>
                      <IconChevron
                        className={cn(
                          "h-4 w-4 text-espresso/50 transition-transform duration-300",
                          openSection === g && "rotate-180"
                        )}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {openSection === g && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-2 gap-x-6 gap-y-2 pb-4 pt-2">
                            {CATEGORIES.filter((c) => c[g as "women" | "men"]).map((c) => (
                              <button
                                key={c.id}
                                onClick={() => go(`/shop?gender=${g}&cat=${c.id}`)}
                                className="py-1.5 text-left text-[14px] font-light text-espresso/75"
                              >
                                {c.label}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </div>
            </nav>
          </div>

          <div className="border-t border-line px-6 py-5">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <button onClick={() => { setOverlay("menuOpen", false); setOverlay("searchOpen", true); }} aria-label="Search" className="label-caps flex items-center gap-2 px-2 py-2 text-espresso/75">
                  <IconSearch className="h-4 w-4" /> Search
                </button>
                <button onClick={() => go("/wishlist")} aria-label="Wishlist" className="label-caps relative flex items-center gap-2 px-2 py-2 text-espresso/75">
                  <IconHeart className="h-4 w-4" /> Wishlist
                  {wishlistCount > 0 && <span className="text-[10px] text-bronze">{wishlistCount}</span>}
                </button>
                <button onClick={() => go("/account")} aria-label="Account" className="label-caps flex items-center gap-2 px-2 py-2 text-espresso/75">
                  <IconUser className="h-4 w-4" /> Account
                </button>
              </div>
              <button
                onClick={() => { setOverlay("menuOpen", false); setOverlay("bagOpen", true); }}
                className="label-caps flex items-center gap-2 bg-espresso px-5 py-3 text-ivory"
              >
                <IconBag className="h-4 w-4" /> Bag {bagCount > 0 && `(${bagCount})`}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
