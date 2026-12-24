import { createHmac, timingSafeEqual } from "node:crypto";

const API_BASE = "https://api.razorpay.com/v1";

function credentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Razorpay is not configured. Add server-side test or live API credentials.");
  return { keyId, keySecret };
}

function signatureMatches(expected, received) {
  if (typeof received !== "string" || !/^[a-f0-9]{64}$/i.test(received)) return false;
  const left = Buffer.from(expected, "hex");
  const right = Buffer.from(received, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

async function apiRequest(path, { method = "POST", body, fetchImpl = fetch } = {}) {
  const { keyId, keySecret } = credentials();
  const authorization = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetchImpl(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Basic ${authorization}`,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(12_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const description = typeof payload?.error?.description === "string"
      ? payload.error.description
      : "The payment provider request could not be completed.";
    throw new Error(description.slice(0, 240));
  }
  return payload;
}

export async function createRazorpayOrder({
  amountPaise,
  currency,
  receipt,
  notes = {},
  fetchImpl = fetch,
}) {
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) {
    throw new Error("Razorpay amount must be an integer of at least 100 paise.");
  }
  if (!/^[A-Z]{3}$/.test(String(currency ?? ""))) throw new Error("Razorpay currency must be a three-letter ISO code.");
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(receipt ?? ""))) throw new Error("Razorpay receipt must be 1–40 safe characters.");
  if (!notes || typeof notes !== "object" || Array.isArray(notes)) throw new Error("Razorpay notes must be an object.");
  const payload = await apiRequest("/orders", {
    fetchImpl,
    body: { amount: amountPaise, currency, receipt, notes },
  });
  if (typeof payload?.id !== "string" || !payload.id.startsWith("order_") ||
      Number(payload.amount) !== amountPaise || payload.currency !== currency) {
    throw new Error("Razorpay returned an invalid order response.");
  }
  return { id: payload.id, amount: amountPaise, currency, status: String(payload.status ?? "created") };
}

export function verifyRazorpayPaymentSignature({ orderId, paymentId, signature }) {
  const { keySecret } = credentials();
  if (!/^order_[A-Za-z0-9]+$/.test(String(orderId ?? "")) ||
      !/^pay_[A-Za-z0-9]+$/.test(String(paymentId ?? ""))) return false;
  const expected = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  return signatureMatches(expected, signature);
}

export function verifyRazorpayWebhookSignature({ rawBody, signature, webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET }) {
  if (typeof webhookSecret !== "string" || webhookSecret.length < 16) {
    throw new Error("Razorpay webhook secret is not configured.");
  }
  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody ?? ""));
  const expected = createHmac("sha256", webhookSecret).update(body).digest("hex");
  return signatureMatches(expected, signature);
}

export async function refundRazorpayPayment({ paymentId, amountPaise, notes = {}, fetchImpl = fetch }) {
  if (!/^pay_[A-Za-z0-9]+$/.test(String(paymentId ?? ""))) throw new Error("A valid Razorpay payment ID is required.");
  if (amountPaise !== undefined && (!Number.isSafeInteger(amountPaise) || amountPaise < 100)) {
    throw new Error("Refund amount must be an integer of at least 100 paise.");
  }
  const body = { notes, ...(amountPaise === undefined ? {} : { amount: amountPaise }) };
  const payload = await apiRequest(`/payments/${paymentId}/refund`, { fetchImpl, body });
  if (typeof payload?.id !== "string" || !payload.id.startsWith("rfnd_")) {
    throw new Error("Razorpay returned an invalid refund response.");
  }
  return { id: payload.id, paymentId, amount: Number(payload.amount), status: String(payload.status ?? "pending") };
}
