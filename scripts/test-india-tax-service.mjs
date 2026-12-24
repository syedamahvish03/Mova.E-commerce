import assert from "node:assert/strict";
import test from "node:test";
import { createIndiaTaxInclusivePreview } from "../server/indiaTaxService.mjs";
import { HttpError } from "../server/orderService.mjs";

const product = {
  status: "published",
  name: "Test leather footwear",
  hsnCode: "640399",
  gstRateBps: 1800,
  indiaRetailPriceInr: 1180,
};

test("India preview extracts GST from tax-inclusive SKU prices without adding it twice", () => {
  const quote = createIndiaTaxInclusivePreview(
    [{ productId: "p1", quantity: 2 }],
    new Map([["p1", product]]),
  );
  assert.equal(quote.currency, "INR");
  assert.equal(quote.pricingMode, "tax_inclusive");
  assert.equal(quote.subtotal, 2360);
  assert.equal(quote.taxIncluded, 360);
  assert.equal(quote.taxableValue, 2000);
  assert.equal(quote.total, 2360);
  assert.equal(quote.shipping, null);
  assert.equal(quote.checkoutReady, false);
});

test("India preview supports different confirmed GST rates per SKU", () => {
  const second = { ...product, hsnCode: "640299", gstRateBps: 500, indiaRetailPriceInr: 105 };
  const quote = createIndiaTaxInclusivePreview(
    [{ productId: "p1", quantity: 1 }, { productId: "p2", quantity: 1 }],
    new Map([["p1", product], ["p2", second]]),
  );
  assert.equal(quote.subtotal, 1285);
  assert.equal(quote.taxIncluded, 185);
  assert.equal(quote.taxableValue, 1100);
});

test("India preview blocks missing or unverified HSN, GST and INR retail price", () => {
  for (const invalid of [
    { ...product, hsnCode: "" },
    { ...product, gstRateBps: undefined },
    { ...product, indiaRetailPriceInr: undefined },
    { ...product, hsnCode: "123" },
  ]) {
    assert.throws(
      () => createIndiaTaxInclusivePreview([{ productId: "p1", quantity: 1 }], new Map([["p1", invalid]])),
      (error) => error instanceof HttpError && error.status === 409,
    );
  }
});

test("India preview rejects unavailable products and invalid quantities", () => {
  assert.throws(
    () => createIndiaTaxInclusivePreview([{ productId: "p1", quantity: 1 }], new Map()),
    (error) => error instanceof HttpError && error.status === 409,
  );
  assert.throws(
    () => createIndiaTaxInclusivePreview([{ productId: "p1", quantity: 0 }], new Map([["p1", product]])),
    (error) => error instanceof HttpError && error.status === 400,
  );
});
