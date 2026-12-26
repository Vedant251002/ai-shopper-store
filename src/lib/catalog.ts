import { prisma } from "./db";
import type { CatalogProduct } from "./shopper/engine";

const include = { variants: { orderBy: [{ capacityMl: "asc" as const }, { id: "asc" as const }] } };

export function toCatalogProduct(p: Awaited<ReturnType<typeof fetchProducts>>[number]): CatalogProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortName: p.shortName,
    category: p.category,
    tagline: p.tagline,
    coldHours: p.coldHours,
    hotHours: p.hotHours,
    weightG: p.weightG,
    material: p.material,
    dishwasherSafe: p.dishwasherSafe,
    bpaFree: p.bpaFree,
    leakProof: p.leakProof,
    useCases: p.useCases.split(",").map((s) => s.trim()).filter(Boolean),
    ageRange: p.ageRange,
    rating: p.rating,
    reviewCount: p.reviewCount,
    variants: p.variants.map((v) => ({
      id: v.id,
      size: v.size,
      capacityMl: v.capacityMl,
      color: v.color,
      colorHex: v.colorHex,
      priceCents: v.priceCents,
      stock: v.stock,
      image: v.image,
    })),
  };
}

function fetchProducts() {
  return prisma.product.findMany({ where: { active: true }, include, orderBy: { id: "asc" } });
}

export async function loadCatalog(): Promise<CatalogProduct[]> {
  return (await fetchProducts()).map(toCatalogProduct);
}
