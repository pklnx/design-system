// The components of part 2 of #4 (Button, Card, SegmentedControl, AppearanceSwitch, Icon and the
// named icons, setColorScheme, useColorScheme, I18nProvider) and the build of ui/ (plan A2, A6, A7):
// keyboard use, the theme switch, the locale of the built-in strings, the icons against lucide-react,
// and what scripts/build.mjs writes to ui/. Runs the built ui/index.js, what the package ships; user
// events through @testing-library/user-event in jsdom (scripts/ui-dom.mjs), no browser, no network.
import { colorSchemeMedia } from './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as esbuild from 'esbuild';
import * as ui from '../ui/index.js';
import { EXPECTED_FILES } from './check-pack.mjs';
import { DTS_BLOCK_END, DTS_BLOCK_START, UI_BARE_IMPORTS, UI_CSS_HEADER, UI_CSS_ORDER, cssComments, dtsBlock, iconComponentName, iconNodes, importProblems, importsOf, pascal, purityProblems, resolveCustomMedia, stripCssComments, stripCssFile, uiDts } from './ui-build.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const h = React.createElement;
const ICONS = JSON.parse(read('src/ui/icons.list.json'));
const walk = (dir) => readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
// Identity of DOM nodes without handing them to assert (its message would inspect the whole jsdom graph).
const same = (a, b, message) => assert.ok(a === b, message);
const notSame = (a, b, message) => assert.ok(a !== b, message);

// ------------------------------------------------------------------ Button

test('Button: a button by default, a link with href; variant and size as classes; onPress on click, Enter and Space', async () => {
  const pressed = [];
  render(de(h('div', null,
    h(ui.Button, { variant: 'primary', onPress: (e) => pressed.push(`a ${e.pointerType}`) }, 'Speichern'),
    h(ui.Button, { size: 'l', icon: h(ui.XIcon), 'aria-label': 'Schließen', onPress: () => pressed.push('b') }),
    h(ui.Button, { href: 'https://pklnx.space/' }, 'Startseite'),
    h(ui.Button, { isDisabled: true, onPress: () => pressed.push('disabled') }, 'Gesperrt'),
    h(ui.Button, { variant: 'bogus' }, 'Standard'),
  )));
  const save = screen.getByRole('button', { name: 'Speichern' });
  assert.equal(save.tagName, 'BUTTON');
  assert.equal(save.getAttribute('type'), 'button');
  assert.deepEqual([...save.classList], ['pklnx-button', 'pklnx-button--primary', 'pklnx-button--m']);
  const close = screen.getByRole('button', { name: 'Schließen' });
  assert.deepEqual([...close.classList], ['pklnx-button', 'pklnx-button--secondary', 'pklnx-button--l', 'pklnx-button--icon']);
  assert.equal(close.querySelector('.pklnx-button__label'), null, 'an icon-only button has no label element');
  assert.equal(close.querySelector('.pklnx-button__icon').getAttribute('aria-hidden'), 'true');
  const link = screen.getByRole('link', { name: 'Startseite' });
  assert.equal(link.tagName, 'A');
  assert.equal(link.getAttribute('href'), 'https://pklnx.space/');
  assert.ok(link.classList.contains('pklnx-button--secondary'));
  assert.ok(screen.getByRole('button', { name: 'Standard' }).classList.contains('pklnx-button--secondary'), 'an unknown variant falls back to secondary');

  const user = userEvent.setup();
  await user.click(save);
  await user.tab();
  same(document.activeElement, close, 'Tab moves to the next button');
  await user.keyboard('{Enter}');
  await user.keyboard(' ');
  await user.tab();
  same(document.activeElement, link, 'then the link');
  await user.tab();
  same(document.activeElement, screen.getByRole('button', { name: 'Standard' }), 'a disabled button is skipped');
  await user.tab({ shift: true });
  await user.tab({ shift: true });
  same(document.activeElement, close, 'Shift+Tab goes back');
  await user.click(screen.getByRole('button', { name: 'Gesperrt' }));
  assert.deepEqual(pressed, ['a mouse', 'b', 'b']);
});

test('Button: a keyboard focus sets data-focus-visible, a mouse press data-pressed', async () => {
  render(h(ui.Button, null, 'Weiter'));
  const b = screen.getByRole('button', { name: 'Weiter' });
  const user = userEvent.setup();
  await user.tab();
  assert.equal(b.getAttribute('data-focus-visible'), 'true');
  await user.pointer({ keys: '[MouseLeft>]', target: b });
  assert.equal(b.getAttribute('data-pressed'), 'true');
  await user.pointer({ keys: '[/MouseLeft]', target: b });
  assert.equal(b.hasAttribute('data-pressed'), false);
});

// ------------------------------------------------------------------ Card

test('Card: a surface element with its class; `as` picks the element from a fixed list', () => {
  const { container } = render(h('div', null, h(ui.Card, { className: 'extra' }, 'A'), h(ui.Card, { as: 'section', 'aria-label': 'Konto' }, 'B'), h(ui.Card, { as: 'script' }, 'C')));
  const cards = container.querySelectorAll('.pklnx-card');
  assert.deepEqual([...cards].map((c) => c.tagName), ['DIV', 'SECTION', 'DIV']);
  assert.equal(cards[0].className, 'pklnx-card extra');
  same(screen.getByRole('region', { name: 'Konto' }), cards[1], 'a section with a name is a region');
});

// ------------------------------------------------------------------ SegmentedControl

const views = [{ id: 'list', label: 'Liste' }, { id: 'grid', label: 'Raster' }, { id: 'cols', label: 'Spalten' }];

test('SegmentedControl: a radio group; arrow keys move the focus, Space and Enter select, a click selects; never empty', async () => {
  const changes = [];
  render(de(h(ui.SegmentedControl, { 'aria-label': 'Ansicht', items: views, onChange: (v) => changes.push(v) })));
  const group = screen.getByRole('radiogroup', { name: 'Ansicht' });
  const [list, grid, cols] = ['Liste', 'Raster', 'Spalten'].map((n) => screen.getByRole('radio', { name: n }));
  assert.equal(list.getAttribute('aria-checked'), 'true', 'the first item is selected without a value');
  assert.ok(group.classList.contains('pklnx-segmented'));
  const user = userEvent.setup();
  await user.tab();
  same(document.activeElement, list);
  await user.keyboard('{ArrowRight}');
  same(document.activeElement, grid, 'ArrowRight moves the focus');
  assert.equal(grid.getAttribute('aria-checked'), 'false', 'the arrow keys do not select');
  await user.keyboard(' ');
  assert.equal(grid.getAttribute('aria-checked'), 'true', 'Space selects');
  assert.equal(list.getAttribute('aria-checked'), 'false', 'single selection');
  await user.keyboard('{ArrowRight}{Enter}');
  assert.equal(cols.getAttribute('aria-checked'), 'true', 'Enter selects');
  await user.keyboard('{ArrowLeft}{ArrowLeft}');
  same(document.activeElement, list, 'ArrowLeft moves back');
  await user.keyboard(' ');
  await user.click(list);
  assert.equal(list.getAttribute('aria-checked'), 'true', 'pressing the selected segment keeps it selected');
  assert.deepEqual(changes, ['grid', 'cols', 'list']);
  assert.equal(list.getAttribute('data-selected'), 'true');
});

test('SegmentedControl: `value` controls the selection, `defaultValue` sets the first one; disabled items are skipped', async () => {
  function Controlled() {
    const [v, setV] = React.useState('grid');
    return h('div', null, h(ui.SegmentedControl, { 'aria-label': 'A', items: views, value: v, onChange: (n) => setV(n === 'cols' ? 'grid' : n) }), h('output', null, v));
  }
  render(h('div', null, h(Controlled), h(ui.SegmentedControl, { 'aria-label': 'B', defaultValue: 'cols', items: [...views.slice(0, 2), { ...views[2], isDisabled: true }] })));
  const a = screen.getByRole('radiogroup', { name: 'A' });
  const b = screen.getByRole('radiogroup', { name: 'B' });
  const radio = (g, name) => [...g.querySelectorAll('[role=radio]')].find((r) => r.textContent === name);
  assert.equal(radio(a, 'Raster').getAttribute('aria-checked'), 'true');
  const user = userEvent.setup();
  await user.click(radio(a, 'Spalten'));
  assert.equal(radio(a, 'Raster').getAttribute('aria-checked'), 'true', 'the controlled value wins');
  await user.click(radio(a, 'Liste'));
  assert.equal(radio(a, 'Liste').getAttribute('aria-checked'), 'true');
  assert.equal(radio(b, 'Spalten').getAttribute('aria-checked'), 'true', 'defaultValue');
  assert.equal(radio(b, 'Spalten').hasAttribute('disabled'), true);
});

test('SegmentedControl: an icon-only segment carries its aria-label and the icon class', () => {
  render(h(ui.SegmentedControl, { 'aria-label': 'Ansicht', items: [{ id: 'l', icon: h(ui.TextAlignStartIcon), 'aria-label': 'Liste' }, { id: 'g', icon: h(ui.LayoutGridIcon), 'aria-label': 'Raster' }] }));
  const r = screen.getByRole('radio', { name: 'Raster' });
  assert.ok(r.classList.contains('pklnx-segment--icon'));
  assert.equal(r.querySelector('.pklnx-segment__icon svg').getAttribute('aria-hidden'), 'true');
});

// ------------------------------------------------------------------ light and dark (A6)

function SchemeProbe() {
  const { scheme, resolved } = ui.useColorScheme();
  return h('output', { 'data-testid': 'scheme' }, `${scheme} ${resolved}`);
}
const probe = () => screen.getByTestId('scheme').textContent;

test('setColorScheme sets data-theme on <html> for light and dark and removes it for system; anything else throws', () => {
  const root = document.documentElement;
  ui.setColorScheme('dark');
  assert.equal(root.getAttribute('data-theme'), 'dark');
  ui.setColorScheme('light');
  assert.equal(root.getAttribute('data-theme'), 'light');
  ui.setColorScheme('system');
  assert.equal(root.hasAttribute('data-theme'), false, 'system removes the attribute');
  for (const bad of ['auto', '', undefined, 'Dark']) assert.throws(() => ui.setColorScheme(bad), TypeError);
  assert.equal(root.hasAttribute('data-theme'), false);
});

test('useColorScheme follows the system setting (matchMedia change) and data-theme on <html>', async () => {
  render(h(SchemeProbe));
  assert.equal(probe(), 'system light');
  await act(async () => colorSchemeMedia.set(true));
  assert.equal(probe(), 'system dark', 'the system switched to dark');
  await act(async () => ui.setColorScheme('light'));
  assert.equal(probe(), 'light light', 'data-theme wins over the system');
  await act(async () => document.documentElement.setAttribute('data-theme', 'dark'));
  assert.equal(probe(), 'dark dark', 'an attribute set by someone else counts too');
  await act(async () => document.documentElement.setAttribute('data-theme', 'sepia'));
  assert.equal(probe(), 'system dark', 'an unknown value is the system');
  await act(async () => colorSchemeMedia.set(false));
  assert.equal(probe(), 'system light');
});

test('useColorScheme renders "system light" on the server', () => {
  assert.equal(renderToStaticMarkup(h(SchemeProbe)), '<output data-testid="scheme">system light</output>');
});

test('AppearanceSwitch: shows the document scheme, sets it on a choice and calls onChange; applyToDocument={false} and value', async () => {
  const changes = [];
  render(de(h('div', null, h(ui.AppearanceSwitch, { onChange: (v) => changes.push(v) }), h(SchemeProbe))));
  const group = screen.getByRole('radiogroup', { name: 'Darstellung' });
  const radio = (name) => [...group.querySelectorAll('[role=radio]')].find((r) => r.textContent === name);
  assert.equal(radio('System').getAttribute('aria-checked'), 'true');
  const user = userEvent.setup();
  await user.click(radio('Dunkel'));
  assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(radio('Dunkel').getAttribute('aria-checked'), 'true');
  assert.equal(probe(), 'dark dark');
  await user.click(radio('Hell'));
  await user.click(radio('System'));
  assert.equal(document.documentElement.hasAttribute('data-theme'), false);
  assert.deepEqual(changes, ['dark', 'light', 'system']);
  // Set from outside: the switch follows.
  await act(async () => ui.setColorScheme('light'));
  assert.equal(radio('Hell').getAttribute('aria-checked'), 'true');
});

test('AppearanceSwitch: with applyToDocument={false} it leaves <html> alone; with value it shows that value', async () => {
  const changes = [];
  render(de(h('div', null,
    h(ui.AppearanceSwitch, { 'aria-label': 'Lokal', applyToDocument: false, onChange: (v) => changes.push(v) }),
    h(ui.AppearanceSwitch, { 'aria-label': 'Fest', value: 'dark' }),
  )));
  const radio = (g, name) => [...screen.getByRole('radiogroup', { name: g }).querySelectorAll('[role=radio]')].find((r) => r.textContent === name);
  const user = userEvent.setup();
  await user.click(radio('Lokal', 'Hell'));
  assert.equal(document.documentElement.hasAttribute('data-theme'), false, 'the document is not changed');
  assert.equal(radio('Lokal', 'Hell').getAttribute('aria-checked'), 'true', 'the switch keeps its own choice');
  assert.deepEqual(changes, ['light']);
  assert.equal(radio('Fest', 'Dunkel').getAttribute('aria-checked'), 'true');
  // Icons: monitor, sun, moon, as named components.
  const shapes = (C) => renderToStaticMarkup(h(C)).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  assert.deepEqual([...screen.getByRole('radiogroup', { name: 'Fest' }).querySelectorAll('svg')].map((s) => s.innerHTML), [ui.MonitorIcon, ui.SunIcon, ui.MoonIcon].map(shapes));
});

// ------------------------------------------------------------------ locale of the built-in strings (A7)

test('built-in strings: German under I18nProvider de-DE, English under en-US and as the fallback (fr-FR); labels override them', () => {
  const names = (locale, props = {}) => {
    const { unmount } = render(h(ui.I18nProvider, { locale }, h(ui.AppearanceSwitch, { applyToDocument: false, ...props })));
    const group = screen.getByRole('radiogroup');
    const out = [group.getAttribute('aria-label'), ...[...group.querySelectorAll('[role=radio]')].map((r) => r.textContent)];
    unmount();
    return out;
  };
  assert.deepEqual(names('de-DE'), ['Darstellung', 'System', 'Hell', 'Dunkel']);
  assert.deepEqual(names('de-AT'), ['Darstellung', 'System', 'Hell', 'Dunkel']);
  assert.deepEqual(names('en-US'), ['Appearance', 'System', 'Light', 'Dark']);
  assert.deepEqual(names('fr-FR'), ['Appearance', 'System', 'Light', 'Dark'], 'every other locale gets English');
  assert.deepEqual(names('de-DE', { labels: { light: 'Tag', appearance: 'Modus' }, 'aria-label': 'Farbschema' }), ['Farbschema', 'System', 'Tag', 'Dunkel']);
  // icon-only: the labels become the segments' accessible names.
  const { unmount } = render(h(ui.I18nProvider, { locale: 'de-DE' }, h(ui.AppearanceSwitch, { applyToDocument: false, iconOnly: true })));
  assert.deepEqual(screen.getAllByRole('radio').map((r) => [r.getAttribute('aria-label'), r.textContent]), [['System', ''], ['Hell', ''], ['Dunkel', '']]);
  unmount();
});

// ------------------------------------------------------------------ icons

test('icons: every name of icons.list.json is a <Name>Icon drawing exactly the shapes of lucide-react, and Icon draws it by name', () => {
  const lucide = require('lucide-react');
  const inner = (svg) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  assert.equal(ICONS.length, 61);
  assert.equal(new Set(ICONS).size, ICONS.length);
  for (const name of ICONS) {
    const C = ui[iconComponentName(name)];
    assert.equal(typeof C, 'function', `${iconComponentName(name)} is exported`);
    const ours = renderToStaticMarkup(h(C));
    const theirs = renderToStaticMarkup(h(lucide[pascal(name)]));
    assert.equal(inner(ours), inner(theirs), `${name}: the shapes of lucide-react`);
    assert.equal(renderToStaticMarkup(h(ui.Icon, { name })), ours, `${name}: Icon by name`);
    assert.match(ours, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false" class="pklnx-icon" aria-hidden="true">/);
  }
  assert.equal(renderToStaticMarkup(h(ui.Icon, { name: 'star' })), '', 'a name outside the list draws nothing');
  assert.equal(renderToStaticMarkup(h(ui.Icon, { name: 'toString' })), '', 'nor does an Object.prototype key');
  assert.match(renderToStaticMarkup(h(ui.SearchIcon, { size: 16, label: 'Suchen', className: 'x' })), /width="16" height="16".*class="pklnx-icon x" role="img" aria-label="Suchen">/);
});

test('icons: the list covers the icons the plan lists', () => {
  assert.deepEqual(ICONS, ['search', 'layout-grid', 'folder', 'folders', 'inbox', 'send', 'receipt', 'file-signature', 'newspaper', 'archive', 'plus', 'minus', 'mail', 'hard-drive', 'scroll-text', 'users', 'chevron-right', 'chevron-left', 'chevron-down', 'chevron-up', 'paperclip', 'trash-2', 'ellipsis', 'file-text', 'file', 'sliders-horizontal', 'refresh-cw', 'x', 'panel-left', 'panel-left-close', 'panel-left-open', 'arrow-left', 'funnel', 'download', 'messages-square', 'code', 'image', 'text-align-start', 'database', 'history', 'settings', 'clock', 'circle-user', 'id-card', 'triangle-alert', 'moon', 'sun', 'monitor', 'keyboard', 'log-out', 'check', 'calendar', 'info', 'circle-check', 'circle-alert', 'circle-x', 'key-round', 'user-round', 'external-link', 'copy', 'lock']);
});

test('iconNodes reads the shapes of a Lucide <svg> and refuses anything SvgIcon would draw differently', () => {
  const root = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide" aria-hidden="true">';
  assert.deepEqual(iconNodes(`${root}<path d="M1 2"></path><circle cx="1" cy="2" r="3" fill="currentColor"></circle></svg>`), [['path', { d: 'M1 2' }], ['circle', { cx: '1', cy: '2', r: '3', fill: 'currentColor' }]]);
  assert.throws(() => iconNodes(root.replace('stroke-width="2"', 'stroke-width="1.5"') + '<path d="M1"></path></svg>'), /stroke-width/);
  assert.throws(() => iconNodes(`${root}<g><path d="M1"></path></g></svg>`), /<g>|could not read/);
  assert.throws(() => iconNodes(`${root}<path d="M1" transform="x"></path></svg>`), /transform/);
  assert.throws(() => iconNodes(`${root}<circle r="1" fill="red"></circle></svg>`), /fill="red"/);
  assert.throws(() => iconNodes(`${root}</svg>`), /could not read/);
});

// ------------------------------------------------------------------ the build of ui/ (A2)

test('ui/: exactly the files check-pack expects, one module per source of src/ui/, plus icons.js, pklnx-ui.css and index.d.ts', () => {
  const built = walk('ui').sort();
  assert.deepEqual(built, EXPECTED_FILES.filter((f) => f.startsWith('ui/')).sort());
  const sources = walk('src/ui').filter((f) => /\.jsx?$/.test(f)).map((f) => f.replace(/^src\//, '').replace(/\.jsx$/, '.js'));
  assert.deepEqual(built.filter((f) => f.endsWith('.js') && f !== 'ui/icons.js').sort(), sources.sort());
  for (const f of built.filter((x) => x.endsWith('.js'))) {
    const text = read(f);
    assert.match(text, /^(\/\/ Generated by scripts\/build\.mjs from src\/ui\/[\w/.]+\. Do not edit\.|\/\*! Lucide icons)/, `${f}: generated`);
    // src/ui never writes to window (window.Pklnx is src/components.jsx's); it only reads window.matchMedia.
    assert.doesNotMatch(text, /\bwindow\.[\w$]+\s*=(?!=)|\bwindow\.Pklnx|\bwindow\[/, `${f}: writes to window`);
  }
});

test('ui/: the only bare imports are react, react/jsx-runtime, react-dom, react-aria-components and @internationalized/date (part 7); relative imports carry .js and resolve', () => {
  assert.deepEqual(UI_BARE_IMPORTS, ['react', 'react/jsx-runtime', 'react-dom', 'react-aria-components', '@internationalized/date']);
  const seen = new Set();
  for (const f of walk('ui').filter((x) => x.endsWith('.js'))) {
    const code = read(f);
    assert.deepEqual(importProblems(code, f), [], f);
    for (const s of importsOf(code)) {
      if (s.startsWith('.')) assert.ok(walk('ui').includes(path.posix.join(path.posix.dirname(f), s)), `${f}: ${s} resolves`);
      else seen.add(s);
    }
  }
  assert.deepEqual([...seen].sort(), ['@internationalized/date', 'react', 'react-aria-components', 'react/jsx-runtime']);
  // The checker itself.
  assert.deepEqual(importProblems('import { x } from "lodash";\nexport * from "./a";\nimport("./b.js");', 'f'), ['f: import of lodash (allowed: react, react/jsx-runtime, react-dom, react-aria-components, @internationalized/date)', 'f: relative import without .js: ./a']);
  assert.deepEqual(importsOf('import a from "./a.js";\nexport { b } from \'./b.js\';\nimport "./c.js";\nconst d = import("./d.js");'), ['./a.js', './b.js', './c.js', './d.js']);
});

test('ui/: every forwardRef and memo call carries /* @__PURE__ */, so bundlers drop an unused component (issue 124)', () => {
  let calls = 0;
  for (const f of walk('ui').filter((x) => x.endsWith('.js'))) {
    const code = read(f);
    calls += [...code.matchAll(/\/\* @__PURE__ \*\/ forwardRef\(/g)].length;
    assert.deepEqual(purityProblems(code, f), [], f);
  }
  assert.equal(calls, 45, 'PopoverSurface, Popover, Menu, MenuItem, MenuSection, MenuSeparator, Dialog; TextField, SearchField, Select, SelectItem, Checkbox, RadioGroup, Radio, Switch; List, ListSection, ListItem, Tabs, TabList, Tab, TabPanel, NavigationSidebar, NavigationSection, NavigationLink, AccountSwitcher, Avatar, AppHeader; TagGroup, Tag, Notification, ToastRegion, ProgressBar, Spinner, Skeleton, SkeletonShape; Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, DatePicker, Tree, TreeItem');
  // The checker itself: esbuild's two spellings pass, a bare call, React.memo and a second call on one line fail.
  assert.deepEqual(purityProblems('const A = /* @__PURE__ */ forwardRef(f);\nconst B = /*#__PURE__*/ memo(g);\nconst C = useMemo(h);', 'f'), []);
  assert.deepEqual(purityProblems('const A = forwardRef(f);\nconst B = React.memo(g); const C = /* @__PURE__ */ memo(h), D = memo (i);', 'f'), [
    'f: forwardRef(...) without /* @__PURE__ */, so bundlers keep the component when it is unused',
    'f: React.memo(...) without /* @__PURE__ */, so bundlers keep the component when it is unused',
    'f: memo(...) without /* @__PURE__ */, so bundlers keep the component when it is unused',
  ]);
});

test('ui/icons.js starts with a /*! legal comment that carries the Lucide licence', () => {
  const text = read('ui/icons.js');
  const license = read('node_modules/lucide-react/LICENSE').trim();
  assert.ok(text.startsWith('/*! Lucide icons from lucide-react '), 'a legal comment first');
  const comment = text.slice(0, text.indexOf('*/') + 2);
  assert.ok(comment.includes(license), 'the whole licence text, ISC and the MIT text of the Feather-derived icons');
  assert.match(comment, /ISC License/);
  assert.match(comment, /Cole Bemis/);
});

test('ui/pklnx-ui.css: the src/ui/*.css files in UI_CSS_ORDER, custom media resolved, colours only through var(--pklnx-*)', () => {
  const css = read('ui/pklnx-ui.css');
  const cssFiles = walk('src/ui').filter((f) => f.endsWith('.css')).map((f) => path.basename(f)).sort();
  assert.deepEqual([...UI_CSS_ORDER].sort(), cssFiles);
  const { breakpoints } = JSON.parse(read('theme/foundation.json'));
  let at = 0;
  for (const f of UI_CSS_ORDER) {
    // What the build writes for the file: without its comments, custom media resolved.
    const body = resolveCustomMedia(stripCssComments(read(`src/ui/${f}`)), breakpoints).trim();
    const i = css.indexOf(body, at);
    assert.ok(i >= at, `${f} in order`);
    at = i + body.length;
  }
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(/i, 'no colour literal');
  for (const m of css.matchAll(/var\(--([\w-]+)/g)) assert.match(m[1], /^pklnx-/, `var(--${m[1]})`);
  assert.doesNotMatch(css, /@media[^{]*\(--/, 'no custom media left');
  assert.equal(resolveCustomMedia('@media (--pklnx-compact) { a { b: var(--pklnx-x) } }', { compact: '640px' }), '@media (max-width: 640px) { a { b: var(--pklnx-x) } }');
  assert.equal(resolveCustomMedia('@media screen and (--pklnx-medium){}', { medium: '1024px' }), '@media screen and (max-width: 1024px){}');
  assert.throws(() => resolveCustomMedia('@media (--pklnx-wide) {}', { compact: '640px' }), /no breakpoint wide/);
  assert.throws(() => resolveCustomMedia('@media (--other) {}', {}), /left over: \(--other\)/);
});

// The size budget of ui/pklnx-ui.css is in scripts/ui-size.test.mjs (CSS_BUDGET).
const minifyCss = (css) => esbuild.transformSync(css, { loader: 'css', minify: true }).code;

test('ui/pklnx-ui.css carries no comment but the generated header and the legal /*! comments of the sources', () => {
  const css = read('ui/pklnx-ui.css');
  assert.ok(css.startsWith(UI_CSS_HEADER), 'the header first');
  const legal = UI_CSS_ORDER.flatMap((f) => { const s = read(`src/ui/${f}`); return cssComments(s).filter((c) => c.legal).map((c) => s.slice(c.start, c.end)); });
  const shipped = cssComments(css);
  assert.equal(shipped.length, 1 + legal.length, 'the header and each /*! comment of the sources');
  assert.equal(shipped[0].start, 0);
  assert.deepEqual(shipped.slice(1).map((c) => css.slice(c.start, c.end)), legal);
});

test('stripCssComments changes each src/ui/*.css file only by its comments', () => {
  for (const f of UI_CSS_ORDER) {
    const source = read(`src/ui/${f}`);
    const stripped = stripCssComments(source);
    assert.deepEqual(cssComments(stripped).filter((c) => !c.legal), [], `${f}: no comment but /*! left`);
    assert.equal(minifyCss(stripped), minifyCss(source), `${f}: the same CSS without the comments`);
  }
});

test('stripCssComments: strings, unquoted url(), legal comments, a comment between two tokens refused, an unterminated comment', () => {
  const cases = [
    // [input, output]
    ['a { content: "/* x */"; }', 'a { content: "/* x */"; }'],
    ["a { content: '/* x */'; }", "a { content: '/* x */'; }"],
    ['a { content: "\\"/*"; }', 'a { content: "\\"/*"; }'],
    ['a { b: url(x/*y*/z.png); }', 'a { b: url(x/*y*/z.png); }'],
    ['a { b: URL( x/*y*/z.png ); }', 'a { b: URL( x/*y*/z.png ); }'],
    ['a { b: url("x") /* c */; }', 'a { b: url("x") ; }'],
    ['a { margin: 1px /**/ 2px; }', 'a { margin: 1px 2px; }'],
    ['/*! keep */\na {}', '/*! keep */\na {}'],
    ['a {} /*! keep */ b {}', 'a {} /*! keep */ b {}'],
    ['/* drop */\na {}', 'a {}'],
    ['a {}\n\n/* drop\n   two lines */\n\nb {}\n', 'a {}\n\nb {}\n'],
    ['a {\n  /* drop */\n  c: d; /* drop */\n}\n', 'a {\n  c: d;\n}\n'],
    ['a { c: d }\n/* last */', 'a { c: d }\n'],
    ['a\\/* b {}', 'a\\/* b {}'],
  ];
  for (const [input, output] of cases) assert.equal(stripCssComments(input), output, JSON.stringify(input));
  // The counter-cases: a comment goes, an unterminated one throws, a comment in a string is not one.
  assert.notEqual(stripCssComments('a {} /* drop */'), 'a {} /* drop */');
  assert.deepEqual(cssComments('a { content: "/* x */"; }'), []);
  assert.deepEqual(cssComments('/*! a */ /* b */'), [{ start: 0, end: 8, legal: true }, { start: 9, end: 16, legal: false }]);
  assert.throws(() => stripCssComments('a {} /* open'), /unterminated comment at offset 5/);
  assert.throws(() => stripCssComments('a { content: "x" } /*/'), /unterminated comment/);
  // A comment between two non-whitespace characters is refused, with its offset; next to whitespace it goes.
  assert.throws(() => stripCssComments('a { margin: 1px/**/2px; }'), /comment between two tokens at offset 15: .*own line or after a `;`/);
  assert.throws(() => stripCssComments('.x/**/.y {}'), /comment between two tokens at offset 2/);
  assert.throws(() => stripCssComments('a/**/:hover {}'), /comment between two tokens at offset 1/);
  assert.equal(stripCssComments('a { margin: 1px/**/ 2px; }'), 'a { margin: 1px 2px; }');
  assert.equal(stripCssComments('a { margin: 1px /**/2px; }'), 'a { margin: 1px 2px; }');
});

test('stripCssFile: the error names the file src/ui/<name> and keeps the original message and error', () => {
  assert.equal(stripCssFile('Button.css', 'a {}\n/* drop */\nb {}\n'), 'a {}\nb {}\n');
  let error;
  try { stripCssFile('Button.css', 'a/**/b {}'); } catch (e) { error = e; }
  assert.ok(error, 'throws');
  assert.match(error.message, /^src\/ui\/Button\.css: css: a comment between two tokens at offset 1: /);
  assert.ok(error.cause instanceof Error);
  assert.equal(error.message, `src/ui/Button.css: ${error.cause.message}`);
  assert.throws(() => stripCssFile('Card.css', 'a {} /* open'), /^Error: src\/ui\/Card\.css: .*unterminated comment at offset 5/);
});

test('ui/index.d.ts is src/ui/index.d.ts plus the icon names; project/components/index.d.ts carries the shared part between the markers', () => {
  const src = read('src/ui/index.d.ts');
  assert.equal(read('ui/index.d.ts'), uiDts(src, ICONS));
  assert.match(read('ui/index.d.ts'), new RegExp(`export type IconName = ${ICONS.map((n) => `'${n}'`).join(' \\| ')};`));
  for (const n of ICONS) assert.ok(read('ui/index.d.ts').includes(`export declare const ${iconComponentName(n)}: (props: NamedIconProps) => React.ReactElement;`), n);
  const project = read('project/components/index.d.ts');
  const start = project.indexOf(DTS_BLOCK_START);
  const end = project.indexOf(DTS_BLOCK_END);
  assert.ok(start > 0 && end > start, 'the block markers');
  assert.equal(project.slice(start, end + DTS_BLOCK_END.length + 1), dtsBlock(src, ICONS));
  assert.doesNotMatch(dtsBlock(src, ICONS), /declare function (setColorScheme|useColorScheme)|export declare const|NamedIconProps|^import/m, 'the package-only part stays out of window.Pklnx');
});

// ------------------------------------------------------------------ licences (Done when, item 4)

test('licences: THIRD_PARTY_NOTICES.md lists lucide-react with its ISC text and React Aria Components with Apache-2.0; bundle.js names both', () => {
  const notices = read('THIRD_PARTY_NOTICES.md');
  assert.equal(read('project/THIRD_PARTY_NOTICES.txt'), notices, 'the claude.ai copy is the same');
  const row = (name) => notices.split('\n').find((l) => l.startsWith(`| ${name} | `));
  const version = (name) => JSON.parse(read(`node_modules/${name}/package.json`)).version;
  assert.equal(row('lucide-react'), `| lucide-react | ${version('lucide-react')} | ISC | ui/icons.js (icon data), bundle.js |`);
  assert.equal(row('react-aria-components'), `| react-aria-components | ${version('react-aria-components')} | Apache-2.0 | bundle.js; ui/ (a dependency of the package, installed by the consumer) |`);
  // ui/DatePicker.js imports @internationalized/date as a dependency of the package, as ui/ does React Aria (review A 2 of PR 42).
  assert.equal(row('@internationalized/date'), `| @internationalized/date | ${version('@internationalized/date')} | Apache-2.0 | bundle.js; ui/ (a dependency of the package, installed by the consumer) |`);
  for (const n of ['react-aria', 'react-stately', '@internationalized/string']) assert.match(row(n) ?? '', /\| Apache-2\.0 \| bundle\.js \|$/, `${n}: from the bundle's metafile`);
  // pklnx/design-system-legacy#136: the Carbon icons reach bundle.js and assets/Icons only; theme/vitepress.css is gone.
  assert.equal(row('@carbon/icons-react'), `| @carbon/icons-react | ${version('@carbon/icons-react')} | Apache-2.0 | bundle.js, assets/Icons |`);
  // The licence texts: Lucide's whole LICENSE (ISC and the Feather MIT text) under its heading, and the
  // Apache License 2.0 under the heading that names React Aria Components.
  const lucideSection = notices.slice(notices.indexOf(`## lucide-react ${version('lucide-react')}`));
  assert.ok(lucideSection.includes(read('node_modules/lucide-react/LICENSE').trim()), 'the Lucide licence text');
  const racHeading = notices.split('\n').find((l) => l.startsWith('## ') && l.includes(`react-aria-components ${version('react-aria-components')}`));
  assert.ok(racHeading, 'a licence section names React Aria Components');
  const racText = notices.slice(notices.indexOf(racHeading));
  assert.match(racText.slice(0, 2000), /Apache License\s+Version 2\.0, January 2004/);
  assert.equal(JSON.parse(read('package.json')).license, 'SEE LICENSE IN LICENSE');
  const header = read('project/components/bundle.js').split('\n')[1];
  assert.match(header, /React Aria Components \(c\) Adobe, Apache-2\.0/);
  assert.match(header, /Lucide icons \(c\) Lucide Icons and Contributors, ISC/);
});
