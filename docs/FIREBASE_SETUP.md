# Firebase setup and catalogue migration

MOVA uses Firebase Authentication and Cloud Firestore. Keep the Firebase project on the **Spark (free) plan**. Do not enable billing or upgrade to Blaze.

## 1. Create the Firebase project

1. Create a Firebase project in the Firebase Console and select the free Spark plan.
2. Register a Web app and copy its public configuration into a local `.env.local` file using `.env.example` as the template.
3. In Authentication, enable the Email/Password provider.
4. Create a Cloud Firestore database in production mode.
5. Deploy the repository's Firestore rules before allowing customer traffic:

```bash
npx firebase-tools@latest deploy --only firestore:rules --project YOUR_FIREBASE_PROJECT_ID
```

The repository's `firebase.json` points Firebase CLI to `firestore.rules`.

## 2. Seed the existing MOVA catalogue

The seed script imports the existing product, collection, and editorial data directly from the repository. It preserves product IDs, slugs, variants, EUR prices, and remote image URLs. It adds the publication fields required by Firestore rules.

The script is **dry-run by default** and never overwrites an existing document.

For the one-time seed operation, create a Firebase service-account key in the Firebase Console and place its JSON contents in the `FIREBASE_SERVICE_ACCOUNT_JSON` environment variable in your private Codespaces secret or local shell. Do not put the JSON in a file inside the repository, a Vite variable, or a chat message.

Run a dry run first:

```bash
npm run seed:firestore
```

Only after reviewing the collection counts, apply the seed:

```bash
npm run seed:firestore -- --apply
```

The script creates only missing documents. Existing Firestore documents are skipped and left unchanged. Products are seeded as **drafts with zero inventory**; the brand admin must enter verified stock before publishing them. This prevents sample catalogue data from being mistaken for real available stock.

## 3. Assign staff roles securely

Staff accounts must already exist in Firebase Authentication. Never add a public staff-registration flow and never let a browser set role claims.

The repository includes a server-side utility that uses the private Admin SDK credential. It defaults to dry-run and keeps the roles separate:

```bash
npm run set:staff-claim -- developer developer@example.com
npm run set:staff-claim -- developer developer@example.com --apply

npm run set:staff-claim -- brandAdmin owner@example.com
npm run set:staff-claim -- brandAdmin owner@example.com --apply
```

Replace the example addresses with the intended existing Firebase Auth accounts. The developer role is restricted to technical diagnostics; the brand-admin role controls products, prices, stock, collections, categories, and business settings. After assignment, the user must sign out and sign in again to refresh the ID token. Keep `FIREBASE_SERVICE_ACCOUNT_JSON` private and never paste it into chat or commit it.

## 4. Free-plan boundaries and safety

- Keep the project on Spark. Do not add a billing account.
- Firebase Cloud Storage is not included in the Spark-plan design. Existing product images remain on their current remote URLs. The admin image manager supports hosted HTTPS image URLs and optional signed direct uploads to ImageKit. ImageKit credentials are stored only as server environment secrets; never put its private key in a Vite variable or commit it. See [COMMERCE_API.md](./COMMERCE_API.md) for the free-tier quota and upload details.
- Never commit service-account keys, private keys, or `.env.local`.
- Firebase web-app configuration is public client configuration; it is not an Admin SDK credential.
- Signed-in customer carts, wishlists, saved-for-later items, addresses, and profile data are scoped to the Firebase UID; guest shopping state is kept separately in the browser.
- Customer order history is read-only from the browser. The trusted commerce API validates price and inventory, reserves stock, and creates cash-on-delivery orders.
- Card numbers and CVC values must never be stored in Firestore or local storage. A hosted payment provider and verified webhook are required before real payments can be enabled.
- The hidden developer maintenance role and brand-admin role must be assigned through trusted server-side custom claims. Public sign-up cannot grant staff permissions. The developer role can read technical diagnostics only; it cannot read unpublished products, collections, editorials, customer records, or orders.

The trusted commerce API is implemented in `server/` and has automated tests for server pricing, inventory, COD orders, idempotency, cancellation/restocking, and fulfilment transitions. It is not yet hosted. The storefront accepts COD orders only when the API is deployed and its health endpoint confirms Firestore and all required store configuration. Online card payments remain disabled until a hosted payment provider and verified webhook are integrated. See [COMMERCE_API.md](./COMMERCE_API.md).

## 5. Brand identity before deployment

The temporary brand is centralized in `src/lib/brand.ts`. Keep `VITE_BRAND_NAME=MOVA` during development. Before deployment, choose the final brand name and approved logo, then update `VITE_BRAND_NAME`, `VITE_BRAND_LOGO_URL`, and `VITE_BRAND_TAGLINE`. Set the server-only `STORE_BRAND_CODE` to the matching short order-reference prefix. The header, footer, admin/maintenance surfaces, page metadata, checkout, journal, and order references read from this configuration; routes and product IDs do not depend on the brand name.

## 6. Current deployment status

Firebase client configuration is optional during development. Without `VITE_FIREBASE_*` values, MOVA continues to use its existing local seeded catalogue, but mock customer authentication is disabled in production builds. Adding Firebase configuration enables the Firestore-backed catalogue, account data, and brand-admin catalogue services. The hidden `/maintenance` route is restricted to a separate developer custom claim.

Checkout remains disabled until the trusted API is hosted and the store's real shipping, tax, country, and COD collection settings are configured. When enabled, only server-verified cash-on-delivery orders can be placed; online card payments are still disabled. The browser never collects card details or creates fake orders. The live admin order queue loads through the protected API. No Firebase project is created, no database is seeded, and no deployment is performed by this repository change.
