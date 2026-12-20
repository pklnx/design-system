import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ALLOWED_DEPENDENCIES,
  ARCHIVUM_MARKS,
  EXPECTED_FILES,
  LIFECYCLE_SCRIPTS,
  OPTIONAL_PEERS,
  PUBLISH_GUARD,
  PUBLISH_REGISTRY,
  checkDependencies,
  checkFiles,
  checkLifecycleScripts,
  checkPack,
  checkPublishGuard,
  parsePackOutput,
} from './check-pack.mjs';

// Captured with npm: `npm pack --dry-run --json --ignore-scripts` of this package (npm 11.21.3, without
// the foundation and the component library of #4 since #48, with BRAND-ASSETS.md and the archivum
// marks since #50), and of the package.json before it had a
// `files` list (brand assets, scripts, src; npm 10.9.4).
const sample = readFileSync(new URL('./fixtures/pack-dry-run.json', import.meta.url), 'utf8');
const sampleWithoutFiles = readFileSync(new URL('./fixtures/pack-dry-run-without-files.json', import.meta.url), 'utf8');
const pkg = {
  name: '@pklnx/design-system', scripts: { build: 'node scripts/build.mjs', test: 'node --test', prepublishOnly: PUBLISH_GUARD },
  publishConfig: { registry: 'https://npm.pkg.github.com' },
  peerDependencies: { '@carbon/styles': '^1.118.0' },
  peerDependenciesMeta: { '@carbon/styles': { optional: true } },
};

const repoPkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const packText = (paths) => JSON.stringify([{ name: '@pklnx/design-system', files: paths.map((path) => ({ path, size: 1, mode: 420 })) }]);

test('the captured npm pack sample parses to the 29 expected files', () => {
  const files = parsePackOutput(sample);
  assert.equal(files.length, 29);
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

// #50: the only brand assets in the tarball are the twelve archivum marks its web interface and docs
// use, each listed by name in `files`; every other product asset still fails.
const ARCHIVUM_12 = [
  'archivum-favicon.svg', 'archivum-favicon-32.png', 'archivum-apple-touch-icon.png',
  'archivum-icon-192.png', 'archivum-icon-512.png', 'archivum-icon-maskable-512.png',
  'archivum-mark-light.svg', 'archivum-mark-dark.svg', 'archivum-mark-small-light.svg', 'archivum-mark-small-dark.svg',
  'archivum-lockup-light.svg', 'archivum-lockup-dark.svg',
].map((f) => `project/assets/Logos/products/${f}`);

test('exactly the twelve archivum marks are expected under project/assets, each listed in files; other product assets fail', () => {
  assert.deepEqual(EXPECTED_FILES.filter((p) => p.startsWith('project/assets/') || p === 'project/assets').sort(), [...ARCHIVUM_12].sort());
  assert.deepEqual([...ARCHIVUM_MARKS].sort(), [...ARCHIVUM_12].sort());
  assert.deepEqual(repoPkg.files.filter((p) => p.startsWith('project/assets')).sort(), [...ARCHIVUM_12].sort(), 'files lists them by name, no directory');
  for (const asset of ['project/assets/Logos/products/dokumentum-mark-light.svg', 'project/assets/Social/dokumentum-social.png',
    'project/assets/Logos/products/archivum-app-icon-default.svg', 'project/assets/Social/archivum-social.png',
    'project/assets/Logos/products/archivum-mark-black.svg', 'project/assets/Logos/pklnx-mark-light.svg']) {
    assert.deepEqual(checkPack(packText([...EXPECTED_FILES, asset]), pkg), [`unexpected file in the tarball: ${asset}`]);
  }
  const one = ARCHIVUM_12[0];
  assert.deepEqual(checkPack(packText(EXPECTED_FILES.filter((p) => p !== one)), pkg), [`missing from the tarball: ${one}`]);
});

// #50: the terms of the shipped marks ship with them.
test('BRAND-ASSETS.md is expected in the tarball and listed in files; a pack without it fails', () => {
  assert.ok(EXPECTED_FILES.includes('BRAND-ASSETS.md'), 'expected');
  assert.ok(repoPkg.files.includes('BRAND-ASSETS.md'), 'in files');
  assert.deepEqual(checkPack(packText(EXPECTED_FILES.filter((p) => p !== 'BRAND-ASSETS.md')), pkg), ['missing from the tarball: BRAND-ASSETS.md']);
});

// Resolves a subpath through a package.json exports pattern with one "*" (Node's rule: the part the
// "*" matches is put into the target's "*"), or returns null when the key does not match.
const resolvePattern = (key, target, subpath) => {
  const [pre, post] = key.split('*');
  if (!subpath.startsWith(pre) || !subpath.endsWith(post) || subpath.length < pre.length + post.length) return null;
  return target.replaceAll('*', subpath.slice(pre.length, subpath.length - post.length)).replace(/^\.\//, '');
};

test('./brand/archivum/* resolves each of the twelve consumer paths to an expected file, and nothing else to one', () => {
  const key = './brand/archivum/*';
  const target = repoPkg.exports[key];
  assert.equal(target, './project/assets/Logos/products/archivum-*');
  for (const file of ARCHIVUM_12) {
    const consumer = `./brand/archivum/${file.split('/').pop().replace(/^archivum-/, '')}`;
    const resolved = resolvePattern(key, target, consumer);
    assert.equal(resolved, file, consumer);
    assert.ok(EXPECTED_FILES.includes(resolved), `${consumer} -> ${resolved} is in the tarball`);
  }
  for (const consumer of ['./brand/archivum/app-icon-default.svg', './brand/archivum/social.png', './brand/archivum/mark-black.svg']) {
    const resolved = resolvePattern(key, target, consumer);
    assert.ok(resolved && !EXPECTED_FILES.includes(resolved), `${consumer} -> ${resolved} is not in the tarball`);
  }
  assert.equal(resolvePattern(key, target, './brand/dokumentum/mark-light.svg'), null);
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

test('exports["./theme"] has the sass condition and nothing else', () => {
  assert.deepEqual(repoPkg.exports['./theme'], { sass: './theme/_index.scss' });
});

// #48: the VitePress theme is back (it was removed in 0.4.0, pklnx/design-system-legacy#136), with
// its export and its file in the tarball; a pack without it fails.
test('theme/vitepress.css is exported, listed in files and expected; a pack without it fails', () => {
  assert.equal(repoPkg.exports['./theme/vitepress.css'], './theme/vitepress.css', 'the ./theme/vitepress.css export');
  assert.ok(repoPkg.files.includes('theme/vitepress.css'), 'in files');
  assert.ok(EXPECTED_FILES.includes('theme/vitepress.css'), 'expected');
  assert.deepEqual(checkPack(packText(EXPECTED_FILES.filter((f) => f !== 'theme/vitepress.css')), pkg), ['missing from the tarball: theme/vitepress.css']);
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

// #48: the component library and its dependencies are gone. The package ships CSS, SCSS, JSON,
// fonts and the archivum brand files (#50) only, so it has no dependencies and no React peers; `@carbon/styles` stays an optional peer.
test('checkDependencies: the repository package.json has no dependencies and no React peers', () => {
  assert.deepEqual(ALLOWED_DEPENDENCIES, []);
  assert.deepEqual(OPTIONAL_PEERS, []);
  assert.equal(Object.hasOwn(repoPkg, 'dependencies'), false, 'no dependencies field');
  for (const name of ['react', 'react-dom']) {
    assert.equal(Object.hasOwn(repoPkg.peerDependencies ?? {}, name), false, `no ${name} peer`);
    assert.equal(Object.hasOwn(repoPkg.peerDependenciesMeta ?? {}, name), false, `no ${name} peer meta`);
  }
  assert.deepEqual(repoPkg.peerDependencies, { '@carbon/styles': '^1.118.0' });
  assert.deepEqual(repoPkg.peerDependenciesMeta, { '@carbon/styles': { optional: true } });
  assert.deepEqual(checkDependencies(repoPkg), []);
  assert.deepEqual(checkPack(sample, repoPkg), []);
});

test('checkDependencies: any dependency fails, whatever its version, and so does an optional or bundled dependency', () => {
  assert.deepEqual(checkDependencies(pkg), []);
  assert.deepEqual(checkDependencies({ ...pkg, dependencies: {} }), [], 'an empty dependencies field passes');
  assert.deepEqual(checkDependencies({ ...pkg, dependencies: { x: '1.0.0' } }), ['package.json depends on "x", which is not allowed']);
  for (const [name, v] of [['react-aria-components', '1.22.1'], ['@internationalized/date', '3.12.4'], ['react', '^18.3.0'], ['lodash', 'latest']]) {
    assert.deepEqual(checkDependencies({ ...pkg, dependencies: { [name]: v } }), [`package.json depends on "${name}", which is not allowed`], `${name}@${v}`);
  }
  for (const field of ['optionalDependencies', 'bundleDependencies', 'bundledDependencies']) {
    assert.deepEqual(checkDependencies({ ...pkg, [field]: { x: '1.0.0' } }), [`package.json has ${field}`]);
    assert.deepEqual(checkDependencies({ ...pkg, [field]: {} }), [`package.json has ${field}`]);
  }
  // checkPack runs it, also when the pack output does not parse.
  assert.deepEqual(checkPack(sample, { ...pkg, dependencies: { x: '1.0.0' } }), ['package.json depends on "x", which is not allowed']);
  assert.ok(checkPack('nonsense', { ...pkg, dependencies: { x: '1.0.0' } }).includes('package.json depends on "x", which is not allowed'));
});

// #48: the files of the removed foundation and component library and the Inter fonts are no longer
// expected; a pack that still carries one names it. IBM Plex stays under ./fonts/*.
test('the removed files are unexpected in the tarball', () => {
  for (const f of ['theme/pklnx.css', 'theme/pklnx-fonts.css', 'theme/pklnx-tokens.json', 'ui/index.js', 'ui/index.d.ts', 'ui/pklnx-ui.css', 'project/fonts/Inter-Latin.woff2', 'project/fonts/Inter-LatinExt.woff2', 'project/fonts/Inter-OFL.txt', 'theme/foundation.json', 'scripts/foundation.mjs']) {
    assert.equal(EXPECTED_FILES.includes(f), false, `${f} is not expected`);
    assert.deepEqual(checkPack(packText([...EXPECTED_FILES, f]), pkg), [`unexpected file in the tarball: ${f}`]);
  }
  for (const f of ['ui', 'theme/pklnx.css', 'theme/pklnx-fonts.css', 'theme/pklnx-tokens.json']) assert.equal(repoPkg.files.includes(f), false, `${f} is not in files`);
  for (const e of ['./ui', './ui/pklnx-ui.css', './theme/pklnx.css', './theme/pklnx-fonts.css', './theme/pklnx-tokens.json']) assert.equal(Object.hasOwn(repoPkg.exports, e), false, `${e} is not exported`);
  assert.deepEqual(EXPECTED_FILES.filter((p) => p.startsWith('project/fonts/')), [
    'project/fonts/IBMPlexMono-Regular.woff2', 'project/fonts/IBMPlexMono-SemiBold.woff2', 'project/fonts/IBMPlexSans-Italic.woff2',
    'project/fonts/IBMPlexSans-Light.woff2', 'project/fonts/IBMPlexSans-Regular.woff2', 'project/fonts/IBMPlexSans-SemiBold.woff2', 'project/fonts/OFL.txt',
  ]);
  assert.equal(repoPkg.exports['./fonts/*'], './project/fonts/*', 'the fonts are exported through ./fonts/*');
});

// #49: the package is published only by the Release workflow. package.json has no `private`, sends a
// plain `npm publish` to GitHub Packages through `publishConfig` (a default, not a guard) and stops
// `npm publish` from a checkout with the `prepublishOnly` guard; scripts/publish-guard.test.mjs runs
// that guard with npm.
test('checkPublishGuard: the repository package.json carries the guard and checkPack runs it', () => {
  assert.equal(PUBLISH_REGISTRY, 'https://npm.pkg.github.com');
  assert.deepEqual(checkPublishGuard(repoPkg), []);
  assert.equal(repoPkg.scripts.prepublishOnly, PUBLISH_GUARD);
  assert.equal(Object.hasOwn(repoPkg, 'private'), false);
  assert.deepEqual(checkPublishGuard(pkg), []);
  assert.deepEqual(checkPack(sample, { ...pkg, private: true }), ['package.json has "private"']);
  assert.ok(checkPack('nonsense', { ...pkg, private: true }).includes('package.json has "private"'), 'also when the pack output does not parse');
});

test('checkPublishGuard: private, another publishConfig or another guard fails', () => {
  const GUARD_PROBLEM = 'package.json: scripts.prepublishOnly is not the publish guard';
  const configProblem = (config) => `package.json: publishConfig is ${JSON.stringify(config)}, not {"registry":"https://npm.pkg.github.com"}`;
  const { publishConfig: _drop, ...withoutConfig } = pkg;
  const cases = [
    [{ ...pkg, private: true }, ['package.json has "private"']],
    [{ ...pkg, private: false }, ['package.json has "private"']],
    [withoutConfig, [configProblem(undefined)]],
    [{ ...pkg, publishConfig: { registry: 'https://registry.npmjs.org/' } }, [configProblem({ registry: 'https://registry.npmjs.org/' })]],
    [{ ...pkg, publishConfig: { registry: 'https://npm.pkg.github.com/' } }, [configProblem({ registry: 'https://npm.pkg.github.com/' })]],
    [{ ...pkg, publishConfig: { registry: 'https://npm.pkg.github.com', access: 'public' } }, [configProblem({ registry: 'https://npm.pkg.github.com', access: 'public' })]],
    [{ ...pkg, scripts: { build: 'node scripts/build.mjs' } }, [GUARD_PROBLEM]],
    [{ ...pkg, scripts: { ...pkg.scripts, prepublishOnly: 'node -e "process.exit(0)"' } }, [GUARD_PROBLEM]],
  ];
  for (const [p, want] of cases) assert.deepEqual(checkPublishGuard(p), want, JSON.stringify(p));
  // `prepublish` in its place: the guard is missing, and `prepublish` is a lifecycle script.
  const { prepublishOnly: _guard, ...scripts } = pkg.scripts;
  const prepublish = { ...pkg, scripts: { ...scripts, prepublish: PUBLISH_GUARD } };
  assert.deepEqual(checkPublishGuard(prepublish), [GUARD_PROBLEM]);
  assert.deepEqual(checkPack(sample, prepublish), ['package.json has the lifecycle script "prepublish"', GUARD_PROBLEM]);
});

test('LIFECYCLE_SCRIPTS does not list prepublishOnly: it runs neither on install nor on pack', () => {
  assert.equal(LIFECYCLE_SCRIPTS.includes('prepublishOnly'), false);
  assert.deepEqual(checkLifecycleScripts(repoPkg), []);
});

// #44 item 2: both root versions of package-lock.json are the version of package.json, so a version
// bump that forgets the lockfile fails here and not in the release.
const lockVersions = (lock) => [lock.version, lock.packages?.['']?.version];
test('package-lock.json: both root versions equal the version of package.json; a changed copy fails', () => {
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  assert.match(repoPkg.version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(lockVersions(lock), [repoPkg.version, repoPkg.version]);
  const top = { ...lock, version: '9.9.9' };
  assert.notDeepEqual(lockVersions(top), [repoPkg.version, repoPkg.version], 'a changed top-level version is caught');
  const root = { ...lock, packages: { ...lock.packages, '': { ...lock.packages[''], version: '9.9.9' } } };
  assert.notDeepEqual(lockVersions(root), [repoPkg.version, repoPkg.version], 'a changed root package version is caught');
});
