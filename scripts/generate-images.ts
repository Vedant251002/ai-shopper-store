// Writes one SVG illustration per product colour into public/products.
// Run with `npm run images` after changing the catalog. Never runs on the server.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { renderProductSvg } from "../src/lib/art";
import { CATALOG, imagePath } from "../src/lib/catalog-data";

const outDir = path.join(__dirname, "..", "public", "products");
mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) if (f.endsWith(".svg")) rmSync(path.join(outDir, f));
let n = 0;
for (const p of CATALOG) {
  for (const c of p.colors) {
    writeFileSync(path.join(__dirname, "..", "public", imagePath(p.slug, c.name)), renderProductSvg(p.art, c.hex));
    n++;
  }
}
console.log(`Wrote ${n} images for ${CATALOG.length} products to ${outDir}`);
