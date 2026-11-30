// The overlays of part 3 of #4 (Popover, Menu with MenuTrigger, MenuItem, MenuSection and MenuSeparator,
// Dialog with DialogTrigger and its sheet presentation): keyboard use as React Aria implements it
// (opening, arrow keys, Home and End, typeahead, Escape, focus returning to the trigger, focus staying
// inside an open dialog or sheet), selection, dismissing, `presentation`, the built-in close label, and
// refs under the repository's React 18.3 (pklnx/design-system-legacy#107, coordinator note: part 2's components read `ref` as a prop,
// which React 18 drops). Runs the built ui/index.js, what the package ships; user events through
// @testing-library/user-event in jsdom (scripts/ui-dom.mjs), no browser, no network.
// React Aria returns the focus to the trigger in an animation frame after an overlay closes; the tests
// wait for that frame (a signal), never for a time. DOM nodes are compared with ===, never handed to
// assert (its message would inspect the whole jsdom graph).
import { media } from './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as ui from '../ui/index.js';
import { COMPACT_QUERY } from '../ui/internal/useMediaQuery.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const h = React.createElement;
const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
const same = (a, b, message) => assert.ok(a === b, message);
const name = (el) => (el ? `${el.tagName.toLowerCase()} ${el.getAttribute('role') || ''} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40)}"` : 'null');
const focused = () => name(document.activeElement);
// The next animation frame, inside act: React Aria restores the focus in one.
const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));

// Records console.warn and console.error while `fn` runs.
async function quiet(fn) {
  const logged = [];
  const { warn, error } = console;
  console.warn = (...a) => logged.push(`warn: ${a.join(' ')}`);
  console.error = (...a) => logged.push(`error: ${a.join(' ')}`);
  try {
    await fn();
  } finally {
    console.warn = warn;
    console.error = error;
  }
  return logged;
}

// ------------------------------------------------------------------ Popover

function popoverApp(props = {}) {
  return de(h('div', null,
    h(ui.Button, null, 'Davor'),
    h(ui.DialogTrigger, props.trigger, h(ui.Button, null, 'Speicher'), h(ui.Popover, { 'aria-label': 'Speicherplatz', ...props.popover }, h('p', null, '4,2 GB von 5 GB belegt'), h(ui.Button, null, 'Verwalten'), h(ui.Button, { variant: 'plain' }, 'Mehr erfahren'))),
    h(ui.Button, null, 'Danach'),
  ));
}

test('Popover: Enter on the trigger opens it as a named dialog in the popover card; Tab stays inside; Escape closes and the focus returns to the trigger', async () => {
  render(popoverApp());
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Speicher' });
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  await user.tab();
  await user.tab();
  same(document.activeElement, trigger, 'Tab reaches the trigger');
  await user.keyboard('{Enter}');
  const dialog = screen.getByRole('dialog', { name: 'Speicherplatz' });
  assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  assert.ok(dialog.classList.contains('pklnx-popover__dialog'));
  assert.ok(dialog.parentElement.classList.contains('pklnx-popover') && dialog.parentElement.classList.contains('pklnx-popover--dialog'), 'the dialog lies in the popover card');
  assert.ok(dialog.contains(document.activeElement), `the focus moved into the popover (${focused()})`);
  const visited = [];
  for (let i = 0; i < 4; i++) {
    await user.tab();
    visited.push(focused());
    assert.ok(dialog.contains(document.activeElement), `Tab ${i + 1} stays inside (${focused()})`);
  }
  assert.deepEqual(visited, ['button  "Verwalten"', 'button  "Mehr erfahren"', 'button  "Verwalten"', 'button  "Mehr erfahren"']);
  await user.tab({ shift: true });
  assert.ok(dialog.contains(document.activeElement), 'Shift+Tab stays inside');
  await user.keyboard('{Escape}');
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'Escape closes');
  same(document.activeElement, trigger, `the focus returns to the trigger (${focused()})`);
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
});

test('Popover: Space opens it too, a press outside closes it; its content can be a function of close', async () => {
  const closed = [];
  render(de(h('div', null,
    h(ui.DialogTrigger, { onOpenChange: (open) => closed.push(open) }, h(ui.Button, null, 'Info'), h(ui.Popover, { 'aria-label': 'Hinweis' }, ({ close }) => h(ui.Button, { onPress: close }, 'Verstanden'))),
    h('p', null, 'Außerhalb'),
  )));
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard(' ');
  assert.ok(screen.getByRole('dialog', { name: 'Hinweis' }), 'Space opens');
  await user.click(screen.getByRole('button', { name: 'Verstanden' }));
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'close() from the content closes it');
  await user.click(screen.getByRole('button', { name: 'Info' }));
  assert.ok(screen.getByRole('dialog'));
  await user.click(document.body);
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'a press outside closes it');
  assert.deepEqual(closed, [true, false, true, false]);
});

// ------------------------------------------------------------------ Menu

function menuApp(props = {}) {
  return de(h('div', null,
    h(ui.MenuTrigger, props.trigger, h(ui.Button, { icon: h(ui.EllipsisIcon), 'aria-label': 'Mehr' }),
      h(ui.Menu, { 'aria-label': 'Aktionen', onAction: props.onAction, ...props.menu },
        h(ui.MenuSection, { title: 'Ablage' },
          h(ui.MenuItem, { id: 'archive', icon: h(ui.ArchiveIcon), shortcut: '⌘A' }, 'Archivieren'),
          h(ui.MenuItem, { id: 'move', icon: h(ui.FolderIcon) }, 'Verschieben'),
          h(ui.MenuItem, { id: 'copy', icon: h(ui.CopyIcon), isDisabled: true }, 'Kopieren')),
        h(ui.MenuSeparator),
        h(ui.MenuItem, { id: 'labels', textValue: 'Etiketten' }, h('span', null, 'Etiketten')),
        h(ui.MenuItem, { id: 'delete', variant: 'danger', icon: h(ui.Trash2Icon), shortcut: '⌫' }, 'Löschen'))),
    h(ui.Button, null, 'Danach'),
  ));
}

test('Menu: ArrowDown on the trigger opens it on the first item; arrows, Home, End and typeahead move; Enter acts, closes and returns the focus', async () => {
  const logged = await quiet(() => menuKeyboard());
  assert.deepEqual(logged, [], 'nothing is logged (React Aria scrolls the focused item into view)');
});

async function menuKeyboard() {
  const actions = [];
  render(menuApp({ onAction: (k) => actions.push(k) }));
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Mehr' });
  assert.equal(trigger.getAttribute('aria-haspopup'), 'true');
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  await user.tab();
  await user.keyboard('{ArrowDown}');
  // Inside a MenuTrigger React Aria names the menu after its trigger (aria-labelledby).
  const menu = screen.getByRole('menu', { name: 'Mehr' });
  assert.equal(menu.getAttribute('aria-labelledby'), trigger.id);
  assert.ok(menu.classList.contains('pklnx-menu') && menu.closest('.pklnx-popover.pklnx-popover--menu'), 'the menu lies in the popover card');
  assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  assert.equal(focused(), 'div menuitem "Archivieren⌘A"', 'ArrowDown opens on the first item');
  await user.keyboard('{ArrowDown}');
  assert.equal(focused(), 'div menuitem "Verschieben"');
  await user.keyboard('{ArrowDown}');
  assert.equal(focused(), 'div menuitem "Etiketten"', 'the disabled item is skipped');
  await user.keyboard('{ArrowUp}');
  assert.equal(focused(), 'div menuitem "Verschieben"');
  await user.keyboard('{End}');
  assert.equal(focused(), 'div menuitem "Löschen⌫"', 'End');
  await user.keyboard('{Home}');
  assert.equal(focused(), 'div menuitem "Archivieren⌘A"', 'Home');
  await user.keyboard('e');
  assert.equal(focused(), 'div menuitem "Etiketten"', 'typeahead finds the item by its textValue');
  // React Aria joins the letters typed within a second into one search; a new menu starts a new one.
  await user.keyboard('{Escape}');
  await frame();
  await user.keyboard('{ArrowDown}');
  await user.keyboard('l');
  assert.equal(focused(), 'div menuitem "Löschen⌫"', 'typeahead by the label');
  const item = document.activeElement;
  assert.equal(item.getAttribute('data-focused'), 'true');
  assert.equal(item.getAttribute('data-focus-visible'), 'true');
  await user.keyboard('{Enter}');
  await frame();
  assert.deepEqual(actions, ['delete']);
  assert.ok(screen.queryByRole('menu') === null, 'Enter closes the menu');
  same(document.activeElement, trigger, `the focus returns to the trigger (${focused()})`);
}

test('Menu: ArrowUp opens on the last item, Enter and Space open on the first; Escape closes and returns the focus', async () => {
  render(menuApp());
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: 'Mehr' });
  await user.tab();
  await user.keyboard('{ArrowUp}');
  assert.equal(focused(), 'div menuitem "Löschen⌫"', 'ArrowUp opens on the last item');
  await user.keyboard('{Escape}');
  await frame();
  assert.ok(screen.queryByRole('menu') === null, 'Escape closes');
  same(document.activeElement, trigger, 'the focus returns to the trigger');
  for (const key of ['{Enter}', ' ']) {
    await user.keyboard(key);
    assert.ok(screen.getByRole('menu'), `${key} opens`);
    assert.equal(focused(), 'div menuitem "Archivieren⌘A"', `${key} opens on the first item`);
    await user.keyboard('{Escape}');
    await frame();
    same(document.activeElement, trigger);
  }
});

test('Menu: icons are hidden, the shortcut describes its item, a section is a named group, the separator a separator, the danger item has its class', async () => {
  render(menuApp({ trigger: { defaultOpen: true } }));
  const archive = screen.getByRole('menuitem', { name: 'Archivieren' });
  assert.ok(archive.classList.contains('pklnx-menu-item') && archive.classList.contains('pklnx-menu-item--with-icon'));
  assert.equal(archive.querySelector('.pklnx-menu-item__icon').getAttribute('aria-hidden'), 'true');
  assert.equal(archive.querySelector('.pklnx-menu-item__icon svg').getAttribute('aria-hidden'), 'true');
  const kbd = archive.querySelector('kbd.pklnx-menu-item__shortcut');
  assert.ok(kbd && kbd.textContent === '⌘A', 'the shortcut is a <kbd>');
  assert.ok((archive.getAttribute('aria-describedby') || '').split(' ').includes(kbd.id), 'and describes the item');
  assert.ok(archive.querySelector('.pklnx-menu-item__check') === null, 'no check mark without a selection');
  const group = screen.getByRole('group', { name: 'Ablage' });
  assert.ok(group.contains(archive));
  assert.ok(group.querySelector('.pklnx-menu-section__header'), 'the header names the section');
  assert.equal(screen.getAllByRole('separator').length, 1);
  assert.ok(screen.getByRole('separator').classList.contains('pklnx-menu-separator'));
  assert.ok(screen.getByRole('menuitem', { name: 'Löschen' }).classList.contains('pklnx-menu-item--danger'));
  assert.equal(screen.getByRole('menuitem', { name: 'Kopieren' }).getAttribute('aria-disabled'), 'true');
});

test('Menu: single selection is a radio set with a check mark; Enter selects and closes', async () => {
  const changes = [];
  render(de(h(ui.MenuTrigger, null, h(ui.Button, null, 'Sortieren'),
    h(ui.Menu, { 'aria-label': 'Sortierung', selectionMode: 'single', defaultSelectedKeys: ['date'], onSelectionChange: (keys) => changes.push([...keys].join('+')) },
      h(ui.MenuItem, { id: 'date' }, 'Datum'), h(ui.MenuItem, { id: 'sender' }, 'Absender'), h(ui.MenuItem, { id: 'size' }, 'Größe')))));
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard('{Enter}');
  const items = screen.getAllByRole('menuitemradio');
  assert.deepEqual(items.map((i) => [i.textContent, i.getAttribute('aria-checked'), i.hasAttribute('data-selected')]), [['Datum', 'true', true], ['Absender', 'false', false], ['Größe', 'false', false]]);
  for (const i of items) assert.ok(i.querySelector('.pklnx-menu-item__check svg'), `${i.textContent}: a check mark slot (shown by CSS when selected)`);
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  await frame();
  assert.deepEqual(changes, ['size']);
  assert.ok(screen.queryByRole('menu') === null, 'a single selection closes the menu');
});

test('Menu: multiple selection is a checkbox set; Space toggles and the menu stays open; a section can carry its own selection', async () => {
  const changes = [];
  const sectionChanges = [];
  render(de(h(ui.MenuTrigger, null, h(ui.Button, null, 'Ansicht'),
    h(ui.Menu, { 'aria-label': 'Ansicht', selectionMode: 'multiple', defaultSelectedKeys: ['preview'], onSelectionChange: (keys) => changes.push([...keys].sort().join('+')) },
      h(ui.MenuItem, { id: 'preview' }, 'Vorschau'), h(ui.MenuItem, { id: 'avatars' }, 'Avatare'),
      h(ui.MenuSection, { title: 'Dichte', selectionMode: 'single', defaultSelectedKeys: ['normal'], onSelectionChange: (keys) => sectionChanges.push([...keys].join('+')) },
        h(ui.MenuItem, { id: 'normal' }, 'Normal'), h(ui.MenuItem, { id: 'compact' }, 'Kompakt'))))));
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard('{ArrowDown}');
  assert.deepEqual(screen.getAllByRole('menuitemcheckbox').map((i) => [i.textContent, i.getAttribute('aria-checked')]), [['Vorschau', 'true'], ['Avatare', 'false']]);
  await user.keyboard('{ArrowDown} ');
  assert.deepEqual(changes, ['avatars+preview']);
  assert.ok(screen.getByRole('menu'), 'the menu stays open on a multiple selection');
  await user.keyboard('{ArrowUp} ');
  assert.deepEqual(changes, ['avatars+preview', 'avatars']);
  assert.deepEqual(screen.getAllByRole('menuitemradio').map((i) => [i.textContent, i.getAttribute('aria-checked')]), [['Normal', 'true'], ['Kompakt', 'false']]);
  await user.click(screen.getByRole('menuitemradio', { name: 'Kompakt' }));
  assert.deepEqual(sectionChanges, ['compact']);
});

// ------------------------------------------------------------------ Dialog and sheet

function dialogApp(props = {}) {
  return de(h('div', null,
    h(ui.DialogTrigger, props.trigger,
      h(ui.Button, null, 'Umbenennen'),
      h(ui.Dialog, {
        title: 'Ordner umbenennen',
        actions: ({ close }) => [h(ui.Button, { key: 'c', onPress: close }, 'Abbrechen'), h(ui.Button, { key: 's', variant: 'primary', onPress: () => { props.saved?.push('saved'); close(); } }, 'Sichern')],
        ...props.dialog,
      }, h('p', null, 'Der Ordner behält seine Nachrichten.'), h('input', { 'aria-label': 'Name', defaultValue: 'Rechnungen' }))),
    h(ui.Button, null, 'Danach'),
  ));
}

for (const presentation of ['dialog', 'sheet']) {
  test(`Dialog (${presentation}): opens with focus inside; Tab and Shift+Tab stay inside; Escape closes and the focus returns to the trigger`, async () => {
    render(dialogApp({ dialog: { presentation } }));
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: 'Umbenennen' });
    await user.tab();
    await user.keyboard('{Enter}');
    const dialog = screen.getByRole('dialog', { name: 'Ordner umbenennen' });
    assert.ok(dialog.classList.contains('pklnx-dialog') && dialog.classList.contains(`pklnx-dialog--${presentation}`), dialog.className);
    if (presentation === 'sheet') {
      assert.ok(dialog.closest('.pklnx-sheet') && dialog.closest('.pklnx-sheet-overlay'), 'React Aria Sheet in its SheetOverlay');
      assert.equal(dialog.closest('.pklnx-sheet-overlay').getAttribute('data-position'), 'bottom');
      assert.ok(dialog.closest('.pklnx-sheet-overlay').querySelector('.pklnx-sheet-backdrop.pklnx-scrim'), 'the scrim behind the sheet');
    } else {
      assert.ok(dialog.closest('.pklnx-modal') && dialog.closest('.pklnx-modal-overlay.pklnx-scrim'), 'React Aria Modal on the scrim');
    }
    assert.equal(dialog.querySelector('.pklnx-dialog__title').tagName, 'H2', 'the title is the heading that names the dialog');
    assert.ok(dialog.contains(document.activeElement), `the focus moved into the dialog (${focused()})`);
    const visited = [];
    for (let i = 0; i < 5; i++) {
      await user.tab();
      visited.push(focused());
      assert.ok(dialog.contains(document.activeElement), `Tab ${i + 1} stays inside (${focused()})`);
    }
    assert.deepEqual(visited, ['button  "Schließen"', 'input  "Name"', 'button  "Abbrechen"', 'button  "Sichern"', 'button  "Schließen"'], 'the close button, the body, the actions, around');
    for (let i = 0; i < 3; i++) {
      await user.tab({ shift: true });
      assert.ok(dialog.contains(document.activeElement), `Shift+Tab ${i + 1} stays inside (${focused()})`);
    }
    assert.equal(focused(), 'input  "Name"');
    await user.keyboard('{Escape}');
    await frame();
    assert.ok(screen.queryByRole('dialog') === null, 'Escape closes');
    same(document.activeElement, trigger, `the focus returns to the trigger (${focused()})`);
  });

  test(`Dialog (${presentation}): the close button and the actions close it; isKeyboardDismissDisabled keeps it open on Escape`, async () => {
    const saved = [];
    const { unmount } = render(dialogApp({ dialog: { presentation }, saved }));
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Schließen' }));
    await frame();
    assert.ok(screen.queryByRole('dialog') === null, 'the close button closes');
    await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
    await user.click(screen.getByRole('button', { name: 'Sichern' }));
    await frame();
    assert.ok(screen.queryByRole('dialog') === null, 'an action closes it through close()');
    assert.deepEqual(saved, ['saved']);
    unmount();
    render(dialogApp({ dialog: { presentation, isKeyboardDismissDisabled: true, hideCloseButton: true } }));
    await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
    assert.equal(within(screen.getByRole('dialog')).queryByRole('button', { name: 'Schließen' }), null, 'hideCloseButton');
    await user.keyboard('{Escape}');
    await frame();
    assert.ok(screen.getByRole('dialog'), 'Escape does nothing with isKeyboardDismissDisabled');
  });

  test(`Dialog (${presentation}): a press on the scrim closes it only with isDismissable`, async () => {
    const scrim = () => document.querySelector(presentation === 'sheet' ? '.pklnx-sheet-backdrop' : '.pklnx-modal-overlay');
    const user = userEvent.setup();
    const first = render(dialogApp({ dialog: { presentation } }));
    await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
    await user.click(scrim());
    await frame();
    assert.ok(screen.getByRole('dialog'), 'without isDismissable the scrim does nothing');
    first.unmount();
    render(dialogApp({ dialog: { presentation, isDismissable: true } }));
    await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
    await user.click(scrim());
    await frame();
    assert.ok(screen.queryByRole('dialog') === null, 'with isDismissable a press on the scrim closes it');
  });
}

test('Dialog: presentation="auto" draws the dialog above the compact breakpoint and the sheet below it (matchMedia)', async () => {
  const foundation = JSON.parse(read('theme/foundation.json'));
  assert.equal(COMPACT_QUERY, `(max-width: ${foundation.breakpoints.compact})`, 'the query is the compact breakpoint of theme/foundation.json');
  const user = userEvent.setup();
  const wide = render(dialogApp());
  await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
  assert.ok(screen.getByRole('dialog').classList.contains('pklnx-dialog--dialog'), 'wide: a dialog');
  wide.unmount();
  media.set(COMPACT_QUERY, true);
  render(dialogApp());
  await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
  assert.ok(screen.getByRole('dialog').classList.contains('pklnx-dialog--sheet'), 'compact: a sheet');
  await user.keyboard('{Escape}');
  await frame();
  await act(async () => media.set(COMPACT_QUERY, false));
  await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
  assert.ok(screen.getByRole('dialog').classList.contains('pklnx-dialog--dialog'), 'it follows a change of the query');
  // `dialog` and `sheet` do not follow the query.
  await user.keyboard('{Escape}');
  await frame();
});

// Issue 123: with presentation="auto" an open dialog keeps the presentation it opened with when the viewport
// crosses the breakpoint (an iPhone rotated, a window resized); the dialog and the sheet are different
// React trees, so a switch would remount the dialog and lose what the user typed and the focus. The next
// opening decides again. Each way of holding the open state: a DialogTrigger, isOpen, defaultOpen.
const AUTO_APPS = {
  trigger: () => dialogApp(),
  controlled: () => {
    function App() {
      const [open, setOpen] = React.useState(false);
      return de(h('div', null,
        h(ui.Button, { onPress: () => setOpen(true) }, 'Umbenennen'),
        h(ui.Dialog, { title: 'Ordner umbenennen', isOpen: open, onOpenChange: setOpen }, h('input', { 'aria-label': 'Name', defaultValue: 'Rechnungen' }))));
    }
    return h(App);
  },
  uncontrolled: () => de(h(ui.Dialog, { title: 'Ordner umbenennen', defaultOpen: true }, h('input', { 'aria-label': 'Name', defaultValue: 'Rechnungen' }))),
};
for (const [how, app] of Object.entries(AUTO_APPS)) {
  for (const [from, to] of [[false, true], [true, false]]) {
    const [was, next] = from ? ['sheet', 'dialog'] : ['dialog', 'sheet'];
    test(`Dialog (auto, ${how}): opened as a ${was}, it stays one when the viewport crosses the breakpoint; text and focus stay; the next opening is a ${next} (issue 123)`, async () => {
      media.set(COMPACT_QUERY, from);
      const user = userEvent.setup();
      render(app());
      if (how !== 'uncontrolled') await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
      const dialog = screen.getByRole('dialog', { name: 'Ordner umbenennen' });
      assert.ok(dialog.classList.contains(`pklnx-dialog--${was}`), `opened as a ${was}: ${dialog.className}`);
      const input = screen.getByRole('textbox', { name: 'Name' });
      await user.clear(input);
      await user.type(input, 'Rechnungen 2026');
      same(document.activeElement, input, `the focus is in the field (${focused()})`);
      await act(async () => media.set(COMPACT_QUERY, to));
      const after = screen.getByRole('dialog', { name: 'Ordner umbenennen' });
      assert.ok(after.classList.contains(`pklnx-dialog--${was}`), `still a ${was}: ${after.className}`);
      same(after, dialog, 'the same dialog element: not remounted');
      const field = screen.getByRole('textbox', { name: 'Name' });
      assert.equal(field.value, 'Rechnungen 2026', 'what the user typed stays');
      same(document.activeElement, field, `the focus stays in the field (${focused()})`);
      if (how === 'uncontrolled') return;
      await user.keyboard('{Escape}');
      await frame();
      assert.ok(screen.queryByRole('dialog') === null, 'Escape closes');
      await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
      assert.ok(screen.getByRole('dialog').classList.contains(`pklnx-dialog--${next}`), `the next opening decides again: a ${next}`);
    });
  }
}

test('Dialog: presentation="dialog" and "sheet" ignore the breakpoint; an unknown value is auto', async () => {
  media.set(COMPACT_QUERY, true);
  const user = userEvent.setup();
  for (const [presentation, cls] of [['dialog', 'pklnx-dialog--dialog'], ['sheet', 'pklnx-dialog--sheet'], ['popup', 'pklnx-dialog--sheet']]) {
    const { unmount } = render(dialogApp({ dialog: { presentation } }));
    await user.click(screen.getByRole('button', { name: 'Umbenennen' }));
    assert.ok(screen.getByRole('dialog').classList.contains(cls), `${presentation}: ${cls}`);
    unmount();
  }
});

// role="alertdialog" on both presentations (issue 125: the sheet had no case of its own).
for (const presentation of ['dialog', 'sheet']) {
  test(`Dialog (${presentation}): controlled with isOpen and onOpenChange, without a trigger; role alertdialog with its description`, async () => {
    const changes = [];
    function App() {
      const [open, setOpen] = React.useState(true);
      return de(h('div', null, h('output', null, String(open)), h(ui.Dialog, { title: 'Konto löschen?', role: 'alertdialog', presentation, 'aria-describedby': 'fx-alert-text', isOpen: open, onOpenChange: (o) => { changes.push(o); setOpen(o); }, actions: ({ close }) => h(ui.Button, { variant: 'danger', onPress: close }, 'Löschen') }, h('p', { id: 'fx-alert-text' }, 'Alle Nachrichten werden gelöscht.'))));
    }
    render(h(App));
    const dialog = screen.getByRole('alertdialog', { name: 'Konto löschen?', description: 'Alle Nachrichten werden gelöscht.' });
    assert.ok(dialog.classList.contains('pklnx-dialog') && dialog.classList.contains(`pklnx-dialog--${presentation}`), dialog.className);
    assert.ok(screen.queryByRole('dialog') === null, 'no element with role dialog');
    const user = userEvent.setup();
    await user.keyboard('{Escape}');
    assert.deepEqual(changes, [false]);
    assert.ok(screen.queryByRole('alertdialog') === null);
  });
}

test('Dialog: the close button is "Schließen" under de-DE, "Close" under en-US and fr-FR; closeLabel overrides it', async () => {
  const label = async (locale, props = {}) => {
    const { unmount } = render(h(ui.I18nProvider, { locale }, h(ui.Dialog, { title: 'T', defaultOpen: true, ...props }, 'x')));
    const close = screen.getByRole('dialog').querySelector('.pklnx-dialog__close');
    const text = close.getAttribute('aria-label');
    unmount();
    return text;
  };
  assert.equal(await label('de-DE'), 'Schließen');
  assert.equal(await label('en-US'), 'Close');
  assert.equal(await label('fr-FR'), 'Close');
  assert.equal(await label('de-DE', { closeLabel: 'Fertig' }), 'Fertig');
});

// ------------------------------------------------------------------ refs on React 18.3 (pklnx/design-system-legacy#107, coordinator note)

test('refs: on React 18.3 a ref on Popover, Menu, MenuItem, MenuSection, MenuSeparator and Dialog reaches its element, without a warning', async () => {
  assert.match(React.version, /^18\.3\./, 'the repository runs React 18.3');
  const refs = Object.fromEntries(['popover', 'menu', 'item', 'section', 'separator', 'dialog', 'sheet'].map((k) => [k, React.createRef()]));
  const logged = await quiet(async () => {
    render(de(h('div', null,
      h(ui.DialogTrigger, { defaultOpen: true }, h(ui.Button, null, 'Info'), h(ui.Popover, { 'aria-label': 'Info', ref: refs.popover, isNonModal: true }, 'Text')),
      h(ui.MenuTrigger, { defaultOpen: true }, h(ui.Button, null, 'Mehr'), h(ui.Menu, { 'aria-label': 'Aktionen', ref: refs.menu },
        h(ui.MenuSection, { title: 'Ablage', ref: refs.section }, h(ui.MenuItem, { id: 'a', ref: refs.item }, 'Archivieren')),
        h(ui.MenuSeparator, { ref: refs.separator }),
        h(ui.MenuItem, { id: 'b' }, 'Löschen'))),
    )));
    await frame();
  });
  assert.deepEqual(logged.filter((l) => /ref/i.test(l)), [], 'no ref warning');
  same(refs.popover.current, document.querySelector('.pklnx-popover--dialog'), 'Popover: the popover element');
  same(refs.menu.current, screen.getByRole('menu'), 'Menu: the menu element');
  same(refs.item.current, screen.getByRole('menuitem', { name: 'Archivieren' }), 'MenuItem: the item element');
  same(refs.section.current, screen.getByRole('group', { name: 'Ablage' }), 'MenuSection: the section element');
  same(refs.separator.current, screen.getByRole('separator'), 'MenuSeparator: the separator element');
  for (const [key, presentation] of [['dialog', 'dialog'], ['sheet', 'sheet']]) {
    const { unmount } = render(de(h(ui.Dialog, { title: `Ref ${key}`, defaultOpen: true, presentation, ref: refs[key] }, 'x')));
    same(refs[key].current, screen.getByRole('dialog', { name: `Ref ${key}` }), `Dialog (${presentation}): the dialog element`);
    unmount();
  }
});

test('refs: a library Button is a trigger through React Aria\'s context (the trigger ref positions the popover) on React 18.3', async () => {
  let trigger;
  const logged = await quiet(async () => {
    render(de(h(ui.MenuTrigger, null, h(ui.Button, null, 'Mehr'), h(ui.Menu, { 'aria-label': 'Aktionen' }, h(ui.MenuItem, { id: 'a' }, 'Archivieren')))));
    trigger = screen.getByRole('button', { name: 'Mehr' });
    await userEvent.setup().click(trigger);
  });
  const menu = screen.getByRole('menu');
  assert.equal(trigger.getAttribute('aria-controls'), menu.id, 'the trigger controls the menu');
  assert.equal(menu.getAttribute('aria-labelledby'), trigger.id, 'and names it');
  const popover = menu.closest('.pklnx-popover');
  assert.ok(popover.getAttribute('data-placement'), 'React Aria placed the popover against the trigger');
  assert.equal(popover.getAttribute('data-trigger'), 'MenuTrigger');
  assert.deepEqual(logged, []);
});
