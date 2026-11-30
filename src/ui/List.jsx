// List (plan, part 5): rows on React Aria `GridList`, in sections with a header (`GridListSection`,
// `GridListHeader`). A row carries an optional icon (`accent`), its label, an optional second line
// (`description`, `text-secondary`), an optional count (`pklnx-caption`, `text-secondary`) and an optional
// chevron (`text-secondary`). The list lies on `surface` (the list column, plan A5). Selection: the default
// list draws a selected row as the rounded `selected` surface with everything in it `on-selected` (weight
// 600); `variant="message"` (the message list) draws it on `accent-subtle`, with the text colours kept
// (plan A5, "Selection"). The row under the pointer lies on `highlight`; keyboard focus draws the inset
// ring of rows, `on-selected` on a `selected` row (plan A5, "State rules").
// Keyboard (React Aria): ArrowDown and ArrowUp move between rows (across sections), Home and End jump, typing
// letters moves to the next row that starts with them; Space selects, Enter selects or runs `onAction`.
// Without a visible header the list needs `aria-label` or `aria-labelledby`.
// Refs: forwardRef on List (the grid), ListSection and ListItem (React 18.3 and 19).
import { forwardRef } from 'react';
import { GridList, GridListHeader, GridListItem, GridListSection, Text } from 'react-aria-components';
import { ChevronRightIcon } from './icons.js';
import { cx } from './internal/cx.js';
import { hasContent } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const LIST_VARIANTS = ['default', 'message'];

export const List = /* @__PURE__ */ forwardRef(function List({ variant = 'default', className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const v = LIST_VARIANTS.includes(variant) ? variant : 'default';
  return (
    <GridList {...rest} ref={markerRef} className={cx('pklnx-list', `pklnx-list--${v}`, className)}>
      {children}
    </GridList>
  );
});

export const ListSection = /* @__PURE__ */ forwardRef(function ListSection({ title, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <GridListSection {...rest} ref={markerRef} className={cx('pklnx-list-section', className)}>
      {title !== undefined && title !== null ? <GridListHeader className="pklnx-list-section__header">{title}</GridListHeader> : null}
      {children}
    </GridListSection>
  );
});

export const ListItem = /* @__PURE__ */ forwardRef(function ListItem({ icon, description, count, chevron = false, textValue, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  // Typeahead and the row's accessible name read textValue; a plain string label is its own.
  const text = textValue !== undefined && textValue !== null ? textValue : typeof children === 'string' ? children : undefined;
  // React Aria names the row by its textValue alone; a count (a number or a string) joins the name, as it
  // does in a sidebar link ("Posteingang 12"). An `aria-label` of the caller wins.
  const counted = text !== undefined && (typeof count === 'number' || (typeof count === 'string' && count !== ''));
  const label = rest['aria-label'] !== undefined ? rest['aria-label'] : counted ? `${text} ${count}` : undefined;
  return (
    <GridListItem {...rest} aria-label={label} ref={markerRef} textValue={text} className={cx('pklnx-list-item', className)}>
      {icon ? <span className="pklnx-list-item__icon" aria-hidden="true">{icon}</span> : null}
      <span className="pklnx-list-item__text">
        <Text className="pklnx-list-item__label">{children}</Text>
        {hasContent(description) ? <Text slot="description" className="pklnx-list-item__description">{description}</Text> : null}
      </span>
      {hasContent(count) ? <>{' '}<span className="pklnx-list-item__count">{count}</span></> : null}
      {chevron ? <span className="pklnx-list-item__chevron" aria-hidden="true"><ChevronRightIcon /></span> : null}
    </GridListItem>
  );
});
