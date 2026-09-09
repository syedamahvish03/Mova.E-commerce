/* Formatting helpers shared across the experience. */

const eur = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const formatPrice = (value: number): string => eur.format(value);

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** Estimated delivery window used across bag / checkout / PDP. */
export const estimateDelivery = (days = 3): string => {
  const from = new Date();
  from.setDate(from.getDate() + days);
  const to = new Date(from);
  to.setDate(to.getDate() + 2);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${fmt(from)} – ${fmt(to)}`;
};

export const categoryLabel = (id: string): string =>
  ({
    loafers: "Loafers",
    sneakers: "Sneakers",
    formal: "Formal",
    boots: "Boots",
    heels: "Heels",
    mules: "Mules",
    flats: "Ballet flats",
    sandals: "Sandals",
  })[id] ?? id;

export const availabilityLabel = (a: string): string =>
  ({
    "in-stock": "In stock",
    "low-stock": "Low stock",
    "made-to-order": "Made to order",
  })[a] ?? a;
