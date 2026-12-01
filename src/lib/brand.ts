const env = import.meta.env;

const configured = (value: string | undefined, fallback: string) =>
  value?.trim() || fallback;

/**
 * One deployment-time source for the storefront identity.
 * Keep MOVA as the temporary development brand; set these VITE_ values
 * when the final brand name and approved logo are chosen before deployment.
 */
export const BRAND = Object.freeze({
  name: configured(env.VITE_BRAND_NAME, "MOVA"),
  logoUrl: configured(env.VITE_BRAND_LOGO_URL, ""),
  tagline: configured(env.VITE_BRAND_TAGLINE, "Luxury footwear, made for movement"),
  supportEmail: configured(env.VITE_BRAND_SUPPORT_EMAIL, ""),
});
