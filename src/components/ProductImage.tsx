/* eslint-disable @next/next/no-img-element */
// Product art is SVG served from /public, so a plain <img> is the simplest choice.
export function ProductImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return <img src={src} alt={alt} loading="lazy" className={`aspect-square w-full object-cover ${className}`} />;
}
