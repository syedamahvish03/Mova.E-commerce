import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import {
  createRazorpayOrder,
  refundRazorpayPayment,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../server/razorpayService.mjs";

process.env.RAZORPAY_KEY_ID = "rzp_test_example";
process.env.RAZORPAY_KEY_SECRET = "test-secret-value";
process.env.RAZORPAY_WEBHOOK_SECRET = "webhook-secret-value";

test("Razorpay order creation uses server-side Basic auth and validates the response", async () => {
  let request;
  const order = await createRazorpayOrder({
    amountPaise: 125000,
    currency: "INR",
    receipt: "MOVA-TEST-001",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ id: "order_123456", amount: 125000, currency: "INR", status: "created" }) };
    },
  });
  assert.equal(order.id, "order_123456");
  assert.equal(order.amount, 125000);
  assert.equal(request.url, "https://api.razorpay.com/v1/orders");
  assert.match(request.options.headers.Authorization, /^Basic /);
  assert.equal(JSON.parse(request.options.body).amount, 125000);
});

test("Razorpay rejects invalid order amounts and malformed provider responses", async () => {
  await assert.rejects(createRazorpayOrder({ amountPaise: 99, currency: "INR", receipt: "MOVA-1" }), /at least 100 paise/);
  await assert.rejects(createRazorpayOrder({
    amountPaise: 100, currency: "INR", receipt: "MOVA-1",
    fetchImpl: async () => ({ ok: true, json: async () => ({ id: "bad", amount: 100, currency: "INR" }) }),
  }), /invalid order response/);
});

test("Razorpay payment and webhook signatures are verified with constant-time comparison", () => {
  const orderId = "order_123";
  const paymentId = "pay_456";
  const paymentSignature = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
  assert.equal(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: paymentSignature }), true);
  assert.equal(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: "0".repeat(64) }), false);
  const rawBody = Buffer.from('{"event":"payment.captured"}');
  const webhookSignature = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex");
  assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature: webhookSignature }), true);
  assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature: "0".repeat(64) }), false);
});

test("Razorpay refunds use server credentials and validate the refund response", async () => {
  let request;
  const refund = await refundRazorpayPayment({
    paymentId: "pay_456",
    amountPaise: 5000,
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ id: "rfnd_123", amount: 5000, status: "processed" }) };
    },
  });
  assert.equal(refund.id, "rfnd_123");
  assert.match(request.url, /payments\/pay_456\/refund$/);
  assert.equal(JSON.parse(request.options.body).amount, 5000);
});
