import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { createImageKitUploadAuth } from "../server/mediaService.mjs";

test("ImageKit upload auth signs a unique short-lived token with the private key", () => {
  const privateKey = "server-only-test-secret";
  const auth = createImageKitUploadAuth({
    publicKey: "public-test-key",
    privateKey,
    nowSeconds: 1_800_000_000,
  });

  assert.match(auth.token, /^[0-9a-f-]{36}$/i);
  assert.equal(auth.expire, 1_800_001_800);
  assert.equal(auth.publicKey, "public-test-key");
  assert.equal(
    auth.signature,
    createHmac("sha1", privateKey).update(auth.token + auth.expire).digest("hex"),
  );
});

test("ImageKit upload auth refuses missing credentials", () => {
  assert.throws(() => createImageKitUploadAuth({ publicKey: "", privateKey: "" }));
});
