// ProgressBar (plan, part 6): React Aria `ProgressBar`, determinate (`value` between `minValue` and
// `maxValue`, default 0 to 100) or indeterminate (`isIndeterminate`), with a label. React Aria gives it the
// role `progressbar` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and a localized `aria-valuetext`
// ("40 %"; `formatOptions` or `valueLabel` change it); the label names it. The value text is shown next to
// the label (`showValueLabel`, default true for a determinate bar; never for an indeterminate one).
// Look: a 6px track of `fill` with radius-full and the bar in `accent` (3:1 and more on fill and on the
// grounds around it, FOUNDATION_PAIRS); the label `text` in `pklnx-control` type (weight 600), the value
// `text-secondary` in `pklnx-caption` with tabular figures. The determinate bar grows with the value
// (duration-base); the indeterminate one, 40% of the track, slides across it. Under reduced motion it does
// not move: it stands in the middle of the track.
// Needs `label`, `aria-label` or `aria-labelledby`. Refs: forwardRef to the progress bar element (React 18.3
// and 19).
import { forwardRef } from 'react';
import { ProgressBar as AriaProgressBar } from 'react-aria-components';
import { cx } from './internal/cx.js';
import { FieldLabel, hasContent } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const ProgressBar = /* @__PURE__ */ forwardRef(function ProgressBar({ label, showValueLabel, isIndeterminate = false, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const showValue = !isIndeterminate && showValueLabel !== false;
  return (
    <AriaProgressBar {...rest} isIndeterminate={isIndeterminate} ref={markerRef} className={cx('pklnx-progress', isIndeterminate && 'pklnx-progress--indeterminate', className)}>
      {({ percentage, valueText }) => (
        <>
          {hasContent(label) || showValue ? (
            <span className="pklnx-progress__header">
              <FieldLabel>{label}</FieldLabel>
              {showValue ? <span className="pklnx-progress__value">{valueText}</span> : null}
            </span>
          ) : null}
          <span className="pklnx-progress__track">
            <span className="pklnx-progress__bar" style={isIndeterminate ? undefined : { width: `${percentage}%` }} />
          </span>
        </>
      )}
    </AriaProgressBar>
  );
});
