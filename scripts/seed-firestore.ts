import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { createServer } from "vite";
import type { EditorialStory, Product, Collection } from "../src/lib/types";

type SeedRecord = {
  collection: string;
  id: string;
  data: Record<string, unknown>;
};

const apply = process.argv.includes("--apply");
const credentialsJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!credentialsJson) {
  throw new Error(
    "Set FIREBASE_SERVICE_ACCOUNT_JSON to the Firebase service-account JSON in your local shell. Never commit this value."
  );
}

const serviceAccount = JSON.parse(credentialsJson) as {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};

if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is missing required service-account fields.");
}

const app = initializeApp({
  credential: cert(serviceAccount as Parameters<typeof cert>[0]),
  projectId: serviceAccount.project_id,
});
const db = getFirestore(app);
db.settings({ ignoreUndefinedProperties: true });

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Load the existing TypeScript catalogue through Vite so local image assets and
// the @ alias resolve exactly as they do in the storefront build.
const vite = await createServer({
  configFile: "./vite.config.ts",
  server: { middlewareMode: true },
  // This SSR-only loader does not need Vite's browser dependency optimizer.
  // Disabling discovery prevents its background esbuild scan from racing server shutdown.
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
  logLevel: "error",
});
let products: Product[];
let collections: Collection[];
let stories: EditorialStory[];
try {
  const [productModule, collectionModule, editorialModule] = await Promise.all([
    vite.ssrLoadModule("/src/lib/data/products.ts"),
    vite.ssrLoadModule("/src/lib/data/collections.ts"),
    vite.ssrLoadModule("/src/lib/data/editorials.ts"),
  ]);
  products = productModule.PRODUCTS;
  collections = collectionModule.COLLECTIONS;
  stories = editorialModule.EDITORIALS;
} finally {
  await vite.close();
}

const categoryNames: string[] = [...new Set<string>(products.map((product: Product) => product.category))];

const records: SeedRecord[] = [
  ...products.map((product: Product) => ({
    collection: "products",
    id: product.id,
    data: {
      ...product,
      status: "draft",
      sku: `MV-${product.id.toUpperCase()}`,
      inventory: Object.fromEntries(product.sizes.map((size: string) => [size, 0])),
      bestseller: product.isSignature ?? false,
      lastUpdated: new Date().toISOString(),
    },
  })),
  ...collections.map((item: Collection) => ({
    collection: "collections",
    id: item.id,
    data: {
      ...item,
      image: item.image.startsWith("https://") || item.image.startsWith("http://")
        ? item.image
        : products.find((product: Product) => item.productIds.includes(product.id))?.images[0] ?? products[0]?.images[0] ?? "",
      status: "published",
    },
  })),
  ...stories.map((item: EditorialStory) => ({
    collection: "editorials",
    id: item.id,
    data: {
      ...item,
      image: /^https?:\/\//i.test(item.image)
        ? item.image
        : products.find((product: Product) => item.productIds?.includes(product.id))?.images[0] ?? products[0]?.images[0] ?? "",
      status: "published",
    },
  })),
  ...categoryNames.map((name, index) => ({
    collection: "categories",
    id: slugify(name),
    data: {
      label: name,
      women: products.some((product: Product) => product.category === name && product.gender === "women"),
      men: products.some((product: Product) => product.category === name && product.gender === "men"),
      blurb: "",
      image: products.find((product: Product) => product.category === name)?.images?.[0] ?? "",
      isActive: true,
      displayOrder: index + 1,
    },
  })),
];

for (const record of records) {
  if (!record.id || record.id.includes("/")) {
    throw new Error(`Invalid document ID in ${record.collection}: ${record.id}`);
  }
}

const counts = records.reduce<Record<string, number>>((result, record) => {
  result[record.collection] = (result[record.collection] ?? 0) + 1;
  return result;
}, {});

console.log("MOVA Firestore seed plan (existing documents will never be overwritten):");
for (const [collection, count] of Object.entries(counts)) {
  console.log(`  ${collection}: ${count}`);
}
console.log(`Mode: ${apply ? "APPLY" : "DRY RUN"}`);

if (!apply) {
  console.log("Dry run only. Re-run with --apply to create missing documents.");
  process.exit(0);
}

const CHUNK_SIZE = 400;
let created = 0;
let skipped = 0;

for (let offset = 0; offset < records.length; offset += CHUNK_SIZE) {
  const chunk = records.slice(offset, offset + CHUNK_SIZE);
  const refs = chunk.map((record) => db.collection(record.collection).doc(record.id));
  const existing = await db.getAll(...refs);
  const batch = db.batch();
  let batchCreates = 0;

  for (let index = 0; index < chunk.length; index += 1) {
    if (existing[index].exists) {
      skipped += 1;
      continue;
    }

    batch.create(refs[index], {
      ...chunk[index].data,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    batchCreates += 1;
  }

  if (batchCreates > 0) {
    await batch.commit();
    created += batchCreates;
  }
}

console.log(`Seed complete. Created: ${created}. Already existed (left unchanged): ${skipped}.`);
