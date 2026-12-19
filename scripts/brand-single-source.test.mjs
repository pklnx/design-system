// The brand values live in one place each: the colours in theme/brand.json, the pklnx geometry in
// theme/logo-geometry.json (written by scripts/build_logo.py). Every built asset and the component
// bundle must carry exactly those values, and no build script or source file may carry a copy of
// its own (pklnx/design-system-legacy#23). Since pklnx/design-system-legacy#91 the logo colours are the palette of pklnx/design-system-legacy#90: a palette colour
// is written in brand.json `logo` as its key, never as its hex, and the star is left only as the
// wordmark's dot. The palette is checked the same way in the scripts, the sources and the
// hand-written files of the claude.ai design system under project/.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deriveScale, logoColour, visited } from './palette.mjs';
import { resolveFoundation } from './foundation.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const brandJson = JSON.parse(read('theme/brand.json'));
const geo = JSON.parse(read('theme/logo-geometry.json'));
const tokens = JSON.parse(read('theme/tokens.json'));
// ink, ground and star of `logo.light` / `logo.dark`, resolved to hex.
const resolve = (theme) => Object.fromEntries(Object.entries(brandJson.logo[theme]).map(([k, v]) => [k, logoColour(brandJson, v)]));
const brand = { light: resolve('light'), dark: resolve('dark') };
const PKLNX_TILE = Object.fromEntries(Object.entries(brandJson.logo.tiles.pklnx).map(([k, v]) => [k, logoColour(brandJson, v)]));

const LOGOS = 'project/assets/Logos';
const ICONS = 'project/assets/Icons';

// The <path> elements of an SVG as [{ fill, d }], in document order.
const paths = (svg) => [...svg.matchAll(/<path ([^>]*?)\/?>/g)].map((m) => ({
  fill: /fill="([^"]*)"/.exec(m[1])?.[1],
  d: /\sd="([^"]*)"/.exec(` ${m[1]}`)?.[1],
}));
const attr = (svg, tag, name) => new RegExp(`<${tag} [^>]*\\b${name}="([^"]*)"`).exec(svg)?.[1];
const carbonPurple = () => {
  const colors = require('@carbon/colors');
  return new Set(Object.entries(colors).filter(([k, v]) => /^purple\d+(Hover)?$/.test(k) && typeof v === 'string').map(([, v]) => v.toLowerCase()));
};
// Every string value of an object, with its path.
const leaves = (node, at = []) => (node && typeof node === 'object'
  ? Object.entries(node).flatMap(([k, v]) => leaves(v, [...at, k]))
  : [{ at: at.join('.'), value: node }]);

// ---------------------------------------------------------------- 1. logo colours from the palette

const scale = deriveScale(brandJson);
const vis = visited(brandJson, scale);
// The palette and every colour derived from it (scale steps, hovers, visited).
const derived = new Set([
  ...Object.values(brandJson.palette).map((c) => c.hex), ...Object.values(scale.step), ...Object.values(scale.hover),
  ...Object.values(vis.light), ...Object.values(vis.dark),
].map((v) => v.toLowerCase()));
// White, black and Carbon's Gray 100 and Gray 10 (ink and ground of the two themes) are no shades.
const NEUTRALS = new Set(['#ffffff', '#000000', '#161616', '#f4f4f4']);

test('brand.json `logo`: the star is a palette key (indigo, periwinkle), every colour a key or a hex outside the palette and Carbon Purple', () => {
  assert.equal(brandJson.logo.light.star, 'indigo');
  assert.equal(brandJson.logo.dark.star, 'periwinkle');
  assert.equal(brand.light.star, brandJson.palette.indigo.hex.toLowerCase());
  assert.equal(brand.dark.star, brandJson.palette.periwinkle.hex.toLowerCase());
  const purple = carbonPurple();
  assert.equal(purple.size, 20);
  const hexes = [];
  for (const { at, value } of leaves(brandJson.logo)) {
    if (/-opacity$/.test(at)) { assert.equal(typeof value, 'number', at); continue; }
    assert.equal(typeof value, 'string', at);
    if (value.startsWith('#')) {
      assert.match(value, /^#[0-9a-f]{6}$/, `${at}: #rrggbb`);
      assert.ok(!purple.has(value), `${at}: ${value} is Carbon Purple`);
      assert.ok(!derived.has(value), `${at}: ${value} is a palette colour or derived from it; write the palette key`);
      if (!NEUTRALS.has(value)) hexes.push([at, value]);
    } else {
      // A key or a reference: it must resolve (in a mode, against the tile and the mode's own keys).
      const mode = /^modes\.([^.]+)\./.exec(at)?.[1];
      const scope = mode ? { ...brandJson.logo.tiles.pklnx, ...brandJson.logo.modes[mode] } : undefined;
      assert.match(logoColour(brandJson, value, scope), /^#[0-9a-f]{6}$/, `${at}: ${value} resolves`);
    }
  }
  // Every shade is written once; a second use names the first.
  const seen = new Map();
  for (const [at, v] of hexes) {
    assert.ok(!seen.has(v), `${v} is written twice (${seen.get(v)}, ${at}); name the first`);
    seen.set(v, at);
  }
  assert.ok(hexes.length >= 13, `${hexes.length} shades`);
});

test('the star tokens of G100 and White (tokens.json, the CSS and Sass themes) are the resolved brand.json star colours', () => {
  assert.equal(tokens.dark.star, brand.dark.star);
  assert.equal(tokens.light.star, brand.light.star);
  const css = read('theme/pklnx-carbon.css');
  assert.ok(css.includes(`--pklnx-star: ${brand.light.star};`) && css.includes(`--pklnx-star: ${brand.dark.star};`), 'pklnx-carbon.css');
  const scss = read('theme/_index.scss');
  assert.ok(scss.includes(`$star-white: ${brand.light.star};`) && scss.includes(`$star-g100: ${brand.dark.star};`), '_index.scss');
});

// ---------------------------------------------------------------- 5. the pklnx files

const COLOURS = { dark: [brand.dark.ink, brand.dark.star], light: [brand.light.ink, brand.light.star], black: ['#000000', '#000000'], white: ['#ffffff', '#ffffff'] };
const word = (ink, dot) => [{ fill: ink, d: geo.word.text }, { fill: dot, d: geo.word.star }];
const plates = (fill) => geo.mark.plates.map((d) => ({ fill, d }));

test('the wordmark, mark and lockup SVGs carry the geometry in the brand.json colours (ink for the text, star for the dot and the plates)', () => {
  for (const [variant, [ink, dot]] of Object.entries(COLOURS)) {
    const files = {
      wordmark: [geo.word.viewBox, word(ink, dot)],
      mark: [geo.mark.viewBox, plates(dot)],
      lockup: [geo.lockup.viewBox, [...plates(dot), ...word(ink, dot)]],
    };
    for (const [kind, [viewBox, want]] of Object.entries(files)) {
      const file = `${LOGOS}/pklnx-${kind}-${variant}.svg`;
      const svg = read(file);
      assert.deepEqual(paths(svg), want, file);
      assert.equal(attr(svg, 'svg', 'viewBox'), viewBox, `${file}: viewBox`);
      if (kind === 'lockup') assert.equal(attr(svg, 'g', 'transform'), geo.lockup.transform, `${file}: the plates' transform`);
    }
  }
});

test('the favicon and the avatar are the plates in white on the pklnx tile (its bottom shade)', () => {
  for (const [name, ground] of [['pklnx-favicon', 'rect'], ['pklnx-avatar', 'circle']]) {
    const svg = read(`${LOGOS}/${name}.svg`);
    assert.deepEqual(paths(svg), plates('#ffffff'), name);
    assert.equal(attr(svg, ground, 'fill'), PKLNX_TILE.bottom, `${name}: ground`);
    assert.equal(attr(svg, 'g', 'transform'), 'translate(8 8) scale(0.75)', `${name}: plates on the tile`);
  }
});

// The pklnx Open Graph image and banner show the lockup where the wordmark stood (height 104 and
// 64 px); the products' images keep the pklnx wordmark at the bottom left in text-secondary.
test('social images: the pklnx images carry the lockup, the product images the wordmark, with the G100 star', () => {
  const D = tokens.dark;
  for (const [n, height] of [['pklnx-og-image', 104], ['pklnx-banner', 64]]) {
    const svg = read(`project/assets/Social/${n}.svg`);
    const g = new RegExp(`<g transform="translate\\(([-\\d.]+) ([-\\d.]+)\\) scale\\(([\\d.]+)\\)"><g transform="${geo.lockup.transform.replace(/[().]/g, '\\$&')}">`).exec(svg);
    assert.ok(g, `${n}: the lockup group`);
    const vb = geo.lockup.viewBox.split(' ').map(Number);
    assert.ok(Math.abs(Number(g[3]) * vb[3] - height) < 0.05, `${n}: lockup ${Number(g[3]) * vb[3]} px high`);
    const lockup = paths(svg).filter((p) => geo.mark.plates.includes(p.d) || p.d === geo.word.text || p.d === geo.word.star);
    assert.deepEqual(lockup, [...plates(brand.dark.star), ...word(D['text-primary'], D.star)], `${n}: plates and dot in the G100 star, text in text-primary`);
  }
  for (const n of ['dokumentum-social']) {
    const svg = read(`project/assets/Social/${n}.svg`);
    const own = paths(svg).filter((p) => geo.mark.plates.includes(p.d) || p.d === geo.word.text || p.d === geo.word.star);
    assert.deepEqual(own, word(D['text-secondary'], D.star), `${n}: the pklnx wordmark in text-secondary with the G100 star`);
  }
});

// ---------------------------------------------------------------- 13. pattern, 14. icons

const OLD_GEOMETRY = [ // the paths of the space-bar logo before pklnx/design-system-legacy#91; none may survive anywhere
  'M5.5 24.5 L5.5 51.5 L58.5 51.5 L58.5 24.5 L51.5 24.5 L51.5 44.5 L12.5 44.5 L12.5 24.5 Z', // mark.bracket
  'M30.2 13 L33.8 13 L37.1 22.9 L47 26.2 L47 29.8 L37.1 33.1 L33.8 43 L30.2 43 L26.9 33.1 L17 29.8 L17 26.2 L26.9 22.9 Z', // mark.star
  'M10.8 2 L13.2 2 L15.4 8.6 L22 10.8 L22 13.2 L15.4 15.4 L13.2 22 L10.8 22 L8.6 15.4 L2 13.2 L2 10.8 L8.6 8.6 Z', // icon.star
  'M328.14 -30.96 L331.86 -30.96 L335.26 -20.74', // word.star (start)
  'M-28.1 -6 L-28.1 40.5 L687.3 40.5', // word.bracket (start)
  'h6 v18 h36 v-18 h6 v24 h-48 z', // the cover's bracket cut-outs
];

test('the pattern tiles: two plate marks in the border-subtle-00 line colour and one in the star colour, no star', () => {
  for (const theme of ['dark', 'light']) {
    const file = `project/assets/Patterns/pattern-${theme}.svg`;
    const svg = read(file);
    const line = tokens[theme]['border-subtle-00'];
    assert.deepEqual(paths(svg), [...plates(line), ...plates(line), ...plates(tokens[theme].star)], file);
    assert.deepEqual([...svg.matchAll(/<g transform="([^"]+)">/g)].map((m) => m[1]), ['translate(8 8) scale(0.5)', 'translate(56 56) scale(0.5)', 'translate(64 12) scale(0.25)'], `${file}: transforms`);
    assert.equal(attr(svg, 'rect', 'fill'), tokens[theme].background, `${file}: ground`);
    assert.ok(!svg.includes(geo.word.star) && !OLD_GEOMETRY.some((d) => svg.includes(d)), `${file}: no star`);
  }
});

test('Icons: no star.svg; every icon is a Carbon icon in the light ink', () => {
  const icons = readdirSync(path.join(ROOT, ICONS)).filter((f) => f.endsWith('.svg'));
  assert.ok(!icons.includes('star.svg'), 'the star is no icon');
  assert.equal(icons.length, 14);
  for (const f of icons) {
    const fills = [...read(`${ICONS}/${f}`).matchAll(/fill="([^"]*)"/g)].map((m) => m[1]).filter((v) => v !== 'none');
    assert.ok(fills.length > 0 && fills.every((v) => v === brand.light.ink), `${f}: fills ${fills} are ${brand.light.ink}`);
  }
});

// ---------------------------------------------------------------- 9. the components

test('the component bundle renders Logo (wordmark, mark, lockup) from theme/logo-geometry.json; neither icon component has a star', () => {
  // Run the bundle as the browser does (window.React, window.ReactDOM) and render with react-dom/server.
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const context = { console, React, ReactDOM: require('react-dom') };
  context.window = context;
  vm.runInNewContext(read('project/components/bundle.js'), context);
  const { CarbonIcon, Icon, Logo } = context.Pklnx;
  const render = (C, props) => renderToStaticMarkup(React.createElement(C, props));
  const styled = (svg) => [...svg.matchAll(/<path ([^>]*?)\/?>/g)].map((m) => ({
    paint: /style="fill:([^"]*)"/.exec(m[1])?.[1] ?? /fill="([^"]*)"/.exec(m[1])?.[1], d: /\sd="([^"]*)"/.exec(` ${m[1]}`)?.[1],
  }));
  for (const mono of [false, true]) {
    const accent = mono ? 'currentColor' : 'var(--star)';
    const want = {
      wordmark: [geo.word.viewBox, [{ paint: 'currentColor', d: geo.word.text }, { paint: accent, d: geo.word.star }]],
      mark: [geo.mark.viewBox, geo.mark.plates.map((d) => ({ paint: accent, d }))],
      lockup: [geo.lockup.viewBox, [...geo.mark.plates.map((d) => ({ paint: accent, d })), { paint: 'currentColor', d: geo.word.text }, { paint: accent, d: geo.word.star }]],
    };
    for (const [variant, [viewBox, ps]] of Object.entries(want)) {
      const svg = render(Logo, { variant, mono });
      assert.equal(attr(svg, 'svg', 'viewBox'), viewBox, `Logo ${variant}: viewBox`);
      assert.deepEqual(styled(svg), ps, `Logo ${variant}${mono ? ' mono' : ''}: paths and paint`);
      if (variant === 'lockup') assert.equal(attr(svg, 'g', 'transform'), geo.lockup.transform, 'Logo lockup: the plates\' transform');
    }
  }
  assert.equal(render(CarbonIcon, { name: 'star' }), '', 'CarbonIcon renders nothing for star');
  assert.equal(render(Icon, { name: 'star' }), '', 'the library Icon renders nothing for star');
});

// ---------------------------------------------------------------- 10. no copies in the sources

// The sources: build scripts and src/ read the values, they do not spell them out. Scanned: the
// paths of theme/logo-geometry.json and the lockup transform, and every shade of brand.json `logo`
// (tiles, modes, cover) except white and black, which the app icons and single-colour files need,
// and Carbon's Gray 100 and Gray 10. The star colours are palette keys, so the palette test below
// covers their hex. Tests are not scanned: they hold the reference values of the plan.
test('no build script or source file spells out a path of theme/logo-geometry.json or a shade of brand.json `logo`', () => {
  const walk = (dir) => readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['fixtures', '__pycache__'].includes(e.name) ? [] : walk(`${dir}/${e.name}`)) : [`${dir}/${e.name}`]));
  const files = [...walk('scripts'), ...walk('src')].filter((f) => /\.(mjs|py|jsx|css|scss)$/.test(f) && !/\.test\.mjs$/.test(f));
  for (const f of ['scripts/build_icons.mjs', 'src/components.jsx', 'scripts/build_logo.py', 'scripts/logo_icons.py', 'scripts/build_assets.py', 'scripts/build_product_logos.py']) assert.ok(files.includes(f), `${f} is scanned`);
  const shades = [...new Set(leaves(brandJson.logo).map((l) => l.value).filter((v) => typeof v === 'string' && v.startsWith('#') && !NEUTRALS.has(v)))];
  assert.ok(shades.length >= 13, `${shades.length} shades`);
  const shapes = [geo.word.star, ...geo.mark.plates, geo.lockup.transform, ...OLD_GEOMETRY];
  for (const f of files) {
    const text = read(f).toLowerCase();
    for (const v of [...shades, ...shapes]) assert.ok(!text.includes(v.toLowerCase()), `${f} carries its own copy of ${v.slice(0, 40)}`);
  }
});

// ---------------------------------------------------------------- 11. the hand-written inline copies

// The hand-written previews inline the plates where an <img> or the Logo component cannot be used
// (mail clients, SVG patterns, the cover): each copy is checked against its source.
const tag = (svg, name) => [...svg.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => m[0]);
const patternCopy = (html, id) => {
  const body = new RegExp(`<pattern id="${id}"[^>]*>([\\s\\S]*?)</pattern>`).exec(html)?.[1] ?? '';
  return [...body.matchAll(/<g transform="([^"]+)">([\s\S]*?)<\/g>/g)].map((m) => ({ transform: m[1], paths: paths(m[2]).map((p) => p.d), cls: [...m[2].matchAll(/class="([^"]+)"/g)].map((c) => c[1]) }));
};
const patternFile = (theme) => {
  const svg = read(`project/assets/Patterns/pattern-${theme}.svg`);
  const line = tokens[theme]['border-subtle-00'];
  return [...svg.matchAll(/<g transform="([^"]+)">([\s\S]*?)<\/g>/g)].map((m) => ({ transform: m[1], paths: paths(m[2]).map((p) => p.d), cls: paths(m[2]).map((p) => (p.fill === line ? 'ln' : 'st')) }));
};

test('inline copies: the email signature mark, the BusinessCard and Pattern patterns and the Cover plates equal their sources', () => {
  const sig = read('project/components/EmailSignature/preview.html');
  const svg = /<svg [\s\S]*?<\/svg>/.exec(sig)?.[0];
  assert.deepEqual(paths(svg), plates(brand.light.star), 'EmailSignature: the plates in the light star colour');
  assert.equal(attr(svg, 'svg', 'viewBox'), geo.mark.viewBox);
  assert.deepEqual(patternCopy(read('project/components/BusinessCard/preview.html'), 'bc'), patternFile('dark'), 'BusinessCard: pattern-dark.svg');
  const pattern = read('project/components/Pattern/preview.html');
  assert.deepEqual(patternCopy(pattern, 'pk-d'), patternFile('dark'), 'Pattern: pattern-dark.svg');
  assert.deepEqual(patternCopy(pattern, 'pk-l'), patternFile('light'), 'Pattern: pattern-light.svg');
  const cover = read('project/components/Cover/preview.html');
  const groups = [...cover.matchAll(/<g class="([^"]+)" transform="([^"]+)">([\s\S]*?)<\/g>/g)];
  assert.equal(groups.length, 6, 'Cover: five cut-outs and the small mark');
  for (const [, cls, , body] of groups) assert.deepEqual(paths(body).map((p) => p.d), geo.mark.plates, `Cover ${cls}: mark.plates`);
  assert.deepEqual(groups.map((g) => [g[1], g[2]]), [
    ['cut', 'translate(232 40) scale(0.75)'], ['cut', 'translate(304 40) scale(0.75)'], ['ink-cut', 'translate(440 40) scale(0.75)'],
    ['star', 'translate(628 30) scale(0.375)'], ['cut', 'translate(616 52) scale(0.75)'], ['cut', 'translate(872 40) scale(0.75)'],
  ], 'Cover: the plates at the places of the bracket cut-outs, the small mark at the star');
});

// The cover's blocks (coordinator decision on pklnx/design-system-legacy#91, comment 7124614776): the palette instead of
// Carbon Purple, as --pk-cover-<block> from brand.json `logo.cover`, never as hex in the preview.
const COVER = {
  light: { brand: 'indigo', tint: 'lilac', highlight: 'lavender', accent: 'orchid' },
  dark: { brand: 'periwinkle', tint: 'indigo', highlight: '#262869', accent: '#c88ae0' },
};
test('Cover: the blocks take the palette of the decision table through --pk-cover-* in bundle.css', () => {
  const css = read('project/components/bundle.css');
  const hex = (v) => (v.startsWith('#') ? v : brandJson.palette[v].hex.toLowerCase());
  for (const [theme, selector] of [['dark', ':root,[data-theme="dark"]{color-scheme:dark;'], ['light', '[data-theme="light"]{color-scheme:light;']]) {
    const block = css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)));
    for (const [k, v] of Object.entries(COVER[theme])) {
      assert.equal(logoColour(brandJson, brandJson.logo.cover[theme][k]), hex(v), `brand.json logo.cover.${theme}.${k}`);
      assert.ok(block.includes(`--pk-cover-${k}:${hex(v)}`), `bundle.css ${theme}: --pk-cover-${k}`);
    }
  }
  const cover = read('project/components/Cover/preview.html');
  const rects = tag(cover, 'rect').map((r) => /class="([^"]+)"/.exec(r)[1]);
  assert.deepEqual(rects, ['brand', 'ink', 'tint', 'highlight', 'accent']);
  for (const k of Object.keys(COVER.light)) assert.ok(cover.includes(`.${k}{fill:var(--pk-cover-${k})}`), `Cover: .${k}`);
  assert.ok(cover.includes('.ink{fill:var(--text-primary)}'), 'Cover: the neutral block stays text-primary');
  assert.match(cover, /<p class="tag">The pklnx\.space design system: calm surfaces, one accent\.<\/p>/);
});

// pklnx/design-system-legacy#137 removed a product's tile and mark from brand.json `logo`; the dark cover's accent was a
// reference to that tile's top colour and is now written as its hex, so every rendered colour stays.
test('brand.json `logo`: the tiles of dokumentum and pklnx, the mark of dokumentum, the dark cover accent written as #c88ae0', () => {
  assert.deepEqual(Object.keys(brandJson.logo.tiles), ['dokumentum', 'pklnx', 'archivum']);
  assert.deepEqual(Object.keys(brandJson.logo.marks), ['dokumentum', 'archivum']);
  assert.equal(brandJson.logo.cover.dark.accent, '#c88ae0', 'a hex, not a reference');
  assert.equal(logoColour(brandJson, brandJson.logo.cover.dark.accent), COVER.dark.accent);
});

test('no hand-written project file holds a path of the removed star and bracket geometry', () => {
  const walk = (dir) => readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  const files = walk('project').filter((f) => /\.(md|html|css|js|ts|json|txt)$/.test(f) && !/bundle\.(js|css)$/.test(f));
  assert.ok(files.includes('project/components/Cover/preview.html'));
  for (const f of files) {
    const text = read(f);
    for (const d of OLD_GEOMETRY) assert.ok(!text.includes(d), `${f} holds ${d.slice(0, 30)}`);
  }
});

// ---------------------------------------------------------------- the palette (pklnx/design-system-legacy#90)

const walk = (dir) => readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['fixtures', '__pycache__'].includes(e.name) ? [] : walk(`${dir}/${e.name}`)) : [`${dir}/${e.name}`]));
// The hand-written text files of the claude.ai design system: READMEs, previews, the shared
// preview files, the type declarations and the asset index. Generated files are left out (the
// build writes them from brand.json), and so are the SVG and PNG assets, which the tests above
// check against brand.json.
const GENERATED = new Set([
  'project/tokens.json', 'project/tokens.css', 'project/components/bundle.css', 'project/components/bundle.js',
  'project/THIRD_PARTY_NOTICES.txt', 'project/fonts/OFL.txt', 'project/fonts/Inter-OFL.txt', 'project/assets/Logos/products/manifest.json',
]);
const handWritten = () => walk('project').filter((f) => /\.(md|html|css|js|ts|json|txt)$/.test(f) && !GENERATED.has(f));

test('the hand-written project files are scanned', () => {
  const files = handWritten();
  for (const f of ['project/README.md', 'project/components/EmailSignature/preview.html', 'project/components/EmailSignature/README.md', 'project/components/LogoUsage/README.md',
    'project/components/preview-shared.css', 'project/components/preview-din5008.js', 'project/assets/Logos/products/README.md', 'project/design-system.json']) assert.ok(files.includes(f), `${f} is scanned`);
  assert.ok(!files.some((f) => GENERATED.has(f) || /\.(svg|png)$/.test(f)));
  // The licence texts under project/fonts/ are copied by the build (OFL.txt, Inter-OFL.txt), never hand-written.
  assert.deepEqual(files.filter((f) => f.startsWith('project/fonts/')), []);
});

// The palette and every colour derived from it are spelled out only in theme/brand.json and in
// the pinned tables of scripts/palette.test.mjs and scripts/foundation.test.mjs. The email signature
// has to inline its colours (mail clients have no CSS variables); the test below checks them against
// their sources. Since #4 the derived colours include the foundation's palette-derived values (the
// fitted accent, the subtle accent, the dark tag fill), and theme/foundation.json, which names the
// palette by reference only, is scanned too, as are the hand-written .js sources (src/ui/ of #4).
const foundation = resolveFoundation(JSON.parse(read('theme/foundation.json')), brandJson, scale, {
  unicode: JSON.parse(read('node_modules/@fontsource-variable/inter/unicode.json')),
});
const FOUNDATION_DERIVED = ['accent', 'accent-subtle', 'tag-fill'].flatMap((n) => [foundation.colors.light[n], foundation.colors.dark[n]]);
test('no script, source or hand-written project file spells out a palette colour or a colour derived from it', () => {
  const values = [...new Set([
    ...Object.values(brandJson.palette).map((c) => c.hex), ...Object.values(scale.step), ...Object.values(scale.hover),
    ...Object.values(vis.light), ...Object.values(vis.dark), ...FOUNDATION_DERIVED,
  ].map((v) => v.toLowerCase()))];
  assert.ok(values.length >= 20, `${values.length} values`);
  // Their values are pinned in foundation.test.mjs; this file may not spell them out either.
  assert.equal(new Set(FOUNDATION_DERIVED).size, 6, 'the accent, the subtle accent and the tag fill differ in both themes');
  assert.equal(FOUNDATION_DERIVED.filter((v) => v.startsWith('rgba(')).length, 2, 'the subtle accents are rgba()');
  for (const v of FOUNDATION_DERIVED) assert.ok(values.includes(v.toLowerCase()));
  const PINS = ['scripts/palette.test.mjs', 'scripts/foundation.test.mjs'];
  const files = [...walk('scripts'), ...walk('src')].filter((f) => /\.(mjs|js|py|jsx|css|scss)$/.test(f) && !PINS.includes(f));
  files.push('theme/foundation.json');
  assert.ok(files.includes('scripts/palette.mjs') && files.includes('scripts/build.mjs') && files.includes('scripts/theme.test.mjs'));
  assert.ok(files.includes('scripts/foundation.mjs') && files.includes('scripts/token-notes.mjs') && files.includes('scripts/brand-single-source.test.mjs'));
  const inlined = { 'project/components/EmailSignature/preview.html': [tokens.light['link-primary'], brand.light.star] };
  for (const f of [...files, ...handWritten()]) {
    const text = read(f).toLowerCase();
    for (const v of values) if (!(inlined[f] || []).includes(v)) assert.ok(!text.includes(v), `${f} carries its own copy of ${v}`);
  }
});


test('the email signature inlines link-primary (White) for the rule and the link, and the plates in the light star colour', () => {
  const html = read('project/components/EmailSignature/preview.html');
  const rule = /border-right:2px solid (#[0-9a-f]{6})/.exec(html)?.[1];
  const link = /<a href="https:\/\/pklnx\.space" style="color:(#[0-9a-f]{6})/.exec(html)?.[1];
  const svg = /<svg [\s\S]*?<\/svg>/.exec(html)?.[0];
  assert.equal(rule, tokens.light['link-primary'], 'rule');
  assert.equal(link, tokens.light['link-primary'], 'link');
  assert.deepEqual(paths(svg).map((p) => p.fill), [brand.light.star, brand.light.star, brand.light.star], 'mark: the plates in the star colour');
});

// Carbon Purple was the brand hue up to 0.3. Since pklnx/design-system-legacy#91 every logo is drawn in the palette, so no
// asset and no hand-written project file carries it, with no allowance.
test('no SVG under project/assets and no hand-written project file carries a Carbon Purple value', () => {
  const purple = carbonPurple();
  assert.equal(purple.size, 20);
  const svgs = walk('project/assets').filter((f) => f.endsWith('.svg'));
  assert.ok(svgs.includes('project/assets/Logos/products/dokumentum-mark-light.svg') && svgs.includes('project/assets/Social/dokumentum-social.svg'), 'the product SVGs are scanned');
  for (const f of [...handWritten(), ...svgs]) {
    read(f).split('\n').forEach((line, i) => {
      for (const m of line.toLowerCase().matchAll(/#[0-9a-f]{6}\b/g)) assert.ok(!purple.has(m[0]), `${f}:${i + 1} carries Carbon Purple ${m[0]}`);
    });
  }
});

// The shades of brand.json `logo` (tiles, modes, cover; not white, black and the two Carbon greys)
// are not copied into hand-written project files either: the READMEs name the brand.json key. The one
// allowance is the Icon Composer table of the products README, which pklnx/dokumentum#427 copies into
// its icon.json: there every hex must be a colour of dokumentum's tile or of an app-icon mode on it,
// resolved from brand.json, so the copy cannot drift.
const SHADE_ALLOWED = [{ file: 'project/assets/Logos/products/README.md', section: '## Icon Composer layers (pklnx/dokumentum#427)' }];
const sectionOf = (text, heading) => {
  const start = text.indexOf(`\n${heading}\n`);
  if (start < 0) return null;
  const end = text.indexOf('\n## ', start + 1);
  return text.slice(start, end < 0 ? text.length : end);
};
test('no hand-written project file spells out a shade of brand.json `logo`, except the Icon Composer table, which matches brand.json', () => {
  const shades = [...new Set(leaves(brandJson.logo).map((l) => l.value).filter((v) => typeof v === 'string' && v.startsWith('#') && !NEUTRALS.has(v)))];
  assert.ok(shades.length >= 13, `${shades.length} shades`);
  const doc = brandJson.logo.tiles.dokumentum;
  // dokumentum's tile and every app-icon mode resolved on it, the colours the table may state.
  const docColours = new Set([
    ...Object.values(doc).map((v) => logoColour(brandJson, v)),
    ...Object.values(brandJson.logo.modes).flatMap((m) => Object.entries(m).filter(([k]) => !k.endsWith('-opacity')).map(([, v]) => logoColour(brandJson, v, { ...doc, ...m }))),
  ]);
  for (const f of handWritten()) {
    let text = read(f);
    for (const a of SHADE_ALLOWED.filter((x) => x.file === f)) {
      const section = sectionOf(text, a.section);
      assert.ok(section, `${f}: the allowed section "${a.section}" is missing: remove the allowance`);
      const hexes = [...section.toLowerCase().matchAll(/#[0-9a-f]{6}\b/g)].map((m) => m[0]);
      assert.ok(hexes.length > 0, `${f}: the allowed section holds no colour: remove the allowance`);
      for (const h of hexes) assert.ok(docColours.has(h) || NEUTRALS.has(h), `${f}, "${a.section}": ${h} is not a colour of dokumentum's tile or its app-icon modes`);
      text = text.replace(section, '');
    }
    const lower = text.toLowerCase();
    for (const v of shades) assert.ok(!lower.includes(v), `${f} carries its own copy of the logo shade ${v}; name its brand.json key`);
  }
});
