# Menu

The library's menu (`@pklnx/design-system/ui`, #92 part 3) on React Aria `MenuTrigger` and `Menu`, in the popover card: a short list of actions or choices behind a button.

- `MenuTrigger` holds the trigger (a `Button`, usually icon-only with `aria-label`, such as „Aktionen“ or „Mehr“) and the `Menu`. React Aria names the menu after its trigger.
- `MenuItem`: the label, an optional `icon` before it and an optional `shortcut` after it (in `text-secondary`, as a `<kbd>` that describes the item). `variant="danger"` for destructive actions, last, after a separator. A label that is not plain text needs `textValue` for typeahead. `onAction` on the `Menu` (with the item's `id`) or on the item; `href` makes an item a link; `isDisabled` greys it out (40 %).
- `MenuSection` with `title` (a header in `text-secondary`, footnote weight 700), or with `aria-label` when it shows none. `MenuSeparator` draws a hairline.
- Selection: `selectionMode="single"` (a radio set, it closes on a choice) or `"multiple"` (a checkbox set, it stays open), with `selectedKeys` / `defaultSelectedKeys` and `onSelectionChange`; a section can carry its own. A selected item shows a check mark (`accent`) in front; no colour change.
- Look: items 9px 10px, radius-m, Inter 14px; the item under the pointer or the keyboard lies on `highlight`; keyboard focus adds the 2px `focus` ring inside the item. 44px items on a touch screen.
- Keyboard (React Aria): Enter, Space or ArrowDown on the trigger opens it on the first item, ArrowUp on the last; the arrow keys move, Home and End jump, typing letters moves to the next item that starts with them; Enter or Space acts; Escape closes and the focus returns to the trigger. Tab does not leave an open menu: the focus stays in it and the menu stays open (React Aria's behaviour; the APG menu pattern would close it), so Escape is the way out; a press outside closes it too.
- Labels in German, short, as verbs: „Archivieren“, „Verschieben …“ (the ellipsis when a dialog follows).
- The preview opens the actions menu on load; „Sortieren“ (single selection) and „Ansicht“ (multiple) open on a press.
