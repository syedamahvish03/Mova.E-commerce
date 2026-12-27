const BASE_URL = "https://apiv2.shiprocket.in/v1/external";
let tokenCache = { token: "", expiresAt: 0 };

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Shiprocket is not configured: ${name} is missing.`);
  return value;
}

async function responseJson(response, label) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload?.message === "string" ? payload.message : `${label} request failed.`;
    throw new Error(message.slice(0, 240));
  }
  return payload;
}

async function getToken(fetchImpl) {
  if (tokenCache.token && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  const response = await fetchImpl(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email: required("SHIPROCKET_API_EMAIL"), password: required("SHIPROCKET_API_PASSWORD") }),
    signal: AbortSignal.timeout(10_000),
  });
  const payload = await responseJson(response, "Shiprocket authentication");
  if (typeof payload?.token !== "string" || payload.token.length < 20) {
    throw new Error("Shiprocket authentication returned no usable API token.");
  }
  // Shiprocket documents a 10-day token lifetime. Refresh one day early.
  tokenCache = { token: payload.token, expiresAt: Date.now() + 9 * 24 * 60 * 60 * 1000 };
  return tokenCache.token;
}

export function resetShiprocketTokenCacheForTests() {
  tokenCache = { token: "", expiresAt: 0 };
}

function positiveNumber(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(`${label} must be a positive number.`);
  return number;
}

export async function getShiprocketCourierRates({
  deliveryPostcode,
  weightGrams,
  lengthCm,
  widthCm,
  heightCm,
  cod = false,
  fetchImpl = fetch,
}) {
  const pickupPostcode = required("SHIPROCKET_PICKUP_POSTCODE");
  if (!/^\d{6}$/.test(pickupPostcode) || !/^\d{6}$/.test(String(deliveryPostcode ?? ""))) {
    throw new Error("Shiprocket pickup and delivery postcodes must be six digits.");
  }
  const weightKg = positiveNumber(weightGrams, "Packed parcel weight") / 1000;
  const length = positiveNumber(lengthCm, "Packed parcel length");
  const breadth = positiveNumber(widthCm, "Packed parcel width");
  const height = positiveNumber(heightCm, "Packed parcel height");
  const token = await getToken(fetchImpl);
  const query = new URLSearchParams({
    pickup_postcode: pickupPostcode,
    delivery_postcode: String(deliveryPostcode),
    cod: cod ? "1" : "0",
    weight: String(weightKg),
    length: String(length),
    breadth: String(breadth),
    height: String(height),
  });
  const response = await fetchImpl(`${BASE_URL}/courier/serviceability/?${query}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  const payload = await responseJson(response, "Shiprocket courier serviceability");
  const companies = payload?.data?.available_courier_companies;
  if (!Array.isArray(companies)) throw new Error("Shiprocket returned an invalid courier-rate response.");
  return companies.map((courier) => ({
    courierId: Number(courier.courier_company_id),
    courierName: String(courier.courier_name ?? "Courier"),
    rate: Number(courier.rate ?? courier.freight_charge),
    estimatedDays: Number(courier.estimated_delivery_days ?? courier.etd),
    etd: String(courier.etd ?? ""),
  })).filter((courier) =>
    Number.isInteger(courier.courierId) && courier.courierId > 0 &&
    Number.isFinite(courier.rate) && courier.rate >= 0
  ).sort((a, b) => a.rate - b.rate);
}


/**
 * Shiprocket international serviceability is an account-plan-gated quote only.
 * It never creates an order or books a shipment. Keep disabled under MOVA's
 * zero-spend policy unless an eligible plan is already available at no cost
 * and the owner explicitly authorizes use.
 */
export async function getShiprocketInternationalCourierRates({
  deliveryCountry,
  weightGrams,
  fetchImpl = fetch,
}) {
  if (process.env.SHIPROCKET_INTERNATIONAL_ENABLED !== "true") {
    throw new Error("Shiprocket international rates are disabled. The feature requires an eligible Advanced or Pro account plan and owner approval.");
  }
  const country = String(deliveryCountry ?? "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country) || country === "IN") {
    throw new Error("Choose a valid international destination country.");
  }
  const pickupPostcode = required("SHIPROCKET_PICKUP_POSTCODE");
  if (!/^\\d{6}$/.test(pickupPostcode)) throw new Error("Shiprocket pickup postcode must be six digits.");
  const weightKg = positiveNumber(weightGrams, "Packed parcel weight") / 1000;
  const token = await getToken(fetchImpl);
  const query = new URLSearchParams({
    delivery_country: country,
    pickup_postcode: pickupPostcode,
    cod: "0",
    weight: String(weightKg),
  });
  const response = await fetchImpl(`${BASE_URL}/courier/international/serviceability?${query}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  const payload = await responseJson(response, "Shiprocket international courier serviceability");
  const companies = payload?.data?.available_courier_companies;
  if (!Array.isArray(companies)) throw new Error("Shiprocket returned an invalid international courier-rate response.");
  return companies.map((courier) => ({
    courierId: Number(courier.courier_company_id),
    courierName: String(courier.courier_name ?? "International courier"),
    rate: Number(courier.rate ?? courier.freight_charge),
    currency: String(courier.currency ?? "INR").toUpperCase(),
    estimatedDays: Number(courier.estimated_delivery_days ?? courier.etd),
    etd: String(courier.etd ?? ""),
  })).filter((courier) =>
    Number.isInteger(courier.courierId) && courier.courierId > 0 &&
    Number.isFinite(courier.rate) && courier.rate >= 0 &&
    /^[A-Z]{3}$/.test(courier.currency)
  ).sort((a, b) => a.rate - b.rate);
}
