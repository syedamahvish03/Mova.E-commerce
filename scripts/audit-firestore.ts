import { cert, initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { summarizeProductAudit, type ProductAuditRecord } from "./firestoreAuditCore";

type ServiceAccount = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};

async function main() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is missing. Configure it as a protected Codespaces secret; never commit or paste it.");
  }

  let serviceAccount: ServiceAccount;
  try {
    serviceAccount = JSON.parse(raw) as ServiceAccount;
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.");
  }

  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error("The Firebase service-account secret is missing project_id, client_email or private_key.");
  }

  const expectedProject = process.env.FIREBASE_EXPECTED_PROJECT_ID
    || process.env.VITE_FIREBASE_PROJECT_ID
    || "";
  if (expectedProject && expectedProject !== serviceAccount.project_id) {
    throw new Error("Firebase project mismatch. The service-account project does not match the configured expected project; no database connection was opened.");
  }

  const app = initializeApp({
    credential: cert(serviceAccount as Parameters<typeof cert>[0]),
    projectId: serviceAccount.project_id,
  }, "mova-read-only-audit");
  try {
    const db = getFirestore(app);
    const collections = await db.listCollections();
    const collectionCounts: Record<string, number> = {};

    for (const collection of collections) {
      const countSnapshot = await collection.count().get();
      collectionCounts[collection.id] = countSnapshot.data().count;
    }

    const productSnapshot = await db.collection("products")
      .select(
        "status",
        "sizes",
        "inventory",
        "madeToOrder",
        "hsnCode",
        "gstRateBps",
        "indiaRetailPriceInr",
        "packedWeightGrams",
        "packedLengthCm",
        "packedWidthCm",
        "packedHeightCm",
      )
      .get();
    const productRecords = productSnapshot.docs.map((document) => document.data() as ProductAuditRecord);

    const report = {
      audit: "MOVA Firestore read-only audit",
      readOnly: true,
      projectId: serviceAccount.project_id,
      generatedAt: new Date().toISOString(),
      collections: Object.fromEntries(Object.entries(collectionCounts).sort(([a], [b]) => a.localeCompare(b))),
      products: summarizeProductAudit(productRecords),
      limitations: [
        "Customer document contents and authentication user details were not read or printed.",
        "This Admin SDK audit cannot confirm which Firestore rules or composite indexes are currently deployed.",
        "No records, rules, indexes, users, payments or orders were changed.",
      ],
    };

    console.log(JSON.stringify(report, null, 2));
  } finally {
    await deleteApp(app);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown Firebase audit failure.";
  console.error(`MOVA Firestore audit failed: ${message}`);
  process.exitCode = 1;
});
