import type {
  AuthUser,
  BagItem,
  Collection,
  CuratorIntent,
  EditorialStory,
  Order,
  Product,
  ProductFilters,
  SearchResults,
  UserProfile,
} from "../types";
import { getLiveProducts, getProductById } from "../data/products";
import { getLiveCollections } from "../data/collections";
import { useCatalogStore } from "../../store/catalogStore";
import { EDITORIALS } from "../data/editorials";
import { MOCK_USER } from "../data/mockClient";
import {
  readPublishedCollections,
  readPublishedEditorials,
  readPublishedProducts,
  withInventoryAvailability,
} from "./firestoreCatalog";

/* ————————————————————————————————————————————————
   MOVA · service layer
   Every function here mirrors a future backend endpoint.
   Phase 2 swaps the bodies for `fetch` calls; components
   and pages remain untouched.
   ———————————————————————————————————————————————— */

const delay = (ms = 420) => new Promise((r) => setTimeout(r, ms));

/* ——— Catalogue ——— */

export const apiFetchProducts = async (): Promise<Product[]> => {
  const remote = await readPublishedProducts<Product>();
  if (remote !== null) {
    return remote.map(({ id, ...product }) => withInventoryAvailability({ ...product, id }) as Product);
  }
  await delay();
  return [...getLiveProducts()];
};

export const apiFetchProduct = async (
  slug: string
): Promise<Product | null> => {
  const products = await apiFetchProducts();
  return products.find((p) => p.slug === slug) ?? null;
};

export const apiFetchCollections = async (): Promise<Collection[]> => {
  const remote = await readPublishedCollections<Collection>();
  if (remote !== null) {
    return remote.map(({ id, ...item }) => ({ ...item, id }) as Collection);
  }
  await delay(320);
  return [...getLiveCollections()];
};

export const apiFetchCollection = async (
  slug: string
): Promise<Collection | null> => {
  const collections = await apiFetchCollections();
  return collections.find((item) => item.slug === slug) ?? null;
};

export const apiFetchStories = async (): Promise<EditorialStory[]> => {
  const remote = await readPublishedEditorials<EditorialStory>();
  if (remote !== null) {
    return remote.map(({ id, ...story }) => ({ ...story, id }) as EditorialStory);
  }
  await delay(320);
  return [...EDITORIALS];
};

export const apiFetchStory = async (
  slug: string
): Promise<EditorialStory | null> => {
  const stories = await apiFetchStories();
  return stories.find((item) => item.slug === slug) ?? null;
};

/* ——— Filtering & sorting (client-side for Phase 1; becomes query params later) ——— */

const inPrice = (p: Product, f: ProductFilters) =>
  p.price >= f.price[0] && p.price <= f.price[1];

const inAvailability = (p: Product, f: ProductFilters) => {
  if (f.availability.length === 0) return true;
  return f.availability.includes(p.availability);
};

const inColors = (p: Product, f: ProductFilters) => {
  if (f.colors.length === 0) return true;
  return p.colors.some((c) => f.colors.includes(c.id));
};

const inMaterials = (p: Product, f: ProductFilters) => {
  if (f.materials.length === 0) return true;
  return p.materials.some((m) => f.materials.includes(m));
};

const inOccasions = (p: Product, f: ProductFilters) => {
  if (f.occasions.length === 0) return true;
  return p.occasions.some((o) => f.occasions.includes(o));
};

const inSizes = (p: Product, f: ProductFilters) => {
  if (f.sizes.length === 0) return true;
  return p.sizes.some((s) => f.sizes.includes(s));
};

const inStyles = (p: Product, f: ProductFilters) => {
  if (f.styles.length === 0) return true;
  return p.style.some((s) => f.styles.includes(s));
};

export const filterProducts = (
  products: Product[],
  filters: ProductFilters
): Product[] =>
  products.filter(
    (p) =>
      (filters.categories.length === 0 ||
        filters.categories.includes(p.category)) &&
      (!filters.gender ||
        p.gender === filters.gender ||
        p.gender === "unisex") &&
      (!filters.inStockOnly || p.availability === "in-stock" || p.availability === "low-stock") &&
      inPrice(p, filters) &&
      inAvailability(p, filters) &&
      inColors(p, filters) &&
      inMaterials(p, filters) &&
      inOccasions(p, filters) &&
      inSizes(p, filters) &&
      inStyles(p, filters)
  );

export const sortProducts = (
  products: Product[],
  sort: string
): Product[] => {
  const list = [...products];
  switch (sort) {
    case "newest":
      return list.sort((a, b) => Number(b.isNew ?? false) - Number(a.isNew ?? false));
    case "price-asc":
      return list.sort((a, b) => a.price - b.price);
    case "price-desc":
      return list.sort((a, b) => b.price - a.price);
    case "name":
      return list.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return list;
  }
};

/* ——— Search (prepared for semantic search in Phase 2) ——— */

const OCCASION_WORDS: [RegExp, string][] = [
  [/dinner|evening|gala|cocktail|party|night/i, "evening"],
  [/formal|wedding|black.?tie|ceremony|dress/i, "formal"],
  [/work|office|meeting|client|present/i, "work"],
  [/travel|airport|holiday|trip|fly/i, "travel"],
  [/weekend|casual|relax|walk|errand/i, "weekend"],
  [/every.?day|daily|comfort|all.?day/i, "everyday"],
];

export const apiSearchCatalog = async (
  q: string,
  _signal?: AbortSignal
): Promise<SearchResults> => {
  const query = q.trim();
  if (!query) {
    return {
      products: [],
      collections: [],
      stories: [],
      categories: [],
    };
  }
  const lower = query.toLowerCase();

  /* Natural-language path: “something elegant for a formal dinner…” */
  const occasions = OCCASION_WORDS.filter(([re]) => re.test(query)).map(
    ([, o]) => o
  );
  const natural = occasions.length > 0;
  const [live, liveCollections, liveStories] = await Promise.all([
    apiFetchProducts(),
    apiFetchCollections(),
    apiFetchStories(),
  ]);

  let products = live.filter(
    (p) =>
      p.name.toLowerCase().includes(lower) ||
      p.subtitle.toLowerCase().includes(lower) ||
      p.category.includes(lower) ||
      p.materials.some((m) => m.toLowerCase().includes(lower)) ||
      p.style.some((s) => s.includes(lower)) ||
      p.description.toLowerCase().includes(lower)
  );

  if (natural) {
    const occasionMatched = live.filter((p) =>
      p.occasions.some((o) => occasions.includes(o))
    );
    products = [...products, ...occasionMatched].filter(
      (v, i, a) => a.indexOf(v) === i
    );
    /* honour “but not traditional / not sneakers” style exclusions */
    if (/not|without|no (more )?/i.test(query)) {
      if (/traditional|dress shoes|oxford/i.test(query)) {
        products = products.filter(
          (p) => p.category !== "formal" && p.category !== "loafers"
        );
      }
      if (/sneaker/i.test(query)) {
        products = products.filter((p) => p.category !== "sneakers");
      }
    }
  }

  const collections = liveCollections.filter(
    (c) =>
      c.name.toLowerCase().includes(lower) ||
      c.description.toLowerCase().includes(lower)
  );
  const stories = liveStories.filter(
    (s) =>
      s.title.toLowerCase().includes(lower) ||
      s.dek.toLowerCase().includes(lower) ||
      s.category.toLowerCase().includes(lower)
  );
  const catIds = useCatalogStore.getState().categories.map((c) => c.id);
  const categories = catIds.filter((c) => c.includes(lower) || lower.includes(c));

  return {
    products: products.slice(0, 12),
    collections,
    stories,
    categories,
    naturalQuery: natural,
  };
};

/* ——— The Curator · intent layer (mock intelligence; replaced by real model later) ——— */

export const apiCuratorRespond = async (
  message: string
): Promise<CuratorIntent> => {
  await delay(700);
  const m = message.toLowerCase();

  if (/formal|dinner|gala|black.?tie|ceremony|wedding/i.test(m)) {
    return {
      matched: true,
      reply:
        "For a formal evening, the choice depends on what you want the evening to say. If the occasion leans traditional, an evening heel with an asymmetric line — the Aurelia — reads elegant without echoing. If you would rather move differently, the Era mule in moss velvet carries the room more quietly. And if you truly want to avoid classic dress shoes, the Vittoria loafer in suede is the house's own answer to that exact question.",
      productIds: ["p04", "p10", "p01"],
      followUps: [
        "Something lower, I'll be standing a lot",
        "Add an evening bag or second pair",
        "What would you style with the mule?",
      ],
    };
  }
  if (/gift|present|for (my|him|her|someone)/i.test(m)) {
    return {
      matched: true,
      reply:
        "A gift should be certain without being safe. The Vittoria loafer is our most gifted piece — forgiving in fit, unforgettable in material. For someone harder to surprise, Atelier 01 is numbered, patinated by hand, and never repeated.",
      productIds: ["p01", "p25", "p16"],
      followUps: [
        "What does the recipient usually wear?",
        "Add gift wrapping and a card",
        "Show me more in their likely size",
      ],
    };
  }
  if (/travel|airport|city break|trip|holiday/i.test(m)) {
    return {
      matched: true,
      reply:
        "For movement through airports and old streets, comfort is the only luxury worth packing. The Marcher sneaker carries a dress-shoe cut with a sneaker's mercy; the Estrada driving loafer folds into a bag and walks a whole city. The Fiesole espadrille earns its place the moment the sun does.",
      productIds: ["p22", "p02", "p27"],
      followUps: [
        "I only want one pair that does everything",
        "Show me leather options",
        "What works in warm weather?",
      ],
    };
  }
  if (/work|office|meeting|client|interview|daily/i.test(m)) {
    return {
      matched: true,
      reply:
        "For days that begin early, the house leans on three pieces: the Corte loafer, which polishes beautifully and softens within a week; the Torino derbie, for rooms with more formality; and the Linea slip-on, for the commute between them.",
      productIds: ["p24", "p18", "p23"],
      followUps: [
        "Narrow it to loafers",
        "I prefer a heel",
        "Show me the most comfortable option",
      ],
    };
  }
  if (/comfort|all day|standing|feet hurt|walking/i.test(m)) {
    return {
      matched: true,
      reply:
        "Comfort here is built, not padded. The Onda flat has a gathered toe and a split sole that lets the foot roll naturally; the Riviera slide sits on a cork footbed moulded to the arch; the Marcher sneaker was lasted for twelve-hour days. All three leave the atelier with a cushioned leather insole as standard.",
      productIds: ["p08", "p12", "p22"],
      followUps: [
        "I need something closed-toe",
        "What do you recommend in boots?",
        "Compare these three",
      ],
    };
  }

  return {
    matched: false,
    reply:
      "I can take it from here, but I'll need a little more. Tell me the occasion — dinner, work, travel, a gift — or the feeling you're after, like “quiet but distinctive” or “soft and effortless”. I'll edit the house down to a few pieces and explain each choice.",
    productIds: [],
    followUps: [
      "A formal dinner, elegant but not traditional",
      "Something for everyday that never wears out",
      "A gift for someone who has everything",
    ],
  };
};

/* ——— Orders ——— */

export interface PlaceOrderInput {
  items: BagItem[];
  email: string;
  address: Order["address"];
  shippingMethod: string;
  shippingCost: number;
  promo?: string;
}

export const apiPlaceOrder = async (input: PlaceOrderInput): Promise<Order> => {
  await delay(900);
  const items = input.items.map((it) => {
    const p = getProductById(it.productId)!;
    const color = p.colors.find((c) => c.id === it.colorId);
    return {
      productId: p.id,
      name: p.name,
      colorName: color?.name ?? "",
      size: it.size,
      qty: it.qty,
      price: p.price,
      image: p.images[0],
    };
  });
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = input.promo === "MOVA10" ? Math.round(subtotal * 0.1) : 0;
  return {
    id: `o${Date.now()}`,
    number: `MV-${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }).replace("/", "")}-${Math.floor(
      1000 + Math.random() * 9000
    )}`,
    placedAt: new Date().toISOString(),
    status: "confirmed",
    items,
    subtotal,
    shipping: input.shippingCost,
    discount,
    total: subtotal + input.shippingCost - discount,
    address: input.address,
    deliveryEstimate: "Within 4 working days",
  };
};

/* ——— Promo codes ——— */

export const apiValidatePromo = async (
  code: string
): Promise<{ ok: boolean; message: string }> => {
  await delay(500);
  const c = code.trim().toUpperCase();
  if (c === "MOVA10")
    return { ok: true, message: "Applied — 10% off your order." };
  if (c === "WELCOME")
    return { ok: true, message: "Applied — complimentary express delivery." };
  return { ok: false, message: "This code isn't recognised. Check the spelling and try again." };
};

/* ——— Personalisation (mock for Phase 1) ——— */

export const apiForYou = async (
  profile: UserProfile,
  exclude: string[] = []
): Promise<Product[]> => {
  await delay(260);
  const { categories, colors, styles } = profile.preferences;
  const scored = getLiveProducts().filter((p) => !exclude.includes(p.id))
    .map((p) => {
      let score = 0;
      if (categories.includes(p.category)) score += 3;
      if (p.colors.some((c) => colors.includes(c.id))) score += 2;
      if (p.style.some((s) => styles.includes(s))) score += 2;
      if (p.gender === "women" || p.gender === "unisex") score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored.filter((s) => s.score > 0).map((s) => s.p).slice(0, 6);
};

export const apiBecauseYouViewed = async (
  recentIds: string[]
): Promise<Product[]> => {
  await delay(240);
  const recent = recentIds
    .map((id) => getProductById(id))
    .filter(Boolean) as Product[];
  if (recent.length === 0) return getLiveProducts().filter((p) => p.isSignature).slice(0, 4);
  const cats = new Set(recent.map((p) => p.category));
  const pool = getLiveProducts().filter(
    (p) => (cats.has(p.category) || p.occasions.some((o) => recent.some((r) => r.occasions.includes(o)))) && !recentIds.includes(p.id)
  );
  return pool.slice(0, 4);
};

export const apiSuggestionsForWishlist = async (
  wishlist: string[]
): Promise<Product[]> => {
  await delay(240);
  const saved = wishlist
    .map((id) => getProductById(id))
    .filter(Boolean) as Product[];
  if (saved.length === 0) return getLiveProducts().filter((p) => p.isSignature).slice(0, 4);
  const cats = new Set(saved.map((p) => p.category));
  return getLiveProducts().filter((p) => cats.has(p.category) && !wishlist.includes(p.id)).slice(0, 4);
};

/* ——— Profile ——— */

export const apiFetchProfile = async (): Promise<UserProfile> => {
  await delay(280);
  return { ...MOCK_USER };
};

/* ——— Authentication (mock — real sessions connect in Phase 2) ——— */

export interface AuthResult {
  ok: boolean;
  errors?: Record<string, string>;
  user?: AuthUser;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const apiSignIn = async (
  email: string,
  password: string
): Promise<AuthResult> => {
  await delay(850);
  const errors: Record<string, string> = {};
  if (!EMAIL_RE.test(email.trim()))
    errors.email = "Enter a valid email address.";
  if (password.length < 6)
    errors.password = "Passwords are at least six characters.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const handle = email
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .trim();
  const firstName = handle
    ? handle.charAt(0).toUpperCase() + handle.slice(1)
    : "Client";
  return {
    ok: true,
    user: { email: email.trim(), firstName, lastName: "" },
  };
};

export interface SignUpInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export const apiSignUp = async (input: SignUpInput): Promise<AuthResult> => {
  await delay(950);
  const errors: Record<string, string> = {};
  if (!input.firstName.trim()) errors.firstName = "Required";
  if (!input.lastName.trim()) errors.lastName = "Required";
  if (!EMAIL_RE.test(input.email.trim()))
    errors.email = "Enter a valid email address.";
  if (input.password.length < 8)
    errors.password = "Use at least eight characters.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    user: {
      email: input.email.trim(),
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
    },
  };
};

export const apiRequestReset = async (
  email: string
): Promise<{ ok: boolean; errors?: Record<string, string> }> => {
  await delay(800);
  if (!EMAIL_RE.test(email.trim()))
    return { ok: false, errors: { email: "Enter a valid email address." } };
  return { ok: true };
};
