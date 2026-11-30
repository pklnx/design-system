// Checkbox (plan, part 4): a box and its label, on React Aria `CheckboxField` and `CheckboxButton` (the
// field carries the description and the error and links them to the checkbox). The box is 20px, `field`
// with the 1.5px `control-border` boundary (3:1, Q-P4); checked it is filled with the `accent` and carries
// the check mark in `on-accent`; `isIndeterminate` draws a dash instead (for "some of them", the native
// `indeterminate`, read as "mixed"). Invalid: the boundary is `danger`, a checked or indeterminate box is
// filled with `danger`, and the error text below is `danger`. The focus ring lies outside the box, on the
// container's ground. Space toggles it (React Aria), a press on the box or the label too.
// Without a label (children) it needs `aria-label`. Refs: forwardRef to the root element (React 18.3 and 19).
import { forwardRef } from 'react';
import { CheckboxButton, CheckboxField } from 'react-aria-components';
import { CheckIcon, MinusIcon } from './icons.js';
import { cx } from './internal/cx.js';
import { FieldDescription, FieldErrorText, hasContent, invalidOf } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const Checkbox = /* @__PURE__ */ forwardRef(function Checkbox({ children, description, error, isInvalid, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <CheckboxField {...rest} ref={markerRef} isInvalid={invalidOf(isInvalid, error)} className={cx('pklnx-checkbox', className)}>
      <CheckboxButton className="pklnx-checkbox__button">
        {({ isSelected, isIndeterminate }) => (
          <>
            <span className="pklnx-checkbox__box" aria-hidden="true">{isIndeterminate ? <MinusIcon /> : isSelected ? <CheckIcon /> : null}</span>
            {hasContent(children) ? <span className="pklnx-checkbox__label">{children}</span> : null}
          </>
        )}
      </CheckboxButton>
      <FieldDescription>{description}</FieldDescription>
      <FieldErrorText>{error}</FieldErrorText>
    </CheckboxField>
  );
});
