"use strict";

function escapeXml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildMaskAndBorders(slots, rx, strokeColor, strokeWidth, innerColor, innerWidth) {
  const S = 1080;
  const maskRects = slots
    .map((s) => {
      const x = Math.round(s.x * S);
      const y = Math.round(s.y * S);
      const w = Math.round(s.w * S);
      const h = Math.round(s.h * S);
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="black"/>`;
    })
    .join("");

  const outerBorders = strokeColor
    ? slots
        .map((s) => {
          const x = Math.round(s.x * S);
          const y = Math.round(s.y * S);
          const w = Math.round(s.w * S);
          const h = Math.round(s.h * S);
          return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth || 8}"/>`;
        })
        .join("")
    : "";

  const innerBorders = innerColor
    ? slots
        .map((s) => {
          const x = Math.round(s.x * S);
          const y = Math.round(s.y * S);
          const w = Math.round(s.w * S);
          const h = Math.round(s.h * S);
          return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${innerColor}" stroke-width="${innerWidth || 4}"/>`;
        })
        .join("")
    : "";

  return { maskRects, outerBorders, innerBorders };
}

function drawBlossom(cx, cy, r, petalFill, centerFill) {
  const petals = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i * 72 * Math.PI) / 180;
    const px = cx + Math.cos(angle) * r * 0.9;
    const py = cy + Math.sin(angle) * r * 0.9;
    petals.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(r * 0.58).toFixed(1)}" fill="${petalFill}"/>`);
  }
  return `<g>${petals.join("")}<circle cx="${cx}" cy="${cy}" r="${(r * 0.42).toFixed(1)}" fill="${centerFill}"/></g>`;
}

function drawLantern(cx, cy, s, bodyColor, trimColor) {
  return `
    <g transform="translate(${cx},${cy}) scale(${s})">
      <line x1="0" y1="-44" x2="0" y2="-22" stroke="${trimColor}" stroke-width="4"/>
      <rect x="-12" y="-24" width="24" height="7" rx="3" fill="${trimColor}"/>
      <ellipse cx="0" cy="4" rx="26" ry="24" fill="${bodyColor}"/>
      <ellipse cx="0" cy="4" rx="14" ry="23" fill="none" stroke="${trimColor}" stroke-width="2" opacity="0.65"/>
      <rect x="-11" y="25" width="22" height="6" rx="3" fill="${trimColor}"/>
      <line x1="0" y1="31" x2="0" y2="54" stroke="${trimColor}" stroke-width="3.5"/>
      <circle cx="0" cy="54" r="3.5" fill="${trimColor}"/>
    </g>`;
}

function drawLuckyCat(cx, cy, s) {
  return `
    <g transform="translate(${cx},${cy}) scale(${s})">
      <polygon points="-24,-10 -18,-36 -4,-18" fill="#FFFDF8" stroke="#D32F2F" stroke-width="3"/>
      <polygon points="24,-10 18,-36 4,-18" fill="#FFFDF8" stroke="#D32F2F" stroke-width="3"/>
      <polygon points="-19,-14 -16,-28 -8,-18" fill="#FF8A80"/>
      <polygon points="19,-14 16,-28 8,-18" fill="#FF8A80"/>
      <ellipse cx="0" cy="4" rx="28" ry="24" fill="#FFFDF8" stroke="#D32F2F" stroke-width="3"/>
      <rect x="-16" y="21" width="32" height="8" rx="4" fill="#D32F2F"/>
      <circle cx="0" cy="27" r="6" fill="#FFD54F" stroke="#B45309" stroke-width="2"/>
      <circle cx="-10" cy="0" r="3.2" fill="#18181B"/>
      <circle cx="10" cy="0" r="3.2" fill="#18181B"/>
      <path d="M-4,8 Q0,13 4,8" fill="none" stroke="#18181B" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="-17" cy="7" r="4" fill="#FFAB91" opacity="0.75"/>
      <circle cx="17" cy="7" r="4" fill="#FFAB91" opacity="0.75"/>
    </g>`;
}

function drawRedEnvelope(cx, cy, s, rotate) {
  return `
    <g transform="translate(${cx},${cy}) rotate(${rotate || 0}) scale(${s})">
      <rect x="-18" y="-26" width="36" height="52" rx="5" fill="#D32F2F" stroke="#FFD54F" stroke-width="2.5"/>
      <path d="M-18,-10 Q0,4 18,-10" fill="none" stroke="#FFD54F" stroke-width="2.5"/>
      <circle cx="0" cy="-2" r="7" fill="#FFD54F"/>
      <rect x="-2.5" y="-4.5" width="5" height="5" fill="#D32F2F"/>
    </g>`;
}

function drawLotus(cx, cy, s, petalColor) {
  const fill = petalColor || "#F472B6";
  return `
    <g transform="translate(${cx},${cy}) scale(${s})">
      <ellipse cx="-18" cy="6" rx="16" ry="8" transform="rotate(-25 -18 6)" fill="${fill}" opacity="0.85"/>
      <ellipse cx="18" cy="6" rx="16" ry="8" transform="rotate(25 18 6)" fill="${fill}" opacity="0.85"/>
      <ellipse cx="-10" cy="-2" rx="10" ry="18" transform="rotate(-20 -10 -2)" fill="#F9A8D4"/>
      <ellipse cx="10" cy="-2" rx="10" ry="18" transform="rotate(20 10 -2)" fill="#F9A8D4"/>
      <ellipse cx="0" cy="-6" rx="10" ry="20" fill="#FCE7F3"/>
      <path d="M-24,14 Q0,22 24,14" fill="none" stroke="#FDE047" stroke-width="3" stroke-linecap="round"/>
    </g>`;
}

function drawBow(cx, cy, s, fill, stroke) {
  return `
    <g transform="translate(${cx},${cy}) scale(${s})">
      <path d="M-4,-6 C-34,-34 -56,-14 -44,8 C-34,26 -10,16 -4,4 Z" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
      <path d="M4,-6 C34,-34 56,-14 44,8 C34,26 10,16 4,4 Z" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
      <path d="M-8,8 L-26,42 L-6,32 Z" fill="${fill}" stroke="${stroke}" stroke-width="3"/>
      <path d="M8,8 L26,42 L6,32 Z" fill="${fill}" stroke="${stroke}" stroke-width="3"/>
      <circle cx="0" cy="0" r="11" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
    </g>`;
}

function drawHeart(cx, cy, s, fill) {
  return `
    <path transform="translate(${cx},${cy}) scale(${s})"
      d="M0,14 C0,14 -20,0 -20,-10 C-20,-18 -13,-22 -7,-22 C-2,-22 0,-18 0,-15 C0,-18 2,-22 7,-22 C13,-22 20,-18 20,-10 C20,0 0,14 0,14 Z"
      fill="${fill}"/>`;
}

function drawPineTree(cx, cy, s) {
  return `
    <g transform="translate(${cx},${cy}) scale(${s})">
      <rect x="-7" y="24" width="14" height="16" rx="3" fill="#795548"/>
      <polygon points="0,-34 -28,4 28,4" fill="#1B5E20"/>
      <polygon points="0,-16 -34,26 34,26" fill="#2E7D32"/>
      <circle cx="0" cy="-36" r="7" fill="#FFD54F"/>
      <circle cx="-10" cy="10" r="4" fill="#EF5350"/>
      <circle cx="12" cy="16" r="4" fill="#FFD54F"/>
      <circle cx="4" cy="-4" r="3.5" fill="#90CAF9"/>
    </g>`;
}

function drawStar(cx, cy, r, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * 36 - 90) * (Math.PI / 180);
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${fill}"/>`;
}

function drawSnowflake(cx, cy, r, stroke) {
  return `
    <g transform="translate(${cx},${cy})" stroke="${stroke}" stroke-width="3" stroke-linecap="round">
      <line x1="0" y1="${-r}" x2="0" y2="${r}"/>
      <line x1="${-r}" y1="0" x2="${r}" y2="0"/>
      <line x1="${(-r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}"/>
      <line x1="${(r * 0.7).toFixed(1)}" y1="${(-r * 0.7).toFixed(1)}" x2="${(-r * 0.7).toFixed(1)}" y2="${(r * 0.7).toFixed(1)}"/>
      <circle cx="0" cy="0" r="${(r * 0.25).toFixed(1)}" fill="${stroke}" stroke="none"/>
    </g>`;
}

function drawSantaHat(cx, cy, s, rotate) {
  return `
    <g transform="translate(${cx},${cy}) rotate(${rotate || 0}) scale(${s})">
      <path d="M-34,12 C-28,-22 8,-34 32,-6 L26,4 C10,-6 -4,-2 -12,12 Z" fill="#DC2626"/>
      <rect x="-38" y="8" width="60" height="16" rx="8" fill="#FFFFFF"/>
      <circle cx="32" cy="-2" r="10" fill="#FFFFFF"/>
    </g>`;
}

function drawCandyCane(cx, cy, s, rotate) {
  return `
    <g transform="translate(${cx},${cy}) rotate(${rotate || 0}) scale(${s})">
      <path d="M-12,-14 C-12,-34 12,-34 12,-14 L12,32" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round"/>
      <path d="M-12,-14 C-12,-34 12,-34 12,-14 L12,32" fill="none" stroke="#DC2626" stroke-width="14" stroke-linecap="round" stroke-dasharray="10 12"/>
    </g>`;
}

function drawHpu2Crest(cx, cy, s) {
  return `
    <g transform="translate(${cx},${cy}) scale(${s})">
      <circle cx="0" cy="0" r="32" fill="#FFFFFF" stroke="#B91C1C" stroke-width="4"/>
      <circle cx="0" cy="0" r="24" fill="#B91C1C"/>
      <polygon points="0,-16 14,-6 9,14 -9,14 -14,-6" fill="#FDE047"/>
      <circle cx="0" cy="2" r="6" fill="#B91C1C"/>
    </g>`;
}

function drawLionHead(cx, cy, s) {
  return `
    <g transform="translate(${cx},${cy}) scale(${s})">
      <ellipse cx="0" cy="0" rx="34" ry="26" fill="#DC2626" stroke="#FDE047" stroke-width="4"/>
      <circle cx="-18" cy="-22" r="11" fill="#FDE047" stroke="#DC2626" stroke-width="3"/>
      <circle cx="18" cy="-22" r="11" fill="#FDE047" stroke="#DC2626" stroke-width="3"/>
      <circle cx="-13" cy="-2" r="9" fill="#FFFFFF"/>
      <circle cx="13" cy="-2" r="9" fill="#FFFFFF"/>
      <circle cx="-12" cy="-2" r="4.5" fill="#18181B"/>
      <circle cx="12" cy="-2" r="4.5" fill="#18181B"/>
      <path d="M-14,14 Q0,24 14,14" fill="none" stroke="#FDE047" stroke-width="5" stroke-linecap="round"/>
      <circle cx="0" cy="-14" r="5" fill="#FDE047"/>
    </g>`;
}

function drawFrameSvg(frameId, slots) {
  const safeSlots = Array.isArray(slots) && slots.length > 0
    ? slots
    : [{ x: 0.07, y: 0.09, w: 0.41, h: 0.37 }, { x: 0.52, y: 0.09, w: 0.41, h: 0.37 }, { x: 0.07, y: 0.49, w: 0.41, h: 0.37 }, { x: 0.52, y: 0.49, w: 0.41, h: 0.37 }];

  if (frameId === "hpu2_red") {
    const { maskRects, outerBorders, innerBorders } = buildMaskAndBorders(safeSlots, 18, "#FDE68A", 6, "#7F1D1D", 3);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#8B0E17"/>
          <stop offset="50%" stop-color="#B91C1C"/>
          <stop offset="100%" stop-color="#7F1D1D"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="20" y="20" width="1040" height="1040" rx="28" fill="none" stroke="#FCD34D" stroke-width="5" opacity="0.8"/>
        <circle cx="80" cy="80" r="110" fill="#FDE047" opacity="0.08"/>
        <circle cx="1000" cy="1000" r="130" fill="#FDE047" opacity="0.08"/>
      </g>
      ${outerBorders}${innerBorders}
      ${drawHpu2Crest(98, 64, 1.05)}
      <rect x="275" y="26" width="530" height="72" rx="36" fill="#7F1D1D" stroke="#FDE047" stroke-width="4"/>
      <text x="540" y="75" text-anchor="middle" font-family="sans-serif" font-size="36" font-weight="800" fill="#FEF08A" letter-spacing="4">PHOTOBOOTH HPU2</text>
      ${drawStar(965, 62, 18, "#FDE047")}
      ${drawStar(1005, 86, 10, "#FEF9C3")}
      <text x="540" y="1046" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="700" fill="#FEF3C7" letter-spacing="3">HANOI PEDAGOGICAL UNIVERSITY 2</text>
      ${drawBlossom(110, 1036, 14, "#FDE047", "#B91C1C")}
      ${drawBlossom(970, 1036, 14, "#FDE047", "#B91C1C")}
    </svg>`;
  }

  if (frameId === "hpu2_pink") {
    const { maskRects, outerBorders, innerBorders } = buildMaskAndBorders(safeSlots, 20, "#FFFFFF", 10, "#E11D48", 3);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <pattern id="dots" width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill="#FDE2E7"/>
          <circle cx="18" cy="18" r="5" fill="#FFFFFF" opacity="0.7"/>
        </pattern>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#dots)"/>
        <rect x="22" y="22" width="1036" height="1036" rx="34" fill="none" stroke="#F43F5E" stroke-width="5" stroke-dasharray="16 12"/>
      </g>
      ${outerBorders}${innerBorders}
      <rect x="330" y="28" width="420" height="74" rx="37" fill="#FFFFFF" stroke="#E11D48" stroke-width="5"/>
      <text x="540" y="79" text-anchor="middle" font-family="sans-serif" font-size="44" font-weight="900" fill="#BE123C" letter-spacing="6">HPU2</text>
      ${drawBow(540, 540, 0.9, "#F43F5E", "#FFFFFF")}
      ${drawHeart(220, 66, 1.05, "#FB7185")}
      ${drawHeart(860, 66, 1.05, "#FB7185")}
      <text x="540" y="1044" text-anchor="middle" font-family="sans-serif" font-size="25" font-weight="800" fill="#9F1239" letter-spacing="4">PHOTOBOOTH HPU2</text>
    </svg>`;
  }

  if (frameId === "hpu2_single") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 18, "#D1D5DB", 4);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="#FFFFFF"/>
        <rect x="0" y="968" width="1080" height="112" fill="#B91C1C"/>
        <rect x="0" y="960" width="1080" height="10" fill="#FDE047"/>
      </g>
      ${outerBorders}
      <text x="540" y="68" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="#991B1B" letter-spacing="2">Hanoi Pedagogical University 2</text>
      ${drawHpu2Crest(540, 916, 1.25)}
      <text x="540" y="1034" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="800" fill="#FFFFFF" letter-spacing="6">KHUNG HPU2</text>
    </svg>`;
  }

  if (frameId === "tet_an_khang") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 22, "#FDE047", 8);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFFDF2"/>
          <stop offset="100%" stop-color="#FEF3C7"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="20" y="20" width="1040" height="1040" rx="34" fill="none" stroke="#B91C1C" stroke-width="10"/>
        <rect x="34" y="34" width="1012" height="1012" rx="28" fill="none" stroke="#D97706" stroke-width="3"/>
      </g>
      ${outerBorders}
      <text x="540" y="72" text-anchor="middle" font-family="sans-serif" font-size="36" font-weight="800" fill="#991B1B" letter-spacing="4">TET AN KHANG HOA</text>
      ${drawBlossom(90, 96, 22, "#FBBF24", "#B91C1C")}
      ${drawBlossom(150, 62, 14, "#FDE047", "#D97706")}
      ${drawBlossom(990, 96, 22, "#FB7185", "#FEF08A")}
      ${drawBlossom(930, 62, 14, "#FDA4AF", "#FEF08A")}
      ${drawBlossom(112, 968, 26, "#F43F5E", "#FDE047")}
      ${drawBlossom(174, 998, 18, "#FBBF24", "#991B1B")}
      ${drawBlossom(968, 968, 26, "#FBBF24", "#B91C1C")}
      ${drawBlossom(906, 998, 18, "#FB7185", "#FEF08A")}
      <text x="540" y="1014" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="800" fill="#B91C1C" letter-spacing="5">AN KHANG THINH VUONG</text>
    </svg>`;
  }

  if (frameId === "tet_ao_dai") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 24, "#FDE047", 6);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#064E3B"/>
          <stop offset="50%" stop-color="#065F46"/>
          <stop offset="100%" stop-color="#022C22"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="26" y="26" width="1028" height="1028" rx="34" fill="none" stroke="#FCD34D" stroke-width="4" opacity="0.8"/>
      </g>
      ${outerBorders}
      ${drawLotus(72, 175, 1.05, "#F472B6")}
      ${drawLotus(72, 540, 1.15, "#EC4899")}
      ${drawLotus(72, 875, 1.05, "#F472B6")}
      ${drawLantern(1006, 170, 0.9, "#DC2626", "#FDE047")}
      ${drawLantern(1006, 860, 0.9, "#DC2626", "#FDE047")}
      ${drawBlossom(1008, 540, 20, "#FDE047", "#B91C1C")}
      <text x="540" y="64" text-anchor="middle" font-family="sans-serif" font-size="32" font-weight="800" fill="#FEF08A" letter-spacing="5">SAC SON AO DAI</text>
      <text x="540" y="1024" text-anchor="middle" font-family="sans-serif" font-size="32" font-weight="800" fill="#FDE68A" letter-spacing="5">CHUC MUNG NAM MOI</text>
    </svg>`;
  }

  if (frameId === "tet_meo_dao") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 22, "#F472B6", 7);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFF1F2"/>
          <stop offset="100%" stop-color="#FFE4E6"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="20" y="20" width="1040" height="1040" rx="34" fill="none" stroke="#FB7185" stroke-width="6" stroke-dasharray="14 10"/>
      </g>
      ${outerBorders}
      ${drawBlossom(120, 48, 18, "#FDA4AF", "#FDE047")}
      ${drawBlossom(210, 42, 13, "#FB7185", "#FEF08A")}
      ${drawBlossom(870, 42, 13, "#FB7185", "#FEF08A")}
      ${drawBlossom(960, 48, 18, "#FDA4AF", "#FDE047")}
      <text x="540" y="60" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="800" fill="#BE123C" letter-spacing="4">TET MEO HOA DAO</text>
      ${drawLuckyCat(140, 992, 1.1)}
      ${drawLuckyCat(940, 992, 1.1)}
      ${drawBlossom(340, 990, 18, "#F472B6", "#FEF08A")}
      ${drawBlossom(740, 990, 18, "#F472B6", "#FEF08A")}
      <text x="540" y="1006" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="900" fill="#E11D48" letter-spacing="4">XUÂN 2027</text>
    </svg>`;
  }

  if (frameId === "tet_meo_lixi") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 20, "#FDE047", 7);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#991B1B"/>
          <stop offset="50%" stop-color="#B91C1C"/>
          <stop offset="100%" stop-color="#7F1D1D"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="22" y="22" width="1036" height="1036" rx="30" fill="none" stroke="#FCD34D" stroke-width="5"/>
      </g>
      ${outerBorders}
      ${drawRedEnvelope(105, 52, 0.8, -14)}
      ${drawRedEnvelope(975, 52, 0.8, 14)}
      <text x="540" y="68" text-anchor="middle" font-family="sans-serif" font-size="38" font-weight="900" fill="#FEF08A" letter-spacing="4">TET MEO DO LI XI</text>
      ${drawLuckyCat(540, 540, 1.08)}
      ${drawRedEnvelope(200, 1020, 0.65, -8)}
      ${drawRedEnvelope(880, 1020, 0.65, 8)}
      <text x="540" y="1038" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="800" fill="#FDE68A" letter-spacing="4">VAN SU NHU Y</text>
    </svg>`;
  }

  if (frameId === "tet_mua_lan") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 18, "#F59E0B", 8);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFBEB"/>
          <stop offset="100%" stop-color="#FEF3C7"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="18" y="18" width="1044" height="1044" rx="28" fill="none" stroke="#B91C1C" stroke-width="10"/>
      </g>
      ${outerBorders}
      ${drawLionHead(128, 72, 0.95)}
      ${drawLionHead(952, 72, 0.95)}
      <rect x="260" y="34" width="560" height="68" rx="34" fill="#B91C1C" stroke="#FDE047" stroke-width="4"/>
      <text x="540" y="80" text-anchor="middle" font-family="sans-serif" font-size="36" font-weight="900" fill="#FEF08A" letter-spacing="5">TET MUA LAN 2027</text>
      ${drawLantern(120, 1005, 0.72, "#DC2626", "#FDE047")}
      ${drawLantern(960, 1005, 0.72, "#DC2626", "#FDE047")}
      <text x="540" y="1028" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="800" fill="#B91C1C" letter-spacing="5">PHAT TAI PHAT LOC</text>
    </svg>`;
  }

  if (frameId === "vang_trang_ngot_ngao") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 24, "#FDE68A", 6);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0F172A"/>
          <stop offset="50%" stop-color="#1E3A8A"/>
          <stop offset="100%" stop-color="#172554"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="24" y="24" width="1032" height="1032" rx="34" fill="none" stroke="#93C5FD" stroke-width="3" opacity="0.65"/>
      </g>
      ${outerBorders}
      <g transform="translate(88, 128)">
        <circle cx="0" cy="0" r="34" fill="#FDE68A"/>
        <circle cx="14" cy="-8" r="28" fill="#13224A"/>
      </g>
      ${drawStar(994, 140, 20, "#FEF08A")}
      ${drawStar(64, 540, 14, "#BAE6FD")}
      ${drawStar(1018, 540, 16, "#FEF08A")}
      ${drawStar(80, 910, 14, "#FDE68A")}
      ${drawStar(996, 900, 18, "#BAE6FD")}
      <text x="540" y="64" text-anchor="middle" font-family="sans-serif" font-size="32" font-weight="800" fill="#FEF08A" letter-spacing="4">VANG TRANG NGOT NGAO</text>
      <text x="540" y="1024" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#DBEAFE" letter-spacing="5">SWEET MOONLIGHT</text>
    </svg>`;
  }

  if (frameId === "noel_santa") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 18, "#FFFFFF", 9, "#FCD34D", 3);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#991B1B"/>
          <stop offset="100%" stop-color="#7F1D1D"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="20" y="20" width="1040" height="1040" rx="28" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="14 10" opacity="0.8"/>
      </g>
      ${outerBorders}
      ${drawSantaHat(120, 62, 0.9, -15)}
      ${drawSantaHat(960, 62, 0.9, 15)}
      <text x="540" y="78" text-anchor="middle" font-family="sans-serif" font-size="42" font-weight="900" fill="#FFFFFF" letter-spacing="4">HO HO HO SANTA</text>
      ${drawSnowflake(180, 1028, 16, "#FFFFFF")}
      ${drawSnowflake(900, 1028, 16, "#FFFFFF")}
      <text x="540" y="1038" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="800" fill="#FEF08A" letter-spacing="5">MERRY CHRISTMAS</text>
    </svg>`;
  }

  if (frameId === "noel_cay_thong") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 20, "#FCD34D", 6);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#14532D"/>
          <stop offset="100%" stop-color="#052E16"/>
        </linearGradient>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#bg)"/>
        <rect x="22" y="22" width="1036" height="1036" rx="30" fill="none" stroke="#86EFAC" stroke-width="4" opacity="0.7"/>
      </g>
      ${outerBorders}
      ${drawPineTree(120, 960, 1.15)}
      ${drawPineTree(960, 960, 1.15)}
      ${drawSnowflake(110, 56, 15, "#DCFCE7")}
      ${drawSnowflake(970, 56, 15, "#DCFCE7")}
      <text x="540" y="66" text-anchor="middle" font-family="sans-serif" font-size="36" font-weight="800" fill="#FEF08A" letter-spacing="5">NOEL CAY THONG</text>
      <rect x="430" y="968" width="220" height="62" rx="31" fill="#DC2626" stroke="#FDE047" stroke-width="4"/>
      <text x="540" y="1010" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="900" fill="#FFFFFF" letter-spacing="5">2026</text>
    </svg>`;
  }

  if (frameId === "noel_candy") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 22, "#F43F5E", 7);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <pattern id="candyStripes" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="18" height="36" fill="#DC2626"/>
          <rect x="18" width="18" height="36" fill="#FFFFFF"/>
        </pattern>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#candyStripes)"/>
        <rect x="28" y="28" width="1024" height="1024" rx="34" fill="#FFF7F8"/>
      </g>
      ${outerBorders}
      ${drawCandyCane(118, 66, 0.72, -20)}
      ${drawCandyCane(962, 66, 0.72, 20)}
      <text x="540" y="72" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="900" fill="#BE123C" letter-spacing="4">SWEET CANDY NOEL</text>
      ${drawBow(540, 540, 0.9, "#DC2626", "#FFFFFF")}
      <text x="540" y="1014" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="800" fill="#991B1B" letter-spacing="4">WINTER WONDERLAND</text>
    </svg>`;
  }

  if (frameId === "noel_gui_santa") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 18, "#D1D5DB", 4);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <pattern id="airmail" width="80" height="18" patternUnits="userSpaceOnUse">
          <rect width="28" height="18" fill="#DC2626"/>
          <rect x="28" width="12" height="18" fill="#FFFFFF"/>
          <rect x="40" width="28" height="18" fill="#1D4ED8"/>
          <rect x="68" width="12" height="18" fill="#FFFFFF"/>
        </pattern>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="#FAF8F5"/>
        <rect x="0" y="0" width="1080" height="18" fill="url(#airmail)"/>
        <rect x="0" y="1062" width="1080" height="18" fill="url(#airmail)"/>
      </g>
      ${outerBorders}
      <text x="540" y="68" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="800" fill="#991B1B" letter-spacing="4">DEAR SANTA · NORTH POLE</text>
      <circle cx="966" cy="1000" r="36" fill="none" stroke="#DC2626" stroke-width="4" stroke-dasharray="6 4"/>
      <text x="966" y="1007" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="800" fill="#DC2626">2026</text>
      <text x="540" y="1014" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#1E3A8A" letter-spacing="4">GUI ONG GIA NOEL</text>
    </svg>`;
  }

  if (frameId === "noel_doodle") {
    const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 26, "#D9383A", 10);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <pattern id="stripes" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="20" height="40" fill="#D9383A"/>
          <rect x="20" width="20" height="40" fill="#2E7D32"/>
        </pattern>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#stripes)"/>
        <rect x="24" y="24" width="1032" height="1032" rx="34" fill="#FFFDF6"/>
      </g>
      ${outerBorders}
      <rect x="250" y="38" width="580" height="76" rx="38" fill="#D9383A"/>
      <text x="540" y="90" text-anchor="middle" font-family="sans-serif" font-size="40" font-weight="800" fill="#FFFFFF" letter-spacing="3">MERRY CHRISTMAS</text>
      ${drawPineTree(145, 76, 1.05)}
      ${drawPineTree(935, 76, 1.05)}
      <circle cx="540" cy="540" r="24" fill="#FFFDF6" stroke="#2E7D32" stroke-width="6"/>
      <circle cx="540" cy="540" r="10" fill="#D9383A"/>
      <text x="540" y="1036" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="#2E7D32" letter-spacing="4">NOEL DOODLE 2026</text>
    </svg>`;
  }

  if (frameId === "day_to_hong") {
    const { maskRects, outerBorders, innerBorders } = buildMaskAndBorders(safeSlots, 26, "#FFFFFF", 14, "#F06292", 5);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="#FFE6EE"/>
        <rect x="26" y="26" width="1028" height="1028" rx="40" fill="none" stroke="#F06292" stroke-width="6" stroke-dasharray="18 14"/>
      </g>
      ${outerBorders}${innerBorders}
      <rect x="290" y="56" width="500" height="78" rx="39" fill="#FFFFFF" stroke="#F06292" stroke-width="5"/>
      <text x="540" y="109" text-anchor="middle" font-family="sans-serif" font-size="38" font-weight="800" fill="#E91E63" letter-spacing="4">DAY TO HONG</text>
      <path d="M480,540 C510,500 570,580 600,540" fill="none" stroke="#E53935" stroke-width="9" stroke-linecap="round"/>
      ${drawBow(540, 540, 1.05, "#E53935", "#FFFFFF")}
      ${drawHeart(180, 96, 1.3, "#F06292")}
      ${drawHeart(900, 96, 1.3, "#F06292")}
      ${drawHeart(320, 975, 1.1, "#EC407A")}
      ${drawHeart(540, 975, 1.4, "#E53935")}
      ${drawHeart(760, 975, 1.1, "#EC407A")}
    </svg>`;
  }

  if (frameId === "khen_che") {
    const { maskRects } = buildMaskAndBorders(safeSlots, 0);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect x="0" y="0" width="540" height="540" fill="#FF6B6B"/>
        <rect x="0" y="540" width="540" height="540" fill="#4CAF50"/>
      </g>
      <circle cx="270" cy="220" r="112" fill="#FFFFFF"/>
      <line x1="220" y1="170" x2="320" y2="270" stroke="#E53935" stroke-width="24" stroke-linecap="round"/>
      <line x1="320" y1="170" x2="220" y2="270" stroke="#E53935" stroke-width="24" stroke-linecap="round"/>
      <text x="270" y="420" text-anchor="middle" font-family="sans-serif" font-size="64" font-weight="900" fill="#FFFFFF" letter-spacing="4">CHE</text>
      <circle cx="270" cy="760" r="112" fill="#FFFFFF"/>
      <polyline points="212,764 252,804 334,716" fill="none" stroke="#2E7D32" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="270" y="960" text-anchor="middle" font-family="sans-serif" font-size="64" font-weight="900" fill="#FFFFFF" letter-spacing="4">KHEN</text>
      <line x1="540" y1="0" x2="540" y2="1080" stroke="#18181B" stroke-width="14"/>
      <line x1="0" y1="540" x2="1080" y2="540" stroke="#18181B" stroke-width="14"/>
      <rect x="7" y="7" width="1066" height="1066" fill="none" stroke="#18181B" stroke-width="14"/>
    </svg>`;
  }

  if (frameId === "melody_pink") {
    const { maskRects, outerBorders, innerBorders } = buildMaskAndBorders(safeSlots, 26, "#FFFFFF", 14, "#FF7EB3", 6);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
      <defs>
        <pattern id="dots" width="44" height="44" patternUnits="userSpaceOnUse">
          <rect width="44" height="44" fill="#FFD6E8"/>
          <circle cx="22" cy="22" r="7" fill="#FFFFFF" opacity="0.75"/>
        </pattern>
        <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
      </defs>
      <g mask="url(#cutout)">
        <rect width="1080" height="1080" fill="url(#dots)"/>
        <rect x="20" y="20" width="1040" height="1040" rx="44" fill="none" stroke="#FF85B3" stroke-width="10"/>
      </g>
      ${outerBorders}${innerBorders}
      ${drawBow(540, 540, 1.35, "#FF5C99", "#FFFFFF")}
      ${drawBow(92, 92, 0.85, "#FF85B3", "#FFFFFF")}
      ${drawBow(988, 92, 0.85, "#FF85B3", "#FFFFFF")}
      ${drawBow(92, 988, 0.85, "#FF85B3", "#FFFFFF")}
      ${drawBow(988, 988, 0.85, "#FF85B3", "#FFFFFF")}
      ${drawHeart(540, 44, 1.0, "#FF5C99")}
      ${drawHeart(540, 1044, 1.0, "#FF5C99")}
    </svg>`;
  }

  // Fallback generic frame
  const { maskRects, outerBorders } = buildMaskAndBorders(safeSlots, 22, "#FFFFFF", 8);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
    <defs>
      <mask id="cutout"><rect width="1080" height="1080" fill="white"/>${maskRects}</mask>
    </defs>
    <g mask="url(#cutout)">
      <rect width="1080" height="1080" fill="#18181B"/>
    </g>
    ${outerBorders}
  </svg>`;
}

module.exports = {
  buildFrameSvg: drawFrameSvg,
  escapeXml
};
