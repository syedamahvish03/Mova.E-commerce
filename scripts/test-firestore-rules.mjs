import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { collection, doc, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";

const projectId = "demo-mova-rules";
const rules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");
const testEnv = await initializeTestEnvironment({ projectId, firestore: { rules } });

const anonymousDb = testEnv.unauthenticatedContext().firestore();
const customerDb = testEnv.authenticatedContext("customer-1", { email: "customer@example.com" }).firestore();
const otherCustomerDb = testEnv.authenticatedContext("customer-2", { email: "other@example.com" }).firestore();
const adminDb = testEnv.authenticatedContext("brand-admin", { brandAdmin: true }).firestore();
const developerDb = testEnv.authenticatedContext("developer", { developer: true }).firestore();

try {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore();
    await setDoc(doc(firestore, "products", "published"), { name: "Published shoe", status: "published" });
    await setDoc(doc(firestore, "products", "draft"), { name: "Draft shoe", status: "draft" });
    await setDoc(doc(firestore, "categories", "boots"), { label: "Boots", isActive: true });
    await setDoc(doc(firestore, "collections", "published"), { name: "Published edit", status: "published" });
    await setDoc(doc(firestore, "collections", "draft"), { name: "Private edit", status: "draft" });
    await setDoc(doc(firestore, "editorials", "published"), { title: "Published story", status: "published" });
    await setDoc(doc(firestore, "editorials", "draft"), { title: "Private story", status: "draft" });
    await setDoc(doc(firestore, "users", "customer-1"), { uid: "customer-1", email: "customer@example.com" });
    await setDoc(doc(firestore, "users", "customer-1", "orders", "order-1"), { status: "confirmed" });
    await setDoc(doc(firestore, "systemDiagnostics", "health"), { ok: true });
  });

  await assertSucceeds(getDoc(doc(anonymousDb, "products", "published")));
  await assertFails(getDoc(doc(anonymousDb, "products", "draft")));
  await assertFails(getDoc(doc(customerDb, "products", "draft")));
  await assertSucceeds(getDocs(query(collection(customerDb, "products"), where("status", "==", "published"))));
  await assertSucceeds(getDoc(doc(anonymousDb, "collections", "published")));
  await assertFails(getDoc(doc(anonymousDb, "collections", "draft")));
  await assertFails(getDoc(doc(developerDb, "collections", "draft")));
  await assertSucceeds(getDoc(doc(adminDb, "collections", "draft")));
  await assertSucceeds(getDoc(doc(anonymousDb, "editorials", "published")));
  await assertFails(getDoc(doc(anonymousDb, "editorials", "draft")));
  await assertFails(getDoc(doc(developerDb, "editorials", "draft")));
  await assertSucceeds(getDoc(doc(adminDb, "editorials", "draft")));

  await assertSucceeds(getDoc(doc(customerDb, "users", "customer-1")));
  await assertFails(getDoc(doc(otherCustomerDb, "users", "customer-1")));
  await assertSucceeds(setDoc(doc(customerDb, "users", "customer-1", "cart", "item-1"), {
    productId: "p01",
    quantity: 1,
  }));
  await assertFails(getDoc(doc(otherCustomerDb, "users", "customer-1", "cart", "item-1")));
  await assertSucceeds(setDoc(doc(customerDb, "users", "customer-1", "wishlist", "product-1"), { productId: "product-1" }));
  await assertSucceeds(setDoc(doc(customerDb, "users", "customer-1", "savedForLater", "product-2"), { productId: "product-2" }));
  await assertSucceeds(setDoc(doc(customerDb, "users", "customer-1", "recentlyViewed", "product-3"), { productId: "product-3" }));
  await assertSucceeds(setDoc(doc(customerDb, "users", "customer-1", "addresses", "address-1"), { city: "Hyderabad", country: "IN" }));
  await assertFails(getDoc(doc(otherCustomerDb, "users", "customer-1", "wishlist", "product-1")));
  await assertFails(getDoc(doc(otherCustomerDb, "users", "customer-1", "savedForLater", "product-2")));
  await assertFails(getDoc(doc(otherCustomerDb, "users", "customer-1", "recentlyViewed", "product-3")));
  await assertFails(getDoc(doc(otherCustomerDb, "users", "customer-1", "addresses", "address-1")));
  await assertSucceeds(setDoc(doc(customerDb, "users", "customer-1"), { firstName: "Customer" }, { merge: true }));
  await assertSucceeds(setDoc(doc(customerDb, "users", "customer-1"), { email: "customer@example.com" }, { merge: true }));
  await assertSucceeds(setDoc(doc(customerDb, "users", "customer-1"), { uid: "customer-1" }, { merge: true }));
  await assertFails(setDoc(doc(customerDb, "users", "customer-1"), { uid: "customer-2" }, { merge: true }));
  await assertFails(setDoc(doc(customerDb, "users", "customer-1"), { email: "spoofed@example.com" }, { merge: true }));
  await assertSucceeds(getDoc(doc(customerDb, "users", "customer-1", "orders", "order-1")));
  await assertFails(setDoc(doc(customerDb, "users", "customer-1", "orders", "fake-order"), {
    status: "confirmed",
  }));
  await assertFails(setDoc(doc(customerDb, "users", "customer-1"), {
    brandAdmin: true,
  }, { merge: true }));

  await assertSucceeds(getDoc(doc(adminDb, "users", "customer-1")));
  await assertSucceeds(setDoc(doc(adminDb, "products", "draft"), {
    name: "Updated draft",
    status: "draft",
  }, { merge: true }));
  await assertSucceeds(setDoc(doc(adminDb, "adminSettings", "global"), { currency: "EUR" }));

  await assertFails(getDoc(doc(developerDb, "products", "draft")));
  await assertSucceeds(getDoc(doc(developerDb, "systemDiagnostics", "health")));
  await assertFails(setDoc(doc(developerDb, "products", "developer-write"), {
    name: "Must be blocked",
    status: "draft",
  }));
  await assertFails(getDoc(doc(developerDb, "users", "customer-1")));
  await assertFails(setDoc(doc(developerDb, "adminSettings", "global"), { currency: "USD" }));

  console.log("Firestore security rules: all customer, brand-admin, and developer checks passed.");
} finally {
  await testEnv.cleanup();
}
