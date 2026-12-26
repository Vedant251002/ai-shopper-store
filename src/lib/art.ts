// Draws a studio-style product illustration as SVG for an illustration style
// and colour. Used to create the files in public/products and for products
// added later in the admin area (served by /api/art). No brand marks.
import { ART_STYLES } from "./catalog-config";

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
const B = "url(#body)";
const C = "url(#cap)";
const S = "url(#steel)";
const G = "url(#glass)";
const SCREEN = "url(#screen)";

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
      <stop offset="0%" stop-color="${light ? "#5eead4" : color}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${light ? "#5eead4" : color}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="body" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0%" stop-color="${shade(color, -0.45)}"/>
      <stop offset="22%" stop-color="${shade(color, -0.1)}"/>
      <stop offset="38%" stop-color="${shade(color, 0.25)}"/>
      <stop offset="55%" stop-color="${color}"/>
      <stop offset="100%" stop-color="${shade(color, -0.5)}"/>
    </linearGradient>
    <linearGradient id="bodyV" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="${shade(color, 0.22)}"/>
      <stop offset="60%" stop-color="${color}"/>
      <stop offset="100%" stop-color="${shade(color, -0.45)}"/>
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
    <linearGradient id="glass" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0%" stop-color="#cfe8f3" stop-opacity="0.18"/>
      <stop offset="35%" stop-color="#ffffff" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#cfe8f3" stop-opacity="0.12"/>
    </linearGradient>
    <linearGradient id="screen" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#0e7490"/>
      <stop offset="50%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="${shade(color, -0.3)}"/>
    </linearGradient>
    <linearGradient id="shine" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="#fff" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0.04"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <circle cx="300" cy="290" r="230" fill="url(#glow)"/>
  <ellipse cx="300" cy="540" rx="170" ry="16" fill="#000" opacity="0.55"/>`;
}

/** A small, neutral leaf emblem (not a brand logo). */
function emblem(cx: number, cy: number, color: string, scale = 1) {
  const ink = luminance(color) > 0.6 ? shade(color, -0.55) : shade(color, 0.55);
  return `<g opacity="0.7" transform="translate(${cx} ${cy}) scale(${scale})"><path d="M0 14 C-14 4 -10 -12 0 -16 C10 -12 14 4 0 14 Z M0 14 L0 -10" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}

function shine(x: number, y: number, h: number, w = 16, r = 0) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="url(#shine)" opacity="0.6"${r ? ` transform="rotate(${r} ${x} ${y})"` : ""}/>`;
}

function stitch(d: string, color: string) {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="6 5" opacity="0.55"/>`;
}

function bottleBody(left: number, right: number, top: number, bottom: number, neckW: number, color: string) {
  const cx = (left + right) / 2;
  const nl = cx - neckW / 2;
  const nr = cx + neckW / 2;
  const sh = top + 60;
  return `<path d="M${nl} ${top} L${nr} ${top} C${nr} ${top + 30} ${right} ${sh - 20} ${right} ${sh + 10} L${right} ${bottom - 36} Q${right} ${bottom} ${right - 36} ${bottom} L${left + 36} ${bottom} Q${left} ${bottom} ${left} ${bottom - 36} L${left} ${sh + 10} C${left} ${sh - 20} ${nl} ${top + 30} ${nl} ${top} Z" fill="${B}"/>
  ${shine(left + (right - left) * 0.24, sh + 20, bottom - sh - 70)}
  ${emblem(cx, (sh + bottom) / 2, color, 1.4)}`;
}

function wheel(cx: number, cy: number, r: number, hub = "#cbd5e1") {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#111827"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="#1f2937"/><circle cx="${cx}" cy="${cy}" r="${r * 0.28}" fill="${hub}"/>`;
}

type Draw = (c: string) => string;

const DRAW: Record<string, Draw> = {
  // ---------------------------------------------------------------- clothing
  tee: (c) => `<path d="M188 150 L252 124 Q300 156 348 124 L412 150 L474 232 L418 264 L398 240 L398 500 Q398 514 384 514 L216 514 Q202 514 202 500 L202 240 L182 264 L126 232 Z" fill="${B}"/>
    <path d="M252 124 Q300 176 348 124 Q300 150 252 124 Z" fill="${shade(c, -0.35)}"/>
    ${stitch("M206 492 L394 492", shade(c, -0.4))}${shine(236, 180, 270)}`,
  hoodie: (c) => `<path d="M206 168 Q300 118 394 168 L462 214 L488 474 L444 486 L418 290 L408 512 L192 512 L182 290 L156 486 L112 474 L138 214 Z" fill="${B}"/>
    <path d="M236 176 Q240 92 300 88 Q360 92 364 176 Q300 214 236 176 Z" fill="${shade(c, -0.3)}"/>
    <path d="M256 170 Q300 196 344 170 Q300 128 256 170 Z" fill="${shade(c, -0.6)}"/>
    <path d="M286 196 L282 270 M314 196 L318 270" stroke="${shade(c, 0.5)}" stroke-width="5" stroke-linecap="round"/>
    <path d="M232 380 L368 380 L384 456 L216 456 Z" fill="${shade(c, -0.18)}"/>${shine(232, 220, 140)}`,
  jeans: (c) => `<path d="M216 118 L384 118 L398 520 L320 520 L300 248 L280 520 L202 520 Z" fill="${B}"/>
    <rect x="214" y="110" width="172" height="32" rx="4" fill="${shade(c, -0.25)}"/>
    ${[232, 290, 352].map((x) => `<rect x="${x}" y="108" width="12" height="38" rx="3" fill="${shade(c, -0.45)}"/>`).join("")}
    <circle cx="300" cy="126" r="7" fill="#d4a74a"/>
    <path d="M226 150 Q250 196 290 196 M374 150 Q350 196 310 196" fill="none" stroke="${shade(c, 0.35)}" stroke-width="3" opacity="0.7"/>
    ${stitch("M300 142 L300 248", "#d4a74a")}${stitch("M210 480 L282 480 M318 480 L390 480", "#d4a74a")}${shine(232, 210, 260, 12)}`,
  jacket: (c) => `<path d="M206 164 Q300 120 394 164 L458 214 L484 470 L440 482 L416 292 L412 514 L188 514 L184 292 L160 482 L116 470 L142 214 Z" fill="${B}"/>
    <path d="M244 170 Q246 96 300 92 Q354 96 356 170 L330 160 Q300 132 270 160 Z" fill="${shade(c, -0.25)}"/>
    <path d="M300 150 L300 514" stroke="${shade(c, -0.5)}" stroke-width="6"/><path d="M300 150 L300 514" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="4 4"/>
    <rect x="224" y="330" width="56" height="8" rx="4" fill="${shade(c, -0.45)}"/><rect x="320" y="330" width="56" height="8" rx="4" fill="${shade(c, -0.45)}"/>
    ${shine(226, 210, 170)}`,
  dress: (c) => `<path d="M262 118 L338 118 L350 206 Q336 232 344 252 L446 506 Q300 540 154 506 L256 252 Q264 232 250 206 Z" fill="${B}"/>
    <path d="M262 118 L276 96 M338 118 L324 96" stroke="${shade(c, -0.3)}" stroke-width="6" stroke-linecap="round"/>
    <path d="M250 206 Q300 226 350 206 L344 252 Q300 268 256 252 Z" fill="${shade(c, -0.25)}"/>
    <path d="M330 250 Q352 300 336 330" fill="none" stroke="${shade(c, -0.35)}" stroke-width="5" stroke-linecap="round"/>
    <path d="M300 270 L300 520 M260 300 L210 500 M340 300 L390 500" stroke="${shade(c, -0.3)}" stroke-width="2" opacity="0.5"/>`,
  sweater: (c) => `<path d="M200 160 L256 134 Q300 160 344 134 L400 160 L462 220 L488 470 L444 482 L414 290 L408 510 L192 510 L186 290 L156 482 L112 470 L138 220 Z" fill="${B}"/>
    <path d="M256 134 Q300 178 344 134 Q300 152 256 134 Z" fill="${shade(c, -0.35)}"/>
    ${Array.from({ length: 10 }, (_, i) => `<path d="M${196 + i * 22} 480 L${196 + i * 22} 508" stroke="${shade(c, -0.3)}" stroke-width="3"/>`).join("")}
    <path d="M200 474 L400 474" stroke="${shade(c, -0.3)}" stroke-width="3"/>
    ${Array.from({ length: 5 }, (_, i) => `<path d="M${214 + i * 38} 260 q8 12 16 0 q8 12 16 0" fill="none" stroke="${shade(c, 0.3)}" stroke-width="3" opacity="0.6"/>`).join("")}`,
  shirt: (c) => `<path d="M200 160 L256 132 L300 170 L344 132 L400 160 L462 220 L488 470 L444 482 L414 290 L408 512 L192 512 L186 290 L156 482 L112 470 L138 220 Z" fill="${B}"/>
    <path d="M256 132 L300 170 L276 194 Z M344 132 L300 170 L324 194 Z" fill="${shade(c, 0.35)}"/>
    <path d="M300 170 L300 512" stroke="${shade(c, -0.25)}" stroke-width="3"/>
    ${[210, 260, 310, 360, 410, 460].map((y) => `<circle cx="300" cy="${y}" r="5" fill="${shade(c, -0.4)}"/>`).join("")}
    <rect x="320" y="220" width="54" height="50" rx="6" fill="none" stroke="${shade(c, -0.3)}" stroke-width="3"/>`,
  runshoe: (c) => `<path d="M118 424 Q112 352 176 334 L262 296 Q300 256 344 278 L428 330 Q494 348 498 404 L498 424 Z" fill="${B}"/>
    <path d="M108 420 L506 420 Q518 456 482 466 L136 466 Q100 460 108 420 Z" fill="#e2e8f0"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${140 + i * 28}" y="452" width="16" height="10" rx="3" fill="#94a3b8"/>`).join("")}
    <path d="M190 400 Q300 360 470 392" fill="none" stroke="${shade(c, 0.45)}" stroke-width="10" stroke-linecap="round" opacity="0.8"/>
    ${[0, 1, 2, 3].map((i) => `<path d="M${266 + i * 22} ${300 + i * 6} L${300 + i * 22} ${322 + i * 6}" stroke="#f1f5f9" stroke-width="6" stroke-linecap="round"/>`).join("")}
    <rect x="118" y="334" width="30" height="60" rx="10" fill="${shade(c, -0.4)}"/>`,
  sneaker: (c) => `<path d="M118 420 Q114 366 170 352 L250 330 Q296 302 344 318 L430 358 Q492 372 496 410 L496 420 Z" fill="${B}"/>
    <path d="M104 416 L508 416 L508 452 Q508 466 494 466 L118 466 Q104 466 104 452 Z" fill="#f8fafc"/>
    <path d="M104 440 L508 440" stroke="#cbd5e1" stroke-width="3"/>
    ${[0, 1, 2, 3].map((i) => `<circle cx="${262 + i * 24}" cy="${334 + i * 8}" r="5" fill="${shade(c, -0.5)}"/>`).join("")}
    <path d="M196 392 L300 392" stroke="${shade(c, -0.3)}" stroke-width="3" opacity="0.6"/>`,
  boot: (c) => `<path d="M176 168 L308 168 L316 318 Q440 330 480 384 L486 426 L168 426 Z" fill="${B}"/>
    <path d="M160 422 L494 422 L494 448 Q494 466 476 466 L176 466 Q160 466 160 448 Z" fill="#1f2937"/>
    ${Array.from({ length: 10 }, (_, i) => `<rect x="${178 + i * 30}" y="458" width="18" height="12" rx="3" fill="#111827"/>`).join("")}
    <rect x="172" y="168" width="140" height="26" rx="8" fill="${shade(c, -0.35)}"/>
    ${[0, 1, 2, 3, 4].map((i) => `<circle cx="300" cy="${220 + i * 22}" r="5" fill="#cbd5e1"/><path d="M300 ${220 + i * 22} L268 ${230 + i * 22}" stroke="#e2e8f0" stroke-width="4"/>`).join("")}
    ${stitch("M182 404 L478 404", shade(c, 0.5))}`,
  socks: (c) => [0, 1].map((i) => `<g transform="translate(${i * 120 - 60} ${i * 10})"><path d="M230 110 L320 110 L320 360 Q320 380 340 392 L400 420 Q440 440 420 480 Q404 506 366 496 L262 456 Q230 444 230 408 Z" fill="${i ? B : `url(#bodyV)`}"/>
    <rect x="230" y="110" width="90" height="40" fill="${shade(c, -0.3)}"/>
    ${[0, 1, 2].map((k) => `<path d="M230 ${124 + k * 10} L320 ${124 + k * 10}" stroke="${shade(c, 0.3)}" stroke-width="2"/>`).join("")}
    <path d="M366 496 Q404 506 420 480 Q440 440 400 420 L380 412 Q396 460 366 496 Z" fill="${shade(c, 0.35)}"/></g>`).join(""),
  leggings: (c) => `<path d="M224 112 L376 112 L388 518 L322 518 L300 224 L278 518 L212 518 Z" fill="${B}"/>
    <rect x="222" y="108" width="156" height="34" rx="6" fill="${shade(c, -0.3)}"/>
    <path d="M300 142 L300 224" stroke="${shade(c, -0.4)}" stroke-width="3"/>
    <path d="M228 200 L262 210 L260 290 L234 284 Z" fill="${shade(c, -0.18)}"/>${shine(236, 160, 300, 12)}`,

  // ---------------------------------------------------------------- electronics
  headphones: (c) => `<path d="M182 330 Q176 116 300 116 Q424 116 418 330" fill="none" stroke="${shade(c, -0.35)}" stroke-width="30" stroke-linecap="round"/>
    <path d="M182 330 Q176 116 300 116 Q424 116 418 330" fill="none" stroke="${shade(c, 0.25)}" stroke-width="6" stroke-linecap="round" opacity="0.5"/>
    <rect x="128" y="296" width="96" height="170" rx="44" fill="${B}"/><rect x="376" y="296" width="96" height="170" rx="44" fill="${B}"/>
    <rect x="206" y="312" width="34" height="138" rx="16" fill="#1f2937"/><rect x="360" y="312" width="34" height="138" rx="16" fill="#1f2937"/>
    ${emblem(176, 380, c, 1.2)}${emblem(424, 380, c, 1.2)}`,
  headset: (c) => `${DRAW.headphones(c)}
    <path d="M160 440 Q170 520 270 500" fill="none" stroke="${shade(c, -0.3)}" stroke-width="12" stroke-linecap="round"/>
    <circle cx="276" cy="498" r="16" fill="${C}"/><circle cx="176" cy="380" r="16" fill="#22d3ee" opacity="0.7"/><circle cx="424" cy="380" r="16" fill="#22d3ee" opacity="0.7"/>`,
  earbuds: (c) => `<rect x="190" y="300" width="220" height="190" rx="90" fill="${B}"/>
    <path d="M190 360 L410 360" stroke="${shade(c, -0.45)}" stroke-width="4"/>
    <circle cx="300" cy="420" r="6" fill="#34d399"/>
    ${[0, 1].map((i) => `<g transform="translate(${i ? 330 : 210} ${i ? 150 : 170}) rotate(${i ? 18 : -18})"><ellipse cx="30" cy="40" rx="38" ry="44" fill="${B}"/><circle cx="30" cy="34" r="16" fill="#1f2937"/><rect x="18" y="70" width="24" height="76" rx="12" fill="${B}"/></g>`).join("")}
    ${shine(214, 320, 120, 12)}`,
  laptop: (c) => `<rect x="146" y="146" width="308" height="214" rx="14" fill="${B}"/>
    <rect x="160" y="160" width="280" height="186" rx="6" fill="${SCREEN}"/>
    <path d="M190 300 Q260 220 330 260 T420 210" fill="none" stroke="#5eead4" stroke-width="4" opacity="0.7"/>
    <rect x="186" y="186" width="90" height="10" rx="5" fill="#e2e8f0" opacity="0.6"/><rect x="186" y="204" width="60" height="8" rx="4" fill="#e2e8f0" opacity="0.35"/>
    <path d="M110 372 L490 372 L466 420 Q462 428 450 428 L150 428 Q138 428 134 420 Z" fill="${B}"/>
    <rect x="262" y="372" width="76" height="10" rx="5" fill="${shade(c, -0.4)}"/>
    ${Array.from({ length: 3 }, (_, r) => `<rect x="${170 + r * 6}" y="${386 + r * 12}" width="${260 - r * 12}" height="6" rx="3" fill="${shade(c, -0.3)}" opacity="0.6"/>`).join("")}`,
  tablet: () => `<rect x="196" y="104" width="208" height="352" rx="26" fill="${B}" transform="rotate(-8 300 280)"/>
    <rect x="212" y="122" width="176" height="316" rx="14" fill="${SCREEN}" transform="rotate(-8 300 280)"/>
    <g transform="rotate(-8 300 280)" opacity="0.8">${[0, 1, 2, 3].map((r) => [0, 1, 2].map((k) => `<rect x="${230 + k * 52}" y="${150 + r * 60}" width="36" height="36" rx="9" fill="${["#5eead4", "#a78bfa", "#fbbf24", "#f472b6"][(r + k) % 4]}" opacity="0.7"/>`).join("")).join("")}</g>
    <rect x="410" y="170" width="12" height="230" rx="6" fill="${S}" transform="rotate(14 416 285)"/>`,
  watch: (c) => `<rect x="256" y="80" width="88" height="440" rx="34" fill="${B}"/>
    ${[0, 1, 2, 3, 4].map((i) => `<circle cx="300" cy="${420 + i * 18}" r="4" fill="${shade(c, -0.4)}"/>`).join("")}
    <rect x="214" y="200" width="172" height="196" rx="48" fill="${C}"/>
    <rect x="228" y="214" width="144" height="168" rx="38" fill="#020617"/>
    <circle cx="300" cy="298" r="56" fill="none" stroke="#22d3ee" stroke-width="9" stroke-dasharray="250 400" stroke-linecap="round" transform="rotate(-90 300 298)"/>
    <circle cx="300" cy="298" r="40" fill="none" stroke="#34d399" stroke-width="8" stroke-dasharray="160 400" stroke-linecap="round" transform="rotate(-90 300 298)"/>
    <text x="300" y="306" font-family="Helvetica, Arial" font-size="22" font-weight="700" fill="#f8fafc" text-anchor="middle">10:09</text>
    <rect x="384" y="270" width="12" height="40" rx="5" fill="${S}"/>`,
  band: (c) => `<path d="M220 170 Q300 120 380 170 L380 430 Q300 480 220 430 Z" fill="none" stroke="${shade(c, -0.1)}" stroke-width="44"/>
    <path d="M220 170 Q300 120 380 170" fill="none" stroke="${shade(c, 0.3)}" stroke-width="8" opacity="0.5"/>
    <rect x="252" y="216" width="96" height="168" rx="40" fill="${C}"/>
    <rect x="262" y="228" width="76" height="144" rx="32" fill="#020617"/>
    <text x="300" y="296" font-family="Helvetica, Arial" font-size="26" font-weight="700" fill="#5eead4" text-anchor="middle">8,412</text>
    <text x="300" y="322" font-family="Helvetica, Arial" font-size="13" fill="#94a3b8" text-anchor="middle">steps</text>
    <path d="M276 344 l10 0 l6 -10 l8 20 l6 -10 l18 0" fill="none" stroke="#f472b6" stroke-width="3"/>`,
  speaker: (c) => `<rect x="206" y="150" width="188" height="350" rx="80" fill="${B}"/>
    <ellipse cx="300" cy="178" rx="70" ry="22" fill="${shade(c, 0.25)}" opacity="0.6"/>
    ${Array.from({ length: 9 }, (_, r) => Array.from({ length: 7 }, (_, k) => `<circle cx="${234 + k * 22}" cy="${220 + r * 26}" r="5" fill="${shade(c, -0.5)}" opacity="0.8"/>`).join("")).join("")}
    <rect x="270" y="456" width="60" height="16" rx="8" fill="${C}"/>${shine(226, 210, 240, 12)}`,
  powerbank: (c) => `<rect x="204" y="140" width="192" height="340" rx="36" fill="${B}"/>
    <rect x="270" y="150" width="60" height="12" rx="6" fill="#0f172a"/>
    ${[0, 1, 2, 3].map((i) => `<circle cx="${258 + i * 28}" cy="420" r="7" fill="${i < 3 ? "#34d399" : "#334155"}"/>`).join("")}
    <path d="M300 240 L274 304 L298 304 L284 360 L330 286 L304 286 L318 240 Z" fill="${shade(c, 0.5)}" opacity="0.85"/>${shine(222, 170, 220, 12)}`,
  mouse: (c) => `<path d="M300 130 C390 130 412 230 412 330 C412 450 360 500 300 500 C240 500 188 450 188 330 C188 230 210 130 300 130 Z" fill="${B}"/>
    <path d="M300 130 L300 280 M188 280 Q300 300 412 280" fill="none" stroke="${shade(c, -0.45)}" stroke-width="4"/>
    <rect x="290" y="176" width="20" height="56" rx="10" fill="${C}"/>
    <path d="M220 360 Q300 400 380 360" fill="none" stroke="#22d3ee" stroke-width="4" opacity="0.6"/>${shine(224, 180, 200, 12)}`,
  keyboard: (c) => `<rect x="80" y="230" width="440" height="190" rx="22" fill="${B}" transform="rotate(-6 300 325)"/>
    <g transform="rotate(-6 300 325)">${Array.from({ length: 5 }, (_, r) => Array.from({ length: 13 - (r === 4 ? 5 : 0) }, (_, k) => `<rect x="${100 + k * 31 + (r === 4 && k >= 3 ? 0 : 0)}" y="${248 + r * 32}" width="${r === 4 && k === 3 ? 150 : 25}" height="25" rx="5" fill="${shade(c, r % 2 ? 0.2 : 0.35)}" stroke="${shade(c, -0.4)}" stroke-width="1.5"/>`).join("")).join("")}</g>`,
  monitor: (c) => `<rect x="96" y="120" width="408" height="262" rx="14" fill="${C}"/>
    <rect x="110" y="134" width="380" height="234" rx="6" fill="${SCREEN}"/>
    <path d="M110 330 Q200 250 290 300 T490 230 L490 368 L110 368 Z" fill="#14b8a6" opacity="0.35"/>
    <path d="M110 350 Q220 300 320 330 T490 290 L490 368 L110 368 Z" fill="${c}" opacity="0.35"/>
    <rect x="280" y="382" width="40" height="92" fill="${S}"/>
    <path d="M200 474 L400 474 L416 500 L184 500 Z" fill="${S}"/>`,
  laptopbag: (c) => `<path d="M240 140 Q240 110 270 110 L330 110 Q360 110 360 140" fill="none" stroke="${shade(c, -0.4)}" stroke-width="16" stroke-linecap="round"/>
    <rect x="186" y="136" width="228" height="374" rx="56" fill="${B}"/>
    <rect x="214" y="300" width="172" height="170" rx="30" fill="${shade(c, -0.15)}"/>
    <path d="M214 330 L386 330" stroke="${shade(c, -0.5)}" stroke-width="4"/>
    <rect x="206" y="176" width="188" height="14" rx="7" fill="${shade(c, -0.45)}"/>
    ${emblem(300, 410, c, 1.4)}${shine(204, 170, 280, 12)}`,
  sleeve: (c) => `<rect x="120" y="190" width="360" height="270" rx="30" fill="${B}" transform="rotate(-6 300 325)"/>
    <g transform="rotate(-6 300 325)"><rect x="170" y="290" width="260" height="140" rx="18" fill="${shade(c, -0.18)}"/>
    <path d="M140 210 L460 210" stroke="${shade(c, -0.5)}" stroke-width="6"/><rect x="440" y="200" width="18" height="34" rx="6" fill="${S}"/>
    ${stitch("M178 300 L422 300", shade(c, 0.5))}</g>`,

  // ---------------------------------------------------------------- home & kitchen
  pan: (c) => `<rect x="400" y="300" width="170" height="30" rx="15" fill="#2a2d33" transform="rotate(-14 400 315)"/>
    <ellipse cx="262" cy="350" rx="176" ry="124" fill="${B}"/>
    <ellipse cx="262" cy="338" rx="154" ry="104" fill="#1f2329"/>
    <ellipse cx="240" cy="318" rx="80" ry="40" fill="#fff" opacity="0.06"/>
    <ellipse cx="262" cy="338" rx="154" ry="104" fill="none" stroke="${shade(c, 0.3)}" stroke-width="3" opacity="0.6"/>`,
  skillet: (c) => `<rect x="404" y="306" width="160" height="34" rx="12" fill="${shade(c, 0.05)}" transform="rotate(-14 404 320)"/>
    <ellipse cx="262" cy="350" rx="176" ry="124" fill="${shade(c, 0.12)}"/>
    <ellipse cx="262" cy="340" rx="156" ry="106" fill="${shade(c, -0.2)}"/>
    <ellipse cx="226" cy="312" rx="70" ry="34" fill="#fff" opacity="0.05"/>
    <path d="M110 300 Q100 280 120 262" stroke="${shade(c, 0.2)}" stroke-width="10" fill="none" stroke-linecap="round"/>`,
  cookware: () => `<rect x="150" y="250" width="240" height="220" rx="24" fill="${S}"/>
    <ellipse cx="270" cy="250" rx="120" ry="28" fill="#cbd5e1"/><ellipse cx="270" cy="250" rx="104" ry="20" fill="#475569"/>
    <rect x="96" y="290" width="58" height="22" rx="10" fill="#94a3b8"/><rect x="386" y="290" width="58" height="22" rx="10" fill="#94a3b8"/>
    <ellipse cx="270" cy="214" rx="124" ry="30" fill="${G}" stroke="#e2e8f0" stroke-width="3"/><circle cx="270" cy="190" r="14" fill="#1f2937"/>
    <rect x="340" y="400" width="120" height="80" rx="16" fill="${S}"/><rect x="452" y="420" width="90" height="18" rx="9" fill="#475569"/>`,
  knife: () => `<path d="M120 380 L380 250 Q420 236 440 258 L420 280 L150 410 Q118 416 120 380 Z" fill="${S}"/>
    <path d="M150 396 L410 270" stroke="#fff" stroke-width="3" opacity="0.5"/>
    <rect x="410" y="232" width="150" height="46" rx="20" fill="${B}" transform="rotate(-26 410 255)"/>
    ${[0, 1, 2].map((i) => `<circle cx="${452 + i * 30}" cy="${232 - i * 14}" r="5" fill="${S}"/>`).join("")}`,
  blender: (c) => `<path d="M230 400 L370 400 L392 510 L208 510 Z" fill="${B}"/>
    <circle cx="300" cy="458" r="22" fill="${C}"/><circle cx="300" cy="458" r="8" fill="#e2e8f0"/>
    <path d="M222 120 L378 120 L360 400 L240 400 Z" fill="${G}" stroke="#e2e8f0" stroke-width="3" opacity="0.95"/>
    <path d="M236 250 L364 250 L360 400 L240 400 Z" fill="${shade(c, 0.1)}" opacity="0.55"/>
    <path d="M378 150 Q430 160 420 250 Q414 320 366 330" fill="none" stroke="${C}" stroke-width="16"/>
    <rect x="214" y="100" width="172" height="28" rx="10" fill="${C}"/>
    <path d="M276 380 L324 368 M276 368 L324 380" stroke="${S}" stroke-width="6"/>`,
  coffeemaker: () => `<path d="M190 110 L410 110 L410 200 L370 200 L370 470 L410 470 L410 510 L190 510 Z" fill="${B}"/>
    <rect x="216" y="320" width="150" height="150" rx="24" fill="${G}" stroke="#e2e8f0" stroke-width="3"/>
    <path d="M222 390 L360 390 L360 446 Q360 464 342 464 L240 464 Q222 464 222 446 Z" fill="#3b2216"/>
    <rect x="216" y="306" width="150" height="20" rx="8" fill="${C}"/><path d="M366 340 Q400 350 396 400 Q394 440 366 446" fill="none" stroke="${C}" stroke-width="12"/>
    <rect x="300" y="146" width="80" height="26" rx="6" fill="#020617"/><text x="340" y="165" font-family="Helvetica, Arial" font-size="16" fill="#5eead4" text-anchor="middle">7:00</text>
    <circle cx="240" cy="160" r="12" fill="${C}"/>`,
  kettle: (c) => `<rect x="184" y="470" width="232" height="34" rx="14" fill="${C}"/>
    <path d="M214 470 L232 210 Q300 180 368 210 L386 470 Z" fill="${B}"/>
    <path d="M232 230 Q160 200 112 140" fill="none" stroke="${shade(c, -0.2)}" stroke-width="16" stroke-linecap="round"/>
    <path d="M370 240 Q450 250 446 340 Q442 420 380 430" fill="none" stroke="${C}" stroke-width="22" stroke-linecap="round"/>
    <ellipse cx="300" cy="206" rx="56" ry="14" fill="${shade(c, -0.3)}"/><rect x="286" y="180" width="28" height="20" rx="8" fill="${C}"/>
    ${shine(250, 240, 200, 14)}`,
  airfryer: (c) => `<rect x="170" y="130" width="260" height="380" rx="60" fill="${B}"/>
    <rect x="196" y="290" width="208" height="190" rx="30" fill="${shade(c, -0.2)}"/>
    <rect x="232" y="320" width="136" height="80" rx="16" fill="#0f172a"/><rect x="240" y="350" width="120" height="30" rx="8" fill="#f59e0b" opacity="0.5"/>
    <rect x="250" y="430" width="100" height="22" rx="11" fill="${C}"/>
    <circle cx="300" cy="210" r="34" fill="#020617"/><text x="300" y="218" font-family="Helvetica, Arial" font-size="20" font-weight="700" fill="#5eead4" text-anchor="middle">180°</text>
    ${shine(190, 170, 240, 12)}`,
  containers: () => [0, 1, 2].map((i) => `<g transform="translate(0 ${-i * 92})"><rect x="${170 + i * 10}" y="400" width="${260 - i * 20}" height="96" rx="14" fill="${G}" stroke="#e2e8f0" stroke-width="3"/>
    <rect x="${164 + i * 10}" y="386" width="${272 - i * 20}" height="22" rx="8" fill="${B}"/>
    <rect x="${180 + i * 10}" y="440" width="${240 - i * 20}" height="44" rx="10" fill="${["#f59e0b", "#84cc16", "#ef4444"][i]}" opacity="0.4"/></g>`).join(""),
  towels: (c) => [0, 1, 2].map((i) => `<rect x="${150 + i * 14}" y="${410 - i * 90}" width="${300 - i * 28}" height="92" rx="26" fill="${i === 1 ? shade(c, 0.12) : B}"/>
    <path d="M${150 + i * 14} ${440 - i * 90} L${450 - i * 14} ${440 - i * 90}" stroke="${shade(c, -0.25)}" stroke-width="4"/>
    <path d="M${150 + i * 14} ${452 - i * 90} L${450 - i * 14} ${452 - i * 90}" stroke="${shade(c, -0.25)}" stroke-width="2"/>`).join(""),
  duvet: (c) => `<rect x="110" y="180" width="380" height="60" rx="14" fill="#3f2d23"/>
    <rect x="140" y="214" width="150" height="70" rx="26" fill="${shade(c, 0.35)}"/><rect x="310" y="214" width="150" height="70" rx="26" fill="${shade(c, 0.35)}"/>
    <path d="M110 270 L490 270 L506 500 L94 500 Z" fill="${B}"/>
    <path d="M110 300 L490 300" stroke="${shade(c, 0.4)}" stroke-width="18" opacity="0.6"/>
    <path d="M160 360 Q220 380 230 470 M300 340 Q340 400 330 480 M420 350 Q400 410 440 480" fill="none" stroke="${shade(c, -0.3)}" stroke-width="3" opacity="0.6"/>`,
  candle: () => `<path d="M300 150 Q326 190 312 222 Q300 236 288 222 Q274 190 300 150 Z" fill="#fbbf24"/><path d="M300 180 Q312 204 304 216 Q300 222 296 216 Q288 204 300 180 Z" fill="#fff7d6"/>
    <circle cx="300" cy="200" r="70" fill="#fbbf24" opacity="0.12"/><rect x="298" y="220" width="4" height="30" fill="#1f2937"/>
    <rect x="196" y="250" width="208" height="250" rx="26" fill="${B}" opacity="0.92"/>
    <ellipse cx="300" cy="256" rx="96" ry="18" fill="#f5f0e6"/>
    <rect x="226" y="330" width="148" height="100" rx="10" fill="#f8fafc" opacity="0.85"/><path d="M250 380 L350 380" stroke="#94a3b8" stroke-width="4"/>${emblem(300, 356, "#f8fafc", 1)}`,
  lamp: (c) => `<ellipse cx="250" cy="498" rx="96" ry="22" fill="${B}"/>
    <path d="M250 490 L250 300 L400 190" fill="none" stroke="${shade(c, -0.2)}" stroke-width="14" stroke-linecap="round"/>
    <circle cx="250" cy="300" r="14" fill="${C}"/>
    <path d="M370 170 L470 200 L450 236 L352 206 Z" fill="${B}"/>
    <path d="M354 212 L452 238 L520 470 L300 470 Z" fill="#fde68a" opacity="0.18"/>`,

  // ---------------------------------------------------------------- beauty
  jar: (c) => `<rect x="180" y="250" width="240" height="230" rx="40" fill="${B}"/>
    <rect x="170" y="200" width="260" height="70" rx="20" fill="#f8fafc"/><rect x="170" y="252" width="260" height="10" fill="#cbd5e1"/>
    <rect x="214" y="330" width="172" height="100" rx="12" fill="#f8fafc" opacity="0.9"/>
    <rect x="236" y="356" width="128" height="10" rx="5" fill="${shade(c, -0.3)}"/><rect x="256" y="378" width="88" height="8" rx="4" fill="#94a3b8"/>${emblem(300, 410, "#f8fafc", 0.9)}`,
  tube: (c) => `<path d="M228 110 L372 110 L350 420 L250 420 Z" fill="${B}"/>
    <path d="M222 100 L378 100 L378 124 L222 124 Z" fill="${shade(c, -0.3)}"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${232 + i * 18} 102 L${232 + i * 18} 122" stroke="${shade(c, -0.5)}" stroke-width="2"/>`).join("")}
    <rect x="246" y="418" width="108" height="90" rx="18" fill="#f8fafc"/>
    <rect x="250" y="210" width="100" height="110" rx="10" fill="#f8fafc" opacity="0.9"/><text x="300" y="262" font-family="Helvetica, Arial" font-size="26" font-weight="800" fill="${shade(c, -0.4)}" text-anchor="middle">SPF</text><text x="300" y="296" font-family="Helvetica, Arial" font-size="30" font-weight="800" fill="${shade(c, -0.4)}" text-anchor="middle">50</text>`,
  dropper: (c) => `<rect x="214" y="250" width="172" height="250" rx="34" fill="${shade(c, -0.25)}"/>
    <rect x="224" y="300" width="152" height="190" rx="26" fill="${B}" opacity="0.85"/>
    <rect x="254" y="190" width="92" height="66" rx="10" fill="#d4a74a"/>
    <path d="M270 190 L270 120 Q270 80 300 80 Q330 80 330 120 L330 190 Z" fill="#1f2937"/>
    <rect x="240" y="350" width="120" height="80" rx="8" fill="#f8fafc" opacity="0.9"/><text x="300" y="398" font-family="Helvetica, Arial" font-size="24" font-weight="800" fill="${shade(c, -0.4)}" text-anchor="middle">C 15%</text>`,
  toothbrush: (c) => `<rect x="270" y="190" width="60" height="290" rx="28" fill="${B}"/>
    <path d="M282 190 L284 110 L316 110 L318 190 Z" fill="#e2e8f0"/>
    <rect x="280" y="70" width="40" height="56" rx="14" fill="#f8fafc"/>
    ${Array.from({ length: 4 }, (_, i) => `<rect x="${286 + i * 8}" y="60" width="5" height="22" rx="2" fill="${i % 2 ? "#5eead4" : "#e2e8f0"}"/>`).join("")}
    <circle cx="300" cy="260" r="14" fill="${shade(c, -0.4)}"/><circle cx="300" cy="300" r="5" fill="#34d399"/>
    <ellipse cx="300" cy="500" rx="80" ry="22" fill="${C}"/>${shine(280, 200, 240, 10)}`,
  hairdryer: (c) => `<path d="M150 230 Q150 170 220 170 L400 190 L400 300 L220 320 Q150 320 150 260 Z" fill="${B}"/>
    <circle cx="190" cy="245" r="56" fill="${shade(c, -0.3)}"/><circle cx="190" cy="245" r="40" fill="#1f2937"/>
    ${Array.from({ length: 6 }, (_, i) => `<path d="M190 245 L${190 + 36 * Math.cos((i * Math.PI) / 3)} ${245 + 36 * Math.sin((i * Math.PI) / 3)}" stroke="${shade(c, 0.2)}" stroke-width="5"/>`).join("")}
    <rect x="396" y="200" width="90" height="90" rx="14" fill="${C}"/>
    <path d="M270 300 L320 300 L350 500 Q350 516 334 516 L304 516 Q290 516 288 500 Z" fill="${B}"/>
    <rect x="300" y="350" width="24" height="40" rx="8" fill="${shade(c, -0.4)}"/>`,
  trimmer: (c) => `<path d="M256 170 L344 170 L360 480 Q360 512 330 512 L270 512 Q240 512 240 480 Z" fill="${B}"/>
    <rect x="246" y="110" width="108" height="70" rx="14" fill="${C}"/>
    ${Array.from({ length: 9 }, (_, i) => `<rect x="${252 + i * 11}" y="94" width="6" height="26" rx="2" fill="${S}"/>`).join("")}
    <circle cx="300" cy="260" r="20" fill="${shade(c, -0.4)}"/><circle cx="300" cy="260" r="8" fill="#34d399"/>
    ${Array.from({ length: 6 }, (_, i) => `<rect x="270" y="${340 + i * 18}" width="60" height="6" rx="3" fill="${shade(c, -0.35)}"/>`).join("")}`,
  perfume: (c) => `<rect x="264" y="130" width="72" height="70" rx="12" fill="#d4a74a"/>
    <rect x="276" y="196" width="48" height="30" fill="#b48a3a"/>
    <path d="M196 230 L404 230 L430 470 Q432 500 402 500 L198 500 Q168 500 170 470 Z" fill="${G}" stroke="#e2e8f0" stroke-width="3"/>
    <path d="M190 300 L410 300 L428 470 Q430 490 410 490 L190 490 Q170 490 172 470 Z" fill="${B}" opacity="0.8"/>
    <rect x="230" y="340" width="140" height="70" rx="6" fill="#f8fafc" opacity="0.85"/><path d="M256 376 L344 376" stroke="${shade(c, -0.4)}" stroke-width="5"/>${shine(200, 250, 210, 14)}`,
  lipbalm: (c) => [0, 1, 2].map((i) => `<g transform="translate(${(i - 1) * 110} ${i === 1 ? -30 : 0})"><rect x="262" y="250" width="76" height="230" rx="16" fill="${i === 1 ? B : i ? shade(c, 0.3) : shade(c, -0.15)}"/>
    <rect x="270" y="190" width="60" height="70" rx="12" fill="${i === 1 ? shade(c, -0.35) : ["#86efac", "", "#fde68a"][i]}"/>
    <rect x="262" y="250" width="76" height="12" fill="#f8fafc" opacity="0.7"/></g>`).join(""),
  brushes: () => `<path d="M200 330 L400 330 L380 510 L220 510 Z" fill="${B}"/>
    ${[-30, -15, 0, 15, 30].map((a, i) => `<g transform="rotate(${a} 300 420)"><rect x="292" y="${170 - (i % 2) * 20}" width="16" height="200" fill="#d4a74a"/><rect x="290" y="${150 - (i % 2) * 20}" width="20" height="30" fill="${S}"/><path d="M${280 - (i === 2 ? 8 : 0)} ${150 - (i % 2) * 20} Q300 ${80 - (i % 2) * 20} ${320 + (i === 2 ? 8 : 0)} ${150 - (i % 2) * 20} Z" fill="#3f2d23"/></g>`).join("")}`,
  giftbox: (c) => `<rect x="150" y="280" width="300" height="220" rx="16" fill="${B}"/>
    <rect x="134" y="230" width="332" height="66" rx="14" fill="${shade(c, 0.15)}"/>
    <rect x="278" y="230" width="44" height="270" fill="#f8fafc" opacity="0.9"/>
    <path d="M300 232 Q240 150 210 196 Q196 228 300 232 Z M300 232 Q360 150 390 196 Q404 228 300 232 Z" fill="#f8fafc"/>
    <circle cx="300" cy="230" r="16" fill="#e2e8f0"/>`,

  // ---------------------------------------------------------------- sports & outdoors
  bottle: (c) => `${bottleBody(222, 378, 170, 528, 116, c)}
    <rect x="240" y="104" width="120" height="72" rx="14" fill="${C}"/>
    <rect x="240" y="164" width="120" height="10" fill="#0d1118" opacity="0.6"/>
    <path d="M268 108 Q268 58 300 58 Q332 58 332 108" fill="none" stroke="${CAP}" stroke-width="14" stroke-linecap="round"/>`,
  sportbottle: (c) => `${bottleBody(228, 372, 175, 528, 110, c)}
    <rect x="244" y="118" width="112" height="62" rx="14" fill="${C}"/>
    <path d="M282 118 L282 92 Q300 74 318 92 L318 118 Z" fill="${C}"/>
    <rect x="292" y="70" width="16" height="26" rx="6" fill="${CAP_HI}"/>
    <path d="M356 132 Q392 132 392 160 Q392 176 372 178" fill="none" stroke="${CAP}" stroke-width="10" stroke-linecap="round"/>`,
  tumbler: (c) => `<path d="M210 176 L390 176 L366 516 Q364 528 352 528 L248 528 Q236 528 234 516 Z" fill="${B}"/>
    ${shine(252, 200, 290, 14)}
    <path d="M388 230 Q450 236 448 330 Q446 410 378 414" fill="none" stroke="${shade(c, -0.3)}" stroke-width="26" stroke-linecap="round"/>
    <rect x="200" y="150" width="200" height="34" rx="12" fill="${C}"/>
    <rect x="318" y="40" width="16" height="120" rx="8" fill="${shade(c, 0.35)}" transform="rotate(10 326 150)"/>
    ${emblem(300, 350, c, 1.4)}`,
  mug: (c) => `<rect x="226" y="170" width="148" height="358" rx="30" fill="${B}"/>
    ${shine(252, 196, 300, 14)}
    <rect x="216" y="118" width="168" height="64" rx="18" fill="${C}"/>
    <rect x="252" y="100" width="70" height="26" rx="10" fill="${CAP}"/>
    <circle cx="344" cy="134" r="10" fill="${CAP_HI}"/>
    ${emblem(300, 360, c, 1.4)}`,
  kidsbottle: (c) => `${bottleBody(232, 368, 260, 528, 118, c)}
    <rect x="236" y="200" width="128" height="66" rx="18" fill="${C}"/>
    <path d="M290 202 L290 130 Q290 116 304 118 L318 120" fill="none" stroke="#e2e8f0" stroke-width="14" stroke-linecap="round" opacity="0.9"/>
    <path d="M236 224 Q196 224 196 186 Q196 150 236 150 L262 150" fill="none" stroke="${shade(c, -0.2)}" stroke-width="14" stroke-linecap="round"/>
    <circle cx="262" cy="490" r="12" fill="${shade(c, 0.5)}" opacity="0.55"/><circle cx="338" cy="498" r="8" fill="${shade(c, 0.5)}" opacity="0.45"/>`,
  yogamat: (c) => `<rect x="110" y="300" width="380" height="160" rx="20" fill="${B}"/>
    <ellipse cx="110" cy="380" rx="56" ry="80" fill="${shade(c, -0.25)}"/>
    <path d="M110 380 m-8 0 a8 8 0 1 0 16 0 a20 20 0 1 0 -40 0 a32 32 0 1 0 64 0 a44 44 0 1 0 -88 0" fill="none" stroke="${shade(c, 0.3)}" stroke-width="4"/>
    <path d="M200 300 Q200 230 260 230 L340 230 Q400 230 400 300" fill="none" stroke="#1f2937" stroke-width="12"/>
    <rect x="190" y="296" width="24" height="168" fill="#1f2937"/><rect x="386" y="296" width="24" height="168" fill="#1f2937"/>${shine(160, 316, 300, 10, -90)}`,
  dumbbell: (c) => `<rect x="190" y="290" width="220" height="30" rx="12" fill="${S}"/>
    ${[0, 1].map((i) => `<g transform="translate(${i ? 360 : 110} 0)"><rect x="0" y="200" width="44" height="210" rx="14" fill="#1f2937"/><rect x="44" y="220" width="44" height="170" rx="12" fill="#334155"/><rect x="${i ? 44 : 44}" y="292" width="44" height="26" rx="6" fill="${c}"/></g>`).join("")}
    <circle cx="300" cy="305" r="26" fill="${B}"/><text x="300" y="312" font-family="Helvetica, Arial" font-size="18" font-weight="700" fill="#f8fafc" text-anchor="middle">25</text>`,
  bands: (c) => ["#ef4444", "#f59e0b", c, "#3b82f6", "#a855f7"].map((col, i) => `<ellipse cx="${210 + i * 45}" cy="${330 + (i % 2) * 30}" rx="${110 - i * 8}" ry="${60 + i * 4}" fill="none" stroke="${col}" stroke-width="18" transform="rotate(${-20 + i * 10} ${210 + i * 45} ${330 + (i % 2) * 30})"/>`).join(""),
  backpack: (c) => `<path d="M250 120 Q250 90 300 90 Q350 90 350 120" fill="none" stroke="${shade(c, -0.4)}" stroke-width="14"/>
    <path d="M190 190 Q190 120 300 120 Q410 120 410 190 L420 470 Q420 510 380 510 L220 510 Q180 510 180 470 Z" fill="${B}"/>
    <path d="M190 190 Q190 120 300 120 Q410 120 410 190 L410 220 Q300 250 190 220 Z" fill="${shade(c, -0.2)}"/>
    <rect x="226" y="330" width="148" height="140" rx="26" fill="${shade(c, -0.12)}"/>
    <path d="M226 360 L374 360" stroke="${shade(c, -0.5)}" stroke-width="4"/>
    <rect x="168" y="300" width="24" height="120" rx="10" fill="${shade(c, -0.35)}"/><rect x="408" y="300" width="24" height="120" rx="10" fill="${shade(c, -0.35)}"/>
    <path d="M250 250 L350 250" stroke="#1f2937" stroke-width="8"/>${emblem(300, 420, c, 1.3)}`,
  tent: (c) => `<path d="M300 140 L500 480 L100 480 Z" fill="${B}"/>
    <path d="M300 140 L360 480 L240 480 Z" fill="${shade(c, -0.35)}"/>
    <path d="M300 250 L332 480 L268 480 Z" fill="#0f172a"/>
    <path d="M300 140 L300 110" stroke="#94a3b8" stroke-width="6"/>
    <path d="M100 480 L60 500 M500 480 L540 500" stroke="#94a3b8" stroke-width="3"/>
    <path d="M200 310 L130 480 M400 310 L470 480" stroke="${shade(c, 0.3)}" stroke-width="3" opacity="0.5"/>`,
  sleepingbag: (c) => `<path d="M300 100 Q390 100 400 200 L420 470 Q420 512 380 512 L220 512 Q180 512 180 470 L200 200 Q210 100 300 100 Z" fill="${B}"/>
    <ellipse cx="300" cy="190" rx="70" ry="64" fill="${shade(c, -0.5)}"/>
    <ellipse cx="300" cy="196" rx="52" ry="48" fill="#0f172a"/>
    ${Array.from({ length: 6 }, (_, i) => `<path d="M${196 - i} ${270 + i * 40} Q300 ${286 + i * 40} ${404 + i} ${270 + i * 40}" fill="none" stroke="${shade(c, -0.3)}" stroke-width="3"/>`).join("")}
    <path d="M370 240 L392 500" stroke="#cbd5e1" stroke-width="3" stroke-dasharray="5 5"/>`,
  helmet: () => `<path d="M140 380 Q140 170 300 170 Q460 170 460 380 Z" fill="${B}"/>
    ${[-2, -1, 0, 1, 2].map((i) => `<path d="M${300 + i * 50} 200 Q${300 + i * 56} 280 ${300 + i * 60} 340" fill="none" stroke="#0f172a" stroke-width="16" stroke-linecap="round" opacity="0.75"/>`).join("")}
    <path d="M130 372 L470 372 L460 400 L140 400 Z" fill="#1f2937"/>
    <rect x="400" y="340" width="50" height="20" rx="8" fill="#ef4444"/><rect x="400" y="340" width="50" height="20" rx="8" fill="#ef4444" opacity="0.5" filter="blur(4px)"/>
    <path d="M190 400 Q200 470 270 480 M410 400 Q400 470 330 480" fill="none" stroke="#1f2937" stroke-width="6"/>`,
  belt: (c) => `<rect x="70" y="300" width="460" height="46" rx="20" fill="${shade(c, -0.3)}"/>
    <rect x="190" y="272" width="220" height="104" rx="30" fill="${B}"/>
    <path d="M200 292 L400 292" stroke="#cbd5e1" stroke-width="3" stroke-dasharray="5 5"/>
    <rect x="80" y="314" width="70" height="18" rx="6" fill="#e2e8f0" opacity="0.8"/><rect x="450" y="314" width="70" height="18" rx="6" fill="#e2e8f0" opacity="0.8"/>`,

  // ---------------------------------------------------------------- kids & toys
  blocks: (c) => {
    const bricks: [number, number, number, string][] = [[170, 420, 160, c], [330, 420, 120, "#3b82f6"], [210, 340, 120, "#f59e0b"], [330, 340, 100, "#22c55e"], [250, 260, 120, "#a855f7"]];
    return bricks.map(([x, y, w, col]) => `<rect x="${x}" y="${y}" width="${w}" height="80" rx="8" fill="${col}"/><rect x="${x}" y="${y}" width="${w}" height="80" rx="8" fill="url(#shine)" opacity="0.25"/>
      ${Array.from({ length: Math.floor(w / 40) }, (_, i) => `<rect x="${x + 10 + i * 40}" y="${y - 16}" width="24" height="18" rx="4" fill="${shade(col, 0.15)}"/>`).join("")}`).join("");
  },
  robot: (c) => `<path d="M300 110 L300 150" stroke="#cbd5e1" stroke-width="6"/><circle cx="300" cy="104" r="12" fill="#f472b6"/>
    <rect x="210" y="150" width="180" height="130" rx="30" fill="${B}"/>
    <rect x="232" y="178" width="136" height="74" rx="20" fill="#0f172a"/>
    <circle cx="272" cy="215" r="14" fill="#5eead4"/><circle cx="328" cy="215" r="14" fill="#5eead4"/>
    <rect x="230" y="290" width="140" height="140" rx="24" fill="${B}"/>
    <rect x="264" y="320" width="72" height="40" rx="8" fill="#0f172a"/><circle cx="282" cy="340" r="6" fill="#fbbf24"/><circle cx="318" cy="340" r="6" fill="#34d399"/>
    <rect x="170" y="300" width="50" height="22" rx="11" fill="${shade(c, -0.3)}"/><rect x="380" y="300" width="50" height="22" rx="11" fill="${shade(c, -0.3)}"/>
    ${wheel(250, 460, 40)}${wheel(350, 460, 40)}`,
  plush: (c) => `<circle cx="210" cy="160" r="40" fill="${B}"/><circle cx="390" cy="160" r="40" fill="${B}"/>
    <circle cx="210" cy="160" r="20" fill="${shade(c, 0.35)}"/><circle cx="390" cy="160" r="20" fill="${shade(c, 0.35)}"/>
    <ellipse cx="300" cy="400" rx="120" ry="110" fill="${B}"/>
    <ellipse cx="300" cy="420" rx="70" ry="64" fill="${shade(c, 0.3)}"/>
    <ellipse cx="180" cy="370" rx="40" ry="60" fill="${B}" transform="rotate(30 180 370)"/><ellipse cx="420" cy="370" rx="40" ry="60" fill="${B}" transform="rotate(-30 420 370)"/>
    <ellipse cx="230" cy="500" rx="50" ry="34" fill="${B}"/><ellipse cx="370" cy="500" rx="50" ry="34" fill="${B}"/>
    <circle cx="300" cy="230" r="104" fill="${B}"/>
    <ellipse cx="300" cy="262" rx="46" ry="36" fill="${shade(c, 0.35)}"/>
    <ellipse cx="300" cy="248" rx="16" ry="11" fill="#1f2937"/><path d="M300 258 L300 276 M286 282 Q300 292 314 282" stroke="#1f2937" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="262" cy="206" r="10" fill="#1f2937"/><circle cx="338" cy="206" r="10" fill="#1f2937"/>
    <path d="M250 320 L350 320 L300 350 Z" fill="#ef4444"/>`,
  train: (c) => `<rect x="80" y="460" width="440" height="10" rx="5" fill="#7a5236"/>
    ${Array.from({ length: 11 }, (_, i) => `<rect x="${86 + i * 40}" y="466" width="24" height="14" fill="#5b3a26"/>`).join("")}
    <rect x="130" y="260" width="110" height="150" rx="12" fill="${shade(c, -0.15)}"/><rect x="150" y="280" width="70" height="56" rx="8" fill="#93c5fd"/>
    <rect x="110" y="246" width="150" height="24" rx="8" fill="#ef4444"/>
    <rect x="230" y="310" width="170" height="100" rx="40" fill="#ef4444"/>
    <rect x="352" y="250" width="34" height="70" rx="8" fill="#1f2937"/>
    ${wheel(170, 430, 30)}${wheel(260, 430, 30)}${wheel(350, 430, 30)}
    <rect x="410" y="330" width="100" height="80" rx="10" fill="#3b82f6"/>${wheel(440, 430, 22)}${wheel(486, 430, 22)}`,
  artkit: (c) => `<path d="M120 300 L480 300 L460 500 L140 500 Z" fill="${B}"/>
    <path d="M140 140 L460 140 L480 300 L120 300 Z" fill="${shade(c, -0.3)}"/>
    <rect x="160" y="160" width="280" height="120" rx="10" fill="#f8fafc"/>
    ${["#ef4444", "#f59e0b", "#facc15", "#22c55e", "#06b6d4", "#3b82f6", "#a855f7", "#ec4899"].map((col, i) => `<rect x="${170 + i * 34}" y="320" width="22" height="120" rx="4" fill="${col}"/><path d="M${170 + i * 34} 320 L${181 + i * 34} 296 L${192 + i * 34} 320 Z" fill="${col}"/>`).join("")}
    ${["#ef4444", "#facc15", "#3b82f6", "#22c55e"].map((col, i) => `<circle cx="${210 + i * 60}" cy="220" r="24" fill="${col}"/>`).join("")}`,
  scooter: (c) => `<path d="M170 430 L410 430" stroke="${B}" stroke-width="26" stroke-linecap="round"/>
    <rect x="160" y="414" width="270" height="32" rx="14" fill="${B}"/>
    <path d="M410 430 L380 150" stroke="${S}" stroke-width="16" stroke-linecap="round"/>
    <path d="M320 150 L440 150" stroke="#1f2937" stroke-width="20" stroke-linecap="round"/>
    <circle cx="180" cy="480" r="34" fill="${c}" opacity="0.35"/><circle cx="420" cy="480" r="34" fill="${c}" opacity="0.35"/>
    ${wheel(180, 480, 26, "#fde047")}${wheel(420, 480, 26, "#fde047")}${wheel(450, 470, 22, "#fde047")}`,
  puzzle: (c) => {
    const piece = (x: number, y: number, col: string, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0 L50 0 Q50 -30 75 -30 Q100 -30 100 0 L150 0 L150 50 Q180 50 180 75 Q180 100 150 100 L150 150 L100 150 Q100 120 75 120 Q50 120 50 150 L0 150 L0 100 Q-30 100 -30 75 Q-30 50 0 50 Z" fill="${col}"/><path d="M0 0 L150 0 L150 150 L0 150 Z" fill="url(#shine)" opacity="0.15"/></g>`;
    return piece(150, 260, c, -8) + piece(320, 200, "#22c55e", 12) + piece(300, 360, "#f59e0b", -4);
  },
  boardgame: () => `<rect x="110" y="150" width="380" height="300" rx="20" fill="${B}"/>
    <rect x="130" y="170" width="340" height="260" rx="12" fill="#fef3c7"/>
    <path d="M160 400 Q200 300 270 330 T380 250 T440 200" fill="none" stroke="#7a5236" stroke-width="22" stroke-linecap="round" stroke-dasharray="2 26"/>
    <path d="M430 186 l8 18 l20 2 l-15 13 l4 20 l-17 -10 l-17 10 l4 -20 l-15 -13 l20 -2 z" fill="#f59e0b"/>
    <rect x="380" y="430" width="70" height="70" rx="12" fill="#f8fafc" transform="rotate(14 415 465)"/>
    ${[[402, 450], [428, 476], [415, 463]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#1f2937"/>`).join("")}
    <circle cx="180" cy="470" r="18" fill="#ef4444"/><circle cx="230" cy="480" r="18" fill="#3b82f6"/>`,
  rccar: (c) => `<path d="M140 380 L180 300 Q200 270 240 270 L380 270 Q420 270 440 300 L480 380 Z" fill="${B}"/>
    <path d="M220 290 L370 290 L400 340 L200 340 Z" fill="#0f172a" opacity="0.85"/>
    <rect x="120" y="370" width="360" height="40" rx="14" fill="${shade(c, -0.3)}"/>
    <rect x="430" y="250" width="70" height="16" rx="6" fill="#1f2937"/><path d="M460 266 L450 300" stroke="#1f2937" stroke-width="8"/>
    ${wheel(180, 430, 56)}${wheel(420, 430, 56)}`,
  rainboots: (c) => [0, 1].map((i) => `<g transform="translate(${i ? 150 : 0} ${i ? 20 : 0})"><path d="M150 140 L270 140 L276 380 Q330 390 340 430 L340 470 L140 470 Z" fill="${i ? B : "url(#bodyV)"}"/>
    <rect x="140" y="456" width="204" height="28" rx="10" fill="${shade(c, -0.5)}"/>
    <rect x="146" y="140" width="128" height="30" rx="10" fill="${shade(c, -0.25)}"/>
    <circle cx="176" cy="200" r="10" fill="none" stroke="${shade(c, -0.4)}" stroke-width="5"/>${shine(176, 220, 200, 12)}</g>`).join(""),
};

export function renderProductSvg(style: string, color: string): string {
  const c = isValidHex(color) ? color : "#5eead4";
  const draw = DRAW[style] ?? DRAW.giftbox;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${defs(c)}${draw(c)}</svg>`;
}

export const SHAPES = ART_STYLES;
