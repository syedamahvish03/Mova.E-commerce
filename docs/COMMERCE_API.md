# MOVA commerce API

The API is a separate Node service so it can run on a free external host without Firebase Cloud Functions or a Firebase Blaze upgrade. It uses Firebase Admin SDK only on the server; never place its service-account JSON in Vite variables or commit it.

## Current endpoints

- `GET /health` — process health and payment readiness flags
- `GET /api/admin/media/auth` — brand-admin-only, rate-limited, short-lived ImageKit upload signature (private key never leaves the server)
- `POST /api/checkout/quote` — verifies published products, size variants, inventory, shipping region, server prices, promotions, shipping, and tax
- `POST /api/orders` — creates cash-on-delivery orders only when `COD_ENABLED=true`; stock is reserved transactionally and the Idempotency-Key prevents duplicate orders
- `GET /api/admin/orders` — brand-admin order list
- `PATCH /api/admin/orders/:orderId/status` — brand-admin fulfilment transitions; cancelling a pre-shipment order restores stock and each change is written to the protected audit log
- `PATCH /api/admin/orders/:orderId/payment/collected` — brand-admin confirmation that cash was actually collected for a delivered COD order; updates customer and admin order records and writes an audit event
- `POST /api/payments/session` — intentionally returns 503 until an online payment provider is selected and integrated

## Required server environment

- `FIREBASE_SERVICE_ACCOUNT_JSON` — service-account JSON stored as a server secret
- `APP_ORIGINS` — comma-separated exact storefront origins; required in production
- `STORE_CURRENCY=EUR` — the current catalogue prices are stored in EUR; the API refuses a different currency until a conversion strategy exists
- `STORE_ORIGIN_COUNTRY=IN` — MOVA's dispatch origin, currently India; use a two-letter ISO country code
- `STORE_BRAND_CODE=MOVA` — short order-reference prefix; update it alongside `VITE_BRAND_NAME` when the final brand is chosen
- `ALLOWED_SHIPPING_COUNTRIES` — comma-separated uppercase country codes
- `SHIPPING_RATES_JSON` — default standard/express rates in major currency units
- `TAX_RATE_BPS` — default tax rate in basis points; 0 is allowed only when appropriate for the store's tax obligations
- `COUNTRY_SHIPPING_RATES_JSON` — required for multiple enabled countries; maps each allowed country code to standard/express shipping rates
- `COUNTRY_TAX_RATE_BPS_JSON` — required for multiple enabled countries; maps each allowed country code to its legally verified tax rate in basis points
- `COD_ENABLED=false` — keep disabled until the store's delivery and cash-collection process is configured
- `PROMO_CODES_JSON` — optional server-owned promotion configuration
- `DELIVERY_ESTIMATES_JSON` — optional server-owned delivery text
- `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_PRIVATE_KEY` — optional server-only credentials for signed product image uploads

The API currently accepts only cash on delivery. Online payment is not simulated and no card data is collected. Cash on delivery can become available after the API is hosted and the country, tax, shipping and cash-collection settings are verified. A delivered COD order remains payment-pending until a brand administrator explicitly confirms that the courier collected the cash; delivery alone is not treated as proof of settlement. This confirmation is idempotent and audit-logged. Online payments remain disabled until a hosted provider is selected and integrated.

## Run locally

```bash
npm run check:server
npm run start:api
```

The API will refuse to start without `FIREBASE_SERVICE_ACCOUNT_JSON`. Do not paste service-account JSON into chat or commit it.


## Optional free image hosting

The admin image manager supports signed direct uploads to ImageKit when its server-side credentials are configured; hosted HTTPS URLs remain available as a fallback. ImageKit's current Forever Free tier lists 3 GB media storage and 20 GB monthly bandwidth. It has fixed limits, so uploads/delivery can stop when the quota is reached; do not add billing or upgrade automatically. See [ImageKit pricing](https://imagekit.io/plans/) and [official upload authentication](https://imagekit.io/docs/integration/javascript). The app keeps the private key on the commerce API only.


## Multi-country checkout

MOVA's proposed first destination list is India (IN), UAE (AE), Saudi Arabia (SA), United Kingdom (GB), United States (US), Germany (DE), France (FR), Italy (IT), Netherlands (NL), Canada (CA), Australia (AU), and Singapore (SG). This is a staged market shortlist, not a declaration that shipping is commercially enabled in every market. The dispatch origin is India (IN).

The checkout validates the selected two-letter country code against `ALLOWED_SHIPPING_COUNTRIES`. When more than one country is enabled, the API requires a complete country-specific shipping-rate map and tax-rate map for every enabled country; it refuses to quote or accept orders if either map is incomplete. Shipping and tax are calculated server-side from the destination country, never from values submitted by the browser. The current catalogue and API currency remain EUR; international currency conversion is not enabled. Country eligibility, tax treatment, customs/import duties, shipping rates and delivery estimates must be verified before enabling each destination.
