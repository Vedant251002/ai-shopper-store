import { renderProductSvg, SHAPES } from "@/lib/art";
import { isValidHex } from "@/lib/art";

// Product illustrations for items added in the admin area. Drawn on request
// (nothing is written to disk), and cached by the browser and CDN.
export function GET(req: Request) {
  const url = new URL(req.url);
  const style = url.searchParams.get("shape") ?? "";
  const shape = (SHAPES as readonly string[]).includes(style) ? style : "giftbox";
  const raw = url.searchParams.get("color") ?? "";
  const color = isValidHex(raw) ? raw : "#5eead4";
  return new Response(renderProductSvg(shape, color), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400, s-maxage=86400", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" },
  });
}
