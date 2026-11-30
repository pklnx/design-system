// The pklnx logos of pklnx/design-system-legacy#91 (part 1, pklnx/design-system-legacy#102) against the reference values of the plan
// on pklnx/design-system-legacy#91 (comment 7123997238): the geometry in theme/logo-geometry.json (the wordmark with the
// star as its dot, the three plates of the mark, the lockup), the plates against the approved
// mask construction, the app icons of scripts/logo_icons.py, the flat-file rules and the
// contrast of the tile. The expected values are copied from the plan, never computed by the
// scripts under test. No network; renders with @resvg/resvg-js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { contrast } from './palette.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const geo = JSON.parse(read('theme/logo-geometry.json'));
const LOGOS = 'project/assets/Logos';

// ---------------------------------------------------------------- reference values (plan of pklnx/design-system-legacy#91)

const PLATES = [ // mark.plates: top, middle, bottom
  'M32.54 6.93 L58.54 19.93 A1.2 1.2 0 0 1 58.54 22.07 L32.54 35.07 A1.2 1.2 0 0 1 31.46 35.07 L5.46 22.07 A1.2 1.2 0 0 1 5.46 19.93 L31.46 6.93 A1.2 1.2 0 0 1 32.54 6.93 Z',
  'M12.08 27.62 L5.46 30.93 A1.2 1.2 0 0 0 5.46 33.07 L31.46 46.07 A1.2 1.2 0 0 0 32.54 46.07 L58.54 33.07 A1.2 1.2 0 0 0 58.54 30.93 L51.92 27.62 L33.43 36.86 A3.2 3.2 0 0 1 30.57 36.86 Z',
  'M12.08 38.62 L5.46 41.93 A1.2 1.2 0 0 0 5.46 44.07 L31.46 57.07 A1.2 1.2 0 0 0 32.54 57.07 L58.54 44.07 A1.2 1.2 0 0 0 58.54 41.93 L51.92 38.62 L33.43 47.86 A3.2 3.2 0 0 1 30.57 47.86 Z',
];
const WORD_STAR = 'M317.48 -40 L322.52 -40 L327.14 -26.14 L341 -21.52 L341 -16.48 L327.14 -11.86 L322.52 2 L317.48 2 L312.86 -11.86 L299 -16.48 L299 -21.52 L312.86 -26.14 Z';
const WORD_VIEWBOX = '6.9 -74 628.6 94';
const LOCKUP_TRANSFORM = 'translate(-215.33 -122.83) scale(2.6667)';
// The approved mask construction (draft gen12, hh 13, step 11, centred): base diamonds with a
// stroke of 2.4 and round joins; each lower plate masked by the plate above with a stroke of 6.4.
const diamond = (y) => `M32 ${y - 13} L58 ${y} L32 ${y + 13} L6 ${y} Z`;
const MASK_CONSTRUCTION = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="1024" height="1024"><defs>${
  [[1, 21], [2, 32]].map(([i, y]) => `<mask id="m${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64"><rect width="64" height="64" fill="#fff"/><path d="${diamond(y)}" fill="#000" stroke="#000" stroke-width="6.4" stroke-linejoin="round"/></mask>`).join('')
}</defs>${[[43, 'm2'], [32, 'm1'], [21, null]].map(([y, m]) => `<path d="${diamond(y)}" fill="#000" stroke="#000" stroke-width="2.4" stroke-linejoin="round"${m ? ` mask="url(#${m})"` : ''}/>`).join('')}</svg>`;
// Left side bearings of p and s in IBM Plex Mono SemiBold at font size 100 (hmtx: 69 and 54 of
// 1000 units, read with fontTools 4.67.0 from the font in node_modules).
const BEARING = { p: 6.9, s: 5.4 };
// The app-icon tiles and modes (plan, "App-icon modes"; pklnx tile #b8b4ff / #7a74e3 / #39348f).
const MODES = {
  default: { ground: ['#b8b4ff', '#7a74e3'], glyph: ['#ffffff', '#eef0ff'], frost: ['#ffffff', 0.55], shadow: '#39348f', highlight: 0.32 },
  dark: { ground: ['#2a2a2e', '#0f0f11'], glyph: ['#b8b4ff', '#7a74e3'], frost: ['#b8b4ff', 0.533], shadow: '#000000', highlight: 0.1 },
  tinted: { ground: ['#3a3a3e', '#1a1a1c'], glyph: ['#f2f2f7', '#b9b9c2'], frost: ['#ffffff', 0.35], shadow: '#000000', highlight: 0.1 },
};
const PKLNX_TILE_BOTTOM = '#7a74e3';

// ---------------------------------------------------------------- helpers

// A path as [command letters, numbers], for a comparison to ± 0.01.
const tokens = (d) => ({ letters: d.replace(/[^A-Za-z]/g, ''), numbers: (d.match(/-?\d*\.?\d+/g) || []).map(Number) });
function assertPathNear(actual, expected, message) {
  const a = tokens(actual), e = tokens(expected);
  assert.equal(a.letters, e.letters, `${message}: commands`);
  assert.equal(a.numbers.length, e.numbers.length, `${message}: number of coordinates`);
  a.numbers.forEach((v, i) => assert.ok(Math.abs(v - e.numbers[i]) <= 0.01 + 1e-9, `${message}: coordinate ${i} is ${v}, expected ${e.numbers[i]} ± 0.01`));
}
// The tight box of some SVG content in user units (resvg's path bounding box).
const bbox = (viewBox, body) => {
  const b = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`).getBBox();
  return { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height };
};
const outward = ({ x0, y0, x1, y1 }) => {
  const r = (v, up) => (up ? Math.ceil(v * 100 - 1e-2) : Math.floor(v * 100 + 1e-2)) / 100;
  const [a, b, c, d] = [r(x0, false), r(y0, false), r(x1, true), r(y1, true)];
  return [a, b, +(c - a).toFixed(2), +(d - b).toFixed(2)].join(' ');
};
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const elements = (svg, name) => [...svg.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => attrs(m[0]));
const stops = (svg, id) => {
  const grad = new RegExp(`<(linear|radial)Gradient id="${id}"[^>]*>([\\s\\S]*?)</\\1Gradient>`).exec(svg);
  assert.ok(grad, `gradient ${id}`);
  return [...grad[2].matchAll(/<stop [^>]*>/g)].map((m) => attrs(m[0]));
};

// ---------------------------------------------------------------- 2. geometry shape

test('logo-geometry.json: word (text, star, viewBox), mark (three plates), lockup; no bracket, no icon', () => {
  assert.deepEqual(Object.keys(geo).sort(), ['lockup', 'mark', 'word']);
  assert.deepEqual(Object.keys(geo.word).sort(), ['star', 'text', 'viewBox']);
  assert.deepEqual(Object.keys(geo.mark).sort(), ['plates', 'viewBox']);
  assert.deepEqual(Object.keys(geo.lockup).sort(), ['transform', 'viewBox']);
  assert.equal(geo.word.star, WORD_STAR, 'word.star: star_path(320, -19, 21, 21 x 0.34)');
  assert.equal(geo.mark.viewBox, '0 0 64 64');
  assert.equal(geo.mark.plates.length, 3);
  geo.mark.plates.forEach((d, i) => assertPathNear(d, PLATES[i], `mark.plates[${i}]`));
  assert.equal(geo.lockup.transform, LOCKUP_TRANSFORM);
});

// ---------------------------------------------------------------- 3. plates against the mask construction

test('the exact plates render as the approved mask construction (1024 px: no alpha differs by more than 128, at most 1 % differ)', () => {
  const exact = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="1024" height="1024">${geo.mark.plates.map((d) => `<path d="${d}" fill="#000"/>`).join('')}</svg>`;
  const a = new Resvg(exact).render().pixels;
  const b = new Resvg(MASK_CONSTRUCTION).render().pixels;
  let big = 0, any = 0;
  for (let i = 3; i < a.length; i += 4) {
    const d = Math.abs(a[i] - b[i]);
    if (d > 128) big++;
    if (d > 0) any++;
  }
  assert.equal(big, 0, `${big} pixels differ by more than half alpha`);
  assert.ok(any <= 0.01 * 1024 * 1024, `${any} pixels differ (anti-aliased edges only, at most 1 %)`);
});

// ---------------------------------------------------------------- 4. wordmark pens and viewBox

test('wordmark: pitch 59, p and s at pens 0 and 345, star between them, tight viewBox', () => {
  // build_logo.py joins the glyphs with " M"; inside a glyph the subpaths follow each other as "ZM".
  const glyphs = geo.word.text.split(' M').map((d, i) => (i ? `M${d}` : d));
  assert.equal(glyphs.length, 10, 'p k l n x s p a c e');
  const box = (d) => bbox('-100 -200 900 300', `<path d="${d}"/>`);
  assert.ok(Math.abs(box(glyphs[0]).x0 - (0 + BEARING.p)) <= 0.5, `p starts at pen 0: box x ${box(glyphs[0]).x0}`);
  assert.ok(Math.abs(box(glyphs[5]).x0 - (345 + BEARING.s)) <= 0.5, `s starts at pen 345: box x ${box(glyphs[5]).x0}`);
  // The second p is the first moved by its pen, 345 + 59: the same box, 404 units to the right.
  const p1 = box(glyphs[0]), p2 = box(glyphs[6]);
  assert.deepEqual([p2.x0 - 404, p2.y0, p2.x1 - 404, p2.y1].map((v) => +v.toFixed(2)), [p1.x0, p1.y0, p1.x1, p1.y1].map((v) => +v.toFixed(2)), 'the p of "space" at pen 404');
  const star = box(geo.word.star);
  assert.deepEqual([star.x0, star.x1].map((v) => +v.toFixed(2)), [299, 341], 'the star: 0.42 em wide, 0.04 em after the pitch of x');
  assert.equal(outward(bbox('-100 -200 900 300', `<path d="${geo.word.text}"/><path d="${geo.word.star}"/>`)), WORD_VIEWBOX, 'tight viewBox');
  assert.equal(geo.word.viewBox, WORD_VIEWBOX);
});

test('lockup: the plates 1.6 em wide, centred 0.375 em above the baseline, 0.575 em to the pen; tight viewBox', () => {
  const plates = geo.mark.plates.map((d) => `<path d="${d}"/>`).join('');
  const p = bbox('-400 -300 1200 600', `<g transform="${geo.lockup.transform}">${plates}</g>`);
  // The 60-unit box (x 2-62) is 160 units wide; the painted plates (x 4.8-59.2, y 6.8-57.2) sit inside it.
  assert.ok(Math.abs((p.y0 + p.y1) / 2 - -37.5) <= 0.02, `plates centred at ${(p.y0 + p.y1) / 2}`);
  assert.ok(Math.abs(-p.x1 - 57.47) <= 0.02, `painted plates end ${-p.x1} before the pen of p (0.575 em)`);
  assert.ok(Math.abs(-p.x1 + BEARING.p - 64.37) <= 0.02, `visible gap to the p ${-p.x1 + BEARING.p} (0.644 em)`);
  assert.equal(outward(bbox('-400 -300 1200 600', `<g transform="${geo.lockup.transform}">${plates}</g><path d="${geo.word.text}"/><path d="${geo.word.star}"/>`)), geo.lockup.viewBox);
});

// ---------------------------------------------------------------- 6. app icons

for (const [mode, want] of Object.entries(MODES)) {
  test(`pklnx-app-icon-${mode}.svg: the tile, highlight, shadow and rim of the plan, stroke only on the rim, unique ids`, () => {
    const svg = read(`${LOGOS}/pklnx-app-icon-${mode}.svg`);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 100 100" role="img" aria-label="pklnx\.space"><title>pklnx\.space<\/title>/);
    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `ids unique: ${ids}`);
    for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref), `url(#${ref}) is defined`);
    // 1. Ground and 2. highlight: the rounded tile twice.
    const rects = elements(svg, 'rect');
    assert.deepEqual(rects[0], { width: '100', height: '100', rx: '22.5', fill: 'url(#ground)' });
    assert.deepEqual(rects[1], { width: '100', height: '100', rx: '22.5', fill: 'url(#highlight)' });
    assert.deepEqual(stops(svg, 'ground').map((s) => s['stop-color']), want.ground, 'ground: top -> bottom');
    assert.match(svg, /<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">/);
    assert.deepEqual(stops(svg, 'glyph').map((s) => s['stop-color']), want.glyph, 'glyph fill: top -> bottom');
    assert.match(svg, /<radialGradient id="highlight" cx="0\.3" cy="0" r="1">/);
    assert.deepEqual(stops(svg, 'highlight').map((s) => [+s.offset, s['stop-color'], +s['stop-opacity']]), [[0, '#ffffff', want.highlight], [0.6, '#ffffff', 0]]);
    // 3. The glyph in a group with the shadow filter.
    assert.match(svg, /<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="2\.5" stdDeviation="2\.6" flood-color="([^"]+)" flood-opacity="0\.45"\/><\/filter>/);
    assert.equal(/flood-color="([^"]+)"/.exec(svg)[1], want.shadow, 'shadow colour');
    const group = /<g filter="url\(#shadow\)">([\s\S]*?)<\/g>/.exec(svg)?.[1];
    assert.ok(group, 'glyph group with the shadow');
    const paths = elements(group, 'path');
    assert.deepEqual(paths.slice(0, 2).map((p) => [p.d, p.fill, +p['fill-opacity'], p.opacity && +p.opacity]), [
      ['M50 48 L84 65 L50 82 L16 65 Z', want.frost[0], want.frost[1], 0.7],
      ['M50 34 L84 51 L50 68 L16 51 Z', want.frost[0], want.frost[1], undefined],
    ], 'the two back plates in the frost colour');
    assert.equal(paths[2].fill, 'url(#glyph)', 'the front plate in the glyph gradient');
    assert.deepEqual(paths[3], { d: paths[2].d, fill: 'url(#lit)', opacity: '0.9' }, 'the edge light on the same outline');
    const front = bbox('0 0 100 100', `<path d="${paths[2].d}"/>`);
    [front.x0, front.y0, front.x1, front.y1].forEach((v, i) => assert.ok(Math.abs(v - [13, 15, 87, 55][i]) <= 0.02, `the front plate(18) rounded by 3: box ${i} is ${v}`));
    assert.deepEqual(stops(svg, 'lit').map((s) => [+s.offset, s['stop-color'], +s['stop-opacity']]), [[0, '#ffffff', 0.9], [0.12, '#ffffff', 0]]);
    // 4. The rim, the only stroke.
    assert.deepEqual(rects[2], { x: '0.6', y: '0.6', width: '98.8', height: '98.8', rx: '22', fill: 'none', stroke: 'url(#rim)', 'stroke-width': '1.2' });
    assert.match(svg, /<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">/);
    assert.deepEqual(stops(svg, 'rim').map((s) => [+s.offset, s['stop-color'], +s['stop-opacity']]), [[0, '#ffffff', 0.7], [0.5, '#ffffff', 0.08], [1, '#ffffff', 0.35]]);
    assert.equal(rects.length, 3);
    assert.equal(svg.match(/\sstroke="/g).length, 1, 'stroke only on the rim');
    assert.doesNotMatch(svg, /rgba|#[0-9a-f]{8}\b|#[0-9a-f]{3}\b"/i, 'opacities as attributes, colours as #rrggbb');
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: 256 } }).render();
    assert.equal(png.width, 256);
  });
}

// ---------------------------------------------------------------- 7. flat files

// The flat logo files: single-coloured fills, no gradient, filter, opacity or stroke (outside a mask).
const FLAT = [
  ...['dark', 'light', 'black', 'white'].flatMap((v) => ['wordmark', 'mark', 'lockup'].map((k) => `${LOGOS}/pklnx-${k}-${v}.svg`)),
  `${LOGOS}/pklnx-favicon.svg`, `${LOGOS}/pklnx-avatar.svg`,
  'project/assets/Patterns/pattern-dark.svg', 'project/assets/Patterns/pattern-light.svg',
];
const FLAT_ELEMENTS = new Set(['svg', 'title', 'defs', 'mask', 'g', 'path', 'rect', 'circle']);
function flatProblems(svg) {
  const problems = [];
  const outside = svg.replace(/<mask\b[\s\S]*?<\/mask>/g, '');
  for (const [, name] of svg.matchAll(/<([a-zA-Z]+)\b/g)) if (!FLAT_ELEMENTS.has(name)) problems.push(`element <${name}>`);
  for (const [, v] of svg.matchAll(/\sfill="([^"]*)"/g)) if (!/^#[0-9a-f]{6}$/.test(v)) problems.push(`fill ${v}`);
  if (/\sstroke(-[a-z]+)?="/.test(outside)) problems.push('stroke outside a mask');
  if (/\s(fill-|stroke-)?opacity="|opacity:/.test(svg)) problems.push('opacity');
  if (/Gradient|<filter|filter=|url\(/.test(svg)) problems.push('gradient or filter');
  return problems;
}
test('flat files: only svg, title, defs, mask, g, path, rect, circle; hex fills; no gradient, filter, opacity or stroke', () => {
  for (const f of FLAT) assert.deepEqual(flatProblems(read(f)), [], f);
  // The check sees each kind of violation.
  const mark = read(`${LOGOS}/pklnx-mark-dark.svg`);
  assert.deepEqual(flatProblems(mark.replace('<path ', '<path opacity="0.5" ')), ['opacity']);
  assert.deepEqual(flatProblems(mark.replace('<path ', '<path stroke="#000000" ')), ['stroke outside a mask']);
  assert.deepEqual(flatProblems(mark.replace(/fill="#[0-9a-f]{6}"/, 'fill="url(#g)"')), ['fill url(#g)', 'gradient or filter']);
});

// ---------------------------------------------------------------- 8. contrast of the tile

test('the white plates on the pklnx tile (favicon, avatar) hold at least 3:1', () => {
  const ratio = contrast('#ffffff', PKLNX_TILE_BOTTOM);
  assert.ok(ratio >= 3, `#ffffff on ${PKLNX_TILE_BOTTOM}: ${ratio.toFixed(2)}`);
  for (const f of ['pklnx-favicon', 'pklnx-avatar']) {
    const svg = read(`${LOGOS}/${f}.svg`);
    const ground = elements(svg, f.endsWith('favicon') ? 'rect' : 'circle')[0].fill;
    assert.equal(ground, PKLNX_TILE_BOTTOM, `${f}: ground`);
  }
});
