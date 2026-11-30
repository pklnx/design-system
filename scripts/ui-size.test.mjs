// What the component library costs a consumer (pklnx/design-system-legacy#92, plan "Consumer cost" and "Tests",
// bundle size): each export bundled alone, `import { X } from './ui/index.js'`, with esbuild as a
// consumer's production build does (minified, React external, NODE_ENV=production, all of React Aria's
// locales, as an app without React Aria's locale plugin gets them), against a budget; the whole library
// and ui/pklnx-ui.css too. The budgets are the size measured when the export was added plus 10 %,
// rounded up to 1 kB; a part that changes a component sets them anew and says so in its PR.
// Side effects: importing ui/index.js into a fresh jsdom writes no global and changes no DOM, the
// promise that package.json `sideEffects` (only CSS) makes and that lets bundlers drop unused modules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import * as esbuild from 'esbuild';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// Budgets in bytes, minified: the size measured when the export was added plus 10 %, rounded up to 1 kB
// (1000 B). Part 2 of #4 measured: Button 41 376, Card 782, SegmentedControl 47 716, AppearanceSwitch
// 54 076 (54 111 in part 3, which added the close string to strings.js), Icon 14 380, setColorScheme 347,
// useColorScheme 792, I18nProvider 2 537; a named icon at most 5 056 (ReceiptIcon; SearchIcon 4 589).
// Part 3 measured: Popover 70 605, DialogTrigger 107 028, Dialog 100 680 (dialog and sheet, with its
// close Button), MenuTrigger 162 868, Menu 153 352, MenuItem 153 356, MenuSection 153 359, MenuSeparator
// 153 361 (each pulls in React Aria's menu module), the whole library 211 208 (part 2: 75 393). The named
// icons and SvgIcon carry Lucide's licence as a legal comment (about 3.6 kB), which minifiers keep.
// Issue 124 marked the forwardRef components /* @__PURE__ */ and measured every export again: unchanged
// except DialogTrigger 17 130 (was 107 028: no Dialog, Button and XIcon any more), MenuTrigger 48 592
// (162 868), Menu 122 538, MenuItem 60 912, MenuSection 26 410, MenuSeparator 12 205 (each 153 3xx: now only
// what the export draws). Unchanged: Button 41 376, Card 782, SegmentedControl 47 716, AppearanceSwitch
// 54 111, Icon 14 380, Popover 70 605, Dialog 100 680, setColorScheme 347, useColorScheme 792, I18nProvider
// 2 537, the whole library 211 208, a named icon at most 5 056. (The CSS budget: CSS_BUDGET below.)
// Issue 123 (auto keeps its presentation while open): Dialog 100 898, DialogTrigger 17 162, the whole
// library 211 422; the budgets hold.
// Part 4 measured: TextField 35 448, SearchField 61 999, Select 180 308 (React Aria's select, list box and
// popover), SelectItem 56 970, Checkbox 51 774, RadioGroup 32 403, Radio 41 227, Switch 45 202, the whole
// library 275 823 (budget 233 000 -> 304 000); every other export unchanged.
// Part 5 measured: List 124 292, ListSection 19 026, ListItem 95 462 (React Aria's grid list), Tabs 46 528,
// TabList 48 365, Tab 49 007, TabPanel 30 640, NavigationSidebar 87 053 (with its drawer on React Aria's Modal,
// a Button and two icons), NavigationSection 1 183, NavigationLink 35 116, AccountSwitcher 169 208 (with the
// Menu of part 3), Avatar 1 039, AppHeader 1 081, the whole library 328 636 (budget 304 000 -> 362 000). The
// strings of part 5 in strings.js: AppearanceSwitch 54 330, Dialog 101 117, within their budgets; every
// other export unchanged.
// Part 6 measured: TagGroup 116 430, Tag 85 786 (React Aria's tag group), Notification 49 246 (with a Button and
// the four status icons), ToastRegion 71 691 (React Aria's toast region, a Button and the status icons),
// createToastQueue 3 779, ProgressBar 13 670, Spinner 13 288, Skeleton 3 928, SkeletonShape 1 236, the whole
// library 367 348 (budget 362 000 -> 405 000). The strings of part 6 in strings.js: AppearanceSwitch 54 500,
// Dialog 101 287, NavigationSidebar 87 223, AccountSwitcher 169 378, within their budgets; every other export
// unchanged.
// Part 7 measured: Table 167 561 (React Aria's table), TableHeader 112 416 and TableRow 136 215 (each with the
// library Checkbox), TableColumn 94 667, TableBody 23 880, TableCell 63 151, DatePicker 259 918 (React Aria's date
// field, calendar and popover, and @internationalized/date), Tree 152 810, TreeItem 106 141, the whole library
// 609 623 (budget 405 000 -> 671 000). The string of part 7 in strings.js: AppearanceSwitch 54 553, Dialog 101 340,
// NavigationSidebar 87 276, AccountSwitcher 169 431, Notification 49 299, ToastRegion 71 744, Spinner 13 341,
// Skeleton 3 981, within their budgets. Measured on main after the part 6 fix round and the dependency updates,
// each within its budget: Tag 85 809, Icon 14 379, MenuItem 60 911, SearchField 61 998, Select
// 180 307, SelectItem 56 969, Checkbox 51 773, a named icon at most 5 055 (ReceiptIcon); every other export
// unchanged. Part 7 fix round (the string „Auswahl“ / „Selection“ in strings.js, the hidden name in TableHeader):
// TableHeader 113 256, TableBody 23 922, AppearanceSwitch 54 595, Dialog 101 382, NavigationSidebar 87 318,
// AccountSwitcher 169 473, Notification 49 341, ToastRegion 71 786, Spinner 13 383, Skeleton 4 023, the whole
// library 609 742, each within its budget; every other export unchanged.
const BUDGETS = {
  Button: 46000,
  Card: 1000,
  SegmentedControl: 53000,
  AppearanceSwitch: 60000,
  Icon: 16000,
  Popover: 78000,
  DialogTrigger: 19000,
  Dialog: 111000,
  MenuTrigger: 54000,
  Menu: 135000,
  MenuItem: 68000,
  MenuSection: 30000,
  MenuSeparator: 14000,
  setColorScheme: 1000,
  useColorScheme: 1000,
  I18nProvider: 3000,
  TextField: 39000,
  SearchField: 69000,
  Select: 199000,
  SelectItem: 63000,
  Checkbox: 57000,
  RadioGroup: 36000,
  Radio: 46000,
  Switch: 50000,
  List: 137000,
  ListSection: 21000,
  ListItem: 106000,
  Tabs: 52000,
  TabList: 54000,
  Tab: 54000,
  TabPanel: 34000,
  NavigationSidebar: 96000,
  NavigationSection: 2000,
  NavigationLink: 39000,
  AccountSwitcher: 187000,
  Avatar: 2000,
  AppHeader: 2000,
  TagGroup: 129000,
  Tag: 95000,
  Notification: 55000,
  ToastRegion: 79000,
  createToastQueue: 5000,
  ProgressBar: 16000,
  Spinner: 15000,
  Skeleton: 5000,
  SkeletonShape: 2000,
  Table: 185000,
  TableHeader: 124000,
  TableColumn: 105000,
  TableBody: 27000,
  TableRow: 150000,
  TableCell: 70000,
  DatePicker: 286000,
  Tree: 169000,
  TreeItem: 117000,
  '*': 671000,
};
// Each <Name>Icon alone.
const NAMED_ICON_BUDGET = 6000;

// ui/pklnx-ui.css, measured by cssSize: minified with esbuild (what a consumer's build ships; comments,
// the header and formatting do not count). The budget is the size measured plus 10 %, rounded up to 1 kB
// (1000 B), as for the exports. Revision (#14) measured: 23 596 (as shipped 26 998, gzip of the minified
// file 2 996). Each part of #4 measures again, sets CSS_BUDGET to the measured size + 10 % rounded up and
// records "Part N measured: …" here, with old -> new in its PR body; any other PR that passes the budget
// raises it only with the measured size and the reason in its PR body.
// CSS_CAP is the overall cap (one render-blocking file every page loads whole; above it, per-component
// CSS files would be cheaper). It changes only by a plan revision with a plan review, never by a part's
// PR. When the measured size + 10 % would pass CSS_CAP but the measured size is still under it, the part
// sets CSS_BUDGET = CSS_CAP and says so in its PR body; when the measured size passes CSS_CAP, the part
// stops and asks for a plan revision.
// Part 5 measured: 37 359 (as shipped 42 620, gzip of the minified file 4 289); budget 26 000 -> 42 000.
// Part 6 measured: 45 988 (as shipped 52 614, gzip of the minified file 5 316); budget 42 000 -> 51 000.
// Part 6 fix round (the toast region's focus ring) measured: 46 041 (as shipped 52 668, gzip of the minified
// file 5 327); the budget stays 51 000 (46 041 + 10 % = 50 646, rounded up).
// Part 7 measured: 57 727 (as shipped 65 964, gzip of the minified file 6 272); budget 51 000 -> 64 000
// (57 727 + 10 % = 63 500, rounded up). Part 7 fix round (the visually hidden name of the selection column)
// measured: 57 883 (as shipped 66 160, gzip of the minified file 6 280); the budget stays 64 000 (57 883 + 10 %
// = 63 672, rounded up).
export const CSS_BUDGET = 64000;
export const CSS_CAP = 80000;
export const cssSize = (css) => Buffer.byteLength(esbuild.transformSync(css, { loader: 'css', minify: true }).code);
export const cssOverBudget = (css, budget = CSS_BUDGET) => cssSize(css) > budget;

async function bundleSize(name, root = ROOT) {
  const contents = name === '*' ? "export * from './ui/index.js';" : `export { ${name} } from './ui/index.js';`;
  const r = await esbuild.build({
    stdin: { contents, resolveDir: root, sourcefile: 'consumer.js', loader: 'js' }, absWorkingDir: root,
    bundle: true, minify: true, format: 'esm', platform: 'browser', target: 'es2022', write: false, logLevel: 'silent',
    external: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/client'], define: { 'process.env.NODE_ENV': '"production"' },
  });
  return r.outputFiles[0].contents.length;
}

test('ui-size: every export of ui/index.js has a budget, and each one bundled alone stays within it', async (t) => {
  const exports = Object.keys(await import('../ui/index.js'));
  const icons = exports.filter((n) => /Icon$/.test(n) && n !== 'Icon');
  assert.equal(icons.length, 61, 'the named icons');
  assert.deepEqual(exports.filter((n) => !icons.includes(n)).sort(), Object.keys(BUDGETS).filter((n) => n !== '*').sort());
  const sizes = {};
  for (const name of [...Object.keys(BUDGETS), ...icons]) sizes[name] = await bundleSize(name);
  t.diagnostic(`sizes: ${JSON.stringify(sizes)}`);
  for (const [name, budget] of Object.entries(BUDGETS)) assert.ok(sizes[name] <= budget, `${name}: ${sizes[name]} B > budget ${budget} B`);
  for (const n of icons) assert.ok(sizes[n] <= NAMED_ICON_BUDGET, `${n}: ${sizes[n]} B > the named-icon budget ${NAMED_ICON_BUDGET} B`);
  // Tree-shaking works: a named icon costs a small fraction of Icon by name, and Card and setColorScheme pull in no React Aria.
  assert.ok(sizes.SearchIcon * 3 < sizes.Icon, 'a named icon tree-shakes the other 60');
  assert.ok(sizes.Card < 3000 && sizes.setColorScheme < 1000, 'Card and setColorScheme pull in no React Aria');
});

// Tree-shaking (issue 124): each export of ui/index.js, bundled alone straight from its module with React
// and React Aria external (only the library's own code is in the bundle) and not minified (the names stay),
// keeps no other export of the library unless USES says the export draws it. A component made by a call
// (forwardRef, memo) stays in every bundle that imports anything from its module, unless the call carries
// /* @__PURE__ */. Each bundle must hold the export itself, so the check is known to see declarations.
const USES = {
  AppearanceSwitch: ['SegmentedControl', 'MonitorIcon', 'SunIcon', 'MoonIcon', 'setColorScheme', 'useColorScheme'],
  Dialog: ['Button', 'XIcon'],
  MenuItem: ['CheckIcon'],
  SearchField: ['SearchIcon', 'XIcon'],
  Select: ['ChevronDownIcon'],
  SelectItem: ['CheckIcon'],
  Checkbox: ['CheckIcon', 'MinusIcon'],
  ListItem: ['ChevronRightIcon'],
  NavigationSidebar: ['Button', 'PanelLeftIcon', 'XIcon'],
  AccountSwitcher: ['MenuTrigger', 'Menu', 'MenuItem', 'MenuSection', 'MenuSeparator', 'CheckIcon', 'ChevronDownIcon', 'PlusIcon', 'UsersIcon'],
  Tag: ['XIcon'],
  Notification: ['Button', 'XIcon', 'InfoIcon', 'CircleCheckIcon', 'TriangleAlertIcon', 'CircleAlertIcon'],
  ToastRegion: ['Button', 'XIcon', 'InfoIcon', 'CircleCheckIcon', 'TriangleAlertIcon', 'CircleAlertIcon'],
  TableHeader: ['Checkbox', 'CheckIcon', 'MinusIcon'],
  TableColumn: ['ChevronDownIcon', 'ChevronUpIcon'],
  TableRow: ['Checkbox', 'CheckIcon', 'MinusIcon'],
  DatePicker: ['CalendarIcon', 'ChevronLeftIcon', 'ChevronRightIcon'],
  TreeItem: ['ChevronRightIcon'],
};
const declared = (code, name) => new RegExp(`^(?:var|let|const|function|class)\\s+${name}\\d*\\b`, 'm').test(code);

// The exports of ui/index.js by module: { './Menu.js': ['Menu', ...] }, read from its imports and
// `export *` lines (esbuild writes `import { A, B } from "./X.js"` and one `export { ... }` list); every
// export of ui/index.js but React Aria's re-exports must be found.
async function exportsByModule() {
  const index = readFileSync(path.join(ROOT, 'ui/index.js'), 'utf8');
  const byModule = {};
  const add = (module, names) => { byModule[module] = [...(byModule[module] ?? []), ...names]; };
  for (const m of index.matchAll(/^import\s*\{([^}]*)\}\s*from\s*["'](\.\/[^"']+)["'];/gm)) {
    const names = m[1].split(',').map((n) => n.trim()).filter(Boolean);
    for (const n of names) if (!/^[A-Za-z_$][\w$]*$/.test(n)) throw new Error(`ui/index.js: ${n} (a renamed import needs its own case here)`);
    add(m[2], names);
  }
  for (const m of index.matchAll(/^export\s*\*\s*from\s*["'](\.\/[^"']+)["'];/gm)) add(m[1], Object.keys(await import(path.join(ROOT, 'ui', m[1]))));
  const found = Object.values(byModule).flat();
  const rac = await import('react-aria-components');
  const missing = Object.keys(await import('../ui/index.js')).filter((n) => !found.includes(n) && !(n in rac));
  if (missing.length) throw new Error(`ui/index.js: no module found for ${missing.join(', ')}`);
  return byModule;
}

async function bundleOf(name, module, root = ROOT) {
  const r = await esbuild.build({
    stdin: { contents: `export { ${name} } from './ui/${module.slice(2)}';`, resolveDir: root, sourcefile: 'consumer.js', loader: 'js' }, absWorkingDir: root,
    bundle: true, minify: false, format: 'esm', platform: 'browser', target: 'es2022', write: false, logLevel: 'silent',
    external: ['react', 'react-dom', 'react/jsx-runtime', 'react-aria-components', '@internationalized/date'], define: { 'process.env.NODE_ENV': '"production"' },
  });
  return r.outputFiles[0].text;
}

// The exports of `all` that the bundle of `name` (from `module`) keeps although `name` does not use them.
export async function keptUnused(name, module, all, root = ROOT) {
  const code = await bundleOf(name, module, root);
  if (!declared(code, name)) throw new Error(`${name}: not found in its own bundle`);
  return all.filter((other) => other !== name && !(USES[name] ?? []).includes(other) && declared(code, other));
}

test('ui-size: each export bundled alone keeps no other export of the library it does not draw (forwardRef and memo are /* @__PURE__ */; issue 124)', async () => {
  const byModule = await exportsByModule();
  assert.deepEqual(Object.keys(byModule).sort(), ['./AccountSwitcher.js', './AppHeader.js', './AppearanceSwitch.js', './Avatar.js', './Button.js', './Card.js', './Checkbox.js', './DatePicker.js', './Dialog.js', './List.js', './Menu.js', './NavigationSidebar.js', './Notification.js', './Popover.js', './ProgressBar.js', './RadioGroup.js', './SearchField.js', './SegmentedControl.js', './Select.js', './Skeleton.js', './Spinner.js', './Switch.js', './Table.js', './Tabs.js', './Tag.js', './TextField.js', './Toast.js', './Tree.js', './colorScheme.js', './icons.js']);
  assert.equal(byModule['./icons.js'].length, 62, 'the named icons and Icon');
  const all = Object.values(byModule).flat();
  for (const [name, uses] of Object.entries(USES)) assert.deepEqual(uses.filter((u) => !all.includes(u)), [], `USES.${name}: exports of the library`);
  const problems = [];
  for (const [module, names] of Object.entries(byModule)) {
    for (const name of names) {
      const kept = await keptUnused(name, module, all);
      if (kept.length) problems.push(`${name} (${module}) keeps ${kept.join(', ')}`);
    }
  }
  assert.deepEqual(problems, []);
});

test('ui-size: ui/pklnx-ui.css stays within its budget (minified), and the budget within the cap', (t) => {
  const raw = readFileSync(path.join(ROOT, 'ui/pklnx-ui.css'));
  const css = raw.toString('utf8');
  const minified = esbuild.transformSync(css, { loader: 'css', minify: true }).code;
  const size = cssSize(css);
  t.diagnostic(`pklnx-ui.css: raw ${raw.length} B (gzip ${gzipSync(raw, { level: 9 }).length}), minified ${size} B (gzip ${gzipSync(minified, { level: 9 }).length}); budget ${CSS_BUDGET}, cap ${CSS_CAP}`);
  assert.ok(CSS_BUDGET <= CSS_CAP, `CSS_BUDGET ${CSS_BUDGET} B > CSS_CAP ${CSS_CAP} B: the cap changes only by a plan revision`);
  assert.ok(!cssOverBudget(css), `pklnx-ui.css: ${size} B minified > budget ${CSS_BUDGET} B`);
});

test('ui-size: the CSS budget check fails on a file over the budget and does not count comments', () => {
  const css = readFileSync(path.join(ROOT, 'ui/pklnx-ui.css'), 'utf8');
  // Distinct rules (esbuild drops repeated identical ones), added until the minified size passes the
  // budget, so the counter-proof holds whatever the budget is.
  let padded = css;
  let i = 0;
  while (cssSize(padded) <= CSS_BUDGET) {
    for (const end = i + 100; i < end; i++) padded += `\n.pklnx-pad-${i} { margin: ${i}px; }`;
  }
  assert.ok(!cssOverBudget(css), 'the shipped file passes');
  assert.ok(cssOverBudget(padded), `the shipped file plus ${i} distinct rules (${cssSize(padded)} B) fails the budget ${CSS_BUDGET} B`);
  // A 20 000-character comment costs nothing.
  const commented = `${css}\n/* ${'x'.repeat(20000)} */\n`;
  assert.equal(cssSize(commented), cssSize(css));
  assert.ok(!cssOverBudget(commented), 'a big comment passes');
});

test('ui-size: importing ui/index.js into a fresh jsdom writes no global and changes no DOM', () => {
  // A child process: a fresh realm, no module cache. It sets up jsdom as scripts/ui-dom.mjs does (window,
  // document, navigator, CSS, matchMedia), snapshots the globals, the window's own properties and the
  // document, imports the library and compares.
  const script = `
    import { JSDOM } from 'jsdom';
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
    for (const k of ['window', 'document', 'navigator', 'CSS', 'MutationObserver', 'HTMLElement', 'Element', 'Node', 'getComputedStyle', 'requestAnimationFrame'])
      Object.defineProperty(globalThis, k, { value: k === 'window' ? dom.window : dom.window[k], configurable: true, writable: true });
    dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    // React and React Aria are what the consumer has anyway; the promise is about the library's own modules.
    await import('react'); await import('react-dom'); await import('react/jsx-runtime'); await import('react-aria-components');
    const globals = Object.getOwnPropertyNames(globalThis).sort().join(',');
    const win = Object.getOwnPropertyNames(dom.window).sort().join(',');
    const html = dom.window.document.documentElement.outerHTML;
    const lib = await import(${JSON.stringify(path.join(ROOT, 'ui/index.js'))});
    const out = {
      exports: Object.keys(lib).length,
      globals: Object.getOwnPropertyNames(globalThis).sort().join(',') === globals,
      window: Object.getOwnPropertyNames(dom.window).sort().join(',') === win,
      dom: dom.window.document.documentElement.outerHTML === html,
      newGlobals: Object.getOwnPropertyNames(globalThis).filter((k) => !globals.split(',').includes(k)),
      newWindow: Object.getOwnPropertyNames(dom.window).filter((k) => !win.split(',').includes(k)),
    };
    console.log(JSON.stringify(out));
  `;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout.trim().split('\n').at(-1));
  assert.ok(out.exports > 60, 'the library was imported');
  assert.deepEqual(out.newGlobals, [], 'new globals');
  assert.deepEqual(out.newWindow, [], 'new window properties');
  assert.deepEqual([out.globals, out.window, out.dom], [true, true, true]);
});
