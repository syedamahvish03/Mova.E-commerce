# MOVA launch configuration decisions

This document records the owner's current choices and the implementation defaults. It is not a substitute for tax, customs or legal advice.

## Confirmed business choices

- Business and dispatch origin: India (Telangana).
- Initial market shortlist: India, UAE, UK, Germany, France, Canada and Australia.
- Internal catalogue/order currency: EUR.
- Local-currency conversion: approximate informational display only.
- COD: India only.
- Returns: MOVA covers wrong, damaged or defective items; customer pays a minimal/actual disclosed return cost for preference or size-related returns, subject to mandatory consumer rights.
- Budget: strict ₹0 spend unless the owner personally approves it. No paid subscriptions, billing activation, live payment, shipment booking or transaction is permitted without that approval.
- Payments: prepare the Razorpay integration but keep the customer payment flow disabled and use test mode only until the owner approves activation.

## Recommended implementation choices

| Area | Recommendation | Why |
|---|---|---|
| India courier | Shiprocket Lite first | Free subscription tier to evaluate; pay actual shipping/COD charges per shipment |
| International courier | Shiprocket international product, subject to lane/rate verification | Aggregates export courier options and tracking; freight/customs costs remain payable |
| Shipping calculation | Carrier-calculated quote | Uses pickup/delivery postal codes, packed dimensions, chargeable weight and service |
| Fallback rates | None until negotiated | A guessed fixed fee can undercharge international parcels |
| Payments | Razorpay Standard hosted checkout | No setup/annual fee advertised; per-successful-transaction fees apply |
| India price display | Tax-inclusive retail price | More transparent for consumers; requires correct product tax classification |
| International delivery terms | Evaluate DAP first | Buyer may pay import charges at delivery, but seller-side tax registration can still apply |
| COD | India only, disabled pending courier verification | Need confirmed serviceability, COD fee, remittance and return-to-origin terms |

## Current activation status

- Storefront integration is implemented: live Firestore snapshots now feed the customer product, collection and category store; updates are reflected without a page refresh. Published-only queries, canonical document IDs, stock-derived availability, loading/error/retry states and automated catalogue contract tests are in place. The storefront continues to use the local seed catalogue only when Firebase is not configured. Firestore database contents still need an authorised brand-admin review before any SKU can be published; the seed process intentionally creates draft products with zero stock.

- Destination list is limited to IN, AE, GB, DE, FR, CA and AU.
- COD is scoped to IN but the master COD switch remains false.
- Live orders remain false.
- Shipping prices, tax rates and delivery promises remain blank by design.
- Razorpay checkout-session backend is implemented with transactional stock reservation, provider-order mapping, failure compensation, callback signature verification and captured-webhook reconciliation. The route is gated by `RAZORPAY_CHECKOUT_ENABLED=false`; test mode requires test keys and live mode requires explicit approval. No customer-facing card form or payment collection is activated.
- Customer return-request UI and secure API are implemented for delivered orders. A brand-admin API can list requests and move them through requested → approved/rejected → received, with audit history. No return label or refund is issued automatically.
- No paid account, courier account, tax registration or payment provider has been created by this code change.

## Why the international countries are not activated yet

A country in the shortlist is not automatically a shippable country. UK low-value consignments can require the overseas seller to register and account for VAT; Australia has GST rules for low-value imported goods; EU imports can attract VAT, customs duty and handling charges. DAP does not remove all seller-side obligations. Each market needs a tax decision before it is made available for real checkout.

## Owner-facing operating-cost note

The project can be developed and tested with free-tier accounts and test-mode integrations. Real customer transactions are not cost-free: shipping, COD collection/return-to-origin, payment processing, customs, taxes and any required registrations or professional advice remain business expenses. No paid plan or production activation is assumed by this configuration.

## Next implementation sequence

1. Product records support per-SKU HSN, confirmed GST rate, India tax-inclusive retail price in INR, and measured packed parcel weight/dimensions. The admin save path validates complete tax and parcel groups. An authenticated, read-only India GST-inclusive pricing preview is implemented and tested; it extracts tax already included in each SKU price and keeps shipping separate. Tax classification, freight GST, invoice generation and full live checkout remain subject to accountant review.
2. Domestic Shiprocket authentication and India prepaid/COD courier serviceability quote adapters are implemented. Checkout can display India prepaid rates and COD courier serviceability. Quotes do not create shipments, labels, AWBs or tracking records. International Shiprocket serviceability adapter is implemented but disabled because the published endpoint requires an Advanced or Pro plan.
3. Razorpay test/live session backend, stock reservation, provider-order mapping, failure stock release, callback signature verification and captured-payment webhook reconciliation are implemented and covered by CI tests. The session endpoint remains disabled by default. EUR presentment requires merchant international-payments approval; Indian merchant settlement is INR. Customer-facing hosted checkout UI, abandoned-session expiry automation and real test-account validation remain.
4. Add Shiprocket shipment creation, labels, AWB, tracking and India-only COD remittance reconciliation. Carrier international serviceability is gated by a paid plan; do not activate under the zero-spend policy.
5. Customer return-request UI, secure delivered-order request API and staff review endpoints are implemented. Remaining: admin dashboard integration, carrier return labels, verified refund integration, final policy wording, and country-specific consumer-rights review.
6. Activate India first after verified GST/courier/payment details; add each export destination only after compliance checks.


## Market activation gate (configuration hardening)

The seven selected destinations are candidate markets, not enabled checkout destinations. `ACTIVE_SHIPPING_COUNTRIES` is intentionally blank in the example environment. The API now rejects checkout quotes and COD orders for candidate countries unless they are explicitly activated, have verified country-specific standard/express shipping, tax and delivery settings, and appear in `COUNTRY_COMPLIANCE_APPROVED` following qualified review. The health endpoint reports candidate and active countries separately. Do not activate any country merely because its currency code is mapped. Payment collection and shipment fulfilment are not yet end-to-end, so live orders and COD must remain disabled.

- Checkout now requests and displays live Shiprocket standard/express rates for Indian postcodes alongside the India GST-inclusive product preview. This is not a payable INR checkout: freight remains separate from the EUR order engine, freight tax/invoice treatment requires accountant review, and shipment creation/tracking is not implemented.

## Latest zero-spend implementation batch

- India GST preview now requires a delivery state and a separately verified seller GST registration state. It shows an indicative CGST/SGST or IGST split. `GST_REGISTRATION_STATE_CODE` is intentionally blank in `.env.example`; do not infer it from the dispatch origin.
- Razorpay session creation and signature verification are prepared but the route remains disabled by default. Captured webhook remains the authoritative payment-paid transition.
- India COD courier serviceability uses Shiprocket `cod=1`; it is only a quote, not a shipment booking or COD activation.
- International Shiprocket quote support is coded but remains disabled unless an eligible Advanced/Pro plan is approved. No plan was purchased.
- Return requests now support customer submission and staff review state transitions. Automated refund and return-label actions remain disabled.
