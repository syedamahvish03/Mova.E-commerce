import type { Product } from "../types";

/* ————————————————————————————————————————————————
   MOVA Atelier · admin domain types
   Frontend-only management models for Phase 1.
   ———————————————————————————————————————————————— */

export type PublishStatus = "draft" | "published" | "out-of-stock" | "archived";

export const PUBLISH_LABELS: Record<PublishStatus, string> = {
  draft: "Draft",
  published: "Published",
  "out-of-stock": "Out of stock",
  archived: "Archived",
};

/** A catalogue product as the atelier manages it. */
export interface AdminProduct extends Product {
  status: PublishStatus;
  sku: string;
  productType?: string;
  inventory: Record<string, number>;
  bestseller?: boolean;
  lastUpdated: string;
}

export interface AdminCategory {
  id: string;
  label: string;
  women: boolean;
  men: boolean;
  blurb: string;
  image?: string;
}

export type AdminOrderStatus =
  | "confirmed"
  | "processing"
  | "in-preparation"
  | "shipped"
  | "out-for-delivery"
  | "delivered"
  | "cancelled";

export const ADMIN_ORDER_STATUSES: AdminOrderStatus[] = [
  "confirmed",
  "processing",
  "in-preparation",
  "shipped",
  "out-for-delivery",
  "delivered",
  "cancelled",
];

export const ADMIN_STATUS_LABELS: Record<AdminOrderStatus, string> = {
  confirmed: "Confirmed",
  processing: "Processing",
  "in-preparation": "Preparing",
  shipped: "Shipped",
  "out-for-delivery": "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export interface AdminOrderItem {
  productId: string;
  name: string;
  colorName: string;
  size: string;
  qty: number;
  price: number;
  image: string;
}

export interface AdminOrder {
  id: string;
  number: string;
  placedAt: string;
  customer: { name: string; email: string };
  items: AdminOrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  payment: "paid" | "pending" | "refunded";
  paymentMethod?: "cash_on_delivery" | "hosted_checkout" | "bank_transfer";
  discount?: number;
  tax?: number;
  currency?: string;
  status: AdminOrderStatus;
  address: string;
  phone?: string;
  deliveryEstimate: string;
}

export interface AtelierSettings {
  freeShippingOver: number;
  autoLowStockAt: number;
  atelierEmail: string;
}

export const DEFAULT_ATELIER_SETTINGS: AtelierSettings = {
  freeShippingOver: 300,
  autoLowStockAt: 3,
  atelierEmail: "atelier@mova.com",
};
