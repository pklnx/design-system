// Renders the archivum draft marks (throwaway, not part of the build) and checks them.
//
//   python3 drafts/archivum/archivum_drafts.py && node drafts/archivum/render_drafts.mjs
//
// Writes per concept <A|B|C>/archivum-favicon-32.png and archivum-app-icon-default-512.png, and
// contact-sheet.png (2400 px wide, 1:1). Renders with @resvg/resvg-js as scripts/render_pngs.mjs.
// Checks, and fails on:
// - the maskable icon: the farthest pixel that the glyph (shadow included) changes, measured from
//   the canvas centre, must lie inside the safe circle (shapes.json safeRadius);
// - the flat mark: its painted box, rendered, must match the box in shapes.json (within 0.6 units);

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const shapes = JSON.parse(readFileSync(path.join(HERE, 'shapes.json'), 'utf8'));

function render(svg, width) {
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } });
  const img = r.render();
  return { png: img.asPng(), pixels: img.pixels, width: img.width, height: img.height };
}

// The bounding box of the pixels with alpha above `min`, in px.
function alphaBox({ pixels, width, height }, min = 8) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (pixels[(y * width + x) * 4 + 3] > min) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  return [x0, y0, x1 + 1, y1 + 1];
}

const failures = [];
for (const [key, c] of Object.entries(shapes.concepts)) {
  const dir = path.join(HERE, key);
  const file = (n) => readFileSync(path.join(dir, `archivum-${n}.svg`), 'utf8');
  writeFileSync(path.join(dir, 'archivum-favicon-32.png'), render(file('favicon'), 32).png);
  writeFileSync(path.join(dir, 'archivum-app-icon-default-512.png'), render(file('app-icon-default'), 512).png);

  // Maskable: the icon against the same icon without its glyph group; the farthest changed pixel.
  const mask = readFileSync(path.join(HERE, '.render', `${key}-icon-maskable.svg`), 'utf8');
  const bare = mask.replace(/<g transform="[^"]*"><g filter="url\(#shadow\)">[\s\S]*<\/g><\/g>/, '');
  if (bare === mask) throw new Error(`${key}: the maskable glyph group was not found`);
  const a = render(mask, 512), b = render(bare, 512);
  let far = 0;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const i = (y * 512 + x) * 4;
    const d = Math.max(Math.abs(a.pixels[i] - b.pixels[i]), Math.abs(a.pixels[i + 1] - b.pixels[i + 1]), Math.abs(a.pixels[i + 2] - b.pixels[i + 2]));
    if (d > 2) far = Math.max(far, Math.hypot(x + 0.5 - 256, y + 0.5 - 256));
  }
  const ok = far <= shapes.safeRadius;
  console.log(`${key} maskable: farthest changed pixel r ${far.toFixed(1)} (safe ${shapes.safeRadius}) ${ok ? 'ok' : 'FAIL'}`);
  if (!ok) failures.push(`${key}: maskable glyph reaches r ${far.toFixed(1)}`);

  // Flat mark: rendered at 1000 px (10 px per unit), the painted box against shapes.json.
  const flat = alphaBox(render(file('mark-light'), 1000)).map((v) => v / 10);
  const off = Math.max(...flat.map((v, i) => Math.abs(v - c.box[i])));
  console.log(`${key} flat mark: rendered box ${flat.join(' ')} vs ${c.box.join(' ')} ${off <= 0.6 ? 'ok' : 'FAIL'}`);
  if (off > 0.6) failures.push(`${key}: flat box off by ${off}`);

  // Small variant at 16 px: its painted box in px, for the record (archivum_drafts.py checks that
  // its anchors lie on even units, whole pixels at 16 px).
  console.log(`${key} small 16 px: painted px box ${alphaBox(render(file('mark-small-light'), 16), 127).join(' ')}`);
}

const sheet = readFileSync(path.join(HERE, 'contact-sheet.svg'), 'utf8');
const s = render(sheet, 2400);
writeFileSync(path.join(HERE, 'contact-sheet.png'), s.png);
console.log(`contact-sheet.png ${s.width} x ${s.height}`);
mkdirSync(path.join(HERE, '.render'), { recursive: true });
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
