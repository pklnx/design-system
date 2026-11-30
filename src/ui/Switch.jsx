// Switch (plan A5, "Switch"): an on/off setting that takes effect at once, on React Aria `SwitchField` and
// `SwitchButton` (the field carries the description and links it). The track is 40 x 24px: off it is
// `control-border` (3:1 against the ground, Q-P4), on it is the `accent`; the thumb is `on-accent` on both
// (dark 6.79 on the on track, 4.55 on the off track) with shadow-control, and moves to the end when on.
// The focus ring lies outside the track, on the container's ground. Space toggles it (React Aria), a press
// on the track or the label too. Without a label (children) it needs `aria-label`.
// Refs: forwardRef to the root element (React 18.3 and 19).
import { forwardRef } from 'react';
import { SwitchButton, SwitchField } from 'react-aria-components';
import { cx } from './internal/cx.js';
import { FieldDescription, hasContent } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const Switch = /* @__PURE__ */ forwardRef(function Switch({ children, description, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <SwitchField {...rest} ref={markerRef} className={cx('pklnx-switch', className)}>
      <SwitchButton className="pklnx-switch__button">
        <span className="pklnx-switch__track" aria-hidden="true"><span className="pklnx-switch__thumb" /></span>
        {hasContent(children) ? <span className="pklnx-switch__label">{children}</span> : null}
      </SwitchButton>
      <FieldDescription>{description}</FieldDescription>
    </SwitchField>
  );
});
