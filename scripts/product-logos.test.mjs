// The product logos of pklnx/design-system-legacy#91 (part 2, pklnx/design-system-legacy#103) against the reference values of the plan
// on pklnx/design-system-legacy#91 (comment 7123997238): the files in project/assets/Logos/products and the product social
// images, their PNGs and manifest, the glyphs of the app icons, the flat marks and their small
// variants, the lockups, the favicons, the touch and maskable icons and dokumentum's Icon
// Composer layers. archivum's values are copied from the plan on #50 (revision 3, "Shapes of B"
// and "Colours"). The expected shapes, boxes and colours are copied from the plans, never computed
// by the scripts under test; palette colours are read by their key from theme/brand.json. No
// network; renders with @resvg/resvg-js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { decodeRGBA, ihdr, textChunks } from './png.mjs';
import { contrast, logoColour } from './palette.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIR = 'project/assets/Logos/products';
const SOCIAL = 'project/assets/Social';
const PRODUCTS = ['dokumentum', 'archivum'];
const read = (p) => readFileSync(path.join(ROOT, p));
const readText = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const brandJson = JSON.parse(readText('theme/brand.json'));
const tokens = JSON.parse(readText('theme/tokens.json'));
const PAL = (key) => brandJson.palette[key].hex.toLowerCase();
const INK = { light: logoColour(brandJson, brandJson.logo.light.ink), dark: logoColour(brandJson, brandJson.logo.dark.ink) };

// ---------------------------------------------------------------- reference values (plan of pklnx/design-system-legacy#91)

// The naming rule of products/: SVG kinds per product, and PNG kind -> [size, source SVG kind].
const THEMES = ['dark', 'light', 'black', 'white'];
const MODES = ['default', 'dark', 'tinted'];
const SVG_KINDS = [
  ...THEMES.map((t) => `mark-${t}`), 'mark-small-dark', 'mark-small-light', ...THEMES.map((t) => `lockup-${t}`), 'favicon',
  ...MODES.map((m) => `app-icon-${m}`), 'apple-touch-icon', 'icon-maskable',
];
const PNG_KINDS = {
  'favicon-32': [32, 'favicon'],
  'icon-192': [192, 'app-icon-default'],
  'icon-512': [512, 'app-icon-default'],
  'apple-touch-icon': [180, 'apple-touch-icon'],
  'icon-maskable-512': [512, 'icon-maskable'],
};
const SOCIAL_SIZE = [1280, 640];
// dokumentum's Icon Composer layers, bottom to top. archivum is a web app and has none (#50).
const LAYERS = { dokumentum: ['back', 'front', 'fold', 'lines', 'bookmark'] };

// Tile hues (top / bottom / deep, approved "Zuordnung 1") and the flat marks' colours (P2).
// archivum (#50): the orchid tile, its top the earlier orchid tile's top, its deep from
// dokumentum deep's lightness with orchid's hue.
const TILES = { dokumentum: ['#7d80dc', PAL('indigo'), '#262869'], archivum: ['#c88ae0', PAL('orchid'), '#4b125d'] };
const MARK = { dokumentum: { light: PAL('indigo'), dark: '#7d80dc' }, archivum: { light: PAL('orchid'), dark: '#c88ae0' } };
// The app-icon modes (plan, "App-icon modes") on a product's tile.
const modeValues = (p, mode) => {
  const [top, bottom, deep] = TILES[p];
  return {
    default: { ground: [top, bottom], glyph: ['#ffffff', '#eef0ff'], accent: bottom, cut: deep, frost: ['#ffffff', 0.55], shadow: deep, highlight: 0.32 },
    dark: { ground: ['#2a2a2e', '#0f0f11'], glyph: [top, bottom], accent: '#ffffff', cut: '#0f0f11', frost: [top, 0.533], shadow: '#000000', highlight: 0.1 },
    tinted: { ground: ['#3a3a3e', '#1a1a1c'], glyph: ['#f2f2f7', '#b9b9c2'], accent: '#1a1a1c', cut: '#1a1a1c', frost: ['#ffffff', 0.35], shadow: '#000000', highlight: 0.1 },
  }[mode];
};

const env = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
// The shapes of the plan ("App glyphs", 100-unit grid).
const S = {
  docBack: 'M34 12 H62 L78 28 V80 Q78 85 73 85 H34 Q29 85 29 80 V17 Q29 12 34 12 Z', docTurn: 'rotate(9 55 50)',
  docFront: 'M27 18 H56 L73 35 V84 Q73 89 68 89 H27 Q22 89 22 84 V23 Q22 18 27 18 Z',
  docFold: 'M56 18 V30 Q56 35 61 35 H73 Z', docFoldCut: 'M56 18 V30 Q56 35 61 35 H73 L73 37 H61 Q54 37 54 30 V18 Z',
  docLines: [[47, 33], [56, 33], [65, 33], [74, 22]].map(([y, w]) => [31, y, w, 4.5, 2.25]),
  docBookmark: 'M31 18 H43 V36 L37 31.5 L31 36 Z',
  // archivum, concept B "Archive tray" (plan of #50, revision 3).
  arcTray: 'M50 37 L84 54 L50 71 L16 54 Z',
  arcLower: 'M50.89 34.21 L76.89 47.21 A2 2 0 0 1 76.89 50.79 L50.89 63.79 A2 2 0 0 1 49.11 63.79 L23.11 50.79 A2 2 0 0 1 23.11 47.21 L49.11 34.21 A2 2 0 0 1 50.89 34.21 Z',
  arcUpper: 'M51.34 19.32 L77.34 32.32 A3 3 0 0 1 77.34 37.68 L51.34 50.68 A3 3 0 0 1 48.66 50.68 L22.66 37.68 A3 3 0 0 1 22.66 32.32 L48.66 19.32 A3 3 0 0 1 51.34 19.32 Z',
  arcFlap: 'M24 35 L50 22 L76 35 L50 41 Z',
  arcEdge: 'M25.02 36.94 L50 43.06 L74.98 36.94 L74.02 33.06 L50 38.94 L25.98 33.06 Z',
  // Concave at the rim's front corner: the small self-crossing loop there is filled (nonzero).
  arcFaces: 'M16.67 52.66 L50.67 69.66 A1.5 1.5 0 0 1 49.33 69.66 L83.33 52.66 A1.5 1.5 0 0 1 85.5 54 L85.5 65 A1.5 1.5 0 0 1 84.67 66.34 L50.67 83.34 A1.5 1.5 0 0 1 49.33 83.34 L15.33 66.34 A1.5 1.5 0 0 1 14.5 65 L14.5 54 A1.5 1.5 0 0 1 16.67 52.66 Z',
  arcFlatTray: 'M50.67 35.66 L84.67 52.66 A1.5 1.5 0 0 1 85.5 54 L85.5 65 A1.5 1.5 0 0 1 84.67 66.34 L50.67 83.34 A1.5 1.5 0 0 1 49.33 83.34 L15.33 66.34 A1.5 1.5 0 0 1 14.5 65 L14.5 54 A1.5 1.5 0 0 1 15.33 52.66 L49.33 35.66 A1.5 1.5 0 0 1 50.67 35.66 Z',
  arcFlatLower: 'M50.67 34.66 L76.67 47.66 A1.5 1.5 0 0 1 76.67 50.34 L50.67 63.34 A1.5 1.5 0 0 1 49.33 63.34 L23.33 50.34 A1.5 1.5 0 0 1 23.33 47.66 L49.33 34.66 A1.5 1.5 0 0 1 50.67 34.66 Z',
  arcFlatUpper: 'M50.67 20.66 L76.67 33.66 A1.5 1.5 0 0 1 76.67 36.34 L50.67 49.34 A1.5 1.5 0 0 1 49.33 49.34 L23.33 36.34 A1.5 1.5 0 0 1 23.33 33.66 L49.33 20.66 A1.5 1.5 0 0 1 50.67 20.66 Z',
  arcFlatEdge: 'M28.45 36.92 L50 43.08 L71.55 36.92 L70.45 33.08 L50 38.92 L29.55 33.08 Z',
  arcSmallTray: 'M16.22 11.55 L28.22 17.55 A0.5 0.5 0 0 1 28.5 18 L28.5 22 A0.5 0.5 0 0 1 28.22 22.45 L16.22 28.45 A0.5 0.5 0 0 1 15.78 28.45 L3.78 22.45 A0.5 0.5 0 0 1 3.5 22 L3.5 18 A0.5 0.5 0 0 1 3.78 17.55 L15.78 11.55 A0.5 0.5 0 0 1 16.22 11.55 Z',
  arcSmallLower: 'M16.22 11.55 L24.22 15.55 A0.5 0.5 0 0 1 24.22 16.45 L16.22 20.45 A0.5 0.5 0 0 1 15.78 20.45 L7.78 16.45 A0.5 0.5 0 0 1 7.78 15.55 L15.78 11.55 A0.5 0.5 0 0 1 16.22 11.55 Z',
  arcSmallUpper: 'M16.22 5.55 L24.22 9.55 A0.5 0.5 0 0 1 24.22 10.45 L16.22 14.45 A0.5 0.5 0 0 1 15.78 14.45 L7.78 10.45 A0.5 0.5 0 0 1 7.78 9.55 L15.78 5.55 A0.5 0.5 0 0 1 16.22 5.55 Z',
};
// The app glyph of each product in drawing order: [element, shape, transform, paint, opacity, lit].
const GLYPH = {
  dokumentum: [
    ['path', S.docBack, S.docTurn, 'frost', null, false],
    ['path', S.docFront, null, 'glyph', null, true],
    ['path', S.docFold, null, 'accent', 0.2, false],
    ...S.docLines.map((r) => ['rect', r, null, 'accent', 0.32, false]),
    ['path', S.docBookmark, null, 'accent', null, false],
  ],
  archivum: [
    ['path', S.arcTray, null, 'frost', 0.7, false],
    ['path', S.arcLower, null, 'frost', null, false],
    ['path', S.arcUpper, null, 'glyph', null, true],
    ['path', S.arcFlap, null, 'accent', 0.2, false],
    ['path', S.arcEdge, null, 'accent', null, false],
    ['path', S.arcFaces, null, 'glyph', null, true],
  ],
};
// The flat marks (gap 3, 100-unit grid) and small variants (gap 1, 32-unit grid): per layer its
// shape, transform, the shapes above that cut it, and its knockouts; the painted box
// (minx, miny, maxx, maxy) as the board sign-off reads it.
const FLAT = {
  dokumentum: {
    grid: 100, gap: 3, box: [22, 9, 81.2, 89], layers: [
      { d: S.docBack, t: S.docTurn, cuts: [S.docFront], holes: [] },
      { d: S.docFront, t: null, cuts: [], holes: [...S.docLines.map((r) => env(...r)), S.docBookmark, S.docFoldCut] },
    ],
  },
  archivum: {
    grid: 100, gap: 3, box: [14.5, 20.5, 85.5, 83.5], layers: [
      { d: S.arcFlatTray, t: null, cuts: [S.arcFlatLower], holes: [] },
      { d: S.arcFlatLower, t: null, cuts: [S.arcFlatUpper], holes: [] },
      { d: S.arcFlatUpper, t: null, cuts: [], holes: [S.arcFlatEdge] },
    ],
  },
};
const SMALL = {
  dokumentum: {
    grid: 32, gap: 1, box: [6, 4, 26, 28], layers: [
      { d: env(12, 4, 14, 20, 2), t: null, cuts: ['M8 8 H16 L22 14 V26 Q22 28 20 28 H8 Q6 28 6 26 V10 Q6 8 8 8 Z'], holes: [] },
      { d: 'M8 8 H16 L22 14 V26 Q22 28 20 28 H8 Q6 28 6 26 V10 Q6 8 8 8 Z', t: null, cuts: [], holes: ['M10 8 H14 V16 L12 14 L10 16 Z', env(10, 18, 8, 2, 1), env(10, 22, 6, 2, 1)] },
    ],
  },
  archivum: {
    grid: 32, gap: 1, box: [3.5, 5.5, 28.5, 28.5], layers: [
      { d: S.arcSmallTray, t: null, cuts: [S.arcSmallLower], holes: [] },
      { d: S.arcSmallLower, t: null, cuts: [S.arcSmallUpper], holes: [] },
      { d: S.arcSmallUpper, t: null, cuts: [], holes: [] },
    ],
  },
};
// The lockup (P5): 1.6 lockup units per mark unit, the painted box centred 0.375 em above the
// baseline, the name's pen 0.575 em after the painted right edge, pitch 0.59 em. Left side
// bearing of the first letter in IBM Plex Mono SemiBold at size 100 (hmtx of 1000: "d" 45,
// read with fontTools 4.67.0; "a" 56, read with fontTools 4.68.0), and the pairs of equal letters
// whose boxes are a multiple of the pitch apart ("archivum" repeats no letter).
const LOCKUP = { scale: 1.6, centre: -37.5, gap: 57.5, pitch: 59 };
const BEARING = { dokumentum: 4.5, archivum: 5.6 };
const SAME_LETTERS = { dokumentum: [[3, 8], [4, 9]], archivum: [] }; // u, m
// The maskable icon: one scale for all products, 3.9, fixed by maintainer decision (#19). A constant,
// not derived from the boxes, so a new product with a wider glyph fails the build instead of shrinking
// the existing icons. The binding limit is the rendered glyph with its shadow (test 8), not the box:
// dokumentum's box fits up to 4.116 (204.8 / 49.76), but at 4.0 its shadow reaches r 205.2. The
// farthest pixel the glyph changes (shadow included), measured when the icon was built at 3.9 (#19);
// archivum's measured in part 2 of #50 (its box corners are not painted: the farthest pixels are the
// shadow below the tray's left and right corners, well inside the box's reach of 185.1).
const MASKABLE_SCALE = 3.9;
const SAFE_RADIUS = 204.8;
const MASKABLE_REACH = { dokumentum: 199.3, archivum: 157.4 };

// ---------------------------------------------------------------- helpers

const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const elements = (svg, name) => [...svg.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => attrs(m[0]));
const viewBox = (svg) => /viewBox="([^"]*)"/.exec(svg)[1].split(' ').map(Number);
const colours = (svg) => new Set([...svg.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase()));
const withoutMasks = (svg) => svg.replace(/<mask\b[\s\S]*?<\/mask>/g, '');
const stops = (svg, id) => {
  const grad = new RegExp(`<(linear|radial)Gradient id="${id}"[^>]*>([\\s\\S]*?)</\\1Gradient>`).exec(svg);
  assert.ok(grad, `gradient ${id}`);
  return [...grad[2].matchAll(/<stop [^>]*>/g)].map((m) => attrs(m[0]));
};
// A path as [command letters, numbers], for a comparison to ± 0.01.
const pathTokens = (d) => ({ letters: d.replace(/[^A-Za-z]/g, ''), numbers: (d.match(/-?\d*\.?\d+/g) || []).map(Number) });
function assertPathNear(actual, expected, message) {
  assert.equal(typeof actual, 'string', `${message}: no path`);
  const a = pathTokens(actual), e = pathTokens(expected);
  assert.equal(a.letters, e.letters, `${message}: commands`);
  assert.equal(a.numbers.length, e.numbers.length, `${message}: number of coordinates`);
  a.numbers.forEach((v, i) => assert.ok(Math.abs(v - e.numbers[i]) <= 0.01 + 1e-9, `${message}: coordinate ${i} is ${v}, expected ${e.numbers[i]} ± 0.01`));
}
const render = (svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render();
// The box (minx, miny, maxx, maxy) in px of the pixels whose alpha exceeds `min`.
function paintedBox(img, min = 127) {
  const px = img.pixels;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (px[(y * img.width + x) * 4 + 3] <= min) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    }
  }
  return [x0, y0, x1, y1];
}
const bbox = (vb, body) => {
  const b = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`).getBBox();
  return [b.x, b.y, b.x + b.width, b.y + b.height];
};
const outward = ([x0, y0, x1, y1]) => {
  const r = (v, up) => (up ? Math.ceil(v * 100 - 1e-2) : Math.floor(v * 100 + 1e-2)) / 100;
  const [a, b, c, d] = [r(x0, false), r(y0, false), r(x1, true), r(y1, true)];
  return [a, b, +(c - a).toFixed(2), +(d - b).toFixed(2)];
};
const luminance = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The flat mark in an SVG: its masks by id, and its layers (a group with a mask and one filled path,
// or one filled path) in document order. Returns the layers as { d, t, fill, cuts, gap, holes }.
// The mark is the run of layers that starts with a masked group (every product's bottom layer is
// cut); a bare path right after it is a layer too (archivum's small upper letter has neither cut
// nor knockout), while the lockup's name and the social image's text sit in groups of their own.
const MASKED = /<g mask="url\(#([^)]+)\)">(<path [^>]*\/>)<\/g>/;
const LAYER_RUN = new RegExp(`${MASKED.source}(?:${MASKED.source}|<path [^>]*\\/>)*`, 'g');
function flatLayers(svg) {
  const masks = {};
  for (const [, id, body] of svg.matchAll(/<mask id="([^"]+)"[^>]*>([\s\S]*?)<\/mask>/g)) masks[id] = body;
  const layers = [];
  const runs = [...withoutMasks(svg).matchAll(LAYER_RUN)].map((r) => r[0]);
  for (const m of runs.join('').matchAll(/<g mask="url\(#([^)]+)\)">(<path [^>]*\/>)<\/g>|(<path [^>]*\/>)/g)) {
    if (m[3]) {
      const own = attrs(m[3]);
      layers.push({ d: own.d, t: own.transform ?? null, fill: own.fill, cuts: [], holes: [], rect: [] });
      continue;
    }
    const own = attrs(m[2]);
    const body = masks[m[1]];
    assert.ok(body !== undefined, `mask ${m[1]} is defined`);
    const cuts = elements(body, 'path').filter((p) => p.stroke);
    const holes = elements(body, 'path').filter((p) => !p.stroke);
    layers.push({ d: own.d, t: own.transform ?? null, fill: own.fill, cuts, holes, rect: elements(body, 'rect') });
  }
  return layers;
}
function assertFlat(svg, spec, fill, message) {
  const layers = flatLayers(svg);
  assert.equal(layers.length, spec.layers.length, `${message}: layers`);
  spec.layers.forEach((want, i) => {
    const got = layers[i];
    assertPathNear(got.d, want.d, `${message} layer ${i}`);
    assert.equal(got.t, want.t, `${message} layer ${i}: transform`);
    assert.equal(got.fill, fill, `${message} layer ${i}: colour`);
    assert.equal(got.cuts.length, want.cuts.length, `${message} layer ${i}: cut by the layers above`);
    got.cuts.forEach((c, j) => {
      assertPathNear(c.d, want.cuts[j], `${message} layer ${i} cut ${j}`);
      assert.deepEqual([c.fill, c.stroke, Number(c['stroke-width']), c['stroke-linejoin']], ['#000000', '#000000', 2 * spec.gap, 'round'], `${message} layer ${i} cut ${j}: a black stroke of 2 x gap, round joins`);
    });
    assert.equal(got.holes.length, want.holes.length, `${message} layer ${i}: knockouts`);
    got.holes.forEach((h, j) => {
      assertPathNear(h.d, want.holes[j], `${message} layer ${i} knockout ${j}`);
      assert.equal(h.fill, '#000000', `${message} layer ${i} knockout ${j}: black`);
    });
    if (want.cuts.length || want.holes.length) assert.deepEqual(got.rect, [{ width: String(spec.grid), height: String(spec.grid), fill: '#ffffff' }], `${message} layer ${i}: the mask's white ground`);
  });
}

// The flat files' rules: only these elements, hex fills, no gradient, filter, opacity, or stroke
// outside a mask; `url(` only as the mask of a group, naming a mask of the file; mask contents
// only black and white; one colour for the visible shapes.
const FLAT_ELEMENTS = new Set(['svg', 'title', 'defs', 'mask', 'g', 'path', 'rect', 'circle']);
function flatProblems(svg) {
  const problems = [];
  const outside = withoutMasks(svg);
  const ids = [...svg.matchAll(/<mask id="([^"]+)"/g)].map((m) => m[1]);
  for (const [, name] of svg.matchAll(/<([a-zA-Z]+)\b/g)) if (!FLAT_ELEMENTS.has(name)) problems.push(`element <${name}>`);
  for (const [, v] of svg.matchAll(/\sfill="([^"]*)"/g)) if (!/^#[0-9a-f]{6}$/.test(v)) problems.push(`fill ${v}`);
  if (/\sstroke(-[a-z]+)?="/.test(outside)) problems.push('stroke outside a mask');
  if (/\s(fill-|stroke-)?opacity="|opacity:/.test(svg)) problems.push('opacity');
  if (/Gradient|<filter|filter=/.test(svg)) problems.push('gradient or filter');
  for (const m of svg.matchAll(/(\S+)="url\(([^)]*)\)"/g)) if (m[1] !== 'mask' || !ids.includes(m[2].slice(1))) problems.push(`${m[1]}=url(${m[2]})`);
  for (const [, body] of svg.matchAll(/<mask\b[^>]*>([\s\S]*?)<\/mask>/g)) {
    for (const c of colours(body)) if (c !== '#000000' && c !== '#ffffff') problems.push(`mask colour ${c}`);
  }
  return problems;
}

const productSvgs = PRODUCTS.flatMap((p) => SVG_KINDS.map((k) => `${DIR}/${p}-${k}.svg`));
const layerSvgs = Object.entries(LAYERS).flatMap(([p, ls]) => ls.map((l) => `${DIR}/${p}-icon-layer-${l}.svg`));
const EXPECTED_PNGS = Object.fromEntries(PRODUCTS.flatMap((p) => [
  ...Object.entries(PNG_KINDS).map(([kind, [size, src]]) => [`${DIR}/${p}-${kind}.png`, { width: size, height: size, source: `${DIR}/${p}-${src}.svg` }]),
  [`${SOCIAL}/${p}-social.png`, { width: SOCIAL_SIZE[0], height: SOCIAL_SIZE[1], source: `${SOCIAL}/${p}-social.svg` }],
]));
const manifest = JSON.parse(readText(`${DIR}/manifest.json`));

// ---------------------------------------------------------------- 1. the file set, 2. the manifest

test('products/ holds exactly the files of the naming rule, the Icon Composer layers, the manifest PNGs, manifest.json and README.md', () => {
  const pngs = Object.keys(EXPECTED_PNGS).filter((p) => p.startsWith(`${DIR}/`));
  const want = [...productSvgs, ...layerSvgs, ...pngs, `${DIR}/manifest.json`, `${DIR}/README.md`].map((p) => path.basename(p)).sort();
  assert.deepEqual(readdirSync(path.join(ROOT, DIR)).sort(), want);
});

test('the manifest lists exactly the expected PNGs with their sources and sizes (no dark or tinted PNGs)', () => {
  const listed = Object.fromEntries(manifest.pngs.map((e) => [e.path, { width: e.width, height: e.height, source: e.source }]));
  assert.equal(manifest.pngs.length, Object.keys(listed).length, 'a PNG is listed twice');
  assert.deepEqual(listed, EXPECTED_PNGS);
  assert.match(manifest.renderer, /^@resvg\/resvg-js 2\.6\.2$/);
});

test('every manifest PNG exists, has its size, and was rendered from the current SVG', () => {
  for (const e of manifest.pngs) {
    assert.ok(existsSync(path.join(ROOT, e.path)), `missing: ${e.path}`);
    const png = read(e.path);
    const h = ihdr(png);
    assert.deepEqual([h.width, h.height], [e.width, e.height], `${e.path}: IHDR size`);
    const named = /-(\d+)\.png$/.exec(e.path);
    if (named) assert.equal(h.width, Number(named[1]), `${e.path}: size in the file name`);
    const svgSha = sha256(read(e.source));
    assert.equal(textChunks(png)['pklnx:source-sha256'], svgSha, `${e.path} is stale: render it again (node scripts/render_pngs.mjs)`);
    assert.equal(e.sourceSha256, svgSha, `${e.path}: manifest source sha256`);
    assert.equal(sha256(png), e.sha256, `${e.path}: manifest sha256`);
  }
});

test('the products README\'s "Files" table names exactly the files in products/ (P = dokumentum or archivum)', () => {
  const text = readText(`${DIR}/README.md`);
  const section = /\n## Files\n([\s\S]*?)\n## /.exec(text)?.[1];
  assert.ok(section, 'a "## Files" section');
  const named = new Set();
  for (const line of section.split('\n').filter((l) => l.startsWith('| `'))) {
    const first = line.split('|')[1];
    for (const [, name] of first.matchAll(/`([^`]+)`/g)) {
      for (const n of name.startsWith('P-') ? PRODUCTS.map((p) => p + name.slice(1)) : [name]) named.add(n);
    }
  }
  assert.deepEqual([...named].sort(), readdirSync(path.join(ROOT, DIR)).sort());
});

// ---------------------------------------------------------------- 3. shapes, 7. app icons

// The glyph group of an app icon: [tag, attributes] of each element.
const glyphGroup = (svg) => {
  const g = /<g filter="url\(#shadow\)">([\s\S]*?)<\/g>/.exec(svg)?.[1];
  assert.ok(g, 'the glyph in a group with the shadow filter');
  return [...g.matchAll(/<(path|rect)\b[^>]*>/g)].map((m) => [m[1], attrs(m[0])]);
};
function assertGlyph(svg, p, mode, message) {
  const c = modeValues(p, mode);
  const got = glyphGroup(svg);
  const want = [];
  for (const [tag, shape, t, paint, alpha, lit] of GLYPH[p]) {
    const fill = { frost: { fill: c.frost[0], 'fill-opacity': String(c.frost[1]) }, glyph: { fill: 'url(#glyph)' }, accent: { fill: c.accent }, cut: { fill: c.cut } }[paint];
    want.push([tag, shape, t, { ...fill, ...(alpha === null ? {} : { opacity: String(alpha) }) }]);
    if (lit) want.push(['path', shape, null, { fill: 'url(#lit)', opacity: '0.9' }]);
  }
  assert.equal(got.length, want.length, `${message}: elements of the glyph`);
  want.forEach(([tag, shape, t, paint], i) => {
    const [gt, a] = got[i];
    assert.equal(gt, tag, `${message} element ${i}`);
    const { d, transform, x, y, width, height, rx, ...rest } = a;
    if (tag === 'path') {
      assertPathNear(d, shape, `${message} element ${i}`);
      assert.equal(transform ?? null, t, `${message} element ${i}: transform`);
    } else {
      assert.deepEqual([x, y, width, height, rx].map(Number), shape, `${message} element ${i}: rect`);
    }
    assert.deepEqual(rest, paint, `${message} element ${i}: paint`);
  });
}
function assertTileLook(svg, p, mode, message) {
  const c = modeValues(p, mode);
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, `${message}: ids unique: ${ids}`);
  for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref), `${message}: url(#${ref}) is defined`);
  assert.match(svg, /<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">/, `${message}: ground gradient`);
  assert.deepEqual(stops(svg, 'ground').map((s) => s['stop-color']), c.ground, `${message}: ground top -> bottom`);
  assert.deepEqual(stops(svg, 'glyph').map((s) => s['stop-color']), c.glyph, `${message}: glyph fill top -> bottom`);
  assert.match(svg, /<radialGradient id="highlight" cx="0\.3" cy="0" r="1">/, `${message}: highlight`);
  assert.deepEqual(stops(svg, 'highlight').map((s) => [+s.offset, s['stop-color'], +s['stop-opacity']]), [[0, '#ffffff', c.highlight], [0.6, '#ffffff', 0]], `${message}: highlight stops`);
  assert.deepEqual(stops(svg, 'lit').map((s) => [+s.offset, s['stop-color'], +s['stop-opacity']]), [[0, '#ffffff', 0.9], [0.12, '#ffffff', 0]], `${message}: edge light`);
  const filter = /<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="2\.5" stdDeviation="2\.6" flood-color="([^"]+)" flood-opacity="0\.45"\/><\/filter>/.exec(svg);
  assert.ok(filter, `${message}: the shadow filter`);
  assert.equal(filter[1], c.shadow, `${message}: shadow colour`);
  assert.doesNotMatch(svg, /rgba|#[0-9a-f]{8}\b|#[0-9a-f]{3}\b"/i, `${message}: opacities as attributes, colours as #rrggbb`);
  assertGlyph(svg, p, mode, message);
}

for (const p of PRODUCTS) {
  for (const mode of MODES) {
    test(`${p}-app-icon-${mode}.svg: the tile, highlight, shadow and rim of the plan, the glyph of the draft, stroke only on the rim`, () => {
      const svg = readText(`${DIR}/${p}-app-icon-${mode}.svg`);
      assert.match(svg, new RegExp(`^<svg xmlns="http://www\\.w3\\.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="${p}"><title>${p}</title>`));
      assertTileLook(svg, p, mode, `${p}-app-icon-${mode}`);
      const rects = elements(svg.replace(/<g filter[\s\S]*?<\/g>/, ''), 'rect');
      assert.deepEqual(rects, [
        { width: '100', height: '100', rx: '22.5', fill: 'url(#ground)' },
        { width: '100', height: '100', rx: '22.5', fill: 'url(#highlight)' },
        { x: '0.6', y: '0.6', width: '98.8', height: '98.8', rx: '22', fill: 'none', stroke: 'url(#rim)', 'stroke-width': '1.2' },
      ]);
      assert.deepEqual(stops(svg, 'rim').map((s) => [+s.offset, s['stop-color'], +s['stop-opacity']]), [[0, '#ffffff', 0.7], [0.5, '#ffffff', 0.08], [1, '#ffffff', 0.35]]);
      assert.equal(svg.match(/\sstroke="/g).length, 1, 'stroke only on the rim');
      assert.equal(render(svg, 256).width, 256);
    });
  }

  test(`${p}: the touch icon is the default look full bleed, the glyph at its tile position, no rim; the maskable icon the same on 512 at scale ${MASKABLE_SCALE}`, () => {
    const tile = readText(`${DIR}/${p}-app-icon-default.svg`);
    const glyph = /<g filter="url\(#shadow\)">[\s\S]*?<\/g>/.exec(tile)[0];
    const touch = readText(`${DIR}/${p}-apple-touch-icon.svg`);
    assert.match(touch, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100" /);
    assertTileLook(touch, p, 'default', `${p}-apple-touch-icon`);
    assert.deepEqual(elements(touch.replace(glyph, ''), 'rect'), [{ width: '100', height: '100', fill: 'url(#ground)' }, { width: '100', height: '100', fill: 'url(#highlight)' }], 'full bleed, no rim');
    assert.ok(touch.includes(`fill="url(#highlight)"/>${glyph}</svg>`), 'the glyph group of the tile, untransformed, last');
    assert.doesNotMatch(touch, /stroke/, 'no rim');
    const mask = readText(`${DIR}/${p}-icon-maskable.svg`);
    assert.match(mask, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 512 512" /);
    assertTileLook(mask, p, 'default', `${p}-icon-maskable`);
    assert.deepEqual(elements(mask.replace(glyph, ''), 'rect'), [{ width: '512', height: '512', fill: 'url(#ground)' }, { width: '512', height: '512', fill: 'url(#highlight)' }], 'full bleed, no rim');
    const [x0, y0, x1, y1] = FLAT[p].box;
    const t = new RegExp(`<g transform="translate\\((-?[\\d.]+) (-?[\\d.]+)\\) scale\\(([\\d.]+)\\)">${escape(glyph)}</g>`).exec(mask);
    assert.ok(t, 'the glyph group of the tile in a translate/scale group');
    const [tx, ty, s] = t.slice(1).map(Number);
    assert.equal(s, MASKABLE_SCALE, 'one scale for all products');
    assert.ok(Math.abs(tx + ((x0 + x1) / 2) * s - 256) <= 0.01 && Math.abs(ty + ((y0 + y1) / 2) * s - 256) <= 0.01, `the painted box centred: ${tx} ${ty}`);
    assert.doesNotMatch(mask, /stroke/, 'no rim');
  });
}

test(`maskable icons: the fixed scale ${MASKABLE_SCALE} keeps every painted box's half-diagonal inside r ${SAFE_RADIUS}`, () => {
  const fits = (s) => PRODUCTS.every((p) => { const [x0, y0, x1, y1] = FLAT[p].box; return (Math.hypot(x1 - x0, y1 - y0) / 2) * s <= SAFE_RADIUS; });
  assert.ok(fits(MASKABLE_SCALE));
});

// 8. Every pixel the glyph changes (the shadow included) lies inside the safe circle. The farthest
// one is pinned to the measured radius ± 0.5 px, so a change to the shadow is seen and measured again.
test('maskable icons: rendered with and without the glyph, every pixel that differs by more than 8 levels lies inside r 204.8', () => {
  for (const p of PRODUCTS) {
    const svg = readText(`${DIR}/${p}-icon-maskable.svg`);
    const bare = svg.replace(/<g transform="translate\([^)]*\) scale\([^)]*\)"><g filter="url\(#shadow\)">[\s\S]*?<\/g><\/g>/, '');
    assert.notEqual(bare, svg, `${p}: the glyph group`);
    const a = render(svg, 512).pixels, b = render(bare, 512).pixels;
    let far = 0, n = 0;
    for (let i = 0; i < 512 * 512; i++) {
      if (![0, 1, 2, 3].some((k) => Math.abs(a[i * 4 + k] - b[i * 4 + k]) > 8)) continue;
      n++;
      far = Math.max(far, Math.hypot((i % 512) + 0.5 - 256, Math.floor(i / 512) + 0.5 - 256));
    }
    assert.ok(n > 10000, `${p}: the glyph is missing (${n} pixels)`);
    assert.ok(far <= SAFE_RADIUS, `${p}: a pixel at r ${far.toFixed(1)} lies outside the safe circle`);
    assert.ok(Math.abs(far - MASKABLE_REACH[p]) <= 0.5, `${p}: the farthest changed pixel lies at r ${far.toFixed(1)}, measured ${MASKABLE_REACH[p]}`);
  }
});

// ---------------------------------------------------------------- 3. flat marks, 4. painted boxes, 5. colours

const FLAT_FILES = PRODUCTS.flatMap((p) => [
  ...THEMES.map((t) => [`${p}-mark-${t}`, FLAT[p], t]),
  ...['dark', 'light'].map((t) => [`${p}-mark-small-${t}`, SMALL[p], t]),
  ...THEMES.map((t) => [`${p}-lockup-${t}`, FLAT[p], t]),
  [`${p}-favicon`, SMALL[p], 'white'],
].map(([f, spec, t]) => [p, f, spec, t]));
const flatColour = (p, t) => ({ dark: MARK[p].dark, light: MARK[p].light, black: '#000000', white: '#ffffff' }[t]);

test('flat marks, small variants, lockups and favicons hold the plan\'s layers, cuts and knockouts in one colour per file', () => {
  for (const [p, f, spec, t] of FLAT_FILES) assertFlat(readText(`${DIR}/${f}.svg`), spec, flatColour(p, t), f);
  // The product social image holds the dark lockup.
  for (const p of PRODUCTS) assertFlat(readText(`${SOCIAL}/${p}-social.svg`), FLAT[p], MARK[p].dark, `${p}-social`);
});

test('flat files: only svg, title, defs, mask, g, path, rect, circle; hex fills; masks black and white; no gradient, filter, opacity or stroke outside a mask', () => {
  for (const [, f] of FLAT_FILES) assert.deepEqual(flatProblems(readText(`${DIR}/${f}.svg`)), [], f);
  // The check sees each kind of violation.
  const mark = readText(`${DIR}/dokumentum-mark-dark.svg`);
  assert.deepEqual(flatProblems(mark.replace('<g mask', '<g opacity="0.5" mask')), ['opacity']);
  assert.deepEqual(flatProblems(mark.replace('<g mask', '<path stroke="#000000" d="M0 0"/><g mask')), ['stroke outside a mask']);
  assert.deepEqual(flatProblems(mark.replace('stroke="#000000"', 'stroke="#123456"')), ['mask colour #123456']);
  assert.deepEqual(flatProblems(mark.replace(/mask="url\(#([^)]+)\)"/, 'mask="url(#nowhere)"')), ['mask=url(#nowhere)']);
});

test('the visible shapes of each flat file are in its one colour: logo.marks on light and dark, black or white in single colour; lockup names in logo ink', () => {
  for (const p of PRODUCTS) {
    for (const t of ['light', 'dark']) assert.equal(logoColour(brandJson, brandJson.logo.marks[p][t]), MARK[p][t], `brand.json logo.marks.${p}.${t}`);
  }
  for (const [p, f, , t] of FLAT_FILES) {
    const svg = withoutMasks(readText(`${DIR}/${f}.svg`));
    const want = new Set([flatColour(p, t)]);
    if (f.includes('-lockup-')) want.add({ dark: INK.dark, light: INK.light, black: '#000000', white: '#ffffff' }[t]);
    if (f.endsWith('-favicon')) want.add(TILES[p][1]);
    assert.deepEqual([...colours(svg)].sort(), [...want].sort(), `${f}: colours`);
  }
});

test('the declared painted boxes are the rendered ones (resvg at 1000 px, alpha above half, ± 1 px)', () => {
  for (const p of PRODUCTS) {
    for (const [file, spec] of [[`${p}-mark-light`, FLAT[p]], [`${p}-mark-small-light`, SMALL[p]]]) {
      const img = render(readText(`${DIR}/${file}.svg`), 1000);
      const got = paintedBox(img);
      const want = spec.box.map((v) => (v * 1000) / spec.grid);
      for (let i = 0; i < 4; i++) assert.ok(Math.abs(got[i] - want[i]) <= 1, `${file}: painted box ${got}, declared ${want}`);
    }
  }
});

test('favicons: a 32 x 32 tile with corners 7 in the tile\'s bottom colour, the small variant in white', () => {
  for (const p of PRODUCTS) {
    const svg = readText(`${DIR}/${p}-favicon.svg`);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 32 32" /);
    assert.deepEqual(elements(withoutMasks(svg), 'rect'), [{ width: '32', height: '32', rx: '7', fill: TILES[p][1] }], `${p}: tile`);
  }
});

// ---------------------------------------------------------------- 6. lockups

test('lockups: mark scale 1.6, painted box centred at -37.5, name pen = painted right edge + 57.5, pitch 59, tight viewBox', () => {
  for (const p of PRODUCTS) {
    const [x0, y0, x1, y1] = FLAT[p].box;
    for (const t of THEMES) {
      const f = `${p}-lockup-${t}`;
      const svg = readText(`${DIR}/${f}.svg`);
      const m = /<\/defs><g transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)">/.exec(svg);
      assert.ok(m, `${f}: the mark's group`);
      const [tx, ty, k] = m.slice(1).map(Number);
      assert.equal(k, LOCKUP.scale, `${f}: scale`);
      assert.ok(Math.abs(ty + ((y0 + y1) / 2) * k - LOCKUP.centre) <= 0.01, `${f}: painted box centred at ${ty + ((y0 + y1) / 2) * k}`);
      const n = /<g transform="translate\((-?[\d.]+) 0\)"><path fill="[^"]+" d="([^"]+)"\/><\/g><\/svg>/.exec(svg);
      assert.ok(n, `${f}: the name's group`);
      const pen = Number(n[1]);
      assert.ok(Math.abs(pen - (tx + x1 * k) - LOCKUP.gap) <= 0.01, `${f}: pen ${pen}, painted right edge ${tx + x1 * k}`);
      const glyphs = n[2].split(' M').map((d, i) => (i ? `M${d}` : d));
      assert.equal(glyphs.filter((g) => g).length, p.length, `${f}: one path per letter`);
      const box = (d) => bbox('-100 -200 1200 300', `<path d="${d}"/>`);
      assert.ok(Math.abs(box(glyphs[0])[0] - BEARING[p]) <= 0.5, `${f}: the first letter at pen 0 (box x ${box(glyphs[0])[0]})`);
      for (const [i, j] of SAME_LETTERS[p]) {
        const [a, b] = [box(glyphs[i]), box(glyphs[j])];
        assert.ok(Math.abs(b[0] - a[0] - (j - i) * LOCKUP.pitch) <= 0.01, `${f}: letters ${i} and ${j} are ${b[0] - a[0]} apart, pitch ${LOCKUP.pitch}`);
      }
      // Tight: the painted mark and the name, rounded outward.
      const name = bbox('-100 -200 2000 400', `<g transform="translate(${pen} 0)"><path d="${n[2]}"/></g>`);
      const tight = [Math.min(tx + x0 * k, name[0]), Math.min(ty + y0 * k, name[1]), Math.max(tx + x1 * k, name[2]), Math.max(ty + y1 * k, name[3])];
      assert.deepEqual(viewBox(svg), outward(tight), `${f}: tight viewBox`);
      assert.ok(Math.abs(tx + x0 * k) <= 0.01, `${f}: the viewBox starts at the painted left edge`);
    }
  }
});

// ---------------------------------------------------------------- 9. Icon Composer layers

// A rect with rx = height / 2 as the exact outline: two half circles joined by straight lines.
const capsule = ([x, y, w, h]) => `M${x + h / 2} ${y} H${x + w - h / 2} A${h / 2} ${h / 2} 0 0 1 ${x + w - h / 2} ${y + h} H${x + h / 2} A${h / 2} ${h / 2} 0 0 1 ${x + h / 2} ${y} Z`;
const LAYER_WANT = {
  back: { d: S.docBack, t: S.docTurn, fill: '#ffffff' },
  front: { d: S.docFront, t: null, fill: '#ffffff' },
  fold: { d: S.docFold, t: null, fill: PAL('indigo') },
  lines: { d: S.docLines.map(capsule).join(' '), t: null, fill: PAL('indigo') },
  bookmark: { d: S.docBookmark, t: null, fill: PAL('indigo') },
};
// pklnx/dokumentum scripts/check-project.py: each layer's root has exactly viewBox, width and
// height (ICON_LAYER_ROOT) and one group child; the fills carry no opacity (icon.json holds it).
const LAYER_ROOT = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><g transform="scale(10.24)">';
test('archivum (a web app) has no Icon Composer layer files', () => {
  assert.deepEqual(readdirSync(path.join(ROOT, DIR)).filter((f) => f.startsWith('archivum-icon-layer-')), []);
  assert.equal(LAYERS.archivum, undefined);
});

test('Icon Composer layers: five 1024 canvases with a bare root and one scale(10.24) group, one path each in white, white, indigo x3, no rect, mask or opacity', () => {
  for (const p of PRODUCTS.filter((x) => !LAYERS[x])) assert.ok(!readdirSync(path.join(ROOT, DIR)).some((f) => f.startsWith(`${p}-icon-layer-`)), `${p} has no layers`);
  const [bx0, by0, bx1, by1] = FLAT.dokumentum.box.map((v) => v * 10.24);
  for (const name of LAYERS.dokumentum) {
    const f = `${DIR}/dokumentum-icon-layer-${name}.svg`;
    const svg = readText(f);
    const want = LAYER_WANT[name];
    const m = new RegExp(`^${escape(LAYER_ROOT)}(<path [^>]*/>)</g></svg>\\n$`).exec(svg);
    assert.ok(m, `${f}: the bare root, one group, one path`);
    const a = attrs(m[1]);
    assert.deepEqual(Object.keys(a).sort(), ['d', 'fill', ...(want.t ? ['transform'] : [])].sort(), `${f}: path attributes`);
    assertPathNear(a.d, want.d, f);
    assert.equal(a.transform ?? null, want.t, `${f}: transform`);
    assert.equal(a.fill, want.fill, `${f}: fill`);
    assert.doesNotMatch(svg, /<rect|<mask|opacity/, `${f}: no rect, mask or opacity`);
    const box = paintedBox(render(svg, 1024), 0);
    assert.ok(box[0] >= bx0 - 1 && box[1] >= by0 - 1 && box[2] <= bx1 + 1 && box[3] <= by1 + 1, `${f}: painted box ${box} inside the glyph's box ${[bx0, by0, bx1, by1]} ± 1`);
  }
  // The lines layer is exactly the app icon's four rects (rx 2.25): rendered, no pixel differs by more than 2 levels.
  const rects = S.docLines.map(([x, y, w, h, r]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${PAL('indigo')}"/>`).join('');
  const a = render(`${LAYER_ROOT}${rects}</g></svg>`, 1024).pixels;
  const b = render(readText(`${DIR}/dokumentum-icon-layer-lines.svg`), 1024).pixels;
  let worst = 0;
  for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]));
  assert.ok(worst <= 2, `the lines layer differs from the rects by ${worst} levels`);
});

test('Icon Composer layers: stacked with the icon.json opacities of the products README, they render as the default app icon\'s glyph', () => {
  // The opacities the README gives icon.json (bottom to top): the frost .55, 1, the accents .2, .32 and 1.
  const OPACITY = { back: 0.55, front: 1, fold: 0.2, lines: 0.32, bookmark: 1 };
  const readme = readText(`${DIR}/README.md`);
  for (const [name, o] of Object.entries(OPACITY)) {
    assert.match(readme, new RegExp(`\\| \`dokumentum-icon-layer-${name}\\.svg\` \\|[^\\n]*\\| ${String(o).replace('0.', '\\.')} \\|`), `README: ${name} at ${o}`);
  }
  const inner = (name) => /<g transform="scale\(10\.24\)">([\s\S]*?)<\/g>/.exec(readText(`${DIR}/dokumentum-icon-layer-${name}.svg`))[1];
  const stacked = LAYERS.dokumentum.map((n) => `<g opacity="${OPACITY[n]}">${inner(n)}</g>`).join('');
  // The default glyph, flat: frost white at .55, the front white (its gradient ends near white), the accents indigo.
  const flatGlyph = GLYPH.dokumentum.map(([tag, shape, t, paint, alpha]) => {
    const fill = { frost: '#ffffff', glyph: '#ffffff', accent: PAL('indigo') }[paint];
    const o = paint === 'frost' ? 0.55 : alpha ?? 1;
    return tag === 'rect' ? `<rect x="${shape[0]}" y="${shape[1]}" width="${shape[2]}" height="${shape[3]}" rx="${shape[4]}" fill="${fill}" opacity="${o}"/>`
      : `<path d="${shape}"${t ? ` transform="${t}"` : ''} fill="${fill}" opacity="${o}"/>`;
  }).join('');
  const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400"><rect width="100" height="100" fill="${TILES.dokumentum[0]}"/>${body}</svg>`;
  const a = render(svg(stacked), 400).pixels, b = render(svg(flatGlyph), 400).pixels;
  let worst = 0;
  for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]));
  assert.ok(worst <= 2, `the stacked layers differ from the flat glyph by ${worst} levels`);
});

// ---------------------------------------------------------------- 10. contrast, 11. 16 px

test('contrast: the flat marks hold 3:1 on #ffffff (light) and #161616 (dark), white holds 3:1 on each tile\'s bottom', () => {
  for (const p of PRODUCTS) {
    for (const [t, ground] of [['light', '#ffffff'], ['dark', '#161616']]) {
      const r = contrast(MARK[p][t], ground);
      assert.ok(r >= 3, `${p} ${t}: ${MARK[p][t]} on ${ground} is ${r.toFixed(2)}`);
    }
    const r = contrast('#ffffff', TILES[p][1]);
    assert.ok(r >= 3, `${p}: white on ${TILES[p][1]} is ${r.toFixed(2)}`);
  }
});

// Renders an SVG (text) at 16 px with resvg and returns its pixels.
function px16(svg) {
  const img = render(svg, 16);
  assert.deepEqual([img.width, img.height], [16, 16]);
  return img.pixels;
}
// (L) The luminance of each pixel, times alpha.
function lum16(svg) {
  const px = px16(svg);
  return Array.from({ length: 256 }, (_, i) => luminance(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) * (px[i * 4 + 3] / 255));
}
function difference(a, b) {
  let n = 0;
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    const d = Math.abs(a[i] - b[i]);
    sum += d;
    if (d > 64) n++;
  }
  return { n, mean: sum / 256 };
}
// (C) The OKLab colour of each pixel, composited over black as lum16 multiplies by alpha
// (sRGB -> linear -> OKLab, Björn Ottosson's matrices).
const linear = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
function oklab(r, g, b) {
  const [R, G, B] = [r, g, b].map(linear);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
function lab16(svg) {
  const px = px16(svg);
  return Array.from({ length: 256 }, (_, i) => { const a = px[i * 4 + 3] / 255; return oklab(px[i * 4] * a, px[i * 4 + 1] * a, px[i * 4 + 2] * a); });
}
function deltaE(a, b) {
  let n = 0;
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    const d = Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1], a[i][2] - b[i][2]);
    sum += d;
    if (d > 0.10) n++;
  }
  return { n, mean: sum / 256 };
}
// A pair of favicons differs at 16 px if (L) or (C) holds:
// (L) luminance, the thresholds of pklnx/design-system-legacy#12: at least 48 pixels differ by more
//     than 64 levels and the mean difference is at least 30;
// (C) colour (#50, revision 3): at least 180 pixels differ by OKLab ΔE > 0.10 and the mean ΔE is at
//     least 0.11.
const LUMA = { n: 48, mean: 30 };
const COLOUR = { n: 180, mean: 0.11 };
function favicon16(a, b) {
  const L = difference(lum16(a), lum16(b));
  const C = deltaE(lab16(a), lab16(b));
  return { L, C, byL: L.n >= LUMA.n && L.mean >= LUMA.mean, byC: C.n >= COLOUR.n && C.mean >= COLOUR.mean };
}
const show = (r) => `(L) ${r.L.n} px, mean ${r.L.mean.toFixed(1)}; (C) ${r.C.n} px, mean ΔE ${r.C.mean.toFixed(4)}`;
// Measured with @resvg/resvg-js 2.6.2 (pinned exactly, so the margins do not drift with the
// renderer); the final files of #50 render the same as B's drafts:
//
//   pair                    (L) px > 64 / mean    (C) px ΔE > 0.10 / mean ΔE   passes
//   dokumentum / pklnx      70 / 55.9             213 / 0.1863                 (L) and (C)
//   archivum / dokumentum   71 / 43.3             193 / 0.1794                 (L) and (C)
//   archivum / pklnx        38 / 36.9             202 / 0.1363                 (C) only
//
// The luminance metric was built for tiles of different lightness. archivum's small variant is
// three stacked diamonds like the pklnx plates, on an orchid tile close in luminance to the pklnx
// tile but far in hue: at 16 px the two are told apart by colour, which (L) cannot see. (C)'s
// thresholds sit between the counter-proofs below and the real pairs: the orchid recolour of pklnx
// (hue only) reaches 160 px and 0.0875, archivum / pklnx 202 px and 0.1363, so (C) asks for the hue
// difference plus about 20 px of any difference beyond the hue. That can be a slight misregistration
// of the same shape: the pklnx plates in orchid moved by half a pixel pass (C) (review of #50). In
// effect (C) is a hue criterion with a small margin; the exact pins below keep the real pairs fixed. ΔE 0.10 is several times OKLab's
// just-noticeable difference (about 0.02). archivum is set apart from pklnx at 16 px mainly by its
// tile colour, which the brand rule forbids to change; in single colour it differs from the pklnx
// mark only by its tray faces. archivum against dokumentum's favicon recoloured to orchid still
// passes (L) with 69 px, mean 34.3: shape alone separates archivum from dokumentum, so that pair
// does not depend on (C).
const FAVICONS = {
  pklnx: 'project/assets/Logos/pklnx-favicon.svg',
  dokumentum: `${DIR}/dokumentum-favicon.svg`,
  archivum: `${DIR}/archivum-favicon.svg`,
};
const MEASURED_16 = {
  'dokumentum/pklnx': { L: [70, 55.9], C: [213, 0.1863] },
  'archivum/dokumentum': { L: [71, 43.3], C: [193, 0.1794] },
  'archivum/pklnx': { L: [38, 36.9], C: [202, 0.1363] },
};
test('16 px: the product and pklnx favicons differ pairwise (luminance (L) or colour (C)), at the measured values', () => {
  const svg = Object.fromEntries(Object.entries(FAVICONS).map(([k, f]) => [k, readText(f)]));
  for (const [pair, want] of Object.entries(MEASURED_16)) {
    const [a, b] = pair.split('/');
    const r = favicon16(svg[a], svg[b]);
    assert.ok(r.byL || r.byC, `${pair}: ${show(r)}`);
    assert.deepEqual([r.L.n, +r.L.mean.toFixed(1), r.C.n, +r.C.mean.toFixed(4)], [...want.L, ...want.C], `${pair}: measured ${show(r)}`);
  }
  // Shape alone: archivum against dokumentum's favicon on the orchid tile passes (L).
  const r = favicon16(svg.archivum, svg.dokumentum.replace(`fill="${PAL('indigo')}"`, `fill="${PAL('orchid')}"`));
  assert.ok(r.byL, `archivum / dokumentum in orchid: ${show(r)}`);
  assert.deepEqual([r.L.n, +r.L.mean.toFixed(1)], [69, 34.3], `archivum / dokumentum in orchid: measured ${show(r)}`);
});

// The counter-proofs: each fails both criteria, so (C) does not pass a copy or a recolour.
test('16 px: an identical copy, the pklnx favicon recoloured to orchid and archivum on the pklnx tile fail both (L) and (C)', () => {
  const pklnx = readText(FAVICONS.pklnx);
  const archivum = readText(FAVICONS.archivum);
  const pklnxTile = logoColour(brandJson, brandJson.logo.tiles.pklnx.bottom); // #7a74e3
  assert.ok(pklnx.includes(`fill="${pklnxTile}"`) && archivum.includes(`fill="${PAL('orchid')}"`), 'the tiles to recolour');
  const cases = {
    'copy / pklnx': [pklnx, { L: [0, 0], C: [0, 0] }],
    'pklnx in orchid / pklnx': [pklnx.replace(`fill="${pklnxTile}"`, `fill="${PAL('orchid')}"`), { L: [0, 21.0], C: [160, 0.0875] }],
    'archivum on the pklnx tile / pklnx': [archivum.replaceAll(`fill="${PAL('orchid')}"`, `fill="${pklnxTile}"`), { L: [36, 22.0], C: [74, 0.0703] }],
  };
  for (const [name, [svg, want]] of Object.entries(cases)) {
    const r = favicon16(svg, pklnx);
    assert.ok(!r.byL && !r.byC, `${name} passes: ${show(r)}`);
    assert.deepEqual([r.L.n, +r.L.mean.toFixed(1), r.C.n, +r.C.mean.toFixed(4)], [...want.L, ...want.C], `${name}: measured ${show(r)}`);
  }
});

// ---------------------------------------------------------------- 13. social images

test('product social images: the dark lockup with its 100-unit box 96 px high from y 184 at x 96; colours only from the tokens and logo.marks', () => {
  const D = tokens.dark;
  const tokenColours = ['background', 'border-subtle-00', 'text-primary', 'text-secondary', 'star'].map((t) => D[t].toLowerCase());
  for (const p of PRODUCTS) {
    const svg = readText(`${SOCIAL}/${p}-social.svg`);
    const lockup = readText(`${DIR}/${p}-lockup-dark.svg`);
    const body = lockup.slice(lockup.indexOf('</title>') + 8, -'</svg>\n'.length);
    const g = new RegExp(`<g transform="translate\\((-?[\\d.]+) (-?[\\d.]+)\\) scale\\(([\\d.]+)\\)">${escape(body)}</g>`).exec(svg);
    assert.ok(g, `${p}-social: the dark lockup, unchanged, in a translate/scale group`);
    const [lx, ly, s] = g.slice(1).map(Number);
    assert.equal(s, 0.6, `${p}-social: the 100-unit box (160 lockup units) 96 px high`);
    const [, ty] = /<\/defs><g transform="translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(body).slice(1).map(Number);
    assert.ok(Math.abs(ly + ty * s - 184) <= 0.01, `${p}-social: box top at ${ly + ty * s}`);
    assert.ok(Math.abs(lx + viewBox(lockup)[0] * s - 96) <= 0.01, `${p}-social: left edge at x 96`);
    const used = colours(withoutMasks(svg));
    for (const c of used) assert.ok([...tokenColours, MARK[p].dark, INK.dark].includes(c), `${p}-social: ${c} is neither a token nor the dark mark colour`);
    assert.ok(used.has(MARK[p].dark) && used.has(D['text-secondary'].toLowerCase()) && used.has(D.star.toLowerCase()), `${p}-social: mark, description and star`);
  }
});

test('social images: the description starts at x 96, wraps balanced, and stays inside the margin', () => {
  const cell = 0.6 * 28; // Plex Mono advance at 28 px
  for (const p of PRODUCTS) {
    const svg = readText(`${SOCIAL}/${p}-social.svg`);
    assert.deepEqual(viewBox(svg), [0, 0, 1280, 640]);
    // The description: one translated group per line, in text-secondary, no scale.
    const lines = [...svg.matchAll(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)"><path fill="([^"]+)" d="([^"]+)"\/><\/g>/g)]
      .filter((m) => m[3].toLowerCase() === tokens.dark['text-secondary'].toLowerCase());
    assert.equal(lines.length, 2, `${p}: two description lines`);
    const ends = [];
    for (const [, x, , , d] of lines) {
      assert.equal(Number(x), 96, `${p}: description x`);
      const right = 96 + bbox('-10 -100 1400 200', `<path d="${d}"/>`)[2];
      assert.ok(right <= 1216, `${p}: a description line ends at ${right.toFixed(1)}, past 1216`);
      assert.ok(right - 96 <= 64 * cell, `${p}: a line is longer than 64 characters`);
      ends.push(right - 96);
    }
    assert.equal(Number(lines[1][2]) - Number(lines[0][2]), 40, `${p}: line height`);
    // Balanced: the shorter line is at least 3/4 of the longer, so no lone "web UI." line.
    assert.ok(Math.min(...ends) >= 0.75 * Math.max(...ends), `${p}: unbalanced wrap (${ends.map((e) => e.toFixed(0)).join(' / ')} px)`);
  }
});

test('social images: nothing brighter than the dot grid lies outside x 64-1216, y 48-592', () => {
  for (const p of PRODUCTS) {
    const { width, height, data } = decodeRGBA(read(`${SOCIAL}/${p}-social.png`));
    assert.deepEqual([width, height], SOCIAL_SIZE);
    let bright = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (luminance(data[i], data[i + 1], data[i + 2]) <= 100) continue;
        bright++;
        assert.ok(x >= 64 && x < 1216 && y >= 48 && y < 592, `${p}: bright pixel at (${x}, ${y})`);
      }
    }
    assert.ok(bright > 5000, `${p}: lockup and text are missing (${bright} bright pixels)`);
  }
});

test('SVG hygiene: viewBox and title (the layers: a bare root); no text, style, script, links or embedded images', () => {
  const files = [...productSvgs, ...PRODUCTS.map((p) => `${SOCIAL}/${p}-social.svg`)];
  for (const f of [...files, ...layerSvgs]) {
    const svg = readText(f);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[^"]+"/, `${f}: viewBox`);
    if (!layerSvgs.includes(f)) assert.match(svg, /<title>[^<]+<\/title>/, `${f}: title`);
    // url() only as a fragment reference into the file itself, never an address.
    for (const [, ref] of svg.matchAll(/url\(([^)]*)\)/g)) assert.ok(ref.startsWith('#') && svg.includes(`id="${ref.slice(1)}"`), `${f}: url(${ref})`);
    for (const bad of ['<text', '<style', '<script', 'href', '<image', '<foreignObject', 'font']) {
      assert.ok(!svg.toLowerCase().includes(bad.toLowerCase()), `${f} contains ${bad}`);
    }
  }
});

// ---------------------------------------------------------------- the build's Python

test('requirements-logo.txt pins exact versions with hashes only', () => {
  const text = readText('scripts/requirements-logo.txt');
  const reqs = text.replace(/\\\n/g, ' ').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
  assert.deepEqual(reqs.map((l) => l.split(' ')[0]).sort(), ['brotli==1.2.1', 'fonttools==4.68.0']);
  for (const l of reqs) {
    const hashes = l.match(/--hash=sha256:[0-9a-f]{64}/g) ?? [];
    assert.ok(hashes.length > 0, `${l.split(' ')[0]}: no hashes`);
    assert.equal(l.trim().split(/\s+/).length, 1 + hashes.length, `${l.split(' ')[0]}: something besides hashes`);
  }
});

test('CI regenerates the logos with pinned Python and hashed requirements, then checks the tree', () => {
  const ci = readText('.github/workflows/ci.yml');
  const step = /- uses: actions\/setup-python@([0-9a-f]{40}) # v[\d.]+\n\s+with:\n\s+python-version: '3\.13'\n\n\s+- name: Install the Python packages of the logo scripts\n\s+run: \|\n\s+(pip install[^\n]*)\n\n\s+- name: Generated files are committed\n([\s\S]*?)(?=\n\s+- (?:name|uses):)/.exec(ci);
  assert.ok(step, 'setup-python pinned by SHA with python-version 3.13, then the pip step, then the step "Generated files are committed"');
  assert.equal(step[2], 'pip install --require-hashes --only-binary :all: -r scripts/requirements-logo.txt');
  const body = step[3];
  const order = ['npm run build:all', 'git status --porcelain', '::error::', 'exit 1'].map((c) => body.indexOf(c));
  assert.ok(order.every((i) => i >= 0), 'a command is missing from the step');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the commands are out of order');
});
