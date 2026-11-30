// TextField (plan, part 4): a label, the field, a description and an error, on React Aria `TextField` with
// `Input`, or with `TextArea` when `multiline`. The field is `field` with the 1px `control-border` boundary
// (3:1, Q-P4), radius-l, 44px high, padding 12px 14px (with the boundary), Inter 14px; the placeholder is
// `text-secondary`. Invalid (`error`, `isInvalid`, or React Aria's form validation): the boundary turns
// `danger` and the error text below it is `danger`, linked to the field. The focus ring lies outside, on the
// container's ground, whenever the field has the focus (a text field shows where the typing goes).
// Without a visible `label` the field needs `aria-label` or `aria-labelledby`.
// Refs: forwardRef to the root element (React 18.3 and 19); `inputRef` reaches the input or textarea.
import { forwardRef } from 'react';
import { Input, TextArea, TextField as AriaTextField } from 'react-aria-components';
import { cx } from './internal/cx.js';
import { FieldDescription, FieldErrorText, FieldLabel, invalidOf } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const TextField = /* @__PURE__ */ forwardRef(function TextField({ label, description, error, isInvalid, multiline = false, rows, placeholder, inputRef, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaTextField {...rest} ref={markerRef} isInvalid={invalidOf(isInvalid, error)} className={cx('pklnx-field', 'pklnx-text-field', multiline && 'pklnx-text-field--multiline', className)}>
      <FieldLabel>{label}</FieldLabel>
      {multiline
        ? <TextArea ref={inputRef} rows={rows !== undefined && rows !== null ? rows : 4} placeholder={placeholder} className="pklnx-text-field__input" />
        : <Input ref={inputRef} placeholder={placeholder} className="pklnx-text-field__input" />}
      <FieldDescription>{description}</FieldDescription>
      <FieldErrorText>{error}</FieldErrorText>
    </AriaTextField>
  );
});
