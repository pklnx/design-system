// The licence files (pklnx/design-system-legacy#134, part 1 pklnx/design-system-legacy#135): LICENSE is the PolyForm Strict License 1.0.0
// verbatim (byte-equal to keepia/archive's LICENSE), NOTICE names the holder, the licence, the two
// exceptions and the MIT cut-off, and BRAND-ASSETS.md lists every brand asset file. Part 3 (pklnx/design-system-legacy#137):
// no tracked file names the product that moved to another repository and design system. #50: the
// package contains the archivum marks under the terms in BRAND-ASSETS.md, which it contains too.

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

const flat = (text) => text.replace(/\s+/g, ' ');

// #50: the brand-asset exception names the archivum marks in the package and their terms.
test('NOTICE: the package contains the archivum marks under the terms in BRAND-ASSETS.md, which it contains as well', () => {
  const notice = flat(read('NOTICE'));
  assert.ok(notice.includes('- the brand assets listed in BRAND-ASSETS.md (all rights reserved). The package contains some of them, marks, lockups and app icons of the product archivum, under the terms in BRAND-ASSETS.md, which the package contains as well;'), 'the exception');
  assert.doesNotMatch(notice, /none of them is in the package/i);
});

test('BRAND-ASSETS.md: archivum in the list, "In the package" with its terms, the copies in the package under Files', () => {
  const text = read('BRAND-ASSETS.md');
  const all = flat(text);
  assert.ok(all.includes('- the marks, lockups, app icons and social image of the product archivum.'), 'the list');
  assert.doesNotMatch(all, /none of them is in the package/i);
  const pkg = /^## In the package\n([\s\S]*?)(?=^## )/m.exec(text)?.[1];
  assert.ok(pkg, 'a section "In the package" before "Files"');
  assert.equal(flat(pkg).trim(), 'The package contains the archivum files listed in its `package.json` `files`. They remain brand assets of pklnx.space, all rights reserved. Unchanged, they may be used as the marks of the pklnx product archivum: in its web interface, its documentation and its container image, as distributed by pklnx.space or built unchanged from archivum\'s published source. Any other use, and any change to them, needs permission.');
  assert.match(all, /`project\/assets\/Logos\/products\/`, and their copies in the package/);
});

// The old name of the product that moved away in pklnx/design-system-legacy#137, as a whole word. Narrowed
// by #50 after the maintainer's decision of 2026-12-19: the product returns as archivum, "an email
// archive for companies", and "email archive" must not match. Built from parts, so this file does not
// match itself. Known edges, accepted: the hyphenated spelling of "email" followed by "archive" still
// matches (a false positive: the hyphen is a word boundary); plurals and forms joined by "_" or "/"
// are not caught.
const OLD_NAME = new RegExp(`\\b${['mail', 'archive'].join('[- ]')}\\b`, 'i');

test('the old-name ban matches the old name in its forms, but not "email archive"', () => {
  const join = (sep, a = 'mail', b = 'archive') => `${a}${sep}${b}`;
  for (const hit of [join('-'), join(' ', 'Mail', 'Archive'), `pklnx/${join('-')}`, join(' '), `the ${join('-')} repo`]) assert.match(hit, OLD_NAME, hit);
  for (const miss of [join(' ', 'email'), `An ${join(' ', 'email')} for companies`]) assert.doesNotMatch(miss, OLD_NAME, miss);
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
  assert.doesNotMatch(text, OLD_NAME);
});

// The name is built from parts, so this file does not match itself. Every tracked file (git ls-files,
// so node_modules is not read; package-lock.json is) is checked by its path and its bytes.
test('no tracked file names the removed product, in its path or its content', () => {
  const name = OLD_NAME;
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
  assert.ok(files.length > 150 && files.includes('package-lock.json') && files.includes('docs/development/process.md'), `${files.length} tracked files`);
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
