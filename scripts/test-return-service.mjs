import assert from "node:assert/strict";
import test from "node:test";
import { createReturnRequest } from "../server/returnService.mjs";
import { HttpError } from "../server/orderService.mjs";

class FakeFirestore {
  constructor(initial = {}) { this.store = new Map(Object.entries(initial)); }
  doc(path) { return { path, id: path.split("/").at(-1) }; }
  async runTransaction(callback) {
    const writes = [];
    const tx = {
      get: async (ref) => {
        const value = this.store.get(ref.path);
        return { exists: value !== undefined, data: () => structuredClone(value) };
      },
      create: (ref, value) => writes.push({ path: ref.path, value }),
    };
    const result = await callback(tx);
    for (const write of writes) {
      if (this.store.has(write.path)) throw new Error("document already exists");
      this.store.set(write.path, structuredClone(write.value));
    }
    return result;
  }
}

const order = {
  id: "order-1", uid: "customer-1", number: "MOVA-ORDER1",
  status: "delivered", currency: "EUR",
  items: [{ productId: "p01", name: "Atelier Shoe", size: "42", qty: 2, price: 120 }],
};
const makeDb = (status = "delivered") => new FakeFirestore({
  "orders/order-1": { ...order, status },
  "users/customer-1/orders/order-1": { ...order, status },
});
const body = {
  orderId: "order-1",
  reason: "size_or_fit",
  note: "The fit is too narrow.",
  items: [{ productId: "p01", size: "42", quantity: 1 }],
};

test("customer can request a return for an item in a delivered order", async () => {
  const db = makeDb();
  const result = await createReturnRequest({
    db, uid: "customer-1", body, idempotencyKey: "return-request-001",
  });
  assert.equal(result.status, "requested");
  assert.equal(result.reason, "size_or_fit");
  assert.equal(result.items[0].quantity, 1);
  assert.ok(db.store.has(`returnRequests/${result.id}`));
  assert.ok(db.store.has(`users/customer-1/returnRequests/${result.id}`));
  assert.equal(db.store.has("orders/order-1"), true);
});

test("return request retries are idempotent", async () => {
  const db = makeDb();
  const first = await createReturnRequest({
    db, uid: "customer-1", body, idempotencyKey: "return-request-002",
  });
  const retry = await createReturnRequest({
    db, uid: "customer-1", body, idempotencyKey: "return-request-002",
  });
  assert.equal(retry.id, first.id);
  assert.equal(retry.reused, true);
  assert.equal([...db.store.keys()].filter((key) => key.startsWith("returnRequests/")).length, 1);
});

test("returns are blocked until the order is delivered", async () => {
  await assert.rejects(
    createReturnRequest({ db: makeDb("shipped"), uid: "customer-1", body, idempotencyKey: "return-request-003" }),
    (error) => error instanceof HttpError && error.status === 409,
  );
});

test("return quantities cannot exceed the purchased quantity", async () => {
  const invalid = { ...body, items: [{ productId: "p01", size: "42", quantity: 3 }] };
  await assert.rejects(
    createReturnRequest({ db: makeDb(), uid: "customer-1", body: invalid, idempotencyKey: "return-request-004" }),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test("invalid reasons and missing idempotency keys are rejected", async () => {
  await assert.rejects(
    createReturnRequest({ db: makeDb(), uid: "customer-1", body: { ...body, reason: "refund_me" }, idempotencyKey: "return-request-005" }),
    (error) => error instanceof HttpError && error.status === 400,
  );
  await assert.rejects(
    createReturnRequest({ db: makeDb(), uid: "customer-1", body, idempotencyKey: "bad" }),
    (error) => error instanceof HttpError && error.status === 400,
  );
});
