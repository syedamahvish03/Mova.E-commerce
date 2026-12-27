import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import {
  createCashOnDeliveryOrder,
  createCheckoutQuote,
  HttpError,
  markCashOnDeliveryCollected,
  readCommerceConfig,
  updateOrderStatus,
} from "./orderService.mjs";
import { createImageKitUploadAuth } from "./mediaService.mjs";
import { getShiprocketCourierRates, getShiprocketInternationalCourierRates } from "./shiprocketService.mjs";
import { createIndiaTaxInclusivePreview } from "./indiaTaxService.mjs";
import { getProviderReadiness } from "./readinessService.mjs";
import { reconcileRazorpayCapturedEvent } from "./paymentWebhookService.mjs";
import { createRazorpayCheckoutSession, verifyRazorpayCheckoutPayment } from "./paymentCheckoutService.mjs";
import { verifyRazorpayWebhookSignature } from "./razorpayService.mjs";
import { createReturnRequest, reviewReturnRequest } from "./returnService.mjs";

function initializeFirebaseAdmin() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is required by the commerce API.");
  let serviceAccount;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
  }
  if (!serviceAccount.project_id || !serviceAccount.private_key || !serviceAccount.client_email) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is missing required service-account fields.");
  }
  const app = getApps()[0] ?? initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id,
  });
  return { auth: getAuth(app), db: getFirestore(app) };
}

const { auth, db } = initializeFirebaseAdmin();
const app = express();
const port = Number(process.env.PORT ?? 8787);
const isProduction = process.env.NODE_ENV === "production";

// Codespaces and the intended hosting platforms sit behind a single trusted proxy.
// Keep this configurable so deployments can match their actual proxy topology.
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0 || trustProxyHops > 5) {
  throw new Error("TRUST_PROXY_HOPS must be an integer between 0 and 5.");
}
app.set("trust proxy", trustProxyHops);
const origins = (process.env.APP_ORIGINS ?? (isProduction ? "" : "http://localhost:5173"))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (isProduction && origins.length === 0) {
  throw new Error("APP_ORIGINS must contain the exact storefront origin in production.");
}

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || origins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by the commerce API."));
  },
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
  allowedHeaders: ["Authorization", "Content-Type", "Idempotency-Key"],
}));
// Razorpay signs the exact raw request bytes; mount this before JSON parsing.
app.post("/api/payments/razorpay/webhook", rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: "draft-8", legacyHeaders: false }), express.raw({ type: "application/json", limit: "128kb" }), async (req, res, next) => {
  try {
    const signature = String(req.headers["x-razorpay-signature"] ?? "");
    if (!verifyRazorpayWebhookSignature({ rawBody: req.body, signature })) {
      return res.status(401).json({ error: "Invalid payment webhook signature." });
    }
    const eventId = String(req.headers["x-razorpay-event-id"] ?? "");
    let event;
    try { event = JSON.parse(req.body.toString("utf8")); }
    catch { throw new HttpError(400, "Invalid payment webhook payload."); }
    const result = await reconcileRazorpayCapturedEvent({ db, event, eventId });
    return res.json(result);
  } catch (error) { return next(error); }
});

app.use(express.json({ limit: "32kb" }));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
}));

const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const mediaAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

async function authenticate(req, res, next) {
  const header = req.headers.authorization ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: "Sign in to continue." });
  try {
    req.identity = await auth.verifyIdToken(match[1], true);
    return next();
  } catch {
    return res.status(401).json({ error: "Your session is invalid or has expired. Please sign in again." });
  }
}

function requireCustomer(req, res, next) {
  if (req.identity?.brandAdmin === true || req.identity?.developer === true) {
    return res.status(403).json({ error: "A customer account is required for checkout." });
  }
  return next();
}

function requireBrandAdmin(req, res, next) {
  if (req.identity?.brandAdmin !== true) {
    return res.status(403).json({ error: "Brand-admin access is required." });
  }
  return next();
}

app.get("/health", async (_req, res) => {
  let commerceConfig = null;
  let commerceConfigurationError = "";
  try {
    commerceConfig = readCommerceConfig();
  } catch (error) {
    commerceConfigurationError = error instanceof Error
      ? error.message
      : "Commerce configuration is incomplete.";
  }
  try {
    await db.collection("products").limit(1).get();
    return res.json({
      ok: true,
      firestoreConnected: true,
      service: "mova-commerce-api",
      commerceConfigured: commerceConfig !== null && commerceConfig.activeCountries.length > 0,
      commerceConfigurationError,
      onlinePayments: false,
      liveOrdersEnabled: commerceConfig?.liveOrdersEnabled === true,
      cashOnDeliveryConfigured: commerceConfig?.liveOrdersEnabled === true && commerceConfig?.codEnabled === true && (commerceConfig?.codAllowedCountries?.length ?? 0) > 0,
      codAllowedCountries: commerceConfig?.codAllowedCountries ?? [],
      currency: commerceConfig?.currency ?? null,
      originCountry: commerceConfig?.originCountry ?? null,
      allowedCountries: commerceConfig?.allowedCountries ?? [],
      activeCountries: commerceConfig?.activeCountries ?? [],
      countryActivation: (commerceConfig?.allowedCountries ?? []).map((country) => ({ country, currency: commerceConfig?.countryCurrencies?.[country] ?? null, active: commerceConfig?.activeCountries?.includes(country) ?? false, reason: commerceConfig?.activeCountries?.includes(country) ? "Configured for checkout; live orders still require launch approval." : "Not activated: verified tax, carrier rates, delivery and compliance checks are pending." })),
      countryCurrencies: commerceConfig?.countryCurrencies ?? {},
      shippingRates: commerceConfig?.shippingRates ?? null,
      countryShippingRates: commerceConfig?.countryShippingRates ?? {},
      deliveryEstimates: commerceConfig?.deliveryEstimates ?? null,
      countryDeliveryEstimates: commerceConfig?.countryDeliveryEstimates ?? {},
      providerReadiness: getProviderReadiness(process.env, commerceConfig),
    });
  } catch {
    return res.status(503).json({
      ok: false,
      firestoreConnected: false,
      service: "mova-commerce-api",
      commerceConfigured: false,
      commerceConfigurationError: "The API cannot connect to Firestore.",
      onlinePayments: false,
      liveOrdersEnabled: false,
      cashOnDeliveryConfigured: false,
      providerReadiness: getProviderReadiness(process.env, null),
    });
  }
});

app.post("/api/checkout/quote", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const quote = await createCheckoutQuote(db, req.body);
    return res.json(quote);
  } catch (error) {
    return next(error);
  }
});

app.post("/api/checkout/india-pricing-preview", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length < 1 || items.length > 30) throw new HttpError(400, "Add between 1 and 30 items to preview India pricing.");
    const quantities = items.map((item) => ({ productId: String(item?.productId ?? ""), quantity: Number(item?.quantity ?? item?.qty) }));
    if (quantities.some((item) => !/^[A-Za-z0-9_-]{1,100}$/.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)) throw new HttpError(400, "Each India pricing item needs a valid product and quantity.");
    const ids = [...new Set(quantities.map((item) => item.productId))];
    const snapshots = await Promise.all(ids.map((id) => db.collection("products").doc(id).get()));
    const products = new Map();
    snapshots.forEach((snapshot, index) => { if (snapshot.exists) products.set(ids[index], snapshot.data()); });
    return res.json(createIndiaTaxInclusivePreview(quantities, products, req.body?.stateCode, process.env.GST_REGISTRATION_STATE_CODE));
  } catch (error) {
    return next(error);
  }
});

app.post("/api/shipping/india/rates", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const postcode = String(req.body?.deliveryPostcode ?? "").trim();
    if (!/^\d{6}$/.test(postcode)) throw new HttpError(400, "Enter a valid six-digit Indian delivery postcode.");
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length < 1 || items.length > 10) throw new HttpError(400, "Rate quotes support 1 to 10 packed shoe boxes per request.");
    const quantities = items.map((item) => ({ productId: String(item?.productId ?? ""), quantity: Number(item?.quantity) }));
    if (quantities.some((item) => !/^[A-Za-z0-9_-]{1,100}$/.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) || quantities.reduce((sum, item) => sum + item.quantity, 0) > 10) {
      throw new HttpError(400, "Each item must have a valid product and quantity; a maximum of 10 parcels can be quoted.");
    }
    const uniqueIds = [...new Set(quantities.map((item) => item.productId))];
    const snapshots = await Promise.all(uniqueIds.map((id) => db.collection("products").doc(id).get()));
    const products = new Map();
    snapshots.forEach((snapshot, index) => { if (snapshot.exists) products.set(uniqueIds[index], snapshot.data()); });
    const parcels = [];
    for (const item of quantities) {
      const product = products.get(item.productId);
      if (!product || product.status !== "published") throw new HttpError(409, "A selected product is no longer available.");
      const measurements = [product.packedWeightGrams, product.packedLengthCm, product.packedWidthCm, product.packedHeightCm];
      if (measurements.some((value) => !Number.isFinite(Number(value)) || Number(value) <= 0)) {
        throw new HttpError(409, `Add measured packed-box weight and dimensions for ${String(product.name ?? "every selected product")} before requesting a courier quote.`);
      }
      for (let unit = 0; unit < item.quantity; unit += 1) {
        const rates = await getShiprocketCourierRates({ deliveryPostcode: postcode, weightGrams: product.packedWeightGrams, lengthCm: product.packedLengthCm, widthCm: product.packedWidthCm, heightCm: product.packedHeightCm });
        if (rates.length === 0) throw new HttpError(409, `No Shiprocket courier is available for ${String(product.name ?? "a selected parcel")} to this postcode.`);
        parcels.push({ productId: item.productId, productName: String(product.name ?? "MOVA footwear"), couriers: rates });
      }
    }
    const cheapest = parcels.reduce((sum, parcel) => sum + parcel.couriers[0].rate, 0);
    const fastest = parcels.reduce((sum, parcel) => {
      const choices = parcel.couriers.filter((courier) => Number.isFinite(courier.estimatedDays));
      const selected = choices.sort((a, b) => a.estimatedDays - b.estimatedDays || a.rate - b.rate)[0] ?? parcel.couriers[0];
      return sum + selected.rate;
    }, 0);
    return res.json({ currency: "INR", parcelCount: parcels.length, standard: cheapest, express: fastest, parcels: parcels.map((parcel) => ({ productId: parcel.productId, productName: parcel.productName, couriers: parcel.couriers })) });
  } catch (error) {
    if (error instanceof HttpError) return next(error);
    return next(new HttpError(503, "Live India courier rates are unavailable. Verify Shiprocket credentials, pickup postcode and parcel measurements."));
  }
});

app.post("/api/shipping/international/rates", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const country = String(req.body?.deliveryCountry ?? "").trim().toUpperCase();
    const config = readCommerceConfig();
    if (!config.allowedCountries.includes(country) || country === "IN") throw new HttpError(400, "Choose one of MOVA's supported international candidate markets.");
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length < 1 || items.length > 10) throw new HttpError(400, "International quotes support 1 to 10 packed shoe boxes.");
    const quantities = items.map((item) => ({ productId: String(item?.productId ?? ""), quantity: Number(item?.quantity) }));
    if (quantities.some((item) => !/^[A-Za-z0-9_-]{1,100}$/.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) || quantities.reduce((sum, item) => sum + item.quantity, 0) > 10) throw new HttpError(400, "Each item needs a valid product and quantity; a maximum of 10 parcels can be quoted.");
    const ids = [...new Set(quantities.map((item) => item.productId))];
    const snapshots = await Promise.all(ids.map((id) => db.collection("products").doc(id).get()));
    const products = new Map();
    snapshots.forEach((snapshot, index) => { if (snapshot.exists) products.set(ids[index], snapshot.data()); });
    const parcels = [];
    for (const item of quantities) {
      const product = products.get(item.productId);
      if (!product || product.status !== "published") throw new HttpError(409, "A selected product is no longer available.");
      const weight = Number(product.packedWeightGrams);
      const dimensions = [product.packedLengthCm, product.packedWidthCm, product.packedHeightCm];
      if (!Number.isFinite(weight) || weight <= 0 || dimensions.some((value) => !Number.isFinite(Number(value)) || Number(value) <= 0)) throw new HttpError(409, "Measured packed-box weight and dimensions are required for every international parcel.");
      for (let unit = 0; unit < item.quantity; unit += 1) {
        const couriers = await getShiprocketInternationalCourierRates({ deliveryCountry: country, weightGrams: weight });
        parcels.push({ productId: item.productId, productName: String(product.name ?? "MOVA footwear"), couriers });
      }
    }
    if (parcels.some((parcel) => parcel.couriers.length === 0)) throw new HttpError(409, "No international courier service is available for one or more parcels.");
    return res.json({ country, parcels, quoteOnly: true, checkoutReady: false, note: "International freight quote only. Import duties, taxes, customs clearance and final delivery eligibility require separate verification." });
  } catch (error) {
    if (error instanceof HttpError) return next(error);
    return next(new HttpError(503, error instanceof Error ? error.message : "International courier rates are unavailable."));
  }
});

app.post("/api/shipping/india/cod-rates", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const postcode = String(req.body?.deliveryPostcode ?? "").trim();
    if (!/^\d{6}$/.test(postcode)) throw new HttpError(400, "Enter a valid six-digit Indian delivery postcode.");
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length < 1 || items.length > 10) throw new HttpError(400, "COD rate quotes support 1 to 10 shoe boxes.");
    const quantities = items.map((item) => ({ productId: String(item?.productId ?? ""), quantity: Number(item?.quantity) }));
    if (quantities.some((item) => !/^[A-Za-z0-9_-]{1,100}$/.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) || quantities.reduce((sum, item) => sum + item.quantity, 0) > 10) {
      throw new HttpError(400, "Each COD parcel needs a valid product and quantity; a maximum of 10 parcels can be quoted.");
    }
    const ids = [...new Set(quantities.map((item) => item.productId))];
    const snapshots = await Promise.all(ids.map((id) => db.collection("products").doc(id).get()));
    const products = new Map();
    snapshots.forEach((snapshot, index) => { if (snapshot.exists) products.set(ids[index], snapshot.data()); });
    const parcels = [];
    for (const item of quantities) {
      const product = products.get(item.productId);
      if (!product || product.status !== "published") throw new HttpError(409, "A selected product is no longer available.");
      const dimensions = [product.packedWeightGrams, product.packedLengthCm, product.packedWidthCm, product.packedHeightCm];
      if (dimensions.some((value) => !Number.isFinite(Number(value)) || Number(value) <= 0)) throw new HttpError(409, "Measured packed-box weight and dimensions are required before a COD courier quote.");
      for (let unit = 0; unit < item.quantity; unit += 1) {
        const couriers = await getShiprocketCourierRates({
          deliveryPostcode: postcode, weightGrams: product.packedWeightGrams,
          lengthCm: product.packedLengthCm, widthCm: product.packedWidthCm,
          heightCm: product.packedHeightCm, cod: true,
        });
        parcels.push({ productId: item.productId, productName: String(product.name ?? "MOVA footwear"), couriers });
      }
    }
    if (parcels.some((parcel) => parcel.couriers.length === 0)) throw new HttpError(409, "Shiprocket has no COD courier available for one or more parcels to this postcode.");
    return res.json({ country: "IN", currency: "INR", cod: true, parcelCount: parcels.length, parcels });
  } catch (error) {
    if (error instanceof HttpError) return next(error);
    return next(new HttpError(503, "Live COD courier availability is unavailable. Verify Shiprocket API credentials, pickup postcode and parcel measurements."));
  }
});

app.get("/api/returns", authenticate, requireCustomer, async (req, res, next) => {
  try {
    const snapshot = await db.collection(`users/${req.identity.uid}/returnRequests`).orderBy("createdAt", "desc").limit(100).get();
    return res.json({ requests: snapshot.docs.map((document) => ({ id: document.id, ...document.data() })) });
  } catch (error) { return next(error); }
});

app.post("/api/returns", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const result = await createReturnRequest({
      db,
      uid: req.identity.uid,
      body: req.body,
      idempotencyKey: req.headers["idempotency-key"],
    });
    return res.status(result.reused ? 200 : 201).json(result);
  } catch (error) {
    return next(error);
  }
});

app.post("/api/orders", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const order = await createCashOnDeliveryOrder({
      db,
      uid: req.identity.uid,
      email: req.identity.email ?? "",
      body: req.body,
      idempotencyKey: req.headers["idempotency-key"],
    });
    return res.status(order.reused ? 200 : 201).json(order);
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/returns", authenticate, requireBrandAdmin, async (_req, res, next) => {
  try {
    const snapshot = await db.collection("returnRequests").orderBy("createdAt", "desc").limit(100).get();
    return res.json({ requests: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) });
  } catch (error) { return next(error); }
});

app.patch("/api/admin/returns/:requestId/status", authenticate, requireBrandAdmin, async (req, res, next) => {
  try {
    const result = await reviewReturnRequest({
      db, requestId: String(req.params.requestId),
      status: String(req.body?.status ?? ""), actorUid: req.identity.uid,
    });
    return res.json(result);
  } catch (error) { return next(error); }
});

app.get("/api/admin/orders", authenticate, requireBrandAdmin, async (_req, res, next) => {
  try {
    const snapshot = await db.collection("orders").orderBy("placedAt", "desc").limit(100).get();
    const orders = snapshot.docs.map((document) => {
      const order = document.data();
      const address = order.address ?? {};
      const addressText = [
        address.street,
        address.city,
        address.postal,
        address.country,
      ].filter(Boolean).join(", ");
      return {
        id: document.id,
        number: String(order.number ?? document.id),
        placedAt: String(order.placedAt ?? ""),
        customer: {
          name: [address.firstName, address.lastName].filter(Boolean).join(" "),
          email: String(order.customerEmail ?? ""),
        },
        items: Array.isArray(order.items) ? order.items : [],
        subtotal: Number(order.subtotal ?? 0),
        shipping: Number(order.shipping ?? 0),
        total: Number(order.total ?? 0),
        payment: order.paymentStatus === "paid" ? "paid" : "pending",
        paymentMethod: String(order.paymentMethod ?? ""),
        discount: Number(order.discount ?? 0),
        tax: Number(order.tax ?? 0),
        currency: String(order.currency ?? "EUR"),
        status: String(order.status ?? "confirmed"),
        address: addressText,
        phone: String(address.phone ?? ""),
        deliveryEstimate: String(order.deliveryEstimate ?? ""),
      };
    });
    return res.json({ orders });
  } catch (error) {
    return next(error);
  }
});

app.patch("/api/admin/orders/:orderId/status", authenticate, requireBrandAdmin, async (req, res, next) => {
  try {
    const result = await updateOrderStatus({
      db,
      orderId: String(req.params.orderId),
      status: String(req.body?.status ?? ""),
      actorUid: req.identity.uid,
    });
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

app.patch("/api/admin/orders/:orderId/payment/collected", authenticate, requireBrandAdmin, async (req, res, next) => {
  try {
    const result = await markCashOnDeliveryCollected({
      db,
      orderId: String(req.params.orderId),
      actorUid: req.identity.uid,
    });
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/media/auth", mediaAuthLimiter, authenticate, requireBrandAdmin, (_req, res) => {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY?.trim();
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    return res.status(503).json({ error: "Secure image uploads are not configured. Add the ImageKit server credentials or use a hosted HTTPS image URL." });
  }
  try {
    return res.json(createImageKitUploadAuth({ publicKey, privateKey }));
  } catch {
    return res.status(503).json({ error: "Secure image uploads are not configured." });
  }
});

app.post("/api/payments/session", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const result = await createRazorpayCheckoutSession({
      db, uid: req.identity.uid, email: req.identity.email ?? "",
      body: req.body, idempotencyKey: req.headers["idempotency-key"],
    });
    return res.status(result.reused ? 200 : 201).json(result);
  } catch (error) { return next(error); }
});

app.post("/api/payments/razorpay/verify", checkoutLimiter, authenticate, requireCustomer, async (req, res, next) => {
  try {
    const result = await verifyRazorpayCheckoutPayment({
      db, uid: req.identity.uid, orderId: String(req.body?.orderId ?? ""),
      paymentId: String(req.body?.razorpay_payment_id ?? ""),
      razorpayOrderId: String(req.body?.razorpay_order_id ?? ""),
      signature: String(req.body?.razorpay_signature ?? ""),
    });
    return res.json(result);
  } catch (error) { return next(error); }
});

app.use((_req, res) => res.status(404).json({ error: "API route not found." }));

app.use((error, _req, res, _next) => {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error?.message === "Origin is not allowed by the commerce API.") {
    return res.status(403).json({ error: error.message });
  }
  console.error("MOVA commerce API request failed:", error?.name ?? "UnknownError");
  return res.status(500).json({ error: "The request could not be completed. Please try again." });
});

app.listen(port, () => {
  console.log(`MOVA commerce API listening on port ${port}`);
});
