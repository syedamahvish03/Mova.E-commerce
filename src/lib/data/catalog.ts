import type { Gender, Occasion } from "../types";
import campaignLoafer from "../../assets/campaign-loafer.jpg";
import campaignSneaker from "../../assets/campaign-sneaker.jpg";

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&dpr=2&w=1100`;

export interface CategoryMeta {
  id: string;
  label: string;
  women: boolean;
  men: boolean;
  image: string;
  blurb: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: "loafers", label: "Loafers", women: true, men: true, image: campaignLoafer, blurb: "The house's oldest conversation." },
  { id: "sneakers", label: "Sneakers", women: true, men: true, image: campaignSneaker, blurb: "Movement, refined." },
  { id: "heels", label: "Heels", women: true, men: false, image: px(10686370), blurb: "Engineered like sculpture." },
  { id: "formal", label: "Formal", women: false, men: true, image: px(6766308), blurb: "Worn with ceremony." },
  { id: "boots", label: "Boots", women: true, men: true, image: px(6316211), blurb: "Built for cold cities." },
  { id: "mules", label: "Mules", women: true, men: false, image: px(10117818), blurb: "For evenings that drift." },
  { id: "flats", label: "Ballet flats", women: true, men: false, image: px(9784398), blurb: "Grace at ground level." },
  { id: "sandals", label: "Sandals", women: true, men: false, image: px(28861498), blurb: "Summer, without ceremony." },
];

export const MATERIALS = [
  "Calf leather",
  "Suede",
  "Nubuck",
  "Box calf",
  "Velvet",
  "Linen",
  "Nappa",
  "Grained calf",
];

export const COLOR_FILTERS = [
  { id: "camel", label: "Camel & tan", hex: "#a98459" },
  { id: "espresso", label: "Espresso", hex: "#3e3229" },
  { id: "noir", label: "Noir", hex: "#23201c" },
  { id: "ivory", label: "Ivory", hex: "#e8ddc8" },
  { id: "green", label: "Moss & olive", hex: "#6f6f52" },
  { id: "wine", label: "Wine", hex: "#5c2f35" },
];

export const OCCASIONS: { id: Occasion; label: string }[] = [
  { id: "everyday", label: "Everyday" },
  { id: "work", label: "Work" },
  { id: "evening", label: "Evening" },
  { id: "formal", label: "Formal" },
  { id: "travel", label: "Travel" },
  { id: "weekend", label: "Weekend" },
];

export const PRICE_BANDS: [number, number, string][] = [
  [0, 300, "Under €300"],
  [300, 450, "€300 – €450"],
  [450, 600, "€450 – €600"],
  [600, 1000, "Above €600"],
];

export const GENDER_TABS: { id: Gender | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
];

export const SIZES: string[] = Array.from({ length: 12 }, (_, i) => String(35 + i));

export const STYLES: string[] = [
  "quiet luxury",
  "classic",
  "minimal",
  "evening",
  "textural",
  "soft",
  "structured",
  "heritage",
  "versatile",
  "easy",
];
