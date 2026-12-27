import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useAdmin } from "@/store/AdminContext";
import { hydrateAdminCatalogFromFirestore, useCatalogStore } from "@/store/catalogStore";
import { isFirebaseConfigured } from "@/lib/firebase";
import {
  IconClose,
  IconGear,
  IconGrid,
  IconLayers,
  IconMenu,
  IconPackage,
  IconSignOut,
  IconSpark,
  IconStore,
  IconTag,
} from "@/components/ui/icons";
import { cn } from "@/utils/cn";
import { BRAND } from "@/lib/brand";

/* ————————————————————————————————————————————————
   MOVA Atelier · administration shell
   A private workspace in the house's design language —
   quiet, editorial, utilitarian where it needs to be.
   ———————————————————————————————————————————————— */

const NAV = [
  { to: "/admin", label: "Dashboard", icon: IconSpark, end: true },
  { to: "/admin/products", label: "Products", icon: IconGrid, end: false },
  { to: "/admin/orders", label: "Orders", icon: IconPackage, end: false },
  { to: "/admin/returns", label: "Returns", icon: IconPackage, end: false },
  { to: "/admin/categories", label: "Categories", icon: IconTag, end: false },
  { to: "/admin/collections", label: "Collections", icon: IconLayers, end: false },
  { to: "/admin/settings", label: "Settings", icon: IconGear, end: false },
];

export function AdminShell() {
  const { admin, signOut } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    void hydrateAdminCatalogFromFirestore().catch((error) => {
      console.error("[MOVA] Admin catalogue could not be loaded:", error);
    });
  }, []);
  const publishedCount = useCatalogStore(
    (s) => s.products.filter((p) => p.status === "published").length
  );
  const orderCount = useCatalogStore((s) => s.orders.length);

  const section = NAV.find((n) =>
    n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)
  );

  const signOutAndLeave = () => {
    signOut();
    navigate("/admin/login", { replace: true });
  };

  const navLinks = (
    <nav className="flex flex-col gap-1" aria-label="Atelier sections">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => setNavOpen(false)}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3.5 px-4 py-3 text-[11.5px] uppercase tracking-[0.18em] transition-colors duration-300",
              isActive
                ? "bg-ivory/10 text-ivory"
                : "text-ivory/55 hover:bg-ivory/5 hover:text-ivory/85"
            )
          }
        >
          <item.icon className="h-4 w-4" />
          {item.label}
          {item.to === "/admin/products" && (
            <span className="ml-auto text-[10px] tracking-normal text-ivory/40">
              {publishedCount}
            </span>
          )}
          {item.to === "/admin/orders" && (
            <span className="ml-auto text-[10px] tracking-normal text-ivory/40">
              {orderCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-espresso/10 bg-bark text-ivory lg:flex">
        <div className="border-b border-ivory/10 px-6 py-7">
          <p className="serif text-xl font-semibold uppercase tracking-[0.38em]">{BRAND.logoUrl ? <img src={BRAND.logoUrl} alt={BRAND.name} className="max-h-7 max-w-[150px] object-contain" /> : BRAND.name}</p>
          <p className="label-caps mt-1.5 text-ivory/45">Atelier administration</p>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-6">{navLinks}</div>
        <div className="border-t border-ivory/10 p-4">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 text-[11px] uppercase tracking-[0.18em] text-ivory/60 transition-colors hover:text-ivory"
          >
            <IconStore className="h-4 w-4" /> Open storefront
          </Link>
          <div className="mt-2 flex items-center justify-between px-3">
            <p className="truncate text-[11px] font-light text-ivory/45">{admin?.email}</p>
            <button
              onClick={signOutAndLeave}
              aria-label="Sign out of the atelier"
              className="flex h-8 w-8 items-center justify-center text-ivory/55 transition-colors hover:text-ivory"
            >
              <IconSignOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-line bg-ivory/95 px-4 py-4 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setNavOpen(true)}
              aria-label="Open atelier menu"
              className="flex h-9 w-9 items-center justify-center text-espresso lg:hidden"
            >
              <IconMenu className="h-[18px] w-[18px]" />
            </button>
            <div>
              <p className="label-caps text-espresso/45">{BRAND.name} Atelier</p>
              <p className="serif text-lg font-medium leading-tight text-espresso">
                {section?.label ?? "Administration"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="label-caps hidden items-center gap-2 border border-linedark px-4 py-2.5 text-espresso transition-colors hover:border-espresso sm:flex"
            >
              <IconStore className="h-3.5 w-3.5" /> Storefront
            </Link>
            <button
              onClick={signOutAndLeave}
              aria-label="Sign out"
              className="flex h-9 w-9 items-center justify-center text-espresso/60 transition-colors hover:text-espresso"
            >
              <IconSignOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Page */}
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: [0.22, 0.61, 0.36, 1] }}
            className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 md:px-8 md:py-10"
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>
      </div>

      {/* Mobile nav */}
      <AnimatePresence>
        {navOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px] lg:hidden"
              onClick={() => setNavOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
              className="fixed bottom-0 left-0 top-0 z-50 flex w-72 flex-col bg-bark text-ivory lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Atelier menu"
            >
              <div className="flex items-center justify-between border-b border-ivory/10 px-5 py-5">
                <div>
                  <p className="serif text-lg font-semibold uppercase tracking-[0.38em]">{BRAND.logoUrl ? <img src={BRAND.logoUrl} alt={BRAND.name} className="max-h-6 max-w-[140px] object-contain" /> : BRAND.name}</p>
                  <p className="label-caps mt-1 text-ivory/45">Atelier administration</p>
                </div>
                <button
                  onClick={() => setNavOpen(false)}
                  aria-label="Close menu"
                  className="flex h-9 w-9 items-center justify-center text-ivory/70"
                >
                  <IconClose className="h-4.5 w-4.5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-5">{navLinks}</div>
              <div className="border-t border-ivory/10 p-4">
                <p className="truncate px-3 text-[11px] font-light text-ivory/45">{admin?.email}</p>
                <button
                  onClick={signOutAndLeave}
                  className="mt-2 flex w-full items-center gap-3 px-3 py-2.5 text-[11px] uppercase tracking-[0.18em] text-ivory/60 transition-colors hover:text-ivory"
                >
                  <IconSignOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
