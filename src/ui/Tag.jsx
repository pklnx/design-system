// TagGroup and Tag (plan, part 6): React Aria `TagGroup`, `TagList` and `Tag`. A tag is a pill (radius-full)
// in `pklnx-footnote` type at weight 600, `tag` on `tag-fill` (4.5:1, FOUNDATION_PAIRS; `tag-fill` is opaque,
// so a tag reads on any row). With `onRemove` on the group every tag carries a remove button (an x, React
// Aria's localized "Entfernen" / "Remove" label, named after its tag), and Delete or Backspace removes the
// focused tag (React Aria); the x is out of the tab order (keyboard: Delete or Backspace; the pointer: the x),
// so it takes no keyboard focus and needs no ring. With `selectionMode` a selected tag is filled with the
// `accent` and its label is `on-accent` (the fill holds 3:1 and more on every ground around it). The focus
// ring lies outside the tag (a control, plan A5); the tags keep 6px between them, so it never reaches the
// next one.
// Keyboard (React Aria): Tab enters the group at a tag; the arrow keys move between tags, Home and End jump;
// Delete or Backspace removes the focused tag (with `onRemove`); Space selects (with `selectionMode`).
// The group needs `label`, `aria-label` or `aria-labelledby`. `description` links a help text to it.
// Refs: forwardRef on TagGroup (the group element) and Tag (the tag; React 18.3 and 19).
import { forwardRef } from 'react';
import { Button as AriaButton, Tag as AriaTag, TagGroup as AriaTagGroup, TagList, Text } from 'react-aria-components';
import { XIcon } from './icons.js';
import { cx } from './internal/cx.js';
import { FieldLabel, hasContent } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const TagGroup = /* @__PURE__ */ forwardRef(function TagGroup({ label, description, items, renderEmptyState, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaTagGroup {...rest} ref={markerRef} className={cx('pklnx-tag-group', className)}>
      <FieldLabel>{label}</FieldLabel>
      <TagList items={items} renderEmptyState={renderEmptyState} className="pklnx-tag-group__list">{children}</TagList>
      {hasContent(description) ? <Text slot="description" className="pklnx-field__description">{description}</Text> : null}
    </AriaTagGroup>
  );
});

export const Tag = /* @__PURE__ */ forwardRef(function Tag({ textValue, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  // Typeahead and the tag's accessible name read textValue; a plain string label is its own.
  const text = textValue !== undefined && textValue !== null ? textValue : typeof children === 'string' ? children : undefined;
  return (
    <AriaTag {...rest} ref={markerRef} textValue={text} className={cx('pklnx-tag', className)}>
      {({ allowsRemoving }) => (
        <>
          <span className="pklnx-tag__label">{children}</span>
          {allowsRemoving ? <AriaButton slot="remove" excludeFromTabOrder className="pklnx-tag__remove"><XIcon /></AriaButton> : null}
        </>
      )}
    </AriaTag>
  );
});
