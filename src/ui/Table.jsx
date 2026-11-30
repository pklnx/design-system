// Table (plan, part 7): React Aria `Table`, `TableHeader`, `Column`, `TableBody`, `Row` and `Cell`, exported as
// Table, TableHeader, TableColumn, TableBody, TableRow and TableCell. Column headers in `pklnx-footnote` type
// at weight 600, `text-secondary` (`text` while sorted or under the pointer); a column with `allowsSorting`
// sorts by a press or Enter, and React Aria sets `aria-sort` on it; the sorted column shows a chevron up or down
// (`text-secondary`). Rows in `pklnx-row` type on `surface`, with a `separator` hairline between them;
// `align="end"` on a column and its cells right-aligns them with `tabular-nums` (for numbers). Selection
// (`selectionMode` on the Table): each row carries the library's Checkbox in a first column (the header one
// selects all with `multiple`; React Aria labels them, „Auswählen“ / „Select“, „Alles auswählen“ / „Select
// All“; with `single` the header holds a visually hidden name instead, the built-in „Auswahl“ / „Selection“), and a selected row lies on `accent-subtle` with its text at weight 600 (plan A5, "Selection": a table
// row carries a checkbox, which `selected` would not hold; the fill is below 3:1 against the table, the
// checked box and the weight tell it apart). The row under the pointer lies on `highlight`. Keyboard focus
// draws the inset ring of rows on a row, a cell or a column header (plan A5). TableBody shows its empty state
// while it has no rows: `renderEmptyState`, else the built-in „Keine Einträge“ / „No entries“ (`emptyLabel`).
// Keyboard (React Aria): Tab enters the table at a row (the last focused one) and leaves it with the next
// Tab; ArrowUp and ArrowDown move between rows, ArrowLeft and ArrowRight into the cells and onto the row
// again, Home and End jump, PageUp and PageDown page; Space selects the row, Enter selects or runs
// `onRowAction`; on a column header Enter sorts. The table needs `aria-label` or `aria-labelledby`, and one
// column `isRowHeader`, whose cell names the row.
// The table draws no scroll container; a wide table goes into the app's own scroll area.
// Refs: forwardRef on each part (React 18.3 and 19).
import { forwardRef } from 'react';
import { Cell as AriaCell, Collection, Column as AriaColumn, Row as AriaRow, Table as AriaTable, TableBody as AriaTableBody, TableHeader as AriaTableHeader, useTableOptions } from 'react-aria-components';
import { Checkbox } from './Checkbox.js';
import { ChevronDownIcon, ChevronUpIcon } from './icons.js';
import { useStrings } from './strings.js';
import { cx } from './internal/cx.js';
import { hasContent } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

// `align="end"` right-aligns a column and its cells (numbers, sizes, dates); anything else is `start`.
const alignClass = (base, align) => (align === 'end' ? `${base}--end` : null);

export const Table = /* @__PURE__ */ forwardRef(function Table({ className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaTable {...rest} ref={markerRef} className={cx('pklnx-table', className)}>
      {children}
    </AriaTable>
  );
});

// The header row; with a selection (React Aria's `toggle` behaviour) a first column holds the checkbox that
// selects all rows (`multiple`) or, with `single`, a visually hidden name (the header takes the focus and
// would otherwise be an unnamed column header). `columns` and a function as children render the
// columns from data, as React Aria's TableHeader does.
export const TableHeader = /* @__PURE__ */ forwardRef(function TableHeader({ columns, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const { selectionBehavior, selectionMode } = useTableOptions();
  const strings = useStrings();
  return (
    <AriaTableHeader {...rest} ref={markerRef} className={cx('pklnx-table__header', className)}>
      {selectionBehavior === 'toggle' ? (
        <AriaColumn className="pklnx-table__column pklnx-table__column--selection">
          {selectionMode === 'multiple' ? <Checkbox slot="selection" /> : <span className="pklnx-table__selection-label">{strings.selection}</span>}
        </AriaColumn>
      ) : null}
      <Collection items={columns}>{children}</Collection>
    </AriaTableHeader>
  );
});

export const TableColumn = /* @__PURE__ */ forwardRef(function TableColumn({ align = 'start', className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaColumn {...rest} ref={markerRef} className={cx('pklnx-table__column', alignClass('pklnx-table__column', align), className)}>
      {({ allowsSorting, sortDirection }) => (
        <span className="pklnx-table__column-content">
          <span className="pklnx-table__column-label">{children}</span>
          {allowsSorting && sortDirection ? (
            <span className="pklnx-table__sort" aria-hidden="true">{sortDirection === 'descending' ? <ChevronDownIcon /> : <ChevronUpIcon />}</span>
          ) : null}
        </span>
      )}
    </AriaColumn>
  );
});

export const TableBody = /* @__PURE__ */ forwardRef(function TableBody({ renderEmptyState, emptyLabel, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const strings = useStrings();
  const empty = (values) => (
    <span className="pklnx-table__empty">{renderEmptyState ? renderEmptyState(values) : hasContent(emptyLabel) ? emptyLabel : strings.noEntries}</span>
  );
  return (
    <AriaTableBody {...rest} ref={markerRef} renderEmptyState={empty} className={cx('pklnx-table__body', className)}>
      {children}
    </AriaTableBody>
  );
});

// A row; with a selection (`toggle`) its first cell holds the checkbox that selects it. `columns` and a function
// as children render the cells from data, as React Aria's Row does.
export const TableRow = /* @__PURE__ */ forwardRef(function TableRow({ columns, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const { selectionBehavior } = useTableOptions();
  return (
    <AriaRow {...rest} ref={markerRef} className={cx('pklnx-table__row', className)}>
      {selectionBehavior === 'toggle' ? (
        <AriaCell className="pklnx-table__cell pklnx-table__cell--selection"><Checkbox slot="selection" /></AriaCell>
      ) : null}
      <Collection items={columns}>{children}</Collection>
    </AriaRow>
  );
});

export const TableCell = /* @__PURE__ */ forwardRef(function TableCell({ align = 'start', className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaCell {...rest} ref={markerRef} className={cx('pklnx-table__cell', alignClass('pklnx-table__cell', align), className)}>
      {children}
    </AriaCell>
  );
});
