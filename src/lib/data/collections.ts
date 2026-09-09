import type { Collection } from "../types";
import heroHome from "../../assets/hero-home.jpg";
import campaignLoafer from "../../assets/campaign-loafer.jpg";
import campaignSneaker from "../../assets/campaign-sneaker.jpg";
import atelier from "../../assets/atelier.jpg";
import velvetEvening from "../../assets/velvet-evening.jpg";
import portoStreet from "../../assets/porto-street.jpg";

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&dpr=2&w=1100`;

export const COLLECTIONS: Collection[] = [
  {
    id: "c1",
    slug: "the-quiet-edit",
    name: "The Quiet Edit",
    season: "Autumn — Winter 2025",
    tagline: "Pieces that ask nothing of the room.",
    description:
      "A season edited down to what we would keep: camel, espresso, ivory, and the occasional deep green. Silhouettes that stay close to the body and colours that stay close to the ground.",
    story: [
      "This season began with a question of volume — not how much more we could add, but how much we could confidently leave out. What remains is a wardrobe of footwear in which every pair earns its place.",
      "The Quiet Edit draws from the house archive and the habits of our clients: the loafer worn daily, the boot kept for years, the evening shoe saved for the right occasion — and made well enough to deserve one.",
    ],
    image: heroHome,
    productIds: ["p01", "p22", "p14", "p10", "p19", "p08", "p24", "p15", "p04"],
    featured: true,
  },
  {
    id: "c2",
    slug: "the-loafer",
    name: "The Loafer",
    season: "Signature",
    tagline: "Heritage, softened.",
    description:
      "The loafer is the house's oldest conversation. Here it appears in suede, box calf and nubuck — burnished by hand, sewn without haste, and cut to carry a decade of habits.",
    story: [
      "Every shoe house has one form it would rather be judged by. Ours is the loafer. It is the meeting point of everything we believe: a heel you can walk a city in, a leather that remembers your foot, and a profile that needs no introduction.",
      "From the hand-sewn apron of the Corte to the gathered saddle of the Vittoria, the loafer collection is a study in the same silhouette — and how differently it can speak.",
    ],
    image: campaignLoafer,
    productIds: ["p24", "p01", "p02", "p03"],
  },
  {
    id: "c3",
    slug: "the-sneaker",
    name: "The Sneaker",
    season: "Signature",
    tagline: "Movement, refined.",
    description:
      "The sneaker, made the way the house makes everything: slowly. Calf cut like a dress shoe, soles kept tonal, and a comfort that never announces itself.",
    story: [
      "Movement is one of the house's four principles, and the sneaker is where it lives. Ours are not athletic promises; they are quiet instruments for long days, built on lasts we spent years adjusting.",
      "The Marcher, the Linea, the Astra — three speeds of the same idea. Each pair leaves the atelier with the same inspection as a formal Oxford.",
    ],
    image: campaignSneaker,
    productIds: ["p22", "p15", "p23", "p25"],
  },
  {
    id: "c4",
    slug: "the-velvet-chapter",
    name: "The Velvet Chapter",
    season: "Evening",
    tagline: "For the hours after dark.",
    description:
      "Velvet, wine and moss. An evening study in softness — mules and heels that carry candlelight, made for dinners, theatres and the walk home.",
    story: [
      "Evening wear is the house at its most personal. There are no colleagues to impress, only the room, the hour, and the small knowledge that your shoes were cut by someone who knew the difference.",
    ],
    image: velvetEvening,
    productIds: ["p10", "p04", "p06", "p07", "p13"],
  },
  {
    id: "c5",
    slug: "atelier-one",
    name: "Atelier One",
    season: "Limited",
    tagline: "Four hundred pairs. Numbered by hand.",
    description:
      "The bench-made process applied to its most contemporary form. Atelier 01 is hand-patinated, individually finished, and released once — never to be repeated.",
    story: [
      "Atelier One is not a seasonal release; it is a practice. Each year, the workshop dedicates itself to a single object, made in a fixed number and finished one pair at a time. This year: the sneaker.",
    ],
    image: atelier,
    productIds: ["p25", "p03"],
  },
  {
    id: "c6",
    slug: "essentials",
    name: "Essentials",
    season: "Everyday",
    tagline: "The wardrobe's quiet floor.",
    description:
      "The pieces clients return for: flats, slides, easy sneakers — entry into the house without compromise. Luxury that is meant to be lived in, not reserved.",
    story: [
      "Everyone has the right to experience luxury. The Essentials line is where that conviction lives: honest materials, the same atelier, the same inspection — at a price that makes daily wear possible.",
    ],
    image: px(3036875),
    productIds: ["p08", "p09", "p26", "p27", "p12", "p15"],
  },
];

/* Live collection access — see /store/catalogStore. */

import { useCatalogStore } from "@/store/catalogStore";

useCatalogStore.getState().hydrateCollections(COLLECTIONS);

export const getLiveCollections = (): Collection[] =>
  useCatalogStore.getState().collections;

export const getCollection = (slug: string): Collection | undefined =>
  useCatalogStore.getState().collections.find((c) => c.slug === slug);

export { portoStreet };
