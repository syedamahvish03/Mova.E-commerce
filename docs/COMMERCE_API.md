# MOVA commerce API

The API is a separate Node service so it can run on a free external host without Firebase Cloud Functions or a Firebase Blaze upgrade. It uses Firebase Admin SDK only on the server; never place its service-account JSON in Vite variables or commit it.

## Current endpoints

- `GET /health` — process health and payment readiness flags
- `POST /api/checkout/quote` — verifies published products, size variants, inventory, shipping region, server prices, promotions, shipping, and tax
- `POST /api/orders` — creates cash-on-delivery orders only when `COD_ENABLED=true`; stock is reserved transactionally and the Idempotency-Key prevents duplicate orders
- `GET /api/admin/orders` — brand-admin order list
- `PATCH /api/admin/orders/:orderId/status` — brand-admin fulfilment transitions; cancelling a pre-shipment order restores stock and each change is written to the protected audit log
- `POST /api/payments/session` — intentionally returns 503 until an online payment provider is selected and integrated

## Required server environment

- `FIREBASE_SERVICE_ACCOUNT_JSON` — service-account JSON stored as a server secret
- `APP_ORIGINS` — comma-separated exact storefront origins; required in production
- `STORE_CURRENCY=EUR` — the current catalogue prices are stored in EUR; the API refuses a different currency until a conversion strategy exists
- `STORE_BRAND_CODE=MOVA` — short order-reference prefix; update it alongside `VITE_BRAND_NAME` when the final brand is chosen
- `ALLOWED_SHIPPING_COUNTRIES` — comma-separated uppercase country codes
- `SHIPPING_RATES_JSON` — e.g. `{"standard":0,"express":20}`; values are major currency units, not client-supplied prices
- `TAX_RATE_BPS` — explicitly configured tax rate in basis points (0 is allowed only when appropriate for the store's tax obligations)
- `COD_ENABLED=false` — keep disabled until the store's delivery and cash-collection process is configured
- `PROMO_CODES_JSON` — optional server-owned promotion configuration
- `DELIVERY_ESTIMATES_JSON` — optional server-owned delivery text

The API currently accepts only cash on delivery. Online payment is not simulated and no card data is collected. Cash on delivery can become available after the API is hosted and the country, tax, shipping and cash-collection settings are verified. Online payments remain disabled until a hosted provider is selected and integrated.

## Run locally

```bash
npm run check:server
npm run start:api
```

The API will refuse to start without `FIREBASE_SERVICE_ACCOUNT_JSON`. Do not paste service-account JSON into chat or commit it.
