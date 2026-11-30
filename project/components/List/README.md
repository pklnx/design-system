# List

The library's list (`@pklnx/design-system/ui`, #4 part 5) on React Aria `GridList`: rows to choose or open, in sections with a header.

- `List` needs `aria-label` (or `aria-labelledby`). `ListSection` with `title` (a header in `text-secondary`, footnote weight 700), or with `aria-label` when it shows none.
- `ListItem`: the label, an optional `icon` (`accent`) before it, an optional second line (`description`, `text-secondary`, linked to the row), an optional `count` (caption, tabular figures; it joins the row's name, „Posteingang 12“) and an optional `chevron`. A label that is not plain text needs `textValue` (typeahead and the row's name). `href` makes a row a link.
- Selection: `selectionMode="single"` or `"multiple"` with `selectedKeys` / `defaultSelectedKeys` and `onSelectionChange`; `selectionBehavior="replace"` lets a press and the arrow keys replace the selection (a folder or message list), `toggle` (default) adds and removes. Without selection, `onAction` reports the row a press or Enter opens.
- Look (plan A5): rows 8px 10px (11px 10px compact), gap 12px, radius-m, Inter 14.5px (`pklnx-row`), on the `surface` of the list. A selected row is the `selected` surface (lilac in light, indigo in dark) with everything in it `on-selected` and the label at weight 600. `variant="message"` (the message list): rows 10px 12px, radius-l, a hairline between rows that hides next to the selected row, the selected row on `accent-subtle` with weight 600. The row under the pointer lies on `highlight`; keyboard focus draws the 2px ring inside the row (`on-selected` on a selected row). 44px rows on a touch screen.
- Keyboard (React Aria): Tab enters the list at its selected or first row and leaves it with the next Tab; ArrowDown and ArrowUp move across the sections, Home and End jump, typing letters moves to the next row that starts with them; Space selects, Enter selects or opens.
- Labels in German, as in the app: „Posteingang“, „Gesendet“, „Archiv“.
- The ref reaches the grid element; a `ListItem`'s ref its row.
