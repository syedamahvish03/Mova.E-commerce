import { createHash, randomUUID } from "node:crypto";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new HttpError(503, `Commerce configuration is incomplete: ${name}.`);
  return value;
}

function parseJsonEnv(name, fallback) {
  const raw = process.env[name];
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(503, `Commerce configuration ${name} must be valid JSON.`);
  }
}

export function readCommerceConfig({ requireCod = false, requireLiveOrders = false } = {}) {
  const currency = requiredEnv("STORE_CURRENCY").toUpperCase();
  const originCountry = requiredEnv("STORE_ORIGIN_COUNTRY").toUpperCase();
  if (!/^[A-Z]{2}$/.test(originCountry)) {
    throw new HttpError(503, "STORE_ORIGIN_COUNTRY must be a two-letter ISO country code.");
  }
  const brandCode = (process.env.STORE_BRAND_CODE || "MOVA").trim().toUpperCase();
  if (!/^[A-Z0-9_-]{2,12}$/.test(brandCode)) {
    throw new HttpError(503, "STORE_BRAND_CODE must be 2–12 uppercase letters, numbers, hyphens, or underscores.");
  }
  if (currency !== "EUR") {
    throw new HttpError(503, "STORE_CURRENCY must remain EUR while the catalogue and order settlement are EUR.");
  }

  const allowedCountries = requiredEnv("ALLOWED_SHIPPING_COUNTRIES")
    .split(",")
    .map((value) => value.trim().toUpperCase())
    .filter(Boolean);
  if (
    allowedCountries.length === 0 ||
    allowedCountries.some((country) => !/^[A-Z]{2}$/.test(country)) ||
    new Set(allowedCountries).size !== allowedCountries.length
  ) {
    throw new HttpError(503, "ALLOWED_SHIPPING_COUNTRIES must contain unique two-letter country codes.");
  }

  const activeCountriesRaw = process.env.ACTIVE_SHIPPING_COUNTRIES;
  const activeCountries = activeCountriesRaw === undefined
    ? [...allowedCountries]
    : activeCountriesRaw.split(",").map((value) => value.trim().toUpperCase()).filter(Boolean);
  if (activeCountries.some((country) => !allowedCountries.includes(country)) || new Set(activeCountries).size !== activeCountries.length) {
    throw new HttpError(503, "ACTIVE_SHIPPING_COUNTRIES must contain unique countries from ALLOWED_SHIPPING_COUNTRIES.");
  }
  const rawShippingRates = parseJsonEnv("SHIPPING_RATES_JSON", null);
  let shippingRates = null;
  if (rawShippingRates !== null) {
    if (!rawShippingRates || typeof rawShippingRates !== "object" || Array.isArray(rawShippingRates)) throw new HttpError(503, "SHIPPING_RATES_JSON must be an object with standard and express rates.");
    shippingRates = { standard: Number(rawShippingRates.standard), express: Number(rawShippingRates.express) };
    if (Object.values(shippingRates).some((rate) => !Number.isFinite(rate) || rate < 0)) throw new HttpError(503, "SHIPPING_RATES_JSON standard and express rates must be finite, non-negative amounts.");
  }
  const countryShippingRates = parseJsonEnv("COUNTRY_SHIPPING_RATES_JSON", {});
  const countryTaxRateBps = parseJsonEnv("COUNTRY_TAX_RATE_BPS_JSON", {});
  if (!countryShippingRates || typeof countryShippingRates !== "object" || Array.isArray(countryShippingRates) || !countryTaxRateBps || typeof countryTaxRateBps !== "object" || Array.isArray(countryTaxRateBps)) {
    throw new HttpError(503, "Country-specific shipping and tax settings must be valid JSON objects.");
  }
  const complianceApprovedCountries = (process.env.COUNTRY_COMPLIANCE_APPROVED ?? "").split(",").map((value) => value.trim().toUpperCase()).filter(Boolean);
  if (new Set(complianceApprovedCountries).size !== complianceApprovedCountries.length || complianceApprovedCountries.some((country) => !allowedCountries.includes(country))) {
    throw new HttpError(503, "COUNTRY_COMPLIANCE_APPROVED must contain unique countries from ALLOWED_SHIPPING_COUNTRIES.");
  }
  for (const country of activeCountries) {
    const rates = activeCountriesRaw === undefined ? (countryShippingRates[country] ?? (activeCountries.length === 1 ? shippingRates : null)) : countryShippingRates[country];
    const tax = activeCountriesRaw === undefined ? (countryTaxRateBps[country] ?? (activeCountries.length === 1 ? process.env.TAX_RATE_BPS : null)) : countryTaxRateBps[country];
    if (activeCountriesRaw !== undefined && !complianceApprovedCountries.includes(country)) throw new HttpError(503, `Market ${country} cannot be activated before its tax, customs and consumer-compliance review is recorded.`);
    if (!rates || typeof rates !== "object" || Array.isArray(rates) || ["standard", "express"].some((method) => !Number.isFinite(Number(rates[method])) || Number(rates[method]) < 0)) {
      throw new HttpError(503, `Configure verified standard and express shipping rates for active market ${country}.`);
    }
    if (!/^\d+$/.test(String(tax ?? "")) || !Number.isInteger(Number(tax)) || Number(tax) < 0 || Number(tax) > 10000) {
      throw new HttpError(503, `Configure a verified tax rate from 0 to 10000 basis points for active market ${country}.`);
    }
  }
  for (const [country, rates] of Object.entries(countryShippingRates)) {
    if (!allowedCountries.includes(country) || !rates || typeof rates !== "object" || Array.isArray(rates) ||
        ["standard", "express"].some((method) => !Number.isFinite(Number(rates[method])) || Number(rates[method]) < 0)) {
      throw new HttpError(503, `COUNTRY_SHIPPING_RATES_JSON contains invalid settings for ${country}.`);
    }
  }
  for (const [country, tax] of Object.entries(countryTaxRateBps)) {
    if (!allowedCountries.includes(country) || !/^\d+$/.test(String(tax)) ||
        !Number.isInteger(Number(tax)) || Number(tax) < 0 || Number(tax) > 10000) {
      throw new HttpError(503, `COUNTRY_TAX_RATE_BPS_JSON contains an invalid tax rate for ${country}.`);
    }
  }

  const countryCurrencies = parseJsonEnv("COUNTRY_CURRENCY_MAP_JSON", {});
  if (!countryCurrencies || typeof countryCurrencies !== "object" || Array.isArray(countryCurrencies)) {
    throw new HttpError(503, "COUNTRY_CURRENCY_MAP_JSON must be a JSON object.");
  }
  for (const country of allowedCountries) {
    if (!/^[A-Z]{3}$/.test(String(countryCurrencies[country] ?? ""))) {
      throw new HttpError(503, `COUNTRY_CURRENCY_MAP_JSON must define a three-letter currency for ${country}.`);
    }
  }
  for (const [country, code] of Object.entries(countryCurrencies)) {
    if (!allowedCountries.includes(country) || !/^[A-Z]{3}$/.test(String(code))) {
      throw new HttpError(503, `COUNTRY_CURRENCY_MAP_JSON contains invalid settings for ${country}.`);
    }
  }

  const codValue = process.env.COD_ENABLED;
  if (codValue !== undefined && codValue !== "true" && codValue !== "false") {
    throw new HttpError(503, "COD_ENABLED must be either true or false.");
  }
  const codEnabled = codValue === "true";
  const liveOrdersValue = process.env.LIVE_ORDERS_ENABLED;
  if (liveOrdersValue !== undefined && liveOrdersValue !== "true" && liveOrdersValue !== "false") {
    throw new HttpError(503, "LIVE_ORDERS_ENABLED must be either true or false.");
  }
  const liveOrdersEnabled = liveOrdersValue === "true";
  if (requireLiveOrders && !liveOrdersEnabled) {
    throw new HttpError(503, "Live order acceptance is disabled until the store is approved for launch.");
  }
  const codAllowedCountries = (process.env.COD_ALLOWED_COUNTRIES ?? "")
    .split(",").map((value) => value.trim().toUpperCase()).filter(Boolean);
  if (new Set(codAllowedCountries).size !== codAllowedCountries.length ||
      codAllowedCountries.some((country) => !allowedCountries.includes(country))) {
    throw new HttpError(503, "COD_ALLOWED_COUNTRIES must contain unique countries from ALLOWED_SHIPPING_COUNTRIES.");
  }
  if (codEnabled && codAllowedCountries.length === 0) {
    throw new HttpError(503, "COD_ALLOWED_COUNTRIES must list at least one verified COD destination when COD_ENABLED=true.");
  }
  if (requireCod && !codEnabled) throw new HttpError(503, "Cash on delivery is not enabled for this store.");

  const countryDeliveryEstimates = parseJsonEnv("COUNTRY_DELIVERY_ESTIMATES_JSON", {});
  if (!countryDeliveryEstimates || typeof countryDeliveryEstimates !== "object" || Array.isArray(countryDeliveryEstimates)) {
    throw new HttpError(503, "COUNTRY_DELIVERY_ESTIMATES_JSON must be a JSON object.");
  }
  for (const country of activeCountries) {
    const estimate = countryDeliveryEstimates[country];
    if (!estimate || typeof estimate !== "object" || Array.isArray(estimate) ||
        ["standard", "express"].some((method) => typeof estimate[method] !== "string" || !estimate[method].trim())) {
      throw new HttpError(503, `COUNTRY_DELIVERY_ESTIMATES_JSON must define standard and express estimates for ${country}.`);
    }
  }
  for (const country of Object.keys(countryDeliveryEstimates)) {
    if (!allowedCountries.includes(country)) {
      throw new HttpError(503, `COUNTRY_DELIVERY_ESTIMATES_JSON contains an unapproved country: ${country}.`);
    }
  }

  const taxRateBpsRaw = process.env.TAX_RATE_BPS?.trim() ?? "";
  const taxRateBps = taxRateBpsRaw === "" ? null : Number(taxRateBpsRaw);
  if (taxRateBpsRaw !== "" && (!/^\d+$/.test(taxRateBpsRaw) || !Number.isInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > 10000)) {
    throw new HttpError(503, "TAX_RATE_BPS must be an integer from 0 to 10000.");
  }

  const promoCodes = parseJsonEnv("PROMO_CODES_JSON", {});
  if (!promoCodes || typeof promoCodes !== "object" || Array.isArray(promoCodes)) {
    throw new HttpError(503, "PROMO_CODES_JSON must be an object keyed by promotion code.");
  }

  const deliveryEstimates = parseJsonEnv("DELIVERY_ESTIMATES_JSON", {
    standard: "Delivery estimate to be confirmed",
    express: "Delivery estimate to be confirmed",
  });
  if (
    !deliveryEstimates ||
    typeof deliveryEstimates !== "object" ||
    Array.isArray(deliveryEstimates) ||
    ["standard", "express"].some((method) =>
      typeof deliveryEstimates[method] !== "string" || !deliveryEstimates[method].trim()
    )
  ) {
    throw new HttpError(503, "DELIVERY_ESTIMATES_JSON must provide non-empty standard and express descriptions.");
  }

  return {
    currency,
    originCountry,
    brandCode,
    allowedCountries,
    activeCountries,
    shippingRates,
    countryShippingRates,
    taxRateBps,
    countryTaxRateBps,
    countryCurrencies,
    complianceApprovedCountries,
    countryDeliveryEstimates,
    codEnabled,
    liveOrdersEnabled,
    codAllowedCountries,
    promoCodes,
    deliveryEstimates,
  };
}

const FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
let fxCache = {};

async function addDisplayCurrency(quote, country, currency, config) {
  if (currency === "EUR") {
    return {
      ...quote,
      displayCurrency: "EUR",
      displayRate: 1,
      displayRateDate: null,
      displayConversionAvailable: true,
      displaySubtotal: quote.subtotal,
      displayDiscount: quote.discount,
      displayShipping: quote.shipping,
      displayTax: quote.tax,
      displayTotal: quote.total,
      codAvailable: config.codEnabled && config.codAllowedCountries.includes(country),
    };
  }
  const cachedRate = fxCache[currency];
  let rate = cachedRate && Date.now() - cachedRate.fetchedAt < FX_CACHE_TTL_MS ? cachedRate.rate : 0;
  let rateDate = rate ? cachedRate.date : "";
  if (!rate) {
    try {
      const response = await fetch(`https://api.frankfurter.dev/v2/rate/eur/${encodeURIComponent(currency.toLowerCase())}`, {
        signal: AbortSignal.timeout(5000),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("FX reference service unavailable.");
      const payload = await response.json();
      const fetchedRate = Number(payload?.rate);
      if (!Number.isFinite(fetchedRate) || fetchedRate <= 0 || payload?.base !== "EUR" ||
          payload?.quote !== currency || !/^\d{4}-\d{2}-\d{2}$/.test(String(payload?.date ?? ""))) {
        throw new Error("FX reference response was invalid.");
      }
      fxCache[currency] = { rate: fetchedRate, date: payload.date, fetchedAt: Date.now() };
      rate = fetchedRate;
      rateDate = payload.date;
    } catch {
      rate = 0;
    }
  }
  const available = Number.isFinite(rate) && rate > 0;
  const displayRate = available ? rate : 1;
  const displayCurrency = available ? currency : "EUR";
  const convert = (amount) => {
    const converted = amount * displayRate;
    const digits = new Intl.NumberFormat("en", { style: "currency", currency: displayCurrency }).resolvedOptions().maximumFractionDigits;
    const factor = 10 ** digits;
    return Math.round((converted + Number.EPSILON) * factor) / factor;
  };
  return {
    ...quote,
    displayCurrency,
    displayRate,
    displayRateDate: available ? rateDate : null,
    displayConversionAvailable: available,
    codAvailable: config.codEnabled && config.codAllowedCountries.includes(country),
    displaySubtotal: convert(quote.subtotal),
    displayDiscount: convert(quote.discount),
    displayShipping: convert(quote.shipping),
    displayTax: convert(quote.tax),
    displayTotal: convert(quote.total),
  };
}

export function validateCheckoutInput(body) {
  if (!body || !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
    throw new HttpError(400, "Add between 1 and 30 items to your bag.");
  }
  const items = body.items.map((item) => {
    const productId = String(item?.productId ?? "").trim();
    const size = String(item?.size ?? "").trim();
    const quantity = Number(item?.quantity ?? item?.qty);
    const colorId = item?.colorId == null ? "" : String(item.colorId).trim();
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(productId)) throw new HttpError(400, "A cart item has an invalid product ID.");
    if (!size || size.length > 40) throw new HttpError(400, "Choose a valid size for every item.");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) throw new HttpError(400, "Item quantity must be between 1 and 10.");
    return { productId, size, quantity, colorId };
  });

  const address = body.shippingAddress ?? body.address;
  const shippingAddress = {
    firstName: String(address?.firstName ?? "").trim(),
    lastName: String(address?.lastName ?? "").trim(),
    street: String(address?.street ?? address?.line1 ?? "").trim(),
    city: String(address?.city ?? "").trim(),
    postal: String(address?.postal ?? address?.postalCode ?? "").trim(),
    country: String(address?.country ?? "").trim().toUpperCase(),
    stateCode: String(address?.stateCode ?? "").trim(),
    phone: String(address?.phone ?? "").trim(),
  };
  if (["firstName", "lastName", "street", "city", "postal", "country", "phone"].some((field) => !shippingAddress[field])) {
    throw new HttpError(400, "Complete every required shipping-address field.");
  }
  const fieldLimits = {
    firstName: 80,
    lastName: 80,
    street: 180,
    city: 100,
    postal: 24,
    country: 2,
    phone: 32,
  };
  for (const [field, maximum] of Object.entries(fieldLimits)) {
    if (shippingAddress[field].length > maximum) {
      throw new HttpError(400, `The shipping address ${field} field is too long.`);
    }
  }
  if (!/^[A-Z]{2}$/.test(shippingAddress.country)) {
    throw new HttpError(400, "Enter the two-letter country code for delivery.");
  }
  if (shippingAddress.country === "IN" && shippingAddress.stateCode && !/^(?:0[1-9]|[1-3][0-8]|97)$/.test(shippingAddress.stateCode)) throw new HttpError(400, "Enter a valid Indian state or union-territory code.");
  if (!/^[+0-9(). -]{7,32}$/.test(shippingAddress.phone)) {
    throw new HttpError(400, "Enter a valid delivery phone number.");
  }

  const shippingMethod = String(body.shippingMethod ?? "standard");
  if (shippingMethod !== "standard" && shippingMethod !== "express") {
    throw new HttpError(400, "Choose a supported shipping method.");
  }
  const promoCode = String(body.promoCode ?? "").trim().toUpperCase().slice(0, 32);
  return { items, shippingAddress, shippingMethod, promoCode };
}

export function computeQuote(input, products, config) {
  if (!config.allowedCountries.includes(input.shippingAddress.country) || !config.activeCountries.includes(input.shippingAddress.country)) {
    throw new HttpError(400, "Checkout is not yet available for this destination. Please contact MOVA for availability.");
  }

  const lines = [];
  const requestedStock = new Map();
  let subtotalCents = 0;

  for (const item of input.items) {
    const product = products.get(item.productId);
    if (!product || product.status !== "published") {
      throw new HttpError(409, "One of the selected products is no longer available.");
    }
    if (!Array.isArray(product.sizes) || !product.sizes.includes(item.size)) {
      throw new HttpError(409, `${product.name ?? "A product"} is not available in the selected size.`);
    }
    const colors = Array.isArray(product.colors) ? product.colors : [];
    const selectedColor = item.colorId
      ? colors.find((color) => color.id === item.colorId)
      : colors[0];
    if (item.colorId && !selectedColor) throw new HttpError(409, "One of the selected product colours is no longer available.");

    const unitPriceCents = Math.round(Number(product.price) * 100);
    if (!Number.isFinite(unitPriceCents) || unitPriceCents < 0) {
      throw new HttpError(409, "A product has an invalid catalogue price.");
    }
    const isMadeToOrder = product.madeToOrder === true || product.availability === "made-to-order";
    if (!isMadeToOrder) {
      const stockKey = `${item.productId}::${item.size}`;
      requestedStock.set(stockKey, (requestedStock.get(stockKey) ?? 0) + item.quantity);
    }
    const image = Array.isArray(product.images) ? String(product.images[0] ?? "") : "";
    const line = {
      productId: item.productId,
      name: String(product.name ?? "MOVA footwear"),
      colorName: String(selectedColor?.name ?? "Selected colour"),
      size: item.size,
      qty: item.quantity,
      price: unitPriceCents / 100,
      image,
    };
    lines.push(line);
    subtotalCents += unitPriceCents * item.quantity;
  }

  for (const [stockKey, quantity] of requestedStock) {
    const [productId, size] = stockKey.split("::");
    const product = products.get(productId);
    const available = Number(product?.inventory?.[size] ?? 0);
    if (!Number.isInteger(available) || available < quantity) {
      throw new HttpError(409, `Insufficient stock for ${product?.name ?? "a selected product"} in size ${size}.`);
    }
  }

  let discountCents = 0;
  if (input.promoCode) {
    const promotion = config.promoCodes[input.promoCode];
    if (!promotion || promotion.active !== true) throw new HttpError(400, "This promotion code is not valid.");
    if (promotion.type === "percent") {
      const percent = Number(promotion.value);
      if (!Number.isFinite(percent) || percent <= 0 || percent > 100) throw new HttpError(503, "A promotion is configured incorrectly.");
      discountCents = Math.round(subtotalCents * percent / 100);
    } else if (promotion.type === "fixed") {
      const fixedCents = Math.round(Number(promotion.value) * 100);
      if (!Number.isFinite(fixedCents) || fixedCents < 0) throw new HttpError(503, "A promotion is configured incorrectly.");
      discountCents = Math.min(subtotalCents, fixedCents);
    } else {
      throw new HttpError(503, "A promotion is configured incorrectly.");
    }
  }

  const countryRates = config.countryShippingRates[input.shippingAddress.country] ?? config.shippingRates;
  const shippingCents = Math.round(Number(countryRates[input.shippingMethod]) * 100);
  if (!Number.isFinite(shippingCents) || shippingCents < 0) throw new HttpError(503, "A shipping rate is configured incorrectly.");
  const taxableCents = Math.max(0, subtotalCents - discountCents + shippingCents);
  const countryTaxRateBps = config.countryTaxRateBps[input.shippingAddress.country] ?? config.taxRateBps;
  const taxCents = Math.round(taxableCents * countryTaxRateBps / 10000);
  const totalCents = taxableCents + taxCents;

  return {
    items: lines,
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    shipping: shippingCents / 100,
    tax: taxCents / 100,
    total: totalCents / 100,
    currency: config.currency,
    deliveryEstimate: String(config.countryDeliveryEstimates[input.shippingAddress.country][input.shippingMethod]),
  };
}

async function readProducts(db, items) {
  const ids = [...new Set(items.map((item) => item.productId))];
  const snapshots = await Promise.all(ids.map((id) => db.collection("products").doc(id).get()));
  const products = new Map();
  snapshots.forEach((snapshot, index) => {
    if (snapshot.exists) products.set(ids[index], snapshot.data());
  });
  return products;
}

export async function createCheckoutQuote(db, body) {
  const input = validateCheckoutInput(body);
  const config = readCommerceConfig();
  const products = await readProducts(db, input.items);
  const quote = computeQuote(input, products, config);
  return addDisplayCurrency(quote, input.shippingAddress.country, config.countryCurrencies[input.shippingAddress.country], config);
}

export async function createCashOnDeliveryOrder({ db, uid, email, body, idempotencyKey }) {
  const input = validateCheckoutInput(body);
  const config = readCommerceConfig({ requireCod: true, requireLiveOrders: true });
  if (!config.codAllowedCountries.includes(input.shippingAddress.country) || !config.activeCountries.includes(input.shippingAddress.country)) {
    throw new HttpError(400, "Cash on delivery is not available for the selected destination.");
  }
  if (!/^[A-Za-z0-9_-]{12,100}$/.test(String(idempotencyKey ?? ""))) {
    throw new HttpError(400, "A valid Idempotency-Key header is required.");
  }

  const requestHash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
  const orderId = randomUUID();
  const orderNumber = `${config.brandCode}-${orderId.slice(0, 8).toUpperCase()}`;
  const userOrderRef = db.doc(`users/${uid}/orders/${orderId}`);
  const globalOrderRef = db.doc(`orders/${orderId}`);
  const idempotencyRef = db.doc(`users/${uid}/idempotency/${idempotencyKey}`);
  const uniqueProductIds = [...new Set(input.items.map((item) => item.productId))];

  return db.runTransaction(async (transaction) => {
    const existingIdempotency = await transaction.get(idempotencyRef);
    if (existingIdempotency.exists) {
      if (existingIdempotency.data().requestHash !== requestHash) {
        throw new HttpError(409, "This Idempotency-Key was already used for a different checkout request.");
      }
      const existingOrderId = existingIdempotency.data().orderId;
      const existingOrderRef = db.doc(`users/${uid}/orders/${existingOrderId}`);
      const existingOrder = await transaction.get(existingOrderRef);
      if (existingOrder.exists) return { ...existingOrder.data(), reused: true };
      throw new HttpError(409, "The previous order request is still being reconciled. Please contact support.");
    }

    const productRefs = uniqueProductIds.map((id) => db.doc(`products/${id}`));
    const productSnapshots = await Promise.all(productRefs.map((ref) => transaction.get(ref)));
    const products = new Map();
    productSnapshots.forEach((snapshot, index) => {
      if (snapshot.exists) products.set(uniqueProductIds[index], snapshot.data());
    });
    const quote = computeQuote(input, products, config);

    const stockUpdates = new Map();
    for (const item of input.items) {
      const product = products.get(item.productId);
      if (product.madeToOrder === true || product.availability === "made-to-order") continue;
      const current = stockUpdates.get(item.productId) ?? { ...(product.inventory ?? {}) };
      current[item.size] = Number(current[item.size] ?? 0) - item.quantity;
      stockUpdates.set(item.productId, current);
    }

    const now = new Date().toISOString();
    const address = {
      id: randomUUID(),
      label: "Delivery",
      ...input.shippingAddress,
    };
    const order = {
      id: orderId,
      uid,
      number: orderNumber,
      placedAt: now,
      status: "confirmed",
      items: quote.items,
      subtotal: quote.subtotal,
      shipping: quote.shipping,
      discount: quote.discount,
      tax: quote.tax,
      total: quote.total,
      currency: quote.currency,
      address,
      deliveryEstimate: quote.deliveryEstimate,
      customerEmail: String(email ?? ""),
      paymentMethod: "cash_on_delivery",
      paymentStatus: "pending",
      createdAt: now,
      updatedAt: now,
    };

    for (const [productId, inventory] of stockUpdates) {
      transaction.update(db.doc(`products/${productId}`), {
        inventory,
        lastUpdated: now,
      });
    }
    transaction.create(userOrderRef, order);
    transaction.create(globalOrderRef, order);
    transaction.create(idempotencyRef, { orderId, requestHash, createdAt: now });
    return order;
  });
}


export async function updateOrderStatus({ db, orderId, status, actorUid = "system" }) {
  const allowed = new Set(["confirmed", "processing", "in-preparation", "shipped", "out-for-delivery", "delivered", "cancelled"]);
  if (!allowed.has(status)) throw new HttpError(400, "Choose a valid order status.");
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(orderId)) throw new HttpError(400, "Invalid order ID.");

  const globalOrderRef = db.doc(`orders/${orderId}`);
  return db.runTransaction(async (transaction) => {
    const globalSnapshot = await transaction.get(globalOrderRef);
    if (!globalSnapshot.exists) throw new HttpError(404, "Order not found.");
    const order = globalSnapshot.data();
    const userOrderRef = db.doc(`users/${order.uid}/orders/${orderId}`);
    const userSnapshot = await transaction.get(userOrderRef);
    if (!userSnapshot.exists) throw new HttpError(409, "Customer order record is missing.");

    const currentStatus = String(order.status ?? "confirmed");
    const transitions = {
      confirmed: new Set(["processing", "cancelled"]),
      processing: new Set(["in-preparation", "cancelled"]),
      "in-preparation": new Set(["shipped", "cancelled"]),
      shipped: new Set(["out-for-delivery"]),
      "out-for-delivery": new Set(["delivered"]),
      delivered: new Set(),
      cancelled: new Set(),
    };
    if (currentStatus !== status && !transitions[currentStatus]?.has(status)) {
      throw new HttpError(409, `Order cannot move from ${currentStatus} to ${status}.`);
    }
    if (currentStatus === status) return { ...order, id: orderId };

    // Never let an unpaid online order enter fulfilment. COD is the only
    // supported exception because its payment is collected by the carrier.
    const fulfilmentStatuses = new Set(["processing", "in-preparation", "shipped", "out-for-delivery", "delivered"]);
    if (
      fulfilmentStatuses.has(status) &&
      order.paymentMethod !== "cash_on_delivery" &&
      order.paymentStatus !== "paid"
    ) {
      throw new HttpError(409, "Online payment must be verified before an order can enter fulfilment.");
    }

    const stockUpdates = new Map();
    if (status === "cancelled") {
      const items = Array.isArray(order.items) ? order.items : [];
      const productIds = [...new Set(items.map((item) => String(item.productId)))];
      const productRefs = productIds.map((id) => db.doc(`products/${id}`));
      const productSnapshots = await Promise.all(productRefs.map((ref) => transaction.get(ref)));
      const products = new Map();
      productSnapshots.forEach((snapshot, index) => {
        if (snapshot.exists) products.set(productIds[index], snapshot.data());
      });
      for (const item of items) {
        const product = products.get(String(item.productId));
        if (!product || product.madeToOrder === true || product.availability === "made-to-order") continue;
        const inventory = stockUpdates.get(String(item.productId)) ?? { ...(product.inventory ?? {}) };
        const size = String(item.size);
        inventory[size] = Number(inventory[size] ?? 0) + Number(item.qty ?? item.quantity ?? 0);
        stockUpdates.set(String(item.productId), inventory);
      }
    }

    const now = new Date().toISOString();
    for (const [productId, inventory] of stockUpdates) {
      transaction.update(db.doc(`products/${productId}`), { inventory, lastUpdated: now });
    }
    const statusEvent = {
      id: randomUUID(),
      from: currentStatus,
      to: status,
      actorUid: String(actorUid),
      at: now,
    };
    const patch = {
      status,
      statusHistory: [...(Array.isArray(order.statusHistory) ? order.statusHistory : []), statusEvent],
      updatedAt: now,
    };
    transaction.update(globalOrderRef, patch);
    transaction.update(userOrderRef, patch);
    transaction.create(db.doc(`auditEvents/${statusEvent.id}`), {
      type: "order.status_changed",
      orderId,
      customerUid: order.uid,
      ...statusEvent,
    });
    return { ...order, ...patch, id: orderId };
  });
}


/** Record cash collection only after a COD order has been marked delivered. */
export async function markCashOnDeliveryCollected({ db, orderId, actorUid = "system" }) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(String(orderId ?? ""))) {
    throw new HttpError(400, "Invalid order ID.");
  }

  const globalOrderRef = db.doc(`orders/${orderId}`);
  return db.runTransaction(async (transaction) => {
    const globalSnapshot = await transaction.get(globalOrderRef);
    if (!globalSnapshot.exists) throw new HttpError(404, "Order not found.");
    const order = globalSnapshot.data();
    const userOrderRef = db.doc(`users/${order.uid}/orders/${orderId}`);
    const userSnapshot = await transaction.get(userOrderRef);
    if (!userSnapshot.exists) throw new HttpError(409, "Customer order record is missing.");
    if (order.paymentMethod !== "cash_on_delivery") {
      throw new HttpError(409, "Cash collection can only be recorded for cash-on-delivery orders.");
    }
    if (order.status !== "delivered") {
      throw new HttpError(409, "Mark the order as delivered before recording cash collection.");
    }
    if (order.paymentStatus === "paid") return { ...order, id: orderId, alreadyCollected: true };

    const now = new Date().toISOString();
    const event = {
      id: randomUUID(),
      type: "order.cash_collected",
      orderId,
      customerUid: order.uid,
      actorUid: String(actorUid),
      amount: Number(order.total ?? 0),
      currency: String(order.currency ?? "EUR"),
      at: now,
    };
    const patch = { paymentStatus: "paid", paymentCollectedAt: now, updatedAt: now };
    transaction.update(globalOrderRef, patch);
    transaction.update(userOrderRef, patch);
    transaction.create(db.doc(`auditEvents/${event.id}`), event);
    return { ...order, ...patch, id: orderId };
  });
}
