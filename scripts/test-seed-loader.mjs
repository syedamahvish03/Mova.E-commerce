import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("Vite can load the existing catalogue and editorial seed modules", async () => {
  const vite = await createServer({
    configFile: "./vite.config.ts",
    server: { middlewareMode: true },
    // The SSR loader imports source modules directly; browser dependency scanning is unnecessary.
    optimizeDeps: { noDiscovery: true, include: [] },
    appType: "custom",
    logLevel: "error",
  });

  try {
    const [products, collections, editorials] = await Promise.all([
      vite.ssrLoadModule("/src/lib/data/products.ts"),
      vite.ssrLoadModule("/src/lib/data/collections.ts"),
      vite.ssrLoadModule("/src/lib/data/editorials.ts"),
    ]);

    assert.ok(Array.isArray(products.PRODUCTS) && products.PRODUCTS.length >= 30);
    assert.ok(Array.isArray(collections.COLLECTIONS) && collections.COLLECTIONS.length > 0);
    assert.ok(Array.isArray(editorials.EDITORIALS) && editorials.EDITORIALS.length > 0);
    assert.ok(products.PRODUCTS.every((item) => item.id && item.slug && item.images?.length));
  } finally {
    await vite.close();
  }
});
