// The README against the repository (pklnx/design-system-legacy#30): the Layout table names every file
// under scripts/ and project/components/, Requirements names the tools the build needs, and the
// theme README's list of changed tokens matches `changed` in theme/tokens.json. Text-based; no
// Markdown parser is a dependency.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const section = (text, title) => {
  const m = new RegExp(`^## ${title}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(text);
  assert.ok(m, `section "${title}"`);
  return m[1];
};
const readme = read('README.md');
const layout = section(readme, 'Layout');

test('Layout names every file and directory directly under scripts/', () => {
  const entries = readdirSync(path.join(ROOT, 'scripts'), { withFileTypes: true });
  assert.ok(entries.length > 20, 'scripts/ is read');
  for (const e of entries) {
    if (e.name === '__pycache__') continue; // Python's cache of build_logo.py, not in the repository
    if (e.isDirectory()) assert.ok(layout.includes(`\`scripts/${e.name}/\``), `Layout: scripts/${e.name}/`);
    else assert.match(layout, new RegExp(`\`(scripts/)?${e.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\``), `Layout: ${e.name}`);
  }
  assert.ok(layout.includes('`scripts/*.test.mjs`'), 'Layout: the tests as a group');
});

test('Layout names project/components/ and the files directly in it', () => {
  assert.ok(layout.includes('| `project/components/` |'), 'Layout: project/components/ row');
  for (const e of readdirSync(path.join(ROOT, 'project/components'), { withFileTypes: true })) {
    if (e.isFile()) assert.ok(layout.includes(e.name), `Layout: ${e.name}`);
  }
});

// #48: the project/components/ row names every component folder, and only those (the row of the
// library previews of #4 is gone with the library).
test('Layout: the project/components/ row lists exactly the component folders', () => {
  const row = layout.split('\n').find((l) => l.startsWith('| `project/components/` |'));
  const listed = /The component folders \(([^)]*)\)/.exec(row)?.[1];
  assert.ok(listed, 'the row names the component folders in parentheses');
  const named = [...listed.matchAll(/`([A-Za-z]+)`/g)].map((m) => m[1]).sort();
  const dir = path.join(ROOT, 'project/components');
  const folders = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  assert.ok(folders.length >= 10, `the component folders are found (${folders.length})`);
  for (const f of folders) assert.ok(existsSync(path.join(dir, f, 'preview.html')), `${f} has a preview`);
  assert.deepEqual(named, folders);
  assert.doesNotMatch(row, /<body class="pklnx">|I18nProvider/, 'no library previews');
});

test('Requirements: Node from .node-version, Python 3.13 as in CI, Chromium through CHROME for the previews only', () => {
  const requirements = section(readme, 'Requirements');
  const node = read('.node-version').trim();
  assert.match(requirements, new RegExp(`\`\\.node-version\` \\(${node}\\)`), 'the Node major of .node-version');
  const ciPython = /python-version: '([\d.]+)'/.exec(read('.github/workflows/ci.yml'))?.[1];
  assert.equal(ciPython, '3.13');
  assert.match(requirements, new RegExp(`\\*\\*Python ${ciPython.replace('.', '\\.')}\\*\\*`), 'the Python version CI uses');
  assert.match(requirements, /`scripts\/requirements-logo\.txt`/);
  assert.match(requirements, /`scripts\/render-previews\.mjs`.*`CHROME`/);
});

test('README: the Sass export is reached through the sass condition, and the version policy names the removed default', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.deepEqual(Object.keys(pkg.exports['./theme']), ['sass']);
  assert.match(readme, /plain JS `import` of `@pklnx\/design-system\/theme` is not supported/);
  assert.match(section(readme, 'Package').replace(/^### /gm, '\n## '), /Removing an export condition counts as removing an export/);
});

// pklnx/design-system-legacy#136 removed the VitePress theme in 0.4.0; #48 brings it back in 0.5.0
// with the removal of the foundation and the library. The version policy names both, and Package
// documents the export and its use.
test('README: the version policy names the 0.4.0 removal and the 0.5.0 changes, and Package documents ./theme/vitepress.css', async () => {
  const pkgSection = section(readme, 'Package').replace(/^### /gm, '\n## ');
  const policy = section(pkgSection, 'Version policy');
  assert.match(policy, /In 0\.4\.0 the export `\.\/theme\/vitepress\.css` was removed \(pklnx\/design-system-legacy#134\)/);
  assert.match(policy, /In 0\.5\.0 the exports `\.\/theme\/pklnx\.css`, `\.\/theme\/pklnx-fonts\.css`, `\.\/theme\/pklnx-tokens\.json`, `\.\/ui` and `\.\/ui\/pklnx-ui\.css` were removed/);
  assert.match(policy, /The export `\.\/theme\/vitepress\.css` \(removed in 0\.4\.0, pklnx\/design-system-legacy#134\) is back/);
  const use = section(pkgSection, 'Use');
  assert.match(use, /import DefaultTheme from 'vitepress\/theme-without-fonts';[^\n]*\nimport '@pklnx\/design-system\/theme\/vitepress\.css';/, 'the import order');
  const { VITEPRESS_VERSION } = await import('./vitepress-map.mjs');
  assert.ok(use.includes(`VitePress \`${VITEPRESS_VERSION}\``), `Use names VitePress ${VITEPRESS_VERSION}`);
  assert.match(pkgSection, /^\| `@pklnx\/design-system\/theme\/vitepress\.css` \|/m, 'the export table row');
  for (const gone of ['## Foundation', '## Component library']) assert.ok(!readme.includes(`\n${gone}\n`), `README still has ${gone}`);
  for (const gone of ['theme/pklnx.css', 'theme/pklnx-fonts.css', 'theme/pklnx-tokens.json', 'ui', 'ui/pklnx-ui.css']) {
    assert.ok(!pkgSection.includes(`| \`@pklnx/design-system/${gone}\` |`), `export table still lists ${gone}`);
  }
});

// pklnx/design-system-legacy#135: the licence as in keepia/archive's README, and a Package section that no longer
// calls the repository private.
test('README: License names the PolyForm Strict licence, NOTICE, the brand assets, the third parties and the MIT cut-off', () => {
  const license = section(readme, 'License');
  for (const s of ['[PolyForm Strict License 1.0.0](LICENSE)', '[NOTICE](NOTICE)', '[BRAND-ASSETS.md](BRAND-ASSETS.md)', '[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)', '`LICENSE` is the binding text']) {
    assert.ok(license.includes(s), `License: ${s}`);
  }
  assert.match(license, /Versions up to and including 0\.3\.0 were released under the MIT License/);
  assert.doesNotMatch(license, /\[MIT\]\(LICENSE\)|exceptions in \[LICENSE\]/, 'License: the old MIT wording');
});

test('README: Package does not call the repository private and names the licence of the package', () => {
  const pkgSection = section(readme, 'Package');
  assert.doesNotMatch(pkgSection, /repository is private/);
  assert.match(pkgSection, /The release asset downloads without a token/);
  assert.match(pkgSection, /\*\*License\*\*: `SEE LICENSE IN LICENSE`: the PolyForm Strict License 1\.0\.0/);
  // #50: the tarball also holds BRAND-ASSETS.md and the twelve archivum files of ./brand/archivum/*.
  assert.match(pkgSection, /plus `LICENSE`, `NOTICE`, `README\.md`, `THIRD_PARTY_NOTICES\.md` and `BRAND-ASSETS\.md`\. The only brand assets are the twelve archivum files \(marks, lockups and app icons\) of `\.\/brand\/archivum\/\*`/);
  assert.match(pkgSection, /^\| `@pklnx\/design-system\/brand\/archivum\/\*` \|/m, 'the export table row');
  assert.doesNotMatch(pkgSection, /No brand assets;/);
});

// #58: the grant for the archivum files in the package also covers an image built unchanged from
// archivum's published source. The README License line, the design system README and the version
// policy say so in the same words as BRAND-ASSETS.md.
const GRANT = "as distributed by pklnx.space or built unchanged from archivum's published source";

test('README and project README: the archivum grant covers the image as distributed and as built unchanged from source', () => {
  const license = section(readme, 'License');
  assert.ok(license.includes(`which may be used unchanged as archivum's marks in its web interface, documentation and container image, ${GRANT}, as \`BRAND-ASSETS.md\` ("In the package") says;`), 'README License');
  const licenses = section(read('project/README.md'), 'Licenses');
  assert.ok(licenses.includes(`Unchanged, they may be used as archivum's marks in its web interface, documentation and container image, ${GRANT}; any other use, and any change, needs permission (\`BRAND-ASSETS.md\`, "In the package").`), 'project README Licenses');
  for (const [name, text] of [['README', readme], ['project/README.md', read('project/README.md')]]) {
    assert.doesNotMatch(text.replace(/\s+/g, ' '), /container image as distributed by pklnx\.space(?! or built)/, `${name}: the old wording`);
  }
  const policy = section(section(readme, 'Package').replace(/^### /gm, '\n## '), 'Version policy');
  assert.match(policy, /In 0\.5\.1 the terms for the archivum files in the package \(`BRAND-ASSETS\.md`, "In the package"\) also cover a container image built unchanged from archivum's published source[^\n]*\(#58\)\. Exports and tokens are unchanged\./);
});

test('theme README: the changed tokens it names are the `changed` set of theme/tokens.json', () => {
  const { changed } = JSON.parse(read('theme/tokens.json'));
  const all = new Set([...Object.keys(changed.light), ...Object.keys(changed.dark)]);
  assert.ok(all.size > 20, 'changed tokens are read');
  const color = section(read('project/README.md'), 'Color');
  const bullet = color.split('\n').find((l) => l.startsWith('- Every color token is a Carbon token'));
  assert.ok(bullet, 'the bullet about the changed tokens');
  // The bullet also names `changed` (the set itself) and a token that stays Blue on purpose.
  const stays = 'notification-background-info';
  assert.ok(!all.has(stays) && bullet.includes(`\`${stays}\``), `${stays} stays Carbon's Blue and the README says so`);
  const named = [...bullet.matchAll(/`([a-z][a-z0-9-]*)`/g)].map((m) => m[1]).filter((n) => n !== 'changed' && n !== stays);
  // Everything the bullet names as a token is changed ...
  for (const n of named) assert.ok(all.has(n), `${n} is named as changed but is not in "changed"`);
  // ... and every changed token is named in the Color section exactly, or is the hover, active or
  // text-hover step of a token named there. No other suffix passes, so a visited-link token or an
  // invented `link-inverse-bogus` has to be named itself.
  const names = new Set([...color.matchAll(/`([a-z][a-z0-9-]*)`/g)].map((m) => m[1]));
  const STEPS = ['', '-hover', '-active', '-text-hover'];
  for (const t of all) {
    assert.ok(STEPS.some((suffix) => t.endsWith(suffix) && names.has(t.slice(0, t.length - suffix.length))), `${t} is changed but the theme README does not name it or its base token`);
  }
});

// #49: GitHub Packages is the main source. Package names the token every registry install needs and
// the prepublishOnly guard; Install routes the scope with the token from the environment and warns
// against the bare name; nothing calls the tarball private or publishConfig a guard, and the
// release-age sentence makes no claim that the delay applies.
test('README: Package documents the registry install, its token and the publish guard', () => {
  const pkgSection = section(readme, 'Package').replace(/^### /gm, '\n## ');
  const install = section(pkgSection, 'Install');
  assert.ok(install.includes('```ini\n@pklnx:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}\n```'), 'the two .npmrc lines');
  assert.ok(install.includes('pnpm add @pklnx/design-system@X.Y.Z'), 'the registry install');
  assert.ok(install.includes('pnpm add https://github.com/pklnx/design-system/releases/download/vX.Y.Z/pklnx-design-system-X.Y.Z.tgz'), 'the URL install');
  assert.ok(install.indexOf('pnpm add @pklnx/design-system@X.Y.Z') < install.indexOf('pnpm add https://'), 'the registry first');
  assert.match(install, /\*\*Never install `@pklnx\/design-system` without the scope line in `\.npmrc`\.\*\*/);
  assert.ok(install.includes('If `NODE_AUTH_TOKEN` is not set, the registry refuses the install of `@pklnx/design-system` with 401.'), 'the 401 sentence');
  assert.match(pkgSection, /Every install from `npm\.pkg\.github\.com` needs a token, also for a public package/);
  assert.match(pkgSection, /`GITHUB_TOKEN` with `permissions: packages: read`/);
  assert.match(pkgSection, /classic personal access token with `read:packages`/);
  assert.match(pkgSection, /build secret, never as a build argument or in a layer/);
  assert.match(pkgSection, /No install scripts; one `prepublishOnly` guard that only stops `npm publish` from a checkout\./);
  const updating = section(pkgSection, 'Updating a consumer');
  assert.match(updating, /`type: npm-registry`, `url: https:\/\/npm\.pkg\.github\.com`/);
  assert.match(updating, /`minimumReleaseAge`\) applies only when the registry serves publish times; this has not been checked for GitHub Packages\./);
  assert.doesNotMatch(updating, /release-age delay[^.]*\b(applies|covers) (to )?(registry packages|`@pklnx|GitHub Packages)/i, 'no claim that the delay applies');
  assert.doesNotMatch(readme, /(tarball's `package\.json`|tarball) has `"private": true`/, 'no sentence calls the tarball private');
  assert.doesNotMatch(readme, /`publishConfig`[^.]*\bis (a|the) guard/i, 'publishConfig is not called a guard');
  assert.match(readme, /`publishConfig` in `package\.json` only sets the default registry/);
});
