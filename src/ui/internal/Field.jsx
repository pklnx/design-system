// The parts every field of the library shares (plan, part 4): the label, the description below the field
// and the error text, on React Aria's `Label`, `Text slot="description"` and `FieldError`, so React Aria
// links the description and the error to the field (aria-describedby) and the label names it. The error
// text is `danger` and shows while the field is invalid: when `error` is given (unless `isInvalid` is false),
// with `isInvalid`, or after React Aria's native form validation found a problem (then its message shows
// when no `error` is given).
import { FieldError, Label, Text } from 'react-aria-components';

// Whether a prop holds something to draw: null, undefined, false and '' draw nothing.
export const hasContent = (node) => node !== undefined && node !== null && node !== false && node !== '';

// The `isInvalid` to hand to React Aria: the caller's `isInvalid` when given (null counts as not given, as
// in React Aria), else true when there is an error text, else undefined (React Aria's own validation decides).
export const invalidOf = (isInvalid, error) => (isInvalid !== undefined && isInvalid !== null ? isInvalid === true : hasContent(error) ? true : undefined);

export function FieldLabel({ children }) {
  return hasContent(children) ? <Label className="pklnx-field__label">{children}</Label> : null;
}

export function FieldDescription({ children }) {
  return hasContent(children) ? <Text slot="description" className="pklnx-field__description">{children}</Text> : null;
}

export function FieldErrorText({ children }) {
  return <FieldError className="pklnx-field__error">{hasContent(children) ? children : undefined}</FieldError>;
}
