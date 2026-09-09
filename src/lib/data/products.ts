import type { Product } from "../types";

/* Stock photography pools — harmonized with a warm grade at render time. */
const px = (id: number, w = 1100) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&dpr=2&w=${w}`;

const IMG = {
  loafers: { a: px(29258015), b: px(10259873), c: px(34871894), d: px(35538579), e: px(25381178), f: px(7413278), g: px(31452056), h: px(39202942) },
  heels: { a: px(10686370), b: px(5398968), c: px(33659069), d: px(3682292), e: px(13570305), f: px(5704719), g: px(12173376) },
  boots: { a: px(6316211), b: px(14218292), c: px(35654965), d: px(30272905), e: px(4637874) },
  sneakers: { a: px(7670023), b: px(4429559), c: px(3036875), d: px(7193625), e: px(7193626) },
  formal: { a: px(6766308), b: px(6753683), c: px(9965910), d: px(8069881), e: px(35641833) },
  mules: { a: px(10117818), b: px(5059657), c: px(10117809), d: px(9788739), e: px(9784398) },
  sandals: { a: px(30471927), b: px(28861498), c: px(32285307), d: px(9214975) },
  craft: { a: px(13524735), b: px(5894283), c: px(5894297), d: px(30725646), e: px(6660959), f: px(32938850) },
  street: { a: px(19169281), b: px(19063489), c: px(29528740), d: px(20876216), e: px(30363107) },
};

const WOMEN_SIZES = ["35", "36", "37", "38", "39", "40", "41", "42"];
const MEN_SIZES = ["39", "40", "41", "42", "43", "44", "45", "46"];
const UNISEX_SIZES = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"];

export const PRODUCTS: Product[] = [
  /* ————— The Loafer · signature women ————— */
  {
    id: "p01", slug: "vittoria-penny-loafer", name: "Vittoria Penny Loafer",
    subtitle: "Hand-burnished suede, soft-padded saddle",
    category: "loafers", gender: "women", price: 395,
    colors: [{ id: "camel", name: "Camel suede", hex: "#a98459" }, { id: "espresso", name: "Espresso suede", hex: "#3e3229" }, { id: "moss", name: "Moss suede", hex: "#6f6f52" }],
    sizes: WOMEN_SIZES, materials: ["Suede", "Vegetable-tanned lining", "Leather sole"],
    description: "A quiet interpretation of the classic penny loafer. Burnished Italian suede, a softly padded saddle and a sole cut to move with the foot — made for days that begin at nine and end wherever they do.",
    details: ["Hand-burnished tonal edges", "Blake-stitched construction", "Cushioned insole wrapped in nappa", "Painted leather outsole"],
    occasions: ["work", "everyday", "travel"], style: ["quiet luxury", "classic", "soft"],
    images: [IMG.loafers.a, IMG.loafers.d, IMG.craft.e], availability: "low-stock", isSignature: true,
    fitNote: "Runs true to size. Suede softens within a few wears.", rating: 4.8, reviews: 34,
  },
  {
    id: "p02", slug: "estrada-driving-loafer", name: "Estrada Driving Loafer",
    subtitle: "Flexible nubuck, rubber-pebble sole",
    category: "loafers", gender: "unisex", price: 390,
    colors: [{ id: "tabac", name: "Tabac nubuck", hex: "#8a6a4d" }, { id: "noir", name: "Noir nubuck", hex: "#2c2621" }],
    sizes: UNISEX_SIZES, materials: ["Nubuck", "Latex-foam footbed", "Rubber-pebble sole"],
    description: "The driving loafer, reconsidered. A wrapped nubuck upper with no visible stitching on the toe, and a rubber-pebble sole that flexes through every heel-toe roll of a long drive or a longer lunch.",
    details: ["Seamless toe wrap", "Elasticated gusset", "Leather sock insole"],
    occasions: ["weekend", "travel", "everyday"], style: ["quiet luxury", "casual", "warm"],
    images: [IMG.loafers.e, IMG.loafers.a, IMG.craft.b], availability: "in-stock",
    fitNote: "Consider a half size down if between sizes.", rating: 4.7, reviews: 21,
  },
  {
    id: "p03", slug: "sarto-made-to-order-loafer", name: "Sarto — Made-to-Order Loafer",
    subtitle: "Atelier commission, personalised finishing",
    category: "loafers", gender: "men", price: 780,
    colors: [{ id: "chestnut", name: "Chestnut box calf", hex: "#7a4f2e" }, { id: "ink", name: "Ink box calf", hex: "#23201c" }],
    sizes: MEN_SIZES, materials: ["Box calf", "Hand-welted sole", "Bevelled waist"],
    description: "Cut by hand in the MOVA atelier, each pair receives a bevelled waist, hand-burnished heel and your initials struck into the insole. Delivered in twelve weeks, with a leather-cased care set.",
    details: ["Hand-welted construction", "Oak-bark leather sole", "Personalised initials", "Numbered, one of a run"],
    occasions: ["formal", "work"], style: ["heritage", "classic", "ceremonial"],
    images: [IMG.loafers.g, IMG.craft.a, IMG.craft.c], availability: "made-to-order", madeToOrder: true,
    fitNote: "Made to your measurements after order.", rating: 5.0, reviews: 9,
  },

  /* ————— Heels ————— */
  {
    id: "p04", slug: "aurelia-pump-85", name: "Aurelia Pump 85",
    subtitle: "Sculpted calf leather, asymmetric throat",
    category: "heels", gender: "women", price: 460,
    colors: [{ id: "noir", name: "Noir calf", hex: "#23201c" }, { id: "ivory", name: "Ivory calf", hex: "#e8ddc8" }],
    sizes: WOMEN_SIZES, materials: ["Calf leather", "Leather lining", "Leather-covered 85 mm heel"],
    description: "The evening pump, reduced to its essential line. An asymmetric throat reveals the arch; the heel is cut slightly forward for balance. Eight-five millimetres, engineered like a sculpture.",
    details: ["Leather-covered heel", "Cushioned ball-of-foot pad", "Hand-painted edges"],
    occasions: ["evening", "formal"], style: ["evening", "minimal", "sculptural"],
    images: [IMG.heels.a, IMG.heels.c, IMG.craft.e], availability: "in-stock",
    fitNote: "True to size; the throat softens with wear.", rating: 4.9, reviews: 27,
  },
  {
    id: "p05", slug: "lina-slingback-65", name: "Lina Slingback 65",
    subtitle: "Soft-point toe, elasticated strap",
    category: "heels", gender: "women", price: 420,
    colors: [{ id: "cognac", name: "Cognac calf", hex: "#96602f" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: WOMEN_SIZES, materials: ["Calf leather", "Elasticated slingback", "Leather sole"],
    description: "A slingback with a soft-point toe that flatters without lengthening. The elasticated strap is woven in-house so it holds through a full day, from morning meetings to dinner.",
    details: ["Woven elastic strap", "65 mm block heel", "Leather lining"],
    occasions: ["work", "evening"], style: ["classic", "versatile"],
    images: [IMG.heels.b, IMG.heels.f, IMG.craft.d], availability: "in-stock",
    fitNote: "True to size.", rating: 4.6, reviews: 19,
  },
  {
    id: "p06", slug: "alba-kitten-heel", name: "Alba Kitten Heel",
    subtitle: "45 mm curved heel, narrow strap",
    category: "heels", gender: "women", price: 380,
    colors: [{ id: "ivory", name: "Ivory", hex: "#e8ddc8" }, { id: "wine", name: "Wine velvet", hex: "#5c2f35" }],
    sizes: WOMEN_SIZES, materials: ["Nappa", "Velvet (wine colourway)", "Leather sole"],
    description: "The kitten heel for people who never intended to wear kitten heels. A forty-five-millimetre curve, a narrow strap, and enough poise to carry an evening on its own.",
    details: ["Curved 45 mm heel", "Adjustable ankle strap", "Latex cushioned footbed"],
    occasions: ["evening", "work"], style: ["refined", "light"],
    images: [IMG.heels.e, IMG.heels.d, IMG.craft.c], availability: "low-stock",
    fitNote: "Consider a half size up for a straighter foot.", rating: 4.7, reviews: 15,
  },
  {
    id: "p07", slug: "sienna-t-strap-pump", name: "Sienna T-Strap Pump",
    subtitle: "Lacquered block heel, bar buckle",
    category: "heels", gender: "women", price: 430,
    colors: [{ id: "oxblood", name: "Oxblood calf", hex: "#6d2f2a" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: WOMEN_SIZES, materials: ["Calf leather", "Lacquered heel", "Antique bar buckle"],
    description: "A T-strap drawn from the archive of a Parisian salon shoe, rebalanced for today. The lacquered heel catches light; the buckle stays mute.",
    details: ["Antique-effect buckle", "70 mm block heel", "Hand-painted edges"],
    occasions: ["evening", "formal"], style: ["heritage", "evening"],
    images: [IMG.heels.g, IMG.heels.c, IMG.craft.b], availability: "in-stock",
    fitNote: "True to size.", rating: 4.8, reviews: 12,
  },

  /* ————— Flats ————— */
  {
    id: "p08", slug: "onda-ballet-flat", name: "Onda Ballet Flat",
    subtitle: "Gathered nappa, split sole",
    category: "flats", gender: "women", price: 290,
    colors: [{ id: "blush", name: "Blush nappa", hex: "#d8b7a4" }, { id: "noir", name: "Noir nappa", hex: "#26221e" }],
    sizes: WOMEN_SIZES, materials: ["Nappa leather", "Gathered toe", "Split leather-rubber sole"],
    description: "The ballet flat, gathered at the toe like the closing of a curtain. A split sole lets the foot roll naturally, so a day on your feet ends gracefully.",
    details: ["Gathered nappa toe", "Elastic top line", "Cushioned insole"],
    occasions: ["everyday", "travel", "work"], style: ["soft", "classic", "light"],
    images: [IMG.mules.e, IMG.mules.b, IMG.craft.e], availability: "in-stock",
    fitNote: "Runs slightly narrow in the toe.", rating: 4.6, reviews: 22,
  },
  {
    id: "p09", slug: "vega-mary-jane", name: "Vega Mary Jane",
    subtitle: "Adjustable strap, sculpted low heel",
    category: "flats", gender: "women", price: 330,
    colors: [{ id: "camel", name: "Camel calf", hex: "#a98459" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: WOMEN_SIZES, materials: ["Calf leather", "Adjustable strap", "Leather sole"],
    description: "A Mary Jane that never recalls a schoolroom. The strap is adjustable in three positions; the heel is low enough to forget, present enough to notice.",
    details: ["Three-position strap", "25 mm sculpted heel", "Leather sock"],
    occasions: ["work", "everyday"], style: ["classic", "versatile"],
    images: [IMG.mules.c, IMG.mules.a, IMG.craft.d], availability: "in-stock",
    fitNote: "True to size.", rating: 4.5, reviews: 10,
  },

  /* ————— Mules ————— */
  {
    id: "p10", slug: "era-velvet-mule", name: "Era Velvet Mule",
    subtitle: "Cut velvet, slim 55 mm heel",
    category: "mules", gender: "women", price: 350,
    colors: [{ id: "moss", name: "Moss velvet", hex: "#3f4a3c" }, { id: "wine", name: "Wine velvet", hex: "#5c2f35" }],
    sizes: WOMEN_SIZES, materials: ["Cotton velvet", "Leather lining", "Leather-covered heel"],
    description: "The mule for evenings that drift past midnight. Cut velvet with a sheen like poured tea, a slim heel, and a toe box shaped to stay on without gripping.",
    details: ["Cut velvet upper", "55 mm heel", "Soft counter"],
    occasions: ["evening"], style: ["evening", "textural"],
    images: [IMG.mules.a, IMG.mules.d, IMG.craft.c], availability: "in-stock", isNew: true,
    fitNote: "True to size.", rating: 4.7, reviews: 8,
  },
  {
    id: "p11", slug: "cintra-kitten-heel-mule", name: "Cintra Kitten-Heel Mule",
    subtitle: "Wrapped nappa, exposed seams",
    category: "mules", gender: "women", price: 360,
    colors: [{ id: "noir", name: "Noir nappa", hex: "#26221e" }, { id: "ivory", name: "Ivory nappa", hex: "#e8ddc8" }],
    sizes: WOMEN_SIZES, materials: ["Nappa leather", "Leather sole", "45 mm heel"],
    description: "A mule with nothing to hide: seams exposed, edges hand-painted, heel wrapped by hand. Evidence of work, worn as decoration.",
    details: ["Exposed hand seams", "Wrapped 45 mm heel", "Painted edges"],
    occasions: ["evening", "work"], style: ["minimal", "evening"],
    images: [IMG.mules.b, IMG.mules.c, IMG.craft.e], availability: "in-stock",
    fitNote: "True to size.", rating: 4.8, reviews: 14,
  },

  /* ————— Sandals ————— */
  {
    id: "p12", slug: "riviera-slide-sandal", name: "Riviera Slide Sandal",
    subtitle: "Wide strap, moulded footbed",
    category: "sandals", gender: "women", price: 240,
    colors: [{ id: "camel", name: "Camel calf", hex: "#a98459" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: WOMEN_SIZES, materials: ["Calf leather", "Moulded cork footbed", "Rubber sole"],
    description: "The summer slide, built on a footbed moulded to the natural arch. One wide strap, one quiet statement, one season of movement.",
    details: ["Anatomical cork footbed", "Wide calf strap", "Non-marking rubber sole"],
    occasions: ["travel", "weekend", "everyday"], style: ["light", "classic"],
    images: [IMG.sandals.b, IMG.sandals.a, IMG.craft.b], availability: "in-stock",
    fitNote: "True to size.", rating: 4.5, reviews: 18,
  },
  {
    id: "p13", slug: "palermo-block-heel-sandal", name: "Palermo Block-Heel Sandal",
    subtitle: "Braided straps, 70 mm lacquered heel",
    category: "sandals", gender: "women", price: 400,
    colors: [{ id: "cognac", name: "Cognac calf", hex: "#96602f" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: WOMEN_SIZES, materials: ["Calf leather", "Braided straps", "Lacquered block heel"],
    description: "Braided straps in the manner of a Sicilian workshop, set on a lacquered block heel. For evenings where the ground is warm and the pace is slow.",
    details: ["Hand-braided straps", "70 mm block heel", "Padded ankle"],
    occasions: ["evening", "travel"], style: ["textural", "evening"],
    images: [IMG.sandals.a, IMG.sandals.d, IMG.craft.a], availability: "low-stock",
    fitNote: "True to size.", rating: 4.9, reviews: 11,
  },

  /* ————— Boots · women ————— */
  {
    id: "p14", slug: "verona-ankle-boot", name: "Verona Ankle Boot",
    subtitle: "Sculpted block heel, elongated shaft",
    category: "boots", gender: "women", price: 520,
    colors: [{ id: "espresso", name: "Espresso calf", hex: "#3e3229" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: WOMEN_SIZES, materials: ["Calf leather", "Leather lining", "Rubberised leather sole"],
    description: "An ankle boot with the shaft of a higher one — elongated just enough to dress a trouser leg. The block heel is carved, not moulded, so it narrows as it reaches the ground.",
    details: ["Carved 60 mm heel", "Side zip with leather pull", "Storm welt"],
    occasions: ["everyday", "work"], style: ["quiet luxury", "structured"],
    images: [IMG.boots.c, IMG.boots.a, IMG.craft.a], availability: "in-stock",
    fitNote: "True to size; consider a half size up with thick socks.", rating: 4.8, reviews: 23,
  },

  /* ————— Sneakers · women ————— */
  {
    id: "p15", slug: "astra-lace-up-sneaker", name: "Astra Lace-Up Sneaker",
    subtitle: "Brushed calf, minimal toe cap",
    category: "sneakers", gender: "women", price: 330,
    colors: [{ id: "ivory", name: "Ivory calf", hex: "#e8ddc8" }, { id: "camel", name: "Camel calf", hex: "#a98459" }],
    sizes: WOMEN_SIZES, materials: ["Brushed calf", "Calf lining", "Margom-style rubber sole"],
    description: "The everyday sneaker in brushed calf, with a toe cap so faint it reads as shadow. Clean enough for tailoring, soft enough for everything else.",
    details: ["Minimal tonal toe cap", "Waxed cotton laces", "Cushioned ankle"],
    occasions: ["everyday", "travel", "weekend"], style: ["minimal", "soft"],
    images: [IMG.sneakers.d, IMG.sneakers.e, IMG.craft.b], availability: "in-stock", isNew: true,
    fitNote: "True to size.", rating: 4.7, reviews: 16,
  },

  /* ————— Formal · men ————— */
  {
    id: "p16", slug: "brescia-double-monk", name: "Brescia Double Monk",
    subtitle: "Antique brass buckles, beveled waist",
    category: "formal", gender: "men", price: 490,
    colors: [{ id: "cognac", name: "Cognac box calf", hex: "#96602f" }, { id: "noir", name: "Noir box calf", hex: "#23201c" }],
    sizes: MEN_SIZES, materials: ["Box calf", "Antique brass buckles", "Beveled leather sole"],
    description: "The double monk as a formal gesture rather than a statement. Antique brass buckles patina with years; the bevelled waist keeps the profile clean under a suit.",
    details: ["Antique brass hardware", "Bevelled waist", "Blake-Rapid construction"],
    occasions: ["formal", "work", "evening"], style: ["heritage", "structured"],
    images: [IMG.formal.c, IMG.formal.a, IMG.craft.c], availability: "in-stock", isSignature: true,
    fitNote: "Runs slightly generous; consider a half size down.", rating: 4.9, reviews: 31,
  },
  {
    id: "p17", slug: "oslo-oxford", name: "Oslo Oxford",
    subtitle: "Closed lacing, blind-eyelet finish",
    category: "formal", gender: "men", price: 470,
    colors: [{ id: "espresso", name: "Espresso box calf", hex: "#3e3229" }, { id: "noir", name: "Noir box calf", hex: "#23201c" }],
    sizes: MEN_SIZES, materials: ["Box calf", "Blind eyelets", "Leather sole"],
    description: "The Oxford, made the only way it should be: closed lacing, blind eyelets, and a last shaped by two generations of adjustments. Worn with ceremony, kept with ease.",
    details: ["Closed-throat lacing", "Blind eyelets", "Hand-finished sole"],
    occasions: ["formal"], style: ["classic", "ceremonial"],
    images: [IMG.formal.a, IMG.formal.b, IMG.craft.a], availability: "in-stock",
    fitNote: "True to size.", rating: 4.8, reviews: 26,
  },
  {
    id: "p18", slug: "torino-derbie", name: "Torino Derbie",
    subtitle: "Open lacing, storm welt",
    category: "formal", gender: "men", price: 450,
    colors: [{ id: "tabac", name: "Tabac grain", hex: "#8a6a4d" }, { id: "noir", name: "Noir grain", hex: "#26221e" }],
    sizes: MEN_SIZES, materials: ["Grained calf", "Storm welt", "Leather-rubber sole"],
    description: "The Derbie that moves between a boardroom and a weekend wedding without a change of shoes. A storm welt keeps weather out; the grain keeps worry out.",
    details: ["Storm welt", "Grained calf upper", "Slightly thicker sole for comfort"],
    occasions: ["work", "weekend", "formal"], style: ["versatile", "classic"],
    images: [IMG.formal.d, IMG.formal.e, IMG.craft.d], availability: "in-stock",
    fitNote: "True to size.", rating: 4.7, reviews: 20,
  },

  /* ————— Boots · men ————— */
  {
    id: "p19", slug: "alpina-chelsea-boot", name: "Alpina Chelsea Boot",
    subtitle: "Elasticated gusset, pull tab",
    category: "boots", gender: "men", price: 550,
    colors: [{ id: "espresso", name: "Espresso calf", hex: "#3e3229" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: MEN_SIZES, materials: ["Calf leather", "Elasticated gusset", "Leather sole"],
    description: "The Chelsea boot in calf that polishes like wood. A woven gusset keeps its tension for years; the pull tab is cut from a single piece so it never frays.",
    details: ["Woven elastic gusset", "Single-piece pull tab", "Hand-painted welt"],
    occasions: ["everyday", "work", "weekend"], style: ["quiet luxury", "classic"],
    images: [IMG.boots.e, IMG.boots.c, IMG.craft.a], availability: "low-stock",
    fitNote: "True to size.", rating: 4.9, reviews: 29,
  },
  {
    id: "p20", slug: "bora-desert-boot", name: "Bora Desert Boot",
    subtitle: "Reverse suede, crepe-effect sole",
    category: "boots", gender: "men", price: 410,
    colors: [{ id: "sand", name: "Sand suede", hex: "#c4ad8a" }, { id: "olive", name: "Olive suede", hex: "#6f6b4f" }],
    sizes: MEN_SIZES, materials: ["Reverse suede", "Calf lining", "Crepe-effect rubber sole"],
    description: "The desert boot softened into something closer to a slipper. Reverse suede, a crepe-effect sole, and two eyelets — enough structure for the street, enough ease for the day after.",
    details: ["Two-eyelet lacing", "Crepe-effect sole", "Unlined collar"],
    occasions: ["weekend", "travel"], style: ["casual", "warm"],
    images: [IMG.boots.b, IMG.boots.a, IMG.craft.b], availability: "in-stock",
    fitNote: "Runs slightly large; consider a half size down.", rating: 4.6, reviews: 13,
  },
  {
    id: "p21", slug: "corvo-monk-boot", name: "Corvo Monk Boot",
    subtitle: "Side buckle, hidden gusset",
    category: "boots", gender: "men", price: 540,
    colors: [{ id: "cognac", name: "Cognac calf", hex: "#96602f" }],
    sizes: MEN_SIZES, materials: ["Calf leather", "Antique buckle", "Leather-rubber sole"],
    description: "A monk boot for cold cities: the buckle of a dress shoe, the gusset of an expedition boot, and a sole that grips wet marble without losing its line.",
    details: ["Antique side buckle", "Hidden weather gusset", "Composition sole"],
    occasions: ["work", "everyday"], style: ["structured", "heritage"],
    images: [IMG.boots.d, IMG.boots.a, IMG.craft.c], availability: "in-stock",
    fitNote: "True to size.", rating: 4.7, reviews: 9,
  },

  /* ————— Sneakers · men ————— */
  {
    id: "p22", slug: "marcher-court-sneaker", name: "Marcher Court Sneaker",
    subtitle: "Full-grain calf, tonal cupsole",
    category: "sneakers", gender: "men", price: 340,
    colors: [{ id: "ivory", name: "Ivory calf", hex: "#e8ddc8" }, { id: "noir", name: "Noir calf", hex: "#23201c" }, { id: "camel", name: "Camel calf", hex: "#a98459" }],
    sizes: MEN_SIZES, materials: ["Full-grain calf", "Calf lining", "Tonal cupsole"],
    description: "The signature sneaker: full-grain calf cut like a dress shoe, set on a tonal cupsole that disappears under a trouser. Designed to stay, in every sense of the phrase.",
    details: ["Tonal cupsole", "Blind-stitched quarter", "Cushioned leather insole"],
    occasions: ["everyday", "work", "travel"], style: ["quiet luxury", "minimal", "versatile"],
    images: [IMG.sneakers.c, IMG.sneakers.a, IMG.craft.e], availability: "in-stock", isSignature: true,
    fitNote: "True to size.", rating: 4.8, reviews: 42,
  },
  {
    id: "p23", slug: "linea-slip-on-sneaker", name: "Linea Slip-On Sneaker",
    subtitle: "Elasticated bridge, slim profile",
    category: "sneakers", gender: "men", price: 310,
    colors: [{ id: "noir", name: "Noir nubuck", hex: "#26221e" }, { id: "sand", name: "Sand nubuck", hex: "#c4ad8a" }],
    sizes: MEN_SIZES, materials: ["Nubuck", "Elasticated bridge", "Rubber sole"],
    description: "A slip-on with the profile of a court shoe. The elasticated bridge holds without pinching; the toe is polished by hand to keep it from gathering dust.",
    details: ["Elastic bridge", "Hand-polished toe", "Slim rubber sole"],
    occasions: ["everyday", "travel", "weekend"], style: ["minimal", "easy"],
    images: [IMG.sneakers.e, IMG.sneakers.d, IMG.craft.b], availability: "in-stock",
    fitNote: "True to size.", rating: 4.6, reviews: 17,
  },

  /* ————— The Loafer · signature men ————— */
  {
    id: "p24", slug: "corte-penny-loafer", name: "Corte Penny Loafer",
    subtitle: "Hand-sewn apron, antique penny saddle",
    category: "loafers", gender: "men", price: 430,
    colors: [{ id: "cognac", name: "Cognac box calf", hex: "#96602f" }, { id: "espresso", name: "Espresso box calf", hex: "#3e3229" }, { id: "noir", name: "Noir box calf", hex: "#23201c" }],
    sizes: MEN_SIZES, materials: ["Box calf", "Hand-sewn apron", "Leather sole"],
    description: "The house loafer. The apron is sewn by hand — a seam a craftsman's patience made visible — and the penny saddle sits low, like a detail you were meant to find on your own.",
    details: ["Hand-sewn apron stitch", "Antique penny saddle", "Bevelled waist"],
    occasions: ["work", "formal", "evening"], style: ["heritage", "quiet luxury"],
    images: [IMG.loafers.c, IMG.loafers.b, IMG.craft.a], availability: "in-stock", isSignature: true,
    fitNote: "True to size.", rating: 4.9, reviews: 38,
  },

  /* ————— Atelier limited ————— */
  {
    id: "p25", slug: "atelier-01-sneaker", name: "Atelier 01",
    subtitle: "Limited edition of 400 pairs",
    category: "sneakers", gender: "unisex", price: 620,
    colors: [{ id: "bone", name: "Bone calf · hand-patinated", hex: "#dcd0b8" }],
    sizes: UNISEX_SIZES, materials: ["Hand-patinated calf", "Vegetable-tanned lining", "Leather sole with rubber insert"],
    description: "Four hundred pairs, numbered by hand. Atelier 01 is the house's craft applied to its most contemporary form: hand-patinated calf, a sole that is two-thirds leather and one-third movement.",
    details: ["Numbered edition of 400", "Hand-patinated finish", "Leather-rubber combination sole", "Signed dust bag and care set"],
    story: "Atelier 01 began as a question: what would the house's bench-made process look like on a sneaker? Twenty-two hands answer it. Each pair is patinated individually, so no two leave the atelier alike.",
    occasions: ["everyday", "work"], style: ["collector", "minimal"],
    images: [IMG.sneakers.a, IMG.sneakers.b, IMG.craft.c], availability: "low-stock", isLimited: true, isNew: true,
    fitNote: "True to size.", rating: 5.0, reviews: 7,
  },

  /* ————— Entry luxury / ease ————— */
  {
    id: "p26", slug: "noma-leather-slide", name: "Noma Leather Slide",
    subtitle: "Single-strap, unisex",
    category: "sandals", gender: "unisex", price: 220,
    colors: [{ id: "tabac", name: "Tabac calf", hex: "#8a6a4d" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: UNISEX_SIZES, materials: ["Calf leather", "Cork footbed", "Rubber sole"],
    description: "One strap, one footbed, nothing to adjust and nothing to lose. The first MOVA you reach for when the day has no agenda.",
    details: ["Wide single strap", "Moulded cork footbed", "Wiped clean with a cloth"],
    occasions: ["everyday", "travel"], style: ["easy", "minimal"],
    images: [IMG.sandals.d, IMG.sandals.c, IMG.craft.b], availability: "in-stock",
    fitNote: "True to size.", rating: 4.5, reviews: 24,
  },
  {
    id: "p27", slug: "fiesole-espadrille", name: "Fiesole Espadrille",
    subtitle: "Linen upper, jute wrap",
    category: "sandals", gender: "unisex", price: 230,
    colors: [{ id: "sand", name: "Sand linen", hex: "#c4ad8a" }, { id: "ink", name: "Ink linen", hex: "#2c2a26" }],
    sizes: UNISEX_SIZES, materials: ["Linen", "Jute braid", "Rubber sole"],
    description: "The espadrille, made properly: linen that breathes, jute braided by hand, and a rubber sole that quietly forgives old streets. Summer, without the ceremony.",
    details: ["Hand-braided jute", "Linen upper", "Flexible rubber sole"],
    occasions: ["travel", "weekend"], style: ["light", "easy"],
    images: [IMG.sandals.c, IMG.sandals.a, IMG.craft.e], availability: "in-stock",
    fitNote: "True to size.", rating: 4.4, reviews: 12,
  },
  {
    id: "p28", slug: "villa-slip-on-loafer", name: "Villa Slip-On Loafer",
    subtitle: "Unlined ivory calf, hand-polished toe",
    category: "loafers", gender: "men", price: 380,
    colors: [{ id: "ivory", name: "Ivory calf", hex: "#e8ddc8" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: MEN_SIZES, materials: ["Calf leather", "Unlined quarter", "Leather sole"],
    description: "A slip-on loafer in unlined calf, kept deliberately simple: one polished toe, one quiet seam, and a sole that carries summer tailoring as easily as it carries the weekend.",
    details: ["Unlined quarter", "Hand-polished toe", "Padded collar"],
    occasions: ["work", "weekend", "travel"], style: ["minimal", "easy", "versatile"],
    images: [IMG.loafers.f, IMG.loafers.h, IMG.craft.b], availability: "in-stock", isNew: true,
    fitNote: "True to size; softens quickly unlined.", rating: 4.6, reviews: 11,
  },
  {
    id: "p29", slug: "serra-stretch-boot", name: "Serra Stretch Boot",
    subtitle: "Gored shaft, sculpted 55 mm heel",
    category: "boots", gender: "women", price: 480,
    colors: [{ id: "tabac", name: "Tabac calf", hex: "#8a6a4d" }, { id: "noir", name: "Noir calf", hex: "#23201c" }],
    sizes: WOMEN_SIZES, materials: ["Calf leather", "Elasticated gore", "Leather sole"],
    description: "An ankle boot with a stretch gore that disappears against the calf — the ease of a slip-on, the line of a made boot. The heel is carved by hand to a deliberate fifty-five.",
    details: ["Hidden stretch gore", "Carved 55 mm heel", "Back zip"],
    occasions: ["work", "everyday"], style: ["structured", "versatile", "quiet luxury"],
    images: [IMG.boots.d, IMG.boots.b, IMG.craft.a], availability: "low-stock", isNew: true,
    fitNote: "True to size; gore adjusts to a higher instep.", rating: 4.7, reviews: 9,
  },
  {
    id: "p30", slug: "camino-gum-sole-sneaker", name: "Camino Gum-Sole Sneaker",
    subtitle: "White calf, warm gum sole",
    category: "sneakers", gender: "men", price: 320,
    colors: [{ id: "ivory", name: "Ivory calf", hex: "#e8ddc8" }],
    sizes: MEN_SIZES, materials: ["Calf leather", "Calf lining", "Gum rubber sole"],
    description: "The low-top, warmed. Full-grain white calf over a gum sole in the colour of old tennis courts — a sneaker that dresses up, down, and everywhere between.",
    details: ["Tonal laces", "Warm gum sole", "Blind-stitched quarter"],
    occasions: ["everyday", "weekend", "travel"], style: ["easy", "minimal", "soft"],
    images: [IMG.sneakers.b, IMG.sneakers.a, IMG.craft.e], availability: "in-stock",
    fitNote: "True to size.", rating: 4.6, reviews: 14,
  },
];

/* ————————————————————————————————————————————————
   Live catalogue access
   The atelier store (see /store/catalogStore) is the
   single source of truth for products in Phase 1, so
   admin changes — create, edit, publish, remove — are
   reflected across the customer experience. The static
   `PRODUCTS` export above remains as the seed collection.
   ———————————————————————————————————————————————— */

import { useCatalogStore } from "@/store/catalogStore";

/* Register the seed catalogue with the shared store (merge, not overwrite). */
useCatalogStore.getState().hydrateSeeds(PRODUCTS);

/** Only published pieces are visible in the customer catalogue. */
const published = (): Product[] =>
  useCatalogStore.getState().products.filter((p) => p.status === "published");

export const getLiveProducts = (): Product[] => published();

export const getProduct = (slug: string): Product | undefined =>
  published().find((p) => p.slug === slug);

export const getProductById = (id: string): Product | undefined =>
  published().find((p) => p.id === id);

export const byCategory = (cat: string): Product[] =>
  published().filter((p) => p.category === cat);

export const byGender = (g: string): Product[] =>
  published().filter((p) => p.gender === g || p.gender === "unisex");
