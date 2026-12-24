import { create } from "zustand";
import type { Collection, Product } from "@/lib/types";
import type {
  AdminCategory,
  AdminOrder,
  AdminOrderStatus,
  AdminProduct,
  AtelierSettings,
  PublishStatus,
} from "@/lib/types/admin";
import { DEFAULT_ATELIER_SETTINGS } from "@/lib/types/admin";
import { CATEGORIES } from "@/lib/data/catalog";
import { isFirebaseConfigured } from "@/lib/firebase";
import { readActiveCategories, readPublishedCollections, readPublishedProducts, subscribePublicCatalog, withInventoryAvailability } from "@/lib/services/firestoreCatalog";
import {
  deleteAdminCategory,
  deleteAdminCollection,
  deleteAdminProduct,
  loadAdminCatalogFromFirestore,
  loadAdminOrdersViaApi,
  saveAdminCategory,
  saveAdminCollection,
  saveAdminProduct,
  saveAdminSettings,
  updateAdminOrderStatusViaApi,
  updateAdminOrderPaymentViaApi,
} from "@/lib/services/firebaseAdminCatalog";

/* ————————————————————————————————————————————————
   MOVA Atelier · shared catalogue store
   The single source of truth for products, collections,
   categories, atelier orders and settings during Phase 1.
   The customer experience reads from this store through
   the helpers in lib/data/products.ts & collections.ts.

   Authenticated atelier changes persist to Firestore.
   Local storage remains a development fallback only.
   ———————————————————————————————————————————————— */

const STORAGE_KEY = "mova-catalog-v1";
const VERSION = 1;

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&dpr=2&w=420`;

/* ——— Seed admin orders (inline to avoid circular imports) ——— */

const SEED_ORDERS: AdminOrder[] = [
  {
    id: "o10",
    number: "MV-2611-0701",
    placedAt: "2025-11-15T09:42:00Z",
    customer: { name: "Elisa Varela", email: "elisa.varela@mail.com" },
    items: [
      { productId: "p25", name: "Atelier 01", colorName: "Bone calf · hand-patinated", size: "40", qty: 1, price: 620, image: px(7670023) },
    ],
    subtotal: 620,
    shipping: 0,
    total: 620,
    payment: "paid",
    status: "confirmed",
    address: "Rua da Boavista 214, 4050-104 Porto, Portugal",
    deliveryEstimate: "Within 4 working days",
  },
  {
    id: "o9",
    number: "MV-2611-0638",
    placedAt: "2025-11-14T14:15:00Z",
    customer: { name: "Sofia Almeida", email: "sofia.almeida@mail.com" },
    items: [
      { productId: "p01", name: "Vittoria Penny Loafer", colorName: "Camel suede", size: "38", qty: 1, price: 395, image: px(29258015) },
    ],
    subtotal: 395,
    shipping: 0,
    total: 395,
    payment: "paid",
    status: "processing",
    address: "Rua do Almada 78, 4050-031 Porto, Portugal",
    deliveryEstimate: "20 – 22 November",
  },
  {
    id: "o8",
    number: "MV-2611-0589",
    placedAt: "2025-11-12T11:03:00Z",
    customer: { name: "Julien Moreau", email: "j.moreau@mail.fr" },
    items: [
      { productId: "p16", name: "Brescia Double Monk", colorName: "Noir box calf", size: "42", qty: 1, price: 490, image: px(6753683) },
    ],
    subtotal: 490,
    shipping: 0,
    total: 490,
    payment: "refunded",
    status: "cancelled",
    address: "12 Rue de Sévigné, 75004 Paris, France",
    deliveryEstimate: "Cancelled",
  },
  {
    id: "o7",
    number: "MV-2611-0521",
    placedAt: "2025-11-09T16:50:00Z",
    customer: { name: "Ana Duarte", email: "ana.duarte@mail.com" },
    items: [
      { productId: "p22", name: "Marcher Court Sneaker", colorName: "Ivory calf", size: "43", qty: 1, price: 340, image: px(3036875) },
      { productId: "p10", name: "Era Velvet Mule", colorName: "Wine velvet", size: "38", qty: 1, price: 350, image: px(9788739) },
    ],
    subtotal: 690,
    shipping: 0,
    total: 690,
    payment: "paid",
    status: "in-preparation",
    address: "Av. da República 112, 4050-243 Porto, Portugal",
    deliveryEstimate: "18 – 20 November",
  },
  {
    id: "o6",
    number: "MV-2611-0477",
    placedAt: "2025-11-06T10:12:00Z",
    customer: { name: "Henrik Lindqvist", email: "h.lindqvist@mail.se" },
    items: [
      { productId: "p19", name: "Alpina Chelsea Boot", colorName: "Espresso calf", size: "44", qty: 1, price: 550, image: px(6316211) },
    ],
    subtotal: 550,
    shipping: 0,
    total: 550,
    payment: "paid",
    status: "shipped",
    address: "Birger Jarlsgatan 24, 114 34 Stockholm, Sweden",
    deliveryEstimate: "16 – 17 November",
  },
  {
    id: "o5",
    number: "MV-2611-0391",
    placedAt: "2025-11-03T18:40:00Z",
    customer: { name: "Marco Benedetti", email: "m.benedetti@mail.it" },
    items: [
      { productId: "p24", name: "Corte Penny Loafer", colorName: "Cognac box calf", size: "42", qty: 1, price: 430, image: px(34871894) },
      { productId: "p02", name: "Estrada Driving Loafer", colorName: "Tabac nubuck", size: "42", qty: 1, price: 390, image: px(25381178) },
    ],
    subtotal: 820,
    shipping: 0,
    total: 820,
    payment: "paid",
    status: "out-for-delivery",
    address: "Via Brera 9, 20121 Milano, Italy",
    deliveryEstimate: "Today, before 18:00",
  },
  {
    id: "o4",
    number: "MV-2611-0310",
    placedAt: "2025-10-28T09:24:00Z",
    customer: { name: "Elisa Varela", email: "elisa.varela@mail.com" },
    items: [
      { productId: "p14", name: "Verona Ankle Boot", colorName: "Espresso calf", size: "39", qty: 1, price: 520, image: px(35654965) },
    ],
    subtotal: 520,
    shipping: 0,
    total: 520,
    payment: "paid",
    status: "delivered",
    address: "Rua da Boavista 214, 4050-104 Porto, Portugal",
    deliveryEstimate: "Delivered 31 October",
  },
];

/* ——— Seed derivation ——— */

const seedInventory = (p: Product): Record<string, number> =>
  p.sizes.reduce<Record<string, number>>((acc, s, idx) => {
    acc[s] = (idx + p.id.length) % 4 === 0 ? 0 : ((idx * 3 + p.id.length) % 7) + 1;
    return acc;
  }, {});

const toAdmin = (p: Product, i: number): AdminProduct => ({
  ...p,
  status: "published",
  sku: `MV-${p.id.toUpperCase()}`,
  inventory: seedInventory(p),
  bestseller: p.isSignature ?? false,
  lastUpdated: `2025-11-${String((i % 26) + 1).padStart(2, "0")}T09:12:00.000Z`,
});

export const slugify = (s: string): string =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "piece";

export const stockTotal = (p: AdminProduct): number =>
  Object.values(p.inventory).reduce((a, b) => a + b, 0);

export const stockState = (p: AdminProduct): "out" | "low" | "in" => {
  const t = stockTotal(p);
  if (t <= 0) return "out";
  if (t <= 3) return "low";
  return "in";
};

/* ——— Store ——— */

interface CatalogState {
  catalogStatus: "loading" | "ready" | "error";
  catalogError: string;
  products: AdminProduct[];
  collections: Collection[];
  categories: AdminCategory[];
  orders: AdminOrder[];
  removedIds: string[];
  settings: AtelierSettings;
  hydrateSeeds: (seeds: Product[]) => void;
  hydrateCollections: (seeds: Collection[]) => void;
  addProduct: (p: Product, extra: Partial<AdminProduct>) => Promise<void>;
  updateProduct: (id: string, patch: Partial<AdminProduct>) => Promise<void>;
  removeProduct: (id: string) => Promise<void>;
  duplicateProduct: (id: string) => Promise<string>;
  setProductStatus: (id: string, status: PublishStatus) => Promise<void>;
  addCategory: (c: AdminCategory) => Promise<void>;
  updateCategory: (id: string, patch: Partial<AdminCategory>) => Promise<void>;
  removeCategory: (id: string) => Promise<void>;
  addCollection: (c: Collection) => Promise<void>;
  updateCollection: (id: string, patch: Partial<Collection>) => Promise<void>;
  removeCollection: (id: string) => Promise<void>;
  refreshOrders: () => Promise<void>;
  updateOrderStatus: (id: string, status: AdminOrderStatus) => Promise<void>;
  updateOrderPayment: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<AtelierSettings>) => Promise<void>;
  resetDemoData: () => void;
}

let seedProductsCache: Product[] = [];
let seedCollectionsCache: Collection[] = [];

const loadPersisted = (): Partial<CatalogState> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.version === VERSION) return data as Partial<CatalogState>;
    }
  } catch {
    /* fresh state */
  }
  return {};
};

const seedCategories = (): AdminCategory[] =>
  CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    women: c.women,
    men: c.men,
    blurb: c.blurb,
    image: c.image,
  }));

export const useCatalogStore = create<CatalogState>()((set, get) => ({
  catalogStatus: isFirebaseConfigured ? "loading" : "ready",
  catalogError: "",
  products: [],
  collections: [],
  categories: seedCategories(),
  orders: isFirebaseConfigured ? [] : SEED_ORDERS,
  removedIds: [],
  settings: DEFAULT_ATELIER_SETTINGS,
  ...(isFirebaseConfigured ? {} : loadPersisted()),

  /* ——— hydration (merge — never overwrites atelier edits) ——— */

  hydrateSeeds: (seeds) => {
    if (isFirebaseConfigured) return;
    set((s) => {
      seedProductsCache = seeds;
      const have = new Set(s.products.map((p) => p.id));
      const add = seeds
        .filter((p) => !have.has(p.id) && !s.removedIds.includes(p.id))
        .map(toAdmin);
      return add.length ? { products: [...s.products, ...add] } : {};
    });
  },

  hydrateCollections: (seeds) => {
    if (isFirebaseConfigured) return;
    set((s) => {
      seedCollectionsCache = seeds;
      const have = new Set(s.collections.map((c) => c.id));
      const add = seeds.filter(
        (c) => !have.has(c.id) && !s.removedIds.includes(c.id)
      );
      return add.length ? { collections: [...s.collections, ...add] } : {};
    });
  },

  /* ——— products ——— */

  addProduct: async (p, extra) => {
    const product = { ...p, ...extra, status: extra.status ?? "draft", lastUpdated: new Date().toISOString() } as AdminProduct;
    if (isFirebaseConfigured) await saveAdminProduct(product);
    set((s) => ({ products: [product, ...s.products] }));
  },

  updateProduct: async (id, patch) => {
    const current = get().products.find((p) => p.id === id);
    if (!current) throw new Error("This product is no longer in the catalogue.");
    const product = { ...current, ...patch, lastUpdated: new Date().toISOString() };
    if (isFirebaseConfigured) await saveAdminProduct(product);
    set((s) => ({ products: s.products.map((p) => p.id === id ? product : p) }));
  },

  removeProduct: async (id) => {
    if (isFirebaseConfigured) await deleteAdminProduct(id);
    set((s) => ({
      products: s.products.filter((p) => p.id !== id),
      removedIds: [...s.removedIds, id],
    }));
  },

  duplicateProduct: async (id) => {
    const src = get().products.find((p) => p.id === id);
    if (!src) return "";
    const copyId = `p${Date.now()}`;
    let n = 2;
    let slug = `${src.slug}-copy`;
    while (get().products.some((p) => p.slug === slug)) slug = `${src.slug}-copy-${n++}`;
    const copy: AdminProduct = {
      ...src,
      id: copyId,
      slug,
      name: `${src.name} — Copy`,
      status: "draft",
      sku: `${src.sku}-${n}`,
      inventory: Object.fromEntries(src.sizes.map((size) => [size, 0])),
      availability: src.madeToOrder ? "made-to-order" : "out-of-stock",
      bestseller: false,
      isNew: false,
      isSignature: false,
      isLimited: false,
      lastUpdated: new Date().toISOString(),
    };
    if (isFirebaseConfigured) await saveAdminProduct(copy);
    set((s) => ({ products: [copy, ...s.products] }));
    return copyId;
  },

  setProductStatus: async (id, status) => {
    const current = get().products.find((p) => p.id === id);
    if (!current) throw new Error("This product is no longer in the catalogue.");
    const product = { ...current, status, lastUpdated: new Date().toISOString() };
    if (isFirebaseConfigured) await saveAdminProduct(product);
    set((s) => ({ products: s.products.map((p) => p.id === id ? product : p) }));
  },

  /* ——— categories ——— */

  addCategory: async (c) => {
    if (isFirebaseConfigured) await saveAdminCategory(c);
    set((s) => ({ categories: [...s.categories, c] }));
  },

  updateCategory: async (id, patch) => {
    const current = get().categories.find((c) => c.id === id);
    if (!current) throw new Error("This category is no longer available.");
    const category = { ...current, ...patch };
    if (isFirebaseConfigured) await saveAdminCategory(category);
    set((s) => ({ categories: s.categories.map((c) => c.id === id ? category : c) }));
  },

  removeCategory: async (id) => {
    if (isFirebaseConfigured) await deleteAdminCategory(id);
    set((s) => ({ categories: s.categories.filter((c) => c.id !== id) }));
  },

  /* ——— collections ——— */

  addCollection: async (c) => {
    if (isFirebaseConfigured) await saveAdminCollection(c);
    set((s) => ({ collections: [...s.collections, c] }));
  },

  updateCollection: async (id, patch) => {
    const current = get().collections.find((c) => c.id === id);
    if (!current) throw new Error("This collection is no longer available.");
    const item = { ...current, ...patch };
    if (isFirebaseConfigured) await saveAdminCollection(item);
    set((s) => ({ collections: s.collections.map((c) => c.id === id ? item : c) }));
  },

  removeCollection: async (id) => {
    if (isFirebaseConfigured) await deleteAdminCollection(id);
    set((s) => ({
      collections: s.collections.filter((c) => c.id !== id),
      removedIds: [...s.removedIds, id],
    }));
  },

  /* ——— orders & settings ——— */

  refreshOrders: async () => {
    if (!isFirebaseConfigured) return;
    const orders = await loadAdminOrdersViaApi();
    useCatalogStore.setState({ orders });
  },

  updateOrderStatus: async (id, status) => {
    if (isFirebaseConfigured) {
      const result = await updateAdminOrderStatusViaApi(id, status);
      set((state) => ({
        orders: state.orders.map((order) => order.id === id
          ? {
              ...order,
              status: result.status as AdminOrderStatus,
              payment: result.paymentStatus === "paid" ? "paid" : order.payment,
            }
          : order),
      }));
      return;
    }
    set((state) => ({ orders: state.orders.map((order) => (order.id === id ? { ...order, status } : order)) }));
  },

  updateOrderPayment: async (id) => {
    if (!isFirebaseConfigured) throw new Error("Cash collection can only be recorded through the secure commerce API.");
    const result = await updateAdminOrderPaymentViaApi(id);
    if (result.paymentStatus !== "paid") throw new Error("The server did not confirm cash collection.");
    set((state) => ({
      orders: state.orders.map((order) => order.id === id ? { ...order, payment: "paid" } : order),
    }));
  },

  updateSettings: async (patch) => {
    const settings = { ...get().settings, ...patch };
    if (isFirebaseConfigured) await saveAdminSettings(settings);
    set({ settings });
  },

  resetDemoData: () => {
    if (isFirebaseConfigured) return;
    set({
      products: seedProductsCache.map(toAdmin),
      collections: seedCollectionsCache,
      categories: seedCategories(),
      orders: SEED_ORDERS,
      removedIds: [],
      settings: DEFAULT_ATELIER_SETTINGS,
    });
  },
}));

/* ——— Manual persistence (mirrors the future database write) ——— */

let firstTick = true;
useCatalogStore.subscribe((state) => {
  if (isFirebaseConfigured) return;
  if (firstTick) {
    firstTick = false;
    return;
  }
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: VERSION,
        products: state.products,
        collections: state.collections,
        categories: state.categories,
        ...(isFirebaseConfigured ? {} : { orders: state.orders }),
        removedIds: state.removedIds,
        settings: state.settings,
      })
    );
  } catch {
    /* storage unavailable — in-memory only */
  }
});

export async function hydrateAdminCatalogFromFirestore(): Promise<void> {
  if (!isFirebaseConfigured) return;
  const snapshot = await loadAdminCatalogFromFirestore();
  let orders: AdminOrder[] = [];
  try {
    orders = await loadAdminOrdersViaApi();
  } catch (error) {
    console.warn("[MOVA] Live admin orders are unavailable until the commerce API is configured:", error);
  }
  useCatalogStore.setState({
    products: snapshot.products,
    collections: snapshot.collections,
    categories: snapshot.categories,
    orders,
    removedIds: [],
    settings: snapshot.settings,
  });
}


let stopPublicCatalog: (() => void) | null = null;

/** Starts a live, published-only Firestore subscription for storefront data. */
export function startPublicCatalogSubscription(): () => void {
  stopPublicCatalog?.();
  if (!isFirebaseConfigured) {
    useCatalogStore.setState({ catalogStatus: "ready", catalogError: "" });
    return () => undefined;
  }

  useCatalogStore.setState({ catalogStatus: "loading", catalogError: "" });
  const stop = subscribePublicCatalog(
    ({ products, collections, categories }) => {
      useCatalogStore.setState({
        products: products.map((product) => withInventoryAvailability(product)) as unknown as AdminProduct[],
        collections: collections as unknown as Collection[],
        categories: categories as unknown as AdminCategory[],
        catalogStatus: "ready",
        catalogError: "",
      });
    },
    (error) => {
      useCatalogStore.setState({
        catalogStatus: "error",
        catalogError: error.message || "The live catalogue could not be reached.",
      });
    },
  );
  stopPublicCatalog = stop;
  return () => {
    stop();
    if (stopPublicCatalog === stop) stopPublicCatalog = null;
  };
}

/** One-shot refresh retained for scripts and explicit retry flows. */
export async function hydratePublicCatalogFromFirestore(): Promise<void> {
  if (!isFirebaseConfigured) {
    useCatalogStore.setState({ catalogStatus: "ready", catalogError: "" });
    return;
  }
  useCatalogStore.setState({ catalogStatus: "loading", catalogError: "" });
  try {
    const [products, collections, categories] = await Promise.all([
      readPublishedProducts(),
      readPublishedCollections(),
      readActiveCategories(),
    ]);
    if (!products || !collections || !categories) {
      throw new Error("Firebase is configured, but the public catalogue connection is unavailable.");
    }
    useCatalogStore.setState({
      products: products.map((product) => withInventoryAvailability(product)) as unknown as AdminProduct[],
      collections: collections as unknown as Collection[],
      categories: categories as unknown as AdminCategory[],
      catalogStatus: "ready",
      catalogError: "",
    });
  } catch (error) {
    useCatalogStore.setState({
      catalogStatus: "error",
      catalogError: error instanceof Error ? error.message : "The live catalogue could not be loaded.",
    });
    throw error;
  }
}
