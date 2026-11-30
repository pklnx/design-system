// The data components of part 7 of #4 (Table with TableHeader, TableColumn, TableBody, TableRow and TableCell;
// DatePicker; Tree with TreeItem): the Tab order of each (where Tab enters and leaves), keyboard use as React
// Aria implements it (arrow keys, Home and End, Space and Enter in a table and a tree; segments, the calendar
// button, the calendar's arrow keys, Enter and Escape in a date picker; expanding and collapsing a tree row),
// accessible names and roles, `aria-sort`, the selection with its checkboxes, the empty state, the ISO date
// strings in and out, the built-in strings in German and English, refs under the repository's React 18.3, and
// the rules of the stylesheet these depend on (the right-aligned tabular figures, the tree's indentation, the
// chevron's turn under reduced motion). Runs the built ui/index.js, what the package ships; user events through
// @testing-library/user-event in jsdom (scripts/ui-dom.mjs), no browser, no network. Dates are given, never
// "today". DOM nodes are compared with ===, never handed to assert (its message would inspect the whole jsdom
// graph).
import './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as ui from '../ui/index.js';
import { parseCss, splitTopLevel } from './css-selectors.mjs';

const h = React.createElement;
const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
const en = (el) => h(ui.I18nProvider, { locale: 'en-US' }, el);
const same = (a, b, message) => assert.ok(a === b, message);
const label = (el) => (el ? `${el.tagName.toLowerCase()} ${el.getAttribute('role') || ''} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40)}"` : 'null');
const focused = () => label(document.activeElement);
const byIds = (ids) => (ids || '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent ?? `#${id} missing`).join(' ');
// React Aria moves the focus back after an overlay closes in an animation frame: the test waits for one.
const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
const around = (el) => de(h('div', null, h(ui.Button, null, 'Davor'), el, h(ui.Button, null, 'Danach')));
// Records console.warn and console.error while fn runs.
function quiet(fn) {
  const logged = [];
  const { warn, error } = console;
  console.warn = (...a) => logged.push(`warn: ${a.join(' ')}`);
  console.error = (...a) => logged.push(`error: ${a.join(' ')}`);
  try {
    return [fn(), logged];
  } finally {
    console.warn = warn;
    console.error = error;
  }
}

// ------------------------------------------------------------------ Table

const FILES = [
  { id: 'invoice', name: 'Rechnung.pdf', size: '1,2 MB' },
  { id: 'photo', name: 'Foto.jpg', size: '3,4 MB' },
  { id: 'contract', name: 'Vertrag.pdf', size: '0,8 MB' },
];
function files(props = {}, rows = FILES) {
  return h(ui.Table, { 'aria-label': 'Anhänge', ...props },
    h(ui.TableHeader, null,
      h(ui.TableColumn, { id: 'name', isRowHeader: true, allowsSorting: true }, 'Name'),
      h(ui.TableColumn, { id: 'size', align: 'end', allowsSorting: true }, 'Größe'),
      h(ui.TableColumn, { id: 'note' }, 'Notiz')),
    h(ui.TableBody, null, rows.map((f) => h(ui.TableRow, { key: f.id, id: f.id }, h(ui.TableCell, null, f.name), h(ui.TableCell, { align: 'end' }, f.size), h(ui.TableCell, null, '–')))));
}
const rowNames = () => screen.getAllByRole('row').slice(1).map((r) => byIds(r.getAttribute('aria-labelledby')));

test('Table: a grid named by aria-label; column headers; each row named by its row header cell; align="end" on a column and its cells', () => {
  render(de(files()));
  const grid = screen.getByRole('grid', { name: 'Anhänge' });
  assert.equal(grid.tagName, 'TABLE');
  assert.ok(grid.classList.contains('pklnx-table'));
  assert.deepEqual(screen.getAllByRole('columnheader').map((c) => c.textContent), ['Name', 'Größe', 'Notiz']);
  assert.deepEqual(rowNames(), ['Rechnung.pdf', 'Foto.jpg', 'Vertrag.pdf']);
  assert.ok(screen.getAllByRole('rowheader').every((c) => c.classList.contains('pklnx-table__cell')));
  const size = screen.getByRole('columnheader', { name: 'Größe' });
  assert.ok(size.classList.contains('pklnx-table__column--end'));
  assert.equal(document.querySelectorAll('.pklnx-table__cell--end').length, 3);
  assert.ok(!screen.getByRole('columnheader', { name: 'Name' }).classList.contains('pklnx-table__column--end'));
  assert.equal(document.querySelectorAll('input[type=checkbox]').length, 0, 'no checkboxes without a selection');
});

test('Table: Tab enters at a row and leaves to the next control; Shift+Tab goes back the same way', async () => {
  render(around(files()));
  const user = userEvent.setup();
  await user.tab();
  assert.equal(focused(), 'button  "Davor"');
  await user.tab();
  assert.equal(document.activeElement.getAttribute('role'), 'row');
  assert.equal(byIds(document.activeElement.getAttribute('aria-labelledby')), 'Rechnung.pdf');
  await user.tab();
  assert.equal(focused(), 'button  "Danach"', 'one Tab stop for the whole table');
  await user.tab({ shift: true });
  assert.equal(document.activeElement.getAttribute('role'), 'row', 'Shift+Tab comes back to the row');
  await user.tab({ shift: true });
  assert.equal(focused(), 'button  "Davor"');
});

test('Table: the arrow keys, Home and End move between rows; ArrowRight into the cells, ArrowUp onto the column headers', async () => {
  render(around(files()));
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  const at = () => (document.activeElement.getAttribute('role') === 'row' ? `row ${byIds(document.activeElement.getAttribute('aria-labelledby'))}` : `${document.activeElement.getAttribute('role')} ${document.activeElement.textContent}`);
  const moves = [];
  for (const key of ['{ArrowDown}', '{ArrowDown}', '{ArrowUp}', '{End}', '{Home}', '{ArrowRight}', '{ArrowRight}', '{ArrowUp}', '{ArrowLeft}']) {
    await user.keyboard(key);
    moves.push(at());
  }
  assert.deepEqual(moves, ['row Foto.jpg', 'row Vertrag.pdf', 'row Foto.jpg', 'row Vertrag.pdf', 'row Rechnung.pdf', 'rowheader Rechnung.pdf', 'gridcell 1,2 MB', 'columnheader Größe', 'columnheader Name']);
});

test('Table: a sortable column carries aria-sort; a press and Enter on its header call onSortChange; the sorted one shows its chevron', async () => {
  const sorts = [];
  function App() {
    const [sort, setSort] = React.useState({ column: 'name', direction: 'ascending' });
    return de(files({ sortDescriptor: sort, onSortChange: (d) => { sorts.push(`${d.column} ${d.direction}`); setSort(d); } }));
  }
  render(h(App));
  const header = (n) => screen.getByRole('columnheader', { name: n });
  assert.deepEqual(['Name', 'Größe', 'Notiz'].map((n) => header(n).getAttribute('aria-sort')), ['ascending', 'none', null]);
  assert.ok(header('Name').querySelector('.pklnx-table__sort svg') !== null, 'the sorted column shows its chevron');
  assert.ok(header('Größe').querySelector('.pklnx-table__sort') === null, 'an unsorted one does not');
  assert.equal(header('Name').querySelector('.pklnx-table__sort').getAttribute('aria-hidden'), 'true');
  const user = userEvent.setup();
  await user.click(header('Name'));
  assert.equal(header('Name').getAttribute('aria-sort'), 'descending');
  await user.click(header('Größe'));
  assert.equal(header('Größe').getAttribute('aria-sort'), 'ascending');
  // The keyboard: onto the header row, to the first column, Enter.
  await user.keyboard('{ArrowUp}{ArrowLeft}{Enter}');
  assert.deepEqual(sorts, ['name descending', 'size ascending', 'name ascending']);
  // Ascending draws the chevron up, descending down (different icons).
  await user.keyboard('{Enter}');
  const down = header('Name').querySelector('.pklnx-table__sort').innerHTML;
  await user.keyboard('{Enter}');
  assert.notEqual(header('Name').querySelector('.pklnx-table__sort').innerHTML, down);
});

test('Table: with selectionMode="multiple" each row has a checkbox "Auswählen" and the header one "Alles auswählen"; Space selects the focused row, the header checkbox all', async () => {
  const changes = [];
  render(around(files({ selectionMode: 'multiple', onSelectionChange: (keys) => changes.push(keys === 'all' ? 'all' : [...keys].sort().join(',')) })));
  const boxes = [...document.querySelectorAll('input[type=checkbox]')];
  assert.deepEqual(boxes.map((b) => b.getAttribute('aria-label')), ['Alles auswählen', 'Auswählen', 'Auswählen', 'Auswählen']);
  assert.ok(boxes.every((b) => b.closest('.pklnx-checkbox') !== null), 'the library Checkbox');
  assert.ok(document.querySelector('.pklnx-table__column--selection .pklnx-checkbox') !== null);
  assert.equal(document.querySelectorAll('.pklnx-table__cell--selection .pklnx-checkbox').length, 3);
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  await user.keyboard('{ArrowDown} ');
  const row = screen.getAllByRole('row')[2];
  assert.equal(row.getAttribute('aria-selected'), 'true');
  assert.ok(row.hasAttribute('data-selected'));
  assert.ok(boxes[2].checked, 'its checkbox is checked');
  await user.click(boxes[0]);
  assert.deepEqual(changes, ['photo', 'all']);
  assert.ok(screen.getAllByRole('row').slice(1).every((r) => r.getAttribute('aria-selected') === 'true'));
  // The checkboxes are not Tab stops of their own: Tab leaves the table.
  await user.tab();
  assert.equal(focused(), 'button  "Danach"');
});

test('Table: with selectionMode="single" the header has no select-all checkbox; Enter runs onRowAction; a disabled row is skipped', async () => {
  const actions = [];
  render(around(files({ selectionMode: 'single', disabledKeys: ['photo'], onRowAction: (k) => actions.push(k) })));
  assert.ok(document.querySelector('.pklnx-table__column--selection .pklnx-checkbox') === null, 'no select-all checkbox');
  assert.equal(document.querySelectorAll('.pklnx-table__cell--selection .pklnx-checkbox').length, 3);
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  await user.keyboard('{ArrowDown}');
  assert.equal(byIds(document.activeElement.getAttribute('aria-labelledby')), 'Vertrag.pdf', 'the disabled row is skipped');
  await user.keyboard('{Enter}');
  assert.deepEqual(actions, ['contract']);
});

test('Table: with selectionMode="single" the selection column header is named „Auswahl“ / „Selection“ by a visually hidden text (review A 1, B 3 of PR 42)', async () => {
  const header = () => document.querySelector('.pklnx-table__column--selection');
  const name = (el) => el.getAttribute('aria-label') || el.textContent.trim();
  let r = render(de(files({ selectionMode: 'single' })));
  assert.equal(header().getAttribute('role'), 'columnheader');
  assert.equal(name(header()), 'Auswahl');
  assert.ok(header().querySelector('.pklnx-table__selection-label') !== null, 'in the visually hidden span');
  // The header the keyboard reaches (ArrowRight onto the selection cell, ArrowUp onto its header) has the name.
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard('{ArrowRight}{ArrowUp}');
  assert.ok(document.activeElement === header(), `the selection column header has the focus (${focused()})`);
  r.unmount();
  r = render(en(files({ selectionMode: 'single' })));
  assert.equal(name(header()), 'Selection');
  r.unmount();
  // With `multiple` the header holds the select-all checkbox and no hidden name.
  render(de(files({ selectionMode: 'multiple' })));
  assert.ok(header().querySelector('.pklnx-table__selection-label') === null, 'no hidden name next to the checkbox');
});

test('Table: the visually hidden name of the selection column is clipped to 1px and out of the flow', () => {
  const css = parseCss(readFileSync(new URL('../ui/pklnx-ui.css', import.meta.url), 'utf8')).rules.filter((r) => !r.media && r.parents.length === 0);
  const decls = Object.fromEntries(css.filter((r) => splitTopLevel(r.selector, ',').includes('.pklnx-table__selection-label')).flatMap((r) => r.decls.map((d) => [d.prop, d.value])));
  assert.deepEqual([decls.position, decls.width, decls.height, decls.overflow, decls['clip-path'], decls['white-space']], ['absolute', '1px', '1px', 'hidden', 'inset(50%)', 'nowrap']);
});

test('TableBody: without rows the built-in empty state „Keine Einträge“ / „No entries“; emptyLabel and renderEmptyState override it; the empty table takes the focus itself', async () => {
  const empty = (props) => h(ui.Table, { 'aria-label': 'Leer' }, h(ui.TableHeader, null, h(ui.TableColumn, { isRowHeader: true }, 'Name')), h(ui.TableBody, props));
  let r = render(around(empty({})));
  assert.equal(document.querySelector('.pklnx-table__empty').textContent, 'Keine Einträge');
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  same(document.activeElement, screen.getByRole('grid'), 'the empty table is the Tab stop');
  await user.tab();
  assert.equal(focused(), 'button  "Danach"');
  r.unmount();
  r = render(en(empty({})));
  assert.equal(document.querySelector('.pklnx-table__empty').textContent, 'No entries');
  r.unmount();
  r = render(de(empty({ emptyLabel: 'Keine Anhänge' })));
  assert.equal(document.querySelector('.pklnx-table__empty').textContent, 'Keine Anhänge');
  r.unmount();
  render(de(empty({ emptyLabel: 'nicht das', renderEmptyState: () => h('b', null, 'Nichts gefunden') })));
  assert.equal(document.querySelector('.pklnx-table__empty').textContent, 'Nichts gefunden');
});

test('Table: columns and rows from data (`columns` and `items` with a function as children)', () => {
  const columns = [{ id: 'name', name: 'Name' }, { id: 'size', name: 'Größe' }];
  render(de(h(ui.Table, { 'aria-label': 'Anhänge' },
    h(ui.TableHeader, { columns }, (c) => h(ui.TableColumn, { id: c.id, isRowHeader: c.id === 'name' }, c.name)),
    h(ui.TableBody, { items: FILES }, (f) => h(ui.TableRow, { id: f.id, columns }, (c) => h(ui.TableCell, null, f[c.id]))))));
  assert.deepEqual(screen.getAllByRole('columnheader').map((c) => c.textContent), ['Name', 'Größe']);
  assert.deepEqual(rowNames(), ['Rechnung.pdf', 'Foto.jpg', 'Vertrag.pdf']);
  assert.deepEqual([...screen.getAllByRole('row')[2].children].map((c) => c.textContent), ['Foto.jpg', '3,4 MB']);
});

test('ui/pklnx-ui.css: right-aligned table columns and cells use tabular figures; the table as a whole does not (Inter widens punctuation there)', () => {
  const rules = parseCss(readFileSync(new URL('../ui/pklnx-ui.css', import.meta.url), 'utf8')).rules.filter((r) => !r.media);
  const decl = (sel, prop) => rules.filter((r) => splitTopLevel(r.selector, ',').includes(sel)).flatMap((r) => r.decls).filter((d) => d.prop === prop).at(-1)?.value;
  for (const sel of ['.pklnx-table__column--end', '.pklnx-table__cell--end']) {
    assert.equal(decl(sel, 'font-variant-numeric'), 'tabular-nums', sel);
    assert.equal(decl(sel, 'text-align'), 'end', sel);
  }
  assert.equal(decl('.pklnx-table', 'font-variant-numeric'), undefined);
  assert.equal(decl('.pklnx-date-picker__input', 'font-variant-numeric'), 'tabular-nums');
  assert.equal(decl('.pklnx-calendar__cell', 'font-variant-numeric'), 'tabular-nums');
});

// ------------------------------------------------------------------ DatePicker

// A segment's name is its type, then the field's label ("Tag, Fällig am"); the type and the text.
const segments = () => screen.getAllByRole('spinbutton').map((s) => `${s.getAttribute('aria-label').split(',')[0]} ${s.textContent}`);
const calendarButton = () => document.querySelector('.pklnx-date-picker__button');

test('DatePicker: the segments follow the locale (Tag, Monat, Jahr in de-DE; month, day, year in en-US) and show the ISO value', () => {
  const r = render(de(h(ui.DatePicker, { label: 'Fällig am', defaultValue: '2026-11-04' })));
  assert.deepEqual(segments(), ['Tag 4', 'Monat 11', 'Jahr 2026']);
  assert.equal(screen.getByRole('group', { name: 'Fällig am' }).classList.contains('pklnx-date-picker__group'), true);
  r.unmount();
  render(en(h(ui.DatePicker, { 'aria-label': 'Due date', defaultValue: '2026-11-04' })));
  assert.deepEqual(segments(), ['month 11', 'day 4', 'year 2026']);
  assert.equal(calendarButton().getAttribute('aria-label'), 'Calendar');
});

test('DatePicker: Tab moves through the segments to the calendar button („Kalender“, named with the field) and leaves', async () => {
  render(around(h(ui.DatePicker, { label: 'Fällig am', defaultValue: '2026-11-24' })));
  const user = userEvent.setup();
  const stops = [];
  for (let i = 0; i < 6; i++) {
    await user.tab();
    stops.push(document.activeElement.getAttribute('role') === 'spinbutton' ? `segment ${document.activeElement.getAttribute('aria-label').replace(/,\s*$/, '')}` : focused());
  }
  assert.deepEqual(stops, ['button  "Davor"', 'segment Tag', 'segment Monat', 'segment Jahr', 'button  "Kalender"', 'button  "Danach"']);
  same(screen.getByRole('button', { name: 'Kalender Fällig am' }), calendarButton(), 'the button is named „Kalender“ and by the label');
});

test('DatePicker: value and onChange are ISO date strings; ArrowUp on a segment changes the date; clearing every segment reports null', async () => {
  const changes = [];
  function App() {
    const [value, setValue] = React.useState('2026-11-24');
    return de(h(ui.DatePicker, { label: 'Datum', value, onChange: (v) => { changes.push(v); setValue(v); } }));
  }
  render(h(App));
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard('{ArrowUp}');
  assert.deepEqual(changes, ['2026-11-25']);
  await user.keyboard('{ArrowRight}{ArrowDown}');
  assert.deepEqual(changes, ['2026-11-25', '2026-10-25']);
  assert.deepEqual(segments(), ['Tag 25', 'Monat 10', 'Jahr 2026']);
  // Backspace from the year back to the day clears every segment (React Aria reports the date while it is complete).
  await user.keyboard('{ArrowRight}' + '{Backspace}'.repeat(12));
  assert.ok(screen.getAllByRole('spinbutton').every((seg) => seg.hasAttribute('data-placeholder')), 'every segment is empty');
  assert.equal(changes.at(-1), null);
});

test('DatePicker: null and \'\' are no date (empty segments); a string that is no ISO date throws (parseDate)', () => {
  for (const value of [null, '']) {
    const { unmount } = render(de(h(ui.DatePicker, { label: 'Datum', value })));
    assert.ok(screen.getAllByRole('spinbutton').every((s) => s.hasAttribute('data-placeholder')), `${JSON.stringify(value)}: placeholders`);
    unmount();
  }
  // A controlled date set back to null empties the field (null stays controlled: React Aria does not keep the old date).
  const { rerender, unmount } = render(de(h(ui.DatePicker, { label: 'Datum', value: '2026-11-24' })));
  assert.deepEqual(segments(), ['Tag 24', 'Monat 11', 'Jahr 2026']);
  rerender(de(h(ui.DatePicker, { label: 'Datum', value: null })));
  assert.ok(screen.getAllByRole('spinbutton').every((seg) => seg.hasAttribute('data-placeholder')), 'empty again');
  unmount();
  const [, logged] = quiet(() => assert.throws(() => render(de(h(ui.DatePicker, { label: 'Datum', value: '24.11.2026' }))), /Invalid ISO 8601 date string: 24\.11\.2026/));
  assert.ok(logged.length > 0, 'React reports the error');
});

test('DatePicker: the button opens the calendar (a dialog in the popover card): the month, the chosen day; ArrowRight and Enter choose the next day, close and return the focus to the button', async () => {
  const changes = [];
  render(de(h(ui.DatePicker, { label: 'Fällig am', defaultValue: '2026-11-24', onChange: (v) => changes.push(v) })));
  const user = userEvent.setup();
  await user.click(calendarButton());
  const dialog = screen.getByRole('dialog');
  assert.ok(dialog.closest('.pklnx-popover--calendar') !== null, 'in the popover card');
  assert.ok(dialog.getAttribute('aria-labelledby').split(' ').includes(calendarButton().id), 'the dialog is named by the calendar button and the label');
  assert.equal(document.querySelector('.pklnx-calendar__heading').textContent, 'November 2026');
  const grid = within(dialog).getByRole('grid');
  assert.equal(grid.getAttribute('aria-label'), 'November 2026');
  assert.match(document.activeElement.getAttribute('aria-label'), /^Dienstag, 24\. November 2026/, 'the focus is on the chosen day');
  assert.ok(document.activeElement.hasAttribute('data-selected'));
  assert.deepEqual(within(dialog).getAllByRole('button').filter((b) => b.classList.contains('pklnx-calendar__nav')).map((b) => b.getAttribute('aria-label')), ['Zurück', 'Weiter']);
  await user.keyboard('{ArrowRight}{Enter}');
  await frame();
  assert.deepEqual(changes, ['2026-11-25']);
  assert.ok(screen.queryByRole('dialog') === null, 'closed');
  same(document.activeElement, calendarButton(), 'the focus is back on the button');
  assert.deepEqual(segments(), ['Tag 25', 'Monat 11', 'Jahr 2026']);
});

test('DatePicker: Alt+ArrowDown opens the calendar from a segment; PageDown moves a month; Escape closes without a change and returns the focus; Tab stays inside the calendar', async () => {
  const changes = [];
  render(around(h(ui.DatePicker, { label: 'Datum', defaultValue: '2026-11-24', onChange: (v) => changes.push(v) })));
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
  assert.ok(screen.queryByRole('dialog') !== null, 'open');
  await user.keyboard('{PageDown}');
  assert.equal(document.querySelector('.pklnx-calendar__heading').textContent, 'Dezember 2026');
  assert.match(document.activeElement.getAttribute('aria-label'), /24\. Dezember 2026/);
  const inside = [];
  for (let i = 0; i < 4; i++) {
    await user.tab();
    inside.push(document.activeElement.closest('[role=dialog]') !== null);
  }
  assert.deepEqual(inside, [true, true, true, true], 'the focus stays in the calendar');
  await user.keyboard('{Escape}');
  await frame();
  assert.ok(screen.queryByRole('dialog') === null, 'the calendar is closed');
  assert.deepEqual(changes, []);
  assert.ok(document.activeElement.closest('.pklnx-date-picker') !== null, `the focus is back in the field (${focused()})`);
});

test('DatePicker: minValue and maxValue limit the calendar; isDateUnavailable receives ISO strings and its days cannot be chosen', async () => {
  const asked = new Set();
  const changes = [];
  render(de(h(ui.DatePicker, { label: 'Datum', defaultValue: '2026-11-24', minValue: '2026-11-10', maxValue: '2026-11-27', isDateUnavailable: (d) => { asked.add(d); return d === '2026-11-25'; }, onChange: (v) => changes.push(v), defaultOpen: true })));
  assert.ok(asked.has('2026-11-25') && [...asked].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)), 'ISO strings');
  const day = (n) => [...document.querySelectorAll('.pklnx-calendar__cell')].find((c) => c.textContent === String(n) && !c.hasAttribute('data-outside-month'));
  assert.equal(day(9).getAttribute('aria-disabled'), 'true', 'before minValue');
  assert.ok(day(9).hasAttribute('data-disabled') && day(28).hasAttribute('data-disabled'), 'drawn disabled (pklnx-opacity-disabled)');
  assert.equal(day(28).getAttribute('aria-disabled'), 'true', 'after maxValue');
  assert.ok(day(25).hasAttribute('data-unavailable'));
  assert.equal(day(26).getAttribute('aria-disabled'), null);
  const [prev, next] = document.querySelectorAll('.pklnx-calendar__nav');
  assert.ok(prev.disabled && next.disabled, 'no other month to go to');
  // Choosing the unavailable day, by Enter or by a press, is refused; the day next to it is chosen.
  const user = userEvent.setup();
  assert.ok(document.activeElement === day(24), `the chosen day has the focus (${focused()})`);
  await user.keyboard('{ArrowRight}');
  assert.ok(document.activeElement === day(25), `ArrowRight reaches the unavailable day (${focused()})`);
  await user.keyboard('{Enter}');
  assert.deepEqual(changes, [], 'Enter on the unavailable day changes nothing');
  await user.click(day(25));
  assert.deepEqual(changes, [], 'a press on the unavailable day changes nothing');
  assert.ok(screen.queryByRole('dialog') !== null, 'the calendar stays open');
  await user.click(day(26));
  assert.deepEqual(changes, ['2026-11-26'], 'an available day is chosen');
});

test('DatePicker: with a name a hidden input carries the ISO date for a form', () => {
  render(de(h(ui.DatePicker, { label: 'Datum', name: 'due', defaultValue: '2026-11-24' })));
  assert.equal(document.querySelector('input[name=due]').value, '2026-11-24');
});

test('DatePicker: description and error describe the field; an error makes it invalid (group and boundary); isInvalid={false} keeps it valid', () => {
  const { unmount } = render(de(h(ui.DatePicker, { label: 'Abreise', description: 'TT.MM.JJJJ', error: 'Das Datum liegt in der Vergangenheit.', defaultValue: '2026-11-02' })));
  const group = screen.getByRole('group', { name: 'Abreise' });
  assert.ok(group.hasAttribute('data-invalid'));
  // React Aria describes the field by the chosen date too („Ausgewähltes Datum: …“), then the description and the error.
  assert.match(byIds(screen.getAllByRole('spinbutton')[0].getAttribute('aria-describedby')), /TT\.MM\.JJJJ Das Datum liegt in der Vergangenheit\.$/);
  assert.equal(document.querySelector('.pklnx-field__error').textContent, 'Das Datum liegt in der Vergangenheit.');
  unmount();
  render(de(h(ui.DatePicker, { label: 'Abreise', error: 'Fehler', isInvalid: false })));
  assert.ok(!screen.getByRole('group', { name: 'Abreise' }).hasAttribute('data-invalid'));
});

// ------------------------------------------------------------------ Tree

function folders(props = {}) {
  return h(ui.Tree, { 'aria-label': 'Ordner', ...props },
    h(ui.TreeItem, { id: 'inbox', label: 'Posteingang', icon: h(ui.InboxIcon), count: 12 },
      h(ui.TreeItem, { id: 'receipts', label: 'Belege', count: '38' }),
      h(ui.TreeItem, { id: 'news', label: 'Newsletter' })),
    h(ui.TreeItem, { id: 'archive', label: 'Archiv' },
      h(ui.TreeItem, { id: '2025', label: '2025' })),
    h(ui.TreeItem, { id: 'sent', label: h('b', null, 'Gesendet'), textValue: 'Gesendet' }));
}
const visibleRows = () => screen.getAllByRole('row').map((r) => `${r.getAttribute('aria-level')} ${r.getAttribute('aria-label')}${r.hasAttribute('aria-expanded') ? ` ${r.getAttribute('aria-expanded') === 'true' ? 'open' : 'closed'}` : ''}`);

test('Tree: a treegrid named by aria-label; rows with their level and expanded state; a count joins the name; textValue names a row whose label is not a string', () => {
  const [, logged] = quiet(() => render(de(folders({ defaultExpandedKeys: ['inbox'] }))));
  assert.deepEqual(logged, [], 'React Aria warns about nothing (textValue, the expand buttons)');
  const tree = screen.getByRole('treegrid', { name: 'Ordner' });
  assert.ok(tree.classList.contains('pklnx-tree'));
  assert.deepEqual(visibleRows(), ['1 Posteingang 12 open', '2 Belege 38', '2 Newsletter', '1 Archiv closed', '1 Gesendet']);
  const inbox = screen.getByRole('row', { name: 'Posteingang 12' });
  assert.equal(inbox.querySelector('.pklnx-tree-item__icon').getAttribute('aria-hidden'), 'true');
  assert.equal(inbox.querySelector('.pklnx-tree-item__count').textContent, '12');
  // The level for the indentation (React's style prop: CSSOM, not a style attribute write).
  assert.deepEqual(screen.getAllByRole('row').map((r) => r.style.getPropertyValue('--pklnx-tree-level')), ['1', '2', '2', '1', '1']);
});

test('Tree: the chevron is React Aria\'s expand button („Reduzieren“ / „Erweitern“, „Collapse“ / „Expand“), out of the Tab order; a press toggles the row; a row without children has none', async () => {
  const { unmount } = render(de(folders({ defaultExpandedKeys: ['inbox'] })));
  const chevrons = [...document.querySelectorAll('.pklnx-tree-item__chevron')];
  assert.deepEqual(chevrons.map((c) => [c.tagName, c.getAttribute('aria-label'), c.getAttribute('tabindex')]), [['BUTTON', 'Reduzieren', '-1'], ['BUTTON', 'Erweitern', '-1']]);
  assert.equal(chevrons[0].querySelector('svg').getAttribute('aria-hidden'), 'true');
  assert.ok(screen.getByRole('row', { name: 'Gesendet' }).querySelector('.pklnx-tree-item__chevron') === null, 'no chevron');
  assert.ok(screen.getByRole('row', { name: 'Gesendet' }).querySelector('.pklnx-tree-item__spacer') !== null, 'it keeps the place');
  await userEvent.setup().click(chevrons[1]);
  assert.deepEqual(visibleRows().slice(3), ['1 Archiv open', '2 2025', '1 Gesendet']);
  unmount();
  render(en(folders()));
  assert.deepEqual([...document.querySelectorAll('.pklnx-tree-item__chevron')].map((c) => c.getAttribute('aria-label')), ['Expand', 'Expand']);
});

test('Tree: Tab enters at a row and leaves; ArrowRight expands (and on an expanded row stays), ArrowLeft collapses or moves to the parent, ArrowDown and ArrowUp, Home, End and typeahead move', async () => {
  const expanded = [];
  render(around(folders({ onExpandedChange: (keys) => expanded.push([...keys].sort().join(',')) })));
  const user = userEvent.setup();
  await user.tab();
  await user.tab();
  assert.equal(focused(), 'div row "Posteingang 12"');
  const moves = [];
  for (const key of ['{ArrowRight}', '{ArrowRight}', '{ArrowDown}', '{ArrowDown}', '{ArrowLeft}', '{ArrowLeft}', '{End}', '{Home}', 'a']) {
    await user.keyboard(key);
    moves.push(document.activeElement.getAttribute('aria-label'));
  }
  // The second ArrowRight, on the expanded row, keeps the focus there (it does not move to the first child).
  assert.deepEqual(moves, ['Posteingang 12', 'Posteingang 12', 'Belege 38', 'Newsletter', 'Posteingang 12', 'Posteingang 12', 'Gesendet', 'Posteingang 12', 'Archiv']);
  assert.deepEqual(expanded, ['inbox', '']);
  await user.tab();
  assert.equal(focused(), 'button  "Danach"', 'one Tab stop for the whole tree');
});

test('Tree: the README and the component comment describe ArrowRight as React Aria implements it (review B 2 of PR 42)', () => {
  for (const file of ['../project/components/Tree/README.md', '../src/ui/Tree.jsx']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\n\/\/ ?/g, ' ');
    assert.match(text, /ArrowRight expands a row,/, `${file}: ArrowRight expands a row`);
    assert.doesNotMatch(text, /first child/, `${file}: ArrowRight does not move to the first child`);
  }
});

test('Tree: Space selects the focused row (onSelectionChange), the selected row is aria-selected; a disabled row is skipped', async () => {
  const changes = [];
  render(de(folders({ selectionMode: 'single', defaultExpandedKeys: ['inbox'], disabledKeys: ['receipts'], onSelectionChange: (keys) => changes.push([...keys].join(',')) })));
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard('{ArrowDown}');
  assert.equal(document.activeElement.getAttribute('aria-label'), 'Newsletter', 'the disabled row is skipped');
  await user.keyboard(' ');
  assert.deepEqual(changes, ['news']);
  const row = screen.getByRole('row', { name: 'Newsletter' });
  assert.equal(row.getAttribute('aria-selected'), 'true');
  assert.ok(row.hasAttribute('data-selected'));
});

test('Tree: a style of the caller (an object or a function of the render props) is kept next to the level', () => {
  render(de(h(ui.Tree, { 'aria-label': 'Ordner' },
    h(ui.TreeItem, { id: 'a', label: 'A', style: { minHeight: '50px' } }),
    h(ui.TreeItem, { id: 'b', label: 'B', style: ({ level }) => ({ minHeight: `${level * 10}px` }) }))));
  const [a, b] = screen.getAllByRole('row');
  assert.deepEqual([a.style.minHeight, a.style.getPropertyValue('--pklnx-tree-level')], ['50px', '1']);
  assert.deepEqual([b.style.minHeight, b.style.getPropertyValue('--pklnx-tree-level')], ['10px', '1']);
});

test('ui/pklnx-ui.css: a tree row is indented by its level; the chevron turns down while expanded, with a motion token (0ms under reduced motion)', () => {
  const rules = parseCss(readFileSync(new URL('../ui/pklnx-ui.css', import.meta.url), 'utf8')).rules.filter((r) => !r.media);
  const decl = (sel, prop) => rules.filter((r) => splitTopLevel(r.selector, ',').includes(sel)).flatMap((r) => r.decls).filter((d) => d.prop === prop).at(-1)?.value;
  assert.equal(decl('.pklnx-tree-item', 'padding-left'), 'calc(var(--pklnx-space-10) + (var(--pklnx-tree-level) - 1) * var(--pklnx-space-20))');
  assert.equal(decl('.pklnx-tree-item[data-expanded] .pklnx-tree-item__chevron > .pklnx-icon', 'transform'), 'rotate(90deg)');
  assert.equal(decl('.pklnx-tree-item__chevron > .pklnx-icon', 'transition'), 'transform var(--pklnx-duration-fast) var(--pklnx-ease)');
  const theme = parseCss(readFileSync(new URL('../theme/pklnx.css', import.meta.url), 'utf8'));
  const reduced = theme.rules.filter((r) => /prefers-reduced-motion:\s*reduce/.test(r.media ?? '')).flatMap((r) => r.decls);
  assert.ok(reduced.some((d) => d.prop === '--pklnx-duration-fast' && d.value === '0ms'), 'the token is 0ms under reduced motion');
});

// ------------------------------------------------------------------ refs

test('refs reach the elements of the data components on React 18.3', () => {
  assert.match(React.version, /^18\./);
  const refs = Object.fromEntries(['table', 'header', 'column', 'body', 'row', 'cell', 'picker', 'tree', 'item'].map((k) => [k, React.createRef()]));
  render(de(h('div', null,
    h(ui.Table, { ref: refs.table, 'aria-label': 'Anhänge' },
      h(ui.TableHeader, { ref: refs.header }, h(ui.TableColumn, { ref: refs.column, isRowHeader: true }, 'Name')),
      h(ui.TableBody, { ref: refs.body }, h(ui.TableRow, { ref: refs.row, id: 'a' }, h(ui.TableCell, { ref: refs.cell }, 'Rechnung.pdf')))),
    h(ui.DatePicker, { ref: refs.picker, label: 'Datum' }),
    h(ui.Tree, { ref: refs.tree, 'aria-label': 'Ordner' }, h(ui.TreeItem, { ref: refs.item, id: 'x', label: 'Archiv' })),
  )));
  same(refs.table.current, screen.getByRole('grid'), 'Table');
  same(refs.header.current, document.querySelector('thead.pklnx-table__header'), 'TableHeader');
  same(refs.column.current, screen.getByRole('columnheader'), 'TableColumn');
  same(refs.body.current, document.querySelector('tbody.pklnx-table__body'), 'TableBody');
  same(refs.row.current, screen.getAllByRole('row')[1], 'TableRow');
  same(refs.cell.current, screen.getByRole('rowheader'), 'TableCell');
  same(refs.picker.current, document.querySelector('.pklnx-date-picker'), 'DatePicker');
  same(refs.tree.current, screen.getByRole('treegrid'), 'Tree');
  same(refs.item.current, screen.getAllByRole('row').at(-1), 'TreeItem');
});
