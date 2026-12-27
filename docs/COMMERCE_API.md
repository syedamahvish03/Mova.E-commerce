# MOVA commerce API

The API is a separate Node service so it can run on a free external host without Firebase Cloud Functions or a Firebase Blaze upgrade. It uses Firebase Admin SDK only on the server; never place its service-account JSON in Vite variables or commit it.

## Storefront catalogue data flow

The customer storefront subscribes to Firestore in real time for the three public catalogue collections: published `products`, published `collections`, and active `categories`. Draft products and unpublished content are not requested by the customer client and remain protected by Firestore rules. The subscription waits for all three initial snapshots before marking the catalogue ready, then applies admin publication, stock, category and collection changes while the storefront is open. Firestore document IDs are canonical and override any embedded `id` field. Inventory availability is derived from per-size stock; made-to-order remains a separate state. The shop page waits for the initial live catalogue rather than relying on a fixed delay, and a connection notice offers retry without silently substituting mock catalogue records. Product detail, search, journal and recommendations also query the published Firestore collections. When Firebase is not configured, the existing local seed catalogue remains the development fallback.

The seed script deliberately creates products as drafts with zero stock. This prevents fictional demo inventory from becoming purchasable. A brand administrator must verify actual SKU data, enter real stock or mark made-to-order, and publish each product before it appears publicly. The code integration does not itself publish products or fabricate inventory.

## Current endpoints

- `GET /health` — process health and payment readiness flags
- `GET /api/admin/media/auth` — brand-admin-only, rate-limited, short-lived ImageKit upload signature (private key never leaves the server)
- `POST /api/checkout/quote` — verifies published products, size variants, inventory, server EUR prices, promotions, shipping, and configured tax
- `POST /api/checkout/india-pricing-preview` — authenticated, read-only INR preview using each published SKU's verified HSN, confirmed GST basis-point rate, and tax-inclusive India retail price; extracts embedded GST and deliberately excludes shipping
- `POST /api/shipping/india/rates` — authenticated Shiprocket serviceability and live courier rates for up to 10 separately packed shoe boxes; requires measured packed dimensions and pickup/delivery postcodes
- `POST /api/orders` — creates cash-on-delivery orders only when live orders and COD are explicitly enabled; stock is reserved transactionally and the Idempotency-Key prevents duplicate orders
- `POST /api/returns` — authenticated customer request for a delivered order; validates purchased product/size/quantity, stores customer and operational records transactionally, and deduplicates retries. It records a request only; it does not approve a return, issue a shipping label or create a refund
- `GET /api/admin/orders` — brand-admin order list
- `PATCH /api/admin/orders/:orderId/status` — brand-admin fulfilment transitions; cancelling a pre-shipment order restores stock and each change is written to the protected audit log
- `PATCH /api/admin/orders/:orderId/payment/collected` — brand-admin confirmation that cash was actually collected for a delivered COD order; updates customer and admin order records and writes an audit event
- `POST /api/payments/razorpay/webhook` — verifies Razorpay signatures against the exact raw request body, handles captured-payment events only, checks the payment amount/currency/order owner against Firestore, updates customer and admin order records in one transaction, and deduplicates provider retries using `razorpayWebhookEvents/{eventId}`. It requires a server-created `paymentOrderLinks/{razorpayOrderId}` mapping to a pending MOVA order.
- `POST /api/payments/session` — intentionally returns 503 until the customer payment-session flow creates the pending order, reserves stock, and creates its Razorpay order/link atomically.

## Required server environment

- `FIREBASE_SERVICE_ACCOUNT_JSON` — service-account JSON stored as a server secret
- `APP_ORIGINS` — comma-separated exact storefront origins; required in production
- `STORE_CURRENCY=EUR` — catalogue prices and order records remain EUR
- `STORE_ORIGIN_COUNTRY=IN` — MOVA's dispatch origin, currently India
- `ALLOWED_SHIPPING_COUNTRIES` — candidate shortlist: IN, AE, GB, DE, FR, CA, AU; this is not an enabled shipping list
- `ACTIVE_SHIPPING_COUNTRIES` — explicit, normally empty list of markets with verified country-specific shipping, tax and delivery settings; checkout rejects candidates not listed here
- `COUNTRY_COMPLIANCE_APPROVED` — internal record of markets reviewed by a qualified adviser for seller tax, customs, consumer and returns obligations; never populate without that review
- `SHIPPING_RATES_JSON` — default standard/express rates in EUR; currently intentionally blank
- `TAX_RATE_BPS` — default verified tax rate in basis points; currently intentionally blank
- `COUNTRY_SHIPPING_RATES_JSON` — destination-specific standard/express rates; currently intentionally blank
- `COUNTRY_TAX_RATE_BPS_JSON` — destination tax rates; currently intentionally blank and not to be guessed
- `COUNTRY_CURRENCY_MAP_JSON` — local display currency mapping for the seven shortlisted countries
- `COUNTRY_DELIVERY_ESTIMATES_JSON` — destination-specific verified delivery wording; currently intentionally blank
- `LIVE_ORDERS_ENABLED=false` — independent server-side launch kill switch; keep false until all launch checks are satisfied
- `COD_ENABLED=false` — COD is planned for India only, but must remain disabled until a courier confirms coverage, collection fees, remittance and returns
- `COD_ALLOWED_COUNTRIES=IN` — reserves COD eligibility for India only; it does not enable COD while the master switch is false
- `PROMO_CODES_JSON` — optional server-owned promotion configuration
- `DELIVERY_ESTIMATES_JSON` — optional server-owned delivery text
- `SHIPROCKET_API_EMAIL`, `SHIPROCKET_API_PASSWORD`, `SHIPROCKET_PICKUP_POSTCODE` — server-only Shiprocket API-user credentials and verified six-digit pickup postcode; required for live Indian rate quotes
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — server-only Razorpay credentials; use test-mode keys until the complete payment-order and webhook flow has passed testing
- `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_PRIVATE_KEY` — optional server-only credentials for signed product image uploads

The API accepts no real orders until `LIVE_ORDERS_ENABLED=true`; the server checks this independently of checkout UI state. COD additionally requires `COD_ENABLED=true` and a destination in `COD_ALLOWED_COUNTRIES`. A delivered COD order remains payment-pending until an administrator explicitly confirms that cash was actually collected; delivery alone is not proof of settlement. Online payments are not simulated and no card data is collected.

## Run locally

```bash
npm run check:server
npm run start:api
```

The API will refuse to start without `FIREBASE_SERVICE_ACCOUNT_JSON`. Do not paste service-account JSON into chat or commit it.

## Optional free image hosting

The admin image manager supports signed direct uploads to ImageKit when its server-side credentials are configured; hosted HTTPS URLs remain available as a fallback. ImageKit's free tier has storage and bandwidth limits; uploads/delivery can stop when the quota is reached. Do not add billing or upgrade automatically. See [ImageKit pricing](https://imagekit.io/plans/) and [official upload authentication](https://imagekit.io/docs/integration/javascript). The app keeps the private key on the commerce API only.

## International checkout and currency display

MOVA's initial destination shortlist is India (IN), UAE (AE), United Kingdom (GB), Germany (DE), France (FR), Canada (CA), and Australia (AU). Dispatch origin is India (IN). The shortlist is not a claim that all seven markets are legally or operationally ready.

For local price context, the quote endpoint requests a reference rate from Frankfurter's public API and returns an approximate local-currency equivalent with its reference date. Rates are cached in the API process for up to six hours. If the service is unavailable or does not support a currency, checkout safely falls back to EUR. The converted amount is informational only; orders remain in EUR and the final payment provider may use its own conversion and settlement rate.

## Shipping provider decision

Recommended first provider to evaluate: **Shiprocket Lite** for domestic India shipping and its international shipping product for the export lanes. Its Lite subscription is advertised as free, with no sign-up fee or minimum term; shipping labels, courier freight, COD and applicable taxes are still paid per shipment. The free plan is not free delivery. Confirm the current rate card and international-lane eligibility in the merchant dashboard before activating it. See [Shiprocket plans](https://www.shiprocket.in/pricing/), [international shipping](https://www.shiprocket.in/features/international-shipping/), and [API documentation](https://apidocs.shiprocket.in/).

Use **carrier-calculated rates** rather than invented fixed country prices. Shoe-box dimensional/volumetric weight, pickup pincode, destination postal code, carrier, service level and COD affect the actual charge. The app should request a live quote from the selected carrier/aggregator once the merchant account and parcel data are available. A fixed country rate is only a later fallback if MOVA has negotiated stable zone rates and can absorb any difference. The API now exposes an authenticated India rate-quote endpoint. It requests courier serviceability separately for each measured shoe box (up to 10 parcels per request), sums the cheapest courier rate for standard, and selects the fastest available estimated-delivery option for express. Checkout now requests and displays Shiprocket standard/express rates for valid Indian postcodes. Rates are shown in INR as a separate India preview, not added to the EUR order quote; freight tax treatment is not calculated. Shipment creation, AWB assignment, pickup scheduling, tracking webhooks and a single currency-consistent India order flow remain separate tasks. Until a merchant API user, verified pickup postcode and parcel measurements are configured and tested, no shipping rate is available and live orders stay disabled.

## Payments decision

Recommended integration to evaluate first: **Razorpay Standard Payment Gateway**, using its hosted checkout and server-side payment verification/webhooks. It advertises no setup fee or annual maintenance fee, but successful transactions are charged: the published standard fee is 2% for many domestic methods and 3% for international cards, plus applicable GST and any FX/partner charges. Fees are not zero. Under the owner-approved budget policy, development and provider testing must incur ₹0; no live transaction, paid plan, billing activation or shipment may occur without explicit owner approval. Test mode can be used during development without processing real payments. International payment activation and business KYC are subject to Razorpay approval. See [Razorpay pricing](https://razorpay.com/pricing/) and [international payments](https://razorpay.com/international-payment-gateway-india/).

Do not accept a browser success redirect as proof of payment. The server must verify the provider signature and webhook, then idempotently mark the order paid. Keep COD India-only and separate from online payment methods. A server-side Razorpay adapter now supports creating provider orders, verifying checkout signatures, verifying raw-body webhook signatures, and requesting refunds. The customer payment-session endpoint remains deliberately disabled. Webhook signature verification, event deduplication and captured-payment reconciliation are prepared, but the pending-order/payment-session flow is not exposed. The catalogue/order engine is EUR while India tax and shipping previews are INR; settlement currency must be resolved before connecting the customer payment flow. Keep Razorpay in test mode and do not activate real payments.

## Tax, GST and export compliance

Indian retail pricing should be **tax-inclusive**. An authenticated, read-only India pricing preview is now implemented and tested: it reads each published SKU's HSN, confirmed GST rate and INR retail price, extracts the GST already embedded in that price, and never adds GST a second time. It deliberately returns shipping as unquoted and is not an order, invoice or live checkout. The existing EUR checkout remains separate. The preview does not assign HSN/rates, calculate shipping GST, generate tax invoices, or enable order acceptance. Do not activate real India orders until an accountant confirms every SKU's classification, tax treatment including freight, and invoice requirements.

Footwear classification depends on the product and applicable tariff entry. Government material published after the September 2025 GST Council changes states that footwear with sale value up to ₹2,500 per pair attracts 5% GST, while footwear above ₹2,500 remains at 18%. MOVA must classify each product by its correct HSN and applicable sale-value rule; do not set one blanket rate without checking every SKU and current notifications. See [Government GST Council/PIB footwear rate summary](https://gstcouncil.gov.in/sites/default/files/2025-09/press_release_press_information_bureau_0.pdf) and [CBIC rate schedules](https://cbic-gst.gov.in/hindi/gst-goods-services-rates.html).

For exports without payment of IGST, a registered exporter must furnish a valid LUT before making the export. If no valid LUT is available, the accountant must confirm the tax-paid export route and refund process before launch. See [GST portal LUT guidance](https://tutorial.gst.gov.in/userguide/refund/Furnishing_of_Letter_of_Undertaking_for_Export_of_Goods_or_Services.htm).

**Do not assume DAP means no seller-side tax registration.** DAP is the simpler initial delivery model to evaluate because the buyer pays import VAT, duties and carrier clearance charges at delivery. However, destination tax rules can still require MOVA to register and collect tax at checkout. For example, UK direct sales of consignments valued at £135 or less require the overseas seller to charge and account for UK VAT; Australia has GST rules for low-value imported goods. EU imports can attract import VAT and handling charges. Therefore keep UK, Germany, France and Australia inactive for real orders until a qualified tax adviser confirms seller registration/collection obligations and the correct DAP/DDP wording. See [UK HMRC overseas seller guidance](https://www.gov.uk/guidance/charging-vat-on-goods-sold-direct-to-customers-in-the-UK), [Australian Taxation Office guidance](https://www.ato.gov.au/businesses-and-organisations/international-tax-for-business/gst-for-non-resident-businesses/gst-on-low-value-imported-goods), and [European Commission import guidance](https://taxation-customs.ec.europa.eu/customs/customs-procedures-import-and-export_en).

## Returns decision

Recommended customer-facing policy:
- MOVA pays return shipping and offers a replacement or refund when it sends the wrong item or the item arrives damaged/defective.
- For change-of-mind, fit or size preference returns, the customer pays the actual, clearly disclosed return-shipping cost; avoid an extra restocking penalty.
- Refund timing, condition requirements, sale-item treatment and any statutory exceptions must be written in the final policy and comply with applicable consumer law in each active country.
- International returns must state who handles export/import paperwork and any non-refundable customs charges. Do not promise a free international return label until a carrier price is known.

## Live launch gates

Do not set `LIVE_ORDERS_ENABLED=true` until all of the following are complete:

1. Product catalogue has a verified HSN code and applicable GST rate for every SKU; tax-inclusive price calculation and invoice output are tested.
2. India GST treatment is confirmed by the accountant, including whether a valid LUT is filed for exports.
3. Carrier account is approved; pickup address/pincode, packed shoe-box weight and dimensions, serviceable pincodes/countries, live rate quote, delivery estimate, COD collection and remittance are verified.
4. Payment gateway merchant KYC and international acceptance are approved; hosted checkout, signature verification, webhooks, refunds and reconciliation are tested.
5. Each international destination's seller-side tax obligations, DAP/DDP terms, customs declarations and return process are confirmed.
6. Public shipping, cancellation, returns/refunds, privacy and terms pages accurately describe the actual operation.
7. End-to-end test orders, failed payments, duplicate requests, cancellations, returns and stock reconciliation pass in a non-production environment.


## COD courier verification and return moderation

- `POST /api/shipping/india/cod-rates` checks Shiprocket serviceability with the COD flag set, using measured packed parcel data. It is a quote only: it does not create a shipment or activate COD checkout.
- `GET /api/admin/returns` lists recent return requests for brand-admin review.
- `PATCH /api/admin/returns/:requestId/status` supports requested → approved/rejected and approved → received. Every decision is mirrored to the customer record and audited. Refunds and return-label creation are intentionally not exposed as status actions until a real provider operation is implemented and verified.
- Shiprocket's published international serviceability API requires an Advanced or Pro account. Under MOVA's ₹0 policy, the international rate API must remain unavailable unless the owner later explicitly approves a qualifying plan; no guessed fixed international rates are permitted.


## International courier quote foundation

- `POST /api/shipping/international/rates` is a quote-only adapter for the configured candidate markets. It uses measured packed product weight, requests prepaid serviceability only (`cod=0`), and never creates a carrier order.
- The adapter is disabled by default. Shiprocket documents this endpoint as requiring an Advanced or Pro plan; do not set `SHIPROCKET_INTERNATIONAL_ENABLED=true` unless an eligible plan is already available without spend and the owner explicitly authorizes it.
- A returned courier quote is not a customs, duty, VAT/GST, import eligibility or delivery promise. International checkout remains disabled until those obligations are reviewed.

## India GST preview state treatment

- India checkout collects a state/union-territory code and passes it to the GST-inclusive product-price preview.
- The preview splits configured GST into CGST + SGST only when the destination state matches the seller's verified GST registration state; otherwise it displays IGST. The seller registration state must be configured separately and is not inferred from dispatch origin. It still requires each SKU's HSN, GST rate and INR retail price to be verified by the business's tax adviser.
- This is a pricing preview only, not a tax invoice or confirmation of legal place-of-supply treatment. Shipping/freight tax, export GST/LUT and invoicing remain launch blockers.

## Razorpay checkout preparation

- `POST /api/payments/session` now has a guarded test/live session workflow: it validates the checkout quote, reserves inventory transactionally, creates a Razorpay order, stores the provider-order mapping and releases stock if provider-order creation fails.
- `POST /api/payments/razorpay/verify` verifies the checkout signature but deliberately does not mark the order paid. Fulfilment remains blocked until the signed `payment.captured` webhook reconciles the payment.
- The endpoint is disabled unless `RAZORPAY_CHECKOUT_ENABLED=true`. Test mode requires a `rzp_test_` key. Live mode additionally requires `RAZORPAY_LIVE_APPROVED=true` and `LIVE_ORDERS_ENABLED=true`. The committed defaults keep all of these switches off.
- No payment credentials are stored in the repository. International currencies such as EUR require the merchant's international-payments feature to be approved by Razorpay; Indian merchant settlement is INR. This is not activated by the code.
