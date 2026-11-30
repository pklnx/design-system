// The palette of theme/brand.json and what scripts/palette.mjs derives from it (pklnx/design-system-legacy#90):
// the scale that replaces Carbon's interactive Blue, its hovers, the visited colours, the role
// overrides as they land in theme/tokens.json, and the contrast check of the build
// (theme/contrast-report.json, the build's exit code).
//
// The pinned table below is the one place outside theme/brand.json that spells out the palette
// (brand-single-source.test.mjs): a change of the derivation rules, of the palette or of Carbon's
// Blue shows here as a changed pin, never as a silent change of the theme.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONTRAST_PAIRS, STEPS, VISITED_GROUNDS, blueSwap, contrast, deriveScale, groundTokens, hexToOklch, oklchToHex, over, visited,
} from './palette.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const brand = JSON.parse(read('theme/brand.json'));
const tokens = JSON.parse(read('theme/tokens.json'));
const report = JSON.parse(read('theme/contrast-report.json'));
const colors = require('@carbon/colors');
const scale = deriveScale(brand);

// The maintainer's palette (issue pklnx/design-system-legacy#90) and what the rules derive from it.
const PALETTE = { indigo: '#484aaa', periwinkle: '#9791f1', lavender: '#f7ebf9', lilac: '#ddc2f2', orchid: '#9847b4' };
const PINNED = {
  step: { 10: '#f7ebf9', 20: '#ddc2f2', 30: '#bfa9f3', 40: '#9791f1', 50: '#6e6dce', 60: '#484aaa', 70: '#353681', 80: '#24265e', 90: '#161740', 100: '#0b0b27' },
  hover: { 10: '#ece0ee', 20: '#cfb4e3', 30: '#af99e2', 40: '#8982e0', 50: '#5f5dbc', 60: '#3d3c9b', 70: '#454895', 80: '#31356f', 90: '#1f214b', 100: '#1b1d3a' },
  visited: {
    light: { 'link-visited': '#913fac', 'link-inverse-visited': '#e292ff' },
    dark: { 'link-visited': '#e292ff', 'link-inverse-visited': '#9847b4' },
  },
};
const HEX = /^#[0-9a-f]{6}$/;

test('brand.json holds the five palette colours, each with its role, and the scale anchors', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(brand.palette).map(([n, c]) => [n, c.hex])), PALETTE);
  for (const [n, c] of Object.entries(brand.palette)) assert.ok(typeof c.role === 'string' && c.role.length > 10, `${n}: role`);
  assert.deepEqual(brand.scale, { 10: 'lavender', 20: 'lilac', 40: 'periwinkle', 60: 'indigo', secondary: 'orchid' });
  assert.equal(brand.primary, undefined, 'the Carbon hue of 0.3 (`primary`) is gone');
});

test('the anchors land unchanged on steps 10, 20, 40 and 60', () => {
  for (const [s, name] of Object.entries(brand.scale)) if (s !== 'secondary') assert.equal(scale.step[s], brand.palette[name].hex, `step ${s}`);
});

test('the ten steps and their hovers equal the pinned table', () => {
  assert.deepEqual(scale, { step: PINNED.step, hover: PINNED.hover });
  for (const s of STEPS) {
    assert.match(scale.step[s], HEX, `step ${s}`);
    assert.match(scale.hover[s], HEX, `hover ${s}`);
  }
});

test('OKLCH lightness falls strictly from step 10 to step 100', () => {
  const l = STEPS.map((s) => hexToOklch(scale.step[s]).l);
  for (let i = 1; i < l.length; i++) assert.ok(l[i] < l[i - 1], `step ${STEPS[i]} (${l[i]}) is darker than ${STEPS[i - 1]} (${l[i - 1]})`);
});

test('the derived steps follow the rules: 30 and 50 between their anchors, 70-100 on the hue of 60', () => {
  const L = (hex) => hexToOklch(hex).l;
  const blue = (k) => L(colors[k].toLowerCase());
  for (const [s, lo, hi] of [[30, 20, 40], [50, 40, 60]]) {
    const t = (blue(`blue${s}`) - blue(`blue${lo}`)) / (blue(`blue${hi}`) - blue(`blue${lo}`));
    const want = L(scale.step[lo]) + t * (L(scale.step[hi]) - L(scale.step[lo]));
    assert.ok(Math.abs(L(scale.step[s]) - want) < 0.003, `step ${s}: lightness ${L(scale.step[s])} at Carbon Blue's position ${want}`);
  }
  const h60 = hexToOklch(scale.step[60]).h;
  for (const s of [70, 80, 90]) assert.ok(Math.abs(hexToOklch(scale.step[s]).h - h60) < 2, `step ${s}: hue of step 60`);
  for (const s of [70, 80, 90, 100]) {
    const want = L(scale.step[60]) * (blue(`blue${s}`) / blue('blue60'));
    assert.ok(Math.abs(L(scale.step[s]) - want) < 0.003, `step ${s}: lightness by Carbon Blue's ratio to 60`);
  }
});

test("each hover moves in the direction Carbon Blue's hover moves for that step (darker 10-60, lighter 70-100)", () => {
  const L = (hex) => hexToOklch(hex).l;
  for (const s of STEPS) {
    const carbonDarker = L(colors[`blue${s}Hover`].toLowerCase()) < L(colors[`blue${s}`].toLowerCase());
    assert.equal(carbonDarker, s <= 60, `Carbon blue${s}Hover is ${carbonDarker ? 'darker' : 'lighter'}`);
    const darker = L(scale.hover[s]) < L(scale.step[s]);
    assert.equal(darker, carbonDarker, `hover ${s} moves as blue${s}Hover does`);
  }
});

test('sRGB -> OKLCH -> sRGB round-trips every palette colour exactly', () => {
  for (const hex of Object.values(PALETTE)) assert.equal(oklchToHex(hexToOklch(hex)), hex);
});

test("the swap maps each of Carbon's Blue steps and hovers to the scale", () => {
  const swap = blueSwap(scale);
  for (const s of STEPS) {
    assert.equal(swap[colors[`blue${s}`].toLowerCase()], scale.step[s], `blue${s}`);
    assert.equal(swap[colors[`blue${s}Hover`].toLowerCase()], scale.hover[s], `blue${s}Hover`);
  }
});

test('visited links: orchid darkened for White, lifted to step 30 for dark grounds; pinned', () => {
  const v = visited(brand, scale);
  assert.deepEqual(v, PINNED.visited);
  const orchid = hexToOklch(PALETTE.orchid);
  // Light link-visited: hue and chroma of orchid, the highest lightness in 0.001 steps that reaches
  // 4.5:1 on White's selected and hovered rows (layer-selected-01 #e0e0e0, layer-hover-01 #e8e8e8).
  const white = VISITED_GROUNDS.map((g) => tokens.light[g]);
  assert.deepEqual(white, ['#e0e0e0', '#e8e8e8'], "White's grounds of the rule (a Carbon update that moves them shows here)");
  const dark = v.light['link-visited'];
  const reads = (hex) => white.every((g) => contrast(hex, g) >= 4.5);
  assert.ok(reads(dark), `${dark} reads on ${white}`);
  const k = Math.round((orchid.l - hexToOklch(dark).l) / 0.001);
  assert.ok(k >= 1, 'darker than orchid');
  assert.ok(!reads(oklchToHex({ ...orchid, l: orchid.l - (k - 1) * 0.001 })), 'one step lighter does not read');
  assert.ok(Math.abs(hexToOklch(dark).h - orchid.h) < 1 && Math.abs(hexToOklch(dark).c - orchid.c) < 0.005, 'hue and chroma of orchid');
  // Dark link-visited and light link-inverse-visited: orchid at the lightness of step 30.
  const lifted = hexToOklch(v.dark['link-visited']);
  assert.ok(Math.abs(lifted.l - hexToOklch(scale.step[30]).l) < 0.005, 'lightness of step 30');
  assert.ok(Math.abs(lifted.h - orchid.h) < 3, 'hue of orchid');
  assert.equal(v.light['link-inverse-visited'], v.dark['link-visited']);
  assert.equal(v.dark['link-inverse-visited'], PALETTE.orchid);
  for (const id of ['light', 'dark']) for (const [n, hex] of Object.entries(v[id])) assert.equal(tokens[id][n], hex, `tokens.json ${id} ${n}`);
});

test('the role overrides of brand.json are applied in theme/tokens.json', () => {
  assert.deepEqual(brand.roles, {
    dark: { 'link-primary': 30, 'link-primary-hover': 20, 'link-secondary': 20, 'chat-button': 30, interactive: 40, 'border-interactive': 40, 'chat-avatar-user': 40 },
    light: { 'link-inverse': 30, 'link-inverse-hover': 20 },
  });
  for (const id of ['light', 'dark']) for (const [n, s] of Object.entries(brand.roles[id])) {
    assert.equal(tokens[id][n], scale.step[s], `${id} ${n} is step ${s}`);
    assert.equal(tokens.changed[id][n], scale.step[s], `${id} ${n} is in changed`);
  }
  assert.equal(tokens.dark['link-primary'], '#bfa9f3');
  assert.equal(tokens.dark.interactive, '#9791f1');
  assert.equal(tokens.light['link-inverse'], '#bfa9f3');
  // Tokens without an override keep the step-for-step value.
  assert.equal(tokens.light['link-primary'], scale.step[60]);
  assert.equal(tokens.light['button-primary-hover'], scale.hover[60]);
  assert.equal(tokens.dark['button-primary-active'], scale.step[80]);
  assert.equal(tokens.dark.highlight, scale.step[90]);
});

// ---------------------------------------------------------------- contrast

const brandSet = (e) => [e.fg, ...groundTokens(e.ground)].some((n) => n in tokens.changed[e.theme]);

test('the contrast report has every listed pair in both themes; none is skipped', () => {
  const want = [];
  for (const theme of ['dark', 'light']) for (const [fg, grounds, min] of CONTRAST_PAIRS) for (const ground of grounds) want.push({ theme, fg, ground, min });
  assert.deepEqual(report.map(({ theme, fg, ground, min }) => ({ theme, fg, ground, min })), want);
  for (const e of report) assert.ok(Number.isFinite(e.ratio) && e.ratio >= 1, `${e.theme} ${e.fg}/${e.ground}: ratio ${e.ratio}`);
});

test('every pair with a brand-set token passes, and the report marks them', () => {
  for (const e of report) {
    assert.equal(e.brand, brandSet(e), `${e.theme} ${e.fg}/${e.ground}: brand flag`);
    if (e.brand) assert.ok(e.ok && e.ratio >= e.min, `${e.theme} ${e.fg} on ${e.ground}: ${e.ratio} < ${e.min}`);
  }
});

test('the only failing pairs are the four known Carbon values', () => {
  const failing = report.filter((e) => !e.ok).map((e) => `${e.theme} ${e.fg}/${e.ground}`).sort();
  assert.deepEqual(failing, [
    'dark text-placeholder/field-01', // Carbon's placeholder, rgba(244, 244, 244, 0.4) on #262626: 3.43
    'light support-warning/background', // Carbon's yellow, used as an area with dark text: 1.68
    'light support-warning/layer-01', // 1.53
    'light text-placeholder/field-01', // rgba(22, 22, 22, 0.4) on #f4f4f4: 2.53
  ]);
  for (const e of report.filter((x) => !x.ok)) assert.equal(e.brand, false, `${e.theme} ${e.fg}: not a brand token`);
});

test('every token the brand changes is in at least one contrast pair, as foreground or ground', () => {
  const inPairs = new Set(CONTRAST_PAIRS.flatMap(([fg, grounds]) => [fg, ...grounds.flatMap(groundTokens)]));
  for (const id of ['light', 'dark']) for (const n of Object.keys(tokens.changed[id])) {
    assert.ok(inPairs.has(n), `${id} ${n} is set by the brand but no contrast pair checks it`);
  }
});

test('rgba colours are laid over their ground before the ratio is taken', () => {
  assert.equal(over('rgba(22, 22, 22, 0.4)', '#f4f4f4'), '#9b9b9b');
  assert.equal(over('rgba(141, 141, 141, 0.12)', '#ffffff'), '#f1f1f1');
  assert.equal(over('#484AAA', '#ffffff'), '#484aaa');
  const e = report.find((x) => x.theme === 'light' && x.fg === 'chat-button-text-hover' && x.ground === 'chat-button-hover@background');
  assert.equal(e.ratio, Math.round(contrast(tokens.light['chat-button-text-hover'], '#f1f1f1') * 100) / 100);
});

// The build in a throw-away copy of the repository, never in the checkout.
function buildCopy(t, brandJson) {
  const dir = mkdtempSync(path.join(tmpdir(), 'pklnx-palette-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const f of ['package.json', 'scripts', 'src', 'theme', 'project']) cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
  if (brandJson) writeFileSync(path.join(dir, 'theme/brand.json'), JSON.stringify(brandJson, null, 2) + '\n');
  const r = spawnSync(process.execPath, [path.join(dir, 'scripts/build.mjs')], { cwd: dir, encoding: 'utf8', timeout: 120000 });
  return { dir, r };
}

test('the build exits non-zero when a brand pair fails, and writes no theme', (t) => {
  // A stand-in indigo that is too light for links on White (about 3:1).
  const light = structuredClone(brand);
  light.palette.indigo.hex = '#8280de';
  const { dir, r } = buildCopy(t, light);
  assert.notEqual(r.status, 0, 'the build fails');
  assert.match(r.stderr, /brand pairs below target: .*light link-primary\/background/);
  assert.equal(readFileSync(path.join(dir, 'theme/tokens.json'), 'utf8'), read('theme/tokens.json'), 'theme/tokens.json is not rewritten');
  assert.equal(readFileSync(path.join(dir, 'theme/pklnx-carbon.css'), 'utf8'), read('theme/pklnx-carbon.css'), 'theme/pklnx-carbon.css is not rewritten');
});

test('the build exits zero with the real brand.json and writes the committed report', (t) => {
  const { dir, r } = buildCopy(t, null);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(path.join(dir, 'theme/contrast-report.json'), 'utf8'), read('theme/contrast-report.json'));
});
