import type { Order, UserProfile } from "../types";
import { PRODUCTS } from "./products";

/* ————————————————————————————————————————————————
   Phase-1 mock client state.
   In Phase 2 these structures are replaced by the
   account API; the shapes below already match it.
   ———————————————————————————————————————————————— */

export const MOCK_USER: UserProfile = {
  firstName: "Elisa",
  lastName: "Varela",
  email: "elisa.varela@mail.com",
  savedSizes: [
    { category: "all", size: "39" },
    { category: "heels", size: "39.5" },
    { category: "loafers", size: "39" },
  ],
  addresses: [
    {
      id: "a1",
      label: "Home",
      firstName: "Elisa",
      lastName: "Varela",
      street: "Rua da Boavista 214, 2º Esq.",
      city: "Porto",
      postal: "4050-104",
      country: "Portugal",
      phone: "+351 912 384 660",
    },
  ],
  preferences: {
    colors: ["camel", "espresso", "green"],
    occasions: ["work", "everyday"],
    categories: ["loafers", "heels", "boots"],
    budget: "300 – 600",
    styles: ["quiet luxury", "classic", "soft"],
  },
  newsletter: true,
};

const img = PRODUCTS[0].images[0];
const img2 = PRODUCTS[15].images[0];
const img3 = PRODUCTS[9].images[0];

export const MOCK_ORDERS: Order[] = [
  {
    id: "o4",
    number: "MV-2611-0512",
    placedAt: "2025-11-12T16:08:00Z",
    status: "out-for-delivery",
    items: [
      {
        productId: "p24",
        name: "Corte Penny Loafer",
        colorName: "Cognac box calf",
        size: "43",
        qty: 1,
        price: 430,
        image: PRODUCTS[23].images[0],
      },
    ],
    subtotal: 430,
    shipping: 0,
    discount: 0,
    total: 430,
    address: MOCK_USER.addresses[0],
    deliveryEstimate: "Today, before 18:00",
  },
  {
    id: "o1",
    number: "MV-2611-0348",
    placedAt: "2025-11-04T10:24:00Z",
    status: "shipped",
    items: [
      {
        productId: "p01",
        name: "Vittoria Penny Loafer",
        colorName: "Camel suede",
        size: "39",
        qty: 1,
        price: 395,
        image: img,
      },
    ],
    subtotal: 395,
    shipping: 0,
    discount: 0,
    total: 395,
    address: MOCK_USER.addresses[0],
    deliveryEstimate: "14 – 16 November 2025",
  },
  {
    id: "o2",
    number: "MV-2608-0193",
    placedAt: "2025-08-22T15:02:00Z",
    status: "delivered",
    items: [
      {
        productId: "p16",
        name: "Brescia Double Monk",
        colorName: "Cognac box calf",
        size: "42",
        qty: 1,
        price: 490,
        image: img2,
      },
      {
        productId: "p10",
        name: "Era Velvet Mule",
        colorName: "Moss velvet",
        size: "39",
        qty: 1,
        price: 350,
        image: img3,
      },
    ],
    subtotal: 840,
    shipping: 0,
    discount: 84,
    total: 756,
    address: MOCK_USER.addresses[0],
    deliveryEstimate: "Delivered 26 August 2025",
  },
  {
    id: "o3",
    number: "MV-2604-0067",
    placedAt: "2025-04-05T09:41:00Z",
    status: "delivered",
    items: [
      {
        productId: "p14",
        name: "Verona Ankle Boot",
        colorName: "Espresso calf",
        size: "39",
        qty: 1,
        price: 520,
        image: PRODUCTS[13].images[0],
      },
    ],
    subtotal: 520,
    shipping: 0,
    discount: 0,
    total: 520,
    address: MOCK_USER.addresses[0],
    deliveryEstimate: "Delivered 9 April 2025",
  },
];
