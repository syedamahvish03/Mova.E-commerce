import { HttpError } from "./orderService.mjs";

function moneyToPaise(value, label) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
    throw new HttpError(409, `${label} is not configured with a valid INR retail price.`);
  }
  return Math.round((amount + Number.EPSILON) * 100);
}

function calculateInclusiveTax(grossPaise, gstRateBps) {
  if (!Number.isInteger(gstRateBps) || gstRateBps < 0 || gstRateBps > 10000) {
    throw new HttpError(409, "A product has an invalid confirmed GST rate. Verify its tax classification before checkout.");
  }
  return Math.round(grossPaise * gstRateBps / (10000 + gstRateBps));
}

export function createIndiaTaxInclusivePreview(items, products, supplyStateCode, supplierStateCode = process.env.GST_REGISTRATION_STATE_CODE) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 30 || !(products instanceof Map)) {
    throw new HttpError(400, "India pricing preview requires valid cart items and product records.");
  }

  const stateCode = String(supplyStateCode ?? "").trim();
  const validStateCodes = new Set(["01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","16","17","18","19","20","21","22","23","24","25","26","27","28","29","30","31","32","33","34","35","36","37","38","97"]);
  const sellerStateCode = String(supplierStateCode ?? "").trim();
  if (!validStateCodes.has(stateCode)) throw new HttpError(400, "Select a valid Indian state or union territory before reviewing GST.");
  if (!validStateCodes.has(sellerStateCode)) throw new HttpError(409, "India GST preview requires the verified seller GST registration state code.");
  const intraState = stateCode === sellerStateCode;
  const lines = items.map((item) => {
    const product = products.get(item.productId);
    if (!product || product.status !== "published") {
      throw new HttpError(409, "A selected product is no longer available.");
    }
    const hsnCode = String(product.hsnCode ?? "").trim();
    if (!/^(?:\d{4}|\d{6}|\d{8})$/.test(hsnCode)) {
      throw new HttpError(409, `Add a verified 4, 6 or 8 digit HSN code for ${String(product.name ?? "every selected product")}.`);
    }
    const gstRateBps = Number(product.gstRateBps);
    if (!Number.isInteger(gstRateBps) || gstRateBps < 0 || gstRateBps > 10000) {
      throw new HttpError(409, `Add the confirmed GST rate for ${String(product.name ?? "every selected product")}.`);
    }
    const unitGrossPaise = moneyToPaise(product.indiaRetailPriceInr, String(product.name ?? "Product"));
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      throw new HttpError(400, "India pricing quantities must be between 1 and 10.");
    }
    const lineGrossPaise = unitGrossPaise * quantity;
    const taxIncludedPaise = calculateInclusiveTax(lineGrossPaise, gstRateBps);
    const cgstPaise = intraState ? Math.round(taxIncludedPaise / 2) : 0;
    const sgstPaise = intraState ? taxIncludedPaise - cgstPaise : 0;
    const igstPaise = intraState ? 0 : taxIncludedPaise;
    return {
      productId: item.productId,
      name: String(product.name ?? "MOVA footwear"),
      hsnCode,
      gstRateBps,
      quantity,
      unitPriceInr: unitGrossPaise / 100,
      lineTotalInr: lineGrossPaise / 100,
      taxIncludedInr: taxIncludedPaise / 100,
      cgstInr: cgstPaise / 100,
      sgstInr: sgstPaise / 100,
      igstInr: igstPaise / 100,
      taxableValueInr: (lineGrossPaise - taxIncludedPaise) / 100,
    };
  });

  const subtotalPaise = lines.reduce((sum, line) => sum + Math.round(line.lineTotalInr * 100), 0);
  const taxPaise = lines.reduce((sum, line) => sum + Math.round(line.taxIncludedInr * 100), 0);
  return {
    country: "IN",
    stateCode,
    supplyType: intraState ? "intra_state" : "inter_state",
    currency: "INR",
    pricingMode: "tax_inclusive",
    items: lines,
    subtotal: subtotalPaise / 100,
    taxIncluded: taxPaise / 100,
    cgst: lines.reduce((sum, line) => sum + Math.round(line.cgstInr * 100), 0) / 100,
    sgst: lines.reduce((sum, line) => sum + Math.round(line.sgstInr * 100), 0) / 100,
    igst: lines.reduce((sum, line) => sum + Math.round(line.igstInr * 100), 0) / 100,
    taxableValue: (subtotalPaise - taxPaise) / 100,
    total: subtotalPaise / 100,
    shipping: null,
    shippingStatus: "quote_separately_using_india_carrier_rates",
    checkoutReady: false,
    notice: "Product prices include the configured GST. Shipping is quoted separately. This preview is not an order or tax invoice.",
  };
}
