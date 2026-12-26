"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { isValidHex } from "@/lib/art";
import { STATUSES, updateOrderStatus, type OrderStatus } from "@/lib/orders";

export async function changeOrderStatus(formData: FormData) {
  const id = Number(formData.get("orderId"));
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
  size: z.string().trim().min(1).max(20),
  capacityMl: z.number().int().positive().max(5000).nullable(),
  color: z.string().trim().min(1).max(40),
  colorHex: z.string().refine(isValidHex, "Colour must be a hex value like #34d399"),
  priceCents: z.number().int().min(50).max(100000),
  stock: z.number().int().min(0).max(100000),
});

const productSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(80),
  shortName: z.string().trim().min(2).max(30),
  category: z.enum(["bottles", "tumblers", "kids", "accessories"]),
  tagline: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(2000),
  coldHours: z.number().int().min(0).max(100),
  hotHours: z.number().int().min(0).max(100),
  weightG: z.number().int().min(0).max(5000),
  material: z.string().trim().min(2).max(120),
  dishwasherSafe: z.boolean(),
  bpaFree: z.boolean(),
  leakProof: z.boolean(),
  featured: z.boolean(),
  active: z.boolean(),
  useCases: z.array(z.enum(["hiking", "gym", "office", "kids", "coffee", "travel", "cycling", "gift"])).max(8),
  ageRange: z.string().trim().max(30).nullable(),
  shape: z.string().max(20),
  variants: z.array(variantSchema).min(1, "Add at least one variant.").max(40),
});
export type ProductInput = z.infer<typeof productSchema>;

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function saveProduct(input: unknown): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(" → ")}: ${i.message}` };
  }
  const { variants, id, ...data } = parsed.data;
  const fields = { ...data, useCases: data.useCases.join(","), ageRange: data.ageRange || null };
  const image = (color: string) => `/api/art?shape=${encodeURIComponent(data.shape)}&color=${encodeURIComponent(color)}`;

  try {
    const productId = await prisma.$transaction(async (tx) => {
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
        const sku = `TH-${pid}-${slugify(v.size)}-${slugify(v.color)}`.toUpperCase().slice(0, 60);
        const prev = v.id ? existing.find((e) => e.id === v.id) : undefined;
        if (prev) {
          if (prev.stock !== v.stock) await tx.stockAdjustment.create({ data: { variantId: prev.id, delta: v.stock - prev.stock, reason: "Edited in product form" } });
          await tx.variant.update({ where: { id: prev.id }, data: { size: v.size, capacityMl: v.capacityMl, color: v.color, colorHex: v.colorHex, priceCents: v.priceCents, stock: v.stock, image: prev.colorHex === v.colorHex ? prev.image : image(v.colorHex) } });
        } else {
          const taken = await tx.variant.findUnique({ where: { sku } });
          await tx.variant.create({ data: { productId: pid, sku: taken ? `${sku}-${Date.now().toString(36).toUpperCase()}` : sku, size: v.size, capacityMl: v.capacityMl, color: v.color, colorHex: v.colorHex, priceCents: v.priceCents, stock: v.stock, image: image(v.colorHex) } });
        }
      }
      return pid;
    });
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
  const delta = Math.trunc(Number(formData.get("delta")));
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 120) || (delta > 0 ? "Stock received" : "Stock correction");
  if (!Number.isFinite(delta) || delta === 0) redirect(`/admin/products/${productId}?error=${encodeURIComponent("Enter a number other than zero.")}`);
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
