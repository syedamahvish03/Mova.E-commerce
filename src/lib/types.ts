/* ————————————————————————————————————————————————
   MOVA · Domain types
   These models mirror the shape of the future backend API
   so Phase 2 can replace the mock layer without UI changes.
   ———————————————————————————————————————————————— */

export type Gender = "women" | "men" | "unisex";

export type CategoryId =
  | "loafers"
  | "sneakers"
  | "formal"
  | "boots"
  | "heels"
  | "mules"
  | "flats"
  | "sandals";

export type Availability = "in-stock" | "low-stock" | "out-of-stock" | "made-to-order";

export type Occasion =
  | "everyday"
  | "work"
  | "evening"
  | "formal"
  | "travel"
  | "weekend";

export interface ProductColor {
  id: string;
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  gender: Gender;
  price: number;
  compareAtPrice?: number;
  /** India compliance data; verify per SKU before live checkout. */
  hsnCode?: string;
  gstRateBps?: number;
  indiaRetailPriceInr?: number;
  /** Measured packed parcel dimensions, not unboxed product dimensions. */
  packedWeightGrams?: number;
  packedLengthCm?: number;
  packedWidthCm?: number;
  packedHeightCm?: number;
  colors: ProductColor[];
  sizes: string[];
  materials: string[];
  description: string;
  details: string[];
  story?: string;
  images: string[];
  occasions: Occasion[];
  style: string[];
  availability: Availability;
  fitNote?: string;
  isNew?: boolean;
  isLimited?: boolean;
  isSignature?: boolean;
  madeToOrder?: boolean;
  rating: number;
  reviews: number;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  season: string;
  tagline: string;
  description: string;
  story: string[];
  image: string;
  productIds: string[];
  featured?: boolean;
}

export interface EditorialStory {
  id: string;
  slug: string;
  number: string;
  title: string;
  dek: string;
  category: "House" | "Craft" | "Material" | "Style" | "Collection";
  date: string;
  readTime: string;
  image: string;
  body: { heading?: string; text: string }[];
  pullQuote?: string;
  productIds?: string[];
}

/* ————— Commerce ————— */

export interface BagItem {
  key: string;
  productId: string;
  colorId: string;
  size: string;
  qty: number;
}

export type OrderStatus =
  | "confirmed"
  | "processing"
  | "in-preparation"
  | "cancelled"
  | "shipped"
  | "out-for-delivery"
  | "delivered";

/** Mock authentication model — replaced by real sessions in Phase 2. */
export interface AuthUser {
  /** Firebase UID when authenticated against the live identity service. */
  uid?: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  colorName: string;
  size: string;
  qty: number;
  price: number;
  image: string;
}

export interface Order {
  id: string;
  number: string;
  placedAt: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  tax?: number;
  total: number;
  currency?: string;
  paymentMethod?: "cash_on_delivery" | "hosted_checkout" | "bank_transfer";
  paymentStatus?: "pending" | "paid" | "refunded";
  address: Address;
  deliveryEstimate: string;
}

export interface Address {
  id: string;
  label: string;
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  postal: string;
  country: string;
  stateCode?: string;
  phone: string;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  savedSizes: { category: string; size: string }[];
  addresses: Address[];
  preferences: {
    colors: string[];
    occasions: string[];
    categories: string[];
    budget: string;
    styles: string[];
  };
  newsletter: boolean;
}

/* ————— Search / discovery ————— */

export interface SearchResults {
  products: Product[];
  collections: Collection[];
  stories: EditorialStory[];
  categories: string[];
  naturalQuery?: boolean;
}

export interface CuratorIntent {
  matched: boolean;
  reply: string;
  productIds: string[];
  followUps: string[];
}

/* ————— Filtering ————— */

export interface ProductFilters {
  categories: string[];
  gender: Gender | null;
  materials: string[];
  colors: string[];
  occasions: Occasion[];
  sizes: string[];
  styles: string[];
  collectionId: string | null;
  price: [number, number];
  availability: Availability[];
  inStockOnly: boolean;
}

export interface SortOption {
  id: string;
  label: string;
}

export const SORT_OPTIONS: SortOption[] = [
  { id: "featured", label: "Curated order" },
  { id: "newest", label: "New arrivals" },
  { id: "price-asc", label: "Price, low to high" },
  { id: "price-desc", label: "Price, high to low" },
  { id: "name", label: "Name, A–Z" },
];
