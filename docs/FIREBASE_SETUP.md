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

## 3. Free-plan boundaries and safety

- Keep the project on Spark. Do not add a billing account.
- Firebase Cloud Storage is not included in the Spark-plan design. Existing product images remain on their current remote URLs. The admin image manager accepts hosted HTTPS image URLs and disables direct uploads; choose a separate free image host before enabling uploads.
- Never commit service-account keys, private keys, or `.env.local`.
- Firebase web-app configuration is public client configuration; it is not an Admin SDK credential.
- Customer carts, wishlists, addresses, and profile data are scoped to the signed-in Firebase UID.
- Customer order history is read-only from the browser. A trusted backend must validate price and inventory and create orders.
- Card numbers and CVC values must never be stored in Firestore or local storage. A hosted payment provider and verified webhook are required before real payments can be enabled.
- The hidden developer maintenance role and brand-admin role must be assigned through trusted server-side custom claims. Public sign-up cannot grant staff permissions.

## 4. Current deployment status

Firebase client configuration is optional during development. Without `VITE_FIREBASE_*` values, MOVA continues to use its existing local seeded catalogue. Adding Firebase configuration enables the Firestore-backed catalogue and account data services. No Firebase project is created, no database is seeded, and no deployment is performed by this repository change.
