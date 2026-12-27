import { firebaseAuth } from "../firebase";
import type { Order } from "../types";

const API_BASE = import.meta.env.VITE_COMMERCE_API_URL?.trim().replace(/\/$/, "") ?? "";

export interface CommerceHealth {
  ok: boolean;
  firestoreConnected: boolean;
  service: string;
  onlinePayments: false;
  commerceConfigured: boolean;
  liveOrdersEnabled?: boolean;
  commerceConfigurationError?: string;
  cashOnDeliveryConfigured: boolean;
  codAllowedCountries?: string[];
  currency: string | null;
  originCountry: string | null;
  allowedCountries: string[];
  countryCurrencies?: Record<string, string>;
  shippingRates: { standard: number; express: number } | null;
  countryShippingRates?: Record<string, { standard: number; express: number }>;
  deliveryEstimates: { standard?: string; express?: string } | null;
  countryDeliveryEstimates?: Record<string, { standard: string; express: string }>;
}

export interface CheckoutRequest {
  items: Array<{
    productId: string;
    size: string;
    colorId?: string;
    quantity: number;
  }>;
  shippingAddress: {
    firstName: string;
    lastName: string;
    street: string;
    city: string;
    postal: string;
    country: string;
    stateCode?: string;
    phone: string;
  };
  shippingMethod: "standard" | "express";
  promoCode?: string;
}

export interface CheckoutQuote {
  items: Array<{
    productId: string;
    name: string;
    colorName: string;
    size: string;
    qty: number;
    price: number;
    image: string;
  }>;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  currency: string;
  displayCurrency?: string;
  displayRate?: number;
  displayRateDate?: string | null;
  displayConversionAvailable?: boolean;
  displaySubtotal?: number;
  displayDiscount?: number;
  displayShipping?: number;
  displayTax?: number;
  displayTotal?: number;
  codAvailable?: boolean;
  deliveryEstimate: string;
}

function requireApiBase(): string {
  if (!API_BASE) throw new Error("The trusted commerce API has not been configured.");
  return API_BASE;
}

async function authenticatedRequest(path: string, body: unknown, idempotencyKey?: string) {
  const base = requireApiBase();
  const identity = firebaseAuth?.currentUser;
  if (!identity) throw new Error("Sign in to continue with secure checkout.");
  const token = await identity.getIdToken();
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "The commerce service could not complete this request.");
  return result;
}

export async function fetchCommerceHealth(): Promise<CommerceHealth | null> {
  if (!API_BASE) return null;
  const response = await fetch(`${API_BASE}/health`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("The commerce service is not responding.");
  return response.json() as Promise<CommerceHealth>;
}

export async function requestCheckoutQuote(request: CheckoutRequest): Promise<CheckoutQuote> {
  return authenticatedRequest("/api/checkout/quote", request) as Promise<CheckoutQuote>;
}

export async function createCashOnDeliveryOrder(request: CheckoutRequest, idempotencyKey: string): Promise<Order> {
  return authenticatedRequest("/api/orders", request, idempotencyKey) as Promise<Order>;
}

export interface IndiaPricingPreview {
  country: "IN";
  stateCode: string;
  supplyType: "intra_state" | "inter_state";
  currency: "INR";
  pricingMode: "tax_inclusive";
  items: Array<{
    productId: string;
    name: string;
    hsnCode: string;
    gstRateBps: number;
    quantity: number;
    unitPriceInr: number;
    lineTotalInr: number;
    taxIncludedInr: number;
    cgstInr: number;
    sgstInr: number;
    igstInr: number;
    taxableValueInr: number;
  }>;
  subtotal: number;
  taxIncluded: number;
  cgst: number;
  sgst: number;
  igst: number;
  taxableValue: number;
  total: number;
  shipping: null;
  shippingStatus: string;
  checkoutReady: false;
  notice: string;
}

export async function requestIndiaPricingPreview(items: Array<{ productId: string; quantity: number }>, stateCode: string): Promise<IndiaPricingPreview> {
  return authenticatedRequest("/api/checkout/india-pricing-preview", { items, stateCode }) as Promise<IndiaPricingPreview>;
}

export interface IndiaShippingRates {
  currency: "INR";
  parcelCount: number;
  standard: number;
  express: number;
  parcels: Array<{ productId: string; productName: string; couriers: Array<{ courierId: number; courierName: string; rate: number; estimatedDays: number; etd: string }> }>;
}
export async function requestIndiaShippingRates(items: Array<{ productId: string; quantity: number }>, deliveryPostcode: string): Promise<IndiaShippingRates> {
  return authenticatedRequest("/api/shipping/india/rates", { items, deliveryPostcode }) as Promise<IndiaShippingRates>;
}


export type ReturnRequestReason = "wrong_item" | "damaged_or_defective" | "size_or_fit" | "changed_mind";

export interface ReturnRequestRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  reason: ReturnRequestReason;
  note?: string;
  items: Array<{ productId: string; name: string; size: string; quantity: number; unitPrice: number }>;
  currency: string;
  status: "requested" | "approved" | "rejected" | "received";
  createdAt: string;
  updatedAt: string;
  reviewHistory?: Array<{ from: string; to: string; at: string }>;
}

async function authenticatedRead(path: string) {
  const base = requireApiBase();
  const identity = firebaseAuth?.currentUser;
  if (!identity) throw new Error("Sign in to view your return requests.");
  const token = await identity.getIdToken();
  const response = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "The request could not be loaded.");
  return result;
}

async function authenticatedPatch(path: string, body: unknown) {
  const base = requireApiBase();
  const identity = firebaseAuth?.currentUser;
  if (!identity) throw new Error("Sign in with an authorised account.");
  const token = await identity.getIdToken();
  const response = await fetch(`${base}${path}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "The update could not be completed.");
  return result;
}

export async function fetchCustomerReturnRequests(): Promise<ReturnRequestRecord[]> {
  const result = await authenticatedRead("/api/returns");
  return Array.isArray(result.requests) ? result.requests as ReturnRequestRecord[] : [];
}

export async function fetchAdminReturnRequests(): Promise<ReturnRequestRecord[]> {
  const result = await authenticatedRead("/api/admin/returns");
  return Array.isArray(result.requests) ? result.requests as ReturnRequestRecord[] : [];
}

export async function updateAdminReturnStatus(requestId: string, status: "approved" | "rejected" | "received"): Promise<ReturnRequestRecord> {
  return authenticatedPatch(`/api/admin/returns/${encodeURIComponent(requestId)}/status`, { status }) as Promise<ReturnRequestRecord>;
}

export async function submitCustomerReturnRequest(input: {
  orderId: string;
  reason: ReturnRequestReason;
  note?: string;
  items: Array<{ productId: string; size: string; quantity: number }>;
}): Promise<{ id: string; status: "requested"; reused?: boolean }> {
  return authenticatedRequest("/api/returns", input, crypto.randomUUID()) as Promise<{
    id: string;
    status: "requested";
    reused?: boolean;
  }>;
}


export interface IndiaCodCourierRates {
  country: "IN";
  currency: "INR";
  cod: true;
  parcelCount: number;
  parcels: Array<{
    productId: string;
    productName: string;
    couriers: Array<{ courierId: number; courierName: string; rate: number; estimatedDays: number; etd: string }>;
  }>;
}
export async function requestIndiaCodCourierRates(items: Array<{ productId: string; quantity: number }>, deliveryPostcode: string): Promise<IndiaCodCourierRates> {
  return authenticatedRequest("/api/shipping/india/cod-rates", { items, deliveryPostcode }) as Promise<IndiaCodCourierRates>;
}

export interface RazorpayCheckoutSession {
  reused: boolean;
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  mode: "test" | "live";
}
export async function createRazorpayPaymentSession(request: CheckoutRequest, idempotencyKey: string): Promise<RazorpayCheckoutSession> {
  return authenticatedRequest("/api/payments/session", request, idempotencyKey) as Promise<RazorpayCheckoutSession>;
}
export async function verifyRazorpayPayment(input: {
  orderId: string;
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}): Promise<{ verified: boolean; awaitingCaptureWebhook: boolean; orderId: string }> {
  const base = requireApiBase();
  const identity = firebaseAuth?.currentUser;
  if (!identity) throw new Error("Sign in to verify this payment.");
  const token = await identity.getIdToken();
  const response = await fetch(`${base}/api/payments/razorpay/verify`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "The payment could not be verified.");
  return result;
}
