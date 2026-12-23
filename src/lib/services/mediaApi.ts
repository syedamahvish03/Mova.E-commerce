import { firebaseAuth } from "../firebase";

const API_BASE = import.meta.env.VITE_COMMERCE_API_URL?.trim().replace(/\/$/, "") ?? "";

interface ImageKitUploadAuth {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
}

export async function uploadProductImage(file: File, folder: "products" | "collections" = "products"): Promise<string> {
  if (!API_BASE) throw new Error("The secure media API has not been configured.");
  if (!["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"].includes(file.type)) {
    throw new Error("Use a JPEG, PNG, WebP, AVIF or GIF image.");
  }
  if (file.size > 8 * 1024 * 1024) throw new Error("Keep images under 8 MB.");

  const identity = firebaseAuth?.currentUser;
  if (!identity) throw new Error("Sign in as the brand admin before uploading images.");

  const token = await identity.getIdToken();
  const authResponse = await fetch(`${API_BASE}/api/admin/media/auth`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const auth = await authResponse.json().catch(() => ({})) as Partial<ImageKitUploadAuth> & { error?: string };
  if (!authResponse.ok || !auth.token || !auth.signature || !auth.expire || !auth.publicKey) {
    throw new Error(auth.error ?? "Secure image upload authentication failed.");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("fileName", file.name);
  body.append("token", auth.token);
  body.append("expire", String(auth.expire));
  body.append("signature", auth.signature);
  body.append("publicKey", auth.publicKey);
  body.append("useUniqueFileName", "true");
  body.append("folder", `/${folder}`);

  const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    body,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || typeof result.url !== "string") {
    throw new Error(result.message ?? "ImageKit could not store this image.");
  }

  const url = new URL(result.url);
  if (url.protocol !== "https:") throw new Error("The image host returned an insecure URL.");
  return url.toString();
}
