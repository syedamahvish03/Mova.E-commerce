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
import { readActiveCategories, readPublishedCollections, readPublishedProducts, withInventoryAvailability } from "@/lib/services/firestoreCatalog";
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
  products: AdminProduct[];
  collections: Collection[];
  categories: AdminCategory[];
  orders: AdminOrder[];
  removedIds: string[];
  settings: AtelierSettings;
  hydrateSeeds: (seeds: Product[]) => void;
  hydrateCollections: (seeds: Collection[]) => void;
  addProduct: (p: Product, extra: Partial<AdminProduct>) => void;
  updateProduct: (id: string, patch: Partial<AdminProduct>) => void;
  removeProduct: (id: string) => void;
  duplicateProduct: (id: string) => string;
  setProductStatus: (id: string, status: PublishStatus) => void;
  addCategory: (c: AdminCategory) => void;
  updateCategory: (id: string, patch: Partial<AdminCategory>) => void;
  removeCategory: (id: string) => void;
  addCollection: (c: Collection) => void;
  updateCollection: (id: string, patch: Partial<Collection>) => void;
  removeCollection: (id: string) => void;
  updateOrderStatus: (id: string, status: AdminOrderStatus) => Promise<void>;
  updateSettings: (patch: Partial<AtelierSettings>) => void;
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

  addProduct: (p, extra) => {
    const product = { ...p, ...extra, status: extra.status ?? "draft", lastUpdated: new Date().toISOString() } as AdminProduct;
    set((s) => ({ products: [product, ...s.products] }));
    if (isFirebaseConfigured) void saveAdminProduct(product).catch((error) => console.error("[MOVA] Product save failed", error));
  },

  updateProduct: (id, patch) => {
    const current = get().products.find((p) => p.id === id);
    if (!current) return;
    const product = { ...current, ...patch, lastUpdated: new Date().toISOString() };
    set((s) => ({ products: s.products.map((p) => p.id === id ? product : p) }));
    if (isFirebaseConfigured) void saveAdminProduct(product).catch((error) => console.error("[MOVA] Product update failed", error));
  },

  removeProduct: (id) => {
    set((s) => ({
      products: s.products.filter((p) => p.id !== id),
      removedIds: [...s.removedIds, id],
    }));
    if (isFirebaseConfigured) void deleteAdminProduct(id).catch((error) => console.error("[MOVA] Product deletion failed", error));
  },

  duplicateProduct: (id) => {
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
      bestseller: false,
      isNew: false,
      isSignature: false,
      isLimited: false,
      lastUpdated: new Date().toISOString(),
    };
    set((s) => ({ products: [copy, ...s.products] }));
    if (isFirebaseConfigured) void saveAdminProduct(copy).catch((error) => console.error("[MOVA] Product duplication failed", error));
    return copyId;
  },

  setProductStatus: (id, status) => {
    const current = get().products.find((p) => p.id === id);
    if (!current) return;
    const product = { ...current, status, lastUpdated: new Date().toISOString() };
    set((s) => ({ products: s.products.map((p) => p.id === id ? product : p) }));
    if (isFirebaseConfigured) void saveAdminProduct(product).catch((error) => console.error("[MOVA] Product status update failed", error));
  },

  /* ——— categories ——— */

  addCategory: (c) => {
    set((s) => ({ categories: [...s.categories, c] }));
    if (isFirebaseConfigured) void saveAdminCategory(c).catch((error) => console.error("[MOVA] Category save failed", error));
  },

  updateCategory: (id, patch) => {
    const current = get().categories.find((c) => c.id === id);
    if (!current) return;
    const category = { ...current, ...patch };
    set((s) => ({ categories: s.categories.map((c) => c.id === id ? category : c) }));
    if (isFirebaseConfigured) void saveAdminCategory(category).catch((error) => console.error("[MOVA] Category update failed", error));
  },

  removeCategory: (id) => {
    set((s) => ({ categories: s.categories.filter((c) => c.id !== id) }));
    if (isFirebaseConfigured) void deleteAdminCategory(id).catch((error) => console.error("[MOVA] Category deletion failed", error));
  },

  /* ——— collections ——— */

  addCollection: (c) => {
    set((s) => ({ collections: [...s.collections, c] }));
    if (isFirebaseConfigured) void saveAdminCollection(c).catch((error) => console.error("[MOVA] Collection save failed", error));
  },

  updateCollection: (id, patch) => {
    const current = get().collections.find((c) => c.id === id);
    if (!current) return;
    const item = { ...current, ...patch };
    set((s) => ({ collections: s.collections.map((c) => c.id === id ? item : c) }));
    if (isFirebaseConfigured) void saveAdminCollection(item).catch((error) => console.error("[MOVA] Collection update failed", error));
  },

  removeCollection: (id) => {
    set((s) => ({
      collections: s.collections.filter((c) => c.id !== id),
      removedIds: [...s.removedIds, id],
    }));
    if (isFirebaseConfigured) void deleteAdminCollection(id).catch((error) => console.error("[MOVA] Collection deletion failed", error));
  },

  /* ——— orders & settings ——— */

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

  updateSettings: (patch) => {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    if (isFirebaseConfigured) void saveAdminSettings(settings).catch((error) => console.error("[MOVA] Settings save failed", error));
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


/** Hydrates the public storefront catalogue from Firestore without exposing drafts. */
export async function hydratePublicCatalogFromFirestore(): Promise<void> {
  if (!isFirebaseConfigured) return;
  const [products, collections, categories] = await Promise.all([
    readPublishedProducts(),
    readPublishedCollections(),
    readActiveCategories(),
  ]);
  if (!products || !collections || !categories) return;
  useCatalogStore.setState({
    products: products.map((product) => withInventoryAvailability(product)) as unknown as AdminProduct[],
    collections: collections as unknown as Collection[],
    categories: categories as unknown as AdminCategory[],
  });
}
