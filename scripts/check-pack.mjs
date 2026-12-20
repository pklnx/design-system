// Checks the contents of the package tarball before it is released.
//
//   npm pack --dry-run --json --ignore-scripts | node scripts/check-pack.mjs
//
// Fails unless the tarball holds exactly EXPECTED_FILES, package.json has no
// lifecycle script, it has no dependencies (checkDependencies), and it carries
// the publish guard (checkPublishGuard). The file list is the only guard that keeps brand assets
// (theme/logo-geometry.json, project/assets) and build inputs out of a public
// release that consumers pin by URL, so the list is spelled out file by file. The one exception
// (#50): exactly the twelve archivum files below (ARCHIVUM_MARKS: marks, lockups and app icons), which archivum's web interface
// and docs use, ship under ./brand/archivum/*, with their terms in BRAND-ASSETS.md, which ships
// too. No other brand asset is in the package.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// The archivum marks in the package (#50), by name; exported as ./brand/archivum/<name without
// the "archivum-" prefix>.
export const ARCHIVUM_MARKS = [
  'project/assets/Logos/products/archivum-favicon.svg',
  'project/assets/Logos/products/archivum-favicon-32.png',
  'project/assets/Logos/products/archivum-apple-touch-icon.png',
  'project/assets/Logos/products/archivum-icon-192.png',
  'project/assets/Logos/products/archivum-icon-512.png',
  'project/assets/Logos/products/archivum-icon-maskable-512.png',
  'project/assets/Logos/products/archivum-mark-light.svg',
  'project/assets/Logos/products/archivum-mark-dark.svg',
  'project/assets/Logos/products/archivum-mark-small-light.svg',
  'project/assets/Logos/products/archivum-mark-small-dark.svg',
  'project/assets/Logos/products/archivum-lockup-light.svg',
  'project/assets/Logos/products/archivum-lockup-dark.svg',
];

export const EXPECTED_FILES = [
  'BRAND-ASSETS.md',
  'LICENSE',
  'NOTICE',
  'README.md',
  'THIRD_PARTY_NOTICES.md',
  'package.json',
  'project/fonts/IBMPlexMono-Regular.woff2',
  'project/fonts/IBMPlexMono-SemiBold.woff2',
  'project/fonts/IBMPlexSans-Italic.woff2',
  'project/fonts/IBMPlexSans-Light.woff2',
  'project/fonts/IBMPlexSans-Regular.woff2',
  'project/fonts/IBMPlexSans-SemiBold.woff2',
  'project/fonts/OFL.txt',
  ...ARCHIVUM_MARKS,
  'theme/_index.scss',
  'theme/pklnx-carbon.css',
  'theme/tokens.json',
  'theme/vitepress.css',
];

// The package has no dependencies (#48): it ships CSS, SCSS, JSON, fonts and the archivum brand
// files (ARCHIVUM_MARKS) only, so a consumer installs nothing with it. Any `dependencies` entry fails. ALLOWED_DEPENDENCIES and OPTIONAL_PEERS
// stay as the hooks of checkDependencies, both empty; `@carbon/styles` is an optional peer that is
// not checked here (README, "Package").
export const ALLOWED_DEPENDENCIES = [];
export const OPTIONAL_PEERS = [];
const EXACT = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

// Scripts that npm or pnpm run on install or pack. A consumer's pnpm with
// strictDepBuilds would refuse to install a package that has one.
export const LIFECYCLE_SCRIPTS = [
  'preinstall',
  'install',
  'postinstall',
  'prepublish',
  'preprepare',
  'prepare',
  'postprepare',
  'prepack',
  'postpack',
];

// The publish guard (#49). The package is published only by the Release workflow, byte for byte
// (README, Releasing). `prepublishOnly` runs for `npm publish` of a directory, so a publish from a
// checkout fails before anything is packed or sent, whichever registry it names; it does not run
// for `npm publish <tarball>`, for `npm pack` or on install, so it is not in LIFECYCLE_SCRIPTS.
// `publishConfig` only sets the default registry: `--registry` and a scope registry override it.
export const PUBLISH_REGISTRY = 'https://npm.pkg.github.com';
export const PUBLISH_GUARD =
  "node -e \"console.error('@pklnx/design-system is published only by the Release workflow (README, Releasing)');process.exit(1)\"";

// Returns a problem unless package.json has no `private` field, `publishConfig` is exactly
// { registry: PUBLISH_REGISTRY } and `scripts.prepublishOnly` is exactly PUBLISH_GUARD.
export function checkPublishGuard(pkg) {
  const problems = [];
  if (pkg && Object.hasOwn(pkg, 'private')) problems.push('package.json has "private"');
  const config = pkg?.publishConfig;
  if (JSON.stringify(config) !== JSON.stringify({ registry: PUBLISH_REGISTRY })) {
    problems.push(`package.json: publishConfig is ${JSON.stringify(config)}, not ${JSON.stringify({ registry: PUBLISH_REGISTRY })}`);
  }
  if (pkg?.scripts?.prepublishOnly !== PUBLISH_GUARD) problems.push('package.json: scripts.prepublishOnly is not the publish guard');
  return problems;
}

// Parses the stdout of `npm pack --dry-run --json` and returns the packed paths.
// Throws when the output is not one pack result with a non-empty file list.
export function parsePackOutput(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`npm pack output is not JSON: ${err.message}`);
  }
  if (!Array.isArray(data) || data.length !== 1) {
    throw new Error(`expected exactly one pack result, got ${Array.isArray(data) ? data.length : typeof data}`);
  }
  const { files } = data[0] ?? {};
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error('pack result has no file list');
  }
  return files.map((f) => {
    if (typeof f?.path !== 'string' || f.path === '') throw new Error('pack result has a file without a path');
    return f.path;
  });
}

// Compares the packed paths with the expected list. Returns a list of problems;
// an empty list means the tarball is right.
export function checkFiles(actual, expected = EXPECTED_FILES) {
  if (expected.length === 0) return ['the expected file list is empty'];
  const problems = [];
  const want = new Set(expected);
  const seen = new Set();
  for (const p of actual) {
    if (seen.has(p)) problems.push(`packed twice: ${p}`);
    seen.add(p);
    if (!want.has(p)) problems.push(`unexpected file in the tarball: ${p}`);
  }
  for (const p of expected) if (!seen.has(p)) problems.push(`missing from the tarball: ${p}`);
  return problems;
}

// Returns a problem for each lifecycle script in the package manifest.
export function checkLifecycleScripts(pkg) {
  const scripts = pkg?.scripts ?? {};
  return LIFECYCLE_SCRIPTS.filter((s) => Object.hasOwn(scripts, s)).map(
    (s) => `package.json has the lifecycle script "${s}"`,
  );
}

// Returns a problem for each dependency that is not allowed (with ALLOWED_DEPENDENCIES empty: every
// one), missing or not at an exact version, for a listed peer that is missing or not optional, and
// for any optional or bundled dependency.
export function checkDependencies(pkg, allowed = ALLOWED_DEPENDENCIES) {
  const problems = [];
  const deps = pkg?.dependencies ?? {};
  for (const [name, version] of Object.entries(deps)) {
    if (!allowed.includes(name)) problems.push(`package.json depends on "${name}", which is not allowed`);
    else if (typeof version !== 'string' || !EXACT.test(version)) problems.push(`package.json: dependency "${name}" is "${version}", not an exact version`);
  }
  for (const name of allowed) if (!Object.hasOwn(deps, name)) problems.push(`package.json: the dependency "${name}" is missing`);
  for (const name of OPTIONAL_PEERS) {
    if (!pkg?.peerDependencies?.[name]) problems.push(`package.json: the peer dependency "${name}" is missing`);
    if (pkg?.peerDependenciesMeta?.[name]?.optional !== true) problems.push(`package.json: the peer dependency "${name}" is not optional`);
  }
  for (const field of ['optionalDependencies', 'bundleDependencies', 'bundledDependencies']) {
    if (pkg && Object.hasOwn(pkg, field)) problems.push(`package.json has ${field}`);
  }
  return problems;
}

// Runs every check. Returns a list of problems.
export function checkPack(packText, pkg, expected = EXPECTED_FILES) {
  let files;
  try {
    files = parsePackOutput(packText);
  } catch (err) {
    return [err.message, ...checkLifecycleScripts(pkg), ...checkDependencies(pkg), ...checkPublishGuard(pkg)];
  }
  return [...checkFiles(files, expected), ...checkLifecycleScripts(pkg), ...checkDependencies(pkg), ...checkPublishGuard(pkg)];
}

function main() {
  const packText = readFileSync(process.argv[2] ?? 0, 'utf8');
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const problems = checkPack(packText, pkg);
  if (problems.length) {
    for (const p of problems) console.error(`check-pack: ${p}`);
    process.exit(1);
  }
  console.log(`check-pack: ${EXPECTED_FILES.length} files, no lifecycle scripts, no dependencies, publish only through the Release workflow`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
