# Tree

The library's tree (`@pklnx/design-system/ui`, #4 part 7) on React Aria `Tree`: the folder tree of a mailbox or a file store.

- `Tree` (needs `aria-label` or `aria-labelledby`) holds `TreeItem`s; a TreeItem's children are the items of the next level. A TreeItem needs an `id` and a `label`; `icon`, `count` (joins the row's name, „Posteingang 12“) and `textValue` (for a label that is not a string) are optional.
- Expanding: `expandedKeys` and `onExpandedChange`, or `defaultExpandedKeys`. A row with children carries a chevron, React Aria's expand button („Erweitern“ / „Reduzieren“, „Expand“ / „Collapse“), which is not a Tab stop.
- Selection: `selectionMode` (`single` or `multiple`), `selectionBehavior`, `selectedKeys` and `onSelectionChange` or `defaultSelectedKeys`, `disabledKeys`; `onAction` runs on Enter or a press when that does not select.
- Look (plan A5): rows as in a List, on `surface`, 36px high, padding 8px 10px, radius 10px, 14.5px (`pklnx-row`); each level indented by 20px; the chevron in `text-secondary`, turned down while expanded; the icon `accent`, the count `text-secondary`. The row under the pointer lies on `highlight`; a selected row is the `selected` surface (lilac in light, indigo in dark) with everything in it `on-selected` at weight 600. The 2px ring lies inside a focused row, `on-selected` on a selected one. A disabled row at 40 %. 44px rows on a touch screen; the chevron turns at once under reduced motion.
- Keyboard (React Aria): the tree is one Tab stop; ArrowDown and ArrowUp move between the visible rows, ArrowRight expands a row or moves to its first child, ArrowLeft collapses it or moves to its parent, Home and End jump, typing letters moves to the next row that starts with them; Space selects.
- The ref reaches the tree element; a TreeItem's ref its row.
