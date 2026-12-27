function present(env, key) {
  return typeof env[key] === "string" && env[key].trim().length > 0;
}

export function getProviderReadiness(env = process.env, commerceConfig = null) {
  const razorpay = {
    credentialsPresent: present(env, "RAZORPAY_KEY_ID") && present(env, "RAZORPAY_KEY_SECRET"),
    webhookSecretPresent: present(env, "RAZORPAY_WEBHOOK_SECRET"),
    liveCheckoutEnabled: false,
    note: "Credentials being present does not verify the merchant account or enable payment collection.",
  };
  const shiprocket = {
    credentialsPresent: present(env, "SHIPROCKET_API_EMAIL") && present(env, "SHIPROCKET_API_PASSWORD"),
    pickupPostcodeConfigured: /^\d{6}$/.test(String(env.SHIPROCKET_PICKUP_POSTCODE ?? "").trim()),
    internationalRatesImplemented: true,\n    internationalPlanEnabled: env.SHIPROCKET_INTERNATIONAL_ENABLED === "true",\n    internationalRatesBlockedByPlan: "Shiprocket international courier serviceability requires an Advanced or Pro plan; MOVA must not activate a paid plan under the current zero-spend policy.",
    shipmentCreationEnabled: false,
    codFulfilmentEnabled: false,
    note: "Credentials and pickup details must be tested against the carrier account before fulfilment is enabled.",
  };
  const indiaTax = { sellerGstRegistrationStateConfigured: /^\d{2}$/.test(String(env.GST_REGISTRATION_STATE_CODE ?? "")) };
  const markets = (commerceConfig?.allowedCountries ?? []).map((country) => ({
    country,
    active: commerceConfig.activeCountries.includes(country),
    complianceRecorded: commerceConfig.complianceApprovedCountries.includes(country),
    hasShippingRates: Boolean(commerceConfig.countryShippingRates[country] ?? (commerceConfig.activeCountries.length === 1 ? commerceConfig.shippingRates : null)),
    hasTaxRate: commerceConfig.countryTaxRateBps[country] !== undefined || (commerceConfig.activeCountries.length === 1 && commerceConfig.taxRateBps !== null),
    hasDeliveryEstimate: Boolean(commerceConfig.countryDeliveryEstimates[country]),
  }));
  return {
    razorpay,
    shiprocket,
    indiaTax,
    markets,
    liveOrdersEnabled: commerceConfig?.liveOrdersEnabled === true,
    codEnabled: commerceConfig?.codEnabled === true,
    codAllowedCountries: commerceConfig?.codAllowedCountries ?? [],
  };
}
