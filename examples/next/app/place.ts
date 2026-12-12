"use server";
import { z } from "zod";
import { amount, bySlug, delivery, products, type Order } from "./market";

const shipping = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter at least two characters.")
    .max(60)
    .regex(/\p{L}/u, "Include a letter in your name."),
  street: z
    .string()
    .trim()
    .min(5, "Enter the house number and street.")
    .max(120)
    .regex(/^(?=.*\d)(?=.*\p{L})/u, "Include a house number and street name."),
  zip: z
    .string()
    .trim()
    .regex(
      /^972\d\d$/,
      "Delivery is available in Portland ZIP codes starting with 972. Try 97205.",
    ),
  window: z.enum(["fast", "standard", "flex"]),
});
const basket = z
  .array(
    z.object({
      slug: z.string().refine((s) => !!bySlug(s)),
      qty: z.number().int().min(1).max(12),
    }),
  )
  .min(1)
  .max(products.length)
  .refine((lines) => new Set(lines.map((l) => l.slug)).size === lines.length);
type Result =
  | {
      status: "invalid";
      errors: Partial<Record<keyof z.infer<typeof shipping>, string[]>>;
    }
  | { status: "cart" }
  | { status: "stock"; problems: { slug: string; available: number }[] }
  | { status: "ok"; order: Order };

export async function place(details: unknown, cart: unknown): Promise<Result> {
  const fields = shipping.safeParse(details);
  if (!fields.success)
    return { status: "invalid", errors: fields.error.flatten().fieldErrors };
  const parsed = basket.safeParse(cart);
  if (!parsed.success) return { status: "cart" };
  const lines = parsed.data;
  // Fixed inventory models a last-minute change at the store.
  const stock = new Map([
    ["sourdough", 1],
    ["avocado", 3],
    ["oranges", 2],
  ]);
  const problems = lines
    .map((l) => ({ ...l, available: stock.get(l.slug) ?? 12 }))
    .filter((l) => l.qty > l.available);
  if (problems.length)
    return {
      status: "stock",
      problems: problems.map(({ slug, available }) => ({ slug, available })),
    };
  const window = fields.data.window;
  return {
    status: "ok",
    order: {
      id: crypto.randomUUID(),
      time: Date.now(),
      lines,
      window,
      total: amount(lines) + delivery(window).fee,
    },
  };
}
