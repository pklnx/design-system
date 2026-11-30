// SearchField (plan, part 4): React Aria `SearchField` with the search icon, the input and a clear button
// in one box. The box is `fill` with the 1px `control-border` boundary (3:1; Q-P4 covers every field, the
// search field included), radius-m, 36px high (44px on a touch screen); the icon, the placeholder and the
// clear button are `text-secondary`. Escape clears the field (React Aria), and so does the clear button,
// which shows only while there is text and is not in the Tab order (React Aria); its label is React Aria's
// ("Suche zurücksetzen" / "Clear search", localized), `clearLabel` overrides it. The focus ring lies
// outside the box, on the container's ground, while the input has the focus. Label, description and
// error as in TextField; without a visible `label` it needs `aria-label` or `aria-labelledby`.
// Refs: forwardRef to the root element (React 18.3 and 19); `inputRef` reaches the input.
import { forwardRef } from 'react';
import { Button as AriaButton, Group, Input, SearchField as AriaSearchField } from 'react-aria-components';
import { SearchIcon, XIcon } from './icons.js';
import { cx } from './internal/cx.js';
import { FieldDescription, FieldErrorText, FieldLabel, invalidOf } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const SearchField = /* @__PURE__ */ forwardRef(function SearchField({ label, description, error, isInvalid, placeholder, clearLabel, inputRef, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const clear = clearLabel !== undefined && clearLabel !== null && clearLabel !== '' ? { 'aria-label': clearLabel } : {};
  return (
    <AriaSearchField {...rest} ref={markerRef} isInvalid={invalidOf(isInvalid, error)} className={cx('pklnx-field', 'pklnx-search-field', className)}>
      <FieldLabel>{label}</FieldLabel>
      <Group role="presentation" className="pklnx-search-field__box">
        <span className="pklnx-search-field__icon" aria-hidden="true"><SearchIcon /></span>
        <Input ref={inputRef} placeholder={placeholder} className="pklnx-search-field__input" />
        <AriaButton {...clear} className="pklnx-search-field__clear"><XIcon /></AriaButton>
      </Group>
      <FieldDescription>{description}</FieldDescription>
      <FieldErrorText>{error}</FieldErrorText>
    </AriaSearchField>
  );
});
