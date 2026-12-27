import assert from "node:assert/strict";
import test from "node:test";
import { getProviderReadiness } from "../server/readinessService.mjs";

test("provider readiness reports presence only and never exposes credentials", () => {
  const report = getProviderReadiness({
    RAZORPAY_KEY_ID: "rzp_test_private",
    RAZORPAY_KEY_SECRET: "private-secret",
    RAZORPAY_WEBHOOK_SECRET: "webhook-secret",
    SHIPROCKET_API_EMAIL: "merchant@example.test",
    SHIPROCKET_API_PASSWORD: "carrier-secret",
    SHIPROCKET_PICKUP_POSTCODE: "500001",
  });
  assert.equal(report.razorpay.credentialsPresent, true);
  assert.equal(report.razorpay.webhookSecretPresent, true);
  assert.equal(report.shiprocket.credentialsPresent, true);
  assert.equal(report.shiprocket.pickupPostcodeConfigured, true);
  assert.equal(report.razorpay.liveCheckoutEnabled, false);
  assert.equal(report.shiprocket.shipmentCreationEnabled, false);
  const serialized = JSON.stringify(report);
  for (const secret of ["rzp_test_private", "private-secret", "webhook-secret", "carrier-secret", "merchant@example.test"]) {
    assert.equal(serialized.includes(secret), false);
  }
});

test("provider readiness identifies missing and malformed configuration safely", () => {
  const report = getProviderReadiness({
    RAZORPAY_KEY_ID: "rzp_test_id",
    SHIPROCKET_PICKUP_POSTCODE: "1234",
  });
  assert.equal(report.razorpay.credentialsPresent, false);
  assert.equal(report.razorpay.webhookSecretPresent, false);
  assert.equal(report.shiprocket.credentialsPresent, false);
  assert.equal(report.shiprocket.pickupPostcodeConfigured, false);
  assert.equal(report.liveOrdersEnabled, false);
  assert.equal(report.codEnabled, false);
});

test("market report separates candidate countries from activated and reviewed markets", () => {
  const report = getProviderReadiness({}, {
    allowedCountries: ["IN", "AE"],
    activeCountries: ["IN"],
    complianceApprovedCountries: ["IN"],
    countryShippingRates: { IN: { standard: 100, express: 200 } },
    shippingRates: null,
    countryTaxRateBps: { IN: 500 },
    taxRateBps: null,
    countryDeliveryEstimates: { IN: { standard: "carrier estimate", express: "carrier estimate" } },
    liveOrdersEnabled: false,
    codEnabled: false,
    codAllowedCountries: ["IN"],
  });
  assert.deepEqual(report.markets.map((market) => ({
    country: market.country,
    active: market.active,
    complianceRecorded: market.complianceRecorded,
    hasShippingRates: market.hasShippingRates,
    hasTaxRate: market.hasTaxRate,
    hasDeliveryEstimate: market.hasDeliveryEstimate,
  })), [
    { country: "IN", active: true, complianceRecorded: true, hasShippingRates: true, hasTaxRate: true, hasDeliveryEstimate: true },
    { country: "AE", active: false, complianceRecorded: false, hasShippingRates: false, hasTaxRate: false, hasDeliveryEstimate: false },
  ]);
});
