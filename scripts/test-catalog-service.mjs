import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("Firestore document IDs override stale embedded IDs", async () => {
  const vite = await createServer({
    configFile: "./vite.config.ts",
    server: { middlewareMode: true },
    optimizeDeps: { noDiscovery: true, include: [] },
    appType: "custom",
    logLevel: "error",
  });
  try {
    const catalog = await vite.ssrLoadModule("/src/lib/services/firestoreCatalog.ts");
    assert.deepEqual(
      catalog.mapFirestoreRecord("firestore-product-01", { id: "stale-id", name: "Vittoria" }),
      { id: "firestore-product-01", name: "Vittoria" },
    );
    assert.equal(catalog.withInventoryAvailability({ madeToOrder: true, inventory: { "39": 0 } }).availability, "made-to-order");
    assert.equal(catalog.withInventoryAvailability({ inventory: { "39": 0, "40": 0 } }).availability, "out-of-stock");
    assert.equal(catalog.withInventoryAvailability({ inventory: { "39": 2 } }).availability, "low-stock");
    assert.equal(catalog.withInventoryAvailability({ inventory: { "39": 4 } }).availability, "in-stock");
  } finally {
    await vite.close();
  }
});

test("storefront seed records have valid product data and collections reference known products", async () => {
  const vite = await createServer({
    configFile: "./vite.config.ts",
    server: { middlewareMode: true },
    optimizeDeps: { noDiscovery: true, include: [] },
    appType: "custom",
    logLevel: "error",
  });
  try {
    const [productModule, collectionModule, editorialModule] = await Promise.all([
      vite.ssrLoadModule("/src/lib/data/products.ts"),
      vite.ssrLoadModule("/src/lib/data/collections.ts"),
      vite.ssrLoadModule("/src/lib/data/editorials.ts"),
    ]);
    const products = productModule.PRODUCTS;
    const ids = new Set(products.map((product) => product.id));
    assert.ok(products.length >= 30, "expected the complete seed catalogue");
    assert.equal(ids.size, products.length, "product IDs must be unique");
    for (const product of products) {
      assert.ok(product.id && product.slug && product.name);
      assert.ok(Number.isFinite(product.price) && product.price > 0, product.id);
      assert.ok(product.images.length > 0 && product.colors.length > 0 && product.sizes.length > 0, product.id);
    }
    for (const collection of collectionModule.COLLECTIONS) {
      assert.ok(collection.productIds.every((id) => ids.has(id)), collection.id);
    }
    assert.ok(editorialModule.EDITORIALS.every((story) => story.id && story.slug && story.title));
  } finally {
    await vite.close();
  }
});
