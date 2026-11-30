// React Aria's iOS scroll lock under a CSP `style-src 'self'` (pklnx/design-system-legacy#92, plan A8 and "Tests",
// CSP; decision Q-P7: no hash in a consumer's CSP, a strict `style-src 'self'` stays, so the <style>
// below stays blocked there and the library's static `overscroll-behavior: contain` rules are the
// mitigation). Its own file, so
// `node --test` runs it in its own process: React Aria caches the platform at its first look (outside
// NODE_ENV=test), and its Sheet module reads it at import, so navigator.platform and the user agent are
// set to an iPhone's before React Aria and the library are imported.
//   (a) Opening each modal overlay of the library (Dialog, the sheet, Menu, Popover, Select; part 5: the
//       sidebar's drawer and the AccountSwitcher's menu; part 7: the DatePicker's calendar) inserts exactly one
//       <style>, with exactly React Aria's `overscroll-behavior: contain` text, and nothing else; closing
//       it removes the <style> again. This is what a browser with `style-src 'self'` refuses (one console
//       violation per opening on iPhone and iPad). Part 7 adds its overlay (DatePicker).
//   (b) React Aria's source (react-aria/dist/private/overlays/usePreventScroll.mjs) still has that text and
//       no id guard, so a bump that changes it fails here and reopens A8.
//   (c) ui/pklnx-ui.css sets `overscroll-behavior: contain` on every scroll container the overlays draw
//       (OVERLAY_SCROLLERS), and on every other rule of the file that makes an element scroll.
import { dom } from './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCss, splitTopLevel } from './css-selectors.mjs';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
for (const [key, value] of [['platform', 'iPhone'], ['userAgent', IPHONE], ['maxTouchPoints', 5]]) {
  Object.defineProperty(dom.window.navigator, key, { get: () => value, configurable: true });
}
const { default: React } = await import('react');
const { act, render, screen } = await import('@testing-library/react');
const { default: userEvent } = await import('@testing-library/user-event');
const { isIOS, isWebKit } = await import('react-aria/private/utils/platform');
const ui = await import('../ui/index.js');
const { MARKER_ID } = await import('../ui/internal/useAriaStyleMarker.js');

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const h = React.createElement;
const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));

// React Aria's scroll-lock rule, as usePreventScroll.mjs writes it (whitespace aside).
const IOS_STYLE = '@layer { * { overscroll-behavior: contain; } }';
// The scroll containers of the overlays: the popover card (Popover, Menu and the list of a Select, the
// AccountSwitcher's menu), the body of a dialog or sheet, and the sidebar (in the drawer, part 5; the same
// element scrolls in place above the breakpoint). Part 7 adds its own (calendar).
const OVERLAY_SCROLLERS = ['.pklnx-popover', '.pklnx-dialog__body', '.pklnx-sidebar'];

test('ui-csp-ios: NODE_ENV is not `test`, and React Aria sees an iPhone with WebKit', () => {
  assert.notEqual(process.env.NODE_ENV, 'test');
  assert.equal(isIOS(), true, 'isIOS');
  assert.equal(isWebKit(), true, 'isWebKit');
});

// Every <style> and <link> added to the document while `fn` runs, as [tag, text].
async function added(fn) {
  const records = [];
  const observer = new MutationObserver((list) => records.push(...list));
  observer.observe(document, { childList: true, subtree: true });
  try {
    await fn();
  } finally {
    records.push(...observer.takeRecords());
    observer.disconnect();
  }
  const out = [];
  for (const r of records) for (const n of r.addedNodes) {
    if (n.nodeType !== 1) continue;
    for (const e of [n, ...n.querySelectorAll('style, link')]) if (/^(STYLE|LINK)$/.test(e.tagName)) out.push([e.tagName, norm(e.textContent)]);
  }
  return out;
}
const headStyles = () => [...document.head.querySelectorAll('style, link')].map((e) => [e.tagName, norm(e.textContent)]);

const OVERLAYS = [
  ['Dialog', () => de(h(ui.DialogTrigger, null, h(ui.Button, null, 'Öffnen'), h(ui.Dialog, { title: 'Ordner umbenennen', presentation: 'dialog' }, h('p', null, 'Text'))))],
  ['Dialog as a sheet', () => de(h(ui.DialogTrigger, null, h(ui.Button, null, 'Öffnen'), h(ui.Dialog, { title: 'Ordner umbenennen', presentation: 'sheet' }, h('p', null, 'Text'))))],
  ['Dialog with presentation auto (the centred dialog: the matchMedia stub reports a wide screen; the sheet has its own case)', () => de(h(ui.DialogTrigger, null, h(ui.Button, null, 'Öffnen'), h(ui.Dialog, { title: 'Ordner umbenennen' }, h('p', null, 'Text'))))],
  ['Menu', () => de(h(ui.MenuTrigger, null, h(ui.Button, null, 'Öffnen'), h(ui.Menu, null, h(ui.MenuItem, { id: 'a' }, 'Archivieren'), h(ui.MenuItem, { id: 'b' }, 'Löschen'))))],
  ['Popover', () => de(h(ui.DialogTrigger, null, h(ui.Button, null, 'Öffnen'), h(ui.Popover, { 'aria-label': 'Info' }, h('p', null, 'Text'))))],
  // The Select's trigger is named by its value and its label ("Element wählen Öffnen").
  ['Select', () => de(h(ui.Select, { label: 'Öffnen' }, h(ui.SelectItem, { id: 'a' }, 'Archiv'), h(ui.SelectItem, { id: 'b' }, 'Belege')))],
  // Part 5. The drawer's button is named by `openLabel`; the AccountSwitcher's card by the chosen account.
  ['NavigationSidebar drawer', () => de(h(ui.NavigationSidebar, { 'aria-label': 'Postfächer', presentation: 'drawer', openLabel: 'Öffnen' }, h(ui.NavigationSection, { title: 'Mail' }, h(ui.NavigationLink, { href: '#inbox', isCurrent: true }, 'Posteingang'))))],
  ['AccountSwitcher', () => de(h(ui.AccountSwitcher, { accounts: [{ id: 'a', name: 'Öffnen' }, { id: 'b', name: 'Arbeit' }], defaultValue: 'a' }))],
  // Part 7. The calendar button is named "Kalender" and by the field's label.
  ['DatePicker', () => de(h(ui.DatePicker, { label: 'Öffnen', defaultValue: '2026-11-24' }))],
];
const OPEN_OVERLAY = '.pklnx-dialog, .pklnx-popover, .pklnx-drawer';
const OPENER = /Öffnen$/;

for (const [name, app] of OVERLAYS) {
  test(`ui-csp-ios (a): opening the ${name} inserts exactly React Aria's overscroll <style> and nothing else; closing removes it`, async () => {
    for (const el of [...document.head.childNodes]) el.remove();
    const { unmount } = render(app());
    assert.deepEqual(headStyles(), [], 'no <style> while closed (the pressable marker holds)');
    assert.ok(document.head.querySelector(`meta#${MARKER_ID}`) !== null, 'the marker is in the head');
    const user = userEvent.setup();
    const opened = await added(async () => {
      await user.click(screen.getByRole('button', { name: OPENER }));
      // On iOS React Aria waits two animation frames for the on-screen keyboard before a modal counts as
      // entered (utils/runAfterKeyboard.mjs; the sheet defers its focus until then).
      await frame();
      await frame();
    });
    assert.ok(document.querySelector(OPEN_OVERLAY) !== null, `${name}: the overlay is open`);
    assert.deepEqual(opened, [['STYLE', IOS_STYLE]], `${name}: exactly one <style>, React Aria's scroll lock`);
    assert.deepEqual(headStyles(), [['STYLE', IOS_STYLE]], 'it sits in the head');
    const closed = await added(async () => {
      await user.keyboard('{Escape}');
      await frame();
    });
    assert.ok(document.querySelector(OPEN_OVERLAY) === null, `${name}: closed`);
    assert.deepEqual(closed, [], 'nothing is added on close');
    assert.deepEqual(headStyles(), [], 'closing removes the <style>');
    unmount();
  });
}

test('ui-csp-ios (b): React Aria\'s usePreventScroll writes that text on iOS WebKit, with no id guard and no opt-out', () => {
  const src = read('node_modules/react-aria/dist/private/overlays/usePreventScroll.mjs');
  const template = /style\.textContent = `([\s\S]*?)`\.trim\(\);/.exec(src)?.[1];
  assert.ok(template, 'the style text');
  assert.equal(norm(template), IOS_STYLE);
  // (assert.ok on booleans: a failing assert.match would print the whole source.)
  assert.ok(src.includes("document.createElement('style')") && src.includes('document.head.prepend(style)'), 'a <style> prepended to the head');
  assert.ok(!src.includes('getElementById'), 'no id guard (unlike the pressable rule, a marker cannot stop it)');
  const alias = (name) => new RegExp(`\\b${name} as (\\$[\\w$]+)`).exec(src)?.[1];
  const [ios, webkit] = [alias('isIOS'), alias('isWebKit')];
  assert.ok(ios && webkit, 'usePreventScroll imports isIOS and isWebKit');
  const branch = `if ((0, ${ios})() && (0, ${webkit})()) `;
  const at = src.indexOf(branch);
  assert.ok(at > 0 && /^\$\w+\$var\$restore = \$\w+\$var\$preventScrollMobileWebKit\(\);/.test(src.slice(at + branch.length)), 'the <style> path runs only on iOS with WebKit');
  const options = /function \$\w+\$export\$\w+\(options = \{\}\) \{\s*let \{ ([^}]*) \} = options;/.exec(src)?.[1];
  assert.equal(options, 'isDisabled: isDisabled, UNSTABLE_overrideFocus: UNSTABLE_overrideFocus', 'its only options: no opt-out of the <style>');
});

test('ui-csp-ios (c): ui/pklnx-ui.css sets overscroll-behavior: contain on every overlay scroll container, and on every rule that scrolls', () => {
  const rules = parseCss(read('ui/pklnx-ui.css')).rules.filter((r) => !r.media && r.parents.length === 0);
  const decl = (selector, prop) => {
    let value;
    for (const r of rules) if (splitTopLevel(r.selector, ',').includes(selector)) for (const d of r.decls) if (d.prop === prop) value = d.value;
    return value;
  };
  for (const sel of OVERLAY_SCROLLERS) {
    assert.equal(decl(sel, 'overflow'), 'auto', `${sel} is a scroll container`);
    assert.equal(decl(sel, 'overscroll-behavior'), 'contain', `${sel}: overscroll-behavior: contain`);
  }
  // Every rule that makes an element scroll contains its overscroll too.
  const scrolling = rules.filter((r) => r.decls.some((d) => /^overflow(-[xy])?$/.test(d.prop) && /\b(auto|scroll)\b/.test(d.value)));
  assert.ok(scrolling.length >= OVERLAY_SCROLLERS.length);
  for (const r of scrolling) assert.ok(r.decls.some((d) => d.prop === 'overscroll-behavior' && d.value === 'contain'), `${r.selector}: scrolls without overscroll-behavior: contain`);
  assert.deepEqual(scrolling.map((r) => r.selector).sort(), [...OVERLAY_SCROLLERS].sort(), 'the list names every scroll container of the file');
});

test('ui-csp-ios (c): each opened overlay draws its scroll container', async () => {
  const user = userEvent.setup();
  for (const [name, app, selector] of [['Popover', OVERLAYS[4][1], '.pklnx-popover'], ['Menu', OVERLAYS[3][1], '.pklnx-popover'], ['Dialog', OVERLAYS[0][1], '.pklnx-dialog__body'], ['sheet', OVERLAYS[1][1], '.pklnx-dialog__body'], ['Select', OVERLAYS[5][1], '.pklnx-popover--select'], ['drawer', OVERLAYS[6][1], '.pklnx-drawer .pklnx-sidebar'], ['AccountSwitcher', OVERLAYS[7][1], '.pklnx-popover--menu'], ['DatePicker', OVERLAYS[8][1], '.pklnx-popover--calendar']]) {
    const { unmount } = render(app());
    await user.click(screen.getByRole('button', { name: OPENER }));
    assert.ok(document.querySelector(selector) !== null, `${name}: ${selector}`);
    unmount();
  }
});
