// The logo usage rules of pklnx/design-system-legacy#91 (part 3, pklnx/design-system-legacy#104) against the geometry: the clear-space
// zones of project/components/LogoUsage/preview.html are drawn to the stated rule (the dot's height
// around wordmark and lockup, a quarter of the painted width around the mark), the minimum sizes
// are the same in the preview and in the READMEs. Expected values come from theme/logo-geometry.json
// through resvg's bounding boxes, never copied from the preview. No network.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const geo = JSON.parse(read('theme/logo-geometry.json'));
const preview = read('project/components/LogoUsage/preview.html');
const usageReadme = read('project/components/LogoUsage/README.md');
const logoReadme = read('project/components/Logo/README.md');

const bbox = (viewBox, body) => {
  const b = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`).getBBox();
  return { x: b.x, y: b.y, width: b.width, height: b.height };
};
const plates = geo.mark.plates.map((d) => `<path d="${d}"/>`).join('');
const dot = bbox(geo.word.viewBox, `<path d="${geo.word.star}"/>`);
const markBox = bbox(geo.mark.viewBox, plates);
const [, , markVbW, markVbH] = geo.mark.viewBox.split(' ').map(Number);
const wordVbH = +geo.word.viewBox.split(' ')[3];
const lockupVbH = +geo.lockup.viewBox.split(' ')[3];

// The zone rules as fractions of the logo's rendered height h (x: sides, y: above and below).
const RULES = {
  'zone-word': { x: dot.height / wordVbH, y: dot.height / wordVbH },
  'zone-lockup': { x: dot.height / lockupVbH, y: dot.height / lockupVbH },
  // a quarter of the painted width, less the part of it the box already holds
  'zone-mark': { x: (markBox.width / 4 - markBox.x) / markVbH, y: (markBox.width / 4 - markBox.y) / markVbH },
};

// The zones of the preview: [class, --h, data-h of the logo inside, its variant]. The CSS of each
// class gives --px and --py as calc(var(--h) * a / b); the number a / b is evaluated here.
const zones = [...preview.matchAll(/<span class="zone (zone-\w+)" style="--h:(\d+)px">\s*<span data-logo="(\w+)" data-h="(\d+)"/g)]
  .map((m) => ({ cls: m[1], h: +m[2], variant: m[3], dataH: +m[4] }));
const cssFraction = (cls, prop, css = preview) => {
  const m = new RegExp(`\\.${cls}\\{[^}]*--${prop}:calc\\(var\\(--h\\) \\* ([\\d.]+) / ([\\d.]+)\\)`).exec(css);
  assert.ok(m, `.${cls} gives --${prop} as calc(var(--h) * a / b)`);
  return +m[1] / +m[2];
};

test('the preview draws a zone for the wordmark, the lockup and the mark, each as tall as its logo', () => {
  assert.deepEqual(zones.map((z) => z.cls).sort(), ['zone-lockup', 'zone-mark', 'zone-word']);
  for (const z of zones) {
    assert.equal(z.variant, { 'zone-word': 'wordmark', 'zone-lockup': 'lockup', 'zone-mark': 'mark' }[z.cls], `${z.cls}: the logo variant`);
    assert.equal(z.h, z.dataH, `${z.cls}: --h ${z.h}px is the rendered height ${z.dataH}`);
  }
});

test('the zone padding is the stated rule: the dot height around wordmark and lockup, a quarter of the painted width around the mark', () => {
  for (const [cls, rule] of Object.entries(RULES)) {
    assert.ok(Math.abs(cssFraction(cls, 'px') - rule.x) < 0.0005, `${cls}: sides ${cssFraction(cls, 'px')} vs ${rule.x}`);
    assert.ok(Math.abs(cssFraction(cls, 'py') - rule.y) < 0.0005, `${cls}: above and below ${cssFraction(cls, 'py')} vs ${rule.y}`);
  }
  // the rule in numbers: 42 of the wordmark's 94 units (0.42 em), 0.45 and 0.31 of the heights
  assert.equal(dot.height, 42);
  assert.equal(wordVbH, 94);
  assert.ok(Math.abs(RULES['zone-word'].x - 0.447) < 0.001 && Math.abs(RULES['zone-lockup'].x - 0.3125) < 0.001);
});

test('the zone styles use the padding as the inner outline, so the drawn zone is the padded one', () => {
  assert.match(preview, /\.zone\{[^}]*padding:var\(--py\) var\(--px\)/);
  assert.match(preview, /\.zone::before\{[^}]*inset:var\(--py\) var\(--px\)/);
});

test('minimum sizes: wordmark 16 px, lockup 24 px, mark 16 px painted (a box of 16 x 64 / painted height), the same in the preview and the READMEs', () => {
  // The mark paints markBox.height of its markVbH units, so its box must be 16 * markVbH / markBox.height
  // for 16 px painted. Wordmark and lockup: the viewBox is the painted extent, the box height is the painted height.
  const markMinBox = 16 * markVbH / markBox.height;
  assert.ok(Math.abs(markBox.height - 50.4) < 0.01, `painted height ${markBox.height} of ${markVbH} units`);
  assert.ok(markMinBox > 20.3 && markMinBox < 20.35, `mark box minimum ${markMinBox}`);
  const flat = (t) => t.replace(/\s+/g, ' ');
  assert.match(flat(usageReadme), /\| Wordmark \| 16 px \|\s*\| Lockup \| 24 px \|\s*\| Mark \| 16 px painted \(a 64-unit box of at least about 20\.3 px\) \|/, 'LogoUsage README: minimum sizes');
  assert.match(flat(usageReadme), /16 px is the height of the painted plates, not of the 64-unit box/, 'LogoUsage README: painted-height rule');
  assert.match(flat(usageReadme), /50\.4 of the box's 64 units/, 'LogoUsage README: the painted share');
  assert.match(flat(usageReadme), /16 × 64 \/ 50\.4 ≈ 20\.3 px/, 'LogoUsage README: the derivation');
  assert.match(flat(usageReadme), /box height is the painted height/, 'LogoUsage README: wordmark and lockup are box heights');
  assert.match(flat(usageReadme), /small variant[^.]*box of 16 px/, 'LogoUsage README: product small variant is a 16 px box');
  assert.match(flat(logoReadme), /wordmark 16px, lockup 24px, mark 16px painted\./, 'Logo README: minimum sizes');
  assert.match(flat(logoReadme), /`height` is the box height[^.]*50\.4 of its 64 units[^.]*`height` 20\.32/, 'Logo README: the box height the prop needs');
  assert.match(flat(read('project/assets/Logos/products/README.md')), /small variant of the mark is used at a box of 16 px or more \(16 px is its pixel grid\)[^.]*\. The pklnx mark is different: its minimum is 16 px painted height, a box of about 20\.3 px/, 'products README: the two minimums');
  for (const [name, text] of [['LogoUsage README', usageReadme], ['Logo README', logoReadme]]) {
    // the old minimum of 20 px (a box height that painted only 16 px at 80 %) must not come back; "20.3" and "20.32" are the box
    assert.doesNotMatch(text, /(?<![\d.])20 ?px\b/, `${name}: the old 20 px minimum is gone`);
  }
  // 1:1 samples of the minimum sizes in the preview, on both grounds: the mark's box is the derived height
  const samples = [...preview.matchAll(/data-logo="(wordmark|lockup|mark)" data-h="([\d.]+)"/g)].map((m) => ({ v: m[1], h: +m[2] }));
  const count = (v, h) => samples.filter((s) => s.v === v && Math.abs(s.h - h) < 0.005).length;
  assert.equal(count('wordmark', 16), 2, 'wordmark 16 px on G100 and on White');
  assert.equal(count('lockup', 24), 2, 'lockup 24 px on G100 and on White');
  assert.equal(count('mark', Math.round(markMinBox * 100) / 100), 2, `mark box ${markMinBox.toFixed(2)} px on G100 and on White`);
  assert.equal(count('mark', 16), 0, 'no mark sample with a 16 px box (it paints only about 12.6 px)');
  assert.equal([...preview.matchAll(/mark 16 px painted height/g)].length, 2, 'both captions say the mark minimum is painted height');
});
