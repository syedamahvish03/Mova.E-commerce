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
import type { Collection, Product } from "../types";
import type {
  AdminCategory,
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
    products: products.docs.map((item) => ({ ...item.data(), id: item.id }) as AdminProduct),
    collections: collections.docs.map((item) => ({ ...item.data(), id: item.id }) as Collection),
    categories: categories.docs
      .filter((item) => item.data().isActive !== false)
      .map((item) => ({ ...item.data(), id: item.id }) as AdminCategory),
    settings: settings.exists()
      ? { ...DEFAULT_ATELIER_SETTINGS, ...settings.data() }
      : DEFAULT_ATELIER_SETTINGS,
  };
}

export async function saveAdminProduct(product: AdminProduct | Product & { status?: string }): Promise<void> {
  await assertBrandAdmin();
  rejectUnsupportedImages(product);
  await setDoc(doc(firestore!, "products", product.id), {
    ...product,
    status: "status" in product ? product.status ?? "published" : "published",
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
