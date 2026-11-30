// RadioGroup and Radio (plan, part 4): one choice out of a few visible options, on React Aria `RadioGroup`
// and, per option, `RadioField` with `RadioButton` (the field carries the option's description). The group
// has a label (it names the radiogroup), a description and an error, as TextField, linked to the group;
// `orientation` stacks the options (`vertical`, default) or lines them up. Each radio is a 20px circle,
// `field` with the 1.5px `control-border` boundary (3:1, Q-P4); the chosen one is filled with the `accent`
// and carries an `on-accent` dot. Invalid: the boundaries are `danger`, the chosen circle is filled with
// `danger`. The focus ring lies outside the circle, on the container's ground; the options stand 10px apart,
// more than the ring's 4px, so it never reaches the next circle (issue 119). Keyboard (React Aria): Tab
// enters the group at the chosen option (else the first), the arrow keys move and choose, Space chooses
// the focused one. Without a visible `label` the group needs `aria-label` or `aria-labelledby`; a radio
// without children needs `aria-label`. Refs: forwardRef to the root elements (React 18.3 and 19).
import { forwardRef } from 'react';
import { RadioButton, RadioField, RadioGroup as AriaRadioGroup } from 'react-aria-components';
import { cx } from './internal/cx.js';
import { FieldDescription, FieldErrorText, FieldLabel, hasContent, invalidOf } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

const ORIENTATIONS = ['vertical', 'horizontal'];

export const RadioGroup = /* @__PURE__ */ forwardRef(function RadioGroup({ label, description, error, isInvalid, orientation = 'vertical', children, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaRadioGroup
      {...rest}
      ref={markerRef}
      orientation={ORIENTATIONS.includes(orientation) ? orientation : 'vertical'}
      isInvalid={invalidOf(isInvalid, error)}
      className={cx('pklnx-field', 'pklnx-radio-group', className)}
    >
      <FieldLabel>{label}</FieldLabel>
      <div className="pklnx-radio-group__items">{children}</div>
      <FieldDescription>{description}</FieldDescription>
      <FieldErrorText>{error}</FieldErrorText>
    </AriaRadioGroup>
  );
});

export const Radio = /* @__PURE__ */ forwardRef(function Radio({ children, description, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <RadioField {...rest} ref={markerRef} className={cx('pklnx-radio', className)}>
      <RadioButton className="pklnx-radio__button">
        <span className="pklnx-radio__circle" aria-hidden="true" />
        {hasContent(children) ? <span className="pklnx-radio__label">{children}</span> : null}
      </RadioButton>
      <FieldDescription>{description}</FieldDescription>
    </RadioField>
  );
});
