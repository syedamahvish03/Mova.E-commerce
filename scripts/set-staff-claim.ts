import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const [role, email] = process.argv.slice(2).filter((value) => value !== "--apply");
const apply = process.argv.includes("--apply");
const credentialsJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!credentialsJson) {
  throw new Error("Set FIREBASE_SERVICE_ACCOUNT_JSON in your private shell or Codespaces secret. Never commit it.");
}
if (role !== "developer" && role !== "brandAdmin") {
  throw new Error("Usage: npm run set:staff-claim -- developer|brandAdmin user@example.com [--apply]");
}
if (!email || !email.includes("@")) {
  throw new Error("Provide the email address of an existing Firebase Authentication user.");
}

const serviceAccount = JSON.parse(credentialsJson) as {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};
if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is missing required service-account fields.");
}

const app = initializeApp({
  credential: cert(serviceAccount as Parameters<typeof cert>[0]),
  projectId: serviceAccount.project_id,
});
const auth = getAuth(app);
const user = await auth.getUserByEmail(email);
const nextClaims = {
  ...(user.customClaims ?? {}),
  brandAdmin: role === "brandAdmin",
  developer: role === "developer",
};

console.log(`Project: ${serviceAccount.project_id}`);
console.log(`User: ${user.email ?? user.uid}`);
console.log(`Requested role: ${role}`);
console.log("Other staff role is explicitly disabled so developer and brand-admin access remain separate.");

if (!apply) {
  console.log("Dry run only. Re-run with --apply to assign this custom claim.");
  process.exit(0);
}

await auth.setCustomUserClaims(user.uid, nextClaims);
console.log("Custom claim assigned. The user must sign out and sign in again to refresh their ID token.");
