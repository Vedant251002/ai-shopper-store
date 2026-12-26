// Draws a studio-style product illustration as SVG for a shape and colour.
// Used to create the files in public/products and for products added later
// in the admin area (served by /api/art).

function clamp(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0").slice(0, 6);
  return [parseInt(full.slice(0, 2), 16) || 0, parseInt(full.slice(2, 4), 16) || 0, parseInt(full.slice(4, 6), 16) || 0];
}

function toHex([r, g, b]: [number, number, number]) {
  return "#" + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, "0")).join("");
}

/** amount > 0 lightens toward white, < 0 darkens toward black. */
export function shade(hex: string, amount: number) {
  const [r, g, b] = parseHex(hex);
  const t = amount > 0 ? 255 : 0;
  const a = Math.abs(amount);
  return toHex([r + (t - r) * a, g + (t - g) * a, b + (t - b) * a]);
}

export function isValidHex(hex: string) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex);
}

function luminance(hex: string) {
  const [r, g, b] = parseHex(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

const CAP = "#2a3140";
const CAP_HI = "#4b5566";

function defs(color: string) {
  const lum = luminance(color);
  const light = lum > 0.7 || lum < 0.22;
  return `
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="70%">
      <stop offset="0%" stop-color="${shade(color, -0.55)}" stop-opacity="0.9"/>
      <stop offset="55%" stop-color="#0b1220"/>
      <stop offset="100%" stop-color="#070b14"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${light ? "#5eead4" : color}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${light ? "#5eead4" : color}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="body" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0%" stop-color="${shade(color, -0.45)}"/>
      <stop offset="22%" stop-color="${shade(color, -0.1)}"/>
      <stop offset="38%" stop-color="${shade(color, 0.28)}"/>
      <stop offset="55%" stop-color="${color}"/>
      <stop offset="100%" stop-color="${shade(color, -0.5)}"/>
    </linearGradient>
    <linearGradient id="cap" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0%" stop-color="#141922"/>
      <stop offset="35%" stop-color="${CAP_HI}"/>
      <stop offset="60%" stop-color="${CAP}"/>
      <stop offset="100%" stop-color="#0f131a"/>
    </linearGradient>
    <linearGradient id="steel" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0%" stop-color="#6b7684"/>
      <stop offset="40%" stop-color="#e5ebf1"/>
      <stop offset="100%" stop-color="#7d8896"/>
    </linearGradient>
    <linearGradient id="shine" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="#fff" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0.05"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <circle cx="300" cy="290" r="230" fill="url(#glow)"/>
  <ellipse cx="300" cy="538" rx="150" ry="16" fill="#000" opacity="0.55"/>`;
}

function logo(cx: number, cy: number, color: string, scale = 1) {
  const ink = luminance(color) > 0.6 ? shade(color, -0.55) : shade(color, 0.55);
  const s = scale;
  return `<g opacity="0.85" transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-26 12 L-8 -14 L2 -2 L10 -12 L28 12 Z" fill="none" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
    <text x="0" y="36" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="3" fill="${ink}" text-anchor="middle">TRAILHEAD</text>
  </g>`;
}

function shineStripe(x: number, y: number, h: number, w = 16) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="url(#shine)" opacity="0.7"/>`;
}

function bottleBody(left: number, right: number, top: number, bottom: number, neckW: number, color: string) {
  const cx = (left + right) / 2;
  const nl = cx - neckW / 2;
  const nr = cx + neckW / 2;
  const sh = top + 60;
  return `<path d="M${nl} ${top} L${nr} ${top} C${nr} ${top + 30} ${right} ${sh - 20} ${right} ${sh + 10} L${right} ${bottom - 36} Q${right} ${bottom} ${right - 36} ${bottom} L${left + 36} ${bottom} Q${left} ${bottom} ${left} ${bottom - 36} L${left} ${sh + 10} C${left} ${sh - 20} ${nl} ${top + 30} ${nl} ${top} Z" fill="url(#body)"/>
  ${shineStripe(left + (right - left) * 0.24, sh + 20, bottom - sh - 70)}
  ${logo(cx, (sh + bottom) / 2, color)}`;
}

function draw(shape: string, color: string): string {
  switch (shape) {
    case "slim":
      return `${bottleBody(250, 350, 150, 528, 80, color)}
      <rect x="258" y="70" width="84" height="84" rx="16" fill="url(#cap)"/>
      <rect x="258" y="140" width="84" height="12" fill="#0d1118" opacity="0.6"/>`;
    case "sport":
      return `${bottleBody(228, 372, 175, 528, 110, color)}
      <rect x="244" y="118" width="112" height="62" rx="14" fill="url(#cap)"/>
      <path d="M282 118 L282 92 Q300 74 318 92 L318 118 Z" fill="url(#cap)"/>
      <rect x="292" y="70" width="16" height="26" rx="6" fill="${CAP_HI}"/>
      <path d="M356 132 Q392 132 392 160 Q392 176 372 178" fill="none" stroke="${CAP}" stroke-width="10" stroke-linecap="round"/>`;
    case "wide":
      return `${bottleBody(205, 395, 175, 528, 150, color)}
      <rect x="222" y="108" width="156" height="72" rx="16" fill="url(#cap)"/>
      <path d="M248 112 Q248 52 300 52 Q352 52 352 112" fill="none" stroke="${CAP}" stroke-width="16" stroke-linecap="round"/>
      <path d="M248 112 Q248 52 300 52 Q352 52 352 112" fill="none" stroke="${CAP_HI}" stroke-width="4" stroke-linecap="round" opacity="0.6"/>`;
    case "tumbler":
      return `<path d="M210 176 L390 176 L366 516 Q364 528 352 528 L248 528 Q236 528 234 516 Z" fill="url(#body)"/>
      ${shineStripe(252, 200, 290, 14)}
      <path d="M388 230 Q450 236 448 330 Q446 410 378 414" fill="none" stroke="${shade(color, -0.3)}" stroke-width="26" stroke-linecap="round"/>
      <path d="M388 230 Q450 236 448 330 Q446 410 378 414" fill="none" stroke="${shade(color, 0.2)}" stroke-width="6" stroke-linecap="round" opacity="0.6"/>
      <rect x="200" y="150" width="200" height="34" rx="12" fill="url(#cap)"/>
      <rect x="318" y="40" width="16" height="120" rx="8" fill="${shade(color, 0.35)}" transform="rotate(10 326 150)"/>
      ${logo(300, 350, color)}`;
    case "mug":
      return `<rect x="226" y="170" width="148" height="358" rx="30" fill="url(#body)"/>
      ${shineStripe(252, 196, 300, 14)}
      <rect x="216" y="118" width="168" height="64" rx="18" fill="url(#cap)"/>
      <rect x="252" y="100" width="70" height="26" rx="10" fill="${CAP}"/>
      <circle cx="344" cy="134" r="10" fill="${CAP_HI}"/>
      ${logo(300, 360, color)}`;
    case "kids":
      return `${bottleBody(232, 368, 260, 528, 118, color)}
      <rect x="236" y="200" width="128" height="66" rx="18" fill="url(#cap)"/>
      <path d="M290 202 L290 130 Q290 116 304 118 L318 120" fill="none" stroke="#e2e8f0" stroke-width="14" stroke-linecap="round" opacity="0.9"/>
      <path d="M236 224 Q196 224 196 186 Q196 150 236 150 L262 150" fill="none" stroke="${shade(color, -0.2)}" stroke-width="14" stroke-linecap="round"/>
      <circle cx="262" cy="490" r="12" fill="${shade(color, 0.5)}" opacity="0.55"/>
      <circle cx="338" cy="498" r="8" fill="${shade(color, 0.5)}" opacity="0.45"/>
      <circle cx="300" cy="505" r="5" fill="${shade(color, 0.5)}" opacity="0.4"/>`;
    case "lid":
      return `<rect x="190" y="300" width="220" height="120" rx="28" fill="url(#cap)"/>
      <rect x="200" y="410" width="200" height="40" rx="10" fill="${shade(color, -0.2)}"/>
      ${Array.from({ length: 7 }, (_, i) => `<rect x="${212 + i * 27}" y="414" width="6" height="32" rx="3" fill="#000" opacity="0.25"/>`).join("")}
      <rect x="282" y="150" width="36" height="160" rx="16" fill="${color}"/>
      <rect x="290" y="160" width="8" height="140" rx="4" fill="#fff" opacity="0.35"/>
      <path d="M410 330 Q460 330 460 368 Q460 400 410 400" fill="none" stroke="${CAP}" stroke-width="14" stroke-linecap="round"/>`;
    case "straws":
      return [0, 1, 2, 3]
        .map((i) => `<rect x="${200 + i * 52}" y="120" width="18" height="380" rx="9" fill="url(#steel)" transform="rotate(${-14 + i * 9} ${209 + i * 52} 310)"/>
        <rect x="${200 + i * 52}" y="120" width="18" height="34" rx="9" fill="${["#5eead4", "#f0803c", "#a99bd8", "#f4c542"][i]}" transform="rotate(${-14 + i * 9} ${209 + i * 52} 310)"/>`)
        .join("") + `<rect x="150" y="470" width="300" height="46" rx="20" fill="${shade(color, -0.35)}" opacity="0.9"/>`;
    case "sleeve":
      return `${bottleBody(220, 380, 170, 528, 110, "#cbd5e1")}
      <rect x="238" y="110" width="124" height="66" rx="14" fill="url(#cap)"/>
      <rect x="212" y="270" width="176" height="262" rx="34" fill="url(#body)"/>
      ${Array.from({ length: 5 }, (_, i) => `<path d="M216 ${300 + i * 44} Q300 ${312 + i * 44} 384 ${300 + i * 44}" fill="none" stroke="#000" stroke-opacity="0.18" stroke-width="3"/>`).join("")}
      <path d="M212 290 Q120 200 180 90 Q230 30 300 60" fill="none" stroke="${shade(color, -0.25)}" stroke-width="14" stroke-linecap="round"/>`;
    case "kit":
      return `<rect x="170" y="140" width="22" height="330" rx="11" fill="url(#steel)" transform="rotate(-18 181 305)"/>
      <rect x="150" y="96" width="62" height="120" rx="24" fill="${color}" transform="rotate(-18 181 156)"/>
      ${Array.from({ length: 8 }, (_, i) => `<rect x="152" y="${104 + i * 13}" width="58" height="4" fill="#fff" opacity="0.25" transform="rotate(-18 181 156)"/>`).join("")}
      <rect x="280" y="120" width="12" height="360" rx="6" fill="url(#steel)"/>
      <rect x="276" y="110" width="20" height="70" rx="8" fill="${shade(color, -0.2)}"/>
      ${[0, 1, 2].map((i) => `<circle cx="${380 + (i % 2) * 50}" cy="${380 + i * 40}" r="26" fill="#f1f5f9"/><circle cx="${380 + (i % 2) * 50}" cy="${380 + i * 40}" r="18" fill="${shade(color, 0.3)}" opacity="0.6"/>`).join("")}`;
    case "handle":
      return `<path d="M300 110 C420 110 440 300 360 430 L240 430 C160 300 180 110 300 110 Z" fill="none" stroke="${color}" stroke-width="34" stroke-linejoin="round"/>
      ${Array.from({ length: 16 }, (_, i) => {
        const t = i / 15;
        const x = 240 + Math.sin(t * Math.PI) * 0 + (i % 2 ? 4 : -4);
        return `<circle cx="${x + t * 120}" cy="${430 - Math.sin(t * Math.PI) * 6}" r="4" fill="#000" opacity="0.2"/>`;
      }).join("")}
      <rect x="236" y="412" width="128" height="56" rx="16" fill="url(#cap)"/>
      <path d="M300 110 L300 60 Q300 36 324 36 Q350 36 350 62 L350 90" fill="none" stroke="url(#steel)" stroke-width="12" stroke-linecap="round"/>`;
    case "bottle":
    default:
      return `${bottleBody(222, 378, 170, 528, 116, color)}
      <rect x="240" y="104" width="120" height="72" rx="14" fill="url(#cap)"/>
      <rect x="240" y="164" width="120" height="10" fill="#0d1118" opacity="0.6"/>
      <path d="M268 108 Q268 58 300 58 Q332 58 332 108" fill="none" stroke="${CAP}" stroke-width="14" stroke-linecap="round"/>`;
  }
}

export function renderProductSvg(shape: string, color: string): string {
  const c = isValidHex(color) ? color : "#5eead4";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${defs(c)}${draw(shape, c)}</svg>`;
}

export const SHAPES = ["bottle", "slim", "sport", "wide", "tumbler", "mug", "kids", "lid", "straws", "sleeve", "kit", "handle"] as const;
