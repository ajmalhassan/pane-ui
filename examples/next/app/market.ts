export const aisles = [
  "All groceries",
  "Produce",
  "Bakery",
  "Dairy & eggs",
  "Pantry",
  "Deals",
  "Pinned",
] as const;
export type Product = {
  slug: string;
  name: string;
  unit: string;
  price: number;
  was?: number;
  aisle: (typeof aisles)[number];
  source: string;
  description: string;
  color: string;
};
export const products: Product[] = [
  {
    slug: "oranges",
    name: "Cara Cara oranges",
    unit: "2 lb bag",
    price: 450,
    was: 599,
    aisle: "Produce",
    source: "Vista Grove · California",
    description:
      "Peel back the bright rind to find pink, seedless segments. Toss with shaved fennel or juice straight into a glass over ice.",
    color: "#ffe0a8",
  },
  {
    slug: "sourdough",
    name: "Country sourdough",
    unit: "1 loaf · 24 oz",
    price: 650,
    aisle: "Bakery",
    source: "Daybreak Bread · Portland",
    description:
      "A dark crackling crust and a soft, tangy crumb. Slow fermented, hand scored and baked in small batches each morning. Contains wheat.",
    color: "#ebcfef",
  },
  {
    slug: "avocado",
    name: "Hass avocado",
    unit: "1 medium",
    price: 179,
    aisle: "Produce",
    source: "La Loma · Mexico",
    description:
      "A buttery, nutty avocado for slicing, smashing and snacking. Ripen on the counter until it gives slightly under a gentle press.",
    color: "#d7edbf",
  },
  {
    slug: "milk",
    name: "Organic whole milk",
    unit: "Half gallon",
    price: 425,
    was: 499,
    aisle: "Dairy & eggs",
    source: "Bluebell Dairy · Oregon",
    description:
      "Creamy pasteurized cow’s milk with a clean, sweet finish. Pour over cereal or steam for a morning latte. Keep refrigerated.",
    color: "#c4def8",
  },
  {
    slug: "tomatoes",
    name: "Tomatoes on the vine",
    unit: "1 lb cluster",
    price: 349,
    aisle: "Produce",
    source: "Sunroom Farm · Oregon",
    description:
      "Fragrant red tomatoes picked on the vine. Slice thickly, drizzle with olive oil and finish with a few flakes of salt.",
    color: "#ffd1c2",
  },
  {
    slug: "oil",
    name: "Extra virgin olive oil",
    unit: "500 ml",
    price: 1399,
    aisle: "Pantry",
    source: "Oro Verde · California",
    description:
      "Cold pressed from green olives for a grassy aroma and peppery finish. Store away from sunlight.",
    color: "#e9e5aa",
  },
  {
    slug: "eggs",
    name: "Free-range brown eggs",
    unit: "6 large eggs",
    price: 399,
    aisle: "Dairy & eggs",
    source: "Bluebell Dairy · Oregon",
    description:
      "Half a dozen large brown eggs from pasture-raised hens. Keep refrigerated in the carton.",
    color: "#f6d4de",
  },
  {
    slug: "bagels",
    name: "Sesame bagels",
    unit: "4 pack",
    price: 550,
    was: 650,
    aisle: "Bakery",
    source: "Daybreak Bread · Portland",
    description:
      "Hand rolled, boiled, baked and scattered with sesame. Toast and serve with a generous smear of butter. Contains wheat and sesame.",
    color: "#f6dbb2",
  },
  {
    slug: "plums",
    name: "Black plums",
    unit: "1 lb bag",
    price: 395,
    aisle: "Produce",
    source: "Vista Grove · California",
    description:
      "Deep violet skins with sweet amber flesh. Eat fresh or halve and roast with honey for dessert.",
    color: "#e0caf9",
  },
  {
    slug: "coffee",
    name: "Morning roast coffee",
    unit: "12 oz · whole bean",
    price: 1499,
    aisle: "Pantry",
    source: "Windmill Coffee · Portland",
    description:
      "A smooth medium roast with notes of brown sugar and cocoa. Grind just before brewing.",
    color: "#f2bda8",
  },
  {
    slug: "butter",
    name: "Sea salt butter",
    unit: "8 oz",
    price: 449,
    aisle: "Dairy & eggs",
    source: "Bluebell Dairy · Oregon",
    description:
      "Slow churned cream finished with sea salt. Soften at room temperature to spread over warm toast. Contains milk.",
    color: "#ffe9ad",
  },
  {
    slug: "baguette",
    name: "French baguettes",
    unit: "2 small loaves",
    price: 425,
    aisle: "Bakery",
    source: "Daybreak Bread · Portland",
    description:
      "Slender loaves with a golden crust, airy crumb and a hint of malt. Delicious dipped into soup. Contains wheat.",
    color: "#c4e6da",
  },
  {
    slug: "lemon",
    name: "Meyer lemons",
    unit: "1 lb bag",
    price: 325,
    was: 450,
    aisle: "Produce",
    source: "Vista Grove · California",
    description:
      "A floral, mellow lemon with fragrant zest. Slice into tea or bake into a citrus tart.",
    color: "#c9e6f9",
  },
  {
    slug: "jam",
    name: "Plum preserves",
    unit: "10 oz",
    price: 750,
    aisle: "Pantry",
    source: "Plum Kitchen · Portland",
    description:
      "Our signature spread made in small copper kettles with plums, cane sugar and a squeeze of lemon.",
    color: "#fad2dd",
  },
  {
    slug: "yogurt",
    name: "Plain Greek yogurt",
    unit: "16 oz",
    price: 499,
    aisle: "Dairy & eggs",
    source: "Bluebell Dairy · Oregon",
    description:
      "Thick, lightly tart strained yogurt. Spoon over fruit or stir into a lemony dressing. Contains milk.",
    color: "#cce2f4",
  },
  {
    slug: "cookies",
    name: "Chocolate chip cookies",
    unit: "3 pack",
    price: 500,
    aisle: "Bakery",
    source: "Daybreak Bread · Portland",
    description:
      "Chewy brown butter cookies with dark chocolate chips and crisp edges. Contains wheat, milk, soy and eggs.",
    color: "#e9d0ed",
  },
];
export const bySlug = (slug: string) => products.find((p) => p.slug === slug);
export type Line = { slug: string; qty: number };
export const windows = [
  { value: "fast", label: "Express · 30–45 min", fee: 599 },
  { value: "standard", label: "Standard · 1–2 hours", fee: 299 },
  { value: "flex", label: "Flexible · 3–5 hours", fee: 0 },
] as const;
export type WindowId = (typeof windows)[number]["value"];
export type Order = {
  id: string;
  time: number;
  lines: Line[];
  window: WindowId;
  total: number;
};
export const amount = (lines: Line[]) =>
  lines.reduce((sum, l) => sum + bySlug(l.slug)!.price * l.qty, 0);
export const delivery = (window: WindowId) =>
  windows.find((w) => w.value === window)!;
export const money = (value: number) => "$" + (value / 100).toFixed(2);
export const itemCount = (lines: Line[]) =>
  lines.reduce((sum, l) => sum + l.qty, 0);
