// The form controls of part 4 of #4 (TextField, SearchField, Select with SelectItem, Checkbox, RadioGroup with
// Radio, Switch): keyboard use as React Aria implements it (typing, Escape clearing the search field, the
// select's typeahead and list, Space toggling, the arrow keys of a radio group), names and labels, the
// description and the error linked to the field (aria-describedby), the invalid state, the marks drawn only
// in their state, and refs under the repository's React 18.3 (pklnx/design-system-legacy#107, coordinator note). Runs the built
// ui/index.js, what the package ships; user events through @testing-library/user-event in jsdom
// (scripts/ui-dom.mjs), no browser, no network. React Aria returns the focus to the trigger in an animation
// frame after an overlay closes; the tests wait for that frame (a signal), never for a time. DOM nodes are
// compared with ===, never handed to assert (its message would inspect the whole jsdom graph).
import './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as ui from '../ui/index.js';
import { readFileSync } from 'node:fs';
import { parseCss } from './css-selectors.mjs';

const h = React.createElement;
const de = (el) => h(ui.I18nProvider, { locale: 'de-DE' }, el);
const same = (a, b, message) => assert.ok(a === b, message);
const name = (el) => (el ? `${el.tagName.toLowerCase()} ${el.getAttribute('role') || ''} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40)}"` : 'null');
const focused = () => name(document.activeElement);
const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
// The ids an element's aria-describedby names, and the texts of those elements.
const described = (el) => (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent ?? `(no element #${id})`);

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

// ------------------------------------------------------------------ TextField

test('TextField: the label names the input; typing changes the value; the description and the error are linked to it, and the error makes it invalid', async () => {
  const values = [];
  render(de(h('div', null,
    h(ui.TextField, { label: 'Name', description: 'Wie auf dem Ausweis', onChange: (v) => values.push(v) }),
    h(ui.TextField, { label: 'E-Mail', type: 'email', defaultValue: 'robert@', error: 'Die Adresse ist unvollständig.' }),
  )));
  const user = userEvent.setup();
  const input = screen.getByRole('textbox', { name: 'Name' });
  assert.ok(input.classList.contains('pklnx-text-field__input'));
  assert.ok(input.closest('.pklnx-field.pklnx-text-field') !== null, 'in the field root');
  assert.deepEqual(described(input), ['Wie auf dem Ausweis']);
  assert.equal(input.getAttribute('aria-invalid'), null, 'valid without an error');
  await user.tab();
  same(document.activeElement, input, 'Tab reaches the field');
  assert.equal(input.getAttribute('data-focused'), 'true', 'focused: the ring shows');
  await user.keyboard('Anna');
  assert.equal(input.value, 'Anna');
  assert.deepEqual(values, ['A', 'An', 'Ann', 'Anna']);
  const mail = screen.getByRole('textbox', { name: 'E-Mail' });
  assert.equal(mail.getAttribute('type'), 'email');
  assert.equal(mail.getAttribute('aria-invalid'), 'true', 'an error makes it invalid');
  assert.equal(mail.getAttribute('data-invalid'), 'true', 'the boundary turns danger');
  assert.deepEqual(described(mail), ['Die Adresse ist unvollständig.']);
  const error = screen.getByText('Die Adresse ist unvollständig.');
  assert.ok(error.classList.contains('pklnx-field__error'));
  await user.tab();
  same(document.activeElement, mail, 'Tab moves on to the next field');
});

test('TextField: multiline is a text area with rows; aria-label names a field without a label; isInvalid decides over error, null counts as not given', () => {
  render(de(h('div', null,
    h(ui.TextField, { label: 'Notiz', multiline: true, rows: 3, placeholder: 'Ein paar Worte' }),
    h(ui.TextField, { 'aria-label': 'Betreff' }),
    h(ui.TextField, { label: 'A', error: 'Fehler', isInvalid: false }),
    h(ui.TextField, { label: 'B', error: 'Fehler B', isInvalid: null }),
    h(ui.TextField, { label: 'C', isInvalid: true }),
    h(ui.TextField, { label: 'D', error: null }),
  )));
  const note = screen.getByRole('textbox', { name: 'Notiz' });
  assert.equal(note.tagName, 'TEXTAREA');
  assert.equal(note.getAttribute('rows'), '3');
  assert.equal(note.getAttribute('placeholder'), 'Ein paar Worte');
  assert.ok(note.closest('.pklnx-text-field--multiline') !== null);
  assert.equal(screen.getByRole('textbox', { name: 'Betreff' }).tagName, 'INPUT');
  assert.equal(screen.getByRole('textbox', { name: 'A' }).getAttribute('aria-invalid'), null, 'isInvalid={false} keeps it valid');
  assert.ok(screen.queryByText('Fehler') === null, 'and hides the error text');
  assert.equal(screen.getByRole('textbox', { name: 'B' }).getAttribute('aria-invalid'), 'true', 'isInvalid={null} is not given: the error decides');
  assert.equal(screen.getByRole('textbox', { name: 'C' }).getAttribute('aria-invalid'), 'true', 'isInvalid without a text');
  assert.equal(screen.getByRole('textbox', { name: 'D' }).getAttribute('aria-invalid'), null, 'error={null} is no error');
});

test('TextField: isRequired with React Aria\'s native validation shows the browser\'s message in the error slot after a commit', async () => {
  render(de(h('form', null, h(ui.TextField, { label: 'Ort', isRequired: true, name: 'ort' }))));
  const input = screen.getByRole('textbox', { name: 'Ort' });
  assert.equal(input.required, true);
  assert.equal(input.getAttribute('aria-invalid'), null);
  await act(async () => { input.form.requestSubmit(); });
  assert.equal(input.getAttribute('aria-invalid'), 'true', 'invalid after the submit');
  assert.equal(described(input).length, 1, 'the message is linked to the field');
  assert.ok(document.querySelector('.pklnx-field__error') !== null, 'in the error slot');
});

// ------------------------------------------------------------------ SearchField

test('SearchField: a named searchbox in the fill box with the icon; Escape clears it; the clear button too, out of the Tab order, labelled by React Aria in German', async () => {
  const cleared = [];
  const submitted = [];
  render(de(h('div', null,
    h(ui.SearchField, { 'aria-label': 'Nachrichten durchsuchen', placeholder: 'Suchen', onClear: () => cleared.push(true), onSubmit: (v) => submitted.push(v) }),
    h(ui.Button, null, 'Danach'),
  )));
  const user = userEvent.setup();
  const input = screen.getByRole('searchbox', { name: 'Nachrichten durchsuchen' });
  const root = input.closest('.pklnx-search-field');
  assert.ok(root !== null && root.classList.contains('pklnx-field'));
  const box = input.closest('.pklnx-search-field__box');
  assert.ok(box !== null, 'the input lies in the box');
  assert.equal(box.getAttribute('role'), 'presentation', 'the box is no group');
  assert.equal(box.querySelector('.pklnx-search-field__icon').getAttribute('aria-hidden'), 'true', 'the search icon is hidden');
  assert.ok(box.querySelector('.pklnx-search-field__icon svg path') !== null, 'and drawn');
  assert.equal(root.getAttribute('data-empty'), 'true', 'empty: the clear button hides');
  await user.tab();
  same(document.activeElement, input);
  assert.equal(box.getAttribute('data-focus-within'), 'true', 'the ring shows around the box');
  await user.keyboard('Rechnung');
  assert.equal(input.value, 'Rechnung');
  assert.equal(root.getAttribute('data-empty'), null);
  await user.keyboard('{Enter}');
  assert.deepEqual(submitted, ['Rechnung']);
  await user.keyboard('{Escape}');
  assert.equal(input.value, '', 'Escape clears the field');
  assert.deepEqual(cleared, [true]);
  same(document.activeElement, input, 'the focus stays in the field');
  await user.keyboard('Beleg');
  const clear = screen.getByRole('button', { name: 'Suche zurücksetzen' });
  assert.ok(clear.classList.contains('pklnx-search-field__clear'));
  assert.equal(clear.getAttribute('tabindex'), '-1', 'not in the Tab order');
  await user.click(clear);
  assert.equal(input.value, '', 'the clear button clears it');
  assert.deepEqual(cleared, [true, true]);
  await user.tab();
  assert.equal(focused(), 'button  "Danach"', 'Tab skips the clear button');
});

test('SearchField: English label of the clear button under en-US, clearLabel overrides it; a visible label, a description and an error are linked', () => {
  render(h('div', null,
    h(ui.I18nProvider, { locale: 'en-US' }, h(ui.SearchField, { 'aria-label': 'Search', defaultValue: 'x' })),
    de(h(ui.SearchField, { label: 'Konten', defaultValue: 'y', clearLabel: 'Leeren', description: 'Name oder Adresse', error: 'Kein Konto gefunden.' })),
  ));
  assert.ok(screen.getByRole('button', { name: 'Clear search' }) !== null);
  assert.ok(screen.getByRole('button', { name: 'Leeren' }) !== null);
  const input = screen.getByRole('searchbox', { name: 'Konten' });
  assert.deepEqual(described(input), ['Name oder Adresse', 'Kein Konto gefunden.']);
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.equal(input.closest('.pklnx-search-field__box').getAttribute('data-invalid'), 'true', 'the box boundary turns danger');
});

// ------------------------------------------------------------------ Select

function selectApp(props = {}) {
  return de(h('div', null,
    h(ui.Select, { label: 'Ordner', description: 'Wohin die Nachricht kommt', ...props },
      h(ui.SelectItem, { id: 'inbox' }, 'Posteingang'),
      h(ui.SelectItem, { id: 'archive' }, 'Archiv'),
      h(ui.SelectItem, { id: 'receipts', isDisabled: true }, 'Belege'),
      h(ui.SelectItem, { id: 'newsletters', textValue: 'Newsletter' }, h('span', null, 'Newsletter')),
      h(ui.SelectItem, { id: 'sent' }, 'Gesendet')),
    h(ui.Button, null, 'Danach'),
  ));
}

test('Select: the trigger is named by its label and value; ArrowDown opens the list in the popover card; arrows, Home, End and typeahead move; Enter chooses, closes and returns the focus', async () => {
  const changes = [];
  const logged = await quiet(async () => {
    render(selectApp({ onChange: (v) => changes.push(v) }));
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: /Ordner/ });
    assert.ok(trigger.classList.contains('pklnx-select__button'));
    assert.equal(trigger.getAttribute('aria-haspopup'), 'listbox');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.ok(trigger.textContent.includes('Element wählen'), `React Aria's German placeholder (${trigger.textContent})`);
    assert.equal(trigger.querySelector('.pklnx-select__value').getAttribute('data-placeholder'), 'true');
    assert.equal(trigger.querySelector('.pklnx-select__chevron').getAttribute('aria-hidden'), 'true');
    assert.deepEqual(described(trigger), ['Wohin die Nachricht kommt']);
    await user.tab();
    same(document.activeElement, trigger);
    await user.keyboard('{ArrowDown}');
    const list = screen.getByRole('listbox', { name: 'Ordner' });
    assert.ok(list.classList.contains('pklnx-listbox') && list.closest('.pklnx-popover.pklnx-popover--select') !== null, 'the list lies in the popover card');
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(focused(), 'div option "Posteingang"', 'ArrowDown opens on the first option');
    await user.keyboard('{ArrowDown}');
    assert.equal(focused(), 'div option "Archiv"');
    await user.keyboard('{ArrowDown}');
    assert.equal(focused(), 'div option "Newsletter"', 'the disabled option is skipped');
    await user.keyboard('{End}');
    assert.equal(focused(), 'div option "Gesendet"', 'End');
    await user.keyboard('{Home}');
    assert.equal(focused(), 'div option "Posteingang"', 'Home');
    await user.keyboard('n');
    assert.equal(focused(), 'div option "Newsletter"', 'typeahead in the list, by textValue');
    assert.equal(document.activeElement.getAttribute('data-focus-visible'), 'true', 'keyboard focus: the inset ring');
    await user.keyboard('{Enter}');
    await frame();
    assert.ok(screen.queryByRole('listbox') === null, 'Enter closes the list');
    same(document.activeElement, trigger, `the focus returns to the trigger (${focused()})`);
    assert.deepEqual(changes, ['newsletters']);
    assert.equal(trigger.querySelector('.pklnx-select__value').textContent, 'Newsletter', 'the trigger shows the textValue');
    assert.equal(trigger.querySelector('.pklnx-select__value').getAttribute('data-placeholder'), null);
  });
  assert.deepEqual(logged, [], 'nothing is logged');
});

test('Select: typeahead on the closed trigger chooses without opening; Enter and Space open; Escape closes; only the chosen option carries the check mark', async () => {
  const changes = [];
  render(selectApp({ onChange: (v) => changes.push(v) }));
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: /Ordner/ });
  await user.tab();
  await user.keyboard('a');
  assert.deepEqual(changes, ['archive'], 'a letter on the closed trigger chooses the next option starting with it');
  assert.ok(screen.queryByRole('listbox') === null, 'without opening the list');
  assert.equal(trigger.querySelector('.pklnx-select__value').textContent, 'Archiv');
  for (const key of ['{Enter}', ' ']) {
    await user.keyboard(key);
    assert.ok(screen.queryByRole('listbox') !== null, `${key} opens`);
    assert.equal(focused(), 'div option "Archiv"', `${key} opens on the chosen option`);
    const options = screen.getAllByRole('option');
    const marked = options.filter((o) => o.querySelector('.pklnx-select-item__check svg') !== null).map((o) => o.textContent);
    assert.deepEqual(marked, ['Archiv'], 'the check mark is on the chosen option only');
    assert.equal(screen.getByRole('option', { name: 'Archiv' }).getAttribute('aria-selected'), 'true');
    assert.ok(options.every((o) => o.querySelector('.pklnx-select-item__check').getAttribute('aria-hidden') === 'true'), 'the mark is hidden from assistive technology');
    await user.keyboard('{Escape}');
    await frame();
    assert.ok(screen.queryByRole('listbox') === null, 'Escape closes');
    same(document.activeElement, trigger, 'the focus returns to the trigger');
  }
  assert.deepEqual(changes, ['archive'], 'Escape chooses nothing');
});

test('Select: a click opens it, a click on an option chooses it; value is controlled, null for none; an error makes it invalid', async () => {
  function Controlled() {
    const [value, setValue] = React.useState(null);
    return h('div', null, h('output', null, String(value)), h(ui.Select, { label: 'Konto', value, onChange: setValue, error: value === null ? 'Bitte wählen.' : undefined },
      h(ui.SelectItem, { id: 'work' }, 'Arbeit'), h(ui.SelectItem, { id: 'home' }, 'Privat')));
  }
  render(de(h(Controlled)));
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: /Konto/ });
  const root = trigger.closest('.pklnx-select');
  assert.equal(root.getAttribute('data-invalid'), 'true', 'invalid: the boundary turns danger');
  assert.deepEqual(described(trigger), ['Bitte wählen.']);
  await user.click(trigger);
  await user.click(screen.getByRole('option', { name: 'Privat' }));
  await frame();
  assert.equal(document.querySelector('output').textContent, 'home');
  assert.equal(root.getAttribute('data-invalid'), null, 'valid once chosen');
  assert.ok(screen.queryByText('Bitte wählen.') === null);
});

// Issue 15 (the Select README): what Tab does in the open list, React Aria 1.22.1's modal popover.
test('Select: Tab and Shift+Tab in the open list keep the focus on the option and the list open; a press outside closes it', async () => {
  render(selectApp());
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: /Ordner/ });
  await user.tab();
  await user.keyboard('{ArrowDown}');
  const first = screen.getByRole('option', { name: 'Posteingang' });
  same(document.activeElement, first, 'ArrowDown opens on the first option');
  await user.tab();
  assert.ok(screen.queryByRole('listbox') !== null, 'Tab: the list stays open');
  same(document.activeElement, first, `Tab: the focus stays on the option (${focused()})`);
  await user.tab({ shift: true });
  assert.ok(screen.queryByRole('listbox') !== null, 'Shift+Tab: the list stays open');
  same(document.activeElement, first, `Shift+Tab: the focus stays on the option (${focused()})`);
  await user.click(document.body);
  await frame();
  assert.ok(screen.queryByRole('listbox') === null, 'a press outside closes it');
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
});

// Issue 15 (the Select README): how the invalid state reaches assistive technology. React Aria 1.22.1 puts
// no aria-invalid on the trigger button; the error is in its aria-describedby, the boundary turns danger
// (`.pklnx-select[data-invalid] .pklnx-select__button`, its colour checked in ui-states).
test('Select: invalid sets no aria-invalid anywhere; the error is announced through the trigger\'s aria-describedby, after the description; the root carries data-invalid', async () => {
  render(de(h('div', null,
    h(ui.Select, { label: 'Ordner', description: 'Wohin die Nachricht kommt', error: 'Bitte wählen.' }, h(ui.SelectItem, { id: 'a' }, 'Archiv')),
    h(ui.Select, { label: 'Konto', isInvalid: true }, h(ui.SelectItem, { id: 'b' }, 'Arbeit')),
  )));
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name: /Ordner/ });
  const root = trigger.closest('.pklnx-select');
  assert.equal(trigger.getAttribute('aria-invalid'), null, 'no aria-invalid on the trigger');
  assert.deepEqual(described(trigger), ['Wohin die Nachricht kommt', 'Bitte wählen.'], 'the description, then the error');
  assert.equal(root.getAttribute('data-invalid'), 'true', 'the root: the danger boundary');
  const other = screen.getByRole('button', { name: /Konto/ });
  assert.equal(other.getAttribute('aria-invalid'), null, 'isInvalid without an error: no aria-invalid either');
  assert.equal(other.closest('.pklnx-select').getAttribute('data-invalid'), 'true', 'isInvalid alone: the danger boundary');
  assert.equal(document.querySelectorAll('[aria-invalid]').length, 0, 'no element of either select (the hidden <select> included) carries aria-invalid');
  await user.click(trigger);
  assert.ok(screen.queryByRole('listbox') !== null, 'open');
  assert.equal(document.querySelectorAll('[aria-invalid]').length, 0, 'nor the open list');
});

// Issue 15: the list is at least as wide as the trigger through the CSSOM min-width var(--trigger-width) on the
// popover (an inline style, which `style-src 'self'` allows); a class rule setting a width on the select popover
// never applied against it (the dead `.pklnx-popover--select { min-width: 180px }`, removed).
test('Select: the popover takes its min-width from the trigger (CSSOM var(--trigger-width)); ui/pklnx-ui.css sets no width on the select popover', async () => {
  render(selectApp({ defaultOpen: true }));
  await frame();
  const popover = document.querySelector('.pklnx-popover.pklnx-popover--select');
  assert.ok(popover !== null, 'the open select popover');
  assert.equal(popover.style.minWidth, 'var(--trigger-width)');
  const css = readFileSync(new URL('../ui/pklnx-ui.css', import.meta.url), 'utf8');
  const widths = parseCss(css).rules
    .filter((r) => r.selector.includes('pklnx-popover--select'))
    .flatMap((r) => r.decls.filter((d) => /^(min-|max-)?width$/.test(d.prop)).map((d) => `${r.selector} { ${d.prop}: ${d.value} }`));
  assert.deepEqual(widths, [], 'a width rule on the select popover');
});

// ------------------------------------------------------------------ Checkbox

test('Checkbox: a named checkbox; Space toggles it, a click on the label too; the check mark is drawn only when checked', async () => {
  const changes = [];
  render(de(h('div', null, h(ui.Checkbox, { onChange: (v) => changes.push(v), description: 'Auch für Unterordner' }, 'Ungelesene zuerst'))));
  const user = userEvent.setup();
  const box = screen.getByRole('checkbox', { name: 'Ungelesene zuerst' });
  const mark = () => document.querySelector('.pklnx-checkbox__box svg');
  assert.equal(box.checked, false);
  assert.ok(mark() === null, 'no mark while unchecked');
  assert.deepEqual(described(box), ['Auch für Unterordner']);
  await user.tab();
  same(document.activeElement, box);
  assert.equal(document.querySelector('.pklnx-checkbox__button').getAttribute('data-focus-visible'), 'true', 'keyboard focus: the ring');
  await user.keyboard(' ');
  assert.equal(box.checked, true, 'Space checks');
  assert.equal(document.querySelector('.pklnx-checkbox__button').getAttribute('data-selected'), 'true');
  assert.ok(mark() !== null && mark().querySelector('path').getAttribute('d') === 'M20 6 9 17l-5-5', 'the check mark');
  await user.keyboard(' ');
  assert.equal(box.checked, false, 'Space unchecks');
  await user.click(screen.getByText('Ungelesene zuerst'));
  assert.equal(box.checked, true, 'a click on the label checks');
  assert.deepEqual(changes, [true, false, true]);
});

test('Checkbox: indeterminate reads as mixed and draws the dash; an error marks it invalid and is linked; aria-label names one without a label', () => {
  render(de(h('div', null,
    h(ui.Checkbox, { isIndeterminate: true }, 'Alle auswählen'),
    h(ui.Checkbox, { error: 'Bitte zustimmen.' }, 'Bedingungen gelesen'),
    h(ui.Checkbox, { 'aria-label': 'Nachricht auswählen', defaultSelected: true }),
  )));
  // The native input's indeterminate state, which browsers expose as "mixed" (jsdom's role queries do not read it).
  const all = screen.getByRole('checkbox', { name: 'Alle auswählen' });
  assert.equal(all.indeterminate, true);
  assert.equal(all.checked, false);
  const dash = all.closest('.pklnx-checkbox__button').querySelector('.pklnx-checkbox__box svg path');
  assert.ok(dash !== null && dash.getAttribute('d') === 'M5 12h14', 'the dash (minus)');
  assert.equal(all.closest('.pklnx-checkbox__button').getAttribute('data-indeterminate'), 'true');
  const terms = screen.getByRole('checkbox', { name: 'Bedingungen gelesen' });
  assert.equal(terms.getAttribute('aria-invalid'), 'true');
  assert.deepEqual(described(terms), ['Bitte zustimmen.']);
  assert.equal(terms.closest('.pklnx-checkbox__button').getAttribute('data-invalid'), 'true');
  assert.equal(screen.getByRole('checkbox', { name: 'Nachricht auswählen' }).checked, true);
});

// Issue 15 (the Checkbox README): isIndeterminate is controlled in React Aria 1.22.1. A press calls onChange(true)
// and checks the input, but the box stays mixed with the dash while the prop is true; cleared in onChange, it
// shows the check mark.
test('Checkbox: isIndeterminate is controlled: a press calls onChange(true) but the dash stays until the app clears isIndeterminate in onChange', async () => {
  const kept = [];
  function Clearing() {
    const [state, setState] = React.useState({ selected: false, mixed: true });
    return h(ui.Checkbox, { isSelected: state.selected, isIndeterminate: state.mixed, onChange: (v) => setState({ selected: v, mixed: false }) }, 'Alle (geklärt)');
  }
  render(de(h('div', null,
    h(ui.Checkbox, { isIndeterminate: true, onChange: (v) => kept.push(v) }, 'Alle (bleibt)'),
    h(Clearing),
  )));
  const user = userEvent.setup();
  const path = (box) => box.closest('.pklnx-checkbox__button').querySelector('.pklnx-checkbox__box svg path')?.getAttribute('d') ?? null;
  const stays = screen.getByRole('checkbox', { name: 'Alle (bleibt)' });
  await user.click(stays);
  assert.deepEqual(kept, [true], 'onChange(true)');
  assert.equal(stays.checked, true, 'the input is checked');
  assert.equal(stays.indeterminate, true, 'but still mixed');
  assert.equal(stays.closest('.pklnx-checkbox__button').getAttribute('data-indeterminate'), 'true');
  assert.equal(path(stays), 'M5 12h14', 'the dash stays');
  const cleared = screen.getByRole('checkbox', { name: 'Alle (geklärt)' });
  assert.equal(cleared.indeterminate, true);
  await user.click(cleared);
  assert.equal(cleared.checked, true);
  assert.equal(cleared.indeterminate, false, 'cleared in onChange: no longer mixed');
  assert.equal(cleared.closest('.pklnx-checkbox__button').getAttribute('data-indeterminate'), null);
  assert.equal(path(cleared), 'M20 6 9 17l-5-5', 'the check mark');
});

// ------------------------------------------------------------------ RadioGroup

test('RadioGroup: a radiogroup named by its label; Tab enters at the chosen radio; the arrow keys move and choose, wrapping and skipping a disabled one', async () => {
  const changes = [];
  render(de(h('div', null,
    h(ui.Button, null, 'Davor'),
    h(ui.RadioGroup, { label: 'Ansicht', description: 'Gilt für alle Ordner', defaultValue: 'list', onChange: (v) => changes.push(v) },
      h(ui.Radio, { value: 'list' }, 'Liste'),
      h(ui.Radio, { value: 'grid', isDisabled: true }, 'Raster'),
      h(ui.Radio, { value: 'columns', description: 'Drei Spalten nebeneinander' }, 'Spalten')),
    h(ui.Button, null, 'Danach'),
  )));
  const user = userEvent.setup();
  const group = screen.getByRole('radiogroup', { name: 'Ansicht' });
  assert.ok(group.classList.contains('pklnx-radio-group') && group.classList.contains('pklnx-field'));
  assert.equal(group.getAttribute('data-orientation'), 'vertical');
  assert.deepEqual(described(group), ['Gilt für alle Ordner']);
  const columns = screen.getByRole('radio', { name: 'Spalten' });
  // React Aria links a radio to its own description and to the group's.
  assert.deepEqual(described(columns), ['Drei Spalten nebeneinander', 'Gilt für alle Ordner'], 'a radio\'s own description, then the group\'s');
  await user.tab();
  await user.tab();
  same(document.activeElement, screen.getByRole('radio', { name: 'Liste' }), 'Tab enters at the chosen radio');
  assert.equal(document.activeElement.closest('.pklnx-radio__button').getAttribute('data-focus-visible'), 'true');
  await user.keyboard('{ArrowDown}');
  same(document.activeElement, columns, 'ArrowDown skips the disabled radio');
  assert.equal(columns.checked, true, 'and chooses');
  await user.keyboard('{ArrowDown}');
  same(document.activeElement, screen.getByRole('radio', { name: 'Liste' }), 'ArrowDown on the last radio wraps around to the first');
  assert.equal(screen.getByRole('radio', { name: 'Liste' }).checked, true);
  await user.keyboard('{ArrowUp}');
  same(document.activeElement, columns, 'ArrowUp');
  assert.deepEqual(changes, ['columns', 'list', 'columns']);
  await user.tab();
  assert.equal(focused(), 'button  "Danach"', 'Tab leaves the group');
  await user.tab({ shift: true });
  same(document.activeElement, columns, 'Shift+Tab comes back to the chosen radio');
  assert.equal(columns.closest('.pklnx-radio__button').getAttribute('data-selected'), 'true', 'the chosen one: the dot shows');
});

test('RadioGroup: Space chooses the focused radio when none is chosen; an error marks the group invalid and is linked; horizontal orientation', async () => {
  const changes = [];
  render(de(h(ui.RadioGroup, { label: 'Zeitraum', orientation: 'horizontal', error: 'Bitte einen Zeitraum wählen.', onChange: (v) => changes.push(v) },
    h(ui.Radio, { value: 'day' }, 'Tag'), h(ui.Radio, { value: 'week' }, 'Woche'))));
  const user = userEvent.setup();
  const group = screen.getByRole('radiogroup', { name: 'Zeitraum' });
  assert.equal(group.getAttribute('data-orientation'), 'horizontal');
  assert.equal(group.getAttribute('aria-invalid'), 'true');
  assert.deepEqual(described(group), ['Bitte einen Zeitraum wählen.']);
  assert.ok(screen.getAllByRole('radio').every((r) => r.closest('.pklnx-radio__button').getAttribute('data-invalid') === 'true'), 'every circle draws the danger boundary');
  await user.tab();
  same(document.activeElement, screen.getByRole('radio', { name: 'Tag' }), 'none chosen: Tab enters at the first');
  assert.equal(document.activeElement.checked, false);
  await user.keyboard(' ');
  assert.equal(document.activeElement.checked, true, 'Space chooses');
  await user.keyboard('{ArrowRight}');
  assert.equal(screen.getByRole('radio', { name: 'Woche' }).checked, true, 'ArrowRight');
  assert.deepEqual(changes, ['day', 'week']);
});

// ------------------------------------------------------------------ Switch

test('Switch: a named switch; Space toggles it, a click on the label too; the description is linked', async () => {
  const changes = [];
  render(de(h(ui.Switch, { onChange: (v) => changes.push(v), description: 'Zeigt die erste Zeile jeder Nachricht' }, 'Vorschau')));
  const user = userEvent.setup();
  const sw = screen.getByRole('switch', { name: 'Vorschau' });
  assert.equal(sw.checked, false);
  assert.deepEqual(described(sw), ['Zeigt die erste Zeile jeder Nachricht']);
  const button = sw.closest('.pklnx-switch__button');
  assert.ok(button.querySelector('.pklnx-switch__track > .pklnx-switch__thumb') !== null, 'the thumb in the track');
  assert.equal(button.querySelector('.pklnx-switch__track').getAttribute('aria-hidden'), 'true');
  await user.tab();
  same(document.activeElement, sw);
  assert.equal(button.getAttribute('data-focus-visible'), 'true');
  await user.keyboard(' ');
  assert.equal(sw.checked, true, 'Space turns it on');
  assert.equal(button.getAttribute('data-selected'), 'true');
  await user.keyboard(' ');
  assert.equal(sw.checked, false, 'and off');
  await user.click(screen.getByText('Vorschau'));
  assert.equal(sw.checked, true, 'a click on the label');
  assert.deepEqual(changes, [true, false, true]);
});

test('disabled: a disabled field, checkbox, radio group and switch take no focus and no input, and draw at the disabled opacity (their roots)', async () => {
  const changes = [];
  render(de(h('div', null,
    h(ui.TextField, { label: 'Name', isDisabled: true }),
    h(ui.SearchField, { 'aria-label': 'Suchen', isDisabled: true }),
    h(ui.Select, { label: 'Ordner', isDisabled: true }, h(ui.SelectItem, { id: 'a' }, 'Archiv')),
    h(ui.Checkbox, { isDisabled: true, onChange: (v) => changes.push(v) }, 'Gesperrt'),
    h(ui.RadioGroup, { label: 'Ansicht', isDisabled: true }, h(ui.Radio, { value: 'a' }, 'A')),
    h(ui.Switch, { isDisabled: true, onChange: (v) => changes.push(v) }, 'Aus'),
    h(ui.Button, null, 'Danach'),
  )));
  const user = userEvent.setup();
  await user.tab();
  assert.equal(focused(), 'button  "Danach"', 'Tab skips every disabled control');
  await user.click(screen.getByText('Gesperrt'));
  await user.click(screen.getByText('Aus'));
  assert.deepEqual(changes, []);
  for (const sel of ['.pklnx-text-field', '.pklnx-search-field', '.pklnx-select', '.pklnx-checkbox', '.pklnx-radio-group', '.pklnx-switch']) {
    assert.equal(document.querySelector(sel).getAttribute('data-disabled'), 'true', `${sel}: data-disabled on the root`);
  }
});

// Issue 15: where FieldBaseProps.id goes (its comment in src/ui/index.d.ts).
test('id: on the input of TextField, SearchField and Checkbox, on the trigger button of Select, on the group element of RadioGroup', () => {
  render(de(h('div', null,
    h(ui.TextField, { label: 'Name', id: 'f-text' }),
    h(ui.SearchField, { 'aria-label': 'Suchen', id: 'f-search' }),
    h(ui.Select, { label: 'Ordner', id: 'f-select' }, h(ui.SelectItem, { id: 'a' }, 'Archiv')),
    h(ui.Checkbox, { id: 'f-check' }, 'Merken'),
    h(ui.RadioGroup, { label: 'Ansicht', id: 'f-group' }, h(ui.Radio, { value: 'a' }, 'A')),
  )));
  same(document.getElementById('f-text'), screen.getByRole('textbox', { name: 'Name' }), 'TextField: the input');
  same(document.getElementById('f-search'), screen.getByRole('searchbox', { name: 'Suchen' }), 'SearchField: the input');
  same(document.getElementById('f-select'), screen.getByRole('button', { name: /Ordner/ }), 'Select: the trigger button');
  same(document.getElementById('f-check'), screen.getByRole('checkbox', { name: 'Merken' }), 'Checkbox: the input');
  same(document.getElementById('f-group'), screen.getByRole('radiogroup', { name: 'Ansicht' }), 'RadioGroup: the group element');
});

// ------------------------------------------------------------------ refs on React 18.3 (pklnx/design-system-legacy#107, coordinator note)

test('refs: on React 18.3 a ref on every form control reaches its root element, inputRef the input, without a warning', async () => {
  assert.match(React.version, /^18\.3\./, 'the repository runs React 18.3');
  const keys = ['text', 'textInput', 'area', 'areaInput', 'search', 'searchInput', 'select', 'item', 'checkbox', 'group', 'radio', 'switch'];
  const refs = Object.fromEntries(keys.map((k) => [k, React.createRef()]));
  const logged = await quiet(async () => {
    render(de(h('div', null,
      h(ui.TextField, { label: 'Name', ref: refs.text, inputRef: refs.textInput }),
      h(ui.TextField, { label: 'Notiz', multiline: true, ref: refs.area, inputRef: refs.areaInput }),
      h(ui.SearchField, { 'aria-label': 'Suchen', ref: refs.search, inputRef: refs.searchInput }),
      h(ui.Select, { label: 'Ordner', ref: refs.select }, h(ui.SelectItem, { id: 'a' }, 'Archiv')),
      h(ui.Checkbox, { ref: refs.checkbox }, 'Merken'),
      h(ui.RadioGroup, { label: 'Ansicht', ref: refs.group }, h(ui.Radio, { value: 'a', ref: refs.radio }, 'A')),
      h(ui.Switch, { ref: refs.switch }, 'Vorschau'),
    )));
    await frame();
  });
  assert.deepEqual(logged.filter((l) => /ref/i.test(l)), [], 'no ref warning');
  same(refs.text.current, screen.getByRole('textbox', { name: 'Name' }).closest('.pklnx-text-field'), 'TextField: the root');
  same(refs.textInput.current, screen.getByRole('textbox', { name: 'Name' }), 'TextField inputRef: the input');
  same(refs.area.current, screen.getByRole('textbox', { name: 'Notiz' }).closest('.pklnx-text-field'), 'TextField multiline: the root');
  same(refs.areaInput.current, screen.getByRole('textbox', { name: 'Notiz' }), 'TextField multiline inputRef: the textarea');
  same(refs.search.current, screen.getByRole('searchbox').closest('.pklnx-search-field'), 'SearchField: the root');
  same(refs.searchInput.current, screen.getByRole('searchbox'), 'SearchField inputRef: the input');
  same(refs.select.current, document.querySelector('.pklnx-select'), 'Select: the root');
  same(refs.checkbox.current, document.querySelector('.pklnx-checkbox'), 'Checkbox: the root');
  same(refs.group.current, screen.getByRole('radiogroup'), 'RadioGroup: the group');
  same(refs.radio.current, document.querySelector('.pklnx-radio'), 'Radio: the root');
  same(refs.switch.current, document.querySelector('.pklnx-switch'), 'Switch: the root');
  // The focus can be moved with the input refs, as a consumer does after a dialog opens.
  act(() => refs.textInput.current.focus());
  same(document.activeElement, refs.textInput.current);
  // A SelectItem in an open Select (a modal overlay: the rest of the page is hidden while it is open).
  const logged2 = await quiet(async () => {
    render(de(h(ui.Select, { label: 'Ziel', defaultOpen: true }, h(ui.SelectItem, { id: 'a', ref: refs.item }, 'Archiv'))));
    await frame();
  });
  assert.deepEqual(logged2.filter((l) => /ref/i.test(l)), [], 'no ref warning');
  same(refs.item.current, screen.getByRole('option', { name: 'Archiv' }), 'SelectItem: the option');
});
