# MOVA Firebase migration foundation

## Scope and safety

- Work is being developed on `feat/firebase-migration-foundation`; do not merge or deploy without approval.
- Existing storefront routes, seeded catalogue, editorial content, and product identifiers remain the source of truth until a separately tested migration is ready.
- Firebase is planned on the **Spark (free) plan only**. Do not enable billing or upgrade to Blaze.
- Firebase Storage is not included: Cloud Storage requires a billing-enabled project for this project setup. Keep the existing remote product image URLs until a separately verified free image host is selected.
- The Firebase web configuration is public client configuration. Never commit service-account JSON, Admin SDK credentials, payment secrets, or private API keys.

## Initial client foundation

`src/lib/firebase.ts` initializes Firebase Auth and Firestore only when the required `VITE_FIREBASE_*` values exist. With no configuration, exports remain null and existing seeded-data behavior can continue.

1. Create or select the Firebase project using the Spark plan.
2. Enable the required Authentication providers in Firebase Console.
3. Create the default Cloud Firestore database in an appropriate region.
4. Register a Web app and copy its public configuration into a local `.env.local` based on `.env.example`.
5. Deploy and test `firestore.rules` before writing real customer or catalogue data.

## Roles and trust boundaries

- **Customer:** may read published storefront content and access only their own profile, addresses, cart, wishlist, and orders.
- **Brand admin:** trusted business operator; can manage catalogue and brand settings. This role must be assigned only by a trusted server using Firebase Admin SDK custom claims.
- **Developer maintenance:** separate technical role; it can read system diagnostics only. It cannot read unpublished catalogue data, customer records, orders, or business settings and cannot manage products or prices.
- No public admin/developer signup and no client-side role assignment.
- The browser rules deny writes to orders and audit events. The trusted Admin SDK API performs server-side order creation and status changes, while clients can read only their own order records.

## Trusted commerce API foundation (implemented; deployment pending)

A separate Express API now lives in `server/`, so privileged commerce does not depend on Firebase Cloud Functions or a Blaze upgrade. It verifies Firebase ID tokens, uses the Admin SDK only on the server, and includes:
- server-side catalogue price, size, colour, inventory, shipping-country, shipping-rate, tax, and promotion validation;
- transactional cash-on-delivery order creation with stock reservation and payload-bound idempotency keys;
- a protected brand-admin order queue and guarded fulfilment status transitions;
- stock restoration when an eligible unshipped order is cancelled;
- COD settlement marking when a COD order is delivered;
- rate limiting, Helmet security headers, exact-origin CORS, request-size limits, and health/readiness reporting.

The storefront now uses server quotes and creates COD orders only when the API reports that Firestore and the store configuration are ready. Online payments remain disabled; no card data is collected or stored. A hosted payment provider and signed webhook integration are still required before card or other online payments can be offered.

The API has not been deployed. Hosting provider selection is intentionally deferred until the user chooses a free tier. See [COMMERCE_API.md](./COMMERCE_API.md) for endpoints and environment variables.

Never collect or store card numbers or CVC values in MOVA. Use a hosted payment checkout and verify payment through the provider's signed webhook.

## Planned Firestore collections

The implemented schema uses stable document IDs and preserves the current catalogue IDs/slugs:
- Top-level `products`, `categories`, `collections`, and `editorials`
- `users/{uid}` with `addresses`, `cart`, `wishlist`, `savedForLater`, and read-only `orders` subcollections
- `adminSettings/global`, protected `auditEvents`, and developer-readable `systemDiagnostics`
- Per-size inventory is stored on each product document and updated transactionally; promotions and shipping/tax configuration are server-owned environment settings for this phase.

The seed script is idempotent, defaults to dry-run, preserves IDs/slugs/variants/prices, normalizes local image imports to stable hosted image URLs, and skips existing documents. It has not yet been run against a real Firebase project.

## Migration checklist

- [ ] Finish the audit of remaining mock services (the Curator and recommendation/personalisation functions are still local/mock).
- [x] Map Firestore fields to the existing TypeScript product, collection, category, editorial, customer, and order models.
- [ ] Export/backup source data and record expected counts before the first real Firebase seed.
- [x] Implement an idempotent dry-run seed preserving IDs, slugs, variants, EUR prices, and stable image URLs.
- [x] Load published products, collections, and categories from Firestore in the storefront; keep unpublished catalogue records private.
- [x] Sync signed-in customer carts, wishlists, saved-for-later items, addresses, profiles, and read-only order history to owner-scoped Firestore paths.
- [x] Test rules for anonymous visitors, customers, brand admin, and developer maintenance identities.
- [ ] Complete end-to-end Firebase Auth tests against a real test project (email sign-in, signup, password reset, account persistence, and sign-out).
- [x] Replace mock order creation with server-verified COD order creation; online payment provider/webhooks remain pending.
- [x] Remove the unused Supabase dependency and legacy client after confirming there were no active runtime imports.
- [x] Add CI checks for script/storefront TypeScript, seed module loading, commerce transaction tests, Firestore security rules, and production build.
- [ ] Review the final branch diff and open a pull request after all remaining launch blockers are resolved.

No Firebase project has been created or modified, no Firestore data has been seeded, and no service has been deployed.

## Free-tier operating limits

Firestore Spark quotas are limited and service requests can be denied when a quota is exhausted. Monitor reads/writes and design pagination, caching, and indexes conservatively. Re-check current Firebase pricing and plan terms before launch; do not rely on this document as a permanent pricing guarantee.
