import assert from "node:assert/strict";
import test from "node:test";
import { createRazorpayCheckoutSession, verifyRazorpayCheckoutPayment } from "../server/paymentCheckoutService.mjs";
import { HttpError } from "../server/orderService.mjs";
import { createHmac } from "node:crypto";

class FakeDb {
  constructor() { this.store = new Map(); }
  doc(path) { return { path, id: path.split("/").at(-1) }; }
  collection(name) { return { doc: (id) => this.doc(`${name}/${id}`) }; }
  async runTransaction(callback) {
    const writes = [];
    const tx = {
      get: async (ref) => { const value = this.store.get(ref.path); return { exists: value !== undefined, data: () => structuredClone(value) }; },
      create: (ref, value) => writes.push({ kind: "create", path: ref.path, value }),
      update: (ref, value) => writes.push({ kind: "update", path: ref.path, value }),
    };
    const result = await callback(tx);
    for (const write of writes) {
      if (write.kind === "create" && this.store.has(write.path)) throw new Error("already exists");
      if (write.kind === "update" && !this.store.has(write.path)) throw new Error("missing");
      this.store.set(write.path, write.kind === "update" ? { ...this.store.get(write.path), ...structuredClone(write.value) } : structuredClone(write.value));
    }
    return result;
  }
}
const product = { status: "published", name: "Test Shoe", price: 100, sizes: ["42"], colors: [{id:"black",name:"Black"}], images: [], inventory: { "42": 3 } };
const body = { items:[{productId:"p01",size:"42",colorId:"black",quantity:1}], shippingAddress:{firstName:"Test",lastName:"Customer",street:"1 Test Street",city:"Hyderabad",postal:"500001",country:"IN",phone:"+910000000000",stateCode:"36"}, shippingMethod:"standard", promoCode:"" };
function setup() {
  Object.assign(process.env, {
    STORE_CURRENCY:"EUR", STORE_ORIGIN_COUNTRY:"IN", ALLOWED_SHIPPING_COUNTRIES:"IN",
    ACTIVE_SHIPPING_COUNTRIES:"IN", COUNTRY_CURRENCY_MAP_JSON:'{"IN":"INR"}',
    COUNTRY_SHIPPING_RATES_JSON:'{"IN":{"standard":5,"express":15}}',
    COUNTRY_TAX_RATE_BPS_JSON:'{"IN":1000}',
    COUNTRY_DELIVERY_ESTIMATES_JSON:'{"IN":{"standard":"3-5 days","express":"1-2 days"}}',
    COUNTRY_COMPLIANCE_APPROVED:"IN", LIVE_ORDERS_ENABLED:"false",
    RAZORPAY_MODE:"test", RAZORPAY_CHECKOUT_ENABLED:"true", RAZORPAY_LIVE_APPROVED:"false",
    RAZORPAY_KEY_ID:"rzp_test_example", RAZORPAY_KEY_SECRET:"test_secret",
  });
  const db = new FakeDb();
  db.store.set("products/p01", structuredClone(product));
  return db;
}
test("Razorpay test session reserves stock and stores a provider-order mapping", async () => {
  const db = setup();
  const result = await createRazorpayCheckoutSession({
    db, uid:"customer-1", email:"customer@example.test", body, idempotencyKey:"payment-session-0001",
    fetchImpl: async () => ({ ok:true, json:async()=>({id:"order_test123",amount:11550,currency:"EUR",status:"created"}) }),
  });
  assert.equal(result.mode,"test");
  assert.equal(result.currency,"EUR");
  assert.equal(db.store.get("products/p01").inventory["42"],2);
  assert.equal(db.store.get(`orders/${result.orderId}`).paymentSessionStatus,"ready");
  assert.equal(db.store.get(`paymentOrderLinks/${result.razorpayOrderId}`).uid,"customer-1");
});
test("Razorpay payment session stays disabled by default and never permits unapproved live mode", async () => {
  const db = setup();
  process.env.RAZORPAY_CHECKOUT_ENABLED = "false";
  await assert.rejects(createRazorpayCheckoutSession({db,uid:"customer-1",email:"x",body,idempotencyKey:"payment-session-0002"}),(e)=>e instanceof HttpError&&e.status===503);
  process.env.RAZORPAY_CHECKOUT_ENABLED = "true";
  process.env.RAZORPAY_MODE = "live";
  await assert.rejects(createRazorpayCheckoutSession({db,uid:"customer-1",email:"x",body,idempotencyKey:"payment-session-0003"}),(e)=>e instanceof HttpError&&e.status===403);
});
test("provider creation failure releases the reserved stock", async () => {
  const db = setup();
  await assert.rejects(createRazorpayCheckoutSession({
    db,uid:"customer-1",email:"x",body,idempotencyKey:"payment-session-0004",
    fetchImpl: async()=>({ok:false,json:async()=>({error:{description:"test provider failure"}})}),
  }));
  assert.equal(db.store.get("products/p01").inventory["42"],3);
});
test("payment callback requires a valid signature and linked customer order", async () => {
  const db=setup();
  const session=await createRazorpayCheckoutSession({db,uid:"customer-1",email:"x",body,idempotencyKey:"payment-session-0005",fetchImpl:async()=>({ok:true,json:async()=>({id:"order_test456",amount:11550,currency:"EUR",status:"created"})})});
  await assert.rejects(verifyRazorpayCheckoutPayment({db,uid:"customer-1",orderId:session.orderId,paymentId:"pay_test123",razorpayOrderId:session.razorpayOrderId,signature:"bad"}),(e)=>e instanceof HttpError&&e.status===401);
});

test("valid checkout signature is recorded but payment remains pending until captured webhook", async () => {
  const db = setup();
  const session = await createRazorpayCheckoutSession({
    db, uid:"customer-2", email:"customer@example.test", body,
    idempotencyKey:"payment-session-0006",
    fetchImpl: async () => ({ ok:true, json:async()=>({id:"order_test789",amount:11550,currency:"EUR",status:"created"}) }),
  });
  const paymentId = "pay_test789";
  const signature = createHmac("sha256", "test_secret")
    .update(`${session.razorpayOrderId}|${paymentId}`).digest("hex");
  const result = await verifyRazorpayCheckoutPayment({
    db, uid:"customer-2", orderId:session.orderId, paymentId,
    razorpayOrderId:session.razorpayOrderId, signature,
  });
  assert.equal(result.verified, true);
  assert.equal(result.awaitingCaptureWebhook, true);
  assert.equal(db.store.get(`orders/${session.orderId}`).paymentStatus, "pending");
  assert.equal(db.store.get(`orders/${session.orderId}`).paymentVerificationStatus, "signature_verified");
});
