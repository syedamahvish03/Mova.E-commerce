import { createHash, randomUUID } from "node:crypto";
import { HttpError, computeQuote, readCommerceConfig, validateCheckoutInput } from "./orderService.mjs";
import { createRazorpayOrder, verifyRazorpayPaymentSignature } from "./razorpayService.mjs";

function assertCheckoutMode() {
  if (process.env.RAZORPAY_CHECKOUT_ENABLED !== "true") {
    throw new HttpError(503, "Razorpay checkout is prepared but remains disabled by MOVA's zero-spend launch policy.");
  }
  const mode = String(process.env.RAZORPAY_MODE ?? "test").toLowerCase();
  const keyId = String(process.env.RAZORPAY_KEY_ID ?? "");
  if (mode === "test" && !keyId.startsWith("rzp_test_")) {
    throw new HttpError(503, "Razorpay test mode requires a test API key.");
  }
  if (mode === "live" && process.env.RAZORPAY_LIVE_APPROVED !== "true") {
    throw new HttpError(403, "Live payment collection requires explicit owner approval.");
  }
  if (mode !== "test" && mode !== "live") throw new HttpError(503, "RAZORPAY_MODE must be test or live.");
  if (mode === "live" && process.env.LIVE_ORDERS_ENABLED !== "true") {
    throw new HttpError(503, "Live order acceptance is disabled.");
  }
  return mode;
}

export async function createRazorpayCheckoutSession({ db, uid, email, body, idempotencyKey, fetchImpl = fetch }) {
  const mode = assertCheckoutMode();
  const config = readCommerceConfig({ requireLiveOrders: mode === "live" });
  const input = validateCheckoutInput(body);
  if (!/^[A-Za-z0-9_-]{12,100}$/.test(String(idempotencyKey ?? ""))) {
    throw new HttpError(400, "A valid Idempotency-Key header is required.");
  }
  const requestHash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
  const orderId = randomUUID();
  const orderNumber = `${config.brandCode}-${orderId.slice(0, 8).toUpperCase()}`;
  const userOrderRef = db.doc(`users/${uid}/orders/${orderId}`);
  const globalOrderRef = db.doc(`orders/${orderId}`);
  const idempotencyRef = db.doc(`users/${uid}/idempotency/${idempotencyKey}`);
  const productIds = [...new Set(input.items.map((item) => item.productId))];

  const reserved = await db.runTransaction(async (transaction) => {
    const existing = await transaction.get(idempotencyRef);
    if (existing.exists) {
      const data = existing.data();
      if (data.requestHash !== requestHash) throw new HttpError(409, "This Idempotency-Key was already used for a different checkout request.");
      const existingRef = db.doc(`users/${uid}/orders/${data.orderId}`);
      const orderSnapshot = await transaction.get(existingRef);
      if (!orderSnapshot.exists) throw new HttpError(409, "The previous payment session is still being reconciled.");
      const order = orderSnapshot.data();
      if (order.paymentSessionStatus === "ready" && order.razorpayOrderId) {
        return { reused: true, order };
      }
      throw new HttpError(409, "The previous payment session did not finish. Start a new checkout attempt.");
    }
    const refs = productIds.map((id) => db.doc(`products/${id}`));
    const snapshots = await Promise.all(refs.map((ref) => transaction.get(ref)));
    const products = new Map();
    snapshots.forEach((snapshot, index) => { if (snapshot.exists) products.set(productIds[index], snapshot.data()); });
    const quote = computeQuote(input, products, config);
    const stockUpdates = new Map();
    for (const item of input.items) {
      const product = products.get(item.productId);
      if (product.madeToOrder === true || product.availability === "made-to-order") continue;
      const inventory = stockUpdates.get(item.productId) ?? { ...(product.inventory ?? {}) };
      inventory[item.size] = Number(inventory[item.size] ?? 0) - item.quantity;
      stockUpdates.set(item.productId, inventory);
    }
    const now = new Date().toISOString();
    const order = {
      id: orderId, uid, number: orderNumber, placedAt: now, status: "confirmed",
      items: quote.items, subtotal: quote.subtotal, shipping: quote.shipping,
      discount: quote.discount, tax: quote.tax, total: quote.total, currency: quote.currency,
      address: { id: randomUUID(), label: "Delivery", ...input.shippingAddress },
      deliveryEstimate: quote.deliveryEstimate, customerEmail: String(email ?? ""),
      paymentMethod: "razorpay", paymentStatus: "pending", paymentSessionStatus: "creating",
      createdAt: now, updatedAt: now,
    };
    for (const [productId, inventory] of stockUpdates) {
      transaction.update(db.doc(`products/${productId}`), { inventory, lastUpdated: now });
    }
    transaction.create(userOrderRef, order);
    transaction.create(globalOrderRef, order);
    transaction.create(idempotencyRef, { orderId, requestHash, createdAt: now });
    return { reused: false, order };
  });

  if (reserved.reused) {
    return {
      reused: true, orderId: reserved.order.id, orderNumber: reserved.order.number,
      razorpayOrderId: reserved.order.razorpayOrderId,
      amount: Math.round(Number(reserved.order.total) * 100),
      currency: reserved.order.currency, keyId: process.env.RAZORPAY_KEY_ID,
      mode,
    };
  }

  try {
    const amountPaise = Math.round(Number(reserved.order.total) * 100);
    const providerOrder = await createRazorpayOrder({
      amountPaise, currency: reserved.order.currency,
      receipt: `MOVA-${orderId.slice(0, 24)}`,
      notes: { movaOrderId: orderId, customerUid: uid },
      fetchImpl,
    });
    const linkRef = db.doc(`paymentOrderLinks/${providerOrder.id}`);
    await db.runTransaction(async (transaction) => {
      const [globalSnapshot, customerSnapshot, linkSnapshot] = await Promise.all([
        transaction.get(globalOrderRef), transaction.get(userOrderRef), transaction.get(linkRef),
      ]);
      if (!globalSnapshot.exists || !customerSnapshot.exists || linkSnapshot.exists) {
        throw new HttpError(409, "The payment session could not be safely linked to its MOVA order.");
      }
      const patch = {
        razorpayOrderId: providerOrder.id, paymentSessionStatus: "ready",
        paymentProvider: "razorpay", updatedAt: new Date().toISOString(),
      };
      transaction.update(globalOrderRef, patch);
      transaction.update(userOrderRef, patch);
      transaction.create(linkRef, { orderId, uid, createdAt: new Date().toISOString() });
    });
    return {
      reused: false, orderId, orderNumber: reserved.order.number,
      razorpayOrderId: providerOrder.id, amount: providerOrder.amount,
      currency: providerOrder.currency, keyId: process.env.RAZORPAY_KEY_ID, mode,
    };
  } catch (error) {
    await releaseFailedPaymentReservation({ db, uid, orderId });
    throw error instanceof HttpError ? error : new HttpError(503, "Razorpay could not create the payment session. Reserved stock was released; please try again.");
  }
}

async function releaseFailedPaymentReservation({ db, uid, orderId }) {
  const globalRef = db.doc(`orders/${orderId}`);
  const customerRef = db.doc(`users/${uid}/orders/${orderId}`);
  await db.runTransaction(async (transaction) => {
    const [globalSnapshot, customerSnapshot] = await Promise.all([transaction.get(globalRef), transaction.get(customerRef)]);
    if (!globalSnapshot.exists || !customerSnapshot.exists) return;
    const order = globalSnapshot.data();
    if (order.paymentStatus === "paid" || order.status === "cancelled") return;
    const items = Array.isArray(order.items) ? order.items : [];
    const ids = [...new Set(items.map((item) => String(item.productId)))];
    const refs = ids.map((id) => db.doc(`products/${id}`));
    const snapshots = await Promise.all(refs.map((ref) => transaction.get(ref)));
    const products = new Map();
    snapshots.forEach((snapshot, index) => { if (snapshot.exists) products.set(ids[index], snapshot.data()); });
    const updates = new Map();
    for (const item of items) {
      const product = products.get(String(item.productId));
      if (!product || product.madeToOrder === true || product.availability === "made-to-order") continue;
      const inventory = updates.get(String(item.productId)) ?? { ...(product.inventory ?? {}) };
      const size = String(item.size);
      inventory[size] = Number(inventory[size] ?? 0) + Number(item.qty ?? 0);
      updates.set(String(item.productId), inventory);
    }
    const now = new Date().toISOString();
    for (const [productId, inventory] of updates) transaction.update(db.doc(`products/${productId}`), { inventory, lastUpdated: now });
    const patch = { status: "cancelled", paymentSessionStatus: "failed", updatedAt: now };
    transaction.update(globalRef, patch);
    transaction.update(customerRef, patch);
  });
}

export async function verifyRazorpayCheckoutPayment({ db, uid, orderId, paymentId, razorpayOrderId, signature }) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(orderId)) throw new HttpError(400, "Invalid MOVA order ID.");
  if (!verifyRazorpayPaymentSignature({ orderId: razorpayOrderId, paymentId, signature })) {
    throw new HttpError(401, "Razorpay payment signature verification failed.");
  }
  const linkRef = db.doc(`paymentOrderLinks/${razorpayOrderId}`);
  return db.runTransaction(async (transaction) => {
    const linkSnapshot = await transaction.get(linkRef);
    if (!linkSnapshot.exists || linkSnapshot.data().uid !== uid || linkSnapshot.data().orderId !== orderId) {
      throw new HttpError(404, "The Razorpay payment is not linked to this customer order.");
    }
    const globalRef = db.doc(`orders/${orderId}`);
    const customerRef = db.doc(`users/${uid}/orders/${orderId}`);
    const [globalSnapshot, customerSnapshot] = await Promise.all([transaction.get(globalRef), transaction.get(customerRef)]);
    if (!globalSnapshot.exists || !customerSnapshot.exists) throw new HttpError(404, "MOVA order not found.");
    const order = globalSnapshot.data();
    if (order.paymentMethod !== "razorpay" || order.razorpayOrderId !== razorpayOrderId) throw new HttpError(409, "Payment does not match this MOVA order.");
    if (order.paymentStatus === "paid" && order.razorpayPaymentId === paymentId) return { paid: true, alreadyPaid: true, orderId };
    if (order.paymentStatus !== "pending" || order.status === "cancelled") throw new HttpError(409, "This MOVA order is not awaiting payment.");
    const now = new Date().toISOString();
    const patch = { paymentVerificationStatus: "signature_verified", paymentProvider: "razorpay", razorpayPaymentId: paymentId, paymentSignatureVerifiedAt: now, updatedAt: now };
    transaction.update(globalRef, patch);
    transaction.update(customerRef, patch);
    return { verified: true, awaitingCaptureWebhook: true, orderId };
  });
}
