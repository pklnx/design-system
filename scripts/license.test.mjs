// The licence files (pklnx/design-system-legacy#134, part 1 pklnx/design-system-legacy#135): LICENSE is the PolyForm Strict License 1.0.0
// verbatim (byte-equal to keepia/archive's LICENSE), NOTICE names the holder, the licence, the two
// exceptions and the MIT cut-off, and BRAND-ASSETS.md lists every brand asset file. Part 3 (pklnx/design-system-legacy#137):
// no tracked file names the product that moved to another repository and design system.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

// keepia/archive LICENSE at a5f19db: 3593 bytes.
const LICENSE_SHA256 = 'e2361f52ad5be22b937a6e983c824a534c5cffa454b6c34af2f8ce0c2cdf7c1a';

test('LICENSE is the PolyForm Strict License 1.0.0, byte for byte', () => {
  const bytes = readFileSync(path.join(ROOT, 'LICENSE'));
  assert.equal(bytes.length, 3593);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), LICENSE_SHA256);
  assert.equal(bytes.toString('utf8').split('\n')[0], '# PolyForm Strict License 1.0.0');
});

test('NOTICE names the holder, the licence, both exceptions and the MIT cut-off at 0.3.0', () => {
  const notice = read('NOTICE');
  for (const s of ['Copyright (c) 2026 Patrick Klein', 'PolyForm Strict License 1.0.0', 'LICENSE', 'BRAND-ASSETS.md', 'THIRD_PARTY_NOTICES.md', 'LICENSE is the binding text']) {
    assert.ok(notice.includes(s), `NOTICE: ${s}`);
  }
  assert.match(notice, /up to and including 0\.3\.0[\s\S]*MIT License/);
  assert.match(notice, /Versions after 0\.3\.0 are\s+licensed under the PolyForm Strict License 1\.0\.0/);
});

// Every file below dir, as a path relative to ROOT with forward slashes.
const walk = (dir) => readdirSync(path.join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

test('BRAND-ASSETS.md lists the SVG and PNG files under Logos, Patterns and Social and the logo geometry, and nothing of the Carbon icons', () => {
  const text = read('BRAND-ASSETS.md');
  assert.ok(text.includes('Copyright (c) 2026 Patrick Klein. All rights reserved.'));
  const files = /^## Files\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text)?.[1];
  assert.ok(files, 'a section "Files"');
  const items = files.split('\n').filter((l) => l.startsWith('- '));
  const dirs = [];
  const single = [];
  for (const item of items) {
    const m = /^- The SVG and PNG files under `(project\/assets\/[^`]+\/)`/.exec(item);
    if (m) dirs.push(m[1]);
    else single.push(/^- `([^`]+)`/.exec(item)?.[1]);
  }
  assert.deepEqual(dirs, ['project/assets/Logos/', 'project/assets/Patterns/', 'project/assets/Social/']);
  assert.ok(files.includes('`project/assets/Logos/products/`'), 'products/ is named with Logos/');
  assert.deepEqual(single, ['theme/logo-geometry.json']);
  for (const p of [...dirs, ...single]) assert.ok(existsSync(path.join(ROOT, p)), `${p} exists`);
  // Every SVG and PNG under the asset groups other than Icons lies under a listed directory.
  const groups = readdirSync(path.join(ROOT, 'project/assets')).filter((g) => g !== 'Icons');
  const images = groups.flatMap((g) => walk(`project/assets/${g}`)).filter((f) => /\.(svg|png)$/.test(f));
  assert.ok(images.length > 20, 'the asset files are read');
  for (const f of images) assert.ok(dirs.some((d) => f.startsWith(d)), `${f} is listed`);
  assert.doesNotMatch(items.join('\n'), /project\/assets\/Icons/, 'the Carbon icons are no brand assets');
  assert.doesNotMatch(text, new RegExp(['mail', 'archive'].join('.'), 'i'));
});

// The name is built from parts, so this file does not match itself. Every tracked file (git ls-files,
// so node_modules is not read; package-lock.json is) is checked by its path and its bytes.
test('no tracked file names the removed product, in its path or its content', () => {
  const name = new RegExp(['mail', 'archive'].join('[- ]'), 'i');
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
  assert.ok(files.length > 200 && files.includes('package-lock.json') && files.includes('docs/development/process.md'), `${files.length} tracked files`);
  const hits = [];
  for (const f of files) {
    if (name.test(f)) { hits.push(`${f} (path)`); continue; }
    if (!existsSync(path.join(ROOT, f))) continue; // deleted in the working tree, not yet in the index
    const text = readFileSync(path.join(ROOT, f), 'latin1');
    const line = text.split('\n').findIndex((l) => name.test(l));
    if (line >= 0) hits.push(`${f}:${line + 1}`);
  }
  assert.deepEqual(hits, []);
});
