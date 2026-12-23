import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";
import { hasBrandAdminClaim } from "./firebaseIdentity";
import { withInventoryAvailability } from "./firestoreCatalog";
import type { Collection, Product } from "../types";
import type {
  AdminCategory,
  AdminOrder,
  AdminOrderStatus,
  AdminProduct,
  AtelierSettings,
} from "../types/admin";
import { DEFAULT_ATELIER_SETTINGS } from "../types/admin";

async function assertBrandAdmin(): Promise<void> {
  const identity = firebaseAuth?.currentUser;
  if (!firestore || !identity || !(await hasBrandAdminClaim(identity))) {
    throw new Error("Only an authenticated MOVA brand administrator can manage the catalogue.");
  }
}

function rejectUnsupportedImages(value: { images?: string[]; image?: string }): void {
  const candidates = [...(value.images ?? []), value.image ?? ""];
  if (candidates.some((image) => image.startsWith("data:"))) {
    throw new Error("Image uploads are not available on Firebase Spark. Use an existing hosted image URL.");
  }
}

export interface AdminCatalogSnapshot {
  products: AdminProduct[];
  collections: Collection[];
  categories: AdminCategory[];
  settings: AtelierSettings;
  orders: AdminOrder[];
}

export async function loadAdminCatalogFromFirestore(): Promise<AdminCatalogSnapshot> {
  await assertBrandAdmin();
  const [products, collections, categories, settings] = await Promise.all([
    getDocs(collection(firestore!, "products")),
    getDocs(collection(firestore!, "collections")),
    getDocs(collection(firestore!, "categories")),
    getDoc(doc(firestore!, "adminSettings", "global")),
  ]);

  return {
    products: products.docs.map((item) => {
      const data = item.data();
      const sizes = Array.isArray(data.sizes) ? data.sizes.map(String) : [];
      const sourceInventory = data.inventory && typeof data.inventory === "object" ? data.inventory as Record<string, unknown> : {};
      const inventory = Object.fromEntries(sizes.map((size) => {
        const quantity = Number(sourceInventory[size] ?? 0);
        return [size, Number.isSafeInteger(quantity) && quantity >= 0 ? quantity : 0];
      }));
      return withInventoryAvailability({ ...data, id: item.id, inventory }) as AdminProduct;
    }),
    collections: collections.docs.map((item) => ({ ...item.data(), id: item.id }) as Collection),
    categories: categories.docs
      .filter((item) => item.data().isActive !== false)
      .map((item) => ({ ...item.data(), id: item.id }) as AdminCategory),
    settings: settings.exists()
      ? { ...DEFAULT_ATELIER_SETTINGS, ...settings.data() }
      : DEFAULT_ATELIER_SETTINGS,
    orders: [],
  };
}

export async function saveAdminProduct(product: AdminProduct | Product & { status?: string }): Promise<void> {
  await assertBrandAdmin();
  rejectUnsupportedImages(product);
  const adminProduct = product as Partial<AdminProduct>;
  const sizes = Array.isArray(product.sizes) ? product.sizes.map(String) : [];
  if (sizes.length === 0 || new Set(sizes).size !== sizes.length) {
    throw new Error("A product must have at least one unique size before it can be saved.");
  }
  const inventory = adminProduct.inventory ?? {};
  for (const size of sizes) {
    const quantity = inventory[size];
    if (!Number.isSafeInteger(quantity) || Number(quantity) < 0) {
      throw new Error(`Inventory for size ${size} must be a whole number of zero or more.`);
    }
  }
  const totalStock = sizes.reduce((total, size) => total + Number(inventory[size]), 0);
  const taxFields = [product.hsnCode, product.gstRateBps, product.indiaRetailPriceInr];
  if (taxFields.some((value) => value !== undefined && value !== "")) {
    if (!/^\\d{4,8}$/.test(String(product.hsnCode ?? ""))) {
      throw new Error("Enter a verified 4–8 digit HSN code or leave all India tax fields blank.");
    }
    if (![500, 1800].includes(Number(product.gstRateBps))) {
      throw new Error("For footwear, enter only the confirmed 5% or 18% GST rate; verify the HSN and applicable rate before saving.");
    }
    if (!Number.isFinite(Number(product.indiaRetailPriceInr)) || Number(product.indiaRetailPriceInr) <= 0) {
      throw new Error("Enter a positive India retail price in INR with the India tax classification.");
    }
  }
  const parcelFields = [product.packedWeightGrams, product.packedLengthCm, product.packedWidthCm, product.packedHeightCm];
  if (parcelFields.some((value) => value !== undefined && value !== null)) {
    if (parcelFields.some((value) => !Number.isFinite(Number(value)) || Number(value) <= 0)) {
      throw new Error("Enter all four positive packed parcel measurements, or leave all blank.");
    }
  }
  const status = "status" in product ? product.status ?? "draft" : "draft";
  if (status === "published" && totalStock === 0 && product.madeToOrder !== true) {
    throw new Error("Add stock to at least one size or mark this piece as made to order before publishing.");
  }
  await setDoc(doc(firestore!, "products", product.id), {
    ...product,
    status,
    inventory: Object.fromEntries(sizes.map((size) => [size, Number(inventory[size])])),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function deleteAdminProduct(id: string): Promise<void> {
  await assertBrandAdmin();
  await deleteDoc(doc(firestore!, "products", id));
}

export async function saveAdminCollection(item: Collection): Promise<void> {
  await assertBrandAdmin();
  rejectUnsupportedImages({ image: item.image });
  const status = "status" in item ? (item as Collection & { status?: string }).status ?? "published" : "published";
  await setDoc(doc(firestore!, "collections", item.id), {
    ...item,
    status,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function deleteAdminCollection(id: string): Promise<void> {
  await assertBrandAdmin();
  await deleteDoc(doc(firestore!, "collections", id));
}

export async function saveAdminCategory(category: AdminCategory): Promise<void> {
  await assertBrandAdmin();
  rejectUnsupportedImages({ image: category.image });
  await setDoc(doc(firestore!, "categories", category.id), {
    ...category,
    isActive: true,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function deleteAdminCategory(id: string): Promise<void> {
  await assertBrandAdmin();
  await deleteDoc(doc(firestore!, "categories", id));
}

export async function saveAdminSettings(settings: AtelierSettings): Promise<void> {
  await assertBrandAdmin();
  await setDoc(doc(firestore!, "adminSettings", "global"), {
    ...settings,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}


export async function loadAdminOrdersViaApi(): Promise<AdminOrder[]> {
  await assertBrandAdmin();
  const apiBase = import.meta.env.VITE_COMMERCE_API_URL?.trim();
  const identity = firebaseAuth?.currentUser;
  if (!apiBase || !identity) throw new Error("The trusted commerce API is not configured for this deployment.");
  const token = await identity.getIdToken();
  const response = await fetch(`${apiBase.replace(/\/$/, "")}/api/admin/orders`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "The admin order list could not be loaded.");
  return Array.isArray(result.orders) ? result.orders as AdminOrder[] : [];
}
export async function updateAdminOrderStatusViaApi(orderId: string, status: AdminOrderStatus) {
  await assertBrandAdmin();
  const apiBase = import.meta.env.VITE_COMMERCE_API_URL?.trim();
  const identity = firebaseAuth?.currentUser;
  if (!apiBase || !identity) throw new Error("The trusted commerce API is not configured for this deployment.");
  const token = await identity.getIdToken();
  const response = await fetch(`${apiBase.replace(/\/$/, "")}/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "The order status could not be updated.");
  return result;
}

export async function updateAdminOrderPaymentViaApi(orderId: string): Promise<{ paymentStatus: string }> {
  await assertBrandAdmin();
  const apiBase = import.meta.env.VITE_COMMERCE_API_URL?.trim();
  const identity = firebaseAuth?.currentUser;
  if (!apiBase || !identity) throw new Error("The trusted commerce API is not configured for this deployment.");
  const token = await identity.getIdToken();
  const response = await fetch(
    `${apiBase.replace(/\/$/, "")}/api/admin/orders/${encodeURIComponent(orderId)}/payment/collected`,
    { method: "PATCH", headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "Cash collection could not be recorded.");
  return result as { paymentStatus: string };
}
