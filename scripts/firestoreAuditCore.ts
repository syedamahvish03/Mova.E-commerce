export type ProductAuditRecord = {
  status?: unknown;
  sizes?: unknown;
  inventory?: unknown;
  madeToOrder?: unknown;
  hsnCode?: unknown;
  gstRateBps?: unknown;
  indiaRetailPriceInr?: unknown;
  packedWeightGrams?: unknown;
  packedLengthCm?: unknown;
  packedWidthCm?: unknown;
  packedHeightCm?: unknown;
};

function positiveNumber(value: unknown): boolean {
  return Number.isFinite(Number(value)) && Number(value) > 0;
}

export function summarizeProductAudit(products: ProductAuditRecord[]) {
  const summary = {
    total: products.length,
    published: 0,
    draft: 0,
    otherStatus: 0,
    publishedWithoutStock: 0,
    taxReady: 0,
    taxIncomplete: 0,
    parcelReady: 0,
    parcelIncomplete: 0,
  };

  for (const product of products) {
    const status = String(product.status ?? "missing").toLowerCase();
    if (status === "published") summary.published += 1;
    else if (status === "draft") summary.draft += 1;
    else summary.otherStatus += 1;

    const sizes = Array.isArray(product.sizes) ? product.sizes.map(String) : [];
    const inventory = product.inventory && typeof product.inventory === "object"
      ? product.inventory as Record<string, unknown>
      : {};
    const hasStock = sizes.some((size) => Number.isSafeInteger(Number(inventory[size])) && Number(inventory[size]) > 0);
    if (status === "published" && !hasStock && product.madeToOrder !== true) {
      summary.publishedWithoutStock += 1;
    }

    const taxReady = /^\d{4,8}$/.test(String(product.hsnCode ?? ""))
      && [500, 1800].includes(Number(product.gstRateBps))
      && positiveNumber(product.indiaRetailPriceInr);
    if (taxReady) summary.taxReady += 1;
    else summary.taxIncomplete += 1;

    const parcelReady = [
      product.packedWeightGrams,
      product.packedLengthCm,
      product.packedWidthCm,
      product.packedHeightCm,
    ].every(positiveNumber);
    if (parcelReady) summary.parcelReady += 1;
    else summary.parcelIncomplete += 1;
  }

  return summary;
}
