import { createHash, randomUUID } from "node:crypto";
import { HttpError } from "./orderService.mjs";

const RETURN_REASONS = new Set([
  "wrong_item",
  "damaged_or_defective",
  "size_or_fit",
  "changed_mind",
]);

function validateInput(body) {
  const orderId = String(body?.orderId ?? "").trim();
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(orderId)) {
    throw new HttpError(400, "Enter a valid order ID.");
  }
  const reason = String(body?.reason ?? "");
  if (!RETURN_REASONS.has(reason)) {
    throw new HttpError(400, "Choose a valid return reason.");
  }
  const note = String(body?.note ?? "").trim();
  if (note.length > 1000) throw new HttpError(400, "The return note must be 1,000 characters or fewer.");
  if (!Array.isArray(body?.items) || body.items.length < 1 || body.items.length > 10) {
    throw new HttpError(400, "Select between 1 and 10 order lines to return.");
  }
  const items = body.items.map((item) => ({
    productId: String(item?.productId ?? "").trim(),
    size: String(item?.size ?? "").trim(),
    quantity: Number(item?.quantity),
  }));
  const keys = new Set();
  for (const item of items) {
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(item.productId) ||
        item.size.length < 1 || item.size.length > 24 ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) {
      throw new HttpError(400, "Each return line needs a valid product, size and quantity.");
    }
    const key = `${item.productId}|${item.size}`;
    if (keys.has(key)) throw new HttpError(400, "Combine quantities for the same product and size into one return line.");
    keys.add(key);
  }
  return { orderId, reason, note, items };
}

/**
 * Creates a customer return request for a delivered order.
 * This records a request only; it does not approve a return, issue a label,
 * create a refund, or promise eligibility outside the final published policy.
 */
export async function createReturnRequest({ db, uid, body, idempotencyKey }) {
  if (!/^[A-Za-z0-9_-]{12,100}$/.test(String(idempotencyKey ?? ""))) {
    throw new HttpError(400, "A valid Idempotency-Key header is required.");
  }
  const input = validateInput(body);
  const idempotencyRef = db.doc(`users/${uid}/returnRequestIdempotency/${idempotencyKey}`);
  const globalOrderRef = db.doc(`orders/${input.orderId}`);
  const customerOrderRef = db.doc(`users/${uid}/orders/${input.orderId}`);
  const requestId = randomUUID();
  const requestHash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
  const claimRefs = input.items.map((item) => {
    const key = createHash("sha256").update(`${input.orderId}|${item.productId}|${item.size}`).digest("hex");
    return db.doc(`users/${uid}/returnClaims/${key}`);
  });
  const globalRequestRef = db.doc(`returnRequests/${requestId}`);
  const customerRequestRef = db.doc(`users/${uid}/returnRequests/${requestId}`);

  return db.runTransaction(async (transaction) => {
    const existingKey = await transaction.get(idempotencyRef);
    if (existingKey.exists) {
      if (existingKey.data().requestHash !== requestHash) {
        throw new HttpError(409, "This Idempotency-Key was already used for a different return request.");
      }
      const existingRef = db.doc(`users/${uid}/returnRequests/${existingKey.data().requestId}`);
      const existing = await transaction.get(existingRef);
      if (existing.exists) return { ...existing.data(), reused: true };
      throw new HttpError(409, "The previous return request is still being reconciled. Please contact support.");
    }

    const [globalSnapshot, customerSnapshot] = await Promise.all([
      transaction.get(globalOrderRef),
      transaction.get(customerOrderRef),
    ]);
    if (!globalSnapshot.exists || !customerSnapshot.exists) {
      throw new HttpError(404, "The order could not be found for this customer account.");
    }
    const order = globalSnapshot.data();
    const customerOrder = customerSnapshot.data();
    if (String(order.uid ?? "") !== uid || String(customerOrder.uid ?? "") !== uid) {
      throw new HttpError(404, "The order could not be found for this customer account.");
    }
    if (order.status !== "delivered" || customerOrder.status !== "delivered") {
      throw new HttpError(409, "A return request can be submitted after the order is marked delivered.");
    }

    const claimSnapshots = await Promise.all(claimRefs.map((ref) => transaction.get(ref)));
    const orderItems = Array.isArray(order.items) ? order.items : [];
    const requestedItems = input.items.map((requested, index) => {
      const purchased = orderItems.find((item) =>
        String(item.productId) === requested.productId && String(item.size) === requested.size
      );
      const purchasedQty = Number(purchased?.qty ?? purchased?.quantity ?? 0);
      const alreadyRequested = Number(claimSnapshots[index].data()?.quantity ?? 0);
      if (!purchased || !Number.isInteger(purchasedQty) || !Number.isInteger(alreadyRequested) || alreadyRequested < 0 || requested.quantity > purchasedQty - alreadyRequested) {
        throw new HttpError(400, "A selected return quantity does not match the delivered order.");
      }
      return {
        productId: requested.productId,
        name: String(purchased.name ?? "MOVA footwear"),
        size: requested.size,
        quantity: requested.quantity,
        unitPrice: Number(purchased.price ?? 0),
      };
    });

    const now = new Date().toISOString();
    const record = {
      id: requestId,
      orderId: input.orderId,
      orderNumber: String(order.number ?? input.orderId),
      customerUid: uid,
      reason: input.reason,
      note: input.note,
      items: requestedItems,
      currency: String(order.currency ?? "EUR"),
      status: "requested",
      createdAt: now,
      updatedAt: now,
    };
    requestedItems.forEach((item, index) => {
      const alreadyRequested = Number(claimSnapshots[index].data()?.quantity ?? 0);
      const claim = {
        orderId: input.orderId,
        productId: item.productId,
        size: item.size,
        quantity: alreadyRequested + item.quantity,
        updatedAt: now,
      };
      if (claimSnapshots[index].exists) transaction.update(claimRefs[index], claim);
      else transaction.create(claimRefs[index], claim);
    });
    transaction.create(globalRequestRef, record);
    transaction.create(customerRequestRef, record);
    transaction.create(idempotencyRef, { requestId, requestHash, createdAt: now });
    return record;
  });
}


/** Brand-admin return decision. Refunds and carrier labels are deliberately separate. */
export async function reviewReturnRequest({ db, requestId, status, actorUid }) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(String(requestId ?? ""))) {
    throw new HttpError(400, "Invalid return request ID.");
  }
  const transitions = {
    requested: new Set(["approved", "rejected"]),
    approved: new Set(["received"]),
    rejected: new Set(),
    received: new Set(),
  };
  if (!["approved", "rejected", "received"].includes(status)) {
    throw new HttpError(400, "Choose an allowed return review status.");
  }
  const globalRef = db.doc(`returnRequests/${requestId}`);
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(globalRef);
    if (!snapshot.exists) throw new HttpError(404, "Return request not found.");
    const request = snapshot.data();
    const uid = String(request.customerUid ?? "");
    if (!uid) throw new HttpError(409, "Return request has no customer owner.");
    const customerRef = db.doc(`users/${uid}/returnRequests/${requestId}`);
    const customerSnapshot = await transaction.get(customerRef);
    if (!customerSnapshot.exists) throw new HttpError(409, "Customer return record is missing.");
    const current = String(request.status ?? "requested");
    if (current === status) return { ...request, id: requestId, unchanged: true };
    if (!transitions[current]?.has(status)) {
      throw new HttpError(409, `Return request cannot move from ${current} to ${status}.`);
    }
    const now = new Date().toISOString();
    const event = { id: randomUUID(), from: current, to: status, actorUid: String(actorUid), at: now };
    const patch = { status, updatedAt: now, reviewHistory: [...(Array.isArray(request.reviewHistory) ? request.reviewHistory : []), event] };
    transaction.update(globalRef, patch);
    transaction.update(customerRef, patch);
    transaction.create(db.doc(`auditEvents/${event.id}`), {
      type: "return.status_changed", requestId, orderId: request.orderId,
      customerUid: uid, ...event,
    });
    return { ...request, ...patch, id: requestId };
  });
}
