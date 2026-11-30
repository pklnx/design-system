// Tree (plan, part 7): React Aria `Tree`, `TreeItem` and `TreeItemContent`, for the folder tree. A row carries
// a chevron when it has child items (React Aria's expand button, slot `chevron`: „Erweitern“ / „Expand“,
// localized, not in the Tab order; it turns down while the row is expanded), an optional icon (`accent`), its
// label (`label`) and an optional count (`pklnx-caption`, `text-secondary`); the child items are the
// TreeItem's children. A row of level n is indented by (n - 1) × 20px; a row without children keeps the
// chevron's place, so the labels of one level line up. Rows in `pklnx-row` type on `surface`, as the List's:
// the row under the pointer lies on `highlight`; a selected row is the rounded `selected` surface with
// everything in it `on-selected` and the label at weight 600 (plan A5, "Selection": List, NavigationSidebar
// and Tree); keyboard focus draws the inset ring of rows, `on-selected` on a selected row (plan A5).
// Keyboard (React Aria): Tab enters the tree at a row and leaves it with the next Tab; ArrowDown and ArrowUp
// move between the visible rows, ArrowRight expands a row (or moves to its first child), ArrowLeft collapses
// it (or moves to its parent), Home and End jump, typing letters moves to the next row that starts with them;
// Space selects, Enter selects or runs `onAction`. The tree needs `aria-label` or `aria-labelledby`.
// A count joins the row's name („Posteingang 12“), as in a List; `textValue` names a row whose label is not
// a string.
// Refs: forwardRef on Tree (the tree element) and TreeItem (the row; React 18.3 and 19).
import { forwardRef } from 'react';
import { Button as AriaButton, Tree as AriaTree, TreeItem as AriaTreeItem, TreeItemContent } from 'react-aria-components';
import { ChevronRightIcon } from './icons.js';
import { cx } from './internal/cx.js';
import { hasContent } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const Tree = /* @__PURE__ */ forwardRef(function Tree({ className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaTree {...rest} ref={markerRef} className={cx('pklnx-tree', className)}>
      {children}
    </AriaTree>
  );
});

// The row's level for the indentation of the stylesheet, as a custom property written through CSSOM (React's
// style prop), which `style-src 'self'` allows; a style of the caller (an object or a function of the render
// props) is kept.
const levelStyle = (style) => (values) => ({ ...(typeof style === 'function' ? style(values) : style), '--pklnx-tree-level': values.level });

export const TreeItem = /* @__PURE__ */ forwardRef(function TreeItem({ label, icon, count, textValue, style, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  // Typeahead and the row's name read textValue; a plain string label is its own. React Aria names the row by
  // its textValue alone, so a count (a number or a string) joins it, as in a List.
  const text = textValue !== undefined && textValue !== null ? textValue : typeof label === 'string' ? label : undefined;
  const counted = text !== undefined && (typeof count === 'number' || (typeof count === 'string' && count !== ''));
  return (
    <AriaTreeItem {...rest} ref={markerRef} textValue={counted ? `${text} ${count}` : text} style={levelStyle(style)} className={cx('pklnx-tree-item', className)}>
      <TreeItemContent>
        {({ hasChildItems }) => (
          <>
            {hasChildItems ? (
              <AriaButton slot="chevron" className="pklnx-tree-item__chevron"><ChevronRightIcon /></AriaButton>
            ) : (
              <span className="pklnx-tree-item__spacer" aria-hidden="true" />
            )}
            {icon ? <span className="pklnx-tree-item__icon" aria-hidden="true">{icon}</span> : null}
            <span className="pklnx-tree-item__label">{label}</span>
            {hasContent(count) ? <>{' '}<span className="pklnx-tree-item__count">{count}</span></> : null}
          </>
        )}
      </TreeItemContent>
      {children}
    </AriaTreeItem>
  );
});
