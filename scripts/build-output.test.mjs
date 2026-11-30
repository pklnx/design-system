// Tests of what the build scripts write (pklnx/design-system-legacy#28): the documentation site
// (build_site.mjs) with the React it bundles (react-bundle.mjs, pklnx/design-system-legacy#65), the Carbon icon SVGs (build_icons.mjs),
// the usage notes (token-notes.mjs) and the committed pklnx wordmark and pattern SVGs (build_logo.py, build_assets.py).
//
// The scripts run into a temp directory (their optional output-dir argument), so the checkout
// stays untouched. No network, no Chromium. The expected lists come from the sources the scripts
// read or from independent files (the component directories, the asset index, the IconName
// declaration), never from the script under test.
// Complements script-robustness.test.mjs (runs the scripts in a path with a space) and
// design-system-index.test.mjs (the asset index against the files).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as nodeModule from 'node:module';
import { Resvg } from '@resvg/resvg-js';
import { exact, prefix, noteFor } from './token-notes.mjs';
import { logoColour } from './palette.mjs';
import { bundleReact } from './react-bundle.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const files = (dir) => readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name).sort();
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A fresh output directory, removed at the end of the test.
function tempDir(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'pklnx-out-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function runScript(script, args) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', script), ...args], { encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, `${script}: ${r.stderr}`);
  return r;
}

// ------------------------------------------------------------------ the documentation site

const index = json('project/design-system.json');
// Every directory of project/components with a preview.html is a component; the one whose @dsCard
// comment carries the `cover` flag is the overview's banner and has a preview but no page of its own.
const previewDirs = readdirSync(path.join(ROOT, 'project/components'), { withFileTypes: true })
  .filter((e) => e.isDirectory() && existsSync(path.join(ROOT, 'project/components', e.name, 'preview.html')))
  .map((e) => e.name).sort();
const dsCard = (name) => /@dsCard([^>]*)-->/.exec(readFileSync(path.join(ROOT, 'project/components', name, 'preview.html'), 'utf8'))?.[1] || '';
const coverDirs = previewDirs.filter((n) => /(?:^|\s)cover(?=\s|$)/.test(dsCard(n)));
const componentPages = previewDirs.filter((n) => !coverDirs.includes(n));

// The files every preview links instead of repeating them (pklnx/design-system-legacy#29).
const sharedFiles = ['preview-shared.css', 'preview-shared.js', 'preview-din5008.css', 'preview-din5008.js'];

test('build_site.mjs: the pages, the previews and the static files are written', (t) => {
  const out = tempDir(t);
  const r = runScript('build_site.mjs', [out]);
  assert.match(r.stdout, new RegExp(`site ${componentPages.length} components, \\d+ assets`));

  assert.ok(componentPages.length >= 10, 'the component list must not be empty by accident');
  for (const page of ['index', 'colors', 'typography', 'spacing', 'assets']) {
    assert.ok(existsSync(path.join(out, `${page}.html`)), `${page}.html`);
  }
  for (const name of componentPages) assert.ok(existsSync(path.join(out, 'components', `${name}.html`)), `components/${name}.html`);
  // components/ also holds bundle.css and bundle.js, which the previews load.
  assert.deepEqual(files(path.join(out, 'components')).filter((f) => f.endsWith('.html')), componentPages.map((n) => `${n}.html`));
  // Every preview, Cover included; a page embeds its preview, so a missing file is an empty frame.
  assert.deepEqual(files(path.join(out, 'preview')), previewDirs.map((n) => `${n}.html`));
  for (const name of componentPages) {
    assert.match(readFileSync(path.join(out, 'components', `${name}.html`), 'utf8'), new RegExp(`src="\\.\\./preview/${name}\\.html"`), `${name}: iframe`);
  }
  // The sidebar of every page links to the five pages and to every component page.
  const fixed = ['index', 'colors', 'typography', 'spacing', 'assets'];
  for (const file of [...fixed.map((p) => `${p}.html`), ...componentPages.map((n) => `components/${n}.html`)]) {
    const text = readFileSync(path.join(out, file), 'utf8');
    const up = file.includes('/') ? '../' : '';
    for (const p of fixed) assert.ok(text.includes(`href="${up}${p}.html"`), `${file}: no link to ${p}.html`);
    for (const n of componentPages) assert.ok(text.includes(`href="${up}components/${n}.html"`), `${file}: no link to components/${n}.html`);
  }
  for (const f of ['tokens.css', 'site.css', 'favicon.svg', '.nojekyll', 'THIRD_PARTY_NOTICES.txt', 'components/bundle.css', 'components/bundle.js',
    'lib/react.js', 'theme/pklnx-carbon.css']) {
    assert.ok(existsSync(path.join(out, f)), f);
  }
  // React is one file, bundled by react-bundle.mjs: no umd/ copies next to it.
  assert.deepEqual(readdirSync(path.join(out, 'lib')), ['react.js'], 'lib/ holds the React bundle only');
  // One React per page: every preview loads lib/react.js once and before bundle.js, and no other React script.
  const scriptSrcs = (text) => [...text.matchAll(/<script\b[^>]*\bsrc="([^"]*)"/g)].map((m) => m[1]);
  for (const name of previewDirs) {
    const srcs = scriptSrcs(readFileSync(path.join(out, 'preview', `${name}.html`), 'utf8'));
    assert.deepEqual(srcs.filter((u) => /react/i.test(u)), ['../lib/react.js'], `preview/${name}.html: exactly one React script`);
    assert.ok(srcs.indexOf('../lib/react.js') < srcs.indexOf('../components/bundle.js'), `preview/${name}.html: React before bundle.js`);
  }
  // No page links a umd/ build or a React file other than lib/react.js, and the pages around the previews load no React.
  // (lib/react.js itself names react.production.min.js in its licence comments, so file contents are not scanned.)
  for (const file of walk(out).filter((f) => f.endsWith('.html'))) {
    const text = readFileSync(file, 'utf8');
    const rel = path.relative(out, file);
    for (const [, url] of text.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
      assert.doesNotMatch(url, /umd\//, `${rel} links ${url}`);
      if (/(^|\/)react(-dom)?\b[^/]*$/i.test(url.split(/[?#]/)[0])) assert.equal(path.resolve(path.dirname(file), url), path.join(out, 'lib/react.js'), `${rel} links ${url}`);
    }
    if (!rel.startsWith(`preview${path.sep}`)) assert.deepEqual(scriptSrcs(text).filter((u) => /react/i.test(u)), [], `${rel}: no React outside the previews`);
  }
  // No build script reads React's umd/ builds (React 19 has none). The tests name the old paths on purpose.
  const sources = files(path.join(ROOT, 'scripts')).filter((f) => /\.(mjs|js|py)$/.test(f) && !f.endsWith('.test.mjs'));
  assert.ok(sources.includes('build_site.mjs') && sources.includes('render-previews.mjs'), 'the scripts are read');
  for (const f of sources) assert.doesNotMatch(read(`scripts/${f}`), /react(-dom)?\/umd\/|react(-dom)?\.production\.min\.js/, `scripts/${f} reads a umd/ build of React`);
  // The files the previews link as ../preview-*: at the site root, where ../ from preview/<Name>.html leads.
  assert.deepEqual(files(path.join(ROOT, 'project/components')).filter((n) => n.startsWith('preview-')), sharedFiles.toSorted(), 'every preview-* file of project/components is listed here');
  for (const f of sharedFiles) assert.deepEqual(readFileSync(path.join(out, f)), readFileSync(path.join(ROOT, 'project/components', f)), `${f}: copy`);
  assert.deepEqual(files(path.join(out, 'fonts')), files(path.join(ROOT, 'project/fonts')));
  // pklnx/design-system-legacy#135: the footer of every page names the PolyForm Strict licence, no longer MIT.
  for (const file of [...fixed.map((p) => `${p}.html`), ...componentPages.map((n) => `components/${n}.html`)]) {
    const footer = /<footer>([\s\S]*?)<\/footer>/.exec(readFileSync(path.join(out, file), 'utf8'))?.[1];
    assert.ok(footer, `${file}: footer`);
    assert.match(footer, /PolyForm Strict License 1\.0\.0, brand assets all rights reserved/, `${file}: the licence in the footer`);
    assert.doesNotMatch(footer, /Code MIT/, `${file}: no MIT in the footer`);
  }
});

// design-system #4: the foundation (tokens named pklnx-*) comes first on the Colors, Typography and
// Spacing pages, the Carbon tokens follow under "Carbon (transitional)". The expected lists come from
// project/tokens.json.
test('build_site.mjs: the Colors, Typography and Spacing pages show the foundation first, then Carbon (transitional)', (t) => {
  const out = tempDir(t);
  runScript('build_site.mjs', [out]);
  const tj = json('project/tokens.json');
  const isF = (n) => n.startsWith('pklnx-');
  const split = (file) => {
    const html = readFileSync(path.join(out, file), 'utf8');
    const f = html.indexOf('<h2 class="section-title" id="foundation">Foundation</h2>');
    const c = html.indexOf('<h2 class="section-title" id="carbon">Carbon (transitional)</h2>');
    assert.ok(f > 0 && c > f, `${file}: Foundation, then Carbon (transitional)`);
    return [html.slice(f, c), html.slice(c)];
  };
  const cell = (name) => `<td class="mono nowrap">${escHtml(name)}</td>`;
  const [fColors, cColors] = split('colors.html');
  const colorNames = tj.color.tokens.map((x) => x.name);
  assert.ok(colorNames.filter(isF).length >= 28 && colorNames.filter((n) => !isF(n)).length > 100);
  for (const n of colorNames) {
    assert.equal(fColors.includes(cell(n)), isF(n), `colors.html: ${n} in the foundation section`);
    assert.equal(cColors.includes(cell(n)), !isF(n), `colors.html: ${n} in the Carbon section`);
  }
  assert.ok(fColors.includes('style="background:var(--pklnx-accent)"'), 'colors.html: the swatch reads the custom property of tokens.css');
  const [fType, cType] = split('typography.html');
  for (const st of tj.type.groups.flatMap((g) => g.styles)) {
    const row = `<div class="mono">${escHtml(st.name)}</div>`;
    assert.equal(fType.includes(row), isF(st.name), `typography.html: ${st.name} in the foundation section`);
    assert.equal(cType.includes(row), !isF(st.name), `typography.html: ${st.name} in the Carbon section`);
    assert.ok((isF(st.name) ? fType : cType).includes(`<div class="${escHtml(st.name)}" lang="de">${escHtml(st.sample)}</div>`), `typography.html: ${st.name} sample in its class`);
  }
  const [fSp, cSp] = split('spacing.html');
  for (const fam of ['spacing', 'size', 'radius', 'shadow', 'blur', 'opacity']) {
    for (const x of tj[fam].tokens) {
      assert.equal(fSp.includes(cell(x.name)), isF(x.name), `spacing.html: ${x.name} in the foundation section`);
      assert.equal(cSp.includes(cell(x.name)), !isF(x.name), `spacing.html: ${x.name} in the Carbon section`);
    }
  }
  for (const label of ['Spacing', 'Size', 'Radius', 'Shadow', 'Blur', 'Opacity']) assert.ok(fSp.includes(`<h3 class="group-title">${label}</h3>`), `spacing.html: foundation ${label}`);
  assert.ok(fSp.includes('box-shadow:var(--pklnx-shadow-popover)'), 'spacing.html: the shadow sample');
});

test('build_site.mjs: the assets page names and ships every indexed asset', (t) => {
  const out = tempDir(t);
  runScript('build_site.mjs', [out]);
  const page = readFileSync(path.join(out, 'assets.html'), 'utf8');
  let count = 0;
  for (const group of index.groups) {
    assert.ok(page.includes(`<h2 class="group-title">${escHtml(group)}</h2>`), `${group}: heading`);
    for (const name of Object.keys(index.assetGroups[group].files)) {
      count += 1;
      assert.ok(page.includes(`href="assets/${escHtml(group)}/${escHtml(name)}" download>${escHtml(name)}</a>`), `${group}/${name} is not listed on the assets page`);
      assert.deepEqual(readFileSync(path.join(out, 'assets', group, name)), readFileSync(path.join(ROOT, 'project/assets', group, name)), `${group}/${name}: copy`);
    }
  }
  assert.ok(count > 0);
});

test('build_site.mjs: no page or preview links to a file that is not in the site', (t) => {
  const out = tempDir(t);
  runScript('build_site.mjs', [out]);
  const html = walk(out).filter((f) => f.endsWith('.html'));
  assert.ok(html.length >= 5 + 2 * componentPages.length);
  for (const file of html) {
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /\/_blob\//, `${path.relative(out, file)}: a claude.ai /_blob/ link that no indexed asset maps`);
    for (const [, url] of text.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
      if (/^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(url)) continue; // https:, data:, mailto:, fragments, absolute paths
      const target = path.resolve(path.dirname(file), decodeURI(url.split(/[?#]/)[0].replaceAll('&amp;', '&')));
      assert.ok(existsSync(target), `${path.relative(out, file)} links to ${url}, which the site does not contain`);
    }
  }
});

// ------------------------------------------------------------------ the React of the site and the previews (pklnx/design-system-legacy#65)

const installed = (name) => JSON.parse(read(`node_modules/${name}/package.json`)).version;
const inputsOf = (inputs, file) => inputs.filter((p) => new RegExp(`(^|/)node_modules/${file.replace(/[.]/g, '\\.')}$`).test(p));

test('build_site.mjs: lib/react.js sets the React and ReactDOM of node_modules, and bundle.js runs on them', (t) => {
  const out = tempDir(t);
  runScript('build_site.mjs', [out]);
  const code = readFileSync(path.join(out, 'lib/react.js'), 'utf8');
  // A classic script, as on claude.ai: it sets the globals that bundle.js reads. No DOM is needed to load either.
  const ctx = vm.createContext({ console });
  vm.runInContext('var window = globalThis;', ctx);
  vm.runInContext(code, ctx, { filename: 'lib/react.js' });
  const { React, ReactDOM } = ctx;
  assert.equal(React.version, installed('react'), 'React.version');
  // react-dom 18 reports its build as `<version>-next-<sha>-<date>`, 19 the plain version.
  assert.ok(ReactDOM.version === installed('react-dom') || ReactDOM.version.startsWith(`${installed('react-dom')}-`), `ReactDOM.version ${ReactDOM.version}`);
  for (const fn of ['createRoot', 'createPortal', 'flushSync']) assert.equal(typeof ReactDOM[fn], 'function', `ReactDOM.${fn}`);
  vm.runInContext(read('project/components/bundle.js'), ctx, { filename: 'components/bundle.js' });
  const header = JSON.parse(/^\/\* @ds-bundle: (.*) \*\//.exec(read('project/components/bundle.js').split('\n')[0])[1]);
  assert.deepEqual(Object.keys(ctx.Pklnx).sort(), header.components.map((c) => c.name).sort(), 'window.Pklnx holds the components of the @ds-bundle header');
  assert.ok(React.isValidElement(React.createElement(ctx.Pklnx.Button)), 'a component element of the bundle is a React element');
  // The licence headers of the bundled React packages are kept, as the umd/ copies carried them.
  for (const name of ['react', 'react-dom', 'scheduler']) {
    assert.match(code, new RegExp(`^${name}/cjs/[\\w.-]+\\.js:\\n\\s*\\(\\*\\*\\n\\s*\\* @license React$`, 'm'), `${name}: @license React header`);
  }
});

test('react-bundle.mjs: one copy each of react and react-dom, react-dom/client included, production build', async () => {
  const { contents, inputs } = await bundleReact(ROOT);
  assert.ok(contents.length > 10000, 'a bundle');
  for (const file of ['react/index.js', 'react-dom/index.js', 'react-dom/client.js']) assert.equal(inputsOf(inputs, file).length, 1, `${file} in ${inputs.join(', ')}`);
  assert.deepEqual(inputs.filter((p) => /\.development\.js$/.test(p)), [], 'the production build of React, no development files');
});

// node_modules with a second react nested under react-dom, as a broken install or a mismatched peer gives.
function twoReacts(dir) {
  const pkg = (rel, files) => {
    mkdirSync(path.join(dir, 'node_modules', rel), { recursive: true });
    writeFileSync(path.join(dir, 'node_modules', rel, 'package.json'), JSON.stringify({ name: path.basename(rel), version: '18.3.1', main: 'index.js' }));
    for (const [f, src] of Object.entries(files)) writeFileSync(path.join(dir, 'node_modules', rel, f), src);
  };
  pkg('react', { 'index.js': 'module.exports = { version: "outer" };' });
  pkg('react-dom', { 'index.js': 'module.exports = { react: require("react") };', 'client.js': 'module.exports = { createRoot: function () {} };' });
  pkg('react-dom/node_modules/react', { 'index.js': 'module.exports = { version: "inner" };' });
}

test('react-bundle.mjs: rejects a bundle with a second copy of react and names it', async (t) => {
  const dir = tempDir(t);
  twoReacts(dir);
  await assert.rejects(bundleReact(dir), (e) => {
    assert.match(e.message, /^react-bundle: expected one copy of react in the bundle, found 2: /);
    assert.match(e.message, /(^|[ /])node_modules\/react\/index\.js(,|$)/, 'names the first copy');
    assert.match(e.message, /node_modules\/react-dom\/node_modules\/react\/index\.js/, 'names the second copy');
    return true;
  });
});

test('react-bundle.mjs: writes and deletes nothing itself (no fs import, esbuild with write: false)', () => {
  const src = read('scripts/react-bundle.mjs');
  assert.doesNotMatch(src, /['"](?:node:)?fs(?:\/promises)?['"]/, 'react-bundle.mjs imports fs');
  assert.match(src, /^\s*write: false,$/m, 'the esbuild call passes write: false');
});

// build_site.mjs empties its output directory, so these tests never point it at a real directory:
// each runs a copy of the script in a throw-away "checkout" in a temp dir (the script, project/,
// theme/ and package.json; node_modules is a symlink that is never an output directory), and every
// directory it is given lies inside that temp dir. If a guard is gone, only temp files are lost.
function throwaway(t, name = 'checkout') {
  const base = tempDir(t);
  const checkout = path.join(base, name);
  mkdirSync(path.join(checkout, 'scripts'), { recursive: true });
  for (const f of ['build_site.mjs', 'react-bundle.mjs']) cpSync(path.join(ROOT, 'scripts', f), path.join(checkout, 'scripts', f));
  for (const d of ['project', 'theme']) cpSync(path.join(ROOT, d), path.join(checkout, d), { recursive: true });
  cpSync(path.join(ROOT, 'package.json'), path.join(checkout, 'package.json'));
  symlinkSync(path.join(ROOT, 'node_modules'), path.join(checkout, 'node_modules'));
  writeFileSync(path.join(checkout, 'UNTRACKED.txt'), 'work that git does not have');
  writeFileSync(path.join(base, 'keep.txt'), 'x');
  const site = (...args) => spawnSync(process.execPath, [path.join(checkout, 'scripts/build_site.mjs'), ...args], { encoding: 'utf8', timeout: 120000, cwd: base });
  // Nothing of the checkout or its surroundings is gone.
  const intact = (message) => {
    for (const f of ['scripts/build_site.mjs', 'project/design-system.json', 'theme/logo-geometry.json', 'UNTRACKED.txt']) assert.ok(existsSync(path.join(checkout, f)), `${message}: ${f} is gone`);
    assert.ok(existsSync(path.join(base, 'keep.txt')), `${message}: keep.txt is gone`);
  };
  return { base, checkout, site, intact };
}
const refused = (r, message, pattern = /refusing to (?:empty|replace)/) => {
  assert.notEqual(r.status, 0, `${message}: exit status`);
  assert.match(r.stderr, pattern, message);
};

// ------------------------------------------------------------------ preview boilerplate and the cover marker (pklnx/design-system-legacy#29)

const previewSource = (name) => read(`project/components/${name}/preview.html`);

test('previews: the shared style, prelude and logo mounting live in the preview-* files only', () => {
  for (const name of previewDirs) {
    const src = previewSource(name);
    assert.doesNotMatch(src, /var P = window\.Pklnx/, `${name}: the P/h prelude is in preview-shared.js`);
    assert.doesNotMatch(src, /body\{margin:0/, `${name}: the body style is in preview-shared.css`);
    assert.doesNotMatch(src, /querySelectorAll\('\[data-logo\]'\)/, `${name}: the logo mounting is in preview-shared.js`);
    assert.match(src, /<link rel="stylesheet" href="\.\.\/preview-shared\.css">/, `${name}: links the shared style`);
    // A preview that uses P, h or a data-logo element needs the script.
    if (/\bP\.[A-Z]|\bh\(|data-logo=/.test(src)) assert.match(src, /<script src="\.\.\/preview-shared\.js"><\/script>/, `${name}: loads preview-shared.js`);
    // Every ../preview-* reference names a file that exists next to the component directories (claude.ai serves it from there, the site from its root).
    for (const [, f] of src.matchAll(/(?:href|src)="\.\.\/(preview-[^"]+)"/g)) assert.ok(sharedFiles.includes(f), `${name}: ${f} is not a shared preview file`);
  }
  // The DIN 5008 page of Invoice and Letterhead is built once.
  for (const name of ['Invoice', 'Letterhead']) {
    const src = previewSource(name);
    assert.match(src, /href="\.\.\/preview-din5008\.css"/, name);
    assert.match(src, /<script src="\.\.\/preview-din5008\.js"><\/script>/, name);
    assert.match(src, /data-din5008/, name);
    assert.doesNotMatch(src, /class="mk"|class="foot"|\.page\{/, `${name}: the DIN 5008 frame is in preview-din5008.*`);
  }
});

test('previews: no preview loads React itself (one React per page)', () => {
  for (const name of previewDirs) {
    const srcs = [...previewSource(name).matchAll(/<script\b[^>]*\bsrc="([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(srcs.filter((u) => /react/i.test(u)), [], `${name}/preview.html loads React`);
  }
  for (const f of sharedFiles.filter((f) => f.endsWith('.js'))) {
    assert.doesNotMatch(read(`project/components/${f}`), /(jsdelivr|unpkg|node_modules)[^'"\s]*react/i, `${f} loads React`);
  }
});

// The shared scripts run against a stand-in for the page: they must define P and h, mount every logo, and fill every DIN page.
function runInPage(file, { readyState = 'loading', logos = [], pages = [] } = {}) {
  const calls = { roots: [], created: [], listeners: [], inserted: [] };
  const React = { createElement: (type, props) => ({ type, props }) };
  const element = (attrs) => ({ getAttribute: (k) => attrs[k], hasAttribute: (k) => k in attrs });
  const document = {
    readyState,
    addEventListener: (ev, fn) => calls.listeners.push([ev, fn]),
    querySelectorAll: (sel) => (sel === '[data-logo]' ? logos.map(element).map((e, i) => Object.assign(e, { i })) : sel === '[data-din5008]'
      ? pages.map(() => ({ insertAdjacentHTML: (pos, html) => calls.inserted.push([pos, html]) })) : []),
  };
  const ReactDOM = { createRoot: (el) => ({ render: (node) => calls.roots.push([el.i, node]) }) };
  const Pklnx = { Logo: function Logo() {} };
  const sandbox = { React, ReactDOM, document, window: { Pklnx }, Pklnx };
  vm.runInNewContext(read(`project/components/${file}`), sandbox);
  return { calls, sandbox, Pklnx, React };
}

test('preview-shared.js: defines P and h and mounts every [data-logo] element as a Logo', () => {
  const logos = [{ 'data-logo': 'wordmark', 'data-h': '26' }, { 'data-logo': 'mark', 'data-h': '48', 'data-mono': '' }];
  const { calls, sandbox, Pklnx, React } = runInPage('preview-shared.js', { logos });
  assert.equal(sandbox.P, Pklnx);
  assert.equal(sandbox.h, React.createElement);
  assert.deepEqual(calls.roots, [], 'nothing is mounted before the page has been parsed');
  assert.equal(calls.listeners.length, 1);
  assert.equal(calls.listeners[0][0], 'DOMContentLoaded');
  calls.listeners[0][1]();
  assert.deepEqual(calls.roots.map(([i, n]) => [i, n.type === Pklnx.Logo, { ...n.props }]), [
    [0, true, { variant: 'wordmark', height: 26, mono: false }],
    [1, true, { variant: 'mark', height: 48, mono: true }],
  ]);
  // A script that is loaded after the parse mounts at once.
  assert.equal(runInPage('preview-shared.js', { readyState: 'complete', logos }).calls.roots.length, 2);
});

test('preview-din5008.js: puts the frame before and the footer after the content of every DIN page', () => {
  const { calls } = runInPage('preview-din5008.js', { pages: [1, 2] });
  assert.equal(calls.inserted.length, 4);
  for (const [pos, html] of [calls.inserted[0], calls.inserted[2]]) {
    assert.equal(pos, 'afterbegin');
    assert.equal((html.match(/class="mk"/g) || []).length, 3, 'three fold and punch marks');
    assert.match(html, /data-logo="wordmark" data-h="26"/);
  }
  for (const [pos, html] of [calls.inserted[1], calls.inserted[3]]) {
    assert.equal(pos, 'beforeend');
    assert.match(html, /^<div class="foot">[\s\S]*<\/div>$/);
    assert.equal((html.match(/class="lbl"/g) || []).length, 3, 'contact, bank, tax');
  }
});

// claude.ai finds the cover of a design system by the path components/Cover/preview.html. A README.md or a
// .d.ts beside it, or `Cover` in the bundle header, makes it an ordinary component and the system has no
// cover (artifact-type reference cover.md). So the folder stays bare, and the flag sits on that preview.
test('Cover: the flagged preview is components/Cover/preview.html and the folder stays bare for claude.ai', () => {
  assert.deepEqual(coverDirs, ['Cover'], 'the cover flag sits on components/Cover/preview.html and nowhere else');
  const dir = path.join(ROOT, 'project/components/Cover');
  assert.deepEqual(files(dir), ['preview.html'], 'components/Cover/ holds the preview only: no README.md, no .d.ts, nothing else');
  assert.ok(!existsSync(path.join(ROOT, 'project/components/Cover.d.ts')), 'no components/Cover.d.ts either');
  const header = /^\/\* @ds-bundle: (.*) \*\//.exec(read('project/components/bundle.js').split('\n')[0]);
  assert.ok(header, 'bundle.js starts with the @ds-bundle header');
  const listed = JSON.parse(header[1]).components.map((c) => c.name);
  assert.ok(listed.length > 0 && !listed.includes('Cover'), `the bundle header names Cover as a component: ${listed}`);
});

test('previews: every component but the cover has a README', () => {
  assert.ok(componentPages.length > 0 && !componentPages.includes('Cover'));
  for (const name of componentPages) assert.ok(existsSync(path.join(ROOT, 'project/components', name, 'README.md')), `${name}: README.md`);
});

// design-system #4, part 2: the components of the library (the names src/components.jsx imports from
// ui/, without I18nProvider, which draws nothing) each have a folder with a preview and a README; the
// preview's @dsCard group is one of build_site.mjs' groups; the preview draws on the foundation's ground
// and wraps its root in I18nProvider de-DE (A7: React Aria follows navigator.language, never `lang`). The
// three Carbon components whose names the library took are CarbonButton, CarbonTextField and CarbonIcon (A4).
const libraryNames = (/^import \{([^}]*)\} from '\.\.\/ui\/index\.js';/m.exec(read('src/components.jsx'))?.[1] ?? '').split(',').map((n) => n.trim()).filter(Boolean);
const groupOrder = JSON.parse((/^const groupOrder = (\[[^\]]*\]);/m.exec(read('scripts/build_site.mjs'))?.[1] ?? '[]').replace(/'/g, '"'));
// The parts of a component (its trigger and its items; the queue of the toast region) have no preview of their
// own: the preview of the component they belong to draws them.
const COMPONENT_PARTS = {
  DialogTrigger: 'Dialog', MenuTrigger: 'Menu', MenuItem: 'Menu', MenuSection: 'Menu', MenuSeparator: 'Menu', SelectItem: 'Select', Radio: 'RadioGroup',
  ListItem: 'List', ListSection: 'List', TabList: 'Tabs', Tab: 'Tabs', TabPanel: 'Tabs', NavigationSection: 'NavigationSidebar', NavigationLink: 'NavigationSidebar',
  Tag: 'TagGroup', SkeletonShape: 'Skeleton', createToastQueue: 'ToastRegion',
  TableHeader: 'Table', TableColumn: 'Table', TableBody: 'Table', TableRow: 'Table', TableCell: 'Table', TreeItem: 'Tree',
};

test('previews: every component of the library has a preview in a known group, on the foundation ground, wrapped in I18nProvider de-DE', () => {
  const library = libraryNames.filter((n) => n !== 'I18nProvider' && !Object.hasOwn(COMPONENT_PARTS, n));
  assert.deepEqual(library.toSorted(), ['AccountSwitcher', 'AppHeader', 'AppearanceSwitch', 'Avatar', 'Button', 'Card', 'Checkbox', 'DatePicker', 'Dialog', 'Icon', 'List', 'Menu', 'NavigationSidebar', 'Notification', 'Popover', 'ProgressBar', 'RadioGroup', 'SearchField', 'SegmentedControl', 'Select', 'Skeleton', 'Spinner', 'Switch', 'Table', 'Tabs', 'TagGroup', 'TextField', 'ToastRegion', 'Tree']);
  // The form controls of part 4 are in the group Forms, the navigation of part 5 in Navigation, the feedback of
  // part 6 in Feedback, the data of part 7 in Data.
  for (const n of ['TextField', 'SearchField', 'Select', 'Checkbox', 'RadioGroup', 'Switch']) assert.equal(/group="([^"]*)"/.exec(dsCard(n))?.[1], 'Forms', `${n}: group Forms`);
  for (const n of ['List', 'Tabs', 'NavigationSidebar', 'AccountSwitcher', 'Avatar', 'AppHeader']) assert.equal(/group="([^"]*)"/.exec(dsCard(n))?.[1], 'Navigation', `${n}: group Navigation`);
  for (const n of ['TagGroup', 'Notification', 'ToastRegion', 'ProgressBar', 'Spinner', 'Skeleton']) assert.equal(/group="([^"]*)"/.exec(dsCard(n))?.[1], 'Feedback', `${n}: group Feedback`);
  for (const n of ['Table', 'DatePicker', 'Tree']) assert.equal(/group="([^"]*)"/.exec(dsCard(n))?.[1], 'Data', `${n}: group Data`);
  for (const [part, owner] of Object.entries(COMPONENT_PARTS)) {
    assert.ok(libraryNames.includes(part), `${part} is on window.Pklnx`);
    assert.ok(!previewDirs.includes(part), `${part}: no preview of its own`);
    assert.match(previewSource(owner), new RegExp(`\\bP\\.${part}\\b`), `${part}: drawn by the ${owner} preview`);
  }
  assert.match(previewSource('Popover'), /\bP\.DialogTrigger\b/, 'the Popover preview opens it from a DialogTrigger');
  for (const g of ['Actions', 'Forms', 'Overlays', 'Navigation', 'Feedback', 'Data']) assert.ok(groupOrder.includes(g), `groupOrder has ${g}`);
  for (const name of library) {
    assert.ok(previewDirs.includes(name), `${name}: preview.html`);
    assert.ok(existsSync(path.join(ROOT, 'project/components', name, 'README.md')), `${name}: README.md`);
    const src = previewSource(name);
    assert.ok(groupOrder.includes(/group="([^"]*)"/.exec(dsCard(name))?.[1]), `${name}: its @dsCard group is in groupOrder`);
    assert.match(src, /<body class="pklnx">/, `${name}: drawn on the foundation ground (preview-shared.css)`);
    assert.match(src, /\.render\(h\(P\.I18nProvider, \{ locale: 'de-DE' \}, /, `${name}: the root is wrapped in I18nProvider de-DE`);
    assert.match(src, new RegExp(`\\bP\\.${name}\\b`), `${name}: the preview draws the component`);
    assert.doesNotMatch(src, /P\.Carbon/, `${name}: no Carbon component in a library preview`);
  }
  for (const [carbon, old] of [['CarbonButton', 'Button'], ['CarbonTextField', 'TextField'], ['CarbonIcon', 'Icon']]) {
    assert.ok(previewDirs.includes(carbon), `${carbon}: preview.html`);
    assert.match(previewSource(carbon), new RegExp(`\\bP\\.${carbon}\\b`), `${carbon}: the preview draws the Carbon component`);
    assert.doesNotMatch(previewSource(carbon), new RegExp(`\\bP\\.${old}\\b`), `${carbon}: not the library's ${old}`);
  }
  // Since part 4 the TextField folder is the library's (checked above with the others), not the Carbon one.
  assert.match(previewSource('TextField'), /\bP\.TextField\b/);
  // The Icon preview shows exactly the icons of the list.
  const shown = JSON.parse((/^var names = (\[[^\]]*\]);$/m.exec(previewSource('Icon'))?.[1] ?? '[]').replace(/'/g, '"'));
  assert.deepEqual(shown, JSON.parse(read('src/ui/icons.list.json')), 'Icon preview: the names of src/ui/icons.list.json');
  assert.match(read('project/components/preview-shared.css'), /body\.pklnx\{background:var\(--pklnx-ground\);color:var\(--pklnx-text\);font-family:var\(--pklnx-font-sans\)\}/);
});

test('bundle.js: the header names every name on window.Pklnx and the licences of React Aria and Lucide; the library renders from it', () => {
  const text = read('project/components/bundle.js');
  const [first, second] = text.split('\n');
  const listed = JSON.parse(/^\/\* @ds-bundle: (.*) \*\/$/.exec(first)[1]).components.map((c) => c.name);
  for (const n of [...libraryNames, 'CarbonButton', 'CarbonTextField', 'CarbonIcon', 'Logo']) assert.ok(listed.includes(n), `header: ${n}`);
  assert.match(second, /Carbon React \(c\) IBM Corp\., Apache-2\.0\./);
  assert.match(second, /React Aria Components \(c\) Adobe, Apache-2\.0\./);
  assert.match(second, /Lucide icons \(c\) Lucide Icons and Contributors, ISC; the Feather-derived ones \(c\) Cole Bemis, MIT\./);
  // Run the bundle as claude.ai does (window.React) and render the library's components with react-dom/server.
  const req = nodeModule.createRequire(import.meta.url);
  const React = req('react');
  const { renderToStaticMarkup } = req('react-dom/server');
  const context = { console, React, ReactDOM: req('react-dom') };
  context.window = context;
  vm.runInNewContext(text, context);
  const P = context.Pklnx;
  assert.deepEqual(Object.keys(P).sort(), listed.toSorted());
  const html = renderToStaticMarkup(React.createElement(P.I18nProvider, { locale: 'de-DE' }, React.createElement(P.Button, { variant: 'primary', icon: React.createElement(P.Icon, { name: 'plus' }) }, 'Neu'), React.createElement(P.AppearanceSwitch, { applyToDocument: false })));
  assert.match(html, /<button class="pklnx-button pklnx-button--primary pklnx-button--m"/);
  assert.match(html, /aria-label="Darstellung" role="radiogroup"/);
  assert.match(html, /<span class="pklnx-segment__label">Dunkel<\/span>/);
  assert.match(renderToStaticMarkup(React.createElement(P.CarbonButton, { kind: 'primary' }, 'Alt')), /cds--btn--primary/, 'CarbonButton is the Carbon button');
});

// The site build finds the banner by its flag, never by its name: the flag moved to another preview moves
// the banner there. This is the build's behaviour only; the committed state is held to claude.ai's rule by
// the Cover test above.
function withCard(t, edits) {
  const env = throwaway(t);
  for (const [name, from, to] of edits) {
    const file = path.join(env.checkout, 'project/components', name, 'preview.html');
    const src = readFileSync(file, 'utf8');
    assert.ok(src.includes(from), `${name}: ${from}`);
    writeFileSync(file, src.replace(from, to));
  }
  return env;
}

test('build_site.mjs: the site banner is the preview with the cover flag, whatever its name', (t) => {
  const { base, site } = withCard(t, [['Cover', 'height=288 cover -->', 'height=288 -->'], ['Button', 'height=300 ', 'height=300 cover ']]);
  const out = path.join(base, 'out');
  const r = site(out);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(path.join(out, 'preview/Button.html')) && !existsSync(path.join(out, 'components/Button.html')), 'Button is the banner: a preview, no page');
  assert.ok(existsSync(path.join(out, 'components/Cover.html')), 'Cover is an ordinary component now: it has a page');
  assert.match(readFileSync(path.join(out, 'index.html'), 'utf8'), /<iframe class="frame cover" src="preview\/Button\.html" title="Button"/);
});

test('build_site.mjs: no banner or two banners stop the build and leave the previous site alone', (t) => {
  for (const [label, edits, found] of [
    ['none', [['Cover', ' cover -->', ' -->']], 'found 0'],
    ['two', [['Button', 'height=300 ', 'height=300 cover ']], 'found 2: Button, Cover'],
  ]) {
    const { base, site } = withCard(t, edits);
    const out = path.join(base, `out-${label}`);
    // Something that looks like a previous site build, which the failing run must not empty.
    mkdirSync(out);
    writeFileSync(path.join(out, 'index.html'), 'previous');
    writeFileSync(path.join(out, '.nojekyll'), '');
    const r = site(out);
    refused(r, label, /exactly one preview must carry the "cover" flag/);
    assert.ok(r.stderr.includes(found), `${label}: ${r.stderr}`);
    assert.equal(readFileSync(path.join(out, 'index.html'), 'utf8'), 'previous', `${label}: the previous site is still there`);
  }
});

test('build_site.mjs: a failed React bundle stops the build and leaves the previous site alone', (t) => {
  const { base, checkout, site, intact } = throwaway(t);
  // The checkout's node_modules becomes a directory with the real marked and esbuild and two copies of react.
  const nm = path.join(checkout, 'node_modules');
  unlinkSync(nm); // the symbolic link only, never its target
  mkdirSync(nm);
  for (const dep of ['marked', 'esbuild']) symlinkSync(path.join(ROOT, 'node_modules', dep), path.join(nm, dep));
  twoReacts(checkout);
  const out = path.join(base, 'out');
  mkdirSync(out);
  writeFileSync(path.join(out, 'index.html'), 'previous');
  writeFileSync(path.join(out, '.nojekyll'), '');
  const r = site(out);
  refused(r, 'two copies of react', /build_site: react-bundle: expected one copy of react in the bundle, found 2/);
  assert.equal(readFileSync(path.join(out, 'index.html'), 'utf8'), 'previous', 'the previous site is still there');
  assert.deepEqual(readdirSync(out).sort(), ['.nojekyll', 'index.html'], 'nothing was written');
  intact('two copies of react');
});

test('build_site.mjs: the default output is site/ in the checkout, and a second run replaces it', (t) => {
  const { checkout, site, intact } = throwaway(t);
  assert.equal(site().status, 0);
  assert.ok(existsSync(path.join(checkout, 'site/index.html')) && existsSync(path.join(checkout, 'site/.nojekyll')));
  writeFileSync(path.join(checkout, 'site/stale.txt'), 'left over from an earlier build');
  const again = site();
  assert.equal(again.status, 0, again.stderr);
  assert.ok(!existsSync(path.join(checkout, 'site/stale.txt')), 'the previous site build is emptied first');
  assert.ok(existsSync(path.join(checkout, 'site/index.html')));
  intact('default');
});

test('build_site.mjs: builds into a missing, an empty and a previous-build directory outside the checkout', (t) => {
  const { base, site, intact } = throwaway(t);
  const missing = path.join(base, 'new', 'deeper', 'out');
  const empty = path.join(base, 'empty');
  mkdirSync(empty);
  const previous = path.join(base, 'previous');
  for (const dir of [missing, empty, previous]) {
    const r = site(dir);
    assert.equal(r.status, 0, `${dir}: ${r.stderr}`);
    assert.ok(existsSync(path.join(dir, 'index.html')) && existsSync(path.join(dir, '.nojekyll')), dir);
  }
  writeFileSync(path.join(previous, 'stale.txt'), 'left over');
  assert.equal(site(previous).status, 0);
  assert.ok(!existsSync(path.join(previous, 'stale.txt')));
  intact('outside');
});

test('build_site.mjs: refuses the checkout and the directories above it', (t) => {
  const { base, checkout, site, intact } = throwaway(t);
  for (const dir of [checkout, `${checkout}/`, `${checkout}/scripts/..`, base, path.dirname(base), '/']) {
    refused(site(dir), dir, /is or contains the checkout/);
    intact(dir);
  }
});

test('build_site.mjs: refuses any other directory inside the checkout', (t) => {
  const { checkout, site, intact } = throwaway(t);
  for (const sub of ['scripts', 'project', 'project/assets', 'theme', 'site/nested']) {
    refused(site(path.join(checkout, sub)), sub, /inside the checkout other than site\//);
    intact(sub);
  }
  assert.ok(!existsSync(path.join(checkout, 'site')), 'nothing was built');
});

test('build_site.mjs: refuses a symbolic link to the checkout, or to a directory above or inside it', (t) => {
  const { base, checkout, site, intact } = throwaway(t);
  symlinkSync(checkout, path.join(base, 'link-to-checkout'));
  symlinkSync(base, path.join(base, 'link-to-base'));
  symlinkSync(path.join(checkout, 'scripts'), path.join(base, 'link-to-scripts'));
  for (const dir of [
    path.join(base, 'link-to-checkout'),
    path.join(base, 'link-to-base', 'checkout'),
    path.join(base, 'link-to-base'),
    path.join(base, 'link-to-scripts'),
    path.join(base, 'link-to-checkout', 'scripts'),
    path.join(base, 'link-to-checkout', 'not-yet', 'there'), // a missing tail below a link into the checkout
  ]) {
    refused(site(dir), dir);
    intact(dir);
  }
  // Run through a link with --preserve-symlinks-main, the script's own location is the link: the checkout is still found.
  const viaLink = spawnSync(process.execPath, ['--preserve-symlinks-main', path.join(base, 'link-to-checkout/scripts/build_site.mjs'), checkout], { encoding: 'utf8', timeout: 120000, cwd: base });
  refused(viaLink, 'script run through a link', /is or contains the checkout/);
  intact('script run through a link');
  // A link whose target does not exist cannot be checked.
  symlinkSync(path.join(checkout, 'not-there'), path.join(base, 'dangling'));
  refused(site(path.join(base, 'dangling')), 'dangling', /dangling symbolic link/);
  assert.ok(!existsSync(path.join(checkout, 'not-there')));
  intact('links');
});

test('build_site.mjs: refuses a non-empty directory that is not a previous site build, and a file', (t) => {
  const { base, checkout, site, intact } = throwaway(t);
  const unrelated = path.join(base, 'unrelated');
  mkdirSync(unrelated);
  writeFileSync(path.join(unrelated, 'notes.txt'), 'untracked');
  const halfBuilt = path.join(base, 'half-built');
  mkdirSync(halfBuilt);
  writeFileSync(path.join(halfBuilt, 'index.html'), '<html></html>'); // no .nojekyll
  writeFileSync(path.join(halfBuilt, 'notes.txt'), 'untracked');
  const onlyMarker = path.join(base, 'only-marker');
  mkdirSync(onlyMarker);
  writeFileSync(path.join(onlyMarker, '.nojekyll'), ''); // no index.html
  writeFileSync(path.join(onlyMarker, 'notes.txt'), 'untracked');
  for (const dir of [unrelated, halfBuilt, onlyMarker]) {
    refused(site(dir), dir, /does not look like a previous site build/);
    assert.equal(readFileSync(path.join(dir, 'notes.txt'), 'utf8'), 'untracked', `${dir}: untouched`);
    assert.ok(!existsSync(path.join(dir, 'assets.html')), `${dir}: nothing was built`);
  }
  refused(site(path.join(base, 'keep.txt')), 'a file', /refusing to replace .*keep\.txt, which is not a directory/);
  intact('unrelated');
  // The site directory of the checkout is protected the same way.
  mkdirSync(path.join(checkout, 'site'));
  writeFileSync(path.join(checkout, 'site/mine.txt'), 'untracked');
  refused(site(), 'site/ with other files', /does not look like a previous site build/);
  assert.ok(existsSync(path.join(checkout, 'site/mine.txt')));
});

test('build_site.mjs: a name that starts with two dots is a name, not a parent', (t) => {
  // ROOT is <base>/..repo: relative(<base>, ROOT) is '..repo', which a bare startsWith('..') takes for "outside".
  const { base, checkout, site, intact } = throwaway(t, '..repo');
  refused(site(base), 'the parent of ..repo', /is or contains the checkout/);
  intact('parent');
  // A sibling called '..site' is outside the checkout and fine.
  const sibling = path.join(base, '..site');
  const r = site(sibling);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(path.join(sibling, 'index.html')));
  // A directory called '..x' inside the checkout is still inside it.
  refused(site(path.join(checkout, '..x')), 'inside', /inside the checkout other than site\//);
  intact('dotdot names');
});

// ------------------------------------------------------------------ the icon SVGs

// The icon list: CarbonIconName in the declarations (components-types.test.mjs ties it to ICONS in components.jsx).
const iconNames = [...(/^export type CarbonIconName = ([^;]*);/m.exec(read('project/components/index.d.ts'))?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();

test('build_icons.mjs: writes exactly one well-formed SVG per icon name', (t) => {
  const out = tempDir(t);
  const r = runScript('build_icons.mjs', [out]);
  // The star is no icon since pklnx/design-system-legacy#91: 14 Carbon icons.
  assert.ok(!iconNames.includes('star'));
  assert.equal(iconNames.length, 14);
  assert.deepEqual(files(out), iconNames.map((n) => `${n}.svg`));
  assert.match(r.stdout, new RegExp(`icons ${iconNames.length}\\b`));
  for (const name of iconNames) {
    const svg = readFileSync(path.join(out, `${name}.svg`), 'utf8');
    assert.match(svg, /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, name);
    assert.match(svg, /<\/svg>\n$/, name);
    assert.match(svg, /\bviewBox="0 0 (?:24|32) (?:24|32)"/, name);
    assert.ok(/<path\b/.test(svg), `${name}: no path`);
    assert.doesNotMatch(svg, /currentColor|aria-hidden/, `${name}: build_icons.mjs replaces currentColor by a fixed color and drops aria-hidden`);
    const png = new Resvg(svg).render(); // throws on malformed SVG
    assert.ok(png.width > 0 && png.height > 0, name);
  }
});

test('the committed icon SVGs are what build_icons.mjs writes', (t) => {
  const out = tempDir(t);
  runScript('build_icons.mjs', [out]);
  const committed = path.join(ROOT, 'project/assets/Icons');
  assert.deepEqual(files(committed).filter((f) => f !== 'README.md'), files(out));
  for (const f of files(out)) assert.equal(read(`project/assets/Icons/${f}`), readFileSync(path.join(out, f), 'utf8'), `${f} is stale: run npm run build:all`);
});

// ------------------------------------------------------------------ token-notes.mjs

const colorTokens = json('project/tokens.json').color.tokens.map((x) => x.name);

test('token-notes: every exact note names a token and reads as one sentence', () => {
  assert.ok(Object.keys(exact).length > 0 && prefix.length > 0, 'the note lists must not be empty by accident');
  for (const [name, note] of Object.entries(exact)) {
    assert.ok(colorTokens.includes(name), `${name}: not a color token of project/tokens.json`);
    assert.match(note, /^[A-Z`].*[.)`]$/, `${name}: a note starts with a capital letter and ends with a full stop`);
  }
});

test('token-notes: a longer prefix is never shadowed by an earlier, shorter one', () => {
  prefix.forEach(([p, note], i) => {
    assert.match(note, /\.$/, p);
    for (const [earlier] of prefix.slice(0, i)) assert.ok(!p.startsWith(earlier), `'${p}' is never reached: '${earlier}' comes first`);
  });
});

test('token-notes: noteFor resolves exact names before prefixes and has a fallback', () => {
  assert.equal(noteFor('background'), exact.background);
  assert.equal(noteFor('layer-hover-02'), prefix.find(([p]) => p === 'layer-hover-')[1]);
  assert.match(noteFor('no-such-token'), /^Carbon token/);
  for (const name of colorTokens) assert.ok(noteFor(name).length > 0, name);
  // The notes are what the colors page shows: every token's usage starts with its note (build.mjs may append a contrast remark).
  for (const t of json('project/tokens.json').color.tokens) assert.ok(t.usage.startsWith(noteFor(t.name)), `${t.name}: project/tokens.json is stale`);
});

// ------------------------------------------------------------------ pklnx wordmark and pattern

const geo = json('theme/logo-geometry.json');
const brandJson = json('theme/brand.json');
const brand = Object.fromEntries(['light', 'dark'].map((t) => [t, Object.fromEntries(Object.entries(brandJson.logo[t]).map(([k, v]) => [k, logoColour(brandJson, v)]))]));
const tokens = json('theme/tokens.json');
const assetFile = (group, name) => path.join(ROOT, 'project/assets', group, name);

test('the committed wordmark, mark and lockup SVGs carry the geometry and the colors of the build inputs', () => {
  const colors = { dark: [brand.dark.ink, brand.dark.star], light: [brand.light.ink, brand.light.star], black: ['#000000', '#000000'], white: ['#ffffff', '#ffffff'] };
  for (const [variant, [ink, star]] of Object.entries(colors)) {
    const svg = readFileSync(assetFile('Logos', `pklnx-wordmark-${variant}.svg`), 'utf8');
    assert.ok(svg.includes(`viewBox="${geo.word.viewBox}"`), `${variant}: viewBox`);
    assert.ok(svg.includes(`<path fill="${ink}" d="${geo.word.text}"/>`), `${variant}: text path or ink`);
    assert.ok(svg.includes(`<path fill="${star}" d="${geo.word.star}"/>`), `${variant}: star path or color`);
    assert.doesNotMatch(svg, /bracket/, `${variant}: no bracket`);
    new Resvg(svg).render();
    const plates = geo.mark.plates.map((d) => `<path fill="${star}" d="${d}"/>`).join('');
    const mark = readFileSync(assetFile('Logos', `pklnx-mark-${variant}.svg`), 'utf8');
    assert.ok(mark.includes(plates), `${variant}: mark`);
    const lockup = readFileSync(assetFile('Logos', `pklnx-lockup-${variant}.svg`), 'utf8');
    assert.ok(lockup.includes(`<g transform="${geo.lockup.transform}">${plates}</g><path fill="${ink}" d="${geo.word.text}"/><path fill="${star}" d="${geo.word.star}"/>`), `${variant}: lockup`);
    new Resvg(lockup).render();
  }
});

test('the committed pattern SVGs use the ground, line and star colors of theme/tokens.json', () => {
  for (const [theme, file] of [['dark', 'pattern-dark.svg'], ['light', 'pattern-light.svg']]) {
    const svg = readFileSync(assetFile('Patterns', file), 'utf8');
    assert.match(svg, /^<svg [^>]*viewBox="0 0 96 96"/, file);
    assert.ok(svg.includes(`<rect width="96" height="96" fill="${tokens[theme].background}"/>`), `${file}: ground`);
    assert.ok(svg.includes(`fill="${tokens[theme]['border-subtle-00']}"`), `${file}: line color`);
    assert.ok(svg.includes(`fill="${tokens[theme].star}"`), `${file}: star color`);
    new Resvg(svg).render();
  }
});

// The dot grid of the social images (pklnx/design-system-legacy#30) is one <pattern> fill, not one <rect> per dot.
// The layer is rendered on its own: a dot (2 x 2 px) lies on every multiple of 40 inside the image,
// none on the edge, and no other pixel changes.
test('the social SVGs draw the dot grid as one pattern fill with a dot on every multiple of 40 inside the image', () => {
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const ground = hex(tokens.dark.background);
  const dot = hex(tokens.dark['border-subtle-00']);
  for (const name of ['pklnx-og-image', 'pklnx-banner', 'dokumentum-social']) {
    const svg = readFileSync(assetFile('Social', `${name}.svg`), 'utf8');
    const [, w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
    // The product lockups' flat marks have masks (pklnx/design-system-legacy#91), whose white grounds are rects, not dots: count without them.
    const rest = svg.replace(/<mask\b[\s\S]*?<\/mask>/g, '');
    assert.equal(rest.match(/<rect /g).length, 3, `${name}: ground, pattern dot and the fill rect, no rect per dot`);
    const layer = /<defs><pattern id="dots"[^>]*>.*?<\/pattern><\/defs><rect [^>]*fill="url\(#dots\)"\/>/.exec(svg)?.[0];
    assert.ok(layer, `${name}: dot grid as pattern`);
    const img = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${tokens.dark.background}"/>${layer}</svg>`).render();
    const px = img.pixels; // a getter that copies the buffer
    const at = (x, y) => Array.from(px.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 3));
    let n = 0, painted = 0;
    for (let i = 0; i < img.width * img.height; i++) if (!ground.every((v, k) => v === px[i * 4 + k])) painted++;
    for (let x = 40; x < w; x += 40) {
      for (let y = 40; y < h; y += 40) {
        n++;
        for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) assert.deepEqual(at(x + dx, y + dy), dot, `${name}: dot at ${x},${y}`);
      }
    }
    assert.equal(painted, 4 * n, `${name}: only the ${n} dots are painted`);
    assert.deepEqual(at(0, 0), ground, `${name}: no dot on the edge`);
    assert.deepEqual(at(w - 1, h - 1), ground, `${name}: no dot on the far edge`);
  }
});

test('the wordmark and pattern SVGs are indexed, and the Pattern and Logo components document them', () => {
  for (const [group, name] of [['Logos', 'pklnx-wordmark-dark.svg'], ['Logos', 'pklnx-wordmark-light.svg'], ['Patterns', 'pattern-dark.svg'], ['Patterns', 'pattern-light.svg']]) {
    assert.ok(index.assetGroups[group].files[name], `${group}/${name} is not in project/design-system.json`);
    assert.ok(existsSync(assetFile(group, name)), `${group}/${name}`);
  }
  assert.match(read('project/components/Pattern/README.md'), /pattern-dark\.svg/);
  assert.match(read('project/assets/Logos/README.md'), /pklnx-wordmark-dark\.svg/);
});
