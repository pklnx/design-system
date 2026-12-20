// Issue references in the tracked files. This repository starts from a copy of
// pklnx/design-system-legacy, where a bare `#N` meant that repository's issue or pull request. Here a
// file cites this repository's issues by `#N` (or by a pklnx/design-system issue or pull URL) only for
// the numbers in CITED; an older issue is cited as `pklnx/design-system-legacy#N`.
//
// A reference is `#` and 1 to 4 digits without a leading zero, with no word character, `&`, `#` or `/`
// just before it and no word character or `-` just after it. So `pklnx/design-system-legacy#91`, other
// repositories' references, entities, anchors and hex colours with a leading zero or more than 4 digits
// are no references. In .css, .scss and .svg files a 3- or 4-digit match right after `:`, `=` or a quote
// (spaces allowed) is a colour. The unit cases build their references at runtime, so this file does not
// match itself.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// This repository's issues and pull requests that files cite. Citing another one means adding it here.
export const CITED = [4, 17, 19, 44, 48, 49, 50, 58];

const REF = /(?<![\w&#/])#([1-9]\d{0,3})(?![\w-])/g;
const URL = /github\.com\/pklnx\/design-system\/(?:issues|pull)\/(\d+)/g;
const SHORT = /(?<![\w-])pklnx\/design-system#(\d+)/g;
const COLOUR_FILE = /\.(css|scss|svg)$/;
const COLOUR_BEFORE = /[:="']\s*$/;

// The issue numbers of this repository that one line of the file `file` cites.
export function references(line, file) {
  const found = [];
  for (const m of line.matchAll(REF)) {
    if (COLOUR_FILE.test(file) && m[1].length >= 3 && COLOUR_BEFORE.test(line.slice(0, m.index))) continue;
    found.push(Number(m[1]));
  }
  for (const m of line.matchAll(URL)) found.push(Number(m[1]));
  for (const m of line.matchAll(SHORT)) found.push(Number(m[1]));
  return found;
}

const hit = (line, file = 'x.md') => references(line, file).filter((n) => !CITED.includes(n));
const n = (k) => String(k); // numbers joined at runtime

test('the matcher: what is a reference to this repository', () => {
  const cases = [
    // [line, file, expected numbers outside CITED]
    ['#' + n(91), 'x.md', [91]],
    ['(#' + n(92) + '; the', 'x.md', [92]],
    ['[#' + n(90) + '](https://github.com/pklnx/design-system/issues/' + n(90) + ')', 'x.md', [90, 90]],
    ['see https://github.com/pklnx/design-system/pull/' + n(91), 'x.md', [91]],
    ['pklnx/design-system#' + n(91), 'x.md', [91]],
    ['note: \'#' + n(108) + ' part 4\'', 'x.mjs', [108]],
    ['"note": "#' + n(130) + ' copied"', 'x.json', [130]],
    ['color: #' + n(333), 'x.md', [333]],
    ['pklnx/design-system-legacy#91', 'x.md', []],
    ['[pklnx/design-system-legacy#90](https://github.com/pklnx/design-system-legacy/issues/90)', 'x.md', []],
    ['pklnx/dokumentum#427', 'x.md', []],
    ['fill="#000"', 'x.svg', []],
    ['color: #' + n(333), 'x.css', []],
    ['stroke=\'#' + n(1234) + '\'', 'x.svg', []],
    ['#161616', 'x.md', []],
    ['&#39;', 'x.md', []],
    ['(#foundation)', 'x.md', []],
    ['#' + n(4) + ', part 5', 'x.md', []],
    ['https://github.com/pklnx/design-system/issues', 'x.md', []],
  ];
  for (const [line, file, expected] of cases) assert.deepEqual(hit(line, file), expected, `${file}: ${line}`);
  assert.deepEqual(references('#' + n(4), 'x.md'), [4], 'a number in CITED is still a reference');
});

const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
const scan = () => {
  const offending = [];
  const cited = new Set();
  for (const f of files) {
    if (!existsSync(path.join(ROOT, f))) continue; // deleted in the working tree, not yet in the index
    const buf = readFileSync(path.join(ROOT, f));
    if (buf.includes(0)) continue; // binary
    buf.toString('utf8').split('\n').forEach((line, i) => {
      for (const k of references(line, f)) {
        if (CITED.includes(k)) cited.add(k);
        else offending.push(`${f}:${i + 1} #${k}`);
      }
    });
  }
  return { offending, cited: [...cited].sort((a, b) => a - b) };
};

test('every tracked file cites only the issues in CITED; older ones as pklnx/design-system-legacy#N', () => {
  assert.ok(files.length > 150 && files.includes('README.md') && files.includes('theme/pklnx-carbon.css'), `${files.length} tracked files`);
  const { offending } = scan();
  assert.deepEqual(offending, [], 'a legacy issue is cited as pklnx/design-system-legacy#N; an issue of this repository needs its number in CITED (scripts/issue-refs.test.mjs)');
});

test('CITED holds exactly the numbers the files cite', () => {
  assert.deepEqual(scan().cited, [...CITED].sort((a, b) => a - b), 'remove a number from CITED once no file cites it');
});
