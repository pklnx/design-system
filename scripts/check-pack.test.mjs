import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ALLOWED_DEPENDENCIES,
  EXPECTED_FILES,
  LIFECYCLE_SCRIPTS,
  checkDependencies,
  checkFiles,
  checkLifecycleScripts,
  checkPack,
  parsePackOutput,
} from './check-pack.mjs';

// Captured with npm: `npm pack --dry-run --json --ignore-scripts` of this package (npm 10.9.9, with
// the foundation files and the component library ui/ of #4, parts 1 to 7, NOTICE of pklnx/design-system-legacy#135 and without theme/vitepress.css since pklnx/design-system-legacy#136), and of the package.json before it had a
// `files` list (brand assets, scripts, src; npm 10.9.4).
const sample = readFileSync(new URL('./fixtures/pack-dry-run.json', import.meta.url), 'utf8');
const sampleWithoutFiles = readFileSync(new URL('./fixtures/pack-dry-run-without-files.json', import.meta.url), 'utf8');
const pkg = {
  name: '@pklnx/design-system', scripts: { build: 'node scripts/build.mjs', test: 'node --test' },
  dependencies: { '@internationalized/date': '3.12.4', 'react-aria-components': '1.22.1' },
  peerDependencies: { react: '^18.3.0 || ^19.0.0', 'react-dom': '^18.3.0 || ^19.0.0' },
  peerDependenciesMeta: { react: { optional: true }, 'react-dom': { optional: true } },
};

const packText = (paths) => JSON.stringify([{ name: '@pklnx/design-system', files: paths.map((path) => ({ path, size: 1, mode: 420 })) }]);

test('the captured npm pack sample parses to the 61 expected files', () => {
  const files = parsePackOutput(sample);
  assert.equal(files.length, 61);
  assert.deepEqual([...files].sort(), [...EXPECTED_FILES].sort());
  assert.deepEqual(checkPack(sample, pkg), []);
});

test('the exact list passes in any order', () => {
  assert.deepEqual(checkFiles([...EXPECTED_FILES].reverse()), []);
  assert.deepEqual(checkPack(packText(EXPECTED_FILES), pkg), []);
});

test('an extra brand asset fails', () => {
  const problems = checkPack(packText([...EXPECTED_FILES, 'theme/logo-geometry.json']), pkg);
  assert.deepEqual(problems, ['unexpected file in the tarball: theme/logo-geometry.json']);
});

test('no brand asset under project/assets is ever expected in the tarball', () => {
  assert.deepEqual(EXPECTED_FILES.filter((p) => p.startsWith('project/assets/') || p === 'project/assets'), []);
  for (const asset of ['project/assets/Logos/products/dokumentum-mark-light.svg', 'project/assets/Social/dokumentum-social.png']) {
    assert.deepEqual(checkPack(packText([...EXPECTED_FILES, asset]), pkg), [`unexpected file in the tarball: ${asset}`]);
  }
});

test('a missing font fails', () => {
  const problems = checkPack(packText(EXPECTED_FILES.filter((p) => p !== 'project/fonts/IBMPlexSans-Regular.woff2')), pkg);
  assert.deepEqual(problems, ['missing from the tarball: project/fonts/IBMPlexSans-Regular.woff2']);
});

test('a file packed twice fails', () => {
  const problems = checkFiles([...EXPECTED_FILES, 'LICENSE']);
  assert.deepEqual(problems, ['packed twice: LICENSE']);
});

// pklnx/design-system-legacy#135: NOTICE ships next to LICENSE. npm packs LICENSE and README.md on its own, but not
// NOTICE, so it must be in `files`; the package names its licence as `SEE LICENSE IN LICENSE`.
test('NOTICE is expected in the tarball and listed in files; a pack without it fails', () => {
  const real = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(EXPECTED_FILES.includes('NOTICE'), 'NOTICE is expected');
  assert.ok(real.files.includes('NOTICE'), 'NOTICE is in files');
  assert.equal(real.license, 'SEE LICENSE IN LICENSE');
  assert.deepEqual(checkPack(packText(EXPECTED_FILES.filter((p) => p !== 'NOTICE')), pkg), ['missing from the tarball: NOTICE']);
});

test('the pack of a package without a files list fails on brand assets', () => {
  const problems = checkPack(sampleWithoutFiles, pkg);
  assert.ok(problems.includes('unexpected file in the tarball: theme/logo-geometry.json'));
  assert.ok(problems.includes('unexpected file in the tarball: theme/brand.json'));
  assert.ok(problems.some((p) => p.startsWith('unexpected file in the tarball: project/assets/')));
});

test('empty, malformed or ambiguous pack output fails', () => {
  for (const text of ['', 'npm notice', '{}', '[]', '[{}]', '[{"files":[]}]', '[{"files":[{}]}]', packText(['LICENSE']).replace(/^\[/, '[{"files":[{"path":"x"}]},')]) {
    const problems = checkPack(text, pkg);
    assert.ok(problems.length > 0, `accepted: ${JSON.stringify(text)}`);
  }
});

test('an empty expected list fails instead of passing', () => {
  assert.deepEqual(checkFiles([], []), ['the expected file list is empty']);
});

test('every lifecycle script fails', () => {
  for (const s of ['preinstall', 'install', 'postinstall', 'prepare', 'prepack', 'postpack']) {
    assert.ok(LIFECYCLE_SCRIPTS.includes(s));
    const problems = checkPack(sample, { ...pkg, scripts: { ...pkg.scripts, [s]: 'node x.mjs' } });
    assert.deepEqual(problems, [`package.json has the lifecycle script "${s}"`]);
  }
});

test('the repository package.json has no lifecycle script', () => {
  const real = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.deepEqual(checkLifecycleScripts(real), []);
  assert.deepEqual(checkLifecycleScripts({}), []);
});

// pklnx/design-system-legacy#30: `exports["./theme"]` once had a `default` condition that pointed at the
// Sass file, so a plain JS import of the package resolved to Sass instead of failing. Only
// Sass tooling (the `sass` condition) resolves it now; dropping a condition is a minor release
// while the version is 0.x (README, "Version policy").
const repoPkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('exports["./theme"] has the sass condition and nothing else', () => {
  assert.deepEqual(repoPkg.exports['./theme'], { sass: './theme/_index.scss' });
});

// pklnx/design-system-legacy#136 (pklnx/design-system-legacy#134, part 2): the VitePress theme is gone, with its export (a removed export,
// README "Version policy"); a pack that still carries it fails.
test('theme/vitepress.css is neither exported, listed in files nor expected; a pack with it fails', () => {
  assert.equal(Object.hasOwn(repoPkg.exports, './theme/vitepress.css'), false, 'no ./theme/vitepress.css export');
  assert.equal(repoPkg.files.includes('theme/vitepress.css'), false, 'not in files');
  assert.equal(EXPECTED_FILES.includes('theme/vitepress.css'), false, 'not expected');
  assert.deepEqual(checkPack(packText([...EXPECTED_FILES, 'theme/vitepress.css']), pkg), ['unexpected file in the tarball: theme/vitepress.css']);
});

test('every export without a wildcard points at a file of the expected tarball', () => {
  for (const [name, target] of Object.entries(repoPkg.exports)) {
    const targets = typeof target === 'string' ? [target] : Object.values(target);
    for (const t of targets) {
      if (t.includes('*')) continue;
      assert.ok(EXPECTED_FILES.includes(t.replace(/^\.\//, '')), `${name}: ${t} is not in EXPECTED_FILES`);
    }
  }
});

// design-system #4, part 1: the foundation's theme files and the Inter fonts are in the tarball and
// exported; Inter's licence ships next to the fonts.
test('the foundation files are expected in the tarball and exported', () => {
  for (const f of ['theme/pklnx.css', 'theme/pklnx-fonts.css', 'theme/pklnx-tokens.json']) {
    assert.ok(EXPECTED_FILES.includes(f), `${f} is expected`);
    assert.equal(repoPkg.exports[`./${f}`], `./${f}`, `${f} is exported under its path`);
    assert.ok(repoPkg.files.includes(f), `${f} is in files`);
  }
  for (const f of ['Inter-Latin.woff2', 'Inter-LatinExt.woff2', 'Inter-OFL.txt']) assert.ok(EXPECTED_FILES.includes(`project/fonts/${f}`), `${f} is expected`);
  assert.equal(repoPkg.exports['./fonts/*'], './project/fonts/*', 'the fonts are exported through ./fonts/*');
  assert.equal(repoPkg.version.startsWith('0.'), true);
  for (const f of ['theme/foundation.json', 'scripts/foundation.mjs']) {
    assert.deepEqual(checkPack(packText([...EXPECTED_FILES, f]), pkg), [`unexpected file in the tarball: ${f}`], `${f} stays out of the package`);
  }
  assert.deepEqual(checkPack(packText(EXPECTED_FILES.filter((p) => p !== 'project/fonts/Inter-Latin.woff2')), pkg), ['missing from the tarball: project/fonts/Inter-Latin.woff2']);
});

// design-system #4, part 2: the component library ui/ is in the tarball and exported as `./ui` (types
// first, then default) and `./ui/pklnx-ui.css`; its sources stay out.
test('the component library ui/ is expected in the tarball and exported', () => {
  assert.ok(repoPkg.files.includes('ui'), 'ui is in files');
  assert.deepEqual(repoPkg.exports['./ui'], { types: './ui/index.d.ts', default: './ui/index.js' });
  assert.deepEqual(Object.keys(repoPkg.exports['./ui']), ['types', 'default'], 'types before default');
  assert.equal(repoPkg.exports['./ui/pklnx-ui.css'], './ui/pklnx-ui.css');
  for (const f of ['ui/index.js', 'ui/index.d.ts', 'ui/icons.js', 'ui/pklnx-ui.css', 'ui/internal/useAriaStyleMarker.js']) assert.ok(EXPECTED_FILES.includes(f), `${f} is expected`);
  for (const f of ['src/ui/Button.jsx', 'src/ui/index.d.ts', 'src/ui/icons.list.json', 'scripts/ui-build.mjs']) {
    assert.deepEqual(checkPack(packText([...EXPECTED_FILES, f]), pkg), [`unexpected file in the tarball: ${f}`], `${f} stays out of the package`);
  }
  assert.deepEqual(checkPack(packText(EXPECTED_FILES.filter((p) => p !== 'ui/strings.js')), pkg), ['missing from the tarball: ui/strings.js']);
  // ui/pklnx-ui.css is a CSS file, so `sideEffects` keeps it; every ui/*.js is free of side effects.
  assert.deepEqual(repoPkg.sideEffects, ['**/*.css']);
  assert.equal(repoPkg.license, 'SEE LICENSE IN LICENSE');
});

test('checkDependencies: the repository package.json has exactly @internationalized/date and react-aria-components, each at an exact version, and the optional React peers', () => {
  assert.deepEqual(ALLOWED_DEPENDENCIES, ['@internationalized/date', 'react-aria-components']);
  assert.deepEqual(checkDependencies(repoPkg), []);
  assert.deepEqual(Object.keys(repoPkg.dependencies), ['@internationalized/date', 'react-aria-components']);
  for (const name of ALLOWED_DEPENDENCIES) assert.match(repoPkg.dependencies[name], /^\d+\.\d+\.\d+$/, name);
  assert.deepEqual(checkPack(sample, repoPkg), []);
});

// Part 7 of #4: the DatePicker converts ISO strings with parseDate of @internationalized/date, which React Aria
// depends on too. The package names it at the version React Aria resolves, so the lockfile (what this repository
// and a consumer's fresh install resolve) holds exactly one copy: two copies would give the DatePicker other
// CalendarDate objects than React Aria's.
function dateLibraryProblems(lock, pkg) {
  const problems = [];
  const copies = Object.entries(lock.packages ?? {}).filter(([p]) => /(^|\/)node_modules\/@internationalized\/date$/.test(p));
  if (copies.length !== 1) problems.push(`package-lock.json holds ${copies.length} copies of @internationalized/date: ${copies.map(([p, e]) => `${p}@${e.version}`).join(', ')}`);
  const want = pkg.dependencies?.['@internationalized/date'];
  for (const [p, e] of copies) if (e.version !== want) problems.push(`${p} is ${e.version}, package.json names ${want}`);
  if (lock.packages?.['']?.dependencies?.['@internationalized/date'] !== want) problems.push('package-lock.json: the root does not name @internationalized/date as package.json does');
  return problems;
}

test('checkDependencies: package-lock.json holds one copy of @internationalized/date, at the version package.json names (React Aria resolves the same)', () => {
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  assert.deepEqual(dateLibraryProblems(lock, repoPkg), []);
  assert.equal(repoPkg.dependencies['@internationalized/date'], '3.12.4');
  // React Aria's packages ask for a range that this version satisfies (they share the one copy).
  const ranges = Object.entries(lock.packages).filter(([p]) => p !== '').map(([, e]) => e.dependencies?.['@internationalized/date']).filter(Boolean);
  assert.ok(ranges.length >= 2 && ranges.every((r) => r === '^3.12.4'), `the ranges of the packages that need it: ${[...new Set(ranges)].join(', ')}`);
  // The check itself: a second copy nested under a package, and a version that differs, fail.
  const nested = structuredClone(lock);
  nested.packages['node_modules/react-aria/node_modules/@internationalized/date'] = { version: '3.13.0' };
  assert.equal(dateLibraryProblems(nested, repoPkg).length, 2);
  assert.match(dateLibraryProblems(lock, { dependencies: { '@internationalized/date': '3.12.5' } }).join('\n'), /is 3\.12\.4, package\.json names 3\.12\.5/);
});

test('checkDependencies: a range, a tag, a URL, another package, a missing dependency or a required React peer fail', () => {
  const withDeps = (dependencies, extra = {}) => ({ ...pkg, dependencies, ...extra });
  const both = (rac, date = '3.12.4') => ({ '@internationalized/date': date, 'react-aria-components': rac });
  for (const v of ['^1.22.1', '~1.22.1', '1.22', '1.x', '*', 'latest', '>=1.22.1', 'github:adobe/react-spectrum', 'https://example.test/rac.tgz', 'file:../rac', '', 1.22]) {
    assert.deepEqual(checkDependencies(withDeps(both(v))), [`package.json: dependency "react-aria-components" is "${v}", not an exact version`], `version ${v}`);
    assert.deepEqual(checkDependencies(withDeps(both('1.22.1', v))), [`package.json: dependency "@internationalized/date" is "${v}", not an exact version`], `@internationalized/date ${v}`);
  }
  assert.deepEqual(checkDependencies(withDeps(both('1.23.0', '3.13.0'))), [], 'other exact versions pass (Dependabot)');
  assert.deepEqual(checkDependencies(withDeps(both('1.23.0-nightly.1'))), [], 'an exact prerelease passes');
  assert.deepEqual(checkDependencies(withDeps({ ...both('1.22.1'), lodash: '4.17.21' })), ['package.json depends on "lodash", which is not allowed']);
  assert.deepEqual(checkDependencies(withDeps({ 'react-aria-components': '1.22.1' })), ['package.json: the dependency "@internationalized/date" is missing']);
  assert.deepEqual(checkDependencies(withDeps({})), ['package.json: the dependency "@internationalized/date" is missing', 'package.json: the dependency "react-aria-components" is missing']);
  assert.deepEqual(checkDependencies(withDeps(undefined)), ['package.json: the dependency "@internationalized/date" is missing', 'package.json: the dependency "react-aria-components" is missing']);
  assert.deepEqual(checkDependencies({ ...pkg, peerDependenciesMeta: { react: { optional: true } } }), ['package.json: the peer dependency "react-dom" is not optional']);
  assert.deepEqual(checkDependencies({ ...pkg, peerDependencies: { react: '^18.3.0 || ^19.0.0' } }), ['package.json: the peer dependency "react-dom" is missing']);
  for (const field of ['optionalDependencies', 'bundleDependencies', 'bundledDependencies']) {
    assert.deepEqual(checkDependencies({ ...pkg, [field]: {} }), [`package.json has ${field}`]);
  }
  // checkPack runs it.
  assert.deepEqual(checkPack(sample, withDeps(both('^1.22.1'))), ['package.json: dependency "react-aria-components" is "^1.22.1", not an exact version']);
  assert.ok(checkPack('nonsense', withDeps({})).includes('package.json: the dependency "react-aria-components" is missing'), 'also when the pack output does not parse');
});
