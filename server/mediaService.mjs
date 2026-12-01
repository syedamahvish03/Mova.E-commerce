import { createHmac, randomUUID } from "node:crypto";

export function createImageKitUploadAuth({ publicKey, privateKey, nowSeconds = Math.floor(Date.now() / 1000) }) {
  const safePublicKey = String(publicKey ?? "").trim();
  const safePrivateKey = String(privateKey ?? "");
  if (!safePublicKey || !safePrivateKey) {
    throw new Error("ImageKit public and private keys are required.");
  }

  const token = randomUUID();
  const expire = nowSeconds + 30 * 60;
  const signature = createHmac("sha1", safePrivateKey)
    .update(token + expire)
    .digest("hex");

  return { token, expire, signature, publicKey: safePublicKey };
}
