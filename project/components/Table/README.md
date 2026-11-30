# Table

The library's table (`@pklnx/design-system/ui`, #4 part 7) on React Aria `Table`: attachments, files, accounts, anything in rows and columns.

- Parts: `Table` (needs `aria-label` or `aria-labelledby`), `TableHeader` with `TableColumn`s, `TableBody` with `TableRow`s of `TableCell`s. One column needs `isRowHeader`: its cell names the row. A row needs an `id`. `columns` on `TableHeader` and `items` on `TableBody`, each with a function as children, render them from data.
- Sorting: `allowsSorting` on a column, `sortDescriptor` and `onSortChange` on the table; sorting the rows is the app's job. React Aria sets `aria-sort` on every sortable column header (`ascending`, `descending`, `none`); the sorted column shows a chevron up or down.
- Selection: `selectionMode` (`single` or `multiple`), `selectedKeys` and `onSelectionChange` or `defaultSelectedKeys`, `disabledKeys`. Each row then carries a checkbox in a first column (React Aria's label „Auswählen“ / „Select“), and with `multiple` the header one selects all („Alles auswählen“); with `single` that header holds a visually hidden name, „Auswahl“ / „Selection“. `onRowAction` runs on Enter or a press when that does not select.
- Empty: `TableBody` without rows shows „Keine Einträge“ / „No entries“, or `emptyLabel`, or what `renderEmptyState()` returns.
- Numbers: `align="end"` on a column and on its cells right-aligns them with tabular figures.
- Look (plan A5): the table lies on `surface`. Column headers 13px at weight 600 in `text-secondary`, `text` while sorted or under the pointer; rows 14.5px (`pklnx-row`), 36px high, padding 8px 10px, a `separator` hairline between them. The row under the pointer lies on `highlight`; a selected row on `accent-subtle` with its text at weight 600 and its checkbox checked. The 2px `focus` ring lies inside a focused row, cell or column header. A disabled row at 40 %. 44px rows on a touch screen.
- Keyboard (React Aria): the table is one Tab stop (the last focused row); ArrowUp and ArrowDown move between rows, ArrowLeft and ArrowRight into the cells (the checkbox included) and onto the column headers above, Home and End jump; Space selects the row; Enter on a sortable column header sorts. An empty table takes the focus itself.
- The table draws no scroll container: a wide table goes into the app's own scroll area.
- The ref reaches the `<table>`; the parts' refs reach their `thead`, `th`, `tbody`, `tr` and `td`.
