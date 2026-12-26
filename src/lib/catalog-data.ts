// The demo catalog for "Trailhead Bottles & Gear". Used by the seed script and
// the image generator. Prices are in cents.

export type Shape = "bottle" | "slim" | "sport" | "wide" | "tumbler" | "mug" | "kids" | "lid" | "straws" | "sleeve" | "kit" | "handle";

export interface CatalogEntry {
  slug: string;
  name: string;
  shortName: string;
  category: "bottles" | "tumblers" | "kids" | "accessories";
  tagline: string;
  description: string;
  coldHours: number;
  hotHours: number;
  weightG: number;
  material: string;
  dishwasherSafe: boolean;
  bpaFree: boolean;
  leakProof: boolean;
  useCases: string[];
  ageRange?: string;
  shape: Shape;
  featured?: boolean;
  sizes: { size: string; capacityMl: number | null; priceCents: number }[];
  colors: { name: string; hex: string }[];
  /** Stock per variant, in size-major order; a number repeats for all. */
  stock: number | number[];
  reviews: { author: string; rating: number; title: string; body: string }[];
}

const STEEL = "18/8 stainless steel, double-wall vacuum insulated";

export const CATALOG: CatalogEntry[] = [
  {
    slug: "summit-insulated-bottle",
    name: "Summit Insulated Bottle",
    shortName: "Summit",
    category: "bottles",
    tagline: "Ice cold for 36 hours, wherever the trail goes.",
    description: "Our best-selling all-rounder. A powder-coated steel bottle with a leak-proof loop cap that keeps water ice cold for a day and a half and coffee hot through the afternoon.",
    coldHours: 36, hotHours: 18, weightG: 390, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["hiking", "travel", "office", "gift"], shape: "bottle", featured: true,
    sizes: [
      { size: "500ml", capacityMl: 500, priceCents: 2900 },
      { size: "750ml", capacityMl: 750, priceCents: 3400 },
      { size: "1L", capacityMl: 1000, priceCents: 3900 },
    ],
    colors: [
      { name: "Glacier White", hex: "#e8eef2" },
      { name: "Midnight Black", hex: "#1f2933" },
      { name: "Sage Green", hex: "#8fae8b" },
      { name: "Ocean Blue", hex: "#2f6fb0" },
    ],
    stock: [24, 31, 18, 12, 40, 36, 22, 3, 15, 19, 9, 0],
    reviews: [
      { author: "Maya R.", rating: 5, title: "Still icy after a full hike", body: "Filled it at 6am, still had ice at the summit at 4pm. The loop cap is easy to clip onto my pack." },
      { author: "Daniel K.", rating: 5, title: "Worth every dollar", body: "No sweating, no leaks in my bag, and the sage colour is lovely." },
      { author: "Priya S.", rating: 4, title: "Great, slightly heavy", body: "Keeps everything cold. The 1L is a bit heavy when full but that is expected." },
    ],
  },
  {
    slug: "ridge-trail-bottle",
    name: "Ridge Trail Bottle",
    shortName: "Ridge",
    category: "bottles",
    tagline: "Lighter build, all-day cold, friendly price.",
    description: "A lighter steel bottle with a one-hand flip spout. Ideal for long walks and bike rides when every gram counts but you still want cold water at the end.",
    coldHours: 24, hotHours: 12, weightG: 300, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["hiking", "cycling", "travel"], shape: "sport", featured: true,
    sizes: [
      { size: "750ml", capacityMl: 750, priceCents: 2400 },
      { size: "1L", capacityMl: 1000, priceCents: 2800 },
    ],
    colors: [
      { name: "Slate Grey", hex: "#5b6672" },
      { name: "Sunset Orange", hex: "#f0803c" },
      { name: "Forest Green", hex: "#2f6b4f" },
    ],
    stock: [28, 14, 21, 17, 4, 10],
    reviews: [
      { author: "Tom H.", rating: 5, title: "Perfect day-hike bottle", body: "Light enough that I forget it is there, and the water is still cold at lunch the next day." },
      { author: "Lena W.", rating: 4, title: "Great value", body: "Does the job for a lot less than other brands. Spout is easy to drink from while walking." },
    ],
  },
  {
    slug: "peak-ultralight-bottle",
    name: "Peak Ultralight Bottle",
    shortName: "Peak",
    category: "bottles",
    tagline: "Titanium-light insulation for fast and far.",
    description: "Thin-wall titanium inner and a featherweight lid make this our lightest insulated bottle. Built for trail runners and long-distance hikers.",
    coldHours: 20, hotHours: 10, weightG: 210, material: "Titanium inner, stainless outer, vacuum insulated",
    dishwasherSafe: false, bpaFree: true, leakProof: true,
    useCases: ["hiking", "cycling", "travel"], shape: "slim",
    sizes: [
      { size: "500ml", capacityMl: 500, priceCents: 4200 },
      { size: "750ml", capacityMl: 750, priceCents: 4600 },
    ],
    colors: [
      { name: "Titanium", hex: "#a7a9ac" },
      { name: "Glacier White", hex: "#e8eef2" },
    ],
    stock: [11, 8, 6, 5],
    reviews: [
      { author: "Chris P.", rating: 5, title: "Ridiculously light", body: "My new ultramarathon bottle. Fits the vest pocket and stays cool for hours." },
      { author: "Ana G.", rating: 4, title: "Premium feel", body: "Expensive but beautifully made. Hand wash only, which is fine for me." },
    ],
  },
  {
    slug: "canyon-wide-mouth-bottle",
    name: "Canyon Wide Mouth Bottle",
    shortName: "Canyon",
    category: "bottles",
    tagline: "48 hours cold. The camping workhorse.",
    description: "A wide mouth that fits full-size ice cubes, thick walls that keep drinks cold for two days, and a rugged handle cap. Made for camping weekends and road trips.",
    coldHours: 48, hotHours: 24, weightG: 520, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["hiking", "travel"], shape: "wide", featured: true,
    sizes: [{ size: "1L", capacityMl: 1000, priceCents: 4400 }],
    colors: [
      { name: "Desert Sand", hex: "#d6b98c" },
      { name: "Midnight Black", hex: "#1f2933" },
      { name: "Ocean Blue", hex: "#2f6fb0" },
    ],
    stock: [13, 20, 7],
    reviews: [
      { author: "Jordan M.", rating: 5, title: "Two days of cold water", body: "Took it camping for a weekend. Ice on Sunday morning. Unreal." },
      { author: "Sam T.", rating: 5, title: "Built like a tank", body: "Dropped it on rocks twice, only a small dent and it still seals perfectly." },
    ],
  },
  {
    slug: "metro-slim-bottle",
    name: "Metro Slim Bottle",
    shortName: "Metro",
    category: "bottles",
    tagline: "Slips into any bag or car cup holder.",
    description: "A slim, elegant bottle for the commute and the desk. Fits car cup holders and the side pocket of a laptop bag.",
    coldHours: 24, hotHours: 12, weightG: 280, material: STEEL,
    dishwasherSafe: false, bpaFree: true, leakProof: true,
    useCases: ["office", "travel", "gift"], shape: "slim",
    sizes: [{ size: "500ml", capacityMl: 500, priceCents: 2600 }],
    colors: [
      { name: "Rose Gold", hex: "#d9a08b" },
      { name: "Midnight Black", hex: "#1f2933" },
      { name: "Glacier White", hex: "#e8eef2" },
      { name: "Lavender", hex: "#a99bd8" },
    ],
    stock: [16, 25, 18, 9],
    reviews: [
      { author: "Hannah L.", rating: 5, title: "My desk companion", body: "Looks great on my desk and never leaks in my handbag." },
      { author: "Omar F.", rating: 4, title: "Elegant", body: "Bought it as a gift and then bought another for myself." },
    ],
  },
  {
    slug: "pulse-sport-bottle",
    name: "Pulse Sport Bottle",
    shortName: "Pulse",
    category: "bottles",
    tagline: "Chug lid, grippy body, gym-bag tough.",
    description: "A fast-flow chug lid and textured grip for workouts. Insulated to keep water cold through the longest training session. Not for hot drinks.",
    coldHours: 24, hotHours: 0, weightG: 340, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["gym", "cycling"], shape: "sport",
    sizes: [{ size: "750ml", capacityMl: 750, priceCents: 2700 }, { size: "1L", capacityMl: 1000, priceCents: 3100 }],
    colors: [
      { name: "Electric Lime", hex: "#a3e635" },
      { name: "Midnight Black", hex: "#1f2933" },
      { name: "Crimson", hex: "#c2334d" },
    ],
    stock: [22, 30, 12, 15, 26, 2],
    reviews: [
      { author: "Marcus B.", rating: 5, title: "Gym essential", body: "The chug lid is perfect between sets. Cold water for my whole session." },
      { author: "Ivy C.", rating: 4, title: "Solid", body: "Grip is great with sweaty hands. Wish it came in more colours." },
    ],
  },
  {
    slug: "velo-cycling-bottle",
    name: "Velo Cycling Bottle",
    shortName: "Velo",
    category: "bottles",
    tagline: "Squeezable, insulated, fits every bike cage.",
    description: "A soft-touch insulated squeeze bottle with a self-sealing valve. Fits standard bike cages and keeps water cool for the whole ride.",
    coldHours: 12, hotHours: 0, weightG: 120, material: "BPA-free insulated polymer with reflective liner",
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["cycling", "gym"], shape: "sport",
    sizes: [{ size: "500ml", capacityMl: 500, priceCents: 1900 }, { size: "750ml", capacityMl: 750, priceCents: 2200 }],
    colors: [
      { name: "Clear Frost", hex: "#cfe8f3" },
      { name: "Sunset Orange", hex: "#f0803c" },
    ],
    stock: [35, 20, 28, 18],
    reviews: [
      { author: "Luca D.", rating: 5, title: "Best cage bottle", body: "Squeezes easily, valve never drips, and water stays cool on hot rides." },
      { author: "Beth A.", rating: 4, title: "Light and simple", body: "Exactly what I wanted for my road bike." },
    ],
  },
  {
    slug: "harbor-everyday-bottle",
    name: "Harbor Everyday Bottle",
    shortName: "Harbor",
    category: "bottles",
    tagline: "The everyday bottle at an everyday price.",
    description: "A simple, dependable insulated bottle with a twist cap. Great for school, the office and errands.",
    coldHours: 24, hotHours: 12, weightG: 330, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["office", "travel", "gift"], shape: "bottle",
    sizes: [{ size: "750ml", capacityMl: 750, priceCents: 2200 }],
    colors: [
      { name: "Seafoam", hex: "#7cc8b5" },
      { name: "Navy", hex: "#22345a" },
      { name: "Coral", hex: "#ef7d6d" },
      { name: "Glacier White", hex: "#e8eef2" },
    ],
    stock: [30, 27, 19, 4],
    reviews: [
      { author: "Grace N.", rating: 5, title: "Simple and great", body: "Cold water all day at work. Easy to clean in the dishwasher." },
      { author: "Ben O.", rating: 4, title: "Good everyday pick", body: "Nothing fancy, does exactly what it says." },
    ],
  },
  {
    slug: "basecamp-growler",
    name: "Basecamp 1L Growler",
    shortName: "Basecamp",
    category: "bottles",
    tagline: "Share-size, 36-hour cold, swing handle.",
    description: "A chunky 1-litre growler with a swing handle and pressure-sealed cap. Keeps drinks cold for 36 hours, perfect for picnics, camping and road trips.",
    coldHours: 36, hotHours: 16, weightG: 610, material: STEEL,
    dishwasherSafe: false, bpaFree: true, leakProof: true,
    useCases: ["travel", "hiking", "gift"], shape: "wide",
    sizes: [{ size: "1L", capacityMl: 1000, priceCents: 4900 }],
    colors: [
      { name: "Copper", hex: "#b8734a" },
      { name: "Forest Green", hex: "#2f6b4f" },
    ],
    stock: [9, 6],
    reviews: [
      { author: "Rachel V.", rating: 5, title: "Picnic hero", body: "Lemonade stayed cold all afternoon at the park. Handle is very comfortable." },
    ],
  },
  {
    slug: "cove-travel-mug",
    name: "Cove Travel Mug",
    shortName: "Cove",
    category: "tumblers",
    tagline: "Leak-proof coffee that stays hot for 8 hours.",
    description: "A push-button, leak-proof travel mug that keeps coffee and tea hot for the whole commute and beyond. Fits most coffee machines.",
    coldHours: 16, hotHours: 8, weightG: 300, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["coffee", "office", "travel", "gift"], shape: "mug", featured: true,
    sizes: [{ size: "500ml", capacityMl: 500, priceCents: 2400 }],
    colors: [
      { name: "Espresso", hex: "#5a3d31" },
      { name: "Oat Milk", hex: "#e7dccb" },
      { name: "Midnight Black", hex: "#1f2933" },
    ],
    stock: [21, 17, 26],
    reviews: [
      { author: "Nora J.", rating: 5, title: "Coffee still hot at lunch", body: "Made coffee at 7, still hot at noon. Fully leak-proof in my bag." },
      { author: "Eli S.", rating: 5, title: "Best travel mug", body: "One-handed button is great when driving." },
    ],
  },
  {
    slug: "drift-straw-tumbler",
    name: "Drift Straw Tumbler",
    shortName: "Drift",
    category: "tumblers",
    tagline: "The big-sip tumbler with a handle and straw.",
    description: "A handle tumbler with a straw lid that fits car cup holders. Keeps iced drinks cold for a full day. Splash resistant, not leak-proof.",
    coldHours: 24, hotHours: 6, weightG: 450, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: false,
    useCases: ["office", "gym", "travel", "gift"], shape: "tumbler", featured: true,
    sizes: [{ size: "750ml", capacityMl: 750, priceCents: 2900 }, { size: "1L", capacityMl: 1000, priceCents: 3400 }],
    colors: [
      { name: "Blush Pink", hex: "#f2a7b8" },
      { name: "Sage Green", hex: "#8fae8b" },
      { name: "Lavender", hex: "#a99bd8" },
      { name: "Midnight Black", hex: "#1f2933" },
    ],
    stock: [18, 22, 14, 20, 12, 16, 5, 11],
    reviews: [
      { author: "Kayla M.", rating: 5, title: "Obsessed", body: "Ice still there the next morning. The handle makes it easy to carry around." },
      { author: "Zoe P.", rating: 4, title: "Love it, not for bags", body: "Not leak-proof, so I keep it upright. Otherwise perfect." },
    ],
  },
  {
    slug: "hearth-desk-mug",
    name: "Hearth Desk Mug",
    shortName: "Hearth",
    category: "tumblers",
    tagline: "A ceramic-lined mug that keeps tea warm.",
    description: "An insulated desk mug with a ceramic coating inside, so coffee tastes like coffee. A slide lid keeps the heat in during long meetings.",
    coldHours: 12, hotHours: 6, weightG: 360, material: "Stainless steel with ceramic inner coating",
    dishwasherSafe: true, bpaFree: true, leakProof: false,
    useCases: ["coffee", "office", "gift"], shape: "mug",
    sizes: [{ size: "500ml", capacityMl: 500, priceCents: 2100 }],
    colors: [
      { name: "Oat Milk", hex: "#e7dccb" },
      { name: "Terracotta", hex: "#c46a4a" },
      { name: "Navy", hex: "#22345a" },
    ],
    stock: [14, 10, 8],
    reviews: [
      { author: "Isaac R.", rating: 5, title: "Tea stays warm", body: "No more cold tea halfway through my morning. Looks great too." },
      { author: "Mia T.", rating: 4, title: "Lovely gift", body: "Gave one to my dad, he uses it every day." },
    ],
  },
  {
    slug: "commuter-tumbler",
    name: "Commuter Leak-Proof Tumbler",
    shortName: "Commuter",
    category: "tumblers",
    tagline: "Hot for 10 hours, sealed for your bag.",
    description: "A tumbler with a locking, leak-proof lid and sip slider. Keeps drinks hot for 10 hours and cold for 20.",
    coldHours: 20, hotHours: 10, weightG: 320, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["coffee", "travel", "office"], shape: "tumbler",
    sizes: [{ size: "500ml", capacityMl: 500, priceCents: 2700 }],
    colors: [
      { name: "Slate Grey", hex: "#5b6672" },
      { name: "Seafoam", hex: "#7cc8b5" },
    ],
    stock: [19, 13],
    reviews: [
      { author: "Victor L.", rating: 5, title: "Truly leak-proof", body: "Rolled around in my backpack, not a drop." },
    ],
  },
  {
    slug: "lagoon-tumbler",
    name: "Lagoon Iced Tumbler",
    shortName: "Lagoon",
    category: "tumblers",
    tagline: "Iced drinks, all day, in fun colours.",
    description: "A colourful tumbler with a press-fit lid and reusable straw for iced coffee, smoothies and water.",
    coldHours: 18, hotHours: 4, weightG: 300, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: false,
    useCases: ["office", "gift"], shape: "tumbler",
    sizes: [{ size: "750ml", capacityMl: 750, priceCents: 2500 }],
    colors: [
      { name: "Coral", hex: "#ef7d6d" },
      { name: "Seafoam", hex: "#7cc8b5" },
      { name: "Sunny Yellow", hex: "#f4c542" },
    ],
    stock: [12, 9, 15],
    reviews: [
      { author: "Ruby K.", rating: 4, title: "Cute and practical", body: "Keeps my iced coffee cold all morning. The yellow is so cheerful." },
    ],
  },
  {
    slug: "sprout-kids-bottle",
    name: "Sprout Kids Straw Bottle",
    shortName: "Sprout",
    category: "kids",
    tagline: "Leak-proof straw bottle for little hands.",
    description: "A leak-proof flip-straw bottle with a carry handle, sized for lunch boxes and school bags. Insulated to keep water cool until home time. Dishwasher safe.",
    coldHours: 12, hotHours: 0, weightG: 230, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["kids", "gift"], ageRange: "3–10 years", shape: "kids", featured: true,
    sizes: [{ size: "350ml", capacityMl: 350, priceCents: 1800 }, { size: "500ml", capacityMl: 500, priceCents: 2000 }],
    colors: [
      { name: "Dino Green", hex: "#5cbf6a" },
      { name: "Bubblegum Pink", hex: "#f58fb7" },
      { name: "Sky Blue", hex: "#6cb8f0" },
      { name: "Sunny Yellow", hex: "#f4c542" },
    ],
    stock: [26, 22, 30, 14, 18, 16, 21, 3],
    reviews: [
      { author: "Laura B.", rating: 5, title: "No more wet backpacks", body: "My 6 year old throws it in her bag every day and it has never leaked." },
      { author: "Kevin D.", rating: 5, title: "Easy for small hands", body: "The straw is easy to flip and the handle is perfect." },
      { author: "Amira H.", rating: 4, title: "Great school bottle", body: "Water stays cool until pickup. Straw needs a clean every few days." },
    ],
  },
  {
    slug: "cub-kids-sippy",
    name: "Cub Toddler Sippy Bottle",
    shortName: "Cub",
    category: "kids",
    tagline: "Spill-proof first bottle with soft spout.",
    description: "A spill-proof sippy bottle with a soft silicone spout and two easy-grip handles for toddlers.",
    coldHours: 8, hotHours: 0, weightG: 180, material: "Stainless steel with silicone spout",
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["kids"], ageRange: "1–4 years", shape: "kids",
    sizes: [{ size: "350ml", capacityMl: 350, priceCents: 1600 }],
    colors: [
      { name: "Sky Blue", hex: "#6cb8f0" },
      { name: "Bubblegum Pink", hex: "#f58fb7" },
    ],
    stock: [17, 12],
    reviews: [
      { author: "Sophie W.", rating: 5, title: "Toddler approved", body: "Our 2 year old loves the handles. Survived many drops." },
    ],
  },
  {
    slug: "explorer-kids-bottle",
    name: "Explorer Kids Bottle",
    shortName: "Explorer",
    category: "kids",
    tagline: "A bigger kids bottle for sports and day trips.",
    description: "A sturdy, leak-proof 500ml bottle with a chug spout for older kids. Keeps water cold for 18 hours, great for sports practice and field trips.",
    coldHours: 18, hotHours: 0, weightG: 260, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["kids", "gym"], ageRange: "6–12 years", shape: "kids",
    sizes: [{ size: "500ml", capacityMl: 500, priceCents: 2100 }],
    colors: [
      { name: "Galaxy Purple", hex: "#7b5cd6" },
      { name: "Ocean Blue", hex: "#2f6fb0" },
      { name: "Dino Green", hex: "#5cbf6a" },
    ],
    stock: [11, 14, 0],
    reviews: [
      { author: "Peter G.", rating: 5, title: "Great for soccer", body: "My son takes it to practice, still cold at the end." },
    ],
  },
  {
    slug: "little-ridge-kids-bottle",
    name: "Little Ridge Kids Bottle",
    shortName: "Little Ridge",
    category: "kids",
    tagline: "The mini Ridge for little hikers.",
    description: "A mini version of our Ridge bottle with a flip spout, for kids who join you on the trail. Back in stock soon.",
    coldHours: 16, hotHours: 0, weightG: 200, material: STEEL,
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["kids", "hiking"], ageRange: "4–10 years", shape: "kids",
    sizes: [{ size: "350ml", capacityMl: 350, priceCents: 1900 }],
    colors: [
      { name: "Sunset Orange", hex: "#f0803c" },
      { name: "Forest Green", hex: "#2f6b4f" },
    ],
    stock: [0, 0],
    reviews: [
      { author: "Hailey F.", rating: 5, title: "Please restock!", body: "Our favourite family hiking bottle. Waiting for a second one." },
    ],
  },
  {
    slug: "leak-lock-straw-lid",
    name: "Leak-Lock Straw Lid",
    shortName: "Straw Lid",
    category: "accessories",
    tagline: "Turn any Trailhead bottle into a straw bottle.",
    description: "A locking straw lid that fits Summit, Ridge, Harbor and Pulse bottles. Leak-proof when closed.",
    coldHours: 0, hotHours: 0, weightG: 60, material: "BPA-free Tritan and silicone",
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["gym", "office", "kids"], shape: "lid",
    sizes: [{ size: "One size", capacityMl: null, priceCents: 900 }],
    colors: [{ name: "Midnight Black", hex: "#1f2933" }, { name: "Glacier White", hex: "#e8eef2" }],
    stock: [40, 33],
    reviews: [{ author: "Jade Y.", rating: 5, title: "Game changer", body: "So much easier to drink from at my desk." }],
  },
  {
    slug: "chug-cap-sport-lid",
    name: "Chug Cap Sport Lid",
    shortName: "Chug Cap",
    category: "accessories",
    tagline: "Fast-flow lid for big gulps.",
    description: "A fast-flow chug cap with a carry loop that fits standard-mouth Trailhead bottles.",
    coldHours: 0, hotHours: 0, weightG: 55, material: "BPA-free polypropylene",
    dishwasherSafe: true, bpaFree: true, leakProof: true,
    useCases: ["gym", "hiking"], shape: "lid",
    sizes: [{ size: "One size", capacityMl: null, priceCents: 800 }],
    colors: [{ name: "Slate Grey", hex: "#5b6672" }],
    stock: [27],
    reviews: [{ author: "Noah E.", rating: 4, title: "Does the job", body: "Fits my Summit perfectly." }],
  },
  {
    slug: "steel-straw-set",
    name: "Stainless Straw Set",
    shortName: "Straw Set",
    category: "accessories",
    tagline: "Four reusable straws and a cleaning brush.",
    description: "Four food-grade stainless steel straws (two straight, two bent) with silicone tips and a cleaning brush, in a cotton pouch.",
    coldHours: 0, hotHours: 0, weightG: 70, material: "Stainless steel, silicone tips",
    dishwasherSafe: true, bpaFree: true, leakProof: false,
    useCases: ["office", "gift"], shape: "straws",
    sizes: [{ size: "Set of 4", capacityMl: null, priceCents: 700 }],
    colors: [{ name: "Brushed Steel", hex: "#b8c2cc" }],
    stock: [60],
    reviews: [{ author: "Ella M.", rating: 5, title: "Great stocking filler", body: "Bought several as small gifts." }],
  },
  {
    slug: "neoprene-bottle-sleeve",
    name: "Neoprene Bottle Sleeve",
    shortName: "Sleeve",
    category: "accessories",
    tagline: "Grip, protection and a shoulder strap.",
    description: "A padded neoprene sleeve with a detachable shoulder strap. Protects the finish and makes carrying hands-free. Fits 750ml and 1L bottles.",
    coldHours: 0, hotHours: 0, weightG: 90, material: "Neoprene with nylon strap",
    dishwasherSafe: false, bpaFree: true, leakProof: false,
    useCases: ["hiking", "travel"], shape: "sleeve",
    sizes: [{ size: "One size", capacityMl: null, priceCents: 1200 }],
    colors: [{ name: "Charcoal", hex: "#3a3f47" }, { name: "Forest Green", hex: "#2f6b4f" }, { name: "Coral", hex: "#ef7d6d" }],
    stock: [18, 12, 2],
    reviews: [{ author: "Owen C.", rating: 4, title: "Handy strap", body: "Great for walks with the dog." }],
  },
  {
    slug: "bottle-cleaning-kit",
    name: "Bottle Cleaning Kit",
    shortName: "Cleaning Kit",
    category: "accessories",
    tagline: "Brushes and tablets for a fresh bottle.",
    description: "A long bottle brush, straw brush, lid detail brush and 12 odour-removing cleaning tablets.",
    coldHours: 0, hotHours: 0, weightG: 150, material: "Nylon bristles, stainless handle",
    dishwasherSafe: false, bpaFree: true, leakProof: false,
    useCases: ["gift"], shape: "kit",
    sizes: [{ size: "Kit", capacityMl: null, priceCents: 1400 }],
    colors: [{ name: "Seafoam", hex: "#7cc8b5" }],
    stock: [34],
    reviews: [{ author: "Fiona Q.", rating: 5, title: "Bottles smell new again", body: "The tablets work brilliantly on old coffee smells." }],
  },
  {
    slug: "paracord-carry-handle",
    name: "Paracord Carry Handle",
    shortName: "Paracord Handle",
    category: "accessories",
    tagline: "A tough woven handle with a clip.",
    description: "A hand-woven paracord handle with a steel carabiner that fits standard-mouth bottles.",
    coldHours: 0, hotHours: 0, weightG: 45, material: "550 paracord, steel carabiner",
    dishwasherSafe: false, bpaFree: true, leakProof: false,
    useCases: ["hiking", "gift"], shape: "handle",
    sizes: [{ size: "One size", capacityMl: null, priceCents: 1000 }],
    colors: [{ name: "Sunset Orange", hex: "#f0803c" }, { name: "Midnight Black", hex: "#1f2933" }],
    stock: [22, 19],
    reviews: [{ author: "Ryan S.", rating: 5, title: "Super sturdy", body: "Clips onto my pack and feels indestructible." }],
  },
];

export const CATEGORY_LABELS: Record<string, string> = {
  bottles: "Insulated bottles",
  tumblers: "Tumblers & mugs",
  kids: "Kids bottles",
  accessories: "Accessories",
};

export function colorSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function imagePath(slug: string, color: string) {
  return `/products/${slug}--${colorSlug(color)}.svg`;
}
