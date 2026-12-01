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
- **Developer maintenance:** separate technical role; it is not a brand-admin bypass and does not grant access to customer records, orders, prices, or product management.
- No public admin/developer signup and no client-side role assignment.
- The initial rules deny writes to orders and audit events. Trusted server endpoints must validate prices, stock, promotions, ownership, and payment status before creating orders or changing order status.

## Backend still required

Firebase Spark does not provide the server-side Cloud Functions path required for privileged operations. Before enabling production commerce, deploy a small trusted API on a verified free hosting tier (provider selection is intentionally deferred). It must:
- verify Firebase ID tokens;
- use Firebase Admin SDK credentials stored only as host secrets;
- provision staff custom claims securely;
- validate cart lines, current prices, inventory, shipping, and promotions server-side;
- create orders atomically and prevent overselling;
- process payment-provider webhooks with signature verification and idempotency;
- write immutable audit events and order status history.

Never collect or store card numbers or CVC values in MOVA. Use a hosted payment checkout and verify payment through the provider's signed webhook.

## Planned Firestore collections

The eventual schema will use stable document IDs and preserve the current catalogue IDs/slugs:
- `products`, `categories`, `collections`, `editorials`
- `users/{uid}` with `addresses`, `cart`, `wishlist`, and `orders` subcollections
- server-managed `promotions`, `inventory`, `auditEvents`, and `systemDiagnostics`

The exact schema and indexes must be validated against actual component/service usage before migrating data. Do not bulk-import or overwrite records as part of this foundation commit.

## Migration checklist (not yet performed)

- [ ] Inventory all current mock service functions and all imports of the legacy Supabase module.
- [ ] Finalize document field mapping from existing TypeScript types and admin forms.
- [ ] Export/backup source data and record expected counts.
- [ ] Implement an idempotent dry-run importer preserving IDs, slugs, image URLs, variants, and EUR prices.
- [ ] Test rules for anonymous visitors, customers, brand admin, and developer maintenance identities.
- [ ] Replace mock auth only after sign-in, signup, password reset, account persistence, and sign-out pass tests.
- [ ] Replace mock order creation only after server validation and payment webhook tests pass.
- [ ] Remove the Supabase dependency/module only after proving there are no remaining imports or runtime references.
- [ ] Run typecheck, lint (if configured), and production build; review the branch diff before opening a PR.

## Free-tier operating limits

Firestore Spark quotas are limited and service requests can be denied when a quota is exhausted. Monitor reads/writes and design pagination, caching, and indexes conservatively. Re-check current Firebase pricing and plan terms before launch; do not rely on this document as a permanent pricing guarantee.
