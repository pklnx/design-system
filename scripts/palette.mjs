// The brand palette of theme/brand.json turned into the colours the build uses (pklnx/design-system-legacy#90):
//   - deriveScale(brand): the ten steps 10-100 and their hover values that replace Carbon's
//     interactive Blue, step for step
//   - visited(brand, scale): the visited-link colours, from the second accent
//   - fitLightness(hex, grounds, min, theme): the fit rule that visited and the foundation of #4
//     (scripts/foundation.mjs) use
//   - the contrast check of the build: the pairs, rgba compositing and the report
//   - logoColour(brand, value, scope): a colour of brand.json `logo` resolved to its hex (pklnx/design-system-legacy#91)
// Colour maths in OKLCH (Björn Ottosson's OKLab, https://bottosson.github.io/posts/oklab/).
// Pure functions; the only inputs besides the brand are Carbon's Blue (@carbon/colors), whose
// lightness profile the scale follows, and the White theme grounds the visited colour is checked on.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const carbonColors = require('@carbon/colors');
const carbonThemes = require('@carbon/themes');

// ---------------------------------------------------------------- sRGB <-> OKLCH
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToRgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`not a 6-digit hex colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
}
export const rgbToHex = (rgb) => '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');

export function hexToOklch(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

// OKLCH to sRGB, unclamped (a channel outside [0, 1] is out of gamut).
function oklchToRgb({ l: L, c, h }) {
  const A = c * Math.cos((h * Math.PI) / 180);
  const B = c * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ].map((x) => (x < 0 ? -toGamma(-x) : toGamma(x)));
}

const EPS = 1e-6;
const inGamut = (rgb) => rgb.every((x) => x >= -EPS && x <= 1 + EPS);

// OKLCH to hex. A colour outside sRGB loses chroma (lightness and hue kept) until it fits.
export function oklchToHex(lch) {
  if (inGamut(oklchToRgb(lch))) return rgbToHex(oklchToRgb(lch));
  let lo = 0, hi = lch.c;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToRgb({ ...lch, c: mid }))) lo = mid; else hi = mid;
  }
  return rgbToHex(oklchToRgb({ ...lch, c: lo }));
}

// Halfway between two hues along the shorter arc.
const midHue = (a, b) => {
  const d = ((b - a + 540) % 360) - 180;
  return (a + d / 2 + 360) % 360;
};

// ---------------------------------------------------------------- the scale
export const STEPS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

// brand.palette: { name: { hex, role } }; brand.scale: { "10": name, ..., secondary: name }.
export function anchors(brand) {
  const out = {};
  for (const [step, name] of Object.entries(brand.scale)) {
    if (step === 'secondary') continue;
    const colour = brand.palette[name];
    if (!colour) throw new Error(`scale step ${step}: no palette colour "${name}"`);
    out[step] = colour.hex.toLowerCase();
  }
  for (const s of [10, 20, 40, 60]) if (!out[s]) throw new Error(`scale: step ${s} needs a palette anchor`);
  return out;
}
export const secondary = (brand) => brand.palette[brand.scale.secondary].hex.toLowerCase();

// Ten steps and ten hovers:
//   10, 20, 40, 60  the palette anchors, unchanged
//   30, 50          OKLCH lightness at the position Carbon Blue's step has between its two
//                   neighbours; chroma and hue halfway between the neighbouring anchors
//                   (hue along the shorter arc)
//   70-100          the hue of 60; lightness by Carbon Blue's ratio to its step 60; chroma in
//                   proportion to lightness
//   hover NN        step NN with its lightness moved by the ratio of Carbon Blue's NNHover to
//                   blueNN; hue and chroma of the step (so 10-60 get darker, 70-100 lighter,
//                   as in Carbon)
// Values outside sRGB lose chroma until they fit.
export function deriveScale(brand, colors = carbonColors) {
  const blueL = (k) => hexToOklch(colors[k].toLowerCase()).l;
  const a = anchors(brand);
  const step = {};
  for (const s of [10, 20, 40, 60]) step[s] = a[s];
  for (const [s, lo, hi] of [[30, 20, 40], [50, 40, 60]]) {
    const t = (blueL(`blue${s}`) - blueL(`blue${lo}`)) / (blueL(`blue${hi}`) - blueL(`blue${lo}`));
    const x = hexToOklch(a[lo]), y = hexToOklch(a[hi]);
    step[s] = oklchToHex({ l: x.l + t * (y.l - x.l), c: (x.c + y.c) / 2, h: midHue(x.h, y.h) });
  }
  const base = hexToOklch(a[60]);
  for (const s of [70, 80, 90, 100]) {
    const k = blueL(`blue${s}`) / blueL('blue60');
    step[s] = oklchToHex({ l: base.l * k, c: base.c * k, h: base.h });
  }
  const hover = {};
  for (const s of STEPS) {
    const x = hexToOklch(step[s]);
    hover[s] = oklchToHex({ ...x, l: x.l * (blueL(`blue${s}Hover`) / blueL(`blue${s}`)) });
  }
  return { step, hover };
}

// The swap the build applies: Carbon's blueNN and blueNNHover value -> step NN of the scale.
export function blueSwap(scale, colors = carbonColors) {
  const swap = {};
  for (const s of STEPS) {
    swap[colors[`blue${s}`].toLowerCase()] = scale.step[s];
    swap[colors[`blue${s}Hover`].toLowerCase()] = scale.hover[s];
  }
  return swap;
}

// ---------------------------------------------------------------- contrast
// WCAG 2 relative luminance and contrast ratio of 6-digit hex colours.
export function luminance(hex) {
  const c = hexToRgb(hex).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export const contrast = (a, b) => {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// An rgba() colour laid over an opaque hex ground (alpha blending in sRGB, as browsers paint it).
// A hex colour is returned as it is.
export function over(colour, ground) {
  const m = /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/i.exec(colour);
  if (!m) { hexToRgb(colour); return colour.toLowerCase(); }
  const g = hexToRgb(ground).map((x) => x * 255);
  const alpha = Number(m[4]);
  return rgbToHex([1, 2, 3].map((i, j) => (Number(m[i]) * alpha + g[j] * (1 - alpha)) / 255));
}

// The fit rule (pklnx/design-system-legacy#90, generalized for the foundation of #4): the colour's OKLCH
// lightness moves away from the grounds in steps of 0.001, hue and chroma kept (darker in the light
// theme, lighter in the dark theme), until it reaches `min` on every ground. The colour itself is
// returned when it already holds (step 0). `grounds` are opaque hex colours.
export const FIT_STEP = 0.001;
export function fitLightness(hex, grounds, min, theme) {
  const dir = { light: -1, dark: 1 }[theme];
  if (!dir) throw new Error(`fitLightness: theme ${theme} is neither light nor dark`);
  if (!grounds.length) throw new Error(`fitLightness: ${hex} has no grounds`);
  const x = hexToOklch(hex);
  const reads = (c) => grounds.every((g) => contrast(c, g) >= min);
  let out = hex.toLowerCase();
  for (let k = 1; !reads(out); k++) {
    if (k > 1000) throw new Error(`fitLightness: ${hex} reaches ${min}:1 on ${grounds.join(', ')} at no lightness`);
    out = oklchToHex({ ...x, l: x.l + dir * k * FIT_STEP });
  }
  return out;
}

// The visited links, from the second accent (brand.scale.secondary, orchid):
//   light link-visited          the accent darkened in OKLCH (hue and chroma kept) to the highest
//                               lightness, in steps of 0.001, that reaches 4.5:1 on White's
//                               layer-selected-01 and layer-hover-01, so visited links stay
//                               readable in selected and hovered rows
//   dark link-visited,          the accent lifted to the OKLCH lightness of step 30 (the link
//   light link-inverse-visited  colour on dark grounds)
//   dark link-inverse-visited   the accent (on G100's background-inverse #f4f4f4)
export const VISITED_GROUNDS = ['layer-selected-01', 'layer-hover-01'];
export function visited(brand, scale, white = carbonThemes.white) {
  const accent = secondary(brand);
  const x = hexToOklch(accent);
  const grounds = VISITED_GROUNDS.map((n) => white[n.replace(/-(\w)/g, (_, c) => c.toUpperCase()).replace(/-/g, '')].toLowerCase());
  // Lowered in OKLCH lightness steps of 0.001 from the accent's own lightness: the first step that
  // reads on both grounds.
  const dark = fitLightness(accent, grounds, 4.5, 'light');
  const lifted = oklchToHex({ ...x, l: hexToOklch(scale.step[30]).l });
  return {
    light: { 'link-visited': dark, 'link-inverse-visited': lifted },
    dark: { 'link-visited': lifted, 'link-inverse-visited': accent },
  };
}

// The pairs the build checks, in both themes: [foreground, grounds, minimum ratio]. A ground
// written `a@b` is the rgba token a laid over b (Carbon's chat-button-hover is translucent); an
// rgba foreground is laid over its ground. Every token the palette builds is listed against the
// grounds it is drawn on (scripts/palette.test.mjs checks that none is missing).
export const CONTRAST_PAIRS = [
  ['text-primary', ['background', 'layer-01', 'layer-02', 'field-01'], 4.5],
  ['text-secondary', ['background', 'layer-01', 'layer-02', 'field-01'], 4.5],
  ['text-helper', ['background', 'layer-01', 'layer-02'], 4.5],
  ['text-error', ['background', 'layer-01'], 4.5],
  ['link-primary', ['background', 'layer-01', 'layer-02'], 4.5],
  ['link-primary-hover', ['background', 'layer-01'], 4.5],
  ['link-secondary', ['background', 'layer-01', 'layer-02'], 4.5],
  ['link-visited', ['background', 'layer-01', 'layer-02', ...VISITED_GROUNDS], 4.5],
  ['link-inverse', ['background-inverse'], 4.5],
  ['link-inverse-hover', ['background-inverse'], 4.5],
  ['link-inverse-visited', ['background-inverse'], 4.5],
  ['text-on-color', ['button-primary', 'button-primary-hover', 'button-primary-active', 'background-brand', 'button-danger-primary'], 4.5],
  // Carbon draws the label of a hovered or pressed tertiary button in text-inverse (_button.scss).
  ['text-inverse', ['button-tertiary-hover', 'button-tertiary-active'], 4.5],
  ['text-primary', ['highlight'], 4.5],
  ['focus', ['background', 'layer-01', 'layer-02'], 3],
  ['focus-inverse', ['background-inverse'], 3],
  ['interactive', ['background', 'layer-01', 'layer-02'], 3],
  ['border-interactive', ['background', 'layer-01', 'layer-02'], 3],
  ['icon-interactive', ['background', 'layer-01', 'layer-02'], 3],
  ['button-tertiary', ['background', 'layer-01'], 3],
  ['chat-button', ['background', 'layer-01', 'layer-02'], 4.5],
  ['chat-button-text-hover', ['chat-button-hover@background', 'chat-button-hover@layer-01'], 4.5],
  ['chat-avatar-user', ['background', 'layer-01', 'layer-02'], 3],
  // The tertiary action of a high-contrast actionable notification, on its background-inverse
  // ground (_actionable-notification.scss), and its label on the hover and pressed fills.
  ['notification-action-tertiary-inverse', ['background-inverse'], 4.5],
  ['notification-action-tertiary-inverse-text', ['notification-action-tertiary-inverse-hover', 'notification-action-tertiary-inverse-active'], 4.5],
  ['border-strong-01', ['background', 'layer-01'], 3],
  ['icon-primary', ['background', 'layer-01'], 3],
  ['icon-secondary', ['background', 'layer-01'], 3],
  ['star', ['background', 'layer-01'], 3],
  ['support-success', ['background', 'layer-01'], 3],
  ['support-warning', ['background', 'layer-01'], 3],
  ['support-error', ['background', 'layer-01'], 3],
  ['text-placeholder', ['field-01'], 4.5],
];

// The tokens of a ground: 'a@b' -> ['a', 'b'].
export const groundTokens = (ground) => ground.split('@');

// The opaque colour of a ground: a hex token, or the rgba token a laid over the hex token b.
export function groundColour(tokens, ground) {
  const [top, base] = groundTokens(ground);
  const value = (n) => { if (!(n in tokens)) throw new Error(`contrast: no token ${n}`); return tokens[n]; };
  if (base === undefined) {
    if (!/^#[0-9a-f]{6}$/i.test(value(top))) throw new Error(`contrast: ground ${top} is ${value(top)}; name what it is drawn on (${top}@<ground>)`);
    return value(top).toLowerCase();
  }
  return over(value(top), value(base));
}

// One entry per theme, pair and ground; no pair is skipped (an uncomputable one throws). `brand`
// marks a pair whose foreground or ground the brand set (a token in `changed`).
export function contrastReport(all, changed, pairs = CONTRAST_PAIRS) {
  const report = [];
  for (const id of ['dark', 'light']) for (const [fg, grounds, min] of pairs) for (const g of grounds) {
    if (!(fg in all[id])) throw new Error(`contrast: no token ${fg}`);
    const ground = groundColour(all[id], g);
    const r = contrast(over(all[id][fg], ground), ground);
    const brand = [fg, ...groundTokens(g)].some((n) => n in changed[id]);
    report.push({ theme: id, fg, ground: g, ratio: Math.round(r * 100) / 100, min, ok: r >= min, brand });
  }
  return report;
}

// ---------------------------------------------------------------- logo colours (pklnx/design-system-legacy#91)
// A colour of brand.json `logo` is a hex, a palette key ("indigo"), the name of another colour
// in `scope` (an app-icon mode's own keys and its tile's top, bottom and deep), or a path into
// `logo` ("tiles.dokumentum.deep"). The same rules as colour() in scripts/logo_icons.py.
export function logoColour(brand, value, scope) {
  const seen = [];
  for (;;) {
    if (typeof value !== 'string') throw new Error(`not a colour: ${JSON.stringify(value)}`);
    if (value.startsWith('#')) {
      hexToRgb(value);
      return value.toLowerCase();
    }
    if (seen.includes(value)) throw new Error(`colour reference loop: ${[...seen, value].join(' -> ')}`);
    seen.push(value);
    if (brand.palette[value]) return brand.palette[value].hex.toLowerCase();
    if (scope && Object.hasOwn(scope, value)) { value = scope[value]; continue; }
    let node = brand.logo;
    for (const part of value.split('.')) {
      if (!node || typeof node !== 'object' || !Object.hasOwn(node, part)) throw new Error(`unknown logo colour ${value}`);
      node = node[part];
    }
    value = node;
    scope = undefined;
  }
}
