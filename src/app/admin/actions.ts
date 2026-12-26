"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isValidHex } from "@/lib/art";
import { ART_STYLES, CATEGORY_KEYS, SIZE_TYPES, SPECS } from "@/lib/catalog-config";
import { prisma } from "@/lib/db";
import { DEMO_REFUSAL, isDemoMode } from "@/lib/demo";
import { STATUSES, updateOrderStatus, type OrderStatus } from "@/lib/orders";

// Every owner-area write checks demo mode first, on the server, so the public
// demo can't be changed even by a hand-made request.

export async function changeOrderStatus(formData: FormData) {
  const id = Number(formData.get("orderId"));
  if (isDemoMode()) redirect(`/admin/orders/${id}?error=${encodeURIComponent(DEMO_REFUSAL)}`);
  const status = String(formData.get("status")) as OrderStatus;
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  if (!STATUSES.includes(status)) return;
  let error = "";
  try {
    await updateOrderStatus(id, status, note || undefined);
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not update the order.";
  }
  revalidatePath("/admin");
  redirect(`/admin/orders/${id}${error ? `?error=${encodeURIComponent(error)}` : "?saved=1"}`);
}

const variantSchema = z.object({
  id: z.number().int().positive().optional(),
  size: z.string().trim().min(1).max(30),
  sizeValue: z.number().min(0).max(100000).nullable(),
  color: z.string().trim().max(40),
  colorHex: z.string().refine(isValidHex, "Colour must be a hex value like #34d399"),
  priceCents: z.number().int().min(50).max(1000000),
  stock: z.number().int().min(0).max(100000),
});

const specValue = z.union([z.string().trim().max(120), z.number().min(0).max(100000), z.boolean()]);

const productSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(80),
  shortName: z.string().trim().min(2).max(30),
  category: z.enum(CATEGORY_KEYS),
  kind: z.string().trim().max(30).regex(/^[a-z0-9-]*$/, "Kind uses lower-case letters and dashes, e.g. running-shoes"),
  tagline: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(2000),
  specs: z.record(z.string().refine((k) => k in SPECS, "Unknown specification"), specValue).refine((o) => Object.keys(o).length <= 20),
  tags: z.array(z.string().trim().min(1).max(20)).max(16),
  ageRange: z.string().trim().max(30).nullable(),
  sizeType: z.enum(SIZE_TYPES),
  art: z.enum(ART_STYLES),
  featured: z.boolean(),
  active: z.boolean(),
  variants: z.array(variantSchema).min(1, "Add at least one variant.").max(60),
});
export type ProductInput = z.infer<typeof productSchema>;

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function saveProduct(input: unknown): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  if (isDemoMode()) return { ok: false, error: DEMO_REFUSAL };
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(" → ")}: ${i.message}` };
  }
  const { variants, id, specs, tags, ...data } = parsed.data;
  const cleanSpecs = Object.fromEntries(Object.entries(specs).filter(([, v]) => v !== ""));
  const fields = { ...data, specs: JSON.stringify(cleanSpecs), tags: tags.map((t) => t.toLowerCase()).join(","), ageRange: data.ageRange || null };
  const image = (color: string) => `/api/art?shape=${encodeURIComponent(data.art)}&color=${encodeURIComponent(color)}`;

  try {
    const productId = await prisma.$transaction(
      async (tx) => {
        let pid = id;
        if (pid) {
          await tx.product.update({ where: { id: pid }, data: fields });
        } else {
          let slug = slugify(data.name);
          if (await tx.product.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
          pid = (await tx.product.create({ data: { ...fields, slug, rating: 0, reviewCount: 0 } })).id;
        }
        const existing = await tx.variant.findMany({ where: { productId: pid } });
        const keep = new Set(variants.filter((v) => v.id).map((v) => v.id));
        for (const old of existing) {
          if (keep.has(old.id)) continue;
          const used = await tx.orderItem.count({ where: { variantId: old.id } });
          // Variants that were ordered stay for order history; they are just emptied.
          if (used) await tx.variant.update({ where: { id: old.id }, data: { stock: 0 } });
          else await tx.variant.delete({ where: { id: old.id } });
        }
        for (const v of variants) {
          const sku = `FW-${pid}-${slugify(v.size)}-${slugify(v.color) || "std"}`.toUpperCase().slice(0, 60);
          const prev = v.id ? existing.find((e) => e.id === v.id) : undefined;
          const values = { size: v.size, sizeValue: v.sizeValue, color: v.color, colorHex: v.colorHex, priceCents: v.priceCents, stock: v.stock };
          if (prev) {
            if (prev.stock !== v.stock) await tx.stockAdjustment.create({ data: { variantId: prev.id, delta: v.stock - prev.stock, reason: "Edited in product form" } });
            await tx.variant.update({ where: { id: prev.id }, data: { ...values, image: prev.colorHex === v.colorHex ? prev.image : image(v.colorHex) } });
          } else {
            const taken = await tx.variant.findUnique({ where: { sku } });
            await tx.variant.create({ data: { ...values, productId: pid, sku: taken ? `${sku}-${Date.now().toString(36).toUpperCase()}` : sku, image: image(v.colorHex) } });
          }
        }
        return pid;
      },
      { timeout: 20000 },
    );
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    return { ok: true, id: productId };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Could not save the product. Please check the details and try again." };
  }
}

export async function adjustStock(formData: FormData) {
  const variantId = Number(formData.get("variantId"));
  const productId = Number(formData.get("productId"));
  if (isDemoMode()) redirect(`/admin/products/${productId}?error=${encodeURIComponent(DEMO_REFUSAL)}`);
  const delta = Math.trunc(Number(formData.get("delta")));
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 120) || (delta > 0 ? "Stock received" : "Stock correction");
  if (!Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 100000) redirect(`/admin/products/${productId}?error=${encodeURIComponent("Enter a number other than zero.")}`);
  const v = await prisma.variant.findUnique({ where: { id: variantId } });
  if (!v) redirect(`/admin/products/${productId}`);
  const applied = Math.max(-v.stock, delta);
  await prisma.$transaction([
    prisma.variant.update({ where: { id: variantId }, data: { stock: { increment: applied } } }),
    prisma.stockAdjustment.create({ data: { variantId, delta: applied, reason } }),
  ]);
  revalidatePath("/admin");
  redirect(`/admin/products/${productId}?saved=1`);
}
