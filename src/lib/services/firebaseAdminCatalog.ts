import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";
import { hasBrandAdminClaim } from "./firebaseIdentity";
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
  const [products, collections, categories, settings, orders] = await Promise.all([
    getDocs(collection(firestore!, "products")),
    getDocs(collection(firestore!, "collections")),
    getDocs(collection(firestore!, "categories")),
    getDoc(doc(firestore!, "adminSettings", "global")),
    getDocs(query(collectionGroup(firestore!, "orders"), orderBy("placedAt", "desc"))),
  ]);

  return {
    products: products.docs.map((item) => ({ ...item.data(), id: item.id }) as AdminProduct),
    collections: collections.docs.map((item) => ({ ...item.data(), id: item.id }) as Collection),
    categories: categories.docs
      .filter((item) => item.data().isActive !== false)
      .map((item) => ({ ...item.data(), id: item.id }) as AdminCategory),
    settings: settings.exists()
      ? { ...DEFAULT_ATELIER_SETTINGS, ...settings.data() }
      : DEFAULT_ATELIER_SETTINGS,
    orders: orders.docs.map((item) => {
      const order = item.data();
      const address = order.address ?? {};
      return {
        id: item.id,
        number: String(order.number ?? item.id),
        placedAt: String(order.placedAt ?? ""),
        customer: {
          name: [address.firstName, address.lastName].filter(Boolean).join(" "),
          email: String(order.customerEmail ?? ""),
        },
        items: Array.isArray(order.items) ? order.items : [],
        subtotal: Number(order.subtotal ?? 0),
        shipping: Number(order.shipping ?? 0),
        total: Number(order.total ?? 0),
        payment: order.paymentStatus === "paid" ? "paid" : "pending",
        status: String(order.status ?? "confirmed"),
        address: [address.street, address.city, address.postal, address.country].filter(Boolean).join(", "),
        deliveryEstimate: String(order.deliveryEstimate ?? ""),
      } as AdminOrder;
    }),
  };
}

export async function saveAdminProduct(product: AdminProduct | Product & { status?: string }): Promise<void> {
  await assertBrandAdmin();
  rejectUnsupportedImages(product);
  await setDoc(doc(firestore!, "products", product.id), {
    ...product,
    status: "status" in product ? product.status ?? "draft" : "draft",
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function deleteAdminProduct(id: string): Promise<void> {
  await assertBrandAdmin();
  await deleteDoc(doc(firestore!, "products", id));
}

export async function saveAdminCollection(item: Collection): Promise<void> {
  await assertBrandAdmin();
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
