import {
  collection,
  getDocs,
  onSnapshot,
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

  return snapshot.docs.map((item) => mapFirestoreRecord<T>(item.id, item.data() as T));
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

/** Firestore document identity always wins over any stale embedded id field. */
export function mapFirestoreRecord<T extends DocumentData>(documentId: string, data: T): FirestoreRecord<T> {
  return { ...data, id: documentId } as FirestoreRecord<T>;
}

export interface PublicCatalogSnapshot {
  products: Array<FirestoreRecord<DocumentData>>;
  collections: Array<FirestoreRecord<DocumentData>>;
  categories: Array<FirestoreRecord<DocumentData>>;
}

/**
 * Keep customer-facing catalogue data current while the storefront is open.
 * Each collection is queried using its public publication flag; drafts are
 * never requested by the client.
 */
export function subscribePublicCatalog(
  onData: (snapshot: PublicCatalogSnapshot) => void,
  onError: (error: Error) => void,
): () => void {
  if (!isFirebaseConfigured || !firestore) {
    onError(new Error("Firebase is not configured for the live catalogue."));
    return () => undefined;
  }

  let products: Array<FirestoreRecord<DocumentData>> = [];
  let collections: Array<FirestoreRecord<DocumentData>> = [];
  let categories: Array<FirestoreRecord<DocumentData>> = [];
  const ready = new Set<string>();
  let stopped = false;
  let failed = false;

  const publish = (key: string) => {
    ready.add(key);
    if (!stopped && !failed && ready.size === 3) onData({ products, collections, categories });
  };
  const fail = (reason: unknown) => {
    if (!stopped && !failed) {
      failed = true;
      onError(reason instanceof Error ? reason : new Error("The live catalogue could not be loaded."));
    }
  };

  const stopProducts = onSnapshot(
    query(collection(firestore, "products"), where("status", "==", "published")),
    (snapshot) => {
      products = snapshot.docs.map((item) => mapFirestoreRecord(item.id, item.data()));
      publish("products");
    },
    fail,
  );
  const stopCollections = onSnapshot(
    query(collection(firestore, "collections"), where("status", "==", "published")),
    (snapshot) => {
      collections = snapshot.docs.map((item) => mapFirestoreRecord(item.id, item.data()));
      publish("collections");
    },
    fail,
  );
  const stopCategories = onSnapshot(
    query(collection(firestore, "categories"), where("isActive", "==", true)),
    (snapshot) => {
      categories = snapshot.docs.map((item) => mapFirestoreRecord(item.id, item.data()));
      publish("categories");
    },
    fail,
  );

  return () => {
    stopped = true;
    stopProducts();
    stopCollections();
    stopCategories();
  };
}
