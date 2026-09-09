import type { EditorialStory } from "../types";
import atelier from "../../assets/atelier.jpg";
import portoStreet from "../../assets/porto-street.jpg";
import velvetEvening from "../../assets/velvet-evening.jpg";
import heroHome from "../../assets/hero-home.jpg";

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&dpr=2&w=1100`;

export const EDITORIALS: EditorialStory[] = [
  {
    id: "e1",
    slug: "the-house-of-soft-structure",
    number: "No. 14",
    title: "The House of Soft Structure",
    dek: "Inside the MOVA atelier, a shoe is not assembled. It is negotiated — between the hand, the leather, and the form it wants to become.",
    category: "Craft",
    date: "2025-11-02",
    readTime: "7 min",
    image: atelier,
    pullQuote:
      "Machines can sew a straight line. Hands can sew a true one.",
    body: [
      {
        text: "The atelier on Rua das Flores keeps banker's hours. At seven thirty, before the light has decided what it is, the first cutter unrolls a hide on a table worn pale by sixty years of exactly this gesture. He reads it the way a sailor reads water: where the grain tightens, where a scar heals invisible, where the leather will fold and where it will argue.",
      },
      {
        text: "A MOVA shoe passes through one hundred and forty-eight steps. The number is a point of pride, but it is also, in the house's quiet way, a confession — that nothing here is rushed, and nothing here is quite finished until a pair of hands decides it is.",
      },
      {
        heading: "The matter of a millimetre",
        text: "Every last in the archive is adjusted in fractions the eye cannot see and the foot cannot ignore. A millimetre at the waist. Half a millimetre under the arch. These adjustments are recorded in pencil on the last itself, some dating back to the house's first year — a private history written in shoe form.",
      },
      {
        text: "The welt is sewn by hand, not because the machine is worse, but because the hand knows when to yield. Leather is alive; it resists, then it agrees. A craftsman reads that agreement through the thread. It is the difference between a seam and a signature.",
      },
      {
        heading: "What the customer never sees",
        text: "Under the insole, under the lining, in places no camera will ever look, the atelier signs its work. Not with a logo — with care. A smoother finish where the sock meets the counter. A stitch doubled where the leather stretches. The luxury of MOVA is not on the outside of the shoe. It is everywhere you do not look.",
      },
    ],
    productIds: ["p24", "p03", "p25"],
  },
  {
    id: "e2",
    slug: "on-the-steps-of-porto",
    number: "No. 13",
    title: "On the Steps of Porto",
    dek: "The Quiet Edit, photographed in the city the house calls home — where every street is a staircase and every outfit is tested on granite.",
    category: "Collection",
    date: "2025-10-18",
    readTime: "5 min",
    image: portoStreet,
    pullQuote: "Porto does not flatten you with fashion. It asks you to move.",
    body: [
      {
        text: "Photographing footwear in Porto is a small act of honesty. The city climbs; its pavements are granite worn to a shine by rain; its light at five in the evening turns limestone the colour of the leather we work with. Nothing can hide here. Neither can anything be rushed.",
      },
      {
        text: "So we shot The Quiet Edit the way the city insists: in motion. The loafer on the steps of the Sé, the boot crossing the iron bridge, the mule pausing at a kiosk for coffee. Clothes as architecture; shoes as the foundation.",
      },
      {
        heading: "A palette borrowed from the walls",
        text: "The season's colours were not chosen in a design room. They were collected — ivory from morning plaster, espresso from a door on Rua das Flores, moss from the gardens of Serralves. The edit is, in some sense, a love letter to the city's patience with age.",
      },
      {
        text: "The result is a collection that does not compete with its surroundings. It settles into them. Which, we have come to believe, is what luxury should do.",
      },
    ],
    productIds: ["p01", "p22", "p14", "p19"],
  },
  {
    id: "e3",
    slug: "leather-memory",
    number: "No. 12",
    title: "Leather, Memory",
    dek: "Vegetable-tanned leather is the only material the house knows that gets more beautiful with use. Here is why we will never stop using it.",
    category: "Material",
    date: "2025-09-30",
    readTime: "6 min",
    image: px(6660959),
    pullQuote: "Plastic forgets. Leather remembers.",
    body: [
      {
        text: "Vegetable tanning is slow by industrial standards — forty days in oak and chestnut baths that colour the hide from the inside out. The process is older than the house, older than the street it sits on, and it produces a leather that does something remarkable: it records the life of its wearer.",
      },
      {
        text: "Scuffs do not damage vegetable-tanned leather; they inform it. Sunlight deepens it. The oils of the hand settle it. A pair of our loafers worn daily for three years is not a worn-out object — it is a finished one.",
      },
      {
        heading: "Why not chrome?",
        text: "Chrome tanning is faster and cheaper, and it produces leather that shrugs off water. But it does not age; it declines. We use it sparingly, where performance asks for it, and never where the customer will touch the leather for a decade.",
      },
      {
        heading: "A small contract",
        text: "When you buy a pair of MOVA shoes, you enter a contract with the material: you will condition it twice a year, and it will outlive the trend that made it fashionable. We think that is a fair trade. The leather certainly does.",
      },
    ],
    productIds: ["p24", "p01", "p02"],
  },
  {
    id: "e4",
    slug: "the-art-of-the-loafer",
    number: "No. 10",
    title: "The Art of the Loafer",
    dek: "No other shoe carries contradiction so gracefully — formal and effortless, masculine and feminine, old and permanently current.",
    category: "House",
    date: "2025-09-08",
    readTime: "8 min",
    image: px(34871894),
    pullQuote: "The loafer is not worn. It is concluded.",
    body: [
      {
        text: "The loafer began as leisure — a Scandinavian slipper, adopted by Norwegians, perfected in Italy, loved everywhere. It has since become the most democratic formal shoe ever made: worn by bankers and by painters, by grandmothers and by the people who designed the internet.",
      },
      {
        text: "For MOVA, the loafer is the house's thesis. It is the shoe that must satisfy the most demanding foot — the one that stands through a dinner, walks between meetings, and still looks composed on a bookshelf at the end of the day.",
      },
      {
        heading: "Two signatures, one idea",
        text: "The Corte, for men, keeps the hand-sewn apron — a seam whose irregularity is its proof. The Vittoria, for women, softens everything: the saddle, the edge, the heel. Different bodies, same conviction.",
      },
      {
        text: "We will not pretend the loafer is a blank canvas. It is a completed form, like a sonnet. The atelier's work is not to reinvent it but to render it — in the right leather, on the right last, with the right patience. That is the art.",
      },
    ],
    productIds: ["p24", "p01", "p03", "p02"],
  },
  {
    id: "e5",
    slug: "evening-hours",
    number: "No. 09",
    title: "Evening Hours",
    dek: "A styling study in velvet, wine and moss — and what the shoes should do when the room goes quiet.",
    category: "Style",
    date: "2025-08-20",
    readTime: "4 min",
    image: velvetEvening,
    pullQuote: "Evening shoes should be heard once: at the door.",
    body: [
      {
        text: "Evening dressing is a form of punctuation. The dress is the sentence; the shoe is the full stop. Our velvet chapter exists for that moment when the door closes, the coat comes off, and the eye travels — inevitably — downward.",
      },
      {
        text: "The Era mule in moss velvet carries candlelight better than any material we know. The Aurelia pump in noir calf is for the woman who wants to be asked about her shoes, not shown them. The rule, if there is one: keep the silhouette slim, keep the material honest, keep the rest of the outfit generous.",
      },
      {
        heading: "The walk home",
        text: "And then — because a MOVA evening does not end in the taxi — we build the sole accordingly. A pad under the ball of the foot, a heel weighted for balance, a counter soft enough for the last mile. Evening shoes should be heard once: at the door.",
      },
    ],
    productIds: ["p10", "p04", "p06"],
  },
  {
    id: "e6",
    slug: "made-to-stay",
    number: "No. 07",
    title: "Made to Stay",
    dek: "The house philosophy, in four principles — craftsmanship, individuality, movement, technology — and one instruction: nothing loud.",
    category: "House",
    date: "2025-07-11",
    readTime: "5 min",
    image: heroHome,
    pullQuote: "Luxury without noise.",
    body: [
      {
        text: "MOVA was founded in Porto in 2018 on a suspicion that luxury had become loud. Logos grew; seasons shortened; shoes were photographed more than they were worn. We wanted the opposite: a house whose work could be recognised by silhouette alone, and whose loudest statement was the quiet one underfoot.",
      },
      {
        heading: "Four principles",
        text: "Craftsmanship, because the hand remembers what the factory forgets. Individuality, because no two feet — and no two clients — are the same. Movement, because a shoe is a verb before it is an object. Technology, applied where it serves the experience, and invisible everywhere it does not.",
      },
      {
        text: "The customer we design for does not need us to shout. They understand materials, value silence, and keep things. We make shoes that can stay in a wardrobe for a decade and leave it only to be worn — and worn, and worn again.",
      },
    ],
  },
];

export const getStory = (slug: string): EditorialStory | undefined =>
  EDITORIALS.find((s) => s.slug === slug);
