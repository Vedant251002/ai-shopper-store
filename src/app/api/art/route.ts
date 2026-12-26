import { renderProductSvg, SHAPES } from "@/lib/art";

// Product illustrations for items added in the admin area.
export function GET(req: Request) {
  const url = new URL(req.url);
  const shape = (SHAPES as readonly string[]).includes(url.searchParams.get("shape") ?? "") ? url.searchParams.get("shape")! : "bottle";
  const color = url.searchParams.get("color") ?? "#5eead4";
  return new Response(renderProductSvg(shape, color), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" },
  });
}
