import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BASELINE,
  ROOT,
  assertNewer,
  baselineReader,
  buildNotes,
  diffFlat,
  diffFoundation,
  diffTokens,
  exportEntries,
  findPreviousTag,
  git,
  gitBlobSha,
  integrityOf,
  leaves,
  previousRelease,
  tagReader,
} from './release-notes.mjs';

const FIXTURES = fileURLToPath(new URL('./fixtures/', import.meta.url));
const fixture = (name) => join(FIXTURES, name);
const previousTokensText = readFileSync(fixture('tokens-previous.json'), 'utf8');
const FOUNDATION_PREVIOUS = fixture('pklnx-tokens-previous.json');
const FOUNDATION_CURRENT = fixture('pklnx-tokens-current.json');
const previousFoundationText = readFileSync(FOUNDATION_PREVIOUS, 'utf8');
// package.json at the previous release: the exports of legacy v0.2.3 (`./theme`
// with `sass` and `default`, and `./theme/vitepress.css`).
const previousPackageText = readFileSync(fixture('package-previous.json'), 'utf8');
const PACKAGE_CURRENT = fixture('package-current.json');

// sha512 of the three bytes "abc", base64 (openssl dgst -sha512 -binary | openssl base64 -A).
const ABC_INTEGRITY = 'sha512-3a81oZNherrMQXNJriBBMRLm+k6JqX6iCp7u5ktV05ohkpkqJ0/BqDa6PCOj/uu9RU1EI2Q86A4qmslPpUyknw==';

// The real baseline's source with the previous fixtures as its
// theme/tokens.json and package.json (git hash-object scripts/fixtures/...).
const FIXTURE_BASELINE = {
  ...BASELINE,
  dir: FIXTURES,
  files: {
    'theme/tokens.json': { file: 'tokens-previous.json', blob: '24a093ec65459a42b9e685d65928b1eff10304fc' },
    'package.json': { file: 'package-previous.json', blob: '61ac535d6a8c3ab0713d0ffff9fb5bb3beef16e8' },
  },
};

// A baseline that fails as soon as anything reads it.
const UNREADABLE_BASELINE = new Proxy(
  {},
  {
    get(_, key) {
      throw new Error(`baseline read: ${String(key)}`);
    },
  },
);

function withTempDir(prefix, fn) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const withTarball = (fn) =>
  withTempDir('release-notes-test-', (dir) => {
    const path = join(dir, 'pklnx-design-system-0.4.0.tgz');
    writeFileSync(path, 'abc');
    return fn(path);
  });

// An error shaped like the one execFileSync throws when git exits non-zero.
function gitError(args, stderr) {
  return Object.assign(new Error(`Command failed: git ${args.join(' ')}\n${stderr}`), { status: 128, stderr });
}

// A git stand-in: `describe` answers with `previousTag` (or fails like git does
// without a tag); `ls-tree --full-tree` and `show` answer for the files at that
// tag, where a file mapped to null (or not listed) is missing.
function fakeGit(previousTag, files = { 'theme/tokens.json': previousTokensText, 'package.json': previousPackageText }) {
  const calls = [];
  const run = (args) => {
    calls.push(args);
    if (args[0] === 'describe') {
      if (!previousTag) throw gitError(args, 'fatal: No names found, cannot describe anything.\n');
      return previousTag + '\n';
    }
    if (args[0] === 'ls-tree' && args[1] === '--full-tree' && args[2] === previousTag && args[3] === '--' && args.length === 5) {
      const text = files[args[4]];
      return text == null ? '' : `100644 blob ${gitBlobSha(Buffer.from(text))}\t${args[4]}\n`;
    }
    if (args[0] === 'show' && args.length === 2 && args[1].startsWith(`${previousTag}:`)) {
      const text = files[args[1].slice(previousTag.length + 1)];
      if (text != null) return text;
    }
    throw new Error(`unexpected git call: ${args.join(' ')}`);
  };
  return { run, calls };
}

// The Tokens section of the notes for the fixtures, against `since`.
const fixtureTokensSection = (since) =>
  [
    '## Tokens',
    '',
    `Changes to \`theme/tokens.json\` since ${since}:`,
    '',
    '### White (light)',
    '',
    '- added `new-token`: `#abcdef`',
    '- removed `old-token` (was `#123456`)',
    '- changed `interactive`: `#7c3aed` → `#6929c4`',
    '',
    '### G100 (dark)',
    '',
    'No changes.',
    '',
  ].join('\n');

// The section of the notes under `heading`, up to the next `## ` heading.
function section(notes, heading) {
  const start = notes.indexOf(`\n${heading}\n`);
  assert.ok(start >= 0, `the notes have ${heading}`);
  const end = notes.indexOf('\n## ', start + 1);
  return notes.slice(start + 1, end < 0 ? undefined : end);
}
const tokensSection = (notes) => section(notes, '## Tokens');
const foundationSection = (notes) => section(notes, '## Foundation tokens');

// The Foundation tokens section for the pklnx-tokens fixtures, against `since`:
// a changed colour, an added value, a removed nested value and a changed
// number, each at its leaf path; the unchanged groups do not appear.
const fixtureFoundationSection = (since) =>
  [
    '## Foundation tokens',
    '',
    `Changes to \`theme/pklnx-tokens.json\` since ${since}:`,
    '',
    '### `light`',
    '',
    '- changed `pklnx-accent`: `#4f46e5` → `#4338ca`',
    '',
    '### `shared`',
    '',
    '- added `pklnx-radius-m`: `10px`',
    '',
    '### `type`',
    '',
    '- removed `styles.pklnx-large-title.compact.fontSize` (was `36px`)',
    '- changed `styles.pklnx-body.variants.reading.lineHeight`: `1.6` → `1.65`',
    '',
  ].join('\n');

test('integrityOf is the sha512 of the bytes, base64', () => {
  assert.equal(integrityOf(Buffer.from('abc')), ABC_INTEGRITY);
});

test('gitBlobSha is what git hash-object prints', () => {
  assert.equal(gitBlobSha(Buffer.alloc(0)), 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391', 'the empty blob');
  withTempDir('release-notes-blob-', (dir) => {
    const bytes = Buffer.from('{\n "größe": "#abcdef"\n}\n\u0000ÿ', 'utf8');
    const path = join(dir, 'blob.bin');
    writeFileSync(path, bytes);
    assert.equal(gitBlobSha(bytes), execFileSync('git', ['hash-object', path], { encoding: 'utf8' }).trim());
  });
});

test('git runs in the repository that holds the script, whatever the current directory', () => {
  const cwd = process.cwd();
  withTempDir('release-notes-cwd-', (away) => {
    process.chdir(away);
    try {
      assert.equal(realpathSync(git(['rev-parse', '--show-toplevel']).trim()), realpathSync(ROOT));
    } finally {
      process.chdir(cwd);
    }
  });
});

test('findPreviousTag asks for the newest v* tag reachable from the built commit', () => {
  const { run, calls } = fakeGit('v0.1.0');
  assert.equal(findPreviousTag('0123abc', run), 'v0.1.0');
  assert.equal(findPreviousTag(undefined, run), 'v0.1.0');
  assert.deepEqual(calls, [
    ['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*', '0123abc'],
    ['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*', 'HEAD'],
  ]);
  assert.equal(findPreviousTag('0123abc', fakeGit(null).run), null);
});

test('findPreviousTag rethrows every git error except "no names found"', () => {
  const failing = (stderr) => (args) => {
    throw gitError(args, stderr);
  };
  for (const stderr of [
    'fatal: Not a valid object name nosuchrev\n',
    "fatal: No tags can describe '9177e6b757b2bee4e2047b876e5091a4de7bc58f'.\nTry --always, or create some tags.\n",
    'fatal: not a git repository (or any of the parent directories): .git\n',
  ]) {
    assert.throws(() => findPreviousTag('HEAD', failing(stderr)), (err) => err.stderr === stderr, stderr);
  }
  const notFound = Object.assign(new Error('spawnSync git ENOENT'), { code: 'ENOENT' });
  assert.throws(
    () =>
      findPreviousTag('HEAD', () => {
        throw notFound;
      }),
    (err) => err === notFound,
  );
});

test('findPreviousTag with real git: no tag, a v* tag, a bad revision', () => {
  withTempDir('release-notes-git-', (dir) => {
    const run = (args) =>
      execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const commit = () =>
      run(['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '--allow-empty', '-m', 'x']);
    run(['init', '-q']);
    commit();
    run(['tag', 'not-a-release']);
    assert.equal(findPreviousTag('HEAD', run), null);
    run(['tag', 'v0.1.0']);
    commit();
    assert.equal(findPreviousTag('HEAD', run), 'v0.1.0');
    assert.throws(() => findPreviousTag('nosuchrev', run), /Not a valid object name/);
  });
});

test('previousRelease with real git reads the files at the tag, also from a subdirectory', () => {
  withTempDir('release-notes-tree-', (dir) => {
    const top = (args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const commit = () =>
      top(['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '--allow-empty', '-m', 'x']);
    top(['init', '-q']);
    mkdirSync(join(dir, 'theme'));
    mkdirSync(join(dir, 'sub'));
    writeFileSync(join(dir, 'theme/tokens.json'), previousTokensText);
    writeFileSync(join(dir, 'package.json'), '{"version":"0.1.0"}\n');
    top(['add', 'theme/tokens.json', 'package.json']);
    commit();
    top(['tag', 'v0.1.0']);
    commit();

    // Every call runs in sub/, so the reader's own pathspec has to reach the root.
    const calls = [];
    const run = (args) => {
      calls.push(args);
      return execFileSync('git', ['-C', join(dir, 'sub'), ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    };
    const previous = previousRelease({ run, baseline: UNREADABLE_BASELINE });
    assert.equal(previous.tag, 'v0.1.0');
    assert.equal(previous.repo, null);
    assert.equal(previous.read('theme/tokens.json'), previousTokensText);
    assert.equal(previous.read('package.json'), '{"version":"0.1.0"}\n');
    // Counter-proof: without --full-tree the same listing from sub/ is empty.
    assert.equal(run(['ls-tree', 'v0.1.0', '--', 'theme/tokens.json']), '');

    calls.length = 0;
    assert.equal(previous.read('theme/pklnx-tokens.json'), null, 'a file missing at the tag');
    assert.deepEqual(calls, [['ls-tree', '--full-tree', 'v0.1.0', '--', 'theme/pklnx-tokens.json']], 'no git show for a missing file');

    assert.throws(() => previous.read('theme'), /theme at v0\.1\.0 is not a file/);
    assert.throws(() => tagReader('v9.9.9', run)('theme/tokens.json'), /Not a valid object name v9\.9\.9/);
  });
});

test('at a tag, a missing theme/tokens.json or package.json throws; only theme/pklnx-tokens.json may be missing', () => {
  const { run } = fakeGit('v0.4.0', { 'theme/tokens.json': null, 'package.json': null, 'theme/pklnx-tokens.json': null });
  const read = tagReader('v0.4.0', run);
  assert.throws(() => read('theme/tokens.json'), /^Error: theme\/tokens\.json is missing at v0\.4\.0$/);
  assert.throws(() => read('package.json'), /^Error: package\.json is missing at v0\.4\.0$/);
  assert.equal(read('theme/pklnx-tokens.json'), null);
  assert.throws(
    () =>
      buildNotes({ tag: 'v0.5.0', tarballPath: '/nonexistent.tgz', tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run, baseline: UNREADABLE_BASELINE }),
    /theme\/tokens\.json is missing at v0\.4\.0/,
  );
});

test('the committed baseline copies have the pinned blob SHAs of legacy v0.3.0', () => {
  assert.deepEqual(
    { tag: BASELINE.tag, repo: BASELINE.repo, commit: BASELINE.commit, absent: BASELINE.absent },
    { tag: 'v0.3.0', repo: 'pklnx/design-system-legacy', commit: 'be097d011366eeced49fcce6752af54bf5b508ea', absent: ['theme/pklnx-tokens.json'] },
  );
  assert.deepEqual(BASELINE.files, {
    'theme/tokens.json': { file: 'tokens-v0.3.0.json', blob: 'cb6bf6604c0d847668fbe558ae62746d9f7dc8e4' },
    'package.json': { file: 'package-v0.3.0.json', blob: 'ccc594b16c8892a379e372c10b7de2ae36a97cca' },
  });
  for (const { file, blob } of Object.values(BASELINE.files)) {
    assert.equal(gitBlobSha(readFileSync(join(BASELINE.dir, file))), blob, file);
  }
});

test('a baseline copy that differs from its pin fails the notes', () => {
  withTempDir('release-notes-baseline-', (dir) => {
    const bytes = readFileSync(fixture('tokens-previous.json'));
    bytes[bytes.indexOf('#7c3aed') + 1] = '8'.charCodeAt(0); // one byte
    writeFileSync(join(dir, 'tokens-previous.json'), bytes);
    assert.throws(
      () =>
        withTarball((tarballPath) =>
          buildNotes({ tag: 'v0.4.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run: fakeGit(null).run, baseline: { ...FIXTURE_BASELINE, dir } }),
        ),
      /tokens-previous\.json does not match theme\/tokens\.json at v0\.3\.0 of pklnx\/design-system-legacy/,
    );
  });
});

test('the baseline pin is checked on the bytes of the copy, before any decoding', () => {
  withTempDir('release-notes-bytes-', (dir) => {
    // Not valid UTF-8: decoding and encoding again would change these bytes.
    const path = join(dir, 'tokens.json');
    writeFileSync(path, Buffer.from([0x7b, 0x22, 0xff, 0xfe, 0x22, 0x7d, 0x0a]));
    const blob = execFileSync('git', ['hash-object', path], { encoding: 'utf8' }).trim();
    const read = baselineReader({ ...FIXTURE_BASELINE, dir, files: { 'theme/tokens.json': { file: 'tokens.json', blob } } });
    assert.equal(read('theme/tokens.json'), '{"��"}\n');
  });
});

test('without a v* tag the token diff runs against the baseline and names it', () => {
  const { run, calls } = fakeGit(null);
  const notes = withTarball((tarballPath) =>
    buildNotes({ tag: 'v0.4.0', tarballPath, rev: 'cafe1234', tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run, baseline: FIXTURE_BASELINE }),
  );
  assert.deepEqual(calls, [['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*', 'cafe1234']], 'no ls-tree or show without a tag');
  assert.equal(tokensSection(notes), fixtureTokensSection('v0.3.0 (pklnx/design-system-legacy)'));
});

test('theme/pklnx-tokens.json absent at the baseline: one summary line with the values per group, no lists', () => {
  assert.ok(FIXTURE_BASELINE.absent.includes('theme/pklnx-tokens.json'));
  const notes = withTarball((tarballPath) =>
    buildNotes({ tag: 'v0.4.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run: fakeGit(null).run, baseline: FIXTURE_BASELINE }),
  );
  const foundation = foundationSection(notes);
  assert.equal(
    foundation,
    [
      '## Foundation tokens',
      '',
      '`theme/pklnx-tokens.json` is new since v0.3.0 (pklnx/design-system-legacy): 12 values in light (2), dark (2), shared (2), type (5), breakpoints (1).',
      '',
    ].join('\n'),
  );
  assert.ok(!foundation.includes('### '), 'no group headings');
});

test('theme/pklnx-tokens.json missing at a v* tag: the summary names the tag', () => {
  const { run, calls } = fakeGit('v0.4.1');
  const notes = withTarball((tarballPath) =>
    buildNotes({ tag: 'v0.5.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run, baseline: UNREADABLE_BASELINE }),
  );
  assert.match(foundationSection(notes), /^`theme\/pklnx-tokens\.json` is new since v0\.4\.1: 12 values in light \(2\),/m);
  assert.ok(!calls.some((args) => args[0] === 'show' && args[1].endsWith(':theme/pklnx-tokens.json')), 'no git show for the missing file');
});

test('Foundation tokens: added, removed and changed values at their leaf paths, unchanged groups left out', () => {
  const { run } = fakeGit('v0.4.1', { 'theme/tokens.json': previousTokensText, 'package.json': previousPackageText, 'theme/pklnx-tokens.json': previousFoundationText });
  const notes = withTarball((tarballPath) =>
    buildNotes({ tag: 'v0.5.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run, baseline: UNREADABLE_BASELINE }),
  );
  assert.equal(foundationSection(notes), fixtureFoundationSection('v0.4.1'));
  // A shallow diff of the top-level values of `type` would report one change of `styles`.
  assert.ok(!/`styles`/.test(notes));
});

test('Foundation tokens: identical files give "No changes."', () => {
  const { run } = fakeGit('v0.4.1', { 'theme/tokens.json': previousTokensText, 'package.json': previousPackageText, 'theme/pklnx-tokens.json': readFileSync(FOUNDATION_CURRENT, 'utf8') });
  const notes = withTarball((tarballPath) =>
    buildNotes({ tag: 'v0.5.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run, baseline: UNREADABLE_BASELINE }),
  );
  assert.equal(
    foundationSection(notes),
    ['## Foundation tokens', '', 'Changes to `theme/pklnx-tokens.json` since v0.4.1:', '', 'No changes.', ''].join('\n'),
  );
});

test('a missing current theme/pklnx-tokens.json fails the notes', () => {
  assert.throws(
    () =>
      withTarball((tarballPath) =>
        buildNotes({ tag: 'v0.4.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: fixture('nosuch.json'), run: fakeGit(null).run, baseline: FIXTURE_BASELINE }),
      ),
    (err) => err.code === 'ENOENT',
  );
});

test('leaves flattens objects to dotted paths; arrays and scalars are leaves', () => {
  const value = JSON.parse('{"a":{"b":{"c":1.45},"d":[1,{"e":2}]},"f":"x","g":null,"h":{}}');
  assert.deepEqual([...leaves(value)], [
    ['a.b.c', 1.45],
    ['a.d', [1, { e: 2 }]],
    ['f', 'x'],
    ['g', null],
  ]);
});

test('diffFlat compares values, not identities, and sorts by path', () => {
  const parse = (text) => leaves(JSON.parse(text));
  const before = parse('{"z":[1,2],"n":1.45,"s":"8px","gone":true}');
  const after = parse('{"z":[1,2],"n":1.5,"s":"8px","b":{"new":0},"a":"x"}');
  assert.deepEqual(diffFlat(before, after), {
    added: [{ name: 'a', value: 'x' }, { name: 'b.new', value: 0 }],
    removed: [{ name: 'gone', value: true }],
    changed: [{ name: 'n', from: 1.45, to: 1.5 }],
  });
  assert.deepEqual(diffFlat(parse('{"z":[1,2]}'), parse('{"z":[1,2]}')), { added: [], removed: [], changed: [] });
});

test('diffFlat reports a changed array leaf and a changed value type', () => {
  const parse = (text) => leaves(JSON.parse(text));
  assert.deepEqual(diffFlat(parse('{"z":[1,2],"t":"1.5"}'), parse('{"z":[1,3],"t":1.5}')), {
    added: [],
    removed: [],
    changed: [
      { name: 't', from: '1.5', to: 1.5 },
      { name: 'z', from: [1, 2], to: [1, 3] },
    ],
  });
});

test('leaves throws on a key that is empty or contains "."', () => {
  // {"a.b": 1} and {"a": {"b": 1}} would both be the path a.b.
  assert.throws(() => leaves({ 'a.b': 1, a: { c: 2 } }), /^Error: the key "a\.b" is empty or contains "\."$/);
  assert.throws(() => leaves({ a: { 'b.c': 1 } }), /^Error: the key "b\.c" under a is empty or contains "\."$/);
  assert.throws(() => leaves({ a: { '': 1 } }), /^Error: the key "" under a is empty or contains "\."$/);
  assert.throws(() => diffFoundation(null, { type: { styles: { 'x.y': '1px' } } }), /the key "x\.y" under styles/);
  // The real file has no such key.
  const tokens = JSON.parse(readFileSync(join(ROOT, 'theme/pklnx-tokens.json'), 'utf8'));
  assert.ok(diffFoundation(tokens, tokens).groups.length > 0);
});

test('diffFoundation diffs an added or removed group against an empty one', () => {
  const { groups } = diffFoundation({ old: { x: '1px' }, kept: { y: 1 } }, { kept: { y: 1 }, fresh: { z: [0] } });
  assert.deepEqual(groups, [
    { group: 'kept', added: [], removed: [], changed: [] },
    { group: 'fresh', added: [{ name: 'z', value: [0] }], removed: [], changed: [] },
    { group: 'old', added: [], removed: [{ name: 'x', value: '1px' }], changed: [] },
  ]);
});

test('diffFoundation throws on a file or a group that is not an object', () => {
  assert.throws(() => diffFoundation(null, []), /^Error: the current theme\/pklnx-tokens\.json is not an object$/);
  assert.throws(() => diffFoundation(null, { light: '#ffffff' }), /^Error: the group light of the current theme\/pklnx-tokens\.json is not an object$/);
  assert.throws(() => diffFoundation({ light: ['#ffffff'] }, { light: {} }), /^Error: the group light of the previous theme\/pklnx-tokens\.json is not an object$/);
});

test('the real theme/pklnx-tokens.json: the summary counts every value of every group', () => {
  const tokens = JSON.parse(readFileSync(join(ROOT, 'theme/pklnx-tokens.json'), 'utf8'));
  const { counts } = diffFoundation(null, tokens);
  assert.deepEqual(counts.map((c) => c.group), ['light', 'dark', 'shared', 'compact', 'coarse', 'reducedMotion', 'type', 'breakpoints']);
  assert.ok(counts.every((c) => c.count > 0));
});

test('without a v* tag the baseline reads its files and absent list, and throws for any other file', () => {
  const previous = previousRelease({ run: fakeGit(null).run, baseline: FIXTURE_BASELINE });
  assert.deepEqual([previous.tag, previous.repo], ['v0.3.0', 'pklnx/design-system-legacy']);
  assert.equal(previous.read('theme/tokens.json'), previousTokensText);
  assert.equal(previous.read('package.json'), previousPackageText);
  assert.equal(previous.read('theme/pklnx-tokens.json'), null);
  for (const path of ['theme/other.json', 'toString', '__proto__']) {
    assert.throws(() => previous.read(path), new RegExp(`^Error: ${path.replace('.', '\\.')} is not in the baseline v0\\.3\\.0 of pklnx/design-system-legacy$`), path);
  }
});

test('without a v* tag and without a baseline the notes fail', () => {
  const { run } = fakeGit(null);
  assert.throws(
    () => withTarball((tarballPath) => buildNotes({ tag: 'v0.4.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run, baseline: null })),
    /no v\* tag is reachable from HEAD and there is no baseline: no previous release to compare against/,
  );
});

test('with a v* tag the baseline is never read', () => {
  const { run, calls } = fakeGit('v0.4.1', { 'theme/tokens.json': previousTokensText, 'package.json': previousPackageText, 'theme/pklnx-tokens.json': previousFoundationText });
  const notes = withTarball((tarballPath) =>
    buildNotes({ tag: 'v0.5.0', tarballPath, rev: 'cafe1234', tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run, baseline: UNREADABLE_BASELINE }),
  );
  assert.deepEqual(calls, [
    ['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*', 'cafe1234'],
    ['ls-tree', '--full-tree', 'v0.4.1', '--', 'theme/tokens.json'],
    ['show', 'v0.4.1:theme/tokens.json'],
    ['ls-tree', '--full-tree', 'v0.4.1', '--', 'theme/pklnx-tokens.json'],
    ['show', 'v0.4.1:theme/pklnx-tokens.json'],
    ['ls-tree', '--full-tree', 'v0.4.1', '--', 'package.json'],
    ['show', 'v0.4.1:package.json'],
  ]);
  assert.equal(tokensSection(notes), fixtureTokensSection('v0.4.1'));
  assert.equal(foundationSection(notes), fixtureFoundationSection('v0.4.1'));
});

test('the release tag must be vX.Y.Z and newer than the previous release, compared per number', () => {
  assertNewer('v0.4.0', 'v0.3.0');
  assertNewer('v0.3.1', 'v0.3.0');
  assertNewer('v1.0.0', 'v0.99.99');
  assertNewer('v0.10.0', 'v0.9.0'); // a string comparison says no
  assertNewer('v0.3.10', 'v0.3.9');
  for (const [tag, previous] of [
    ['v0.3.0', 'v0.3.0'],
    ['v0.2.9', 'v0.3.0'],
    ['v0.9.0', 'v0.10.0'],
    ['v0.3.0', 'v1.0.0'],
  ]) {
    assert.throws(() => assertNewer(tag, previous), new RegExp(`^Error: the release tag ${tag} is not newer than the previous release ${previous}$`), `${tag} after ${previous}`);
  }
  for (const [tag, previous, bad] of [
    ['v0.4.0', 'v1.0.0-rc.1', "the previous release tag 'v1.0.0-rc.1' is not vX.Y.Z"],
    ['v0.4.0', 'v1', "the previous release tag 'v1' is not vX.Y.Z"],
    ['v0.4.0', 'v1-test', "the previous release tag 'v1-test' is not vX.Y.Z"],
    ['v0.4', 'v0.3.0', "the release tag 'v0.4' is not vX.Y.Z"],
    ['0.4.0', 'v0.3.0', "the release tag '0.4.0' is not vX.Y.Z"],
    ['v0.4.0-rc.1', 'v0.3.0', "the release tag 'v0.4.0-rc.1' is not vX.Y.Z"],
  ]) {
    assert.throws(() => assertNewer(tag, previous), (err) => err.message === bad, `${tag} after ${previous}`);
  }
});

test('buildNotes applies the tag guard against the baseline and against a git tag', () => {
  const build = (tag, run) =>
    withTarball((tarballPath) => buildNotes({ tag, tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run, baseline: FIXTURE_BASELINE }));
  assert.throws(() => build('v0.3.0', fakeGit(null).run), /release tag v0\.3\.0 is not newer than the previous release v0\.3\.0$/);
  assert.throws(() => build('v0.2.9', fakeGit(null).run), /release tag v0\.2\.9 is not newer than the previous release v0\.3\.0$/);
  assert.match(build('v0.4.0', fakeGit(null).run), /since v0\.3\.0 \(pklnx\/design-system-legacy\):/);
  assert.throws(() => build('v0.4.0', fakeGit('v0.4.0').run), /release tag v0\.4\.0 is not newer than the previous release v0\.4\.0$/);
  assert.throws(() => build('v0.5.0', fakeGit('v1.0.0-rc.1').run), /previous release tag 'v1\.0\.0-rc\.1' is not vX\.Y\.Z/);
  assert.match(build('v0.10.0', fakeGit('v0.9.0').run), /since v0\.9\.0:/);
});

test('the real baseline: theme/tokens.json and package.json of v0.3.0 parse', () => {
  const read = baselineReader(BASELINE);
  const tokens = JSON.parse(read('theme/tokens.json'));
  for (const key of ['light', 'dark', 'changed']) assert.equal(typeof tokens[key], 'object', key);
  const pkg = JSON.parse(read('package.json'));
  assert.deepEqual([pkg.name, pkg.version], ['@pklnx/design-system', '0.3.0']);
  assert.equal(read('theme/pklnx-tokens.json'), null);
});

test('diffTokens lists added, removed and changed tokens per theme', () => {
  const diff = diffTokens(JSON.parse(previousTokensText), JSON.parse(readFileSync(fixture('tokens-current.json'), 'utf8')));
  assert.deepEqual(diff.light, {
    added: [{ name: 'new-token', value: '#abcdef' }],
    removed: [{ name: 'old-token', value: '#123456' }],
    changed: [{ name: 'interactive', from: '#7c3aed', to: '#6929c4' }],
  });
  assert.deepEqual(diff.dark, { added: [], removed: [], changed: [] });
});

test('the header names the install URL, the integrity of the tarball bytes and the verify commands', () => {
  const notes = withTarball((tarballPath) =>
    buildNotes({ tag: 'v0.4.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run: fakeGit(null).run, baseline: FIXTURE_BASELINE }),
  );
  const lines = notes.split('\n');
  assert.ok(lines.includes('pnpm add https://github.com/pklnx/design-system/releases/download/v0.4.0/pklnx-design-system-0.4.0.tgz'));
  assert.ok(lines.includes(ABC_INTEGRITY));
  assert.ok(lines.includes('gh release download v0.4.0 --repo pklnx/design-system'));
  assert.ok(lines.includes('gh attestation verify pklnx-design-system-0.4.0.tgz --repo pklnx/design-system \\'));
  assert.ok(lines.includes('  --signer-workflow pklnx/design-system/.github/workflows/release.yml --source-ref refs/heads/main'));
  assert.deepEqual(lines.filter((l) => l.startsWith('## ')), [
    '## Install',
    '## Verify',
    '## Breaking changes',
    '## Exports',
    '## Tokens',
    '## Foundation tokens',
  ]);
});

const breakingSection = (notes) => section(notes, '## Breaking changes');
const exportsSection = (notes) => section(notes, '## Exports');
const NONE_FOUND =
  'None found. The notes check removed exports, export conditions and tokens; other breaking changes are not detected.';

// The notes of v0.5.0 against the tag v0.4.1, where package.json has
// `previousExports` then and `currentExports` now; both token files are
// unchanged unless `files` gives other previous ones.
function notesWithExports(previousExports, currentExports, files = {}) {
  return withTempDir('release-notes-exports-', (dir) => {
    const packagePath = join(dir, 'package.json');
    writeFileSync(packagePath, JSON.stringify({ exports: currentExports }));
    const { run } = fakeGit('v0.4.1', {
      'theme/tokens.json': readFileSync(fixture('tokens-current.json'), 'utf8'),
      'theme/pklnx-tokens.json': readFileSync(FOUNDATION_CURRENT, 'utf8'),
      'package.json': JSON.stringify({ exports: previousExports }),
      ...files,
    });
    return withTarball((tarballPath) =>
      buildNotes({ tag: 'v0.5.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath, run, baseline: UNREADABLE_BASELINE }),
    );
  });
}

test('Breaking changes and Exports against the baseline: removed exports and conditions, added and changed ones', () => {
  const notes = withTarball((tarballPath) =>
    buildNotes({ tag: 'v0.4.0', tarballPath, tokensPath: fixture('tokens-current.json'), foundationPath: FOUNDATION_CURRENT, packagePath: PACKAGE_CURRENT, run: fakeGit(null).run, baseline: FIXTURE_BASELINE }),
  );
  assert.equal(
    breakingSection(notes),
    [
      '## Breaking changes',
      '',
      'Removed since v0.3.0 (pklnx/design-system-legacy); each is a breaking change by README "Version policy":',
      '',
      '- export `./theme [default]` (was `./theme/_index.scss`)',
      '- export `./theme/vitepress.css` (was `./theme/vitepress.css`)',
      '- token `old-token` of `theme/tokens.json`, White (light) (was `#123456`)',
      '',
    ].join('\n'),
  );
  assert.equal(
    exportsSection(notes),
    [
      '## Exports',
      '',
      'Changes to `exports` in `package.json` since v0.3.0 (pklnx/design-system-legacy):',
      '',
      '- added `./ui [default]`: `./ui/index.js`',
      '- added `./ui [types]`: `./ui/index.d.ts`',
      '- removed `./theme [default]` (was `./theme/_index.scss`)',
      '- removed `./theme/vitepress.css` (was `./theme/vitepress.css`)',
      '- changed `./fonts/*`: `./project/fonts/*` → `./assets/fonts/*`',
      '',
    ].join('\n'),
  );
});

test('a removed condition under a subpath that remains is breaking', () => {
  const previous = { './theme': { sass: './theme/_index.scss', default: './theme/_index.scss' } };
  const current = { './theme': { sass: './theme/_index.scss' } };
  // Comparing subpath keys only would find nothing removed here.
  assert.deepEqual(Object.keys(previous).filter((k) => !Object.hasOwn(current, k)), []);
  const notes = notesWithExports(previous, current);
  assert.match(breakingSection(notes), /^- export `\.\/theme \[default\]` \(was `\.\/theme\/_index\.scss`\)$/m);
  assert.match(exportsSection(notes), /^- removed `\.\/theme \[default\]` \(was `\.\/theme\/_index\.scss`\)$/m);
});

test('a string target that becomes a conditions object is breaking', () => {
  const notes = notesWithExports({ './x': './x.js' }, { './x': { import: './x.js', require: './x.cjs' } });
  assert.equal(
    breakingSection(notes),
    ['## Breaking changes', '', 'Removed since v0.4.1; each is a breaking change by README "Version policy":', '', '- export `./x` (was `./x.js`)', ''].join('\n'),
  );
  assert.equal(
    exportsSection(notes),
    [
      '## Exports',
      '',
      'Changes to `exports` in `package.json` since v0.4.1:',
      '',
      '- added `./x [import]`: `./x.js`',
      '- added `./x [require]`: `./x.cjs`',
      '- removed `./x` (was `./x.js`)',
      '',
    ].join('\n'),
  );
});

test('added exports and conditions are listed as added, not as breaking', () => {
  const previous = { './theme': { sass: './theme/_index.scss' } };
  const notes = notesWithExports(previous, { ...previous, './ui': { types: './ui/index.d.ts', default: './ui/index.js' } });
  assert.equal(breakingSection(notes), ['## Breaking changes', '', NONE_FOUND, ''].join('\n'));
  assert.equal(
    exportsSection(notes),
    ['## Exports', '', 'Changes to `exports` in `package.json` since v0.4.1:', '', '- added `./ui [default]`: `./ui/index.js`', '- added `./ui [types]`: `./ui/index.d.ts`', ''].join('\n'),
  );
});

test('unchanged exports and tokens: "No changes." and no breaking change found, naming what is checked', () => {
  const exports = JSON.parse(readFileSync(PACKAGE_CURRENT, 'utf8')).exports;
  // Condition order is not compared: the same conditions in another order are no change.
  const reordered = { ...exports, './ui': { default: './ui/index.js', types: './ui/index.d.ts' } };
  const notes = notesWithExports(reordered, exports);
  assert.equal(breakingSection(notes), ['## Breaking changes', '', NONE_FOUND, ''].join('\n'));
  assert.equal(exportsSection(notes), ['## Exports', '', 'Changes to `exports` in `package.json` since v0.4.1:', '', 'No changes.', ''].join('\n'));
});

test('removed tokens of both token files are breaking; changed and added ones are not', () => {
  const exports = JSON.parse(readFileSync(PACKAGE_CURRENT, 'utf8')).exports;
  const notes = notesWithExports(exports, exports, { 'theme/tokens.json': previousTokensText, 'theme/pklnx-tokens.json': previousFoundationText });
  assert.equal(
    breakingSection(notes),
    [
      '## Breaking changes',
      '',
      'Removed since v0.4.1; each is a breaking change by README "Version policy":',
      '',
      '- token `old-token` of `theme/tokens.json`, White (light) (was `#123456`)',
      '- value `styles.pklnx-large-title.compact.fontSize` of `theme/pklnx-tokens.json`, group `type` (was `36px`)',
      '',
    ].join('\n'),
  );
  // The same notes list the changes and additions in their own sections.
  assert.match(tokensSection(notes), /- changed `interactive`/);
  assert.match(foundationSection(notes), /- changed `pklnx-accent`/);
  assert.match(foundationSection(notes), /- added `pklnx-radius-m`/);
});

test('exportEntries flattens subpaths and condition paths to their targets', () => {
  assert.deepEqual(
    [...exportEntries({ '.': './i.js', './a': { node: { import: './a.mjs', require: './a.cjs' }, default: './a.js' }, './b/*': './b/*' })],
    [
      ['.', './i.js'],
      ['./a [node > import]', './a.mjs'],
      ['./a [node > require]', './a.cjs'],
      ['./a [default]', './a.js'],
      ['./b/*', './b/*'],
    ],
  );
});

test('exportEntries throws on shapes the notes do not read', () => {
  for (const [exports, message] of [
    ['./index.js', '`exports` of the package.json is not an object'],
    [['./index.js'], '`exports` of the package.json is not an object'],
    [undefined, '`exports` of the package.json is not an object'],
    [{ theme: './theme.css' }, 'the key "theme" in `exports` of the package.json is not a subpath'],
    [{ './a': ['./a.js', './b.js'] }, 'the target of ./a in `exports` of the package.json is not a string or an object: ["./a.js","./b.js"]'],
    [{ './a': { import: null } }, 'the target of ./a [import] in `exports` of the package.json is not a string or an object: null'],
  ]) {
    assert.throws(() => exportEntries(exports), (err) => err.message === message, message);
  }
});

test('a previous package.json with an unreadable `exports` fails the notes', () => {
  assert.throws(() => notesWithExports('./index.js', { '.': './index.js' }), /^Error: `exports` of the previous package\.json is not an object$/);
  assert.throws(() => notesWithExports({ '.': './index.js' }, { '.': ['./index.js'] }), /the target of \. in `exports` of the current package\.json/);
});

test('the real package.json and the baseline: 0.4.0 lists the removed ./theme/vitepress.css as breaking', () => {
  const notes = withTarball((tarballPath) => buildNotes({ tag: 'v0.4.0', tarballPath, run: fakeGit(null).run }));
  const breaking = breakingSection(notes);
  assert.match(breaking, /^- export `\.\/theme\/vitepress\.css` \(was `\.\/theme\/vitepress\.css`\)$/m);
  assert.match(exportsSection(notes), /^Changes to `exports` in `package\.json` since v0\.3\.0 \(pklnx\/design-system-legacy\):$/m);
});
