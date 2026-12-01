import {
  collection,
  getDocs,
  query,
  where,
  type DocumentData,
  type QueryConstraint,
} from "firebase/firestore";
import { firestore, isFirebaseConfigured } from "../firebase";

export type FirestoreRecord<T extends DocumentData = DocumentData> = T & {
  id: string;
};

/**
 * Read-only storefront data access.
 *
 * Returns null when Firebase is not configured so callers can keep using
 * the existing local catalogue during the staged migration. An empty array
 * means Firebase is configured and the collection currently has no matching
 * documents; callers should not silently replace that with seed data.
 */
async function readPublicCollection<T extends DocumentData>(
  collectionName: string,
  filter: QueryConstraint
): Promise<Array<FirestoreRecord<T>> | null> {
  if (!isFirebaseConfigured || !firestore) return null;

  const snapshot = await getDocs(
    query(collection(firestore, collectionName), filter)
  );

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  })) as Array<FirestoreRecord<T>>;
}

export function readPublishedProducts<T extends DocumentData = DocumentData>() {
  return readPublicCollection<T>("products", where("status", "==", "published"));
}

export function readActiveCategories<T extends DocumentData = DocumentData>() {
  return readPublicCollection<T>("categories", where("isActive", "==", true));
}

export function readPublishedCollections<T extends DocumentData = DocumentData>() {
  return readPublicCollection<T>("collections", where("status", "==", "published"));
}

export function readPublishedEditorials<T extends DocumentData = DocumentData>() {
  return readPublicCollection<T>("editorials", where("status", "==", "published"));
}


/** Derive customer-facing availability from the authoritative per-size inventory. */
export function withInventoryAvailability<T extends DocumentData>(record: T): T {
  const product = record as T & {
    inventory?: Record<string, number>;
    madeToOrder?: boolean;
    availability?: string;
  };
  if (product.madeToOrder === true || product.availability === "made-to-order") {
    return { ...record, availability: "made-to-order" } as T;
  }
  if (!product.inventory || typeof product.inventory !== "object") return record;
  const quantities = Object.values(product.inventory).map(Number);
  const total = quantities.reduce((sum, quantity) => sum + (Number.isFinite(quantity) ? Math.max(0, quantity) : 0), 0);
  return {
    ...record,
    availability: total <= 0 ? "out-of-stock" : total <= 3 ? "low-stock" : "in-stock",
  } as T;
}
