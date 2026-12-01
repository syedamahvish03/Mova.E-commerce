import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";

export type CustomerWritableCollection = "cart" | "wishlist" | "addresses";
export type CustomerReadableCollection = CustomerWritableCollection | "orders";

export type CustomerRecord<T extends DocumentData = DocumentData> = T & {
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

export async function readCustomerRecords<T extends DocumentData = DocumentData>(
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
export async function replaceCustomerRecords<T extends DocumentData>(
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
    });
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
