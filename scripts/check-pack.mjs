// Checks the contents of the package tarball before it is released.
//
//   npm pack --dry-run --json --ignore-scripts | node scripts/check-pack.mjs
//
// Fails unless the tarball holds exactly EXPECTED_FILES, package.json has no
// lifecycle script, and its dependencies are the allowed ones at exact versions
// (checkDependencies). The file list is the only guard that keeps brand assets
// (theme/logo-geometry.json, project/assets) and build inputs out of a public
// release that consumers pin by URL, so the list is spelled out file by file.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const EXPECTED_FILES = [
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
  'project/fonts/Inter-Latin.woff2',
  'project/fonts/Inter-LatinExt.woff2',
  'project/fonts/Inter-OFL.txt',
  'project/fonts/OFL.txt',
  'theme/_index.scss',
  'theme/pklnx-carbon.css',
  'theme/pklnx-fonts.css',
  'theme/pklnx-tokens.json',
  'theme/pklnx.css',
  'theme/tokens.json',
  'ui/AccountSwitcher.js',
  'ui/AppHeader.js',
  'ui/AppearanceSwitch.js',
  'ui/Avatar.js',
  'ui/Button.js',
  'ui/Card.js',
  'ui/Checkbox.js',
  'ui/DatePicker.js',
  'ui/Dialog.js',
  'ui/List.js',
  'ui/Menu.js',
  'ui/NavigationSidebar.js',
  'ui/Notification.js',
  'ui/Popover.js',
  'ui/ProgressBar.js',
  'ui/RadioGroup.js',
  'ui/SearchField.js',
  'ui/SegmentedControl.js',
  'ui/Select.js',
  'ui/Skeleton.js',
  'ui/Spinner.js',
  'ui/Switch.js',
  'ui/Table.js',
  'ui/Tabs.js',
  'ui/Tag.js',
  'ui/TextField.js',
  'ui/Toast.js',
  'ui/Tree.js',
  'ui/colorScheme.js',
  'ui/icons.js',
  'ui/index.d.ts',
  'ui/index.js',
  'ui/internal/Field.js',
  'ui/internal/SvgIcon.js',
  'ui/internal/Status.js',
  'ui/internal/cx.js',
  'ui/internal/useAriaStyleMarker.js',
  'ui/internal/useMediaQuery.js',
  'ui/pklnx-ui.css',
  'ui/strings.js',
];

// What a consumer installs with the package (pklnx/design-system-legacy#92, plan A3): exactly these dependencies, each at an
// exact version (no range, no tag, no URL), so the React Aria internals the library relies on (the
// CSP marker, A8) cannot move under a consumer. The numbers are not pinned here: a Dependabot bump
// passes check-pack, and the CSP tests (scripts/ui-csp.test.mjs) fail when a bump changes those
// internals. React and React DOM are optional peers here; React Aria Components declares them as required
// peers, so npm still installs them for a consumer that only uses the CSS (README, "Package").
export const ALLOWED_DEPENDENCIES = ['@internationalized/date', 'react-aria-components'];
export const OPTIONAL_PEERS = ['react', 'react-dom'];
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

// Returns a problem for each dependency that is not allowed, missing or not at an exact version, for
// a React peer that is missing or not optional, and for any optional or bundled dependency.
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
    return [err.message, ...checkLifecycleScripts(pkg), ...checkDependencies(pkg)];
  }
  return [...checkFiles(files, expected), ...checkLifecycleScripts(pkg), ...checkDependencies(pkg)];
}

function main() {
  const packText = readFileSync(process.argv[2] ?? 0, 'utf8');
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const problems = checkPack(packText, pkg);
  if (problems.length) {
    for (const p of problems) console.error(`check-pack: ${p}`);
    process.exit(1);
  }
  console.log(`check-pack: ${EXPECTED_FILES.length} files, no lifecycle scripts, dependencies ${ALLOWED_DEPENDENCIES.map((n) => `${n}@${pkg.dependencies[n]}`).join(', ')}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
