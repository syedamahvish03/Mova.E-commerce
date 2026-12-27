import assert from "node:assert/strict";
import test from "node:test";
import { reconcileRazorpayCapturedEvent } from "../server/paymentWebhookService.mjs";

function makeDb({ order = null, link = null, seen = false } = {}) {
  const docs = new Map();
  if (order) {
    docs.set("orders/order-1", structuredClone(order));
    docs.set("users/user-1/orders/order-1", structuredClone(order));
  }
  if (link) docs.set("paymentOrderLinks/order_123", structuredClone(link));
  if (seen) docs.set("razorpayWebhookEvents/event_12345678", { eventId: "event_12345678" });
  return {
    docs,
    doc(path) {
      return { path };
    },
    async runTransaction(callback) {
      const tx = {
        async get(ref) {
          const value = docs.get(ref.path);
          return { exists: Boolean(value), data: () => structuredClone(value) };
        },
        update(ref, patch) {
          docs.set(ref.path, { ...docs.get(ref.path), ...patch });
        },
        create(ref, value) {
          if (docs.has(ref.path)) throw new Error("already exists");
          docs.set(ref.path, structuredClone(value));
        },
      };
      return callback(tx);
    },
  };
}

const event = {
  event: "payment.captured",
  payload: { payment: { entity: {
    id: "pay_456", order_id: "order_123", amount: 125000, currency: "INR", status: "captured",
  } } },
};
const order = {
  id: "order-1", uid: "user-1", paymentMethod: "razorpay",
  razorpayOrderId: "order_123", paymentStatus: "pending", total: 1250, currency: "INR",
};

test("captured Razorpay event marks both customer and admin order paid atomically", async () => {
  const db = makeDb({ order, link: { orderId: "order-1", uid: "user-1" } });
  const result = await reconcileRazorpayCapturedEvent({ db, event, eventId: "event_12345678" });
  assert.equal(result.paid, true);
  assert.equal(db.docs.get("orders/order-1").paymentStatus, "paid");
  assert.equal(db.docs.get("users/user-1/orders/order-1").razorpayPaymentId, "pay_456");
  assert.equal(db.docs.get("razorpayWebhookEvents/event_12345678").orderId, "order-1");
});

test("webhook retries are idempotent", async () => {
  const db = makeDb({ order, link: { orderId: "order-1", uid: "user-1" }, seen: true });
  const result = await reconcileRazorpayCapturedEvent({ db, event, eventId: "event_12345678" });
  assert.equal(result.duplicate, true);
  assert.equal(db.docs.get("orders/order-1").paymentStatus, "pending");
});

test("captured events cannot credit an order with a different amount or currency", async () => {
  const db = makeDb({ order: { ...order, total: 999 }, link: { orderId: "order-1", uid: "user-1" } });
  await assert.rejects(
    reconcileRazorpayCapturedEvent({ db, event, eventId: "event_abcdefgh" }),
    /does not match/,
  );
});

test("unsupported events are acknowledged without changing orders", async () => {
  const db = makeDb();
  const result = await reconcileRazorpayCapturedEvent({
    db, event: { event: "payment.failed" }, eventId: "event_abcdefgh",
  });
  assert.equal(result.ignored, true);
});

test("malformed event IDs are rejected", async () => {
  await assert.rejects(
    reconcileRazorpayCapturedEvent({ db: makeDb(), event, eventId: "bad" }),
    /event ID/,
  );
});
