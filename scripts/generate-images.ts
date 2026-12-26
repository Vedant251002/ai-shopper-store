// Writes one SVG illustration per product colour into public/products.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { renderProductSvg } from "../src/lib/art";
import { CATALOG, imagePath } from "../src/lib/catalog-data";

const outDir = path.join(__dirname, "..", "public", "products");
mkdirSync(outDir, { recursive: true });
let n = 0;
for (const p of CATALOG) {
  for (const c of p.colors) {
    writeFileSync(path.join(__dirname, "..", "public", imagePath(p.slug, c.name)), renderProductSvg(p.shape, c.hex));
    n++;
  }
}
console.log(`Wrote ${n} images to ${outDir}`);
