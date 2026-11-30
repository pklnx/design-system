// Contrast of the component states (pklnx/design-system-legacy#92, plan A5 "State rules" and "Tests"). For every
// component and state the table below names the selectors that apply, in cascade order (base, then
// the state); the test reads ui/pklnx-ui.css with parseCss, takes the label colour and the ground the
// rules set (a background-image gradient of a token laid over the background colour; a translucent
// fill over each ground the component sits on), and checks with the resolved foundation in both themes:
//   - every label holds 4.5:1 on its ground, and the pair is in FOUNDATION_PAIRS with at least 4.5;
//   - the focus ring is `focus-width solid focus`, drawn outside on controls (offset `focus-offset`) and
//     inset on rows (offset minus the width: menu items), and `focus` holds 3:1 on every ground the ring
//     lies on, a FOUNDATION_PAIRS pair;
//   - a selected state whose indicator is below 3:1 on its ground has the named non-colour cue in the CSS
//     (the selected segment: weight 600 and shadow-control; a selected menu item: its check mark);
//   - boundaries, checked fills and the switch thumb (part 4) hold 3:1 on what lies next to them: the field's
//     own ground inside its boundary and the grounds around the control, a FOUNDATION_PAIRS pair (BOUNDARIES);
//   - hover and pressed fills are pointer feedback and exempt themselves, their labels are not;
//     disabled is exempt (WCAG) and draws at pklnx-opacity-disabled;
//   - part 5: icons, chevrons and indicators (GRAPHICS) hold 3:1 on their grounds; on a `selected` row or
//     link everything is `on-selected`, the keyboard ring too (SELECTED_RINGS: `focus` on `selected` is 2.95
//     in dark); a selected row is told apart by weight 600 as well (its fill is below 3:1 against the
//     list); the header's labels lie on `header@ground`, and its actions under the pointer on highlight over
//     it (a translucent over a translucent, computed in its own test);
//   - part 6: a tag is `tag` on its opaque `tag-fill`, a selected one `on-accent` on the `accent` (3:1 and more
//     against the grounds and an unselected tag); the status word and icon of a notification (on its own
//     `surface`) and of a toast (on its own `surface-raised`) are in the status colour; the progress bar and
//     the spinner's arc are `accent` on their `fill` track and the grounds around; a toast's keyboard ring is
//     inset (what lies behind a toast is unknown), and so is the ring every toast draws while the region
//     itself has the keyboard focus (F6). Skeleton shapes are exempt (hidden, plan A5);
//   - part 7: a table row lies on `surface`, `highlight` over it or, selected, `accent-subtle` over it (at weight 600,
//     its checkbox checked: `accent` 3:1 on accent-subtle@surface); a table, its column headers, rows and cells and a
//     tree and its rows draw the inset ring, the checkbox of a row the outside one on the row's grounds; a tree row is
//     the List's (`selected`, `on-selected` ring); the focused date segment and the calendar button with the keyboard
//     focus are filled with `accent` (3:1 on `field`, the one pair part 7 adds) with `on-accent` text; the calendar's
//     days and header buttons lie in the popover card, the chosen day filled with `accent`, today `accent`; an
//     unavailable day is struck through, the days outside the month are hidden and an expanded tree row turns its
//     chevron (STATE_CUES: cues without a colour).
// Every state rule of the stylesheet is in the table, so a new state cannot go unchecked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast, deriveScale, groundColour, over } from './palette.mjs';
import { FOUNDATION_PAIRS, resolveFoundation } from './foundation.mjs';
import { parseCss, splitTopLevel } from './css-selectors.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const brand = JSON.parse(read('theme/brand.json'));
const resolved = resolveFoundation(JSON.parse(read('theme/foundation.json')), brand, deriveScale(brand), { unicode: JSON.parse(read('node_modules/@fontsource-variable/inter/unicode.json')) });
const THEMES = ['light', 'dark'];

// ------------------------------------------------------------------ the stylesheet as the test reads it

// rules: [{ selectors: [...], decls }] of the top level (no @media: the coarse-pointer sizes set no colour).
function stylesheet(css) {
  return parseCss(css).rules.filter((r) => !r.media && !r.supports && r.parents.length === 0).map((r) => ({ selectors: splitTopLevel(r.selector, ','), decls: r.decls }));
}
// The value of `prop` for the selector chain: the last chain entry that sets it wins (each entry is
// more specific than the one before), and within one entry the last declaration.
function effective(rules, chain, prop) {
  let value;
  for (const sel of chain) {
    if (!rules.some((r) => r.selectors.includes(sel))) throw new Error(`no rule for ${sel}`);
    for (const r of rules) if (r.selectors.includes(sel)) for (const d of r.decls) if (d.prop === prop) value = d.value;
  }
  return value;
}
const tokenOf = (value) => /^var\(--pklnx-([\w-]+)\)$/.exec(value ?? '')?.[1] ?? null;
const isTranslucent = (token) => THEMES.some((t) => /^rgba\(/.test(resolved.colors[t][token]));
const ratio = (theme, fg, ground) => {
  const all = resolved.colors[theme];
  const g = groundColour(all, ground);
  return Math.round(contrast(over(all[fg], g), g) * 100) / 100;
};
const inPairs = (fg, ground, min) => FOUNDATION_PAIRS.some(([f, grounds, m]) => f === fg && grounds.includes(ground) && m >= min);

// The grounds a state's label lies on: a gradient token over the background colour; a translucent
// background over each container ground; no background: the container grounds.
function groundsOf(rules, chain, containers) {
  const bg = effective(rules, chain, 'background-color');
  const img = effective(rules, chain, 'background-image');
  const bgToken = tokenOf(bg);
  if (bg !== undefined && bg !== 'transparent' && !bgToken) throw new Error(`${chain.at(-1)}: background-color ${bg} is not a token`);
  let imgToken = null;
  if (img !== undefined && img !== 'none') {
    const m = /^linear-gradient\(var\(--pklnx-([\w-]+)\), var\(--pklnx-\1\)\)$/.exec(img);
    if (!m) throw new Error(`${chain.at(-1)}: background-image ${img} is not a token gradient`);
    imgToken = m[1];
  }
  const under = !bgToken ? containers : isTranslucent(bgToken) ? containers.map((c) => `${bgToken}@${c}`) : [bgToken];
  if (imgToken && under.some((g) => g.includes('@'))) throw new Error(`${chain.at(-1)}: a gradient over a translucent fill`);
  return imgToken ? under.map((g) => `${imgToken}@${g}`) : under;
}

// ------------------------------------------------------------------ the table

// The grounds a Button sits on (ground, cards, dialogs, menus and popovers); a segment sits on its
// track; a menu item and what it holds on the popover card, and on its highlight when it is focused.
const ON = ['ground', 'surface', 'surface-raised'];
const TRACK = ['fill'];
const CARD = ['surface-raised'];
const ITEM_FOCUSED = ['highlight@surface-raised'];
// The search field's box (its fill; a test below pins it), on which its input, icon and clear button lie.
const SEARCH = ['fill'];
// Part 5. The list and the sidebar bring their own `surface`; a row under the pointer lies on highlight over
// it; a selected row of the default list and the current link on `selected`, a selected message row on
// accent-subtle over surface. The header is translucent over the page's ground.
const LIST = ['surface'];
const ROW_HOVER = ['highlight@surface'];
const ROW_SELECTED = ['selected'];
const MESSAGE_SELECTED = ['accent-subtle@surface'];
const HEADER = ['header@ground'];
// Part 6. A notification brings its own surface, a toast its own surface-raised (both opaque).
const NOTE = ['surface'];
const TOAST = ['surface-raised'];
// Part 7. The date field's own ground: the segments and the calendar button lie on it.
const FIELD = ['field'];
// The grounds of a table row: the table's surface, highlight over it (under the pointer), accent-subtle over it (selected).
const TABLE_ROWS = ['surface', 'highlight@surface', 'accent-subtle@surface'];
const STATUS_COLOURS = { info: 'accent', success: 'success', warning: 'warning', danger: 'danger' };
// The status word of a notification or a toast: the base rule, then the status's own (info has none).
const statusChain = (base, part, status) => [`.${base}__${part}`, ...(status === 'info' ? [] : [`.${base}--${status} .${base}__${part}`])];
const button = (v) => {
  const base = ['.pklnx-button', `.pklnx-button--${v}`];
  return [
    { name: `Button ${v}`, state: 'default', chain: base, containers: ON },
    { name: `Button ${v}`, state: 'hover', chain: [...base, `.pklnx-button--${v}[data-hovered]`], containers: ON },
    { name: `Button ${v}`, state: 'pressed', chain: [...base, `.pklnx-button--${v}[data-hovered]`, `.pklnx-button--${v}[data-pressed]`], containers: ON },
  ];
};
const LABELS = [
  ...['primary', 'secondary', 'plain', 'danger'].flatMap(button),
  { name: 'SegmentedControl segment', state: 'default', chain: ['.pklnx-segment'], containers: TRACK },
  { name: 'SegmentedControl segment', state: 'hover', chain: ['.pklnx-segment', '.pklnx-segment[data-hovered]:not([data-selected])'], containers: TRACK },
  { name: 'SegmentedControl segment', state: 'pressed', chain: ['.pklnx-segment', '.pklnx-segment[data-hovered]:not([data-selected])', '.pklnx-segment[data-pressed]:not([data-selected])'], containers: TRACK },
  { name: 'SegmentedControl segment', state: 'selected', chain: ['.pklnx-segment', '.pklnx-segment[data-selected]'], containers: TRACK },
  { name: 'Card', state: 'default', chain: ['.pklnx-card'], containers: ['ground'] },
  // Part 3: the overlays. The popover card and the dialog bring their own opaque grounds.
  { name: 'Popover', state: 'default', chain: ['.pklnx-popover'], containers: ['ground'] },
  { name: 'Menu item', state: 'default', chain: ['.pklnx-menu-item'], containers: CARD },
  { name: 'Menu item', state: 'focused', chain: ['.pklnx-menu-item', '.pklnx-menu-item[data-focused]'], containers: CARD },
  { name: 'Menu item danger', state: 'default', chain: ['.pklnx-menu-item', '.pklnx-menu-item--danger'], containers: CARD },
  { name: 'Menu item danger', state: 'focused', chain: ['.pklnx-menu-item', '.pklnx-menu-item--danger', '.pklnx-menu-item[data-focused]'], containers: CARD },
  { name: 'Menu item shortcut', state: 'default', chain: ['.pklnx-menu-item__shortcut'], containers: CARD },
  { name: 'Menu item shortcut', state: 'focused', chain: ['.pklnx-menu-item__shortcut'], containers: ITEM_FOCUSED },
  { name: 'Menu item check mark', state: 'selected', chain: ['.pklnx-menu-item__check', '.pklnx-menu-item[data-selected] .pklnx-menu-item__check'], containers: [...CARD, ...ITEM_FOCUSED] },
  { name: 'Menu section header', state: 'default', chain: ['.pklnx-menu-section__header'], containers: CARD },
  { name: 'Dialog', state: 'default', chain: ['.pklnx-dialog'], containers: ['ground'] },
  { name: 'Dialog sheet', state: 'default', chain: ['.pklnx-dialog', '.pklnx-dialog--sheet'], containers: ['ground'] },
  // Part 4: the form controls, on the grounds a Button sits on. The text field and the select trigger bring
  // their own `field`, the search box its `fill`; a chain may start with the element whose ground and colour
  // the label inherits (the select trigger for its value and chevron). Select options lie in the popover card.
  { name: 'Field label', state: 'default', chain: ['.pklnx-field__label'], containers: ON },
  { name: 'Field description', state: 'default', chain: ['.pklnx-field__description'], containers: ON },
  { name: 'Field error', state: 'default', chain: ['.pklnx-field__error'], containers: ON },
  { name: 'TextField', state: 'default', chain: ['.pklnx-text-field__input'], containers: ON },
  { name: 'TextField', state: 'placeholder', chain: ['.pklnx-text-field__input', '.pklnx-text-field__input::placeholder'], containers: ON },
  { name: 'SearchField', state: 'default', chain: ['.pklnx-search-field__input'], containers: SEARCH },
  { name: 'SearchField', state: 'placeholder', chain: ['.pklnx-search-field__input', '.pklnx-search-field__input::placeholder'], containers: SEARCH },
  { name: 'SearchField icon', state: 'default', chain: ['.pklnx-search-field__icon'], containers: SEARCH },
  { name: 'SearchField clear button', state: 'default', chain: ['.pklnx-search-field__clear'], containers: SEARCH },
  { name: 'SearchField clear button', state: 'hover', chain: ['.pklnx-search-field__clear', '.pklnx-search-field__clear[data-hovered]'], containers: SEARCH },
  { name: 'SearchField clear button', state: 'pressed', chain: ['.pklnx-search-field__clear', '.pklnx-search-field__clear[data-pressed]'], containers: SEARCH },
  { name: 'Select', state: 'default', chain: ['.pklnx-select__button'], containers: ON },
  { name: 'Select', state: 'placeholder', chain: ['.pklnx-select__button', '.pklnx-select__value[data-placeholder]'], containers: ON },
  { name: 'Select chevron', state: 'default', chain: ['.pklnx-select__button', '.pklnx-select__chevron'], containers: ON },
  { name: 'Select option', state: 'default', chain: ['.pklnx-select-item'], containers: CARD },
  { name: 'Select option', state: 'focused', chain: ['.pklnx-select-item', '.pklnx-select-item[data-focused]'], containers: CARD },
  { name: 'Select option check mark', state: 'selected', chain: ['.pklnx-select-item__check'], containers: [...CARD, ...ITEM_FOCUSED] },
  { name: 'Checkbox label', state: 'default', chain: ['.pklnx-checkbox__button'], containers: ON },
  { name: 'Checkbox mark', state: 'checked', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-selected] .pklnx-checkbox__box'], containers: ON },
  { name: 'Checkbox mark', state: 'indeterminate', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-indeterminate] .pklnx-checkbox__box'], containers: ON },
  { name: 'Checkbox mark', state: 'checked, invalid', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-selected] .pklnx-checkbox__box', '.pklnx-checkbox__button[data-invalid] .pklnx-checkbox__box', '.pklnx-checkbox__button[data-invalid][data-selected] .pklnx-checkbox__box'], containers: ON },
  { name: 'Checkbox mark', state: 'indeterminate, invalid', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-indeterminate] .pklnx-checkbox__box', '.pklnx-checkbox__button[data-invalid] .pklnx-checkbox__box', '.pklnx-checkbox__button[data-invalid][data-indeterminate] .pklnx-checkbox__box'], containers: ON },
  { name: 'Radio label', state: 'default', chain: ['.pklnx-radio__button'], containers: ON },
  { name: 'Radio dot', state: 'checked', chain: ['.pklnx-radio__circle', '.pklnx-radio__button[data-selected] .pklnx-radio__circle'], containers: ON },
  { name: 'Radio dot', state: 'checked, invalid', chain: ['.pklnx-radio__circle', '.pklnx-radio__button[data-selected] .pklnx-radio__circle', '.pklnx-radio__button[data-invalid] .pklnx-radio__circle', '.pklnx-radio__button[data-invalid][data-selected] .pklnx-radio__circle'], containers: ON },
  { name: 'Switch label', state: 'default', chain: ['.pklnx-switch__button'], containers: ON },
  // Part 5: navigation.
  { name: 'List section header', state: 'default', chain: ['.pklnx-list', '.pklnx-list-section__header'], containers: ['ground'] },
  { name: 'List row', state: 'default', chain: ['.pklnx-list', '.pklnx-list-item'], containers: ['ground'] },
  { name: 'List row', state: 'hover', chain: ['.pklnx-list-item', '.pklnx-list-item[data-hovered]:not([data-selected])'], containers: LIST },
  { name: 'List row', state: 'selected', chain: ['.pklnx-list-item', '.pklnx-list--default .pklnx-list-item[data-selected]'], containers: LIST },
  { name: 'List row (message)', state: 'selected', chain: ['.pklnx-list-item', '.pklnx-list--message .pklnx-list-item[data-selected]'], containers: LIST },
  { name: 'List row description', state: 'default', chain: ['.pklnx-list-item__description'], containers: LIST },
  { name: 'List row description', state: 'hover', chain: ['.pklnx-list-item__description'], containers: ROW_HOVER },
  { name: 'List row description', state: 'selected', chain: ['.pklnx-list-item__description', '.pklnx-list--default .pklnx-list-item[data-selected] .pklnx-list-item__description'], containers: ROW_SELECTED },
  { name: 'List row description (message)', state: 'selected', chain: ['.pklnx-list-item__description'], containers: MESSAGE_SELECTED },
  { name: 'List row count', state: 'default', chain: ['.pklnx-list-item__count'], containers: LIST },
  { name: 'List row count', state: 'hover', chain: ['.pklnx-list-item__count'], containers: ROW_HOVER },
  { name: 'List row count', state: 'selected', chain: ['.pklnx-list-item__count', '.pklnx-list--default .pklnx-list-item[data-selected] .pklnx-list-item__count'], containers: ROW_SELECTED },
  { name: 'List row count (message)', state: 'selected', chain: ['.pklnx-list-item__count'], containers: MESSAGE_SELECTED },
  { name: 'Tab', state: 'default', chain: ['.pklnx-tab'], containers: ON },
  { name: 'Tab', state: 'hover', chain: ['.pklnx-tab', '.pklnx-tab[data-hovered]:not([data-selected])'], containers: ON },
  { name: 'Tab', state: 'selected', chain: ['.pklnx-tab', '.pklnx-tab[data-selected]'], containers: ON },
  { name: 'Sidebar section header', state: 'default', chain: ['.pklnx-sidebar', '.pklnx-sidebar-section__header'], containers: ['ground'] },
  { name: 'Sidebar link', state: 'default', chain: ['.pklnx-sidebar', '.pklnx-sidebar-link'], containers: ['ground'] },
  { name: 'Sidebar link', state: 'hover', chain: ['.pklnx-sidebar-link', '.pklnx-sidebar-link[data-hovered]:not([aria-current="page"])'], containers: LIST },
  { name: 'Sidebar link', state: 'current', chain: ['.pklnx-sidebar-link', '.pklnx-sidebar-link[aria-current="page"]'], containers: LIST },
  { name: 'Sidebar link count', state: 'default', chain: ['.pklnx-sidebar-link__count'], containers: LIST },
  { name: 'Sidebar link count', state: 'hover', chain: ['.pklnx-sidebar-link__count'], containers: ROW_HOVER },
  { name: 'Sidebar link count', state: 'current', chain: ['.pklnx-sidebar-link__count', '.pklnx-sidebar-link[aria-current="page"] .pklnx-sidebar-link__count'], containers: ROW_SELECTED },
  { name: 'Drawer', state: 'default', chain: ['.pklnx-drawer'], containers: ['ground'] },
  { name: 'AccountSwitcher name', state: 'default', chain: ['.pklnx-account-switcher'], containers: ON },
  { name: 'AccountSwitcher name', state: 'hover', chain: ['.pklnx-account-switcher', '.pklnx-account-switcher[data-hovered]'], containers: ON },
  { name: 'AccountSwitcher name', state: 'pressed', chain: ['.pklnx-account-switcher', '.pklnx-account-switcher[data-pressed]'], containers: ON },
  { name: 'AccountSwitcher count', state: 'default', chain: ['.pklnx-account-switcher__count'], containers: LIST },
  { name: 'AccountSwitcher count', state: 'hover', chain: ['.pklnx-account-switcher__count'], containers: ROW_HOVER },
  { name: 'AccountSwitcher tile', state: 'default', chain: ['.pklnx-account-switcher__tile'], containers: LIST },
  { name: 'Avatar', state: 'default', chain: ['.pklnx-avatar'], containers: ON },
  { name: 'AppHeader', state: 'default', chain: ['.pklnx-app-header'], containers: ['ground'] },
  // A plain Button in the header's actions (its default label; under the pointer: its own test below).
  { name: 'Button plain in the AppHeader', state: 'default', chain: ['.pklnx-button', '.pklnx-button--plain'], containers: HEADER },
  // Part 6: feedback. A tag brings its own opaque tag-fill (accent when selected); the status word is in the
  // status colour; the value of a progress bar is text-secondary on the grounds around it. The close button of
  // a notification and a toast is a plain Button (its rows above cover surface and surface-raised).
  { name: 'Tag', state: 'default', chain: ['.pklnx-tag'], containers: ON },
  { name: 'Tag', state: 'selected', chain: ['.pklnx-tag', '.pklnx-tag[data-selected]'], containers: ON },
  { name: 'Notification', state: 'default', chain: ['.pklnx-notification'], containers: ['ground'] },
  ...Object.keys(STATUS_COLOURS).map((st) => ({ name: `Notification status word (${st})`, state: 'default', chain: statusChain('pklnx-notification', 'status', st), containers: NOTE })),
  { name: 'Toast', state: 'default', chain: ['.pklnx-toast'], containers: ['ground'] },
  ...Object.keys(STATUS_COLOURS).map((st) => ({ name: `Toast status word (${st})`, state: 'default', chain: statusChain('pklnx-toast', 'status', st), containers: TOAST })),
  { name: 'ProgressBar value', state: 'default', chain: ['.pklnx-progress__value'], containers: ON },
  // Part 7: data. The table and the tree bring their own surface (a row under the pointer on highlight over it, a
  // selected table row on accent-subtle over it, a selected tree row on selected); the date field its field; the
  // calendar lies in the popover card (surface-raised), a day or a header button under the pointer or the keyboard
  // on highlight over it.
  { name: 'Table column header', state: 'default', chain: ['.pklnx-table', '.pklnx-table__column'], containers: ['ground'] },
  { name: 'Table column header', state: 'hover', chain: ['.pklnx-table', '.pklnx-table__column', '.pklnx-table__column[data-hovered]'], containers: ['ground'] },
  { name: 'Table column header', state: 'sorted', chain: ['.pklnx-table', '.pklnx-table__column', '.pklnx-table__column[data-sort-direction]'], containers: ['ground'] },
  { name: 'Table row', state: 'default', chain: ['.pklnx-table', '.pklnx-table__row'], containers: ['ground'] },
  { name: 'Table row', state: 'hover', chain: ['.pklnx-table', '.pklnx-table__row', '.pklnx-table__row[data-hovered]:not([data-selected])'], containers: LIST },
  { name: 'Table row', state: 'selected', chain: ['.pklnx-table', '.pklnx-table__row', '.pklnx-table__row[data-selected]'], containers: LIST },
  { name: 'Table empty state', state: 'default', chain: ['.pklnx-table', '.pklnx-table__empty'], containers: ['ground'] },
  { name: 'DatePicker segment', state: 'default', chain: ['.pklnx-date-picker__group', '.pklnx-date-picker__segment'], containers: ON },
  { name: 'DatePicker segment', state: 'placeholder', chain: ['.pklnx-date-picker__group', '.pklnx-date-picker__segment', '.pklnx-date-picker__segment[data-placeholder]'], containers: ON },
  { name: 'DatePicker segment', state: 'focused', chain: ['.pklnx-date-picker__group', '.pklnx-date-picker__segment', '.pklnx-date-picker__segment[data-placeholder]', '.pklnx-date-picker__segment[data-focused]'], containers: ON },
  { name: 'DatePicker calendar button', state: 'default', chain: ['.pklnx-date-picker__button'], containers: FIELD },
  { name: 'DatePicker calendar button', state: 'hover', chain: ['.pklnx-date-picker__button', '.pklnx-date-picker__button[data-hovered]'], containers: FIELD },
  { name: 'DatePicker calendar button', state: 'pressed', chain: ['.pklnx-date-picker__button', '.pklnx-date-picker__button[data-pressed]'], containers: FIELD },
  { name: 'DatePicker calendar button', state: 'focus-visible', chain: ['.pklnx-date-picker__button', '.pklnx-date-picker__button[data-hovered]', '.pklnx-date-picker__button[data-focus-visible]'], containers: FIELD },
  { name: 'Calendar heading', state: 'default', chain: ['.pklnx-calendar__heading'], containers: CARD },
  { name: 'Calendar weekday', state: 'default', chain: ['.pklnx-calendar__weekday'], containers: CARD },
  { name: 'Calendar header button', state: 'default', chain: ['.pklnx-calendar__nav'], containers: CARD },
  { name: 'Calendar header button', state: 'hover', chain: ['.pklnx-calendar__nav', '.pklnx-calendar__nav[data-hovered]'], containers: CARD },
  { name: 'Calendar header button', state: 'pressed', chain: ['.pklnx-calendar__nav', '.pklnx-calendar__nav[data-hovered]', '.pklnx-calendar__nav[data-pressed]'], containers: CARD },
  { name: 'Calendar day', state: 'default', chain: ['.pklnx-calendar__cell'], containers: CARD },
  { name: 'Calendar day', state: 'focused', chain: ['.pklnx-calendar__cell', '.pklnx-calendar__cell[data-focused]'], containers: CARD },
  { name: 'Calendar day', state: 'hover', chain: ['.pklnx-calendar__cell', '.pklnx-calendar__cell[data-hovered]'], containers: CARD },
  { name: 'Calendar day today', state: 'default', chain: ['.pklnx-calendar__cell', '.pklnx-calendar__cell[data-today]'], containers: CARD },
  { name: 'Calendar day today', state: 'focused', chain: ['.pklnx-calendar__cell', '.pklnx-calendar__cell[data-today]', '.pklnx-calendar__cell[data-focused]'], containers: CARD },
  { name: 'Calendar day', state: 'selected', chain: ['.pklnx-calendar__cell', '.pklnx-calendar__cell[data-today]', '.pklnx-calendar__cell[data-focused]', '.pklnx-calendar__cell[data-selected]'], containers: CARD },
  { name: 'Tree row', state: 'default', chain: ['.pklnx-tree', '.pklnx-tree-item'], containers: ['ground'] },
  { name: 'Tree row', state: 'hover', chain: ['.pklnx-tree-item', '.pklnx-tree-item[data-hovered]:not([data-selected])'], containers: LIST },
  { name: 'Tree row', state: 'selected', chain: ['.pklnx-tree-item', '.pklnx-tree-item[data-selected]'], containers: LIST },
  { name: 'Tree row count', state: 'default', chain: ['.pklnx-tree-item__count'], containers: LIST },
  { name: 'Tree row count', state: 'hover', chain: ['.pklnx-tree-item__count'], containers: ROW_HOVER },
  { name: 'Tree row count', state: 'selected', chain: ['.pklnx-tree-item__count', '.pklnx-tree-item[data-selected] .pklnx-tree-item__count'], containers: ROW_SELECTED },
];
// Focus rings: outside on controls, on the grounds around the control; inset on rows, on the row's own
// ground (a menu item with keyboard focus is also data-focused, so it lies on its highlight).
// An outside ring reaches focus-offset + focus-width (4px) past its control (issue 119). `beyond` lists the
// room around the control where that can matter: the gap to a neighbouring control and the padding of the
// container; where the room is smaller than the reach, the ring also lies on the grounds behind it (a
// neighbour's fills, the ground around the container), and those grounds join the check. Every control
// that sits next to another with an outside ring (segments here; tabs and tags in later parts) lists it.
const FOCUS = [
  { name: 'Button', selector: '.pklnx-button[data-focus-visible]', containers: ON, beyond: [
    // Buttons side by side in a dialog's actions: a neighbouring button's fills.
    { name: 'the gap between dialog actions', selector: '.pklnx-dialog__actions', prop: 'gap', grounds: ['accent', 'accent-hover', 'fill', 'fill-hover', 'danger'] },
  ] },
  { name: 'SegmentedControl segment', selector: '.pklnx-segment[data-focus-visible]', containers: TRACK, beyond: [
    // A neighbouring segment: selected (fill-raised) or under the pointer (fill-hover).
    { name: 'the gap between segments', selector: '.pklnx-segmented', prop: 'gap', grounds: ['fill-raised', 'fill-hover'] },
    // Above and below: the grounds the control sits on.
    { name: 'the track padding', selector: '.pklnx-segmented', prop: 'padding', grounds: ON },
  ] },
  { name: 'Menu item', selector: '.pklnx-menu-item[data-focus-visible]', containers: ITEM_FOCUSED, inset: true },
  // Part 4. A text field shows the ring whenever it has the focus (data-focused: the typing goes there), the
  // search field around its box while the input has it.
  { name: 'TextField', selector: '.pklnx-text-field__input[data-focused]', containers: ON },
  { name: 'SearchField', selector: '.pklnx-search-field__box[data-focus-within]', containers: ON },
  { name: 'Select', selector: '.pklnx-select__button[data-focus-visible]', containers: ON },
  { name: 'Select option', selector: '.pklnx-select-item[data-focus-visible]', containers: ITEM_FOCUSED, inset: true },
  { name: 'Checkbox', selector: '.pklnx-checkbox__button[data-focus-visible] .pklnx-checkbox__box', containers: ON },
  { name: 'Radio', selector: '.pklnx-radio__button[data-focus-visible] .pklnx-radio__circle', containers: ON, beyond: [
    // The next radio of the group: its circle (field, control-border, or filled when chosen).
    { name: 'the gap between radios', selector: '.pklnx-radio-group__items', prop: 'gap', grounds: ['field', 'control-border', 'accent', 'danger'] },
  ] },
  { name: 'Switch', selector: '.pklnx-switch__button[data-focus-visible] .pklnx-switch__track', containers: ON },
  // Part 5. Rows inset on their own ground (a selected row and the current link: SELECTED_RINGS); the tab, the
  // tab panel and the account switcher card are controls. A Button and a SearchField in the AppHeader: there.
  { name: 'List row', selector: '.pklnx-list-item[data-focus-visible]', containers: [...LIST, ...ROW_HOVER, ...MESSAGE_SELECTED], inset: true },
  { name: 'Tab', selector: '.pklnx-tab[data-focus-visible]', containers: ON, beyond: [
    // A neighbouring tab has no fill of its own: the grounds the tabs sit on.
    { name: 'the gap between tabs', selector: '.pklnx-tab-list', prop: 'gap', grounds: ON },
  ] },
  { name: 'TabPanel', selector: '.pklnx-tab-panel[data-focus-visible]', containers: ON },
  { name: 'Sidebar link', selector: '.pklnx-sidebar-link[data-focus-visible]', containers: [...LIST, ...ROW_HOVER], inset: true },
  { name: 'AccountSwitcher', selector: '.pklnx-account-switcher[data-focus-visible]', containers: ON },
  { name: 'Button in the AppHeader', selector: '.pklnx-button[data-focus-visible]', containers: HEADER },
  { name: 'SearchField in the AppHeader', selector: '.pklnx-search-field__box[data-focus-within]', containers: HEADER },
  // Part 6. A tag is a control (outside); a toast floats over whatever the page shows, so its ring is inset on its
  // own surface-raised.
  { name: 'Tag', selector: '.pklnx-tag[data-focus-visible]', containers: ON, beyond: [
    // A neighbouring tag: its tag-fill, or the accent when it is selected.
    { name: 'the gap between tags', selector: '.pklnx-tag-group__list', prop: 'gap', grounds: ['tag-fill', 'accent'] },
  ] },
  { name: 'Toast', selector: '.pklnx-toast[data-focus-visible]', containers: TOAST, inset: true },
  // The region itself after F6: it has no ground of its own, so each toast draws the inset ring.
  { name: 'ToastRegion', selector: '.pklnx-toast-region[data-focus-visible] .pklnx-toast', containers: TOAST, inset: true },
  // Part 7. A table, its column headers, rows and cells and a tree and its rows draw the inset ring of rows (the
  // table and the tree themselves take the focus while they have no rows); the checkbox of a table row, the date
  // field, the calendar's header buttons and its days are controls (outside). Days lie 4px apart (border-spacing).
  { name: 'Table', selector: '.pklnx-table[data-focus-visible]', containers: LIST, inset: true },
  { name: 'Table column header', selector: '.pklnx-table__column[data-focus-visible]', containers: LIST, inset: true },
  { name: 'Table row', selector: '.pklnx-table__row[data-focus-visible]', containers: TABLE_ROWS, inset: true },
  { name: 'Table cell', selector: '.pklnx-table__cell[data-focus-visible]', containers: TABLE_ROWS, inset: true },
  { name: 'Checkbox in a table row', selector: '.pklnx-checkbox__button[data-focus-visible] .pklnx-checkbox__box', containers: TABLE_ROWS },
  { name: 'DatePicker', selector: '.pklnx-date-picker__group[data-focus-within]', containers: ON },
  { name: 'Calendar header button', selector: '.pklnx-calendar__nav[data-focus-visible]', containers: CARD },
  { name: 'Calendar day', selector: '.pklnx-calendar__cell[data-focus-visible]', containers: CARD, beyond: [
    // A neighbouring day: the chosen one (accent) or one under the pointer (highlight).
    { name: 'the spacing between days', selector: '.pklnx-calendar__grid', prop: 'border-spacing', grounds: ['accent', 'highlight@surface-raised'] },
  ] },
  { name: 'Tree', selector: '.pklnx-tree[data-focus-visible]', containers: LIST, inset: true },
  { name: 'Tree row', selector: '.pklnx-tree-item[data-focus-visible]', containers: [...LIST, ...ROW_HOVER], inset: true },
];
// The keyboard ring of a `selected` row and of the current link (plan A5, "State rules"): inset, in
// `on-selected`, never `focus` (dark `focus` on `selected` is 2.95). `chain` is the ring's rules in cascade order.
const SELECTED_RINGS = [
  { name: 'List row, selected', chain: ['.pklnx-list-item[data-focus-visible]', '.pklnx-list--default .pklnx-list-item[data-selected][data-focus-visible]'], ground: 'selected' },
  { name: 'Sidebar link, current', chain: ['.pklnx-sidebar-link[data-focus-visible]', '.pklnx-sidebar-link[aria-current="page"][data-focus-visible]'], ground: 'selected' },
  { name: 'Tree row, selected', chain: ['.pklnx-tree-item[data-focus-visible]', '.pklnx-tree-item[data-selected][data-focus-visible]'], ground: 'selected' },
];
const OUTSIDE = 'var(--pklnx-focus-offset)';
const INSET = 'calc(-1 * var(--pklnx-focus-width))';
// Selected states and their indicator: the selected ground against the ground around it; below 3:1 the
// listed non-colour cue must be in the selected rule.
const SELECTED = [
  { name: 'SegmentedControl segment', selector: '.pklnx-segment[data-selected]', around: 'fill', cue: [['font-weight', '600'], ['box-shadow', 'var(--pklnx-shadow-control)']] },
  // Part 5: the selected row of a list (both variants) and the current link: weight 600 (`pklnx-row`, selected).
  { name: 'List row', selector: '.pklnx-list--default .pklnx-list-item[data-selected]', around: 'surface', cue: [['font-weight', 'var(--pklnx-row-font-weight-selected)']] },
  { name: 'List row (message)', selector: '.pklnx-list--message .pklnx-list-item[data-selected]', around: 'surface', cue: [['font-weight', 'var(--pklnx-row-font-weight-selected)']] },
  { name: 'Sidebar link', selector: '.pklnx-sidebar-link[aria-current="page"]', around: 'surface', cue: [['font-weight', 'var(--pklnx-row-font-weight-selected)']] },
  // Part 6: a selected tag is filled with the accent, 3:1 and more against the grounds and an unselected tag.
  { name: 'Tag', selector: '.pklnx-tag[data-selected]', around: 'ground', cue: [] },
  { name: 'Tag', selector: '.pklnx-tag[data-selected]', around: 'surface', cue: [] },
  { name: 'Tag', selector: '.pklnx-tag[data-selected]', around: 'tag-fill', cue: [] },
  // Part 7: a selected table row (accent-subtle) and tree row (selected) at weight 600; the chosen calendar day is
  // filled with the accent, 3:1 and more against the card.
  { name: 'Table row', selector: '.pklnx-table__row[data-selected]', around: 'surface', cue: [['font-weight', 'var(--pklnx-row-font-weight-selected)']] },
  { name: 'Tree row', selector: '.pklnx-tree-item[data-selected]', around: 'surface', cue: [['font-weight', 'var(--pklnx-row-font-weight-selected)']] },
  { name: 'Calendar day', selector: '.pklnx-calendar__cell[data-selected]', around: 'surface-raised', cue: [] },
];
// Selected states told apart by a mark alone (no fill): the mark is hidden by default and shown when
// selected; its colour is a label of LABELS above.
const MARKS = [
  { name: 'Menu item', mark: '.pklnx-menu-item__check', selector: '.pklnx-menu-item[data-selected] .pklnx-menu-item__check' },
  { name: 'Radio', mark: '.pklnx-radio__circle::after', selector: '.pklnx-radio__button[data-selected] .pklnx-radio__circle::after' },
];
// (The check mark of a chosen Select option and of a checkbox are drawn only in that state: ui-forms.)
const DISABLED = ['.pklnx-button[data-disabled]', '.pklnx-segment[data-disabled]', '.pklnx-menu-item[data-disabled]', '.pklnx-field[data-disabled]', '.pklnx-select-item[data-disabled]', '.pklnx-checkbox[data-disabled]', '.pklnx-radio[data-disabled]', '.pklnx-switch[data-disabled]',
  '.pklnx-list-item[data-disabled]', '.pklnx-tab[data-disabled]', '.pklnx-sidebar-link[data-disabled]', '.pklnx-account-switcher[data-disabled]',
  '.pklnx-tag[data-disabled]',
  '.pklnx-table__row[data-disabled]', '.pklnx-calendar__nav[data-disabled]', '.pklnx-calendar__cell[data-disabled]', '.pklnx-tree-item[data-disabled]'];
// Boundaries and fills of part 4 (Q-P4: 3:1 for every field, the search field included; plan A5): the colour
// `prop` of the chain holds 3:1 on every ground next to it, a FOUNDATION_PAIRS pair. A boundary
// (border-color) lies between the control's own ground (its background-color, when it has one) and the
// grounds around it (`containers`); a fill (background-color: a checked box, the switch track) lies on the
// grounds around it; the switch thumb lies on its track, whose ground `on` reads.
const TRACK_OFF = ['.pklnx-switch__track'];
const TRACK_ON = ['.pklnx-switch__track', '.pklnx-switch__button[data-selected] .pklnx-switch__track'];
const BOUNDARIES = [
  { name: 'TextField', state: 'default', chain: ['.pklnx-text-field__input'], prop: 'border-color', containers: ON },
  { name: 'TextField', state: 'invalid', chain: ['.pklnx-text-field__input', '.pklnx-text-field__input[data-invalid]'], prop: 'border-color', containers: ON },
  { name: 'SearchField', state: 'default', chain: ['.pklnx-search-field__box'], prop: 'border-color', containers: ON },
  { name: 'SearchField', state: 'invalid', chain: ['.pklnx-search-field__box', '.pklnx-search-field__box[data-invalid]'], prop: 'border-color', containers: ON },
  { name: 'Select', state: 'default', chain: ['.pklnx-select__button'], prop: 'border-color', containers: ON },
  { name: 'Select', state: 'invalid', chain: ['.pklnx-select__button', '.pklnx-select[data-invalid] .pklnx-select__button'], prop: 'border-color', containers: ON },
  { name: 'Checkbox', state: 'default', chain: ['.pklnx-checkbox__box'], prop: 'border-color', containers: ON },
  { name: 'Checkbox', state: 'invalid', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-invalid] .pklnx-checkbox__box'], prop: 'border-color', containers: ON },
  { name: 'Checkbox', state: 'checked', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-selected] .pklnx-checkbox__box'], prop: 'background-color', containers: ON },
  { name: 'Checkbox', state: 'indeterminate', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-indeterminate] .pklnx-checkbox__box'], prop: 'background-color', containers: ON },
  { name: 'Checkbox', state: 'checked, invalid', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-selected] .pklnx-checkbox__box', '.pklnx-checkbox__button[data-invalid][data-selected] .pklnx-checkbox__box'], prop: 'background-color', containers: ON },
  { name: 'Radio', state: 'default', chain: ['.pklnx-radio__circle'], prop: 'border-color', containers: ON },
  { name: 'Radio', state: 'invalid', chain: ['.pklnx-radio__circle', '.pklnx-radio__button[data-invalid] .pklnx-radio__circle'], prop: 'border-color', containers: ON },
  { name: 'Radio', state: 'checked', chain: ['.pklnx-radio__circle', '.pklnx-radio__button[data-selected] .pklnx-radio__circle'], prop: 'background-color', containers: ON },
  { name: 'Radio', state: 'checked, invalid', chain: ['.pklnx-radio__circle', '.pklnx-radio__button[data-selected] .pklnx-radio__circle', '.pklnx-radio__button[data-invalid][data-selected] .pklnx-radio__circle'], prop: 'background-color', containers: ON },
  { name: 'Switch track', state: 'off', chain: TRACK_OFF, prop: 'background-color', containers: ON },
  { name: 'Switch track', state: 'on', chain: TRACK_ON, prop: 'background-color', containers: ON },
  { name: 'Switch thumb', state: 'off', chain: ['.pklnx-switch__thumb'], prop: 'background-color', on: TRACK_OFF },
  { name: 'Switch thumb', state: 'on', chain: ['.pklnx-switch__thumb', '.pklnx-switch__button[data-selected] .pklnx-switch__thumb'], prop: 'background-color', on: TRACK_ON },
  // Part 5: a SearchField in the AppHeader keeps its 3:1 boundary on the translucent header.
  { name: 'SearchField in the AppHeader', state: 'default', chain: ['.pklnx-search-field__box'], prop: 'border-color', containers: HEADER },
  // Part 7: the date field's boundary; the checkbox of a table row on the row's grounds (unchecked on the table and a
  // hovered row, checked in a selected row).
  { name: 'DatePicker', state: 'default', chain: ['.pklnx-date-picker__group'], prop: 'border-color', containers: ON },
  { name: 'DatePicker', state: 'invalid', chain: ['.pklnx-date-picker__group', '.pklnx-date-picker__group[data-invalid]'], prop: 'border-color', containers: ON },
  { name: 'Checkbox in a table row', state: 'default', chain: ['.pklnx-checkbox__box'], prop: 'border-color', containers: ['surface', 'highlight@surface'] },
  { name: 'Checkbox in a table row', state: 'checked', chain: ['.pklnx-checkbox__box', '.pklnx-checkbox__button[data-selected] .pklnx-checkbox__box'], prop: 'background-color', containers: ['surface', 'accent-subtle@surface'] },
];
// Icons, chevrons and indicators of part 5: graphics, 3:1 on every ground they lie on (`prop` of the chain;
// read by boundaryProblems: a colour on `containers`). An icon is `accent`, a chevron `text-secondary`; on a
// `selected` row both are `on-selected`. The tab indicator and the account tile are fills.
const GRAPHICS = [
  { name: 'List row icon', state: 'default', chain: ['.pklnx-list-item__icon'], prop: 'color', containers: [...LIST, ...ROW_HOVER] },
  { name: 'List row icon', state: 'selected', chain: ['.pklnx-list-item__icon', '.pklnx-list--default .pklnx-list-item[data-selected] .pklnx-list-item__icon'], prop: 'color', containers: ROW_SELECTED },
  { name: 'List row icon (message)', state: 'selected', chain: ['.pklnx-list-item__icon'], prop: 'color', containers: MESSAGE_SELECTED },
  { name: 'List row chevron', state: 'default', chain: ['.pklnx-list-item__chevron'], prop: 'color', containers: [...LIST, ...ROW_HOVER, ...MESSAGE_SELECTED] },
  { name: 'List row chevron', state: 'selected', chain: ['.pklnx-list-item__chevron', '.pklnx-list--default .pklnx-list-item[data-selected] .pklnx-list-item__chevron'], prop: 'color', containers: ROW_SELECTED },
  { name: 'Tab indicator', state: 'selected', chain: ['.pklnx-tab::after', '.pklnx-tab[data-selected]::after'], prop: 'background-color', containers: ON },
  { name: 'Sidebar link icon', state: 'default', chain: ['.pklnx-sidebar-link__icon'], prop: 'color', containers: [...LIST, ...ROW_HOVER] },
  { name: 'Sidebar link icon', state: 'current', chain: ['.pklnx-sidebar-link__icon', '.pklnx-sidebar-link[aria-current="page"] .pklnx-sidebar-link__icon'], prop: 'color', containers: ROW_SELECTED },
  { name: 'AccountSwitcher chevron', state: 'default', chain: ['.pklnx-account-switcher__chevron'], prop: 'color', containers: [...LIST, ...ROW_HOVER] },
  { name: 'AccountSwitcher tile', state: 'default', chain: ['.pklnx-account-switcher__tile'], prop: 'background-color', containers: LIST },
  // Part 6. The status icons (the word next to them says the same); the selected tag's fill; the progress bar on
  // its track and, at its edges, on the grounds around it; the spinner's arc on its ring and the grounds.
  ...Object.keys(STATUS_COLOURS).map((st) => ({ name: `Notification status icon (${st})`, state: 'default', chain: statusChain('pklnx-notification', 'icon', st), prop: 'color', containers: NOTE })),
  ...Object.keys(STATUS_COLOURS).map((st) => ({ name: `Toast status icon (${st})`, state: 'default', chain: statusChain('pklnx-toast', 'icon', st), prop: 'color', containers: TOAST })),
  { name: 'Tag fill', state: 'selected', chain: ['.pklnx-tag', '.pklnx-tag[data-selected]'], prop: 'background-color', containers: ON },
  { name: 'ProgressBar bar', state: 'default', chain: ['.pklnx-progress__bar'], prop: 'background-color', containers: ['fill', ...ON] },
  { name: 'Spinner arc', state: 'default', chain: ['.pklnx-spinner__arc'], prop: 'stroke', containers: ['fill', ...ON] },
  // Part 7. The sort chevron; the accent fill of the focused date segment and of the focused calendar button on the
  // field (their focus indicator); the chosen day's fill on the card; the tree's icons and chevrons as the List's.
  { name: 'Table sort indicator', state: 'sorted', chain: ['.pklnx-table__sort'], prop: 'color', containers: LIST },
  { name: 'DatePicker segment fill', state: 'focused', chain: ['.pklnx-date-picker__segment', '.pklnx-date-picker__segment[data-focused]'], prop: 'background-color', containers: FIELD },
  { name: 'DatePicker calendar button fill', state: 'focus-visible', chain: ['.pklnx-date-picker__button', '.pklnx-date-picker__button[data-focus-visible]'], prop: 'background-color', containers: FIELD },
  { name: 'Calendar day fill', state: 'selected', chain: ['.pklnx-calendar__cell', '.pklnx-calendar__cell[data-selected]'], prop: 'background-color', containers: CARD },
  { name: 'Tree row icon', state: 'default', chain: ['.pklnx-tree-item__icon'], prop: 'color', containers: [...LIST, ...ROW_HOVER] },
  { name: 'Tree row icon', state: 'selected', chain: ['.pklnx-tree-item__icon', '.pklnx-tree-item[data-selected] .pklnx-tree-item__icon'], prop: 'color', containers: ROW_SELECTED },
  { name: 'Tree row chevron', state: 'default', chain: ['.pklnx-tree-item__chevron'], prop: 'color', containers: [...LIST, ...ROW_HOVER] },
  { name: 'Tree row chevron', state: 'selected', chain: ['.pklnx-tree-item__chevron', '.pklnx-tree-item[data-selected] .pklnx-tree-item__chevron'], prop: 'color', containers: ROW_SELECTED },
];
// State rules that set no colour (what hides the clear button of an empty search field; a disabled radio in a
// disabled group, which the group already draws at the disabled opacity; Carbon's invalid outline taken off the
// inputs, Field.css); the test checks that they set none.
const NO_COLOUR = [
  '.pklnx-search-field[data-empty] .pklnx-search-field__clear', '.pklnx-radio-group[data-disabled] .pklnx-radio[data-disabled]',
  '.pklnx-text-field__input[data-invalid]:not([data-focused])', '.pklnx-search-field__input[data-invalid]:not([data-focused])',
  // Part 5: the hairlines next to a selected message row are hidden (visibility only).
  '.pklnx-list--message .pklnx-list-item[data-selected]::before', '.pklnx-list--message .pklnx-list-item[data-selected] + .pklnx-list-item::before',
];
// Part 7: state rules whose cue is not a colour, each with the declarations it must set (and, as NO_COLOUR, no
// colour): an unavailable calendar day is struck through (the one cue: it is not dimmed, only days outside
// minValue and maxValue are); the days of the neighbouring months are not drawn; an expanded tree row turns its
// chevron. (Today and the sorted column are labels of LABELS above.)
const STATE_CUES = [
  { name: 'Calendar day unavailable', selector: '.pklnx-calendar__cell[data-unavailable]', cue: [['text-decoration', 'line-through']] },
  { name: 'Calendar day outside the month', selector: '.pklnx-calendar__cell[data-outside-month]', cue: [['display', 'none']] },
  { name: 'Tree row expanded', selector: '.pklnx-tree-item[data-expanded] .pklnx-tree-item__chevron > .pklnx-icon', cue: [['transform', 'rotate(90deg)']] },
];

const rules = stylesheet(read('ui/pklnx-ui.css'));

// ------------------------------------------------------------------ the checks

// Every failing label of the table, as text; [] when all hold.
function labelProblems(rulesIn, table = LABELS) {
  const problems = [];
  for (const s of table) {
    const label = tokenOf(effective(rulesIn, s.chain, 'color'));
    if (!label) { problems.push(`${s.name} ${s.state}: the label colour is not a pklnx token`); continue; }
    for (const g of groundsOf(rulesIn, s.chain, s.containers)) {
      if (!inPairs(label, g, 4.5)) problems.push(`${s.name} ${s.state}: ${label} on ${g} is not a 4.5:1 pair of FOUNDATION_PAIRS`);
      for (const theme of THEMES) {
        const r = ratio(theme, label, g);
        if (r < 4.5) problems.push(`${s.name} ${s.state}: ${theme} ${label} on ${g} ${r} < 4.5`);
      }
    }
  }
  return problems;
}

test('ui-states: every label of every component state holds 4.5:1 in both themes and is a FOUNDATION_PAIRS pair', () => {
  assert.equal(LABELS.length, 131);
  assert.deepEqual(labelProblems(rules), []);
});

test('ui-states: the label pairs are the ones the plan names (A5, "Button variants")', () => {
  const pairs = LABELS.map((s) => `${s.name} ${s.state}: ${tokenOf(effective(rules, s.chain, 'color'))} on ${groundsOf(rules, s.chain, s.containers).join(', ')}`);
  assert.deepEqual(pairs, [
    'Button primary default: on-accent on accent',
    'Button primary hover: on-accent on accent-hover',
    'Button primary pressed: on-accent on accent-pressed',
    'Button secondary default: accent on fill',
    'Button secondary hover: accent on fill-hover',
    'Button secondary pressed: accent-pressed on fill-hover',
    'Button plain default: accent on ground, surface, surface-raised',
    'Button plain hover: accent on highlight@ground, highlight@surface, highlight@surface-raised',
    'Button plain pressed: accent-pressed on highlight@ground, highlight@surface, highlight@surface-raised',
    'Button danger default: on-accent on danger',
    'Button danger hover: on-accent on highlight@danger',
    'Button danger pressed: on-accent on highlight@danger',
    'SegmentedControl segment default: text on fill',
    'SegmentedControl segment hover: text on fill-hover',
    'SegmentedControl segment pressed: text on fill-hover',
    'SegmentedControl segment selected: text on fill-raised',
    'Card default: text on surface',
    'Popover default: text on surface-raised',
    'Menu item default: text on surface-raised',
    'Menu item focused: text on highlight@surface-raised',
    'Menu item danger default: danger on surface-raised',
    'Menu item danger focused: danger on highlight@surface-raised',
    'Menu item shortcut default: text-secondary on surface-raised',
    'Menu item shortcut focused: text-secondary on highlight@surface-raised',
    'Menu item check mark selected: accent on surface-raised, highlight@surface-raised',
    'Menu section header default: text-secondary on surface-raised',
    'Dialog default: text on surface',
    'Dialog sheet default: text on surface',
    'Field label default: text on ground, surface, surface-raised',
    'Field description default: text-secondary on ground, surface, surface-raised',
    'Field error default: danger on ground, surface, surface-raised',
    'TextField default: text on field',
    'TextField placeholder: text-secondary on field',
    'SearchField default: text on fill',
    'SearchField placeholder: text-secondary on fill',
    'SearchField icon default: text-secondary on fill',
    'SearchField clear button default: text-secondary on fill',
    'SearchField clear button hover: text on fill',
    'SearchField clear button pressed: text on fill',
    'Select default: text on field',
    'Select placeholder: text-secondary on field',
    'Select chevron default: text-secondary on field',
    'Select option default: text on surface-raised',
    'Select option focused: text on highlight@surface-raised',
    'Select option check mark selected: accent on surface-raised, highlight@surface-raised',
    'Checkbox label default: text on ground, surface, surface-raised',
    'Checkbox mark checked: on-accent on accent',
    'Checkbox mark indeterminate: on-accent on accent',
    'Checkbox mark checked, invalid: on-accent on danger',
    'Checkbox mark indeterminate, invalid: on-accent on danger',
    'Radio label default: text on ground, surface, surface-raised',
    'Radio dot checked: on-accent on accent',
    'Radio dot checked, invalid: on-accent on danger',
    'Switch label default: text on ground, surface, surface-raised',
    'List section header default: text-secondary on surface',
    'List row default: text on surface',
    'List row hover: text on highlight@surface',
    'List row selected: on-selected on selected',
    'List row (message) selected: text on accent-subtle@surface',
    'List row description default: text-secondary on surface',
    'List row description hover: text-secondary on highlight@surface',
    'List row description selected: on-selected on selected',
    'List row description (message) selected: text-secondary on accent-subtle@surface',
    'List row count default: text-secondary on surface',
    'List row count hover: text-secondary on highlight@surface',
    'List row count selected: on-selected on selected',
    'List row count (message) selected: text-secondary on accent-subtle@surface',
    'Tab default: text-secondary on ground, surface, surface-raised',
    'Tab hover: text on ground, surface, surface-raised',
    'Tab selected: text on ground, surface, surface-raised',
    'Sidebar section header default: text-secondary on surface',
    'Sidebar link default: text on surface',
    'Sidebar link hover: text on highlight@surface',
    'Sidebar link current: on-selected on selected',
    'Sidebar link count default: text-secondary on surface',
    'Sidebar link count hover: text-secondary on highlight@surface',
    'Sidebar link count current: on-selected on selected',
    'Drawer default: text on surface',
    'AccountSwitcher name default: text on surface',
    'AccountSwitcher name hover: text on highlight@surface',
    'AccountSwitcher name pressed: text on highlight@surface',
    'AccountSwitcher count default: text-secondary on surface',
    'AccountSwitcher count hover: text-secondary on highlight@surface',
    'AccountSwitcher tile default: on-accent on accent',
    'Avatar default: on-accent on accent',
    'AppHeader default: text on header@ground',
    'Button plain in the AppHeader default: accent on header@ground',
    'Tag default: tag on tag-fill',
    'Tag selected: on-accent on accent',
    'Notification default: text on surface',
    'Notification status word (info) default: accent on surface',
    'Notification status word (success) default: success on surface',
    'Notification status word (warning) default: warning on surface',
    'Notification status word (danger) default: danger on surface',
    'Toast default: text on surface-raised',
    'Toast status word (info) default: accent on surface-raised',
    'Toast status word (success) default: success on surface-raised',
    'Toast status word (warning) default: warning on surface-raised',
    'Toast status word (danger) default: danger on surface-raised',
    'ProgressBar value default: text-secondary on ground, surface, surface-raised',
    'Table column header default: text-secondary on surface',
    'Table column header hover: text on surface',
    'Table column header sorted: text on surface',
    'Table row default: text on surface',
    'Table row hover: text on highlight@surface',
    'Table row selected: text on accent-subtle@surface',
    'Table empty state default: text-secondary on surface',
    'DatePicker segment default: text on field',
    'DatePicker segment placeholder: text-secondary on field',
    'DatePicker segment focused: on-accent on accent',
    'DatePicker calendar button default: text-secondary on field',
    'DatePicker calendar button hover: text on field',
    'DatePicker calendar button pressed: text on field',
    'DatePicker calendar button focus-visible: on-accent on accent',
    'Calendar heading default: text on surface-raised',
    'Calendar weekday default: text-secondary on surface-raised',
    'Calendar header button default: accent on surface-raised',
    'Calendar header button hover: accent on highlight@surface-raised',
    'Calendar header button pressed: accent-pressed on highlight@surface-raised',
    'Calendar day default: text on surface-raised',
    'Calendar day focused: text on highlight@surface-raised',
    'Calendar day hover: text on highlight@surface-raised',
    'Calendar day today default: accent on surface-raised',
    'Calendar day today focused: accent on highlight@surface-raised',
    'Calendar day selected: on-accent on accent',
    'Tree row default: text on surface',
    'Tree row hover: text on highlight@surface',
    'Tree row selected: on-selected on selected',
    'Tree row count default: text-secondary on surface',
    'Tree row count hover: text-secondary on highlight@surface',
    'Tree row count selected: on-selected on selected',
  ]);
});

// The grounds a ring lies on: its containers, and for an outside ring the grounds behind each room of
// `beyond` that is smaller than the ring's reach.
function ringGrounds(rulesIn, f) {
  if (f.inset) return f.containers;
  const reach = px(resolved.shared['pklnx-focus-offset']) + px(resolved.shared['pklnx-focus-width']);
  const extra = (f.beyond ?? []).filter((b) => px(effective(rulesIn, [b.selector], b.prop)) < reach).flatMap((b) => b.grounds);
  return [...new Set([...f.containers, ...extra])];
}
// Every failing ring of FOCUS, as text; [] when all hold.
function ringProblems(rulesIn) {
  const problems = [];
  for (const f of FOCUS) {
    for (const g of ringGrounds(rulesIn, f)) {
      if (!inPairs('focus', g, 3)) problems.push(`${f.name}: focus on ${g} is not a 3:1 pair of FOUNDATION_PAIRS`);
      for (const theme of THEMES) if (ratio(theme, 'focus', g) < 3) problems.push(`${f.name}: ${theme} focus on ${g} ${ratio(theme, 'focus', g)} < 3`);
    }
  }
  return problems;
}

test('ui-states: controls draw the focus ring outside and rows inset, in `focus`, 3:1 on every ground it lies on (FOUNDATION_PAIRS), a neighbour included (issue 119)', () => {
  for (const f of FOCUS) {
    assert.equal(effective(rules, [f.selector], 'outline'), 'var(--pklnx-focus-width) solid var(--pklnx-focus)', `${f.name}: outline`);
    if (f.inset) assert.equal(effective(rules, [f.selector], 'outline-offset'), INSET, `${f.name}: a row draws the ring inset`);
    else assert.equal(effective(rules, [f.selector], 'outline-offset'), OUTSIDE, `${f.name}: outside, with the offset`);
  }
  assert.equal(resolved.shared['pklnx-focus-offset'], '2px', 'the offset is positive: outside');
  assert.deepEqual(ringProblems(rules), []);
  // What the rings lie on today: the segment ring stays off its neighbours (the 4px gap) and reaches past
  // the 3px track padding onto the grounds around the control.
  assert.deepEqual(FOCUS.map((f) => `${f.name}: ${ringGrounds(rules, f).join(', ')}`), [
    'Button: ground, surface, surface-raised',
    'SegmentedControl segment: fill, ground, surface, surface-raised',
    'Menu item: highlight@surface-raised',
    'TextField: ground, surface, surface-raised',
    'SearchField: ground, surface, surface-raised',
    'Select: ground, surface, surface-raised',
    'Select option: highlight@surface-raised',
    'Checkbox: ground, surface, surface-raised',
    'Radio: ground, surface, surface-raised',
    'Switch: ground, surface, surface-raised',
    'List row: surface, highlight@surface, accent-subtle@surface',
    'Tab: ground, surface, surface-raised',
    'TabPanel: ground, surface, surface-raised',
    'Sidebar link: surface, highlight@surface',
    'AccountSwitcher: ground, surface, surface-raised',
    'Button in the AppHeader: header@ground',
    'SearchField in the AppHeader: header@ground',
    'Tag: ground, surface, surface-raised',
    'Toast: surface-raised',
    'ToastRegion: surface-raised',
    'Table: surface',
    'Table column header: surface',
    'Table row: surface, highlight@surface, accent-subtle@surface',
    'Table cell: surface, highlight@surface, accent-subtle@surface',
    'Checkbox in a table row: surface, highlight@surface, accent-subtle@surface',
    'DatePicker: ground, surface, surface-raised',
    'Calendar header button: surface-raised',
    'Calendar day: surface-raised',
    'Tree: surface',
    'Tree row: surface, highlight@surface',
  ]);
  // The checker against the layout of issue 119: a 2px gap puts the ring on a selected neighbour.
  const css = read('ui/pklnx-ui.css');
  const from = '.pklnx-segmented {\n  box-sizing: border-box;\n  display: inline-flex;\n  gap: var(--pklnx-space-4);';
  assert.ok(css.includes(from), 'the track rule');
  const narrow = ringProblems(stylesheet(css.replace(from, from.replace('space-4', 'space-2'))));
  assert.ok(narrow.includes('SegmentedControl segment: dark focus on fill-raised 2.39 < 3'), narrow.join('\n'));
  assert.ok(narrow.includes('SegmentedControl segment: focus on fill-raised is not a 3:1 pair of FOUNDATION_PAIRS'), narrow.join('\n'));
});

test('ui-states: a selected state below 3:1 against its surroundings carries its named non-colour cue', () => {
  for (const s of SELECTED) {
    const fill = tokenOf(effective(rules, [s.selector], 'background-color'));
    assert.ok(fill, `${s.name}: the selected fill is a token`);
    const weakest = Math.min(...THEMES.map((t) => ratio(t, fill, s.around)));
    if (weakest >= 3) continue;
    for (const [prop, value] of s.cue) assert.equal(effective(rules, [s.selector], prop), value, `${s.name}: ${fill} on ${s.around} is ${weakest}:1, so the selected state needs ${prop}: ${value}`);
  }
  // fill-raised on fill is below 3:1 in both themes: the cue is what tells the selected segment apart (Q-P4).
  assert.ok(THEMES.every((t) => ratio(t, 'fill-raised', 'fill') < 3));
  // A mark alone: hidden by default, shown when selected; the selected item has no fill of its own.
  for (const m of MARKS) {
    assert.equal(effective(rules, [m.mark], 'visibility'), 'hidden', `${m.name}: the mark is hidden by default`);
    assert.equal(effective(rules, [m.mark, m.selector], 'visibility'), 'visible', `${m.name}: the mark shows the selected state`);
  }
  assert.equal(rules.some((r) => r.selectors.some((x) => /^\.pklnx-menu-item\[data-selected\]$/.test(x))), false, 'a selected menu item has no fill or colour of its own: the check mark is the cue');
});

// The grounds a boundary or fill of BOUNDARIES lies on: for a border, the control's own background (a token)
// and the grounds around it; for a fill, the grounds around it, or the ground of `on` (the thumb's track).
function boundaryGrounds(rulesIn, b) {
  if (b.on) return [tokenOf(effective(rulesIn, b.on, 'background-color'))];
  if (b.prop !== 'border-color') return b.containers;
  const inside = tokenOf(effective(rulesIn, b.chain, 'background-color'));
  return inside ? [inside, ...b.containers] : b.containers;
}
// Every failing entry of BOUNDARIES, as text; [] when all hold.
function boundaryProblems(rulesIn, table = BOUNDARIES) {
  const problems = [];
  for (const b of table) {
    const fg = tokenOf(effective(rulesIn, b.chain, b.prop));
    if (!fg) { problems.push(`${b.name} ${b.state}: ${b.prop} is not a pklnx token`); continue; }
    for (const g of boundaryGrounds(rulesIn, b)) {
      if (!g) { problems.push(`${b.name} ${b.state}: its ground is not a pklnx token`); continue; }
      if (!inPairs(fg, g, 3)) problems.push(`${b.name} ${b.state}: ${fg} on ${g} is not a 3:1 pair of FOUNDATION_PAIRS`);
      for (const theme of THEMES) {
        const r = ratio(theme, fg, g);
        if (r < 3) problems.push(`${b.name} ${b.state}: ${theme} ${fg} on ${g} ${r} < 3`);
      }
    }
  }
  return problems;
}

test('ui-states: the boundaries, checked fills and the switch of the form controls hold 3:1 on what lies next to them, in both themes (Q-P4)', () => {
  assert.deepEqual(boundaryProblems(rules), []);
  assert.deepEqual(BOUNDARIES.map((b) => `${b.name} ${b.state}: ${tokenOf(effective(rules, b.chain, b.prop))} on ${boundaryGrounds(rules, b).join(', ')}`), [
    'TextField default: control-border on field, ground, surface, surface-raised',
    'TextField invalid: danger on field, ground, surface, surface-raised',
    'SearchField default: control-border on fill, ground, surface, surface-raised',
    'SearchField invalid: danger on fill, ground, surface, surface-raised',
    'Select default: control-border on field, ground, surface, surface-raised',
    'Select invalid: danger on field, ground, surface, surface-raised',
    'Checkbox default: control-border on field, ground, surface, surface-raised',
    'Checkbox invalid: danger on field, ground, surface, surface-raised',
    'Checkbox checked: accent on ground, surface, surface-raised',
    'Checkbox indeterminate: accent on ground, surface, surface-raised',
    'Checkbox checked, invalid: danger on ground, surface, surface-raised',
    'Radio default: control-border on field, ground, surface, surface-raised',
    'Radio invalid: danger on field, ground, surface, surface-raised',
    'Radio checked: accent on ground, surface, surface-raised',
    'Radio checked, invalid: danger on ground, surface, surface-raised',
    'Switch track off: control-border on ground, surface, surface-raised',
    'Switch track on: accent on ground, surface, surface-raised',
    'Switch thumb off: on-accent on control-border',
    'Switch thumb on: on-accent on accent',
    'SearchField in the AppHeader default: control-border on fill, header@ground',
    'DatePicker default: control-border on field, ground, surface, surface-raised',
    'DatePicker invalid: danger on field, ground, surface, surface-raised',
    'Checkbox in a table row default: control-border on field, surface, highlight@surface',
    'Checkbox in a table row checked: accent on surface, accent-subtle@surface',
  ]);
  // The grounds the labels of SEARCH lie on: the search box is the fill (Q-P4: the fill with the boundary).
  assert.equal(effective(rules, ['.pklnx-search-field__box'], 'background-color'), 'var(--pklnx-fill)');
  assert.equal(effective(rules, ['.pklnx-search-field__input'], 'background-color'), 'transparent');
  // The figures of the brief (A5, "Switch"): the thumb, dark 6.79 on the on track and 4.55 on the off track.
  assert.equal(ratio('dark', 'on-accent', 'accent'), 6.79);
  assert.equal(ratio('dark', 'on-accent', 'control-border'), 4.55);
  // Every boundary is a solid line, so its colour is what shows.
  for (const sel of ['.pklnx-text-field__input', '.pklnx-search-field__box', '.pklnx-select__button', '.pklnx-checkbox__box', '.pklnx-radio__circle']) {
    assert.equal(effective(rules, [sel], 'border-style'), 'solid', `${sel}: border-style`);
    assert.match(effective(rules, [sel], 'border-width'), /^1(\.5)?px$/, `${sel}: border-width`);
  }
  // The checker against bad stylesheets: the boundary in the fill's colour, the thumb in `field`.
  const css = read('ui/pklnx-ui.css');
  const bad = (from, to) => {
    assert.ok(css.includes(from), from);
    return boundaryProblems(stylesheet(css.replace(from, to)));
  };
  const light = bad('  border-color: var(--pklnx-control-border);\n  border-radius: var(--pklnx-radius-l);\n  background-color: var(--pklnx-field);\n  color: var(--pklnx-text);\n  font-family', '  border-color: var(--pklnx-separator);\n  border-radius: var(--pklnx-radius-l);\n  background-color: var(--pklnx-field);\n  color: var(--pklnx-text);\n  font-family');
  assert.ok(light.some((x) => /^TextField default: separator on field is not a 3:1 pair/.test(x)), light.join('\n'));
  const thumb = bad('  background-color: var(--pklnx-on-accent);\n  box-shadow: var(--pklnx-shadow-control);', '  background-color: var(--pklnx-field);\n  box-shadow: var(--pklnx-shadow-control);');
  assert.ok(thumb.includes('Switch thumb off: field on control-border is not a 3:1 pair of FOUNDATION_PAIRS'), thumb.join('\n'));
});

// Issue 119: an outside ring reaches focus-offset + focus-width (4px) beyond its control. Where the overlays
// put controls next to each other, the gap keeps the ring off the neighbour; the dialog body, a scroll
// container that clips, reaches that far into the dialog's padding so a ring at its edge is not cut off.
const RING_ROOM = [
  { name: 'Dialog actions', selector: '.pklnx-dialog__actions', prop: 'gap' },
  { name: 'Dialog header (title, close button)', selector: '.pklnx-dialog__header', prop: 'gap' },
  { name: 'Dialog body', selector: '.pklnx-dialog__body', prop: 'padding' },
  // Part 6: tags side by side.
  { name: 'Tags', selector: '.pklnx-tag-group__list', prop: 'gap' },
  // Part 7: the days of the calendar.
  { name: 'Calendar days', selector: '.pklnx-calendar__grid', prop: 'border-spacing' },
];
const px = (value) => {
  const token = tokenOf(value);
  const v = token ? resolved.shared[`pklnx-${token}`] : value;
  const m = /^(\d+(?:\.\d+)?)px$/.exec(v ?? '');
  if (!m) throw new Error(`not a px length: ${value}`);
  return Number(m[1]);
};

test('ui-states: an outside focus ring never reaches a neighbouring control or the clip edge of the overlays (issue 119)', () => {
  const reach = px(resolved.shared['pklnx-focus-offset']) + px(resolved.shared['pklnx-focus-width']);
  assert.equal(reach, 4);
  for (const r of RING_ROOM) {
    const room = px(effective(rules, [r.selector], r.prop));
    assert.ok(room >= reach, `${r.name}: ${r.prop} ${room}px < the ring's ${reach}px`);
  }
  // The close button sits 8px into the dialog's 24px padding: 16px to the edge, more than the ring.
  assert.equal(effective(rules, ['.pklnx-dialog__close'], 'margin-right'), 'calc(-1 * var(--pklnx-space-8))');
  assert.equal(effective(rules, ['.pklnx-dialog'], 'padding'), '18px var(--pklnx-space-24) var(--pklnx-space-24)');
});

test('ui-states: disabled controls draw at pklnx-opacity-disabled (exempt from contrast)', () => {
  for (const sel of DISABLED) assert.equal(effective(rules, [sel], 'opacity'), 'var(--pklnx-opacity-disabled)', sel);
  assert.equal(resolved.shared['pklnx-opacity-disabled'], '0.4');
});

test('ui-states: every state rule of ui/pklnx-ui.css is in the table', () => {
  const covered = new Set([...LABELS.flatMap((s) => s.chain), ...FOCUS.map((f) => f.selector), ...SELECTED.map((s) => s.selector), ...MARKS.map((m) => m.selector), ...DISABLED, ...[...BOUNDARIES, ...GRAPHICS].flatMap((b) => [...b.chain, ...(b.on ?? [])]), ...SELECTED_RINGS.flatMap((r) => r.chain), ...NO_COLOUR, ...STATE_CUES.map((c) => c.selector)]);
  const stateful = rules.flatMap((r) => r.selectors).filter((s) => /\[data-(hovered|pressed|selected|focused|focus-visible|focus-within|invalid|disabled|current|indeterminate|placeholder|empty|unavailable|outside-month|today|sort-direction|expanded)\]|\[aria-(current|checked|selected)/.test(s));
  assert.ok(stateful.length >= 10, 'the state rules are read');
  // Part 7's state attributes are read too (review B of PR 42, B1).
  for (const sel of ['.pklnx-table__column[data-sort-direction]', '.pklnx-calendar__cell[data-today]', ...STATE_CUES.map((c) => c.selector)]) assert.ok(stateful.includes(sel), `${sel}: read as a state rule`);
  assert.deepEqual(stateful.filter((s) => !covered.has(s)), []);
  for (const sel of [...NO_COLOUR, ...STATE_CUES.map((c) => c.selector)]) {
    assert.ok(rules.some((r) => r.selectors.includes(sel)), `${sel}: a rule`);
    for (const r of rules) if (r.selectors.includes(sel)) for (const d of r.decls) assert.ok(!/color|fill|stroke|background|border/.test(d.prop) && !/var\(--pklnx-|#|rgb/.test(d.value), `${sel}: ${d.prop}: ${d.value} (a state rule without a colour)`);
  }
  // Every colour a rule sets is a pklnx token (or transparent): colour checks see every value.
  for (const r of rules) for (const d of r.decls) {
    if (/^(color|background-color|border-color|outline-color|fill|stroke)$/.test(d.prop)) assert.ok(d.value === 'transparent' || d.value === 'currentColor' || tokenOf(d.value), `${r.selectors.join(', ')}: ${d.prop}: ${d.value}`);
  }
});

test('ui-states: a state told apart without colour sets its cue: an unavailable day struck through, the days outside the month hidden, an expanded row\'s chevron turned (part 7)', () => {
  for (const c of STATE_CUES) for (const [prop, value] of c.cue) assert.equal(effective(rules, [c.selector], prop), value, `${c.name}: ${c.selector} needs ${prop}: ${value}`);
  // An unavailable day is not dimmed: the strike-through is its only cue.
  assert.equal(effective(rules, ['.pklnx-calendar__cell', '.pklnx-calendar__cell[data-unavailable]'], 'opacity'), undefined);
});

test('ui-states: icons, chevrons and indicators of the navigation hold 3:1 on every ground they lie on, in both themes (part 5)', () => {
  assert.deepEqual(boundaryProblems(rules, GRAPHICS), []);
  assert.deepEqual(GRAPHICS.map((b) => `${b.name} ${b.state}: ${tokenOf(effective(rules, b.chain, b.prop))} on ${boundaryGrounds(rules, b).join(', ')}`), [
    'List row icon default: accent on surface, highlight@surface',
    'List row icon selected: on-selected on selected',
    'List row icon (message) selected: accent on accent-subtle@surface',
    'List row chevron default: text-secondary on surface, highlight@surface, accent-subtle@surface',
    'List row chevron selected: on-selected on selected',
    'Tab indicator selected: accent on ground, surface, surface-raised',
    'Sidebar link icon default: accent on surface, highlight@surface',
    'Sidebar link icon current: on-selected on selected',
    'AccountSwitcher chevron default: text-secondary on surface, highlight@surface',
    'AccountSwitcher tile default: accent on surface',
    'Notification status icon (info) default: accent on surface',
    'Notification status icon (success) default: success on surface',
    'Notification status icon (warning) default: warning on surface',
    'Notification status icon (danger) default: danger on surface',
    'Toast status icon (info) default: accent on surface-raised',
    'Toast status icon (success) default: success on surface-raised',
    'Toast status icon (warning) default: warning on surface-raised',
    'Toast status icon (danger) default: danger on surface-raised',
    'Tag fill selected: accent on ground, surface, surface-raised',
    'ProgressBar bar default: accent on fill, ground, surface, surface-raised',
    'Spinner arc default: accent on fill, ground, surface, surface-raised',
    'Table sort indicator sorted: text-secondary on surface',
    'DatePicker segment fill focused: accent on field',
    'DatePicker calendar button fill focus-visible: accent on field',
    'Calendar day fill selected: accent on surface-raised',
    'Tree row icon default: accent on surface, highlight@surface',
    'Tree row icon selected: on-selected on selected',
    'Tree row chevron default: text-secondary on surface, highlight@surface',
    'Tree row chevron selected: on-selected on selected',
  ]);
  // The indicator shows only on the selected tab, and it is 2px high.
  assert.equal(effective(rules, ['.pklnx-tab::after'], 'background-color'), 'transparent');
  assert.equal(effective(rules, ['.pklnx-tab::after'], 'height'), '2px');
  // The checker against a bad stylesheet: the accent icon kept on a selected row (accent on selected).
  const css = `${read('ui/pklnx-ui.css')}\n.pklnx-list--default .pklnx-list-item[data-selected] .pklnx-list-item__icon { color: var(--pklnx-accent); }\n`;
  const p = boundaryProblems(stylesheet(css), GRAPHICS);
  assert.ok(p.includes('List row icon selected: accent on selected is not a 3:1 pair of FOUNDATION_PAIRS'), p.join('\n'));
});

// Every failing ring of SELECTED_RINGS, as text; [] when all hold.
function selectedRingProblems(rulesIn) {
  const problems = [];
  for (const r of SELECTED_RINGS) {
    const colour = tokenOf(effective(rulesIn, r.chain, 'outline-color')) ?? /var\(--pklnx-([\w-]+)\)$/.exec(effective(rulesIn, r.chain, 'outline') ?? '')?.[1];
    if (colour !== 'on-selected') problems.push(`${r.name}: the ring is ${colour}, not on-selected`);
    if (!inPairs(colour, r.ground, 3)) problems.push(`${r.name}: ${colour} on ${r.ground} is not a 3:1 pair of FOUNDATION_PAIRS`);
    for (const theme of THEMES) if (ratio(theme, colour, r.ground) < 3) problems.push(`${r.name}: ${theme} ${colour} on ${r.ground} ${ratio(theme, colour, r.ground)} < 3`);
  }
  return problems;
}

test('ui-states: a selected row and the current link draw their keyboard ring inset in on-selected, 3:1 on selected (plan A5)', () => {
  assert.deepEqual(selectedRingProblems(rules), []);
  for (const r of SELECTED_RINGS) {
    assert.equal(effective(rules, r.chain, 'outline'), 'var(--pklnx-focus-width) solid var(--pklnx-focus)', `${r.name}: the ring's width and style`);
    assert.equal(effective(rules, r.chain, 'outline-offset'), INSET, `${r.name}: inset`);
  }
  // The plan's counter-proof: the selected row's ring in `focus` fails (dark 2.95).
  assert.equal(ratio('dark', 'focus', 'selected'), 2.95);
  const css = read('ui/pklnx-ui.css');
  const from = '.pklnx-list--default .pklnx-list-item[data-selected][data-focus-visible] {\n  outline-color: var(--pklnx-on-selected);';
  assert.ok(css.includes(from), from);
  const p = selectedRingProblems(stylesheet(css.replace(from, from.replace('on-selected', 'focus'))));
  assert.ok(p.includes('List row, selected: dark focus on selected 2.95 < 3'), p.join('\n'));
});

test('ui-states: the header\'s plain buttons under the pointer and pressed hold 4.5:1 on highlight over the header over the ground (part 5)', () => {
  // highlight over header over ground: two translucent layers, which `a@b` grounds cannot name.
  const labels = { hover: tokenOf(effective(rules, ['.pklnx-button', '.pklnx-button--plain', '.pklnx-button--plain[data-hovered]'], 'color')), pressed: tokenOf(effective(rules, ['.pklnx-button', '.pklnx-button--plain', '.pklnx-button--plain[data-hovered]', '.pklnx-button--plain[data-pressed]'], 'color')) };
  assert.deepEqual(labels, { hover: 'accent', pressed: 'accent-pressed' });
  assert.equal(effective(rules, ['.pklnx-button', '.pklnx-button--plain', '.pklnx-button--plain[data-hovered]'], 'background-color'), 'var(--pklnx-highlight)');
  for (const theme of THEMES) {
    const all = resolved.colors[theme];
    const ground = over(all.highlight, over(all.header, all.ground));
    for (const [state, fg] of Object.entries(labels)) {
      const r = Math.round(contrast(all[fg], ground) * 100) / 100;
      assert.ok(r >= 4.5, `${theme} ${state}: ${fg} on highlight@header@ground ${r} < 4.5`);
    }
  }
});


test('ui-states: the checks fail on the plan\'s counter-examples', () => {
  const css = read('ui/pklnx-ui.css');
  const bad = (from, to) => {
    assert.ok(css.includes(from), from);
    return labelProblems(stylesheet(css.replace(from, to)));
  };
  // The primary button's hover label set to the accent: accent on accent-hover.
  assert.ok(bad('.pklnx-button--primary[data-hovered] {\n  background-color: var(--pklnx-accent-hover);', '.pklnx-button--primary[data-hovered] {\n  color: var(--pklnx-accent);\n  background-color: var(--pklnx-accent-hover);').some((p) => /Button primary hover: accent on accent-hover is not a 4.5:1 pair/.test(p)));
  // The secondary button's hover ground as highlight over fill: dark 3.76.
  const p = bad('.pklnx-button--secondary[data-hovered] {\n  background-color: var(--pklnx-fill-hover);', '.pklnx-button--secondary[data-hovered] {\n  background-color: var(--pklnx-fill);\n  background-image: linear-gradient(var(--pklnx-highlight), var(--pklnx-highlight));');
  assert.ok(p.includes('Button secondary hover: dark accent on highlight@fill 3.76 < 4.5'), p.join('\n'));
});
