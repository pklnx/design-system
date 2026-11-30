// The foundation tokens of design-system #4 (theme/foundation.json, scripts/foundation.mjs) and the
// files the build writes from them: theme/pklnx.css, theme/pklnx-fonts.css, theme/pklnx-tokens.json,
// the pklnx-* entries of project/tokens.json and tokens.css, the bundle.css bridge, the Inter files.
//
// The pinned table below holds the values of the plan (comment 7123997126, A5). Like the table of
// scripts/palette.test.mjs it spells out palette-derived colours, and brand-single-source.test.mjs
// exempts it: a change of the palette, the fit rule or a ground shows here as a changed pin.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast, deriveScale, groundColour, hexToOklch, logoColour, oklchToHex, over, visited } from './palette.mjs';
import {
  FOUNDATION_EXEMPT, FOUNDATION_PAIRS, PREFIX, fitRow, foundationBridge, foundationFontsCss, foundationReport, foundationTokens, resolveFoundation,
} from './foundation.mjs';
import { parseCss } from './css-selectors.mjs';
import { EXPECTED_FILES } from './check-pack.mjs';
import { foundation as NOTES, noteFor, samples } from './token-notes.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const INTER = 'node_modules/@fontsource-variable/inter';
const brand = json('theme/brand.json');
const source = json('theme/foundation.json');
const unicode = json(`${INTER}/unicode.json`);
const scale = deriveScale(brand);
const resolved = resolveFoundation(source, brand, scale, { unicode });

// ---------------------------------------------------------------- the pinned values (plan A5)

const PINNED_COLORS = {
  ground: ['#f7ebf9', '#1c1c1e'],
  surface: ['#ffffff', '#2c2c2e'],
  'surface-raised': ['#ffffff', '#2c2c2e'],
  fill: ['#f5f5f7', '#3a3a3c'],
  'fill-hover': ['#e9e9eb', '#343436'],
  'fill-raised': ['#ffffff', '#636366'],
  highlight: ['rgba(0, 0, 0, 0.05)', 'rgba(255, 255, 255, 0.06)'],
  header: ['rgba(255, 255, 255, 0.8)', 'rgba(44, 44, 46, 0.8)'],
  separator: ['rgba(0, 0, 0, 0.08)', 'rgba(255, 255, 255, 0.09)'],
  field: ['#ffffff', '#1c1c1e'],
  'control-border': ['#89898e', '#838486'],
  text: ['#1d1d1f', '#f5f5f7'],
  'text-secondary': ['#6b6b70', '#adadb2'],
  accent: ['#484aaa', '#9e99f9'],
  'accent-hover': ['#3d3c9b', '#8982e0'],
  'accent-pressed': ['#353681', '#bfa9f3'],
  'on-accent': ['#ffffff', '#1c1c1e'],
  'accent-subtle': ['rgba(72, 74, 170, 0.1)', 'rgba(158, 153, 249, 0.18)'],
  selected: ['#ddc2f2', '#484aaa'],
  'on-selected': ['#1d1d1f', '#f5f5f7'],
  focus: ['#484aaa', '#9e99f9'],
  tag: ['#9847b4', '#ddc2f2'],
  'tag-fill': ['#f7ebf9', '#4c3456'],
  danger: ['#d91114', '#ff7a6b'],
  success: ['#007e2b', '#30d158'],
  warning: ['#9b5e00', '#ff9f0a'],
  scrim: ['rgba(0, 0, 0, 0.45)', 'rgba(0, 0, 0, 0.45)'],
  star: ['#484aaa', '#9791f1'],
};
// The composited grounds the plan states.
const PINNED_COMPOSITES = {
  'highlight@surface': ['#f2f2f2', '#39393b'],
  'highlight@ground': ['#ebdfed', '#2a2a2c'],
  'accent-subtle@surface': ['#ededf7', '#414053'],
  'header@ground': ['#fdfbfe', '#29292b'],
};
// The fitted colours: base, value per theme, and the value one lightness step less (null: holds at the base).
const PINNED_FITS = {
  accent: { light: ['#484aaa', '#484aaa', null], dark: ['#9791f1', '#9e99f9', '#9e98f9'] },
  'text-secondary': { light: ['#6e6e73', '#6b6b70', '#6c6c71'], dark: ['#98989d', '#adadb2', '#acacb2'] },
  'control-border': { light: ['#c7c7cc', '#89898e', '#8a8a8e'], dark: ['#48484a', '#838486', '#838385'] },
  danger: { light: ['#ff453a', '#d91114', '#da1214'], dark: ['#ff453a', '#ff7a6b', '#ff796a'] },
  success: { light: ['#30d158', '#007e2b', '#007f2b'], dark: ['#30d158', '#30d158', null] },
  warning: { light: ['#ff9f0a', '#9b5e00', '#9c5f00'], dark: ['#ff9f0a', '#ff9f0a', null] },
};
const PINNED_SHADOWS = {
  'shadow-card': ['0 1px 3px rgba(0, 0, 0, 0.06)', 'none'],
  'shadow-control': ['0 1px 3px rgba(0, 0, 0, 0.15)', '0 1px 3px rgba(0, 0, 0, 0.15)'],
  'shadow-popover': ['0 12px 40px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.08)', '0 12px 40px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.09)'],
  'shadow-dialog': ['0 20px 60px rgba(0, 0, 0, 0.35)', '0 20px 60px rgba(0, 0, 0, 0.35)'],
};
const PINNED_SHARED = {
  'radius-s': '8px', 'radius-m': '10px', 'radius-l': '12px', 'radius-xl': '16px', 'radius-2xl': '20px', 'radius-full': '9999px',
  'space-2': '2px', 'space-4': '4px', 'space-6': '6px', 'space-8': '8px', 'space-10': '10px', 'space-12': '12px', 'space-14': '14px',
  'space-16': '16px', 'space-20': '20px', 'space-24': '24px', 'space-32': '32px', 'space-40': '40px', 'space-60': '60px',
  'size-control': '36px', 'size-control-l': '44px', 'size-icon': '20px', 'size-icon-s': '16px', 'size-avatar': '32px', 'size-header': '56px',
  'size-sidebar': '260px', 'size-list': '380px', 'size-dialog': '520px', 'focus-width': '2px', 'focus-offset': '2px',
  'blur-header': '20px', 'opacity-disabled': '0.4',
  'duration-fast': '120ms', 'duration-base': '200ms', 'duration-sheet': '320ms', ease: 'cubic-bezier(0.2, 0, 0, 1)',
};
// [size, line, weight, tracking, compact or coarse size]
const PINNED_TYPE = {
  'large-title': ['sans', '44px', 1.08, 700, '-0.03em', { compact: '36px' }],
  'title-1': ['sans', '30px', 1.15, 700, '-0.025em'],
  'title-2': ['sans', '26px', 1.2, 700, '-0.02em'],
  'title-3': ['sans', '22px', 1.25, 700, '-0.02em'],
  headline: ['sans', '17px', 1.3, 700, '0'],
  'body-large': ['sans', '17px', 1.5, 400, '0'],
  body: ['sans', '15px', 1.45, 400, '-0.005em'],
  row: ['sans', '14.5px', 1.45, 400, '0', { coarse: '16px' }],
  control: ['sans', '14px', 1.45, 400, '0'],
  footnote: ['sans', '13px', 1.45, 400, '0'],
  caption: ['sans', '12.5px', 1.4, 400, '0'],
  wordmark: ['mono', '17px', undefined, 600, '-0.02em', { compact: '16px' }],
  code: ['mono', '13px', 1.5, 400, '0'],
};

const P = (n) => PREFIX + n;

test('every colour resolves to its pinned value in both themes, and every colour has a light and a dark value', () => {
  assert.deepEqual(Object.keys(source.colors), Object.keys(PINNED_COLORS), 'the colour list and its order');
  for (const [n, spec] of Object.entries(source.colors)) assert.deepEqual(Object.keys(spec).sort(), ['dark', 'light'], `${n}: a light and a dark value`);
  for (const [n, [light, dark]] of Object.entries(PINNED_COLORS)) {
    assert.equal(resolved.colors.light[n], light, `light ${n}`);
    assert.equal(resolved.colors.dark[n], dark, `dark ${n}`);
    assert.equal(resolved.light[P(n)], light);
    assert.equal(resolved.dark[P(n)], dark);
  }
  for (const [g, [light, dark]] of Object.entries(PINNED_COMPOSITES)) {
    assert.equal(groundColour(resolved.colors.light, g), light, `light ${g}`);
    assert.equal(groundColour(resolved.colors.dark, g), dark, `dark ${g}`);
  }
});

test('shadows, shared values, the compact, coarse and reduced-motion values and the breakpoints equal the pins', () => {
  for (const [n, [light, dark]] of Object.entries(PINNED_SHADOWS)) {
    assert.equal(resolved.light[P(n)], light, `light ${n}`);
    assert.equal(resolved.dark[P(n)], dark, `dark ${n}`);
  }
  assert.deepEqual(Object.keys(resolved.light), Object.keys(resolved.dark), 'both themes hold the same names');
  assert.deepEqual(Object.keys(resolved.light), [...Object.keys(PINNED_COLORS), ...Object.keys(PINNED_SHADOWS)].map(P));
  const shared = Object.fromEntries(Object.entries(resolved.shared).filter(([k]) => Object.hasOwn(PINNED_SHARED, k.slice(PREFIX.length))));
  assert.deepEqual(shared, Object.fromEntries(Object.entries(PINNED_SHARED).map(([k, v]) => [P(k), v])));
  assert.deepEqual(resolved.compact, { 'pklnx-size-header': '54px', 'pklnx-large-title-font-size': '36px', 'pklnx-wordmark-font-size': '16px' });
  assert.deepEqual(resolved.coarse, { 'pklnx-row-font-size': '16px' });
  assert.deepEqual(resolved.reducedMotion, { 'pklnx-duration-fast': '0ms', 'pklnx-duration-base': '0ms', 'pklnx-duration-sheet': '0ms' });
  assert.deepEqual(resolved.breakpoints, { compact: '640px', medium: '1024px' });
});

test('the type styles equal the pins (Inter for text and UI, IBM Plex Mono for wordmark and code)', () => {
  assert.deepEqual(Object.keys(resolved.type.styles), Object.keys(PINNED_TYPE).map(P));
  for (const [n, [family, size, line, weight, tracking, media]] of Object.entries(PINNED_TYPE)) {
    const s = resolved.type.styles[P(n)];
    assert.deepEqual([s.family, s.fontSize, s.lineHeight, s.fontWeight, s.letterSpacing], [family, size, line, weight, tracking], n);
    for (const m of ['compact', 'coarse']) assert.equal(s[m]?.fontSize, media?.[m], `${n} ${m}`);
  }
  assert.deepEqual(resolved.type.styles['pklnx-body'].variants, { reading: { lineHeight: 1.6 } });
  assert.deepEqual(resolved.type.styles['pklnx-row'].variants, { selected: { fontWeight: 600 } });
  assert.deepEqual(resolved.type.styles['pklnx-control'].variants, { label: { fontWeight: 600 } });
  assert.deepEqual(resolved.type.styles['pklnx-footnote'].variants, { section: { fontWeight: 700 } });
  assert.equal(resolved.type.styles['pklnx-caption'].fontVariantNumeric, 'tabular-nums');
  assert.match(resolved.type.families['pklnx-sans'], /^"Inter", /);
  assert.match(resolved.type.families['pklnx-mono'], /^"IBM Plex Mono", /);
});

test('foundation.json names palette colours by reference only, never by a hex of the palette or a colour derived from it', () => {
  const vis = visited(brand, scale);
  const derived = new Set([
    ...Object.values(brand.palette).map((c) => c.hex), ...Object.values(scale.step), ...Object.values(scale.hover),
    ...Object.values(vis.light), ...Object.values(vis.dark), logoColour(brand, brand.logo.light.star), logoColour(brand, brand.logo.dark.star),
  ].map((v) => v.toLowerCase()));
  const text = read('theme/foundation.json').toLowerCase();
  const hexes = [...text.matchAll(/#[0-9a-f]{6}\b/g)].map((m) => m[0]);
  assert.ok(hexes.length >= 20, `${hexes.length} hex values are read`);
  for (const h of hexes) assert.ok(!derived.has(h), `theme/foundation.json spells out ${h}, a palette colour or one derived from it`);
  // And the references are used: the palette tokens resolve through the brand.
  assert.equal(source.colors.ground.light, 'lavender');
  assert.deepEqual(source.colors.accent, { light: { fit: 'step:60' }, dark: { fit: 'step:40' } });
});

test('every FOUNDATION_PAIRS pair holds in both themes: 152 checks', () => {
  const report = foundationReport(resolved);
  assert.equal(report.length, 152);
  const failing = report.filter((e) => !e.ok);
  assert.deepEqual(failing.map((e) => `${e.theme} ${e.fg}/${e.ground} ${e.ratio} < ${e.min}`), []);
  // Independently of foundationReport: the ratio of each pair from the resolved colours.
  for (const theme of ['light', 'dark']) for (const [fg, grounds, min] of FOUNDATION_PAIRS) for (const g of grounds) {
    const ground = groundColour(resolved.colors[theme], g);
    assert.ok(contrast(over(resolved.colors[theme][fg], ground), ground) >= min, `${theme} ${fg} on ${g}`);
  }
  // The closest pairs the plan names.
  const ratio = (theme, fg, ground) => report.find((e) => e.theme === theme && e.fg === fg && e.ground === ground).ratio;
  assert.equal(ratio('dark', 'accent', 'fill'), 4.53);
  assert.equal(ratio('dark', 'text-secondary', 'accent-subtle@surface'), 4.51);
  assert.equal(ratio('light', 'danger', 'ground'), 4.51);
  assert.equal(ratio('dark', 'control-border', 'fill'), 3.03);
  // The search field in the AppHeader (part 5): its boundary on the translucent header over the ground.
  assert.equal(ratio('light', 'control-border', 'header@ground'), 3.38);
  assert.equal(ratio('dark', 'control-border', 'header@ground'), 3.88);
  // The focused date segment and calendar button of the DatePicker (part 7): the accent fill on the field.
  assert.equal(ratio('light', 'accent', 'field'), 7.41);
  assert.equal(ratio('dark', 'accent', 'field'), 6.79);
});

test('every colour token is in a pair or in the exempt list with its reason, and no exempt token is in a pair', () => {
  const inPairs = new Set(FOUNDATION_PAIRS.flatMap(([fg, grounds]) => [fg, ...grounds.flatMap((g) => g.split('@'))]));
  for (const n of inPairs) assert.ok(Object.hasOwn(source.colors, n), `FOUNDATION_PAIRS names ${n}, which is no foundation colour`);
  for (const n of Object.keys(source.colors)) {
    if (Object.hasOwn(FOUNDATION_EXEMPT, n)) {
      assert.ok(!inPairs.has(n), `${n} is exempt but in a pair`);
      assert.ok(FOUNDATION_EXEMPT[n].length > 20, `${n}: a reason`);
    } else assert.ok(inPairs.has(n), `${n} is in no FOUNDATION_PAIRS pair and not exempt`);
  }
  assert.deepEqual(Object.keys(FOUNDATION_EXEMPT).sort(), ['scrim', 'separator']);
});

test('each fitted colour is fitted on exactly the grounds of its own row, reaches its ratio, and one lightness step less does not', () => {
  const fitted = Object.entries(source.colors).filter(([, s]) => s.light?.fit || s.dark?.fit).map(([n]) => n);
  assert.deepEqual(fitted.sort(), Object.keys(PINNED_FITS).sort(), 'the fitted colours');
  for (const [n, themes] of Object.entries(PINNED_FITS)) for (const [theme, [base, value, less]] of Object.entries(themes)) {
    const fit = resolved.fits[theme][n];
    const row = FOUNDATION_PAIRS.filter(([fg]) => fg === n).sort((a, b) => b[2] - a[2])[0];
    assert.equal(fit.row, row, `${theme} ${n}: fitted on its own row`);
    assert.equal(fitRow(n), row);
    assert.deepEqual(fit.row[1], row[1], `${theme} ${n}: the grounds of the row`);
    assert.equal(fit.base, base, `${theme} ${n}: base`);
    assert.equal(fit.value, value, `${theme} ${n}: value`);
    const grounds = row[1].map((g) => groundColour(resolved.colors[theme], g));
    const reads = (c) => grounds.every((g) => contrast(c, g) >= row[2]);
    assert.ok(reads(value), `${theme} ${n}: ${value} reaches ${row[2]}:1`);
    // The value lies on the base's hue and chroma, moved away from the grounds by whole 0.001 steps.
    const b = hexToOklch(base);
    const dir = theme === 'light' ? -1 : 1;
    const at = (k) => oklchToHex({ ...b, l: b.l + dir * k * 0.001 });
    let k = 0;
    while (k <= 1000 && at(k) !== value) k++;
    assert.ok(k <= 1000, `${theme} ${n}: ${value} is ${base} moved away from the grounds in 0.001 steps`);
    if (k === 0) { assert.equal(less, null, `${theme} ${n}: holds at its base`); continue; }
    const prev = at(k - 1);
    assert.equal(prev, less, `${theme} ${n}: one step less`);
    assert.ok(!reads(prev), `${theme} ${n}: ${prev} (one step less) still reaches ${row[2]}:1`);
  }
});

test('the accent derives the subtle accent and the focus ring; the selection and the tags come from the palette', () => {
  for (const theme of ['light', 'dark']) {
    const c = resolved.colors[theme];
    assert.equal(c.focus, c.accent, `${theme}: focus is the accent`);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.accent.slice(i, i + 2), 16));
    assert.equal(c['accent-subtle'], `rgba(${r}, ${g}, ${b}, ${theme === 'light' ? 0.1 : 0.18})`, `${theme}: accent-subtle from the fitted accent`);
    assert.equal(c.star, logoColour(brand, brand.logo[theme].star), `${theme}: the star of brand.json`);
  }
  assert.equal(resolved.colors.light.selected, brand.palette.lilac.hex);
  assert.equal(resolved.colors.dark.selected, brand.palette.indigo.hex);
  assert.equal(resolved.colors.dark['tag-fill'], over('rgba(152, 71, 180, 0.3)', resolved.colors.dark.surface));
  assert.equal(resolved.colors.dark['accent-hover'], scale.hover[40]);
  assert.equal(resolved.colors.dark['accent-pressed'], scale.step[30]);
});

test('resolveFoundation fails on an unknown reference, a reference loop and a fitted colour without a row', () => {
  const bad = (colors) => () => resolveFoundation({ ...source, colors: { ...source.colors, ...colors } }, brand, scale, { unicode });
  assert.throws(bad({ ground: { light: 'mauve', dark: '#1c1c1e' } }), /unknown colour mauve/);
  assert.throws(bad({ ground: { light: 'step:55', dark: '#1c1c1e' } }), /no scale step:55/);
  assert.throws(bad({ surface: { light: 'token:field', dark: '#2c2c2e' }, field: { light: 'token:surface', dark: '#1c1c1e' } }), /depends on itself/);
  assert.throws(bad({ scrim: { light: { fit: '#000000' }, dark: '#000000' } }), /scrim is fitted but has no FOUNDATION_PAIRS row/);
  assert.throws(bad({ ground: { light: '#f7ebf9' } }), /ground has no dark value/);
});

// ---------------------------------------------------------------- the build

function buildCopy(t, foundationJson) {
  const dir = mkdtempSync(path.join(tmpdir(), 'pklnx-foundation-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const f of ['package.json', 'scripts', 'src', 'theme', 'project']) cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
  writeFileSync(path.join(dir, 'theme/foundation.json'), JSON.stringify(foundationJson, null, 2) + '\n');
  const r = spawnSync(process.execPath, [path.join(dir, 'scripts/build.mjs')], { cwd: dir, encoding: 'utf8', timeout: 120000 });
  return { dir, r };
}

test('the build exits non-zero on a failing foundation pair and writes no theme or token file', (t) => {
  // The unfitted step 50 as the dark accent: 3.84 on ground, 3.15 on surface, 2.56 on fill.
  const weak = structuredClone(source);
  weak.colors.accent.dark = 'step:50';
  const { dir, r } = buildCopy(t, weak);
  assert.notEqual(r.status, 0, 'the build fails');
  assert.match(r.stderr, /foundation pairs below target: .*dark accent\/ground 3\.84 < 4\.5/);
  for (const f of ['theme/pklnx.css', 'theme/pklnx-tokens.json', 'project/tokens.json', 'theme/contrast-report.json']) {
    assert.equal(readFileSync(path.join(dir, f), 'utf8'), read(f), `${f} is not rewritten`);
  }
});

// ---------------------------------------------------------------- theme/pklnx.css

const css = parseCss(read('theme/pklnx.css'));
const block = (selector, media = null) => {
  const rules = css.rules.filter((r) => r.selector === selector && r.media === media);
  assert.equal(rules.length, 1, `one rule ${selector}${media ? ` in @media ${media}` : ''}`);
  return rules[0];
};
const props = (rule) => Object.fromEntries(rule.decls.map((d) => [d.prop, d.value]));
const vars = (rule) => Object.fromEntries(rule.decls.filter((d) => d.prop.startsWith('--')).map((d) => [d.prop.slice(2), d.value]));

test('theme/pklnx.css: light by default, dark by the system unless data-theme="light", dark by data-theme="dark", in that order and with the same keys', () => {
  const light = block(':root, [data-theme="light"]');
  const system = block(':root:not([data-theme="light"])', '(prefers-color-scheme: dark)');
  const dark = block('[data-theme="dark"]');
  assert.ok(light.line < system.line && system.line < dark.line, 'the order of A6');
  assert.equal(props(light)['color-scheme'], 'light');
  assert.equal(props(system)['color-scheme'], 'dark');
  assert.equal(props(dark)['color-scheme'], 'dark');
  assert.deepEqual(Object.keys(vars(light)), Object.keys(vars(dark)));
  assert.deepEqual(Object.keys(vars(system)), Object.keys(vars(dark)));
  assert.deepEqual(vars(light), resolved.light);
  assert.deepEqual(vars(system), resolved.dark);
  assert.deepEqual(vars(dark), resolved.dark);
  assert.equal(css.atRules.filter((a) => a.name === 'layer').length, 0, 'no @layer, so a consumer can import it into one');
});

test('theme/pklnx.css: the shared values, the compact and coarse values, and every duration 0ms under reduced motion', () => {
  const root = block(':root');
  assert.deepEqual(vars(root), resolved.shared);
  assert.deepEqual(vars(block(':root', '(max-width: 640px)')), resolved.compact);
  assert.deepEqual(vars(block(':root', '(pointer: coarse)')), resolved.coarse);
  const reduced = vars(block(':root', '(prefers-reduced-motion: reduce)'));
  const durations = Object.keys(resolved.shared).filter((k) => k.startsWith('pklnx-duration-'));
  assert.equal(durations.length, 3);
  assert.deepEqual(reduced, Object.fromEntries(durations.map((k) => [k, '0ms'])));
});

test('theme/pklnx.css: every .pklnx-<style> class sets its values through the style\'s custom properties', () => {
  const root = vars(block(':root'));
  const resolveVar = (v) => {
    for (let i = 0; i < 5; i++) {
      const m = /^var\(--([\w-]+)\)$/.exec(v);
      if (!m) return v;
      assert.ok(Object.hasOwn(root, m[1]), `--${m[1]} is declared`);
      v = root[m[1]];
    }
    return v;
  };
  const classes = css.rules.filter((r) => /^\.pklnx-/.test(r.selector)).map((r) => r.selector.slice(1));
  assert.deepEqual(classes, Object.keys(PINNED_TYPE).map(P));
  for (const [n, [family, size, line, weight, tracking]] of Object.entries(PINNED_TYPE)) {
    const p = Object.fromEntries(Object.entries(props(block(`.${P(n)}`))).map(([k, v]) => [k, resolveVar(v)]));
    assert.equal(p['font-family'], resolved.type.families[P(family)], `${n}: family`);
    assert.equal(p['font-size'], size, `${n}: size`);
    assert.equal(p['line-height'], line === undefined ? undefined : String(line), `${n}: line height`);
    assert.equal(p['font-weight'], String(weight), `${n}: weight`);
    assert.equal(p['letter-spacing'], tracking, `${n}: tracking`);
  }
  assert.equal(resolveVar(props(block('.pklnx-caption'))['font-variant-numeric']), 'tabular-nums');
});

test('theme/pklnx-tokens.json and the bundle.css bridge are what the build writes from the foundation', () => {
  assert.deepEqual(json('theme/pklnx-tokens.json'), foundationTokens(resolved));
  const bundle = read('project/components/bundle.css');
  assert.ok(bundle.includes(foundationBridge(resolved)), 'bundle.css carries the bridge');
  // The bridge maps the font names of the claude.ai page and declares what tokens.json has no family for.
  assert.match(foundationBridge(resolved), /--pklnx-font-sans:var\(--font-pklnx-sans\);--pklnx-font-mono:var\(--font-pklnx-mono\)/);
  assert.match(foundationBridge(resolved), /--pklnx-duration-base:200ms/);
  assert.match(foundationBridge(resolved), /@media \(prefers-reduced-motion:reduce\)\{:root\{--pklnx-duration-fast:0ms;--pklnx-duration-base:0ms;--pklnx-duration-sheet:0ms\}\}/);
});

// ---------------------------------------------------------------- project/tokens.json and tokens.css

const tokensJson = json('project/tokens.json');
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const NAMED_COLOUR = /^(?:[a-z]+)$/i;

test('project/tokens.json follows the grammar of the claude.ai Design System type', () => {
  const families = Object.entries(tokensJson).filter(([k, v]) => k !== 'type' && v && typeof v === 'object' && Array.isArray(v.tokens));
  assert.deepEqual(families.map(([k]) => k), ['color', 'spacing', 'size', 'radius', 'shadow', 'blur', 'opacity']);
  const seen = new Map();
  for (const [fam, { tokens }] of families) {
    if (fam !== 'color') assert.ok(tokens.length <= 60, `${fam}: ${tokens.length} tokens (at most 60)`);
    for (const t of tokens) {
      assert.match(t.name, NAME, `${fam}: ${t.name}`);
      assert.ok(!seen.has(t.name), `${t.name} is in ${seen.get(t.name)} and ${fam}`);
      seen.set(t.name, fam);
      assert.ok(typeof t.usage === 'string' && t.usage.length > 0 && t.usage.length <= 1000, `${t.name}: usage`);
    }
  }
  assert.ok(tokensJson.color.tokens.length <= 600);
  for (const fam of ['color', 'shadow']) for (const t of tokensJson[fam].tokens) {
    for (const v of Object.values(typeof t.value === 'string' ? { x: t.value } : t.value)) {
      assert.doesNotMatch(v, /var\(|color-mix\(|url\(/, `${fam} ${t.name}: ${v}`);
      if (fam === 'color') assert.doesNotMatch(v, NAMED_COLOUR, `${t.name}: a named colour`);
      if (fam === 'shadow') assert.ok(v.length <= 400 && !/\b(?!rgba\b|none\b|inset\b)[a-z]{3,}\b/i.test(v), `${t.name}: ${v}`);
    }
  }
  for (const fam of ['blur', 'opacity']) for (const t of tokensJson[fam].tokens) assert.match(t.value, /^[A-Za-z0-9 #%(),./+_-]{1,200}$/, `${t.name}`);
  const { groups, families: fams, fonts } = tokensJson.type;
  assert.ok(groups.length <= 12 && groups.flatMap((g) => g.styles).length <= 80, 'type caps');
  assert.ok(Object.keys(fams).length <= 12);
  for (const [k, v] of Object.entries(fams)) {
    assert.match(k, /^[a-z0-9][a-z0-9_.-]{0,63}$/, k);
    assert.ok(v.length <= 200 && !/[;{}<>\\()]/.test(v), `family ${k}`);
  }
  for (const s of groups.flatMap((g) => g.styles)) assert.match(s.name, NAME, s.name);
  for (const f of fonts.filter((x) => x.unicodeRange)) assert.match(f.unicodeRange, /^U\+[0-9A-F]+(-[0-9A-F]+)?(,\s*U\+[0-9A-F]+(-[0-9A-F]+)?)*$/i, f.file);
});

test('project/tokens.json lists every foundation token first in its family, with its values', () => {
  const colours = tokensJson.color.tokens;
  const names = Object.keys(PINNED_COLORS).map(P);
  assert.deepEqual(colours.slice(0, names.length).map((t) => t.name), names, 'the foundation colours come first');
  for (const t of colours.slice(0, names.length)) {
    assert.deepEqual(t.value, { dark: resolved.dark[t.name], light: resolved.light[t.name] }, t.name);
    assert.ok(t.usage.startsWith(NOTES[t.name]), `${t.name}: usage`);
  }
  assert.ok(!colours.slice(names.length).some((t) => t.name.startsWith(PREFIX)), 'no foundation colour among the Carbon ones');
  assert.deepEqual(tokensJson.shadow.tokens.map((t) => [t.name, t.value]), Object.entries(PINNED_SHADOWS).map(([n, [light, dark]]) => [P(n), { dark, light }]));
  const firsts = (fam) => tokensJson[fam].tokens.filter((t) => t.name.startsWith(PREFIX)).map((t) => [t.name, t.value]);
  const pinned = (re) => Object.entries(PINNED_SHARED).filter(([k]) => re.test(k)).map(([k, v]) => [P(k), v]);
  assert.deepEqual(firsts('spacing'), pinned(/^space-/));
  assert.deepEqual(firsts('size'), pinned(/^(size|focus)-/));
  assert.deepEqual(firsts('radius'), pinned(/^radius-/));
  assert.deepEqual(firsts('blur'), pinned(/^blur-/));
  assert.deepEqual(firsts('opacity'), pinned(/^opacity-/));
  for (const fam of ['spacing', 'size', 'radius']) {
    const list = tokensJson[fam].tokens;
    const k = list.findIndex((t) => !t.name.startsWith(PREFIX));
    assert.ok(k > 0 && list.slice(k).every((t) => !t.name.startsWith(PREFIX)), `${fam}: the foundation first, then Carbon`);
  }
  const group = tokensJson.type.groups[0];
  assert.equal(group.name, 'pklnx');
  assert.equal(group.family, 'pklnx-sans');
  assert.deepEqual(group.styles.map((s) => s.name), Object.keys(PINNED_TYPE).map(P));
  for (const s of group.styles) {
    const [family, size, line, weight, tracking] = PINNED_TYPE[s.name.slice(PREFIX.length)];
    assert.deepEqual([s.family ?? group.family, s.fontSize, s.lineHeight, s.fontWeight, s.letterSpacing ?? '0'], [P(family), size, line, weight, tracking], s.name);
    assert.equal(s.sample, samples[s.name]);
    assert.equal(s.usage, NOTES[s.name]);
  }
  assert.deepEqual(Object.keys(tokensJson.type.families).slice(0, 2), ['pklnx-sans', 'pklnx-mono']);
});

test('project/tokens.css carries the foundation as the page compiles it: colours and shadows per theme, the rest on :root, the classes and the Inter faces', () => {
  const t = parseCss(read('project/tokens.css'));
  const one = (selector) => {
    const r = t.rules.filter((x) => x.selector === selector);
    assert.equal(r.length, 1, selector);
    return Object.fromEntries(r[0].decls.map((d) => [d.prop.replace(/^--/, ''), d.value]));
  };
  const dark = one(':root, [data-theme="dark"]');
  const light = one('[data-theme="light"]');
  for (const [n, v] of Object.entries(resolved.dark)) assert.equal(dark[n], v, `dark ${n}`);
  for (const [n, v] of Object.entries(resolved.light)) assert.equal(light[n], v, `light ${n}`);
  const root = one(':root');
  for (const [k, v] of Object.entries(PINNED_SHARED)) if (!/^(duration-|ease$)/.test(k)) assert.equal(root[P(k)], v, k);
  assert.equal(root['font-pklnx-sans'], resolved.type.families['pklnx-sans']);
  assert.equal(root['font-pklnx-mono'], resolved.type.families['pklnx-mono']);
  for (const n of Object.keys(PINNED_TYPE)) assert.equal(t.rules.filter((x) => x.selector === `.${P(n)}`).length, 1, `.${P(n)}`);
  const inter = t.atRules.filter((a) => a.name === 'font-face' && a.decls.some((d) => d.prop === 'font-family' && d.value === '"Inter"'));
  assert.deepEqual(inter.map((a) => Object.fromEntries(a.decls.map((d) => [d.prop, d.value])))
    .map((d) => [d.src, d['font-weight'], d['unicode-range']]), [
    ['url("fonts/Inter-LatinExt.woff2") format("woff2")', '100 900', unicode['latin-ext']],
    ['url("fonts/Inter-Latin.woff2") format("woff2")', '100 900', unicode.latin],
  ]);
});

test('project/tokens.css: no declaration has the value "undefined" (a property without a value is left out)', () => {
  const t = parseCss(read('project/tokens.css'));
  const all = [...t.rules.map((r) => [r.selector, r.decls]), ...t.atRules.map((a) => [`@${a.name}`, a.decls || []])];
  assert.ok(all.reduce((n, [, decls]) => n + decls.length, 0) > 500, 'the declarations are parsed');
  // Values only: a property name such as --support-caution-undefined (a Carbon token) stays allowed.
  const bad = all.flatMap(([where, decls]) => decls.filter((d) => /\bundefined\b/.test(d.value)).map((d) => `${where} ${d.prop}: ${d.value}`));
  assert.deepEqual(bad, [], 'a style or token without a value for a property gets no declaration for it');
  const classes = t.rules.filter((r) => r.selector.startsWith('.'));
  assert.deepEqual(classes.map((r) => r.selector), json('project/tokens.json').type.groups.flatMap((g) => g.styles.map((st) => `.${st.name}`)), 'one class per type style');
  // The two styles that have no value for one property: the declaration is left out, the others stay.
  const props = (sel) => t.rules.find((r) => r.selector === sel).decls.map((d) => d.prop);
  assert.deepEqual(props(`.${P('wordmark')}`), ['font-family', 'font-size', 'font-weight', 'letter-spacing']);
  assert.deepEqual(props('.helper-text-01'), ['font-family', 'font-size', 'line-height', 'letter-spacing']);
  // The token without a dark value: declared in the light theme only.
  assert.ok(!props(':root, [data-theme="dark"]').includes('--notification-action-hover'), 'no dark notification-action-hover');
  assert.ok(props('[data-theme="light"]').includes('--notification-action-hover'), 'light notification-action-hover');
});

// ---------------------------------------------------------------- fonts and licence

test('the Inter files equal the @fontsource-variable/inter files, and the licence ships with them', () => {
  assert.equal(json(`${INTER}/package.json`).version, '5.3.0', 'the pin of package.json');
  assert.equal(json('package.json').devDependencies['@fontsource-variable/inter'], '5.3.0');
  for (const [file, from, size] of [['Inter-Latin.woff2', 'inter-latin-wght-normal.woff2', 48256], ['Inter-LatinExt.woff2', 'inter-latin-ext-wght-normal.woff2', 85068]]) {
    const ours = readFileSync(path.join(ROOT, 'project/fonts', file));
    assert.deepEqual(ours, readFileSync(path.join(ROOT, INTER, 'files', from)), file);
    assert.equal(ours.length, size, `${file}: ${ours.length} bytes`);
  }
  const licence = read(`${INTER}/LICENSE`).trim();
  assert.match(licence, /^Copyright 2016 The Inter Project Authors/);
  assert.match(licence, /SIL Open Font License, Version 1\.1/);
  assert.equal(read('project/fonts/Inter-OFL.txt'), licence + '\n');
  const notices = read('THIRD_PARTY_NOTICES.md');
  assert.match(notices, /^\| Inter \(@fontsource-variable\/inter\) \| 5\.3\.0 \| OFL-1\.1 \| project\/fonts \(Inter-LatinExt\.woff2, Inter-Latin\.woff2, Inter-OFL\.txt\), theme\/pklnx-fonts\.css \|$/m);
  assert.ok(notices.includes(`## Inter\n\n\`\`\`\n${licence}\n\`\`\``), 'THIRD_PARTY_NOTICES.md holds the Inter licence');
  assert.equal(read('project/THIRD_PARTY_NOTICES.txt'), notices);
});

test('theme/pklnx-fonts.css: every url() points to a shipped file, the unicode ranges are the package\'s', () => {
  const text = read('theme/pklnx-fonts.css');
  assert.equal(text, foundationFontsCss(resolved));
  const faces = parseCss(text).atRules.filter((a) => a.name === 'font-face').map((a) => Object.fromEntries(a.decls.map((d) => [d.prop, d.value])));
  assert.equal(faces.length, 4);
  for (const f of faces) {
    const url = /^url\("([^"]+)"\) format\("woff2"\)$/.exec(f.src)?.[1];
    assert.ok(url, f.src);
    const target = path.posix.normalize(path.posix.join('theme', url));
    assert.ok(EXPECTED_FILES.includes(target), `${url} -> ${target} is not in the package`);
  }
  assert.deepEqual(faces.map((f) => [f['font-family'], f['font-weight'], f['unicode-range']]), [
    ['"Inter"', '100 900', unicode['latin-ext']],
    ['"Inter"', '100 900', unicode.latin],
    ['"IBM Plex Mono"', '400', undefined],
    ['"IBM Plex Mono"', '600', undefined],
  ]);
  // German text needs only the latin file: ä, ö, ü, ß and € are in its range.
  const inLatin = (cp) => unicode.latin.split(',').some((r) => { const [a, b] = r.replace(/U\+/g, '').split('-').map((x) => parseInt(x, 16)); return cp >= a && cp <= (b ?? a); });
  for (const ch of 'äöüÄÖÜß€„“') assert.ok(inLatin(ch.codePointAt(0)), ch);
});

// ---------------------------------------------------------------- notes

test('token-notes: every foundation token and type style has a note, and every foundation note names one', () => {
  const tokens = [...Object.keys(resolved.light), ...Object.keys(resolved.shared).filter((k) => !/^pklnx-(duration-|ease$|font-)/.test(k) && !Object.keys(resolved.type.styles).some((s) => k.startsWith(`${s}-`))), ...Object.keys(resolved.type.styles)];
  assert.deepEqual(Object.keys(NOTES).sort(), [...new Set(tokens)].sort());
  for (const [n, note] of Object.entries(NOTES)) {
    assert.match(note, /^[A-Z`].*[.)`]$/, `${n}: a sentence`);
    assert.equal(noteFor(n), note);
  }
  assert.deepEqual(Object.keys(samples), Object.keys(resolved.type.styles));
});
