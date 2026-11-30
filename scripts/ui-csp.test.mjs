// The library under a CSP `style-src 'self'` (pklnx/design-system-legacy#92, plan A8 and "Tests", CSP). Its own file,
// so `node --test` runs it in its own process with a fresh jsdom (scripts/ui-dom.mjs).
//   (a) every fixture of ui-a11y (scripts/ui-fixtures.mjs), rendered and operated in a fresh document,
//       adds no <style> and no <link> element and writes no `style` attribute (setAttribute), and the
//       head holds the marker meta#react-aria-pressable-style; so does every overlay (part 3, the
//       Select of part 4, the drawer and the AccountSwitcher's menu of part 5, the DatePicker's calendar of part 7)
//       opened from its trigger,
//       operated and closed; so does a toast (part 6) added to a mounted region, closed and added again; a
//       component rendered into another
//       document (an iframe's) puts the marker into that document. (React Aria's iOS scroll-lock <style>: ui-csp-ios.test.mjs.)
//   (e) every exported component alone (issue 125; scripts/ui-fixtures.mjs, isolated): with only a bare React
//       Aria pressable inside or next to it and no other library component (but the parts it always draws
//       inside itself, its `inside` list), it adds no <style> and the head holds the marker; an export
//       without such a check (or an exemption with its reason) fails. Meanwhile every marker call the
//       component did not make itself is neutralized, with or without an element (onlyOwnMarker attributes
//       each call to the component function that made it), so no part it draws (an icon on its `inside`
//       list, a library trigger or collection item) can set the marker in its place; at least one call of
//       its own is required, on its root element, or without an element for an entry marked `elementless`
//       (a trigger, a collection item). A component that does not call useAriaStyleMarker itself fails,
//       whatever it draws.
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

// Neutralizes every call of useAriaStyleMarker but the ones made by the component under test, with or
// without an element, without changing ui/. Each call is attributed to the component function that made it:
// the hook's first statement is `useRef(null)`, so while this runs React's hook dispatcher gets a test-only
// useRef that, when the caller below React's useRef is ui/internal/useAriaStyleMarker.js, takes the frame
// below the hook (the component: its module and function name) and gives the hook's ref object an accessor
// for `current`. The hook's layout effect reads `own.current` and passes `own.current.ownerDocument`, or
// `document` when the ref holds no element (a trigger's call, a collection item's), to ensureMarker, which
// does nothing without a document. That read, made by the hook module, decides the call: for a call by
// `owner` it returns what the ref holds (kept); for any other it returns `{ ownerDocument: null }`
// (neutralized), whether the ref holds an element or not.
// `owner` is `<module path from the repository root>#<function name>`, e.g. `ui/Menu.js#MenuTrigger`.
// `calls.own` and `calls.neutralized` list the decided calls as { by, element, cls }: the caller, whether the
// ref held an element, and that element's class attribute (null without one).
// React 18 (the devDependency the tests run on) keeps its dispatcher in ReactCurrentDispatcher.current.
const MARKER_MODULE = new URL('../ui/internal/useAriaStyleMarker.js', import.meta.url).href;
const DISPATCHER = React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?.ReactCurrentDispatcher;
// The frames below `fn` (the function that called it first), at most `n`.
function framesBelow(fn, n) {
  const { prepareStackTrace, stackTraceLimit } = Error;
  const at = {};
  try {
    Error.prepareStackTrace = (_, frames) => frames;
    Error.stackTraceLimit = n;
    Error.captureStackTrace(at, fn);
    return at.stack;
  } finally {
    Error.prepareStackTrace = prepareStackTrace;
    Error.stackTraceLimit = stackTraceLimit;
  }
}
const callerId = (frame) => `${path.relative(ROOT, fileURLToPath(frame.getFileName())).split(path.sep).join('/')}#${frame.getFunctionName()}`;
function onlyOwnMarker(owner) {
  assert.ok(DISPATCHER && Object.hasOwn(DISPATCHER, 'current'), 'React 18\'s ReactCurrentDispatcher (the hook dispatcher onlyOwnMarker instruments)');
  const original = Object.getOwnPropertyDescriptor(DISPATCHER, 'current');
  const calls = { own: [], neutralized: [] };
  const patched = new Map();
  const refs = new WeakSet();
  const attribute = (ref, by) => {
    let value = ref.current;
    let decided = null;
    Object.defineProperty(ref, 'current', {
      configurable: true,
      enumerable: true,
      set(v) { value = v; },
      get: function readCurrent() {
        if (framesBelow(readCurrent, 1)[0]?.getFileName() !== MARKER_MODULE) return value;
        if (decided === null) {
          const element = value !== null && value !== undefined;
          const call = { by, element, cls: element && typeof value.getAttribute === 'function' ? value.getAttribute('class') : null };
          decided = by === owner ? 'own' : 'neutralized';
          calls[decided].push(call);
        }
        return decided === 'own' ? value : { ownerDocument: null };
      },
    });
  };
  const wrap = (dispatcher) => {
    if (!dispatcher || typeof dispatcher.useRef !== 'function' || patched.has(dispatcher)) return;
    const useRef = dispatcher.useRef;
    patched.set(dispatcher, useRef);
    dispatcher.useRef = function useRefOnlyOwnMarker(initial) {
      const ref = useRef.call(this, initial);
      if (refs.has(ref)) return ref;
      // React's useRef, the hook, the component that called the hook.
      const [, hook, component] = framesBelow(useRefOnlyOwnMarker, 3);
      if (hook?.getFileName() === MARKER_MODULE && component) {
        refs.add(ref);
        attribute(ref, callerId(component));
      }
      return ref;
    };
  };
  let dispatcherNow = original.value;
  wrap(dispatcherNow);
  Object.defineProperty(DISPATCHER, 'current', {
    configurable: true,
    enumerable: original.enumerable,
    get: () => dispatcherNow,
    set(d) {
      wrap(d);
      dispatcherNow = d;
    },
  });
  return {
    calls,
    stop() {
      Object.defineProperty(DISPATCHER, 'current', { ...original, value: dispatcherNow });
      for (const [dispatcher, useRef] of patched) dispatcher.useRef = useRef;
    },
  };
}
// The owner of each export's own marker call: `<module>#<function name>` of the export itself (a forwardRef's
// render function), found among the modules of ui/. The named icons and Icon draw SvgIcon, which makes their
// call (ICON_OWNER).
const ICON_OWNER = 'ui/internal/SvgIcon.js#SvgIcon';
async function ownerOf(name, icons) {
  if (name === 'Icon' || icons.includes(name)) return ICON_OWNER;
  const fn = ui[name].render ?? ui[name];
  const found = [];
  for (const f of readdirSync(path.join(ROOT, 'ui')).filter((f) => f.endsWith('.js') && f !== 'index.js')) {
    const mod = await import(new URL(`../ui/${f}`, import.meta.url).href);
    if (Object.values(mod).includes(ui[name])) found.push(`ui/${f}#${fn.name}`);
  }
  assert.equal(found.length, 1, `${name}: defined in exactly one module of ui/ (${found.join(', ')})`);
  return found[0];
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
  const table = isolated(h, Aria, { createToastQueue: ui.createToastQueue });
  const icons = ICONS.map(iconComponentName);
  assert.deepEqual(Object.keys(ui).filter((n) => !icons.includes(n) && !Object.hasOwn(table, n) && !Object.hasOwn(ISOLATION_EXEMPT, n)), [], 'exports without a check of their own');
  assert.deepEqual([...Object.keys(table), ...Object.keys(ISOLATION_EXEMPT)].filter((n) => !(n in ui)), [], 'entries that are no export');
  assert.deepEqual(Object.keys(table).filter((n) => Object.hasOwn(ISOLATION_EXEMPT, n)), [], 'checked and exempt at once');
  // A component whose own call has no element says so in its entry (`elementless`, with the reason); a trigger
  // (root null) draws no element and must say so too.
  assert.deepEqual(Object.entries(table).filter(([, e]) => e.root === null && typeof e.elementless !== 'string').map(([n]) => n), [], 'triggers without `elementless`');
  const cases = [
    ...Object.entries(table).flatMap(([name, { root, inside = [], elementless, fixtures: list }]) => list.map((f, i) => [`${name} alone, fixture ${i}`, name, root, () => f(ui[name]), inside, elementless])),
    ...icons.map((n) => [`${n} alone`, n, 'pklnx-icon', () => h(Aria.Button, { 'aria-label': n }, h(ui[n])), [], undefined]),
  ];
  const roots = [...new Set([...Object.values(table).map((e) => e.root).filter(Boolean), 'pklnx-icon'])];
  assert.ok(cases.length > 70 && roots.length >= 10, 'the table is read');
  const classes = (call, name) => {
    assert.equal(typeof call.cls, 'string', `${name}: a neutralized element without a class attribute (the call of ${call.by})`);
    return call.cls.split(/\s+/);
  };
  for (const [name, exported, root, fixture, inside, elementless] of cases) {
    const owner = await ownerOf(exported, icons);
    freshHead();
    const rec = recorder(document);
    const marker = onlyOwnMarker(owner);
    try {
      const { container, unmount } = render(fixture());
      if (root) assert.ok(document.querySelector(`.${root}`) !== null, `${name}: draws .${root}`);
      // Its own call is there (else the component does not call useAriaStyleMarker itself, or onlyOwnMarker no
      // longer sees the hook's calls): on its root element, or, for an entry with `elementless`, without one.
      assert.ok(marker.calls.own.length >= 1, `${name}: no marker call of its own (${owner}); neutralized: ${marker.calls.neutralized.map((c) => c.by).join(', ') || 'none'}`);
      if (elementless !== undefined) assert.deepEqual(marker.calls.own.filter((c) => c.element), [], `${name}: \`elementless\`, but its own call has an element (the entry is out of date)`);
      else assert.ok(marker.calls.own.some((c) => c.element && typeof c.cls === 'string' && c.cls.split(/\s+/).includes(root)), `${name}: its own call is on its .${root} element (${JSON.stringify(marker.calls.own)})`);
      // The parts it always draws inside itself are there, inside its root (else the entry is out of date),
      // and their marker calls were neutralized (else onlyOwnMarker no longer sees the hook's call).
      for (const r of inside) assert.ok(document.querySelector(`.${root} .${r}`) !== null, `${name}: draws .${r} inside .${root}`);
      for (const r of inside) assert.ok(marker.calls.neutralized.some((c) => c.element && classes(c, name).includes(r)), `${name}: the marker call of .${r} is neutralized`);
      const others = roots.filter((r) => r !== root && !inside.includes(r) && document.querySelector(`.${r}`) !== null);
      assert.deepEqual(others, [], `${name}: no other library component in the document`);
      assert.deepEqual(rec.styles(), [], `${name}: added on render (does it call useAriaStyleMarker itself?)`);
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

test('ui-csp (e): canary: with its marker call neutralized, an icon inside a bare React Aria Button lets React Aria insert its <style>; its own call is kept', async () => {
  const icon = { by: ICON_OWNER, element: true, cls: 'pklnx-icon' };
  assert.equal(await ownerOf('SearchIcon', ICONS.map(iconComponentName)), ICON_OWNER);
  for (const [owner, kept] of [[await ownerOf('Card', []), false], [ICON_OWNER, true]]) {
    freshHead();
    const rec = recorder(document);
    const marker = onlyOwnMarker(owner);
    try {
      const { unmount } = render(h(Aria.Button, { 'aria-label': 'Suchen' }, h(ui.SearchIcon)));
      assert.deepEqual(rec.styles(), kept ? [] : [`STYLE#${MARKER_ID}`], `owner ${owner}`);
      assert.deepEqual(marker.calls, kept ? { own: [icon], neutralized: [] } : { own: [], neutralized: [icon] }, `owner ${owner}`);
      unmount();
    } finally {
      marker.stop();
      rec.stop();
    }
  }
  assert.equal(Object.getOwnPropertyDescriptor(DISPATCHER, 'current').get, undefined, 'restored');
});

// The element-less calls (a review finding of PR 26, probe P2): a component without a marker call of its own
// (Bare, a stand-in) around a library MenuTrigger with a bare React Aria Button, and the library MenuItems of an
// open menu inside it. With only Bare's calls kept, the trigger's and the items' calls (no element) are
// neutralized and React Aria inserts its <style>; with the trigger as the owner its call is kept, without an
// element, and the items' calls are neutralized.
test('ui-csp (e): canary: the element-less marker calls of a library trigger and its items are neutralized too, unless they are the owner\'s', async () => {
  function Bare({ children }) {
    return h('div', { className: 'bare' }, children);
  }
  const trigger = await ownerOf('MenuTrigger', []);
  const item = await ownerOf('MenuItem', []);
  assert.match(trigger, /^ui\/Menu\.js#MenuTrigger\d*$/);
  assert.match(item, /^ui\/Menu\.js#MenuItem\d*$/);
  const fixture = (open) => h(Bare, null, h(ui.MenuTrigger, { defaultOpen: open }, h(Aria.Button, null, 'Mehr'), h(Aria.Popover, null, h(Aria.Menu, { 'aria-label': 'Aktionen' }, h(ui.MenuItem, { id: 'a' }, 'Archivieren'), h(ui.MenuItem, { id: 'd' }, 'Löschen')))));
  const by = (calls) => calls.map((c) => `${c.by}${c.element ? ' (element)' : ''}`).sort();
  for (const [owner, open, styles, own, neutralized] of [
    ['scripts/ui-csp.test.mjs#Bare', false, [`STYLE#${MARKER_ID}`], [], [trigger]],
    ['scripts/ui-csp.test.mjs#Bare', true, [`STYLE#${MARKER_ID}`], [], [item, item, trigger]],
    [trigger, true, [], [trigger], [item, item]],
  ]) {
    freshHead();
    const rec = recorder(document);
    const marker = onlyOwnMarker(owner);
    try {
      const { unmount } = render(fixture(open));
      assert.ok(document.querySelector('.bare') !== null && (!open || document.querySelectorAll('.pklnx-menu-item').length === 2), `owner ${owner}, open ${open}: drawn`);
      assert.deepEqual(rec.styles(), styles, `owner ${owner}, open ${open}`);
      assert.deepEqual(by(marker.calls.own), own, `owner ${owner}, open ${open}: kept`);
      assert.deepEqual(by(marker.calls.neutralized), neutralized, `owner ${owner}, open ${open}: neutralized`);
      unmount();
    } finally {
      marker.stop();
      rec.stop();
    }
  }
  // Once stopped, nothing is neutralized: the dispatcher's useRef is React's again.
  freshHead();
  const rec = recorder(document);
  try {
    render(fixture(false));
    assert.deepEqual(rec.styles(), [], 'restored: the trigger sets the marker');
  } finally {
    rec.stop();
  }
});

test('ui-csp (a): every overlay, opened from its trigger, operated with the keyboard and closed, adds no <style> or <link> and writes no style attribute', async () => {
  const fx = fixtures(ui, h);
  const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
  const sheet = () => de(h(ui.DialogTrigger, null, h(ui.Button, null, 'Umbenennen'), h(ui.Dialog, { title: 'Ordner umbenennen', presentation: 'sheet', actions: h(ui.Button, null, 'Sichern') }, 'Text')));
  const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  for (const [name, fixture, overlay] of [['Popover', fx.Popover[0], '.pklnx-popover'], ['Menu', fx.MenuTrigger[0], '.pklnx-menu'], ['Dialog', fx.DialogTrigger[0], '.pklnx-dialog--dialog'], ['sheet', sheet, '.pklnx-dialog--sheet'], ['Select', fx.Select[0], '.pklnx-popover--select'], ['drawer', fx.NavigationSidebar[1], '.pklnx-drawer'], ['AccountSwitcher', fx.AccountSwitcher[0], '.pklnx-account-switcher__menu'], ['DatePicker', fx.DatePicker[1], '.pklnx-popover--calendar']]) {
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

test('ui-csp (a): a toast added to a mounted, empty ToastRegion, focused, closed with the keyboard and added again, adds no <style> or <link> and writes no style attribute (part 6)', async () => {
  freshHead();
  const rec = recorder(document);
  try {
    const queue = ui.createToastQueue();
    const { unmount } = render(h(ui.I18nProvider, { locale: 'de-DE' }, h(ui.ToastRegion, { queue })));
    assert.ok(document.querySelector('.pklnx-toast-region') === null, 'empty: no region');
    await act(async () => { queue.add({ status: 'warning', title: 'Speicher', description: 'Fast voll.' }); });
    assert.ok(document.querySelector('.pklnx-toast') !== null, 'the toast');
    const user = userEvent.setup();
    await user.keyboard('{F6}');
    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');
    assert.ok(document.querySelector('.pklnx-toast') === null, 'closed');
    await act(async () => { queue.add({ status: 'success', title: 'Gesendet' }); });
    assert.deepEqual(rec.styles(), []);
    assert.ok(document.head.querySelector(`meta#${MARKER_ID}`) !== null, 'the marker');
    unmount();
    assert.deepEqual(rec.styleWrites, [], 'setAttribute(\'style\', ...)');
  } finally {
    rec.stop();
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
