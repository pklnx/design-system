// The library under a CSP `style-src 'self'` (pklnx/design-system-legacy#92, plan A8 and "Tests", CSP). Its own file,
// so `node --test` runs it in its own process with a fresh jsdom (scripts/ui-dom.mjs).
//   (a) every fixture of ui-a11y (scripts/ui-fixtures.mjs), rendered and operated in a fresh document,
//       adds no <style> and no <link> element and writes no `style` attribute (setAttribute), and the
//       head holds the marker meta#react-aria-pressable-style; so does every overlay (part 3, and the
//       Select of part 4) opened from its trigger, operated and closed; a component rendered into another
//       document (an iframe's) puts the marker into that document. (React Aria's iOS scroll-lock <style>: ui-csp-ios.test.mjs.)
//   (e) every exported component alone (issue 125; scripts/ui-fixtures.mjs, isolated): with only a bare React
//       Aria pressable inside or next to it and no other library component (but the parts it always draws
//       inside itself, its `inside` list), it adds no <style> and the head holds the marker; an export
//       without such a check (or an exemption with its reason) fails. Every marker call but the
//       component's own is neutralized meanwhile (onlyOwnMarker): the parts on its `inside` list (an icon)
//       cannot set the marker in its place, so a component that does not call useAriaStyleMarker itself
//       fails, whether or not it draws such a part.
//   (b) canary: a bare React Aria Button, without any library component, inserts exactly one
//       style#react-aria-pressable-style, so the observer works and the id is the one React Aria checks.
//   (c) React Aria's source (react-aria/dist/private/interactions/usePress.mjs) has the marker's id and
//       the rule ui/pklnx-ui.css ships, word for word; a bump that changes either fails here.
//   (d) no ui/ module imports TokenField (it adds a constructed stylesheet).
// React Aria skips its <style> under NODE_ENV=test, so the test first asserts that NODE_ENV is not `test`.
import './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { act, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as Aria from 'react-aria-components';
import * as ui from '../ui/index.js';
import { MARKER_ID } from '../ui/internal/useAriaStyleMarker.js';
import { ISOLATION_EXEMPT, fixtures, isolated } from './ui-fixtures.mjs';
import { iconComponentName } from './ui-build.mjs';
import { parseCss } from './css-selectors.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const h = React.createElement;
const ICONS = JSON.parse(read('src/ui/icons.list.json'));

test('ui-csp: NODE_ENV is not `test` (React Aria would skip its <style> and hide what this file checks)', () => {
  assert.notEqual(process.env.NODE_ENV, 'test');
  assert.doesNotMatch(JSON.parse(read('package.json')).scripts.test, /NODE_ENV/, 'npm test sets no NODE_ENV');
});

// Records what a render adds to `doc`: every added <style> and <link>, and every setAttribute('style').
function recorder(doc) {
  const added = [];
  const styleWrites = [];
  // One jsdom realm: a document from document.implementation has no window but shares its interfaces.
  const delivered = [];
  const observer = new MutationObserver((records) => delivered.push(...records));
  observer.observe(doc, { childList: true, subtree: true });
  const proto = Element.prototype;
  const { setAttribute, setAttributeNS } = proto;
  proto.setAttribute = function (name, value) {
    if (String(name).toLowerCase() === 'style') styleWrites.push(`${this.tagName}: ${value}`);
    return setAttribute.call(this, name, value);
  };
  proto.setAttributeNS = function (ns, name, value) {
    if (String(name).toLowerCase() === 'style') styleWrites.push(`${this.tagName}: ${value}`);
    return setAttributeNS.call(this, ns, name, value);
  };
  return {
    // The records delivered to the callback so far, and the pending ones (takeRecords reads them now).
    styles() {
      for (const r of [...delivered.splice(0), ...observer.takeRecords()]) for (const n of r.addedNodes) {
        const all = n.nodeType === 1 ? [n, ...n.querySelectorAll('style, link')] : [];
        for (const e of all) if (/^(STYLE|LINK)$/.test(e.tagName)) added.push(`${e.tagName}${e.id ? `#${e.id}` : ''}`);
      }
      return added;
    },
    styleWrites,
    stop() {
      observer.disconnect();
      proto.setAttribute = setAttribute;
      proto.setAttributeNS = setAttributeNS;
    },
  };
}

// Neutralizes every call of useAriaStyleMarker but the one of the component under test, without changing
// ui/: the hook's layout effect passes the ownerDocument of the element its ref holds (the root element of
// the component that called it) to ensureMarker, and with no document ensureMarker does nothing. While this
// runs, a read of `ownerDocument` made by ui/internal/useAriaStyleMarker.js on an element without the class
// `root` returns null; a call without an element (a trigger's: root null) uses `document` and stays.
// `neutralized` lists the classes of the elements whose call was neutralized, `own` counts the calls kept.
const MARKER_MODULE = new URL('../ui/internal/useAriaStyleMarker.js', import.meta.url).href;
function onlyOwnMarker(root) {
  const proto = Node.prototype;
  const original = Object.getOwnPropertyDescriptor(proto, 'ownerDocument');
  const calls = { own: 0, neutralized: [] };
  // The file of the function that read the getter (the frame below it).
  const reader = (getter) => {
    const { prepareStackTrace, stackTraceLimit } = Error;
    const at = {};
    try {
      Error.prepareStackTrace = (_, frames) => frames;
      Error.stackTraceLimit = 1;
      Error.captureStackTrace(at, getter);
      return at.stack[0]?.getFileName();
    } finally {
      Error.prepareStackTrace = prepareStackTrace;
      Error.stackTraceLimit = stackTraceLimit;
    }
  };
  Object.defineProperty(proto, 'ownerDocument', {
    ...original,
    get: function ownerDocument() {
      const doc = original.get.call(this);
      if (this.nodeType !== 1 || reader(ownerDocument) !== MARKER_MODULE) return doc;
      if (root && this.classList.contains(root)) {
        calls.own += 1;
        return doc;
      }
      calls.neutralized.push(this.getAttribute('class'));
      return null;
    },
  });
  return { calls, stop: () => Object.defineProperty(proto, 'ownerDocument', original) };
}

// A fresh document head: what earlier tests left there (the marker) is removed.
function freshHead() {
  for (const el of [...document.head.childNodes]) el.remove();
}

// Presses every button, link and radio of the container once (opens what can be opened, selects).
async function operate(container) {
  const user = userEvent.setup();
  for (const el of container.querySelectorAll('button:not([disabled]), [role=radio]:not([disabled])')) await user.click(el);
  for (let i = 0; i < 6; i++) await user.tab();
  await user.keyboard('{ArrowRight}{ArrowLeft} {Enter}');
}

const entries = [
  ...Object.entries(fixtures(ui, h)).flatMap(([name, list]) => list.map((f, i) => [`${name} fixture ${i}`, f])),
  ...ICONS.map((n) => [iconComponentName(n), () => h(ui[iconComponentName(n)], { label: n })]),
];

test('ui-csp (a): every component, rendered and operated in a fresh document, adds no <style> or <link> and writes no style attribute; the head holds the marker', async () => {
  assert.ok(entries.length > 70, 'fixtures and icons are read');
  for (const [name, fixture] of entries) {
    freshHead();
    const rec = recorder(document);
    try {
      const { container, unmount } = render(fixture());
      assert.deepEqual(rec.styles(), [], `${name}: added on render`);
      const marker = document.head.querySelector(`#${MARKER_ID}`);
      assert.ok(marker && marker.tagName === 'META' && marker.getAttribute('name') === 'pklnx-ui', `${name}: meta#${MARKER_ID} in the head`);
      assert.equal(document.head.querySelectorAll(`#${MARKER_ID}`).length, 1, `${name}: one marker`);
      if (!/Icon$/.test(name)) await operate(container);
      assert.deepEqual(rec.styles(), [], `${name}: added while operated`);
      unmount();
      assert.deepEqual(rec.styleWrites, [], `${name}: setAttribute('style', ...)`);
    } finally {
      rec.stop();
    }
  }
});

test('ui-csp (e): every exported component alone, with only a bare React Aria pressable and no other library component, sets the marker and adds no <style> (issue 125)', async () => {
  const table = isolated(h, Aria);
  const icons = ICONS.map(iconComponentName);
  assert.deepEqual(Object.keys(ui).filter((n) => !icons.includes(n) && !Object.hasOwn(table, n) && !Object.hasOwn(ISOLATION_EXEMPT, n)), [], 'exports without a check of their own');
  assert.deepEqual([...Object.keys(table), ...Object.keys(ISOLATION_EXEMPT)].filter((n) => !(n in ui)), [], 'entries that are no export');
  assert.deepEqual(Object.keys(table).filter((n) => Object.hasOwn(ISOLATION_EXEMPT, n)), [], 'checked and exempt at once');
  const cases = [
    ...Object.entries(table).flatMap(([name, { root, inside = [], fixtures: list }]) => list.map((f, i) => [`${name} alone, fixture ${i}`, root, () => f(ui[name]), inside])),
    ...icons.map((n) => [`${n} alone`, 'pklnx-icon', () => h(Aria.Button, { 'aria-label': n }, h(ui[n])), []]),
  ];
  const roots = [...new Set([...Object.values(table).map((e) => e.root).filter(Boolean), 'pklnx-icon'])];
  assert.ok(cases.length > 70 && roots.length >= 10, 'the table is read');
  for (const [name, root, fixture, inside] of cases) {
    freshHead();
    const rec = recorder(document);
    const marker = onlyOwnMarker(root);
    try {
      const { container, unmount } = render(fixture());
      if (root) assert.ok(document.querySelector(`.${root}`) !== null, `${name}: draws .${root}`);
      // The parts it always draws inside itself are there, inside its root (else the entry is out of date),
      // and their marker calls were neutralized (else onlyOwnMarker no longer sees the hook's call).
      for (const r of inside) assert.ok(document.querySelector(`.${root} .${r}`) !== null, `${name}: draws .${r} inside .${root}`);
      for (const r of inside) assert.ok(marker.calls.neutralized.some((c) => c.split(/\s+/).includes(r)), `${name}: the marker call of .${r} is neutralized`);
      const others = roots.filter((r) => r !== root && !inside.includes(r) && document.querySelector(`.${r}`) !== null);
      assert.deepEqual(others, [], `${name}: no other library component in the document`);
      assert.deepEqual(rec.styles(), [], `${name}: added on render (does it call useAriaStyleMarker itself, on its root element?)`);
      assert.ok(document.head.querySelector(`meta#${MARKER_ID}`) !== null, `${name}: meta#${MARKER_ID} in the head`);
      await operate(container);
      assert.deepEqual(rec.styles(), [], `${name}: added while operated`);
      unmount();
      assert.deepEqual(rec.styleWrites, [], `${name}: setAttribute('style', ...)`);
    } finally {
      marker.stop();
      rec.stop();
    }
  }
});

test('ui-csp (e): canary: with its marker call neutralized, an icon inside a bare React Aria Button lets React Aria insert its <style>; its own call is kept', () => {
  for (const [root, kept] of [['pklnx-other', false], ['pklnx-icon', true]]) {
    freshHead();
    const rec = recorder(document);
    const marker = onlyOwnMarker(root);
    try {
      render(h(Aria.Button, { 'aria-label': 'Suchen' }, h(ui.SearchIcon)));
      assert.deepEqual(rec.styles(), kept ? [] : [`STYLE#${MARKER_ID}`], `root ${root}`);
      assert.deepEqual(marker.calls, kept ? { own: 1, neutralized: [] } : { own: 0, neutralized: ['pklnx-icon'] }, `root ${root}`);
    } finally {
      marker.stop();
      rec.stop();
    }
  }
  assert.equal(Object.getOwnPropertyDescriptor(Node.prototype, 'ownerDocument').get.name, 'get ownerDocument', 'restored');
});

test('ui-csp (a): every overlay, opened from its trigger, operated with the keyboard and closed, adds no <style> or <link> and writes no style attribute', async () => {
  const fx = fixtures(ui, h);
  const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
  const sheet = () => de(h(ui.DialogTrigger, null, h(ui.Button, null, 'Umbenennen'), h(ui.Dialog, { title: 'Ordner umbenennen', presentation: 'sheet', actions: h(ui.Button, null, 'Sichern') }, 'Text')));
  const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  for (const [name, fixture, overlay] of [['Popover', fx.Popover[0], '.pklnx-popover'], ['Menu', fx.MenuTrigger[0], '.pklnx-menu'], ['Dialog', fx.DialogTrigger[0], '.pklnx-dialog--dialog'], ['sheet', sheet, '.pklnx-dialog--sheet'], ['Select', fx.Select[0], '.pklnx-popover--select']]) {
    freshHead();
    const rec = recorder(document);
    try {
      const { container, unmount } = render(fixture());
      const user = userEvent.setup();
      await user.click(container.querySelector('button'));
      assert.ok(document.querySelector(overlay) !== null, `${name}: open (${overlay})`);
      await user.keyboard('{ArrowDown}{ArrowUp}{End}{Home}');
      await user.tab();
      await user.tab({ shift: true });
      await user.keyboard('{Escape}');
      await frame();
      assert.ok(document.querySelector(overlay) === null, `${name}: closed`);
      assert.deepEqual(rec.styles(), [], `${name}: added while open`);
      assert.ok(document.head.querySelector(`meta#${MARKER_ID}`) !== null, `${name}: the marker`);
      unmount();
      assert.deepEqual(rec.styleWrites, [], `${name}: setAttribute('style', ...)`);
    } finally {
      rec.stop();
    }
  }
});

test('ui-csp (a): a consumer\'s own React Aria pressable next to a library component in the same commit inserts no <style> either', () => {
  freshHead();
  const rec = recorder(document);
  try {
    render(h('div', null, h(Aria.Button, null, 'Eigener Button'), h(ui.Card, null, 'Bibliothek')));
    assert.deepEqual(rec.styles(), []);
  } finally {
    rec.stop();
  }
});

test('ui-csp (a): a component rendered into another document (an iframe\'s) puts the marker into that document\'s head', () => {
  freshHead();
  const other = document.implementation.createHTMLDocument('frame');
  const host = other.createElement('div');
  other.body.appendChild(host);
  const rec = recorder(other);
  try {
    render(h(ui.Button, null, 'Im Rahmen'), { container: host });
    assert.ok(other.head.querySelector(`meta#${MARKER_ID}`), 'the marker is in the other document');
    assert.ok(document.head.querySelector(`#${MARKER_ID}`) === null, 'and not in the main document');
    assert.deepEqual(rec.styles(), [], 'no <style> in the other document');
  } finally {
    rec.stop();
  }
});

test('ui-csp (b): canary: a bare React Aria Button in a fresh document inserts exactly one style#react-aria-pressable-style', () => {
  freshHead();
  const rec = recorder(document);
  try {
    render(h(Aria.Button, null, 'Ohne Bibliothek'));
    assert.deepEqual(rec.styles(), [`STYLE#${MARKER_ID}`]);
    assert.equal(document.head.firstElementChild.id, MARKER_ID, 'prepended to the head');
  } finally {
    rec.stop();
  }
});

test('ui-csp (b): once the marker is removed, the next bare React Aria pressable inserts the style again', async () => {
  freshHead();
  const rec = recorder(document);
  try {
    // The library Button stays mounted (same place, same key), so no library effect runs again.
    const { rerender } = render(h('div', null, h(ui.Button, { key: 'a' }, 'A')));
    assert.deepEqual(rec.styles(), []);
    document.head.querySelector(`#${MARKER_ID}`).remove();
    await act(async () => rerender(h('div', null, h(ui.Button, { key: 'a' }, 'A'), h(Aria.Button, { key: 'b' }, 'B'))));
    assert.deepEqual(rec.styles(), [`STYLE#${MARKER_ID}`], 'the marker has to stay');
  } finally {
    rec.stop();
  }
});

test('ui-csp (c): React Aria\'s usePress has the marker\'s id and the pressable rule of ui/pklnx-ui.css, word for word', () => {
  const src = read('node_modules/react-aria/dist/private/interactions/usePress.mjs');
  const id = /\$STYLE_ID = '([^']+)';/.exec(src)?.[1];
  const attr = /\$PRESSABLE_ATTRIBUTE = '([^']+)';/.exec(src)?.[1];
  assert.equal(id, MARKER_ID, 'the style id React Aria checks');
  assert.equal(attr, 'data-react-aria-pressable');
  assert.match(src, /ownerDocument\.getElementById\(\$\w+\$var\$STYLE_ID\)\) return;/, 'React Aria skips the insertion when an element with the id exists');
  assert.match(src, /process\.env\.NODE_ENV === 'test'\) return;/, 'and under NODE_ENV=test');
  const template = /style\.textContent = `([\s\S]*?)`\.trim\(\);/.exec(src)?.[1];
  assert.ok(template, 'the style text');
  const rule = template.replace(/\$\{\$\w+\$var\$PRESSABLE_ATTRIBUTE\}/, attr).trim();
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  assert.equal(norm(rule), '@layer { [data-react-aria-pressable] { touch-action: pan-x pan-y pinch-zoom; } }');
  const css = read('ui/pklnx-ui.css');
  assert.ok(norm(css).includes(norm(rule)), 'ui/pklnx-ui.css ships the rule as React Aria writes it');
  // In an anonymous layer (ready decision 7125415570, item 3), as React Aria's own.
  const parsed = parseCss(css);
  const own = parsed.rules.filter((r) => r.decls.some((d) => d.prop === 'touch-action'));
  assert.equal(own.length, 1);
  assert.equal(own[0].selector, `[${attr}]`);
  assert.deepEqual(own[0].decls, [{ prop: 'touch-action', value: 'pan-x pan-y pinch-zoom', important: false }]);
  const layer = parsed.atRules.find((a) => a.name === 'layer' && a.prelude === '' && a.line <= own[0].line);
  assert.ok(layer, 'inside an anonymous @layer');
  assert.equal(parsed.atRules.filter((a) => a.name === 'layer').length, 1, 'the only @layer of the file');
});

test('ui-csp (d): no ui/ module imports TokenField', () => {
  const walk = (dir) => readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  const files = walk('ui').filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 10);
  for (const f of files) assert.doesNotMatch(read(f), /\bToken(Field|Input)\b|adoptedStyleSheets|CSSStyleSheet/, f);
});
