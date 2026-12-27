import assert from "node:assert/strict";
import test from "node:test";
import { summarizeProductAudit } from "./firestoreAuditCore.ts";

test("Firestore product audit counts stock, tax and parcel readiness without exposing records", () => {
  const result = summarizeProductAudit([
    {
      status: "published",
      sizes: ["36", "37"],
      inventory: { "36": 2, "37": 0 },
      hsnCode: "640399",
      gstRateBps: 500,
      indiaRetailPriceInr: 2499,
      packedWeightGrams: 900,
      packedLengthCm: 32,
      packedWidthCm: 22,
      packedHeightCm: 12,
    },
    {
      status: "published",
      sizes: ["38"],
      inventory: { "38": 0 },
      madeToOrder: true,
    },
    {
      status: "draft",
      sizes: ["39"],
      inventory: { "39": 0 },
    },
  ]);

  assert.deepEqual(result, {
    total: 3,
    published: 2,
    draft: 1,
    otherStatus: 0,
    publishedWithoutStock: 0,
    taxReady: 1,
    taxIncomplete: 2,
    parcelReady: 1,
    parcelIncomplete: 2,
  });
});

test("published products without stock are flagged unless explicitly made to order", () => {
  const result = summarizeProductAudit([
    { status: "published", sizes: ["40"], inventory: { "40": 0 } },
    { status: "published", sizes: ["41"], inventory: { "41": 0 }, madeToOrder: true },
    { status: "archived" },
  ]);

  assert.equal(result.publishedWithoutStock, 1);
  assert.equal(result.otherStatus, 1);
});
