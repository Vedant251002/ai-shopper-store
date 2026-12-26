import { parseSpecs, splitTags } from "./catalog-config";
import { prisma } from "./db";
import type { CatalogProduct } from "./shopper/engine";

const include = { variants: { orderBy: [{ sizeValue: "asc" as const }, { id: "asc" as const }] } };

type ProductRow = Awaited<ReturnType<typeof fetchProducts>>[number];

export function toCatalogProduct(p: ProductRow): CatalogProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortName: p.shortName,
    category: p.category,
    kind: p.kind,
    tagline: p.tagline,
    specs: parseSpecs(p.specs),
    tags: splitTags(p.tags),
    ageRange: p.ageRange,
    sizeType: p.sizeType,
    rating: p.rating,
    reviewCount: p.reviewCount,
    variants: p.variants.map((v) => ({
      id: v.id,
      size: v.size,
      sizeValue: v.sizeValue,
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
