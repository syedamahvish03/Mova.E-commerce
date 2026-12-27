# MOVA Firebase operations

## Read-only live project audit

The repository includes a read-only Firestore audit. It uses the existing server-side Firebase service-account secret and does not require the ChatGPT Firebase connector.

In the MOVA Codespace, confirm the protected `FIREBASE_SERVICE_ACCOUNT_JSON` secret is available to the terminal, then run:

```bash
npm install
npm run audit:firestore
```

Optionally set `FIREBASE_EXPECTED_PROJECT_ID` to the exact Firebase project ID. If it is set (or the public `VITE_FIREBASE_PROJECT_ID` is set), the script checks that it matches the service-account project before opening a database connection.

The report contains only:
- Firebase project ID and timestamp;
- top-level Firestore collection names and document counts;
- product status totals;
- counts of products with complete India tax fields and packed parcel measurements;
- published products that have no stock and are not marked made-to-order.

It does not print customer records, addresses, emails, authentication user details, payment data or order contents. It does not write, seed, update or delete any data.

## Important limitations

- This Admin SDK audit confirms Firestore connectivity and reads live collection/product metadata. It cannot confirm which Firestore security rules or composite indexes are deployed in the Firebase project.
- Do not share or commit the service-account JSON. Keep it in Codespaces secrets or the hosting provider's secret manager.
- Treat this audit as the first step. Any future write operation must be a separate, explicitly named command with a dry-run mode, narrow collection/document scope, validation, and a backup/rollback plan.
- Live orders, COD and payment collection remain disabled. This audit does not activate them.
