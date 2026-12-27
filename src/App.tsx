import { useEffect } from "react";
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { ShopProvider } from "@/store/ShopContext";
import { AuthProvider } from "@/store/AuthContext";
import { AdminProvider, RequireAdmin } from "@/store/AdminContext";
import { DeveloperProvider, RequireDeveloper } from "@/store/DeveloperContext";
import { startPublicCatalogSubscription, useCatalogStore } from "@/store/catalogStore";
import { BRAND } from "@/lib/brand";
import { MaintenanceAccess } from "@/pages/maintenance/MaintenanceAccess";
import { MaintenanceDashboard } from "@/pages/maintenance/MaintenanceDashboard";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BagDrawer } from "@/components/layout/BagDrawer";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { Toasts } from "@/components/layout/Toasts";
import { CuratorPanel } from "@/components/curator/CuratorPanel";
import { Home } from "@/pages/Home";
import { Shop } from "@/pages/Shop";
import { ProductDetail } from "@/pages/ProductDetail";
import { Wishlist } from "@/pages/Wishlist";
import { BagPage } from "@/pages/BagPage";
import { Checkout } from "@/pages/Checkout";
import { Account } from "@/pages/Account";
import { AuthPage } from "@/pages/AuthPage";
import { OrderTracking } from "@/pages/OrderTracking";
import { Journal } from "@/pages/Journal";
import { JournalStory } from "@/pages/JournalStory";
import { CollectionsIndex } from "@/pages/CollectionsIndex";
import { SearchPage } from "@/pages/SearchPage";
import { NotFound } from "@/pages/NotFound";
import { DeliveryReturns } from "@/pages/DeliveryReturns";
import { AdminLogin } from "@/pages/admin/AdminLogin";
import { AdminShell } from "@/pages/admin/AdminShell";
import { Dashboard } from "@/pages/admin/Dashboard";
import { ProductList } from "@/pages/admin/ProductList";
import { ProductForm } from "@/pages/admin/ProductForm";
import { ProductPreview } from "@/pages/admin/ProductPreview";
import { AdminOrders } from "@/pages/admin/AdminOrders";
import { AdminReturns } from "@/pages/admin/AdminReturns";
import { CategoriesPage } from "@/pages/admin/CategoriesPage";
import { CollectionsPage } from "@/pages/admin/CollectionsPage";
import { SettingsPage } from "@/pages/admin/SettingsPage";

function BrandMetadata() {
  useEffect(() => {
    document.title = `${BRAND.name} — Luxury Footwear House`;
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute("content", `${BRAND.name} — ${BRAND.tagline}. Discover the house collection.`);
    if (BRAND.logoUrl) {
      const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (icon) icon.href = BRAND.logoUrl;
    }
  }, []);
  return null;
}

function CatalogBootstrap() {
  useEffect(() => startPublicCatalogSubscription(), []);
  return null;
}

function CatalogStatusNotice() {
  const status = useCatalogStore((state) => state.catalogStatus);
  const error = useCatalogStore((state) => state.catalogError);
  if (status === "ready") return null;
  return (
    <div className={status === "error" ? "border-b border-amber-700/20 bg-amber-50 px-5 py-3 text-center text-[12px] text-amber-950" : "border-b border-line bg-parchment px-5 py-3 text-center text-[12px] text-espresso/60"} role="status">
      {status === "loading" ? "Connecting to the live MOVA catalogue…" : (
        <span>
          The live catalogue could not be reached{error ? `: ${error}` : "."}{" "}
          <button type="button" onClick={() => startPublicCatalogSubscription()} className="underline underline-offset-4">Try again</button>
        </span>
      )}
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

/* ————— Customer storefront (approved Option B, untouched) ————— */

function CustomerRoutes() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <CatalogStatusNotice />
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
          className="flex-1"
        >
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/collections" element={<CollectionsIndex />} />
            <Route path="/collection/:slug" element={<Shop />} />
            <Route path="/product/:slug" element={<ProductDetail />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/bag" element={<BagPage />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/delivery-returns" element={<DeliveryReturns />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
            <Route path="/account" element={<Account />} />
            <Route path="/account/orders/:orderId" element={<OrderTracking />} />
            <Route path="/account/:section" element={<Account />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/journal/:slug" element={<JournalStory />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <BagDrawer />
      <SearchOverlay />
      <CuratorPanel />
    </div>
  );
}

/* ————— Atelier administration (private, separate chrome) ————— */


function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<AdminLogin />} />
      <Route
        element={
          <RequireAdmin>
            <AdminShell />
          </RequireAdmin>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="products" element={<ProductList />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id/edit" element={<ProductForm />} />
        <Route path="products/:id/preview" element={<ProductPreview />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:id" element={<AdminOrders />} />
        <Route path="returns" element={<AdminReturns />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="collections" element={<CollectionsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ShopProvider>
        <CatalogBootstrap />
        <AuthProvider>
          <DeveloperProvider>
            <AdminProvider>
              <HashRouter>
                <BrandMetadata />
                <ScrollToTop />
                <Routes>
                  <Route path="/admin/*" element={<AdminRoutes />} />
                  <Route path="/maintenance/access" element={<MaintenanceAccess />} />
                  <Route
                    path="/maintenance"
                    element={
                      <RequireDeveloper>
                        <MaintenanceDashboard />
                      </RequireDeveloper>
                    }
                  />
                  <Route path="/*" element={<CustomerRoutes />} />
                </Routes>
                <Toasts />
              </HashRouter>
            </AdminProvider>
          </DeveloperProvider>
        </AuthProvider>
      </ShopProvider>
    </MotionConfig>
  );
}
