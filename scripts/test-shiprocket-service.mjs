import assert from "node:assert/strict";
import test from "node:test";
import { getShiprocketCourierRates, resetShiprocketTokenCacheForTests } from "../server/shiprocketService.mjs";

test("Shiprocket requests a token once and returns validated courier rates", async () => {
  process.env.SHIPROCKET_API_EMAIL = "api@example.test";
  process.env.SHIPROCKET_API_PASSWORD = "test-secret";
  process.env.SHIPROCKET_PICKUP_POSTCODE = "500001";
  resetShiprocketTokenCacheForTests();
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/auth/login")) {
      return { ok: true, json: async () => ({ token: "a".repeat(40) }) };
    }
    return { ok: true, json: async () => ({ data: { available_courier_companies: [
      { courier_company_id: 22, courier_name: "Economy", rate: "85.50", estimated_delivery_days: 5, etd: "5 days" },
      { courier_company_id: 11, courier_name: "Priority", rate: 140, estimated_delivery_days: 2, etd: "2 days" },
      { courier_company_id: 0, courier_name: "Invalid", rate: 12 },
      { courier_company_id: 33, courier_name: "Bad rate", rate: "not-a-rate" },
    ] } }) };
  };
  const first = await getShiprocketCourierRates({
    deliveryPostcode: "110001", weightGrams: 850, lengthCm: 30, widthCm: 20, heightCm: 12, fetchImpl,
  });
  const second = await getShiprocketCourierRates({
    deliveryPostcode: "110001", weightGrams: 850, lengthCm: 30, widthCm: 20, heightCm: 12, fetchImpl,
  });
  assert.equal(calls.length, 3);
  assert.equal(calls[0].options.method, "POST");
  assert.match(calls[1].url, /pickup_postcode=500001/);
  assert.match(calls[1].url, /weight=0.85/);
  assert.equal(first.length, 2);
  assert.equal(first[0].courierName, "Economy");
  assert.equal(first[1].estimatedDays, 2);
  assert.deepEqual(second, first);
});

test("Shiprocket refuses missing or malformed parcel and postal data", async () => {
  process.env.SHIPROCKET_API_EMAIL = "api@example.test";
  process.env.SHIPROCKET_API_PASSWORD = "test-secret";
  process.env.SHIPROCKET_PICKUP_POSTCODE = "500001";
  await assert.rejects(getShiprocketCourierRates({
    deliveryPostcode: "ABC", weightGrams: 850, lengthCm: 30, widthCm: 20, heightCm: 12,
  }), /postcodes must be six digits/);
  await assert.rejects(getShiprocketCourierRates({
    deliveryPostcode: "110001", weightGrams: 0, lengthCm: 30, widthCm: 20, heightCm: 12,
  }), /weight must be a positive number/);
});

test("Shiprocket rejects API authentication and serviceability failures", async () => {
  process.env.SHIPROCKET_API_EMAIL = "api@example.test";
  process.env.SHIPROCKET_API_PASSWORD = "test-secret";
  process.env.SHIPROCKET_PICKUP_POSTCODE = "500001";
  resetShiprocketTokenCacheForTests();
  await assert.rejects(getShiprocketCourierRates({
    deliveryPostcode: "110001", weightGrams: 850, lengthCm: 30, widthCm: 20, heightCm: 12,
    fetchImpl: async () => ({ ok: false, json: async () => ({ message: "Unauthorized" }) }),
  }), /Unauthorized/);
});


test("Shiprocket COD quote explicitly sends cod=1 to serviceability", async () => {
  process.env.SHIPROCKET_API_EMAIL = "api@example.test";
  process.env.SHIPROCKET_API_PASSWORD = "test-secret";
  process.env.SHIPROCKET_PICKUP_POSTCODE = "500001";
  resetShiprocketTokenCacheForTests();
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/auth/login")) return { ok: true, json: async () => ({ token: "b".repeat(40) }) };
    return { ok: true, json: async () => ({ data: { available_courier_companies: [
      { courier_company_id: 44, courier_name: "COD Courier", rate: 105, estimated_delivery_days: 4 },
    ] } }) };
  };
  const result = await getShiprocketCourierRates({
    deliveryPostcode: "500002", weightGrams: 900, lengthCm: 30, widthCm: 20, heightCm: 12,
    cod: true, fetchImpl,
  });
  assert.equal(new URL(calls[1].url).searchParams.get("cod"), "1");
  assert.equal(result[0].courierName, "COD Courier");
});


test("international serviceability fails closed without an explicitly enabled eligible plan", async () => {
  process.env.SHIPROCKET_INTERNATIONAL_ENABLED = "false";
  let called = false;
  await assert.rejects(
    (await import("../server/shiprocketService.mjs")).getShiprocketInternationalCourierRates({
      deliveryCountry: "GB", weightGrams: 900,
      fetchImpl: async () => { called = true; throw new Error("network should not be called"); },
    }),
    /disabled.*Advanced or Pro/i,
  );
  assert.equal(called, false);
});
