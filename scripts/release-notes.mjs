// Writes the notes of a GitHub release to stdout.
//
//   node scripts/release-notes.mjs <tag> <tarball>
//
// The header names the install command, the tarball's sha512 integrity (what a
// consumer's pnpm-lock.yaml must show) and the verify commands. Then follow,
// each against the previous release:
// - "Breaking changes": every removed export entry (see Exports) and every
//   removed token of theme/tokens.json and value of theme/pklnx-tokens.json,
//   the removals README "Version policy" calls breaking; or that none was
//   found and what is checked.
// - "Exports": the `exports` of package.json, flattened to one entry per
//   subpath, or per subpath and condition path ("./theme [sass]"), with its
//   target; added, removed and changed entries. A subpath whose string target
//   becomes a conditions object is a removed entry plus added ones. The order
//   of the conditions is not compared.
// - "Tokens": theme/tokens.json per theme.
// - "Foundation tokens": theme/pklnx-tokens.json per group, value by value at
//   its dotted leaf path. If the file did not exist at the previous release,
//   that section is one line with the number of values per group instead.
//
// The previous release is the newest v* tag reachable from the checked-out
// commit (HEAD): the release workflow runs this before the new tag exists.
// While this repository has no such tag, it is the baseline BASELINE: v0.3.0 of
// pklnx/design-system-legacy, whose files are committed in
// scripts/release-baseline/ and checked against their pinned git blob SHAs on
// every run. Without a tag and without a baseline the notes fail. Both tags
// must be vX.Y.Z, and the new one must be newer than the previous one.
// Every git call runs in the repository that holds this script, wherever it is
// started from.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const THEMES = ['light', 'dark'];
const DEFAULT_REPO = 'pklnx/design-system';

// The repository root: the parent of scripts/. Derived from this file's
// location, not from the current directory and not through git.
export const ROOT = fileURLToPath(new URL('..', import.meta.url));

// The previous release while this repository has no v* tag: byte copies of the
// files at v0.3.0 of the legacy repository, each pinned to its git blob SHA
// there. `absent` lists the files the notes read that did not exist at v0.3.0.
export const BASELINE = {
  tag: 'v0.3.0',
  repo: 'pklnx/design-system-legacy',
  commit: 'be097d011366eeced49fcce6752af54bf5b508ea',
  dir: fileURLToPath(new URL('./release-baseline/', import.meta.url)),
  files: {
    'theme/tokens.json': { file: 'tokens-v0.3.0.json', blob: 'cb6bf6604c0d847668fbe558ae62746d9f7dc8e4' },
    'package.json': { file: 'package-v0.3.0.json', blob: 'ccc594b16c8892a379e372c10b7de2ae36a97cca' },
  },
  absent: ['theme/pklnx-tokens.json'],
};

// The files that may be missing at a previous release tag; any other file the
// notes read must exist there.
const MAY_BE_ABSENT = ['theme/pklnx-tokens.json'];

export function integrityOf(bytes) {
  return 'sha512-' + createHash('sha512').update(bytes).digest('base64');
}

// The git blob SHA of the bytes, the value `git hash-object` prints.
export function gitBlobSha(bytes) {
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
}

// Runs git without a shell in the repository root and returns stdout.
export function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

// The newest v* tag reachable from `rev`, or null when there is none. git
// describe fails with "No names found" when there is no such tag; any other
// git error (a bad revision, no repository, a v* tag that is not reachable) is
// rethrown, so it fails the release instead of producing notes without one.
export function findPreviousTag(rev = 'HEAD', run = git) {
  try {
    const tag = run(['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*', rev]).trim();
    return tag || null;
  } catch (err) {
    if (/no names found/i.test(`${err?.stderr ?? ''}\n${err?.message ?? ''}`)) return null;
    throw err;
  }
}

// A reader of the files at the release tag `tag`. `--full-tree` resolves the
// path from the repository root wherever git runs; without it ls-tree reads
// the path relative to the current directory and prints nothing for a file
// that exists. An empty listing means the file is missing at the tag: null for
// the files in MAY_BE_ABSENT, an error for any other. A listing that is not one
// blob (a tree, a git error) throws.
export function tagReader(tag, run = git) {
  return (path) => {
    const out = run(['ls-tree', '--full-tree', tag, '--', path]);
    if (out === '') {
      if (MAY_BE_ABSENT.includes(path)) return null;
      throw new Error(`${path} is missing at ${tag}`);
    }
    const m = /^\d{6} (\w+) [0-9a-f]+\t(.*)\n?$/.exec(out);
    if (!m || m[1] !== 'blob' || m[2] !== path) {
      throw new Error(`${path} at ${tag} is not a file: git ls-tree printed ${JSON.stringify(out)}`);
    }
    return run(['show', `${tag}:${path}`]);
  };
}

// A reader of the files of `baseline`. A file in `files` is read as bytes and
// must have its pinned blob SHA, or this throws; a file in `absent` is null;
// any other file throws.
export function baselineReader(baseline) {
  return (path) => {
    const entry = Object.hasOwn(baseline.files, path) ? baseline.files[path] : null;
    if (entry) {
      const bytes = readFileSync(join(baseline.dir, entry.file));
      const sha = gitBlobSha(bytes);
      if (sha !== entry.blob) {
        throw new Error(
          `${entry.file} does not match ${path} at ${baseline.tag} of ${baseline.repo}: blob ${sha}, pinned ${entry.blob}`,
        );
      }
      return bytes.toString('utf8');
    }
    if (baseline.absent.includes(path)) return null;
    throw new Error(`${path} is not in the baseline ${baseline.tag} of ${baseline.repo}`);
  };
}

// The previous release: `{ tag, repo, read(path) }`. `repo` is null for a tag
// of this repository and names the other repository for the baseline; `read`
// returns the file's text at that release, or null if it did not exist then.
export function previousRelease({ rev = 'HEAD', run = git, baseline = BASELINE } = {}) {
  const tag = findPreviousTag(rev, run);
  if (tag) return { tag, repo: null, read: tagReader(tag, run) };
  if (!baseline) throw new Error(`no v* tag is reachable from ${rev} and there is no baseline: no previous release to compare against`);
  return { tag: baseline.tag, repo: baseline.repo, read: baselineReader(baseline) };
}

const RELEASE_TAG = /^v(\d+)\.(\d+)\.(\d+)$/;

function versionOf(tag, what) {
  const m = RELEASE_TAG.exec(tag ?? '');
  if (!m) throw new Error(`the ${what} tag '${tag}' is not vX.Y.Z`);
  return m.slice(1).map(Number);
}

// Throws unless both tags are vX.Y.Z and `tag` is newer than `previousTag`,
// compared numerically per part.
export function assertNewer(tag, previousTag) {
  const next = versionOf(tag, 'release');
  const prev = versionOf(previousTag, 'previous release');
  for (let i = 0; i < 3; i++) {
    if (next[i] > prev[i]) return;
    if (next[i] < prev[i]) break;
  }
  throw new Error(`the release tag ${tag} is not newer than the previous release ${previousTag}`);
}

// How the notes name the previous release: the tag, and the repository if it
// is not this one.
export function sinceText({ tag, repo }) {
  return repo ? `${tag} (${repo})` : tag;
}

// Added, removed and changed tokens per theme. Each list is sorted by name.
export function diffTokens(previous, current) {
  const diff = {};
  for (const theme of THEMES) {
    const before = previous?.[theme] ?? {};
    const after = current?.[theme] ?? {};
    const added = [];
    const removed = [];
    const changed = [];
    for (const name of Object.keys(after).sort()) {
      if (!Object.hasOwn(before, name)) added.push({ name, value: after[name] });
      else if (before[name] !== after[name]) changed.push({ name, from: before[name], to: after[name] });
    }
    for (const name of Object.keys(before).sort()) {
      if (!Object.hasOwn(after, name)) removed.push({ name, value: before[name] });
    }
    diff[theme] = { added, removed, changed };
  }
  return diff;
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

// The leaves of a nested object as a Map from the dotted path to the value.
// Objects are descended into; arrays and scalars are leaves. A key that is
// empty or contains "." throws: its path could equal a nested one ({"a.b": 1}
// and {"a": {"b": 1}}) and hide a change.
export function leaves(value, prefix = '', out = new Map()) {
  if (!isObject(value)) {
    out.set(prefix, value);
    return out;
  }
  for (const [key, child] of Object.entries(value)) {
    if (key === '' || key.includes('.')) {
      throw new Error(`the key ${JSON.stringify(key)}${prefix ? ` under ${prefix}` : ''} is empty or contains "."`);
    }
    leaves(child, prefix ? `${prefix}.${key}` : key, out);
  }
  return out;
}

// Added, removed and changed entries of two Maps of leaves (`leaves`), each
// list sorted by path. Values are compared by their JSON text, so equal arrays
// parsed separately are no change.
export function diffFlat(before, after) {
  const added = [];
  const removed = [];
  const changed = [];
  for (const name of [...after.keys()].sort()) {
    if (!before.has(name)) added.push({ name, value: after.get(name) });
    else if (JSON.stringify(before.get(name)) !== JSON.stringify(after.get(name))) {
      changed.push({ name, from: before.get(name), to: after.get(name) });
    }
  }
  for (const name of [...before.keys()].sort()) {
    if (!after.has(name)) removed.push({ name, value: before.get(name) });
  }
  return { added, removed, changed };
}

// The groups of theme/pklnx-tokens.json (its top-level keys) with the leaves
// of each. The file and every group must be objects, or this throws.
function foundationGroups(tokens, which) {
  if (!isObject(tokens)) throw new Error(`the ${which} theme/pklnx-tokens.json is not an object`);
  const groups = new Map();
  for (const [group, value] of Object.entries(tokens)) {
    if (!isObject(value)) throw new Error(`the group ${group} of the ${which} theme/pklnx-tokens.json is not an object`);
    groups.set(group, leaves(value));
  }
  return groups;
}

// The diff of theme/pklnx-tokens.json. `previous` null (the file did not exist
// at the previous release) gives `{ new: true, counts }`, the number of values
// per group; otherwise `{ new: false, groups }`, a `diffFlat` per group, in the
// order of the current file and then the groups only the previous one has. A
// group that was added or removed is diffed against an empty one.
export function diffFoundation(previous, current) {
  const after = foundationGroups(current, 'current');
  if (previous === null) {
    return { new: true, counts: [...after].map(([group, values]) => ({ group, count: values.size })) };
  }
  const before = foundationGroups(previous, 'previous');
  const groups = [];
  for (const group of new Set([...after.keys(), ...before.keys()])) {
    groups.push({ group, ...diffFlat(before.get(group) ?? new Map(), after.get(group) ?? new Map()) });
  }
  return { new: false, groups };
}

// The `exports` of a package.json as a Map from the entry to its target: the
// subpath for a string target ("./theme/tokens.json"), the subpath and the
// condition path in brackets for a target in a conditions object
// ("./theme [sass]", nested ones as "./x [node > import]"). `which` names the
// file in errors. Throws on what the notes do not read: an `exports` that is
// not an object (a string, an array, none), a subpath key that does not start
// with ".", a target that is neither a string nor an object (an array, null).
export function exportEntries(exports, which = 'package.json') {
  if (!isObject(exports)) throw new Error(`\`exports\` of the ${which} is not an object`);
  const entries = new Map();
  const add = (subpath, conditions, target) => {
    const name = conditions.length ? `${subpath} [${conditions.join(' > ')}]` : subpath;
    if (typeof target === 'string') entries.set(name, target);
    else if (isObject(target)) for (const [condition, inner] of Object.entries(target)) add(subpath, [...conditions, condition], inner);
    else throw new Error(`the target of ${name} in \`exports\` of the ${which} is not a string or an object: ${JSON.stringify(target)}`);
  };
  for (const [subpath, target] of Object.entries(exports)) {
    if (!subpath.startsWith('.')) throw new Error(`the key ${JSON.stringify(subpath)} in \`exports\` of the ${which} is not a subpath`);
    add(subpath, [], target);
  }
  return entries;
}

// A value in the notes: a string as it is, anything else as JSON.
const code = (value) => `\`${typeof value === 'string' ? value : JSON.stringify(value)}\``;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function foundationLines(since, foundation) {
  const lines = ['', '## Foundation tokens', ''];
  if (foundation.new) {
    const total = foundation.counts.reduce((sum, { count }) => sum + count, 0);
    const per = foundation.counts.map(({ group, count }) => `${group} (${count})`).join(', ');
    lines.push(`\`theme/pklnx-tokens.json\` is new since ${since}: ${plural(total, 'value')} in ${per}.`);
    return lines;
  }
  lines.push(`Changes to \`theme/pklnx-tokens.json\` since ${since}:`);
  const withChanges = foundation.groups.filter((g) => g.added.length || g.removed.length || g.changed.length);
  if (!withChanges.length) lines.push('', 'No changes.');
  for (const { group, added, removed, changed } of withChanges) {
    lines.push('', `### \`${group}\``, '');
    for (const t of added) lines.push(`- added \`${t.name}\`: ${code(t.value)}`);
    for (const t of removed) lines.push(`- removed \`${t.name}\` (was ${code(t.value)})`);
    for (const t of changed) lines.push(`- changed \`${t.name}\`: ${code(t.from)} → ${code(t.to)}`);
  }
  return lines;
}

const THEME_TITLE = { light: 'White (light)', dark: 'G100 (dark)' };

// The removals README "Version policy" calls breaking: every removed export
// entry, every removed token of theme/tokens.json and every removed value of
// theme/pklnx-tokens.json.
function breakingLines(since, exportsDiff, diff, foundation) {
  const items = [];
  for (const e of exportsDiff.removed) items.push(`- export \`${e.name}\` (was \`${e.value}\`)`);
  for (const theme of THEMES) {
    for (const t of diff[theme].removed) {
      items.push(`- token \`${t.name}\` of \`theme/tokens.json\`, ${THEME_TITLE[theme]} (was \`${t.value}\`)`);
    }
  }
  if (!foundation.new) {
    for (const { group, removed } of foundation.groups) {
      for (const t of removed) {
        items.push(`- value \`${t.name}\` of \`theme/pklnx-tokens.json\`, group \`${group}\` (was ${code(t.value)})`);
      }
    }
  }
  const lines = ['', '## Breaking changes', ''];
  if (!items.length) {
    lines.push('None found. The notes check removed exports, export conditions and tokens; other breaking changes are not detected.');
  } else {
    lines.push(`Removed since ${since}; each is a breaking change by README "Version policy":`, '', ...items);
  }
  return lines;
}

function exportsLines(since, { added, removed, changed }) {
  const lines = ['', '## Exports', '', `Changes to \`exports\` in \`package.json\` since ${since}:`, ''];
  if (!added.length && !removed.length && !changed.length) lines.push('No changes.');
  for (const e of added) lines.push(`- added \`${e.name}\`: \`${e.value}\``);
  for (const e of removed) lines.push(`- removed \`${e.name}\` (was \`${e.value}\`)`);
  for (const e of changed) lines.push(`- changed \`${e.name}\`: \`${e.from}\` → \`${e.to}\``);
  return lines;
}

// `since` names the previous release (sinceText); `exportsDiff` is the diffFlat
// of the exportEntries of package.json, `diff` the diffTokens of
// theme/tokens.json, `foundation` the diffFoundation of theme/pklnx-tokens.json.
export function renderNotes({ tag, repo = DEFAULT_REPO, tarball, integrity, since, exportsDiff, diff, foundation }) {
  const url = `https://github.com/${repo}/releases/download/${tag}/${tarball}`;
  const lines = [
    '## Install',
    '',
    '```sh',
    `pnpm add ${url}`,
    '```',
    '',
    `Integrity (must match \`${tarball}\` in the consumer's \`pnpm-lock.yaml\`):`,
    '',
    '```',
    integrity,
    '```',
    '',
    '## Verify',
    '',
    '```sh',
    `gh release download ${tag} --repo ${repo}`,
    'sha256sum -c SHA256SUMS   # or: shasum -a 256 -c SHA256SUMS',
    `gh attestation verify ${tarball} --repo ${repo} \\`,
    `  --signer-workflow ${repo}/.github/workflows/release.yml --source-ref refs/heads/main`,
    '```',
  ];
  lines.push(...breakingLines(since, exportsDiff, diff, foundation));
  lines.push(...exportsLines(since, exportsDiff));
  lines.push('', '## Tokens', '', `Changes to \`theme/tokens.json\` since ${since}:`);
  for (const theme of THEMES) {
    const { added, removed, changed } = diff[theme];
    lines.push('', `### ${THEME_TITLE[theme]}`, '');
    if (!added.length && !removed.length && !changed.length) {
      lines.push('No changes.');
      continue;
    }
    for (const t of added) lines.push(`- added \`${t.name}\`: \`${t.value}\``);
    for (const t of removed) lines.push(`- removed \`${t.name}\` (was \`${t.value}\`)`);
    for (const t of changed) lines.push(`- changed \`${t.name}\`: \`${t.from}\` → \`${t.to}\``);
  }
  lines.push(...foundationLines(since, foundation));
  return lines.join('\n') + '\n';
}

// Builds the notes. `run` runs git; the tests inject it, the paths of
// package.json and of both token files, and the baseline. A missing current
// file throws.
export function buildNotes({
  tag,
  tarballPath,
  rev = 'HEAD',
  repo = DEFAULT_REPO,
  tokensPath = new URL('../theme/tokens.json', import.meta.url),
  foundationPath = new URL('../theme/pklnx-tokens.json', import.meta.url),
  packagePath = new URL('../package.json', import.meta.url),
  run = git,
  baseline = BASELINE,
}) {
  const previous = previousRelease({ rev, run, baseline });
  assertNewer(tag, previous.tag);
  const current = JSON.parse(readFileSync(tokensPath, 'utf8'));
  const currentFoundation = JSON.parse(readFileSync(foundationPath, 'utf8'));
  const previousTokens = JSON.parse(previous.read('theme/tokens.json'));
  const previousFoundationText = previous.read('theme/pklnx-tokens.json');
  const previousFoundation = previousFoundationText === null ? null : JSON.parse(previousFoundationText);
  const currentExports = exportEntries(JSON.parse(readFileSync(packagePath, 'utf8')).exports, 'current package.json');
  const previousExports = exportEntries(JSON.parse(previous.read('package.json')).exports, 'previous package.json');
  return renderNotes({
    tag,
    repo,
    tarball: basename(tarballPath),
    integrity: integrityOf(readFileSync(tarballPath)),
    since: sinceText(previous),
    exportsDiff: diffFlat(previousExports, currentExports),
    diff: diffTokens(previousTokens, current),
    foundation: diffFoundation(previousFoundation, currentFoundation),
  });
}

function main() {
  const [tag, tarballPath] = process.argv.slice(2);
  if (!tag || !tarballPath) {
    console.error('usage: node scripts/release-notes.mjs <tag> <tarball>');
    process.exit(2);
  }
  process.stdout.write(
    buildNotes({ tag, tarballPath, repo: process.env.GITHUB_REPOSITORY || DEFAULT_REPO }),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
