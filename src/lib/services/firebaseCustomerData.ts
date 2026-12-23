import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
  getDoc,
  type DocumentData,
} from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";
import type { UserProfile } from "../types";

export type CustomerWritableCollection = "cart" | "wishlist" | "addresses" | "savedForLater" | "recentlyViewed";
export type CustomerReadableCollection = CustomerWritableCollection | "orders";

export type CustomerRecord<T extends object = Record<string, unknown>> = T & {
  id: string;
};

function assertCurrentCustomer(uid: string): void {
  if (!firestore || !firebaseAuth || firebaseAuth.currentUser?.uid !== uid) {
    throw new Error("Customer data access is limited to the currently signed-in account.");
  }
}

function assertDocumentId(id: string): void {
  if (!id || id.length > 1400 || id.includes("/")) {
    throw new Error("A valid customer record ID is required.");
  }
}

export async function readCustomerRecords<T extends object = Record<string, unknown>>(
  uid: string,
  collectionName: CustomerReadableCollection
): Promise<Array<CustomerRecord<T>>> {
  assertCurrentCustomer(uid);
  const snapshot = await getDocs(collection(firestore!, "users", uid, collectionName));
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id })) as Array<CustomerRecord<T>>;
}

/**
 * Replaces a small customer-owned collection atomically. Orders are deliberately
 * excluded: only a trusted server may create or change order records.
 */
export async function replaceCustomerRecords<T extends object>(
  uid: string,
  collectionName: CustomerWritableCollection,
  records: Array<{ id: string } & T>
): Promise<void> {
  assertCurrentCustomer(uid);
  const ids = new Set<string>();
  for (const record of records) {
    assertDocumentId(record.id);
    if (ids.has(record.id)) throw new Error("Duplicate customer record ID.");
    ids.add(record.id);
  }

  const collectionRef = collection(firestore!, "users", uid, collectionName);
  const existing = await getDocs(collectionRef);
  const batch = writeBatch(firestore!);

  for (const item of existing.docs) {
    if (!ids.has(item.id)) batch.delete(item.ref);
  }

  for (const record of records) {
    const { id, ...data } = record;
    batch.set(doc(firestore!, "users", uid, collectionName, id), {
      ...data,
      updatedAt: serverTimestamp(),
    } as DocumentData);
  }

  if (!existing.empty || records.length > 0) await batch.commit();
}

export async function removeCustomerRecord(
  uid: string,
  collectionName: CustomerWritableCollection,
  recordId: string
): Promise<void> {
  assertCurrentCustomer(uid);
  assertDocumentId(recordId);
  await deleteDoc(doc(firestore!, "users", uid, collectionName, recordId));
}

export async function readCustomerProfile(uid: string): Promise<Partial<UserProfile> | null> {
  assertCurrentCustomer(uid);
  const snapshot = await getDoc(doc(firestore!, "users", uid));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  const profile: Partial<UserProfile> = {};

  if (typeof data.firstName === "string") profile.firstName = data.firstName;
  if (typeof data.lastName === "string") profile.lastName = data.lastName;
  if (typeof data.email === "string") profile.email = data.email;
  if (typeof data.newsletter === "boolean") profile.newsletter = data.newsletter;

  if (Array.isArray(data.savedSizes)) {
    profile.savedSizes = data.savedSizes.filter((item): item is { category: string; size: string } =>
      typeof item === "object" && item !== null &&
      typeof (item as Record<string, unknown>).category === "string" &&
      typeof (item as Record<string, unknown>).size === "string"
    );
  }

  if (typeof data.preferences === "object" && data.preferences !== null) {
    const rawPreferences = data.preferences as Record<string, unknown>;
    const stringList = (value: unknown): string[] =>
      Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
    profile.preferences = {
      colors: stringList(rawPreferences.colors),
      occasions: stringList(rawPreferences.occasions),
      categories: stringList(rawPreferences.categories),
      budget: typeof rawPreferences.budget === "string" ? rawPreferences.budget : "",
      styles: stringList(rawPreferences.styles),
    };
  }

  return profile;
}

export async function saveCustomerProfile(uid: string, profile: UserProfile): Promise<void> {
  assertCurrentCustomer(uid);
  await setDoc(doc(firestore!, "users", uid), {
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    savedSizes: profile.savedSizes,
    preferences: profile.preferences,
    newsletter: profile.newsletter,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}
