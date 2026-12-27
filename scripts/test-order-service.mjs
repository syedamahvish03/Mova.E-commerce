import assert from "node:assert/strict";
import test from "node:test";
import {
  createCashOnDeliveryOrder,
  createCheckoutQuote,
  HttpError,
  markCashOnDeliveryCollected,
  updateOrderStatus,
  readCommerceConfig,
} from "../server/orderService.mjs";

process.env.STORE_CURRENCY = "EUR";
process.env.STORE_ORIGIN_COUNTRY = "IN";
process.env.ALLOWED_SHIPPING_COUNTRIES = "IN";
delete process.env.ACTIVE_SHIPPING_COUNTRIES;
process.env.COUNTRY_CURRENCY_MAP_JSON = JSON.stringify({ IN: "INR" });
process.env.COUNTRY_DELIVERY_ESTIMATES_JSON = JSON.stringify({
  IN: { standard: "3–5 working days", express: "1–2 working days" },
});
process.env.SHIPPING_RATES_JSON = JSON.stringify({ standard: 5, express: 15 });
process.env.TAX_RATE_BPS = "1000";
process.env.LIVE_ORDERS_ENABLED = "true";
process.env.COD_ENABLED = "true";
process.env.COD_ALLOWED_COUNTRIES = "IN";
process.env.PROMO_CODES_JSON = JSON.stringify({
  MOVA10: { active: true, type: "percent", value: 10 },
});
process.env.DELIVERY_ESTIMATES_JSON = JSON.stringify({
  standard: "3–5 working days",
  express: "1–2 working days",
});

globalThis.fetch = async (url) => {
  const requested = new URL(String(url)).pathname.split("/").at(-1).toUpperCase();
  const rates = { INR: 90, USD: 1.1, AED: 3.9, SAR: 4.0, GBP: 0.85, CAD: 1.5, AUD: 1.6, SGD: 1.45 };
  return {
    ok: true,
    json: async () => ({ base: "EUR", quote: requested, date: "2026-12-22", rate: rates[requested] }),
  };
};

class FakeReference {
  constructor(path, store) {
    this.path = path;
    this.id = path.split("/").at(-1);
    this.store = store;
  }
  async get() {
    const value = this.store.get(this.path);
    return { exists: value !== undefined, id: this.id, data: () => value };
  }
}

class FakeFirestore {
  constructor(initial = {}) {
    this.store = new Map(Object.entries(initial));
  }
  doc(path) {
    return new FakeReference(path, this.store);
  }
  collection(name) {
    return { doc: (id) => this.doc(`${name}/${id}`) };
  }
  async runTransaction(callback) {
    const writes = [];
    const transaction = {
      get: async (reference) => {
        const value = this.store.get(reference.path);
        return { exists: value !== undefined, id: reference.id, data: () => value };
      },
      create: (reference, value) => writes.push({ kind: "create", path: reference.path, value }),
      update: (reference, value) => writes.push({ kind: "update", path: reference.path, value }),
    };
    const result = await callback(transaction);
    for (const write of writes) {
      if (write.kind === "create") {
        if (this.store.has(write.path)) throw new Error("already exists");
        this.store.set(write.path, structuredClone(write.value));
      } else {
        const current = this.store.get(write.path);
        if (!current) throw new Error("missing document");
        this.store.set(write.path, { ...current, ...structuredClone(write.value) });
      }
    }
    return result;
  }
}

const product = {
  id: "p01",
  name: "Test Atelier Shoe",
  slug: "test-atelier-shoe",
  status: "published",
  price: 100,
  sizes: ["42", "43"],
  colors: [{ id: "black", name: "Black" }],
  images: ["https://images.example.test/shoe.jpg"],
  inventory: { "42": 5, "43": 1 },
};

const makeRequest = (quantity = 2) => ({
  items: [{ productId: "p01", size: "42", colorId: "black", quantity, price: 0.01 }],
  shippingAddress: {
    firstName: "Test",
    lastName: "Customer",
    street: "1 Test Street",
    city: "Hyderabad",
    postal: "500001",
    country: "IN",
    phone: "+910000000000",
  },
  shippingMethod: "standard",
  promoCode: "MOVA10",
});

test("checkout quote uses Firestore prices, stock, shipping and tax", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  const quote = await createCheckoutQuote(db, makeRequest(2));

  assert.equal(quote.subtotal, 200);
  assert.equal(quote.discount, 20);
  assert.equal(quote.shipping, 5);
  assert.equal(quote.tax, 18.5);
  assert.equal(quote.total, 203.5);
  assert.equal(quote.currency, "EUR");
  assert.equal(quote.items[0].price, 100);
});

test("checkout quote rejects unavailable stock and unapproved shipping countries", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  await assert.rejects(
    createCheckoutQuote(db, makeRequest(6)),
    (error) => error instanceof HttpError && error.status === 409,
  );
  const invalidCountry = makeRequest(1);
  invalidCountry.shippingAddress.country = "US";
  await assert.rejects(
    createCheckoutQuote(db, invalidCountry),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test("live COD order acceptance stays disabled until the launch switch is enabled", async () => {
  const previous = process.env.LIVE_ORDERS_ENABLED;
  process.env.LIVE_ORDERS_ENABLED = "false";
  try {
    await assert.rejects(
      createCashOnDeliveryOrder({
        db: new FakeFirestore({ "products/p01": product }),
        uid: "customer-live-disabled",
        email: "disabled@example.test",
        body: makeRequest(1),
        idempotencyKey: "checkout-live-disabled-001",
      }),
      (error) => error instanceof HttpError && error.status === 503,
    );
  } finally {
    process.env.LIVE_ORDERS_ENABLED = previous;
  }
});

test("COD order creation reserves stock and is idempotent", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  const input = makeRequest(2);
  const first = await createCashOnDeliveryOrder({
    db,
    uid: "customer-1",
    email: "customer@example.test",
    body: input,
    idempotencyKey: "checkout-key-001",
  });

  assert.equal(first.status, "confirmed");
  assert.equal(first.paymentMethod, "cash_on_delivery");
  assert.equal(db.store.get("products/p01").inventory["42"], 3);
  assert.ok(db.store.has(`users/customer-1/orders/${first.id}`));
  assert.ok(db.store.has(`orders/${first.id}`));

  const retry = await createCashOnDeliveryOrder({
    db,
    uid: "customer-1",
    email: "customer@example.test",
    body: input,
    idempotencyKey: "checkout-key-001",
  });
  assert.equal(retry.id, first.id);
  assert.equal(retry.reused, true);
  assert.equal(db.store.get("products/p01").inventory["42"], 3);

  await assert.rejects(
    createCashOnDeliveryOrder({
      db,
      uid: "customer-1",
      email: "customer@example.test",
      body: makeRequest(1),
      idempotencyKey: "checkout-key-001",
    }),
    (error) => error instanceof HttpError && error.status === 409,
  );
});

test("cancelling an unshipped order restores stock; delivered COD orders remain pending until cash is recorded", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  const cancelled = await createCashOnDeliveryOrder({
    db,
    uid: "customer-1",
    email: "customer@example.test",
    body: makeRequest(2),
    idempotencyKey: "checkout-cancel-001",
  });
  await updateOrderStatus({ db, orderId: cancelled.id, status: "cancelled", actorUid: "brand-admin-1" });
  assert.equal(db.store.get("products/p01").inventory["42"], 5);
  assert.equal(db.store.get(`users/customer-1/orders/${cancelled.id}`).status, "cancelled");
  const cancellationAudit = [...db.store.entries()].find(([path]) => path.startsWith("auditEvents/"));
  assert.equal(cancellationAudit?.[1].actorUid, "brand-admin-1");
  assert.equal(cancellationAudit?.[1].from, "confirmed");
  assert.equal(cancellationAudit?.[1].to, "cancelled");

  const delivered = await createCashOnDeliveryOrder({
    db,
    uid: "customer-2",
    email: "customer2@example.test",
    body: makeRequest(1),
    idempotencyKey: "checkout-deliver-001",
  });
  await updateOrderStatus({ db, orderId: delivered.id, status: "processing" });
  await updateOrderStatus({ db, orderId: delivered.id, status: "in-preparation" });
  await updateOrderStatus({ db, orderId: delivered.id, status: "shipped" });
  await updateOrderStatus({ db, orderId: delivered.id, status: "out-for-delivery" });
  const completed = await updateOrderStatus({ db, orderId: delivered.id, status: "delivered" });
  assert.equal(completed.paymentStatus, "pending");
  assert.equal(db.store.get(`users/customer-2/orders/${delivered.id}`).paymentStatus, "pending");

  const collected = await markCashOnDeliveryCollected({
    db,
    orderId: delivered.id,
    actorUid: "brand-admin-1",
  });
  assert.equal(collected.paymentStatus, "paid");
  assert.equal(db.store.get(`users/customer-2/orders/${delivered.id}`).paymentStatus, "paid");
  assert.ok(collected.paymentCollectedAt);
  const collectionAudit = [...db.store.entries()].find(([, value]) => value.type === "order.cash_collected");
  assert.equal(collectionAudit?.[1].actorUid, "brand-admin-1");
  assert.equal(collectionAudit?.[1].amount, delivered.total);
});


test("cash collection is idempotent and is rejected before delivery or for non-COD orders", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  const order = await createCashOnDeliveryOrder({
    db,
    uid: "customer-cash-check",
    email: "cash-check@example.test",
    body: makeRequest(1),
    idempotencyKey: "checkout-cash-check-001",
  });

  await assert.rejects(
    markCashOnDeliveryCollected({ db, orderId: order.id, actorUid: "brand-admin-1" }),
    (error) => error instanceof HttpError && error.status === 409,
  );

  await updateOrderStatus({ db, orderId: order.id, status: "processing" });
  await updateOrderStatus({ db, orderId: order.id, status: "in-preparation" });
  await updateOrderStatus({ db, orderId: order.id, status: "shipped" });
  await updateOrderStatus({ db, orderId: order.id, status: "out-for-delivery" });
  await updateOrderStatus({ db, orderId: order.id, status: "delivered" });

  const first = await markCashOnDeliveryCollected({ db, orderId: order.id, actorUid: "brand-admin-1" });
  const second = await markCashOnDeliveryCollected({ db, orderId: order.id, actorUid: "brand-admin-1" });
  assert.equal(first.paymentStatus, "paid");
  assert.equal(second.alreadyCollected, true);
  assert.equal([...db.store.values()].filter((value) => value.type === "order.cash_collected").length, 1);

  const nonCod = {
    ...order,
    id: "hosted-order",
    uid: "customer-hosted",
    status: "delivered",
    paymentMethod: "hosted_checkout",
    paymentStatus: "pending",
  };
  db.store.set("orders/hosted-order", nonCod);
  db.store.set("users/customer-hosted/orders/hosted-order", nonCod);
  await assert.rejects(
    markCashOnDeliveryCollected({ db, orderId: "hosted-order", actorUid: "brand-admin-1" }),
    (error) => error instanceof HttpError && error.status === 409,
  );
});

test("made-to-order footwear can be ordered without stock reservation", async () => {
  const madeToOrderProduct = {
    ...product,
    id: "p02",
    slug: "made-to-order-shoe",
    availability: "made-to-order",
    madeToOrder: true,
    inventory: { "42": 0 },
  };
  const db = new FakeFirestore({ "products/p02": madeToOrderProduct });
  const input = makeRequest(1);
  input.items[0].productId = "p02";

  const quote = await createCheckoutQuote(db, input);
  assert.equal(quote.items[0].productId, "p02");

  const order = await createCashOnDeliveryOrder({
    db,
    uid: "customer-3",
    email: "customer3@example.test",
    body: input,
    idempotencyKey: "checkout-made-to-order-001",
  });
  assert.equal(order.status, "confirmed");
  assert.equal(db.store.get("products/p02").inventory["42"], 0);

  await updateOrderStatus({ db, orderId: order.id, status: "cancelled", actorUid: "brand-admin-1" });
  assert.equal(db.store.get("products/p02").inventory["42"], 0);
});

test("checkout rejects malformed country codes, phone numbers and oversized address fields", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  const invalidCountry = makeRequest(1);
  invalidCountry.shippingAddress.country = "IND";
  await assert.rejects(
    createCheckoutQuote(db, invalidCountry),
    (error) => error instanceof HttpError && error.status === 400,
  );

  const invalidPhone = makeRequest(1);
  invalidPhone.shippingAddress.phone = "call-me-maybe";
  await assert.rejects(
    createCheckoutQuote(db, invalidPhone),
    (error) => error instanceof HttpError && error.status === 400,
  );

  const oversizedAddress = makeRequest(1);
  oversizedAddress.shippingAddress.street = "S".repeat(181);
  await assert.rejects(
    createCheckoutQuote(db, oversizedAddress),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test("checkout aggregates repeated product-size lines before checking stock", async () => {
  const db = new FakeFirestore({ "products/p01": { ...product, inventory: { "42": 3 } } });
  const input = makeRequest(2);
  input.items.push({ productId: "p01", size: "42", colorId: "black", quantity: 2 });
  await assert.rejects(
    createCheckoutQuote(db, input),
    (error) => error instanceof HttpError && error.status === 409,
  );
});

test("order status transitions reject backwards moves and unknown statuses", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  const order = await createCashOnDeliveryOrder({
    db,
    uid: "customer-transition",
    email: "transition@example.test",
    body: makeRequest(1),
    idempotencyKey: "checkout-transition-001",
  });

  await updateOrderStatus({ db, orderId: order.id, status: "processing" });
  await assert.rejects(
    updateOrderStatus({ db, orderId: order.id, status: "confirmed" }),
    (error) => error instanceof HttpError && error.status === 409,
  );
  await assert.rejects(
    updateOrderStatus({ db, orderId: order.id, status: "refunded" }),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test("unpaid hosted-checkout orders cannot enter fulfilment; verified payments can", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  const order = await createCashOnDeliveryOrder({
    db,
    uid: "customer-online-gate",
    email: "online-gate@example.test",
    body: makeRequest(1),
    idempotencyKey: "checkout-online-gate-001",
  });
  const hosted = {
    ...order,
    paymentMethod: "hosted_checkout",
    paymentStatus: "pending",
  };
  db.store.set(`orders/${order.id}`, hosted);
  db.store.set(`users/customer-online-gate/orders/${order.id}`, hosted);

  await assert.rejects(
    updateOrderStatus({ db, orderId: order.id, status: "processing" }),
    (error) => error instanceof HttpError && error.status === 409 && /payment must be verified/.test(error.message),
  );

  const paid = { ...hosted, paymentStatus: "paid" };
  db.store.set(`orders/${order.id}`, paid);
  db.store.set(`users/customer-online-gate/orders/${order.id}`, paid);
  const processing = await updateOrderStatus({ db, orderId: order.id, status: "processing" });
  assert.equal(processing.status, "processing");
});

test("checkout rejects missing, malformed and oversized request values", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  const missingItems = makeRequest(1);
  missingItems.items = [];
  await assert.rejects(
    createCheckoutQuote(db, missingItems),
    (error) => error instanceof HttpError && error.status === 400,
  );

  const invalidProductId = makeRequest(1);
  invalidProductId.items[0].productId = "../private";
  await assert.rejects(
    createCheckoutQuote(db, invalidProductId),
    (error) => error instanceof HttpError && error.status === 400,
  );

  const oversizedName = makeRequest(1);
  oversizedName.shippingAddress.firstName = "N".repeat(81);
  await assert.rejects(
    createCheckoutQuote(db, oversizedName),
    (error) => error instanceof HttpError && error.status === 400,
  );

  const invalidShippingMethod = makeRequest(1);
  invalidShippingMethod.shippingMethod = "overnight";
  await assert.rejects(
    createCheckoutQuote(db, invalidShippingMethod),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test("COD order creation requires a valid idempotency key", async () => {
  const db = new FakeFirestore({ "products/p01": product });
  await assert.rejects(
    createCashOnDeliveryOrder({
      db,
      uid: "customer-idempotency",
      email: "idempotency@example.test",
      body: makeRequest(1),
      idempotencyKey: "short",
    }),
    (error) => error instanceof HttpError && error.status === 400,
  );
});


test("commerce configuration rejects malformed countries, rates and toggles", () => {
  const keys = [
    "STORE_ORIGIN_COUNTRY",
    "ALLOWED_SHIPPING_COUNTRIES",
    "SHIPPING_RATES_JSON",
    "COD_ENABLED",
    "DELIVERY_ESTIMATES_JSON",
  ];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  try {
    process.env.STORE_ORIGIN_COUNTRY = "IND";
    assert.throws(
      () => readCommerceConfig(),
      (error) => error instanceof HttpError && error.status === 503,
    );

    process.env.STORE_ORIGIN_COUNTRY = "IN";
    process.env.ALLOWED_SHIPPING_COUNTRIES = "IND";
    assert.throws(
      () => readCommerceConfig(),
      (error) => error instanceof HttpError && error.status === 503,
    );

    process.env.ALLOWED_SHIPPING_COUNTRIES = "IN,IN";
    assert.throws(
      () => readCommerceConfig(),
      (error) => error instanceof HttpError && error.status === 503,
    );

    process.env.ALLOWED_SHIPPING_COUNTRIES = "IN";
    process.env.SHIPPING_RATES_JSON = JSON.stringify({ standard: -1, express: 15 });
    assert.throws(
      () => readCommerceConfig(),
      (error) => error instanceof HttpError && error.status === 503,
    );

    process.env.SHIPPING_RATES_JSON = JSON.stringify({ standard: 5, express: 15 });
    process.env.COD_ENABLED = "yes";
    assert.throws(
      () => readCommerceConfig(),
      (error) => error instanceof HttpError && error.status === 503,
    );

    process.env.COD_ENABLED = "true";
    process.env.DELIVERY_ESTIMATES_JSON = JSON.stringify({ standard: "", express: "1–2 days" });
    assert.throws(
      () => readCommerceConfig(),
      (error) => error instanceof HttpError && error.status === 503,
    );
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});


test("multi-country checkout uses explicit country-specific shipping and tax rates", async () => {
  const previous = {
    countries: process.env.ALLOWED_SHIPPING_COUNTRIES,
    countryShipping: process.env.COUNTRY_SHIPPING_RATES_JSON,
    countryTax: process.env.COUNTRY_TAX_RATE_BPS_JSON,
    countryCurrencies: process.env.COUNTRY_CURRENCY_MAP_JSON,
    countryDelivery: process.env.COUNTRY_DELIVERY_ESTIMATES_JSON,
  };
  try {
    process.env.ALLOWED_SHIPPING_COUNTRIES = "IN,US";
    process.env.COUNTRY_CURRENCY_MAP_JSON = JSON.stringify({ IN: "INR", US: "USD" });
    process.env.COUNTRY_DELIVERY_ESTIMATES_JSON = JSON.stringify({
      IN: { standard: "3–5 days", express: "1–2 days" },
      US: { standard: "8–12 days", express: "4–6 days" },
    });
    process.env.COUNTRY_SHIPPING_RATES_JSON = JSON.stringify({
      IN: { standard: 5, express: 15 }, US: { standard: 12, express: 25 },
    });
    process.env.COUNTRY_TAX_RATE_BPS_JSON = JSON.stringify({ IN: 1000, US: 850 });
    const db = new FakeFirestore({ "products/p01": product });
    const india = await createCheckoutQuote(db, makeRequest(1));
    const usRequest = makeRequest(1);
    usRequest.shippingAddress.country = "US";
    const us = await createCheckoutQuote(db, usRequest);
    assert.equal(india.shipping, 5);
    assert.equal(india.tax, 9.5);
    assert.equal(us.shipping, 12);
    assert.equal(us.tax, 8.67);
    assert.equal(india.displayCurrency, "INR");
    assert.equal(india.displayTotal, 9405);
    assert.equal(india.displayConversionAvailable, true);
    assert.equal(india.codAvailable, true);
    assert.equal(us.displayCurrency, "USD");
    assert.equal(us.displayTotal, 121.74);
    assert.equal(us.codAvailable, false);
    assert.equal(us.deliveryEstimate, "8–12 days");
    await assert.rejects(
      createCashOnDeliveryOrder({
        db,
        uid: "customer-us",
        email: "us-customer@example.test",
        body: usRequest,
        idempotencyKey: "checkout-us-cod-001",
      }),
      (error) => error instanceof HttpError && error.status === 400,
    );
  } finally {
    process.env.ALLOWED_SHIPPING_COUNTRIES = previous.countries;
    if (previous.countryShipping === undefined) delete process.env.COUNTRY_SHIPPING_RATES_JSON;
    else process.env.COUNTRY_SHIPPING_RATES_JSON = previous.countryShipping;
    if (previous.countryTax === undefined) delete process.env.COUNTRY_TAX_RATE_BPS_JSON;
    else process.env.COUNTRY_TAX_RATE_BPS_JSON = previous.countryTax;
    if (previous.countryCurrencies === undefined) delete process.env.COUNTRY_CURRENCY_MAP_JSON;
    else process.env.COUNTRY_CURRENCY_MAP_JSON = previous.countryCurrencies;
    if (previous.countryDelivery === undefined) delete process.env.COUNTRY_DELIVERY_ESTIMATES_JSON;
    else process.env.COUNTRY_DELIVERY_ESTIMATES_JSON = previous.countryDelivery;
  }
});

test("multi-country configuration refuses missing country-specific tax or shipping settings", () => {
  const previous = {
    countries: process.env.ALLOWED_SHIPPING_COUNTRIES,
    countryShipping: process.env.COUNTRY_SHIPPING_RATES_JSON,
    countryTax: process.env.COUNTRY_TAX_RATE_BPS_JSON,
    countryCurrencies: process.env.COUNTRY_CURRENCY_MAP_JSON,
    countryDelivery: process.env.COUNTRY_DELIVERY_ESTIMATES_JSON,
  };
  try {
    process.env.ALLOWED_SHIPPING_COUNTRIES = "IN,US";
    process.env.COUNTRY_CURRENCY_MAP_JSON = JSON.stringify({ IN: "INR" });
    process.env.COUNTRY_DELIVERY_ESTIMATES_JSON = JSON.stringify({ IN: { standard: "3–5 days", express: "1–2 days" }, US: { standard: "8–12 days", express: "4–6 days" } });
    assert.throws(() => readCommerceConfig(), (error) => error instanceof HttpError && error.status === 503);
    process.env.COUNTRY_CURRENCY_MAP_JSON = JSON.stringify({ IN: "INR", US: "USD" });
    process.env.COUNTRY_DELIVERY_ESTIMATES_JSON = JSON.stringify({ IN: { standard: "3–5 days", express: "1–2 days" } });
    assert.throws(() => readCommerceConfig(), (error) => error instanceof HttpError && error.status === 503);
    process.env.COUNTRY_DELIVERY_ESTIMATES_JSON = JSON.stringify({ IN: { standard: "3–5 days", express: "1–2 days" }, US: { standard: "8–12 days", express: "4–6 days" } });
    process.env.COUNTRY_SHIPPING_RATES_JSON = JSON.stringify({ IN: { standard: 5, express: 15 } });
    process.env.COUNTRY_TAX_RATE_BPS_JSON = JSON.stringify({ IN: 1000, US: 850 });
    assert.throws(() => readCommerceConfig(), (error) => error instanceof HttpError && error.status === 503);
    process.env.COUNTRY_SHIPPING_RATES_JSON = JSON.stringify({
      IN: { standard: 5, express: 15 }, US: { standard: 12, express: 25 },
    });
    process.env.COUNTRY_TAX_RATE_BPS_JSON = JSON.stringify({ IN: 1000 });
    assert.throws(() => readCommerceConfig(), (error) => error instanceof HttpError && error.status === 503);
  } finally {
    process.env.ALLOWED_SHIPPING_COUNTRIES = previous.countries;
    if (previous.countryShipping === undefined) delete process.env.COUNTRY_SHIPPING_RATES_JSON;
    else process.env.COUNTRY_SHIPPING_RATES_JSON = previous.countryShipping;
    if (previous.countryTax === undefined) delete process.env.COUNTRY_TAX_RATE_BPS_JSON;
    else process.env.COUNTRY_TAX_RATE_BPS_JSON = previous.countryTax;
    if (previous.countryCurrencies === undefined) delete process.env.COUNTRY_CURRENCY_MAP_JSON;
    else process.env.COUNTRY_CURRENCY_MAP_JSON = previous.countryCurrencies;
    if (previous.countryDelivery === undefined) delete process.env.COUNTRY_DELIVERY_ESTIMATES_JSON;
    else process.env.COUNTRY_DELIVERY_ESTIMATES_JSON = previous.countryDelivery;
  }
});

test("commerce configuration normalizes valid shipping rates and preserves explicit COD state", () => {
  const config = readCommerceConfig();
  assert.equal(config.originCountry, "IN");
  assert.deepEqual(config.allowedCountries, ["IN"]);
  assert.deepEqual(config.shippingRates, { standard: 5, express: 15 });
  assert.equal(config.codEnabled, true);
  assert.deepEqual(config.codAllowedCountries, ["IN"]);
  assert.deepEqual(config.countryCurrencies, { IN: "INR" });
  assert.equal(config.currency, "EUR");
});


test("explicitly empty active-market list blocks quotes even when a country is on the candidate shortlist", async () => {
  const previous = process.env.ACTIVE_SHIPPING_COUNTRIES;
  process.env.ACTIVE_SHIPPING_COUNTRIES = "";
  try {
    await assert.rejects(createCheckoutQuote(new FakeFirestore({ "products/p01": product }), makeRequest(1)), (error) => error instanceof HttpError && error.status === 400 && /not yet available/.test(error.message));
    const config = readCommerceConfig();
    assert.deepEqual(config.allowedCountries, ["IN"]);
    assert.deepEqual(config.activeCountries, []);
  } finally {
    if (previous === undefined) delete process.env.ACTIVE_SHIPPING_COUNTRIES;
    else process.env.ACTIVE_SHIPPING_COUNTRIES = previous;
  }
});

test("explicit active-market configuration requires compliance approval and explicit country rates", () => {
  const previous = {
    active: process.env.ACTIVE_SHIPPING_COUNTRIES, approved: process.env.COUNTRY_COMPLIANCE_APPROVED,
    countryShipping: process.env.COUNTRY_SHIPPING_RATES_JSON, countryTax: process.env.COUNTRY_TAX_RATE_BPS_JSON,
    countryDelivery: process.env.COUNTRY_DELIVERY_ESTIMATES_JSON,
  };
  try {
    process.env.ACTIVE_SHIPPING_COUNTRIES = "IN";
    process.env.COUNTRY_COMPLIANCE_APPROVED = "";
    process.env.COUNTRY_SHIPPING_RATES_JSON = JSON.stringify({ IN: { standard: 5, express: 15 } });
    process.env.COUNTRY_TAX_RATE_BPS_JSON = JSON.stringify({ IN: 500 });
    process.env.COUNTRY_DELIVERY_ESTIMATES_JSON = JSON.stringify({ IN: { standard: "3–5 days", express: "1–2 days" } });
    assert.throws(() => readCommerceConfig(), (error) => error instanceof HttpError && /compliance review/.test(error.message));
    process.env.COUNTRY_COMPLIANCE_APPROVED = "IN";
    const config = readCommerceConfig();
    assert.deepEqual(config.activeCountries, ["IN"]);
    assert.deepEqual(config.complianceApprovedCountries, ["IN"]);
  } finally {
    for (const [key, value] of Object.entries({
      ACTIVE_SHIPPING_COUNTRIES: previous.active, COUNTRY_COMPLIANCE_APPROVED: previous.approved,
      COUNTRY_SHIPPING_RATES_JSON: previous.countryShipping, COUNTRY_TAX_RATE_BPS_JSON: previous.countryTax,
      COUNTRY_DELIVERY_ESTIMATES_JSON: previous.countryDelivery,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
