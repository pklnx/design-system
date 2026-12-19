import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ALLOWED_DEPENDENCIES,
  EXPECTED_FILES,
  LIFECYCLE_SCRIPTS,
  OPTIONAL_PEERS,
  checkDependencies,
  checkFiles,
  checkLifecycleScripts,
  checkPack,
  parsePackOutput,
} from './check-pack.mjs';

// Captured with npm: `npm pack --dry-run --json --ignore-scripts` of this package (npm 11.21.3, without
// the component library of #4 since #48), and of the package.json before it had a
// `files` list (brand assets, scripts, src; npm 10.9.4).
const sample = readFileSync(new URL('./fixtures/pack-dry-run.json', import.meta.url), 'utf8');
const sampleWithoutFiles = readFileSync(new URL('./fixtures/pack-dry-run-without-files.json', import.meta.url), 'utf8');
const pkg = {
  name: '@pklnx/design-system', scripts: { build: 'node scripts/build.mjs', test: 'node --test' },
  peerDependencies: { '@carbon/styles': '^1.118.0' },
  peerDependenciesMeta: { '@carbon/styles': { optional: true } },
};

const packText = (paths) => JSON.stringify([{ name: '@pklnx/design-system', files: paths.map((path) => ({ path, size: 1, mode: 420 })) }]);

test('the captured npm pack sample parses to the 21 expected files', () => {
  const files = parsePackOutput(sample);
  assert.equal(files.length, 21);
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

// #48: the component library and its dependencies are gone. The package ships CSS, SCSS, JSON and
// fonts only, so it has no dependencies and no React peers; `@carbon/styles` stays an optional peer.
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

// #48: the files of the removed component library are no longer expected; a pack that still carries
// one names it.
test('the removed files are unexpected in the tarball', () => {
  for (const f of ['ui/index.js', 'ui/index.d.ts', 'ui/pklnx-ui.css']) {
    assert.equal(EXPECTED_FILES.includes(f), false, `${f} is not expected`);
    assert.deepEqual(checkPack(packText([...EXPECTED_FILES, f]), pkg), [`unexpected file in the tarball: ${f}`]);
  }
  assert.equal(repoPkg.files.includes('ui'), false, 'ui is not in files');
  for (const e of ['./ui', './ui/pklnx-ui.css']) assert.equal(Object.hasOwn(repoPkg.exports, e), false, `${e} is not exported`);
});
