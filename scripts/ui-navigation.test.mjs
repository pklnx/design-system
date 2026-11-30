// The navigation of part 5 of #4 (List with ListSection and ListItem, Tabs with TabList, Tab and TabPanel,
// NavigationSidebar with NavigationSection and NavigationLink and its drawer, AccountSwitcher, Avatar,
// AppHeader): keyboard use as React Aria implements it (Tab order, arrow keys, Home and End, typeahead,
// Enter and Space, Escape closing an overlay with the focus returning to its trigger, the focus staying
// inside the open drawer), selection and `onChange`, landmarks and accessible names, the built-in strings in
// German and English, and refs under the repository's React 18.3. Runs the built ui/index.js, what the
// package ships; user events through @testing-library/user-event in jsdom (scripts/ui-dom.mjs), no browser,
// no network. React Aria returns the focus to the trigger in an animation frame after an overlay closes; the
// tests wait for that frame (a signal), never for a time. DOM nodes are compared with ===, never handed to
// assert (its message would inspect the whole jsdom graph).
import { media } from './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as ui from '../ui/index.js';
import { COMPACT_QUERY } from '../ui/internal/useMediaQuery.js';

const h = React.createElement;
const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
const same = (a, b, message) => assert.ok(a === b, message);
const name = (el) => (el ? `${el.tagName.toLowerCase()} ${el.getAttribute('role') || ''} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40)}"` : 'null');
const focused = () => name(document.activeElement);
const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
const names = (els) => els.map((e) => e.getAttribute('aria-label') ?? e.textContent);

// ------------------------------------------------------------------ List

function listApp(props = {}) {
  return de(h('div', null,
    h(ui.Button, null, 'Davor'),
    h(ui.List, { 'aria-label': 'Ordner', ...props },
      h(ui.ListSection, { title: 'Postfächer' },
        h(ui.ListItem, { id: 'inbox', icon: h(ui.InboxIcon), count: 12, chevron: true }, 'Posteingang'),
        h(ui.ListItem, { id: 'sent', icon: h(ui.SendIcon) }, 'Gesendet'),
        h(ui.ListItem, { id: 'drafts', isDisabled: true }, 'Entwürfe')),
      h(ui.ListSection, { title: 'Ordner' },
        h(ui.ListItem, { id: 'archive', description: '1 240 Nachrichten' }, 'Archiv'),
        h(ui.ListItem, { id: 'receipts', textValue: 'Belege' }, h('span', null, 'Belege')))),
    h(ui.Button, null, 'Danach'),
  ));
}

test('List: a named grid with sections named by their headers; rows named by their label and count, linked to their second line', () => {
  render(listApp({ selectionMode: 'single' }));
  const grid = screen.getByRole('grid', { name: 'Ordner' });
  assert.ok(grid.classList.contains('pklnx-list') && grid.classList.contains('pklnx-list--default'));
  const groups = within(grid).getAllByRole('rowgroup');
  assert.deepEqual(groups.map((g) => document.getElementById(g.getAttribute('aria-labelledby')).textContent), ['Postfächer', 'Ordner']);
  const rows = within(grid).getAllByRole('row').filter((r) => r.classList.contains('pklnx-list-item'));
  assert.deepEqual(names(rows), ['Posteingang 12', 'Gesendet', 'Entwürfe', 'Archiv', 'Belege']);
  // The second line describes the row: React Aria labels it with the row and the line.
  const archive = rows[3];
  const [, line] = archive.getAttribute('aria-labelledby').split(' ');
  assert.equal(document.getElementById(line).textContent, '1 240 Nachrichten');
  assert.ok(document.getElementById(line).classList.contains('pklnx-list-item__description'));
  // Icon and chevron are decorative; the count is text in the row.
  assert.equal(rows[0].querySelector('.pklnx-list-item__icon').getAttribute('aria-hidden'), 'true');
  assert.equal(rows[0].querySelector('.pklnx-list-item__chevron').getAttribute('aria-hidden'), 'true');
  assert.equal(rows[0].querySelector('.pklnx-list-item__count').textContent, '12');
  assert.ok(rows[1].querySelector('.pklnx-list-item__chevron') === null, 'no chevron unless asked');
  assert.equal(rows[2].getAttribute('aria-disabled'), 'true');
});

test('List: a string count joins the row name like a number does (the message list: time); an empty string does not', () => {
  render(de(h(ui.List, { 'aria-label': 'Nachrichten' },
    h(ui.ListItem, { id: 'receipts', count: '38' }, 'Belege'),
    h(ui.ListItem, { id: 'mail', count: '09:41', description: 'Ihre Abrechnung' }, 'Stadtwerke'),
    h(ui.ListItem, { id: 'empty', count: '' }, 'Leer'))));
  const rows = screen.getAllByRole('row');
  assert.deepEqual(rows.map((r) => r.getAttribute('aria-label')), ['Belege 38', 'Stadtwerke 09:41', 'Leer']);
  assert.ok(screen.getByRole('row', { name: /^Stadtwerke 09:41/ }), 'the message row is named by sender and time, then its second line');
  assert.ok(screen.getByRole('row', { name: 'Leer' }));
});

test('List: Tab enters at the first row and leaves to the next control; the arrow keys move across sections and skip a disabled row; Home, End and typeahead jump', async () => {
  render(listApp({ selectionMode: 'single' }));
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  assert.equal(focused(), 'div row "Posteingang 12"', 'Tab reaches the first row');
  const moves = [];
  for (const key of ['{ArrowDown}', '{ArrowDown}', '{ArrowDown}', '{ArrowUp}', '{End}', '{Home}']) {
    await user.keyboard(key);
    moves.push(document.activeElement.getAttribute('aria-label'));
  }
  assert.deepEqual(moves, ['Gesendet', 'Archiv', 'Belege', 'Archiv', 'Belege', 'Posteingang 12'], 'the headers and the disabled row are skipped');
  await user.keyboard('b');
  assert.equal(document.activeElement.getAttribute('aria-label'), 'Belege', 'typeahead (a label that is not a string: its textValue)');
  await user.keyboard('g');
  await frame();
  await user.tab();
  assert.equal(focused(), 'button  "Danach"', 'Tab leaves the list');
  await user.tab({ shift: true });
  assert.equal(document.activeElement.getAttribute('aria-label'), 'Belege', 'Shift+Tab returns to the row that had the focus');
});

test('List: Space selects a row (single selection, onSelectionChange); the selected row is aria-selected; a press selects too', async () => {
  const changes = [];
  render(listApp({ selectionMode: 'single', onSelectionChange: (keys) => changes.push([...keys]) }));
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  await user.keyboard('{ArrowDown} ');
  assert.deepEqual(changes, [['sent']]);
  const sent = screen.getByRole('row', { name: 'Gesendet' });
  assert.equal(sent.getAttribute('aria-selected'), 'true');
  assert.ok(sent.hasAttribute('data-selected'));
  await user.click(screen.getByRole('row', { name: 'Archiv 1 240 Nachrichten' }));
  assert.deepEqual(changes, [['sent'], ['archive']], 'a press selects too');
  assert.equal(sent.getAttribute('aria-selected'), 'false');
});

test('List: without selection, Enter and a press run onAction with the row id', async () => {
  const actions = [];
  render(listApp({ onAction: (key) => actions.push(key) }));
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  await user.keyboard('{ArrowDown}{Enter}');
  await user.click(screen.getByRole('row', { name: 'Archiv 1 240 Nachrichten' }));
  assert.deepEqual(actions, ['sent', 'archive']);
});

test('List: variant="message" draws the message list; an unknown variant falls back to the default list', () => {
  const { unmount } = render(de(h(ui.List, { 'aria-label': 'Nachrichten', variant: 'message' }, h(ui.ListItem, { id: 'a' }, 'Anna'))));
  assert.ok(screen.getByRole('grid').classList.contains('pklnx-list--message'));
  unmount();
  render(de(h(ui.List, { 'aria-label': 'Nachrichten', variant: 'cards' }, h(ui.ListItem, { id: 'a' }, 'Anna'))));
  assert.ok(screen.getByRole('grid').classList.contains('pklnx-list--default'));
});

test('List: an aria-label of the row wins over the label and count', () => {
  render(de(h(ui.List, { 'aria-label': 'Ordner' }, h(ui.ListItem, { id: 'a', count: 3, 'aria-label': 'Entwürfe, 3 Nachrichten' }, 'Entwürfe'), h(ui.ListItem, { id: 'b', count: h('b', null, '4') }, 'Spam'))));
  assert.deepEqual(names(screen.getAllByRole('row')), ['Entwürfe, 3 Nachrichten', 'Spam'], 'a count that is no number or string stays out of the name');
});

// ------------------------------------------------------------------ Tabs

function tabsApp(props = {}) {
  return de(h('div', null,
    h(ui.Button, null, 'Davor'),
    h(ui.Tabs, props,
      h(ui.TabList, { 'aria-label': 'Ansicht' },
        h(ui.Tab, { id: 'text', icon: h(ui.TextAlignStartIcon) }, 'Text'),
        h(ui.Tab, { id: 'html' }, 'HTML'),
        h(ui.Tab, { id: 'pdf', isDisabled: true }, 'PDF'),
        h(ui.Tab, { id: 'source' }, 'Quelle')),
      h(ui.TabPanel, { id: 'text' }, h('p', null, 'Hallo Robert')),
      h(ui.TabPanel, { id: 'html' }, h(ui.Button, null, 'Bilder laden')),
      h(ui.TabPanel, { id: 'pdf' }, 'PDF'),
      h(ui.TabPanel, { id: 'source' }, h('pre', null, 'From: anna@example.org'))),
  ));
}

test('Tabs: a named tab list; Tab reaches the selected tab, the arrow keys select the next tab and show its panel, skipping a disabled one; Home and End jump', async () => {
  const changes = [];
  render(tabsApp({ onSelectionChange: (k) => changes.push(k) }));
  const list = screen.getByRole('tablist', { name: 'Ansicht' });
  assert.ok(list.classList.contains('pklnx-tab-list'));
  assert.deepEqual(names(within(list).getAllByRole('tab')), ['Text', 'HTML', 'PDF', 'Quelle']);
  assert.equal(screen.getByRole('tabpanel').textContent, 'Hallo Robert');
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  assert.equal(focused(), 'div tab "Text"');
  await user.keyboard('{ArrowRight}');
  assert.equal(focused(), 'div tab "HTML"');
  assert.equal(screen.getByRole('tab', { name: 'HTML' }).getAttribute('aria-selected'), 'true');
  assert.equal(screen.getByRole('tabpanel').textContent, 'Bilder laden', 'the panel follows');
  await user.keyboard('{ArrowRight}');
  assert.equal(focused(), 'div tab "Quelle"', 'the disabled tab is skipped');
  await user.keyboard('{Home}');
  assert.equal(focused(), 'div tab "Text"');
  await user.keyboard('{End}');
  assert.equal(focused(), 'div tab "Quelle"');
  assert.deepEqual(changes, ['text', 'html', 'source', 'text', 'source'], 'React Aria reports the first selection at mount');
  // Tab moves on into the panel (focusable itself when it holds nothing focusable).
  await user.tab();
  assert.equal(document.activeElement.getAttribute('role'), 'tabpanel');
  same(document.activeElement, screen.getByRole('tabpanel'), 'the panel of the selected tab');
  assert.equal(screen.getByRole('tabpanel').getAttribute('aria-labelledby'), screen.getByRole('tab', { name: 'Quelle' }).id, 'named by its tab');
});

test('Tabs: keyboardActivation="manual" moves the focus with the arrows and selects with Enter or Space', async () => {
  render(tabsApp({ keyboardActivation: 'manual', defaultSelectedKey: 'html' }));
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  assert.equal(focused(), 'div tab "HTML"', 'Tab reaches the selected tab');
  await user.keyboard('{ArrowLeft}');
  assert.equal(focused(), 'div tab "Text"');
  assert.equal(screen.getByRole('tab', { name: 'HTML' }).getAttribute('aria-selected'), 'true', 'not yet selected');
  await user.keyboard('{Enter}');
  assert.equal(screen.getByRole('tab', { name: 'Text' }).getAttribute('aria-selected'), 'true');
  await user.keyboard('{End} ');
  assert.equal(screen.getByRole('tab', { name: 'Quelle' }).getAttribute('aria-selected'), 'true');
});

// ------------------------------------------------------------------ NavigationSidebar

function sidebarApp(props = {}, onPress) {
  return de(h('div', null,
    h(ui.Button, null, 'Davor'),
    h(ui.NavigationSidebar, { 'aria-label': 'Postfächer', ...props },
      h(ui.NavigationSection, { title: 'Mail' },
        h(ui.NavigationLink, { href: '#inbox', icon: h(ui.InboxIcon), count: 12, isCurrent: true, onPress }, 'Posteingang'),
        h(ui.NavigationLink, { href: '#sent', icon: h(ui.SendIcon), onPress }, 'Gesendet')),
      h(ui.NavigationSection, { 'aria-label': 'Ablage' },
        h(ui.NavigationLink, { href: '#archive', count: '1 240', onPress }, 'Archiv'))),
    h(ui.Button, null, 'Danach'),
  ));
}

test('NavigationSidebar: a named navigation landmark with sections of links; the current page carries aria-current="page"; counts are part of the link names', () => {
  render(sidebarApp({ presentation: 'sidebar' }));
  const nav = screen.getByRole('navigation', { name: 'Postfächer' });
  assert.equal(nav.tagName, 'NAV');
  assert.ok(nav.classList.contains('pklnx-sidebar'));
  const lists = within(nav).getAllByRole('list');
  assert.deepEqual(lists.map((l) => (l.getAttribute('aria-labelledby') ? document.getElementById(l.getAttribute('aria-labelledby')).textContent : l.getAttribute('aria-label'))), ['Mail', 'Ablage']);
  const links = within(nav).getAllByRole('link');
  assert.deepEqual(links.map((l) => l.textContent), ['Posteingang 12', 'Gesendet', 'Archiv 1 240']);
  assert.deepEqual(links.map((l) => within(nav).getByRole('link', { name: l.textContent }) === l), [true, true, true], 'named with the count');
  assert.deepEqual(links.map((l) => l.getAttribute('aria-current')), ['page', null, null]);
  assert.deepEqual(links.map((l) => l.getAttribute('href')), ['#inbox', '#sent', '#archive']);
  assert.ok(screen.queryByRole('button', { name: 'Navigation öffnen' }) === null, 'no drawer button');
});

test('NavigationSidebar: Tab and Shift+Tab move through the links in order; Enter follows a link (onPress)', async () => {
  const pressed = [];
  render(sidebarApp({ presentation: 'sidebar' }, (e) => pressed.push(e.target.getAttribute('href'))));
  const user = userEvent.setup();
  const order = [];
  for (let i = 0; i < 5; i++) {
    await user.tab();
    order.push(focused());
  }
  assert.deepEqual(order, ['button  "Davor"', 'a  "Posteingang 12"', 'a  "Gesendet"', 'a  "Archiv 1 240"', 'button  "Danach"']);
  await user.tab({ shift: true });
  await user.keyboard('{Enter}');
  assert.deepEqual(pressed, ['#archive']);
});

test('NavigationSidebar: below the compact breakpoint it is a drawer opened by its button; the focus moves in and stays inside; Escape closes it and the focus returns to the button', async () => {
  media.set(COMPACT_QUERY, true);
  const changes = [];
  render(sidebarApp({ onDrawerOpenChange: (open) => changes.push(open) }));
  assert.ok(screen.queryByRole('navigation') === null, 'closed: no navigation in the page');
  const button = screen.getByRole('button', { name: 'Navigation öffnen' });
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  same(document.activeElement, button, 'Tab reaches the button');
  await user.keyboard('{Enter}');
  const drawer = screen.getByRole('dialog', { name: 'Postfächer' });
  assert.ok(drawer.closest('.pklnx-drawer') !== null && drawer.closest('.pklnx-drawer-overlay') !== null, 'the drawer panel over the scrim');
  const nav = within(drawer).getByRole('navigation', { name: 'Postfächer' });
  assert.ok(nav.classList.contains('pklnx-sidebar--drawer'));
  assert.ok(drawer.contains(document.activeElement), `the focus moved into the drawer (${focused()})`);
  const visited = [];
  for (let i = 0; i < 5; i++) {
    await user.tab();
    visited.push(focused());
    assert.ok(drawer.contains(document.activeElement), `Tab ${i + 1} stays inside (${focused()})`);
  }
  assert.ok(visited.includes('a  "Posteingang 12"') && visited.includes('button  "Schließen"'), visited.join(', '));
  await user.keyboard('{Escape}');
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'Escape closes');
  same(document.activeElement, button, `the focus returns to the button (${focused()})`);
  assert.deepEqual(changes, [true, false]);
});

test('NavigationSidebar: in the drawer a press on a link or on the close button closes it; a press on the scrim too', async () => {
  const pressed = [];
  render(sidebarApp({ presentation: 'drawer' }, (e) => pressed.push(e.target.getAttribute('href'))));
  const user = userEvent.setup();
  const open = async () => {
    await user.click(screen.getByRole('button', { name: 'Navigation öffnen' }));
    return screen.getByRole('dialog', { name: 'Postfächer' });
  };
  await user.click(within(await open()).getByRole('link', { name: /Gesendet/ }));
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'a link closes the drawer');
  assert.deepEqual(pressed, ['#sent'], 'and is followed');
  await user.click(within(await open()).getByRole('button', { name: 'Schließen' }));
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'the close button closes it');
  await open();
  await user.click(document.querySelector('.pklnx-drawer-overlay'));
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'a press on the scrim closes it');
});

test('NavigationSidebar: presentation="auto" follows the breakpoint; the drawer can be controlled and its button left out', async () => {
  const { unmount } = render(sidebarApp());
  assert.ok(screen.getByRole('navigation', { name: 'Postfächer' }), 'wide: the sidebar');
  await act(async () => media.set(COMPACT_QUERY, true));
  assert.ok(screen.queryByRole('navigation') === null, 'compact: the drawer, closed');
  assert.ok(screen.getByRole('button', { name: 'Navigation öffnen' }));
  unmount();
  const changes = [];
  const app = (open) => sidebarApp({ isDrawerOpen: open, onDrawerOpenChange: (o) => changes.push(o), hideDrawerButton: true });
  const { rerender } = render(app(false));
  assert.ok(screen.queryByRole('button', { name: 'Navigation öffnen' }) === null, 'no button of its own');
  rerender(app(true));
  assert.ok(screen.getByRole('dialog', { name: 'Postfächer' }), 'opened by the app');
  const user = userEvent.setup();
  await user.keyboard('{Escape}');
  assert.deepEqual(changes, [false], 'Escape reports the close');
  assert.ok(screen.getByRole('dialog'), 'controlled: stays open until the app closes it');
  rerender(app(false));
  await frame();
  assert.ok(screen.queryByRole('dialog') === null);
});

test('NavigationSidebar: a drawer left open when the layout leaves it closes and does not reopen by itself below the breakpoint; a controlled one reports the close', async () => {
  media.set(COMPACT_QUERY, true);
  const changes = [];
  const { unmount } = render(sidebarApp({ onDrawerOpenChange: (open) => changes.push(open) }));
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Navigation öffnen' }));
  assert.ok(screen.getByRole('dialog', { name: 'Postfächer' }), 'open below the breakpoint');
  await act(async () => media.set(COMPACT_QUERY, false));
  assert.ok(screen.queryByRole('dialog') === null, 'wide: no drawer');
  assert.ok(screen.getByRole('navigation', { name: 'Postfächer' }), 'wide: the sidebar');
  await act(async () => media.set(COMPACT_QUERY, true));
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'compact again: the drawer stays closed');
  assert.equal(screen.getByRole('button', { name: 'Navigation öffnen' }).getAttribute('aria-expanded'), 'false');
  assert.deepEqual(changes, [true, false], 'the close is reported once');
  unmount();
  // Controlled: the app hears onDrawerOpenChange(false) and closes it; a controlled drawer that the app keeps
  // open is the app's decision.
  const reported = [];
  function App() {
    const [open, setOpen] = React.useState(true);
    return sidebarApp({ isDrawerOpen: open, onDrawerOpenChange: (o) => { reported.push(o); setOpen(o); } });
  }
  render(h(App));
  assert.ok(screen.getByRole('dialog', { name: 'Postfächer' }), 'controlled: open');
  await act(async () => media.set(COMPACT_QUERY, false));
  assert.deepEqual(reported, [false], 'leaving the drawer reports the close');
  await act(async () => media.set(COMPACT_QUERY, true));
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'controlled: closed when it comes back');
  assert.deepEqual(reported, [false]);
});

test('NavigationSidebar: the drawer keeps its content clear of the top, bottom and left safe areas', () => {
  const css = readFileSync(new URL('../ui/pklnx-ui.css', import.meta.url), 'utf8');
  const rule = css.match(/\.pklnx-drawer__dialog \{([^}]*)\}/);
  assert.ok(rule, 'the drawer dialog rule');
  for (const side of ['top', 'bottom', 'left']) assert.match(rule[1], new RegExp(`env\\(safe-area-inset-${side}`), `pads safe-area-inset-${side}`);
});

test('NavigationSidebar: the built-in labels are German under de-DE and English under en-US; props override them', async () => {
  const drawer = (locale, props = {}) => h(ui.I18nProvider, { locale }, h(ui.NavigationSidebar, { 'aria-label': 'Nav', presentation: 'drawer', defaultDrawerOpen: true, ...props }, h(ui.NavigationSection, { title: 'Mail' }, h(ui.NavigationLink, { href: '#a' }, 'A'))));
  for (const [locale, props, open, close] of [['de-DE', {}, 'Navigation öffnen', 'Schließen'], ['en-US', {}, 'Open navigation', 'Close'], ['fr-FR', {}, 'Open navigation', 'Close'], ['de-DE', { openLabel: 'Menü', closeLabel: 'Zu' }, 'Menü', 'Zu']]) {
    const { unmount } = render(drawer(locale, props));
    assert.ok(document.querySelector(`.pklnx-sidebar-button[aria-label="${open}"]`), `${locale}: ${open}`);
    assert.ok(within(screen.getByRole('dialog')).getByRole('button', { name: close }), `${locale}: ${close}`);
    unmount();
  }
});

// ------------------------------------------------------------------ AccountSwitcher

const ACCOUNTS = [{ id: 'private', name: 'Privat', count: 12 }, { id: 'work', name: 'Arbeit', count: 3, initials: 'AR' }];

function switcherApp(props = {}) {
  return de(h('div', null, h(ui.AccountSwitcher, { accounts: ACCOUNTS, ...props }), h(ui.Button, null, 'Danach')));
}

test('AccountSwitcher: the card names the chosen account and its count; Enter opens the menu: All accounts, the accounts with the chosen one checked, Add account', async () => {
  const added = [];
  render(switcherApp({ defaultValue: 'private', onAddAccount: () => added.push(true) }));
  const card = screen.getByRole('button', { name: 'Privat 12' });
  assert.ok(card.classList.contains('pklnx-account-switcher'));
  assert.equal(card.getAttribute('aria-haspopup'), 'true');
  assert.equal(card.querySelector('.pklnx-account-switcher__tile').textContent, 'P');
  assert.equal(card.querySelector('.pklnx-account-switcher__tile').getAttribute('aria-hidden'), 'true');
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard('{Enter}');
  const menu = screen.getByRole('menu');
  assert.equal(menu.getAttribute('aria-labelledby'), card.id, 'the menu is named by its card');
  const radios = within(menu).getAllByRole('menuitemradio');
  assert.deepEqual(radios.map((r) => r.textContent), ['Alle Konten', 'Privat', 'Arbeit']);
  assert.deepEqual(radios.map((r) => r.getAttribute('aria-checked')), ['false', 'true', 'false']);
  assert.equal(within(menu).getByRole('group').getAttribute('aria-label'), 'Konten');
  assert.ok(within(menu).getByRole('separator'));
  const add = within(menu).getByRole('menuitem', { name: 'Konto hinzufügen' });
  assert.ok(menu.contains(document.activeElement), 'the focus moved into the menu');
  await user.click(add);
  await frame();
  assert.deepEqual(added, [true]);
  assert.ok(screen.queryByRole('menu') === null, 'Add account closes the menu');
});

test('AccountSwitcher: the arrow keys and Enter choose an account; onChange reports it, the card shows it, the focus returns to the card; All accounts is null', async () => {
  const changes = [];
  render(switcherApp({ defaultValue: 'private', allCount: 15, onChange: (v) => changes.push(v) }));
  const user = userEvent.setup();
  await user.tab();
  const card = document.activeElement;
  await user.keyboard('{ArrowDown}');
  assert.ok(screen.getByRole('menu'), 'ArrowDown opens');
  await user.keyboard('{End}{Enter}');
  await frame();
  assert.ok(screen.queryByRole('menu') === null, 'a choice closes the menu');
  same(document.activeElement, card, `the focus returns to the card (${focused()})`);
  assert.deepEqual(changes, ['work']);
  assert.equal(card.textContent, 'ARArbeit 3', 'tile (hidden), name, count');
  assert.ok(screen.getByRole('button', { name: 'Arbeit 3' }));
  await user.keyboard('{Enter}');
  await user.keyboard('{Home}{Enter}');
  await frame();
  assert.deepEqual(changes, ['work', null]);
  assert.ok(screen.getByRole('button', { name: 'Alle Konten 15' }), 'all accounts with their count');
  assert.ok(card.querySelector('.pklnx-account-switcher__tile svg'), 'the users icon in the tile');
  // Typeahead in the open menu; choosing the chosen one again reports nothing (React Aria reports no change).
  await user.keyboard('{Enter}');
  await user.keyboard('p{Enter}');
  await frame();
  await user.keyboard('{Enter}');
  await user.keyboard('p{Enter}');
  await frame();
  assert.deepEqual(changes, ['work', null, 'private']);
  // Escape closes without a choice.
  await user.keyboard('{Enter}');
  await user.keyboard('{Escape}');
  await frame();
  assert.ok(screen.queryByRole('menu') === null);
  same(document.activeElement, card);
  assert.deepEqual(changes, ['work', null, 'private']);
});

test('AccountSwitcher: controlled by value; without onAddAccount there is no Add account and no separator; allAccounts={false} leaves All accounts out', async () => {
  const changes = [];
  const app = (value) => switcherApp({ value, allAccounts: false, onChange: (v) => changes.push(v) });
  const { rerender } = render(app('work'));
  assert.ok(screen.getByRole('button', { name: 'Arbeit 3' }));
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Arbeit 3' }));
  const menu = screen.getByRole('menu');
  assert.deepEqual(within(menu).getAllByRole('menuitemradio').map((r) => r.textContent), ['Privat', 'Arbeit']);
  assert.ok(within(menu).queryByRole('separator') === null);
  assert.ok(within(menu).queryByRole('menuitem') === null);
  await user.click(within(menu).getByRole('menuitemradio', { name: 'Privat' }));
  assert.deepEqual(changes, ['private']);
  assert.ok(screen.getByRole('button', { name: 'Arbeit 3' }), 'controlled: the card shows value until the app changes it');
  rerender(app('private'));
  assert.ok(screen.getByRole('button', { name: 'Privat 12' }));
});

test('AccountSwitcher: the built-in strings are English under en-US; props override them', async () => {
  const user = userEvent.setup();
  for (const [locale, props, all, group, add] of [['en-US', {}, 'All accounts', 'Accounts', 'Add account'], ['de-DE', { allAccountsLabel: 'Überall', accountsLabel: 'Postfächer', addAccountLabel: 'Neu' }, 'Überall', 'Postfächer', 'Neu']]) {
    const { unmount } = render(h(ui.I18nProvider, { locale }, h(ui.AccountSwitcher, { accounts: ACCOUNTS, onAddAccount: () => {}, ...props })));
    await user.click(screen.getByRole('button', { name: all }));
    const menu = screen.getByRole('menu');
    assert.equal(within(menu).getAllByRole('menuitemradio')[0].textContent, all);
    assert.equal(within(menu).getByRole('group').getAttribute('aria-label'), group);
    assert.ok(within(menu).getByRole('menuitem', { name: add }));
    unmount();
  }
});

// ------------------------------------------------------------------ Avatar and AppHeader

test('Avatar: initials from the name (or given); an image with aria-label, hidden without; sizes m and l', () => {
  render(h('div', null,
    h(ui.Avatar, { name: 'Robert Pöhler', 'aria-label': 'Robert Pöhler' }),
    h(ui.Avatar, { name: 'anna maria schmidt', size: 'l' }),
    h(ui.Avatar, { initials: 'PK', size: 'xl' }),
    h(ui.Avatar, { name: 'Ärger' }),
  ));
  const img = screen.getByRole('img', { name: 'Robert Pöhler' });
  const all = [...document.querySelectorAll('.pklnx-avatar')];
  assert.deepEqual(all.map((a) => a.textContent), ['RP', 'AM', 'PK', 'Ä']);
  same(all[0], img);
  assert.deepEqual(all.slice(1).map((a) => a.getAttribute('aria-hidden')), ['true', 'true', 'true']);
  assert.deepEqual(all.map((a) => a.className), ['pklnx-avatar pklnx-avatar--m', 'pklnx-avatar pklnx-avatar--l', 'pklnx-avatar pklnx-avatar--m', 'pklnx-avatar pklnx-avatar--m']);
});

test('AppHeader: a banner landmark with the brand, the search and the actions in this order; empty slots draw nothing', () => {
  render(de(h(ui.AppHeader, { brand: h('span', null, 'pklnx'), search: h(ui.SearchField, { 'aria-label': 'Suchen' }), actions: h(ui.Button, { variant: 'plain' }, 'Neu') }, h('span', { className: 'extra' }, 'Mitte'))));
  const header = screen.getByRole('banner');
  assert.equal(header.tagName, 'HEADER');
  assert.deepEqual([...header.children].map((c) => c.className), ['pklnx-app-header__brand', 'pklnx-app-header__search', 'extra', 'pklnx-app-header__actions']);
  assert.ok(within(header).getByRole('searchbox', { name: 'Suchen' }));
  assert.ok(within(header).getByRole('button', { name: 'Neu' }));
  const { container } = render(h(ui.AppHeader, { 'aria-label': 'Leer' }));
  assert.equal(container.querySelector('header').children.length, 0);
});

// ------------------------------------------------------------------ refs (React 18.3: forwardRef)

test('refs reach the elements of the navigation components on React 18.3', () => {
  assert.match(React.version, /^18\./);
  const refs = Object.fromEntries(['list', 'listSection', 'item', 'tabs', 'tabList', 'tabPanel', 'nav', 'link', 'section', 'card', 'avatar', 'header'].map((k) => [k, React.createRef()]));
  render(de(h('div', null,
    h(ui.List, { ref: refs.list, 'aria-label': 'Ordner' }, h(ui.ListSection, { ref: refs.listSection, title: 'Postfächer' }, h(ui.ListItem, { ref: refs.item, id: 'a' }, 'A'))),
    h(ui.Tabs, { ref: refs.tabs }, h(ui.TabList, { ref: refs.tabList, 'aria-label': 'Ansicht' }, h(ui.Tab, { id: 't' }, 'T')), h(ui.TabPanel, { ref: refs.tabPanel, id: 't' }, 'P')),
    h(ui.NavigationSidebar, { ref: refs.nav, 'aria-label': 'Nav', presentation: 'sidebar' }, h(ui.NavigationSection, { ref: refs.section, title: 'Mail' }, h(ui.NavigationLink, { ref: refs.link, href: '#a' }, 'A'))),
    h(ui.AccountSwitcher, { ref: refs.card, accounts: ACCOUNTS }),
    h(ui.Avatar, { ref: refs.avatar, name: 'A B' }),
    h(ui.AppHeader, { ref: refs.header }),
  )));
  same(refs.list.current, screen.getByRole('grid'), 'List');
  same(refs.listSection.current, screen.getByRole('rowgroup'), 'ListSection');
  same(refs.item.current, screen.getByRole('row', { name: 'A' }), 'ListItem');
  same(refs.tabs.current, document.querySelector('.pklnx-tabs'), 'Tabs');
  same(refs.tabList.current, screen.getByRole('tablist'), 'TabList');
  same(refs.tabPanel.current, screen.getByRole('tabpanel'), 'TabPanel');
  same(refs.nav.current, screen.getByRole('navigation'), 'NavigationSidebar');
  same(refs.section.current, document.querySelector('.pklnx-sidebar-section'), 'NavigationSection');
  same(refs.link.current, screen.getByRole('link', { name: 'A' }), 'NavigationLink');
  same(refs.card.current, document.querySelector('.pklnx-account-switcher'), 'AccountSwitcher');
  same(refs.avatar.current, document.querySelector('.pklnx-avatar'), 'Avatar');
  same(refs.header.current, document.querySelector('.pklnx-app-header'), 'AppHeader');
});
