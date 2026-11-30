// The feedback of part 6 of #4 (TagGroup with Tag, Notification, ToastRegion with createToastQueue,
// ProgressBar, Spinner, Skeleton with SkeletonShape): keyboard use as React Aria implements it (Tab into a
// tag group, the arrow keys, Home and End, Delete and Backspace removing a tag, Space selecting one; Tab to a
// notification's action and close button; F6 into the toast region, Enter on a toast's close button and the
// focus going back), accessible names and roles, the live regions (a notification's `status` or `alert`, a
// toast's `alertdialog` with its `alert` content), the value of a progress bar, `aria-busy` of a skeleton, the
// built-in strings in German and English, refs under the repository's React 18.3, and the animations under
// reduced motion. Runs the built ui/index.js, what the package ships; user events through
// @testing-library/user-event in jsdom (scripts/ui-dom.mjs), no browser, no network. A toast's timeout is
// checked with node:test's mock timers (the test moves the clock; it never waits for time). DOM nodes are
// compared with ===, never handed to assert (its message would inspect the whole jsdom graph).
import './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as ui from '../ui/index.js';
import { parseCss } from './css-selectors.mjs';

const h = React.createElement;
const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
const en = (el) => h(ui.I18nProvider, { locale: 'en-US' }, el);
const same = (a, b, message) => assert.ok(a === b, message);
const label = (el) => (el ? `${el.tagName.toLowerCase()} ${el.getAttribute('role') || ''} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40)}"` : 'null');
const focused = () => label(document.activeElement);
const byIds = (ids) => (ids || '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent ?? `#${id} missing`).join(' ');

// ------------------------------------------------------------------ TagGroup and Tag

function tagApp(props = {}, tags = ['Rechnung', 'Steuer 2026', 'Reise']) {
  return de(h('div', null,
    h(ui.Button, null, 'Davor'),
    h(ui.TagGroup, { label: 'Etiketten', ...props }, tags.map((t) => h(ui.Tag, { key: t, id: t }, t))),
    h(ui.Button, null, 'Danach'),
  ));
}

test('TagGroup: a grid named by its label, one row per tag named by its label; the description describes it', () => {
  render(tagApp({ description: 'Entfernen mit Entf' }));
  const grid = screen.getByRole('grid', { name: 'Etiketten' });
  const group = grid.closest('.pklnx-tag-group');
  assert.ok(group !== null, 'the grid lies in the group');
  assert.ok(grid.classList.contains('pklnx-tag-group__list'));
  const rows = within(grid).getAllByRole('row');
  assert.deepEqual(rows.map((r) => r.textContent), ['Rechnung', 'Steuer 2026', 'Reise']);
  assert.ok(rows.every((r) => r.classList.contains('pklnx-tag')));
  assert.equal(byIds(grid.getAttribute('aria-describedby')), 'Entfernen mit Entf');
  assert.ok(document.querySelector('.pklnx-tag__remove') === null, 'no remove button without onRemove');
});

test('TagGroup: Tab enters at the first tag and leaves to the next control; the arrow keys, Home and End move', async () => {
  render(tagApp());
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  assert.equal(focused(), 'div row "Rechnung"');
  const moves = [];
  for (const key of ['{ArrowRight}', '{ArrowRight}', '{ArrowLeft}', '{End}', '{Home}']) {
    await user.keyboard(key);
    moves.push(document.activeElement.textContent);
  }
  assert.deepEqual(moves, ['Steuer 2026', 'Reise', 'Steuer 2026', 'Reise', 'Rechnung']);
  await user.tab();
  assert.equal(focused(), 'button  "Danach"', 'Tab leaves the group');
});

test('TagGroup: with onRemove, Delete and Backspace remove the focused tag, and each tag has a remove button named "Entfernen" and its tag', async () => {
  const removed = [];
  function App() {
    const [tags, setTags] = React.useState(['Rechnung', 'Steuer 2026', 'Reise']);
    return tagApp({ onRemove: (keys) => { removed.push([...keys]); setTags(tags.filter((t) => !keys.has(t))); } }, tags);
  }
  render(h(App));
  const buttons = document.querySelectorAll('.pklnx-tag__remove');
  assert.equal(buttons.length, 3);
  assert.deepEqual([...buttons].map((b) => b.getAttribute('aria-label')), ['Entfernen', 'Entfernen', 'Entfernen']);
  // React Aria labels each button by itself and its tag: the accessible name.
  for (const t of ['Rechnung', 'Steuer 2026', 'Reise']) same(screen.getByRole('button', { name: `Entfernen ${t}` }).closest('.pklnx-tag'), screen.getByRole('row', { name: t }), `the remove button of ${t}`);
  assert.ok([...buttons].every((b) => b.querySelector('svg').getAttribute('aria-hidden') === 'true'), 'the x is hidden');
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  await user.keyboard('{ArrowRight}{Delete}');
  assert.deepEqual(removed, [['Steuer 2026']]);
  assert.deepEqual(screen.getAllByRole('row').map((r) => r.textContent), ['Rechnung', 'Reise']);
  assert.ok(document.activeElement.classList.contains('pklnx-tag'), 'the focus stays on a tag');
  await user.keyboard('{Backspace}');
  assert.equal(removed.length, 2, 'Backspace removes too');
  await user.click(document.querySelector('.pklnx-tag__remove'));
  assert.equal(removed.length, 3, 'the remove button removes');
  assert.equal(screen.queryAllByRole('row').length, 0);
});

test('TagGroup: with onRemove the x is out of the tab order: Tab from a tag leaves the group to the next control (it has no ring)', async () => {
  render(tagApp({ onRemove: () => {} }));
  const buttons = [...document.querySelectorAll('.pklnx-tag__remove')];
  assert.equal(buttons.length, 3);
  assert.deepEqual(buttons.map((b) => b.getAttribute('tabindex')), ['-1', '-1', '-1'], 'no remove button is in the tab order');
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  assert.equal(focused(), 'div row "Rechnung"');
  await user.tab();
  assert.equal(focused(), 'button  "Danach"', 'Tab from a tag reaches the next control after the group');
  await user.tab({ shift: true });
  assert.equal(focused(), 'div row "Rechnung"', 'Shift+Tab comes back to the tag, not to its x');
});

test('TagGroup: without onRemove no tag allows removing: no x, and Delete and Backspace leave the tags', async () => {
  render(tagApp());
  assert.equal(document.querySelectorAll('.pklnx-tag__remove').length, 0);
  assert.equal(document.querySelectorAll('.pklnx-tag[data-allows-removing]').length, 0);
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  await user.keyboard('{Delete}{Backspace}');
  assert.equal(screen.getAllByRole('row').length, 3);
});

test('TagGroup: with selectionMode, Space and a press select tags (onSelectionChange); a disabled tag is skipped', async () => {
  const changes = [];
  render(de(h(ui.TagGroup, { 'aria-label': 'Filter', selectionMode: 'multiple', onSelectionChange: (keys) => changes.push([...keys].sort()) },
    h(ui.Tag, { id: 'pdf' }, 'PDF'), h(ui.Tag, { id: 'zip', isDisabled: true }, 'Archive'), h(ui.Tag, { id: 'img' }, 'Bilder'))));
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard(' ');
  await user.keyboard('{ArrowRight}');
  assert.equal(document.activeElement.textContent, 'Bilder', 'the disabled tag is skipped');
  await user.keyboard(' ');
  assert.deepEqual(changes, [['pdf'], ['img', 'pdf']]);
  const pdf = screen.getByRole('row', { name: 'PDF' });
  assert.equal(pdf.getAttribute('aria-selected'), 'true');
  assert.ok(pdf.hasAttribute('data-selected'));
  await user.click(pdf);
  assert.deepEqual(changes.at(-1), ['img'], 'a press deselects');
});

test('Tag: textValue names a tag whose label is not a string (React Aria warns without it); English remove label under en-US', () => {
  const warned = [];
  const { warn } = console;
  console.warn = (...a) => warned.push(a.join(' '));
  try {
    render(en(h(ui.TagGroup, { 'aria-label': 'Labels', onRemove: () => {} }, h(ui.Tag, { id: 'a', textValue: 'Invoice' }, h('b', null, 'Invoice')))));
  } finally {
    console.warn = warn;
  }
  assert.deepEqual(warned, [], 'React Aria reads the textValue');
  const row = screen.getByRole('row');
  assert.equal(row.textContent, 'Invoice');
  assert.equal(document.querySelector('.pklnx-tag__remove').getAttribute('aria-label'), 'Remove');
});

test('TagGroup and Tag: the ref reaches the group element and the tag element', () => {
  const group = React.createRef();
  const tag = React.createRef();
  render(de(h(ui.TagGroup, { ref: group, 'aria-label': 'Etiketten' }, h(ui.Tag, { ref: tag, id: 'a' }, 'Rechnung'))));
  assert.ok(group.current instanceof HTMLElement && group.current.classList.contains('pklnx-tag-group'));
  same(tag.current, screen.getByRole('row'), 'the tag ref is the row');
});

// ------------------------------------------------------------------ Notification

test('Notification: role status for info and success, alert for warning and danger (live regions); the status word and the message are inside', () => {
  const cases = [['info', 'status', 'Hinweis'], ['success', 'status', 'Erfolg'], ['warning', 'alert', 'Warnung'], ['danger', 'alert', 'Fehler'], ['oops', 'status', 'Hinweis'], [undefined, 'status', 'Hinweis']];
  for (const [status, role, word] of cases) {
    const { unmount } = render(de(h(ui.Notification, { status }, 'Der Speicher ist fast voll.')));
    const region = screen.getByRole(role);
    assert.ok(region.classList.contains('pklnx-notification'), `${status}: the notification is the live region`);
    assert.ok(region.classList.contains(`pklnx-notification--${['success', 'warning', 'danger'].includes(status) ? status : 'info'}`), `${status}: its class`);
    assert.equal(region.textContent, `${word} Der Speicher ist fast voll.`, `${status}: the word, then the message`);
    assert.equal(region.querySelector('.pklnx-notification__status').textContent, word);
    assert.equal(region.querySelector('.pklnx-notification__icon').getAttribute('aria-hidden'), 'true', `${status}: the icon is hidden (the word says it)`);
    assert.equal(region.querySelectorAll('svg').length, 1, `${status}: one icon`);
    unmount();
  }
});

test('Notification: the status words in English; statusLabel overrides the word', () => {
  const { unmount } = render(en(h('div', null, ['info', 'success', 'warning', 'danger'].map((s) => h(ui.Notification, { key: s, status: s }, 'Text')))));
  assert.deepEqual([...document.querySelectorAll('.pklnx-notification__status')].map((e) => e.textContent), ['Info', 'Success', 'Warning', 'Error']);
  unmount();
  render(de(h(ui.Notification, { status: 'danger', statusLabel: 'Verbindung' }, 'Der Server antwortet nicht.')));
  assert.equal(screen.getByRole('alert').textContent, 'Verbindung Der Server antwortet nicht.');
});

test('Notification: Tab reaches the action, then the close button ("Schließen"), which calls onClose with Enter and with a press', async () => {
  let closed = 0;
  const actions = [];
  render(de(h('div', null,
    h(ui.Button, null, 'Davor'),
    h(ui.Notification, { status: 'warning', action: h(ui.Button, { variant: 'plain', onPress: () => actions.push('clean') }, 'Aufräumen'), onClose: () => { closed++; } }, 'Der Speicher ist fast voll.'),
  )));
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  assert.equal(focused(), 'button  "Aufräumen"');
  await user.keyboard('{Enter}');
  assert.deepEqual(actions, ['clean']);
  await user.tab();
  assert.equal(focused(), 'button  "Schließen"');
  await user.keyboard('{Enter}');
  assert.equal(closed, 1);
  await user.click(screen.getByRole('button', { name: 'Schließen' }));
  assert.equal(closed, 2);
  // The close button lies inside the live region, after the message.
  const alert = screen.getByRole('alert');
  assert.ok(alert.contains(screen.getByRole('button', { name: 'Schließen' })));
});

test('Notification: without onClose there is no close button; closeLabel names it; the ref reaches the element', () => {
  const ref = React.createRef();
  const { unmount } = render(de(h(ui.Notification, { ref }, 'Text')));
  assert.equal(screen.queryAllByRole('button').length, 0);
  assert.ok(ref.current instanceof HTMLElement && ref.current.getAttribute('role') === 'status');
  unmount();
  render(en(h(ui.Notification, { onClose: () => {}, closeLabel: 'Dismiss' }, 'Text')));
  assert.ok(screen.getByRole('button', { name: 'Dismiss' }));
});

test('Notification: a message that changes stays in the same live region (so the change is read)', async () => {
  function App() {
    const [n, setN] = React.useState(1);
    return de(h('div', null, h(ui.Button, { onPress: () => setN(n + 1) }, 'Mehr'), h(ui.Notification, null, `${n} neue Nachrichten`)));
  }
  render(h(App));
  const region = screen.getByRole('status');
  await userEvent.setup().click(screen.getByRole('button', { name: 'Mehr' }));
  same(screen.getByRole('status'), region, 'the same element');
  assert.equal(region.textContent, 'Hinweis 2 neue Nachrichten');
});

// ------------------------------------------------------------------ ToastRegion and createToastQueue

const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));

test('ToastRegion: nothing while the queue is empty; a toast appears in a landmark region named by React Aria ("1 Benachrichtigung.")', async () => {
  const queue = ui.createToastQueue();
  render(de(h(ui.ToastRegion, { queue })));
  assert.ok(document.querySelector('.pklnx-toast-region') === null, 'no region without toasts');
  await act(async () => { queue.add({ status: 'success', title: 'Gesendet', description: 'Die Nachricht ist unterwegs.' }); });
  const region = screen.getByRole('region');
  assert.ok(region.classList.contains('pklnx-toast-region'));
  assert.equal(region.getAttribute('aria-label'), '1 Benachrichtigung.');
  same(region.parentElement, document.body, 'at the end of <body> (a portal)');
});

test('ToastRegion: a toast is an alertdialog labelled by its status word and title and described by its description; its content is an alert (read when it appears)', async () => {
  const queue = ui.createToastQueue();
  render(de(h(ui.ToastRegion, { queue })));
  await act(async () => { queue.add({ status: 'danger', title: 'Nicht gesendet', description: 'Der Anhang ist zu groß.' }); });
  const toast = screen.getByRole('alertdialog');
  assert.ok(toast.classList.contains('pklnx-toast') && toast.classList.contains('pklnx-toast--danger'));
  assert.equal(byIds(toast.getAttribute('aria-labelledby')), 'Fehler Nicht gesendet');
  assert.equal(byIds(toast.getAttribute('aria-describedby')), 'Der Anhang ist zu groß.');
  const content = within(toast).getByRole('alert');
  assert.equal(content.getAttribute('aria-atomic'), 'true');
  assert.equal(content.getAttribute('aria-hidden'), null, 'visible to assistive technology once shown');
  assert.equal(content.querySelector('.pklnx-toast__icon').getAttribute('aria-hidden'), 'true');
  assert.ok(within(toast).getByRole('button', { name: 'Schließen' }).classList.contains('pklnx-toast__close'));
});

test('ToastRegion: F6 moves the focus to the region, Tab to the toast and its close button; Enter on the close button closes the toast and the focus returns to where it was', async () => {
  const queue = ui.createToastQueue();
  render(de(h('div', null, h(ui.Button, null, 'Senden'), h(ui.ToastRegion, { queue }))));
  const user = userEvent.setup();
  await user.tab();
  assert.equal(focused(), 'button  "Senden"');
  await act(async () => { queue.add({ status: 'success', title: 'Gesendet' }); });
  await user.keyboard('{F6}');
  same(document.activeElement, screen.getByRole('region'), `F6: the region has the focus: ${focused()}`);
  // The keyboard focus is visible: React Aria marks the region, and the stylesheet rings its toasts then
  // (ui-states, FOCUS "ToastRegion").
  assert.equal(screen.getByRole('region').getAttribute('data-focus-visible'), 'true', 'F6: the region is data-focus-visible');
  await user.tab();
  same(document.activeElement, screen.getByRole('alertdialog'), `Tab: the toast has the focus: ${focused()}`);
  await user.tab();
  assert.equal(focused(), 'button  "Schließen"');
  await user.keyboard('{Enter}');
  await frame();
  assert.ok(document.querySelector('.pklnx-toast') === null, 'closed');
  assert.equal(focused(), 'button  "Senden"', 'the focus is back');
});

test('ToastRegion: a press on the close button closes; queue.close closes by key; onClose runs', async () => {
  const queue = ui.createToastQueue();
  const closed = [];
  render(de(h(ui.ToastRegion, { queue })));
  let a;
  let b;
  await act(async () => {
    a = queue.add({ title: 'Eins' }, { onClose: () => closed.push('a') });
    b = queue.add({ title: 'Zwei' }, { onClose: () => closed.push('b') });
  });
  assert.equal(typeof a, 'string');
  assert.deepEqual(screen.getAllByRole('alertdialog').map((t) => byIds(t.getAttribute('aria-labelledby'))), ['Hinweis Zwei', 'Hinweis Eins'], 'the newest first in the DOM (the CSS reverses the column)');
  await act(async () => { queue.close(b); });
  assert.deepEqual(closed, ['b']);
  await userEvent.setup().click(screen.getByRole('button', { name: 'Schließen' }));
  assert.deepEqual(closed, ['b', 'a']);
  assert.ok(document.querySelector('.pklnx-toast-region') === null);
});

test('ToastRegion: at most three toasts at a time by default (maxVisibleToasts changes it); the next one shows when one closes', async () => {
  const queue = ui.createToastQueue();
  render(de(h(ui.ToastRegion, { queue })));
  const keys = [];
  await act(async () => { for (const n of [1, 2, 3, 4]) keys.push(queue.add({ title: `Nr. ${n}` })); });
  assert.equal(screen.getAllByRole('alertdialog').length, 3);
  await act(async () => { queue.close(keys[3]); });
  assert.deepEqual(screen.getAllByRole('alertdialog').map((t) => t.querySelector('.pklnx-toast__heading').textContent), ['Nr. 3', 'Nr. 2', 'Nr. 1']);
  const one = ui.createToastQueue({ maxVisibleToasts: 1 });
  render(de(h(ui.ToastRegion, { queue: one, className: 'second' })));
  await act(async () => { one.add({ title: 'A' }); one.add({ title: 'B' }); });
  assert.equal(document.querySelectorAll('.second .pklnx-toast').length, 1);
});

test('ToastRegion: a toast with a timeout closes by itself when its time is up (the clock is moved, not waited for)', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const queue = ui.createToastQueue();
  render(de(h(ui.ToastRegion, { queue })));
  await act(async () => { queue.add({ status: 'success', title: 'Gesendet' }, { timeout: 5000 }); });
  assert.equal(screen.getAllByRole('alertdialog').length, 1);
  await act(async () => { t.mock.timers.tick(4999); });
  assert.equal(screen.getAllByRole('alertdialog').length, 1, 'still there before its time');
  await act(async () => { t.mock.timers.tick(1); });
  assert.equal(screen.queryAllByRole('alertdialog').length, 0, 'closed after 5000 ms');
});

test('ToastRegion: English strings under en-US; a queue not made by createToastQueue is refused; the ref reaches the region', async () => {
  const queue = ui.createToastQueue();
  const ref = React.createRef();
  render(en(h(ui.ToastRegion, { queue, ref })));
  await act(async () => { queue.add({ status: 'warning', title: 'Storage almost full' }); });
  assert.equal(screen.getByRole('region').getAttribute('aria-label'), '1 notification.');
  assert.equal(byIds(screen.getByRole('alertdialog').getAttribute('aria-labelledby')), 'Warning Storage almost full');
  assert.ok(screen.getByRole('button', { name: 'Close' }));
  same(ref.current, screen.getByRole('region'), 'the ref is the region');
  const { error } = console;
  console.error = () => {};
  try {
    assert.throws(() => render(h(ui.ToastRegion, { queue: { add() {}, close() {} } })), /not a queue of createToastQueue/);
  } finally {
    console.error = error;
  }
});

// ------------------------------------------------------------------ ProgressBar and Spinner

test('ProgressBar: a progressbar named by its label, with its value, the localized value text and the bar at that width', () => {
  const ref = React.createRef();
  render(de(h(ui.ProgressBar, { ref, label: 'Hochladen', value: 40 })));
  const bar = screen.getByRole('progressbar', { name: 'Hochladen' });
  same(ref.current, bar, 'the ref is the progress bar');
  assert.deepEqual(['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'].map((a) => bar.getAttribute(a)), ['40', '0', '100', '40\u00a0%'], 'German: a no-break space before the percent sign');
  assert.equal(bar.querySelector('.pklnx-progress__value').textContent, '40\u00a0%');
  assert.equal(bar.querySelector('.pklnx-progress__bar').style.width, '40%');
  assert.ok(!bar.classList.contains('pklnx-progress--indeterminate'));
});

test('ProgressBar: maxValue and valueLabel; showValueLabel={false} hides the value text; English formatting under en-US', () => {
  const { unmount } = render(de(h(ui.ProgressBar, { label: 'Speicher', value: 4.2, maxValue: 5, valueLabel: '4,2 GB von 5 GB' })));
  const bar = screen.getByRole('progressbar', { name: 'Speicher' });
  assert.equal(bar.getAttribute('aria-valuetext'), '4,2 GB von 5 GB');
  assert.equal(bar.querySelector('.pklnx-progress__value').textContent, '4,2 GB von 5 GB');
  assert.equal(Math.round(parseFloat(bar.querySelector('.pklnx-progress__bar').style.width) * 1000) / 1000, 84, 'the bar: 4.2 of 5');
  unmount();
  const second = render(en(h(ui.ProgressBar, { 'aria-label': 'Upload', value: 150, showValueLabel: false })));
  const clamped = screen.getByRole('progressbar', { name: 'Upload' });
  assert.equal(clamped.getAttribute('aria-valuetext'), '100%', 'clamped to maxValue, English format');
  assert.ok(clamped.querySelector('.pklnx-progress__value') === null && clamped.querySelector('.pklnx-progress__header') === null);
  second.unmount();
});

test('ProgressBar: indeterminate has no value and no value text; its bar has no width of its own', () => {
  render(de(h(ui.ProgressBar, { label: 'Synchronisieren', isIndeterminate: true })));
  const bar = screen.getByRole('progressbar', { name: 'Synchronisieren' });
  assert.equal(bar.getAttribute('aria-valuenow'), null);
  assert.equal(bar.getAttribute('aria-valuetext'), null);
  assert.ok(bar.classList.contains('pklnx-progress--indeterminate'));
  assert.ok(bar.querySelector('.pklnx-progress__value') === null);
  assert.equal(bar.querySelector('.pklnx-progress__bar').style.width, '');
});

test('Spinner: an indeterminate progressbar named "Wird geladen" / "Loading"; aria-label overrides it; sizes; the drawing is hidden', () => {
  const ref = React.createRef();
  const { unmount } = render(de(h(ui.Spinner, { ref })));
  const spinner = screen.getByRole('progressbar', { name: 'Wird geladen' });
  same(ref.current, spinner, 'the ref is the progress bar');
  assert.equal(spinner.getAttribute('aria-valuenow'), null);
  assert.ok(spinner.classList.contains('pklnx-spinner--m'));
  assert.equal(spinner.querySelector('svg').getAttribute('aria-hidden'), 'true');
  unmount();
  render(en(h('div', null, h(ui.Spinner, { size: 'l' }), h(ui.Spinner, { size: 'xl', 'aria-label': 'Loading messages' }), h('span', { id: 'own' }, 'Mail'), h(ui.Spinner, { size: 's', 'aria-labelledby': 'own' }))));
  const all = screen.getAllByRole('progressbar');
  assert.deepEqual(all.map((s) => s.getAttribute('aria-label') ?? byIds(s.getAttribute('aria-labelledby'))), ['Loading', 'Loading messages', 'Mail']);
  assert.deepEqual(all.map((s) => [...s.classList].find((c) => /--/.test(c))), ['pklnx-spinner--l', 'pklnx-spinner--m', 'pklnx-spinner--s']);
});

// ------------------------------------------------------------------ Skeleton and SkeletonShape

test('Skeleton: while loading the container is aria-busy, says "Wird geladen" and hides its shapes; then it draws the content in the same element', async () => {
  const ref = React.createRef();
  function App() {
    const [loading, setLoading] = React.useState(true);
    return de(h('div', null,
      h(ui.Button, { onPress: () => setLoading(false) }, 'Fertig'),
      h(ui.Skeleton, { ref, isLoading: loading, shapes: [h(ui.SkeletonShape, { key: 'c', variant: 'circle' }), h(ui.SkeletonShape, { key: 't', lines: 3 })] }, h('p', null, 'Drei neue Nachrichten')),
    ));
  }
  render(h(App));
  const box = ref.current;
  assert.ok(box instanceof HTMLElement && box.classList.contains('pklnx-skeleton'));
  assert.equal(box.getAttribute('aria-busy'), 'true');
  assert.equal(box.querySelector('.pklnx-skeleton__label').textContent, 'Wird geladen');
  const shapes = box.querySelector('.pklnx-skeleton__shapes');
  assert.equal(shapes.getAttribute('aria-hidden'), 'true');
  assert.equal(shapes.querySelectorAll('.pklnx-skeleton-shape').length, 4, 'a circle and three lines');
  assert.ok(screen.queryByText('Drei neue Nachrichten') === null, 'the content waits');
  await userEvent.setup().click(screen.getByRole('button', { name: 'Fertig' }));
  same(ref.current, box, 'the same element');
  assert.equal(box.getAttribute('aria-busy'), null, 'aria-busy goes');
  assert.ok(box.querySelector('.pklnx-skeleton-shape') === null && box.querySelector('.pklnx-skeleton__label') === null);
  assert.equal(box.textContent, 'Drei neue Nachrichten');
});

test('Skeleton: label overrides the loading text; English under en-US', () => {
  const { unmount } = render(de(h(ui.Skeleton, { label: 'Nachrichten werden geladen' })));
  assert.equal(document.querySelector('.pklnx-skeleton__label').textContent, 'Nachrichten werden geladen');
  unmount();
  render(en(h(ui.Skeleton)));
  assert.equal(document.querySelector('.pklnx-skeleton__label').textContent, 'Loading');
});

test('SkeletonShape: variants, lines (the last one shorter, by the CSS), width and height as px numbers or CSS lengths; always hidden; the ref reaches it', () => {
  const ref = React.createRef();
  render(h('div', null,
    h(ui.SkeletonShape, { ref, variant: 'circle', width: 40, height: 40 }),
    h(ui.SkeletonShape, { variant: 'rect', height: '6rem' }),
    h(ui.SkeletonShape, { lines: 3, width: '60%', height: 10 }),
    h(ui.SkeletonShape, { variant: 'cloud' }),
  ));
  assert.ok(ref.current.classList.contains('pklnx-skeleton-shape--circle'));
  assert.deepEqual([ref.current.style.width, ref.current.style.height], ['40px', '40px']);
  const rect = document.querySelector('.pklnx-skeleton-shape--rect');
  assert.equal(rect.style.height, '6rem');
  const lines = document.querySelector('.pklnx-skeleton-lines');
  assert.equal(lines.style.width, '60%');
  assert.deepEqual([...lines.children].map((c) => [c.className, c.style.height]), Array(3).fill(['pklnx-skeleton-shape pklnx-skeleton-shape--text', '10px']));
  assert.equal(document.querySelectorAll('.pklnx-skeleton-shape--text').length, 4, 'an unknown variant draws a text line');
  for (const el of document.querySelectorAll('.pklnx-skeleton-shape, .pklnx-skeleton-lines')) {
    assert.ok(el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]') !== null, `${el.className}: hidden`);
  }
});

// ------------------------------------------------------------------ motion

// The rules of ui/pklnx-ui.css: every animation's duration is a motion token (0ms under reduced motion,
// theme/pklnx.css), and every animation that runs without end (the spinner, the indeterminate bar, the
// skeleton's pulse) is switched off under `prefers-reduced-motion: reduce` (plan, part 6: "no animation
// under reduced motion").
test('motion: every animation of the stylesheet takes its duration from a motion token, and every endless one stops under reduced motion', () => {
  const css = readFileSync(new URL('../ui/pklnx-ui.css', import.meta.url), 'utf8');
  const rules = parseCss(css).rules;
  const animated = rules.filter((r) => !r.media && r.decls.some((d) => d.prop === 'animation'));
  assert.ok(animated.length >= 8, 'the animations are read');
  for (const r of animated) {
    const value = r.decls.find((d) => d.prop === 'animation').value;
    assert.match(value, /var\(--pklnx-duration-(fast|base|sheet)\)/, `${r.selector}: ${value}`);
  }
  const endless = animated.filter((r) => /\binfinite\b/.test(r.decls.find((d) => d.prop === 'animation').value)).map((r) => r.selector).sort();
  assert.deepEqual(endless, ['.pklnx-progress--indeterminate .pklnx-progress__bar', '.pklnx-skeleton-shape', '.pklnx-spinner__svg']);
  const reduced = rules.filter((r) => /prefers-reduced-motion:\s*reduce/.test(r.media ?? ''));
  for (const sel of endless) {
    assert.ok(reduced.some((r) => r.selector === sel && r.decls.some((d) => d.prop === 'animation' && d.value === 'none')), `${sel}: animation: none under reduced motion`);
  }
  // The indeterminate bar stands in the middle of the track when it does not move.
  assert.ok(reduced.some((r) => r.selector === '.pklnx-progress--indeterminate .pklnx-progress__bar' && r.decls.some((d) => d.prop === 'left' && d.value === '30%')));
  // The checker against a stylesheet without the reduced-motion rule of the spinner.
  const without = parseCss(css.replace(/@media \(prefers-reduced-motion: reduce\) \{\s*\.pklnx-spinner__svg \{\s*animation: none;\s*\}\s*\}/, ''));
  assert.ok(!without.rules.some((r) => /prefers-reduced-motion/.test(r.media ?? '') && r.selector === '.pklnx-spinner__svg'), 'the rule is found by the pattern above');
});
