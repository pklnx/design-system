// Spinner (plan, part 6): a turning arc for work of unknown length, on React Aria `ProgressBar` with
// `isIndeterminate`: the role `progressbar` without a value, named "Wird geladen" / "Loading" (a built-in
// string, A7; `aria-label` or `aria-labelledby` override it). Sizes `s` 16px, `m` 20px (default, the icon
// size) and `l` 32px. Look: a ring of `fill` with a quarter-less arc of `accent` (3:1 and more on ground,
// surface, surface-raised and fill, FOUNDATION_PAIRS) that turns once in 0.96s (3 x duration-sheet); under
// reduced motion it stands still.
// Refs: forwardRef to the progress bar element (React 18.3 and 19).
import { forwardRef } from 'react';
import { ProgressBar as AriaProgressBar } from 'react-aria-components';
import { useStrings } from './strings.js';
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const SPINNER_SIZES = ['s', 'm', 'l'];

export const Spinner = /* @__PURE__ */ forwardRef(function Spinner({ size = 'm', className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const strings = useStrings();
  const named = rest['aria-label'] !== undefined || rest['aria-labelledby'] !== undefined;
  return (
    <AriaProgressBar {...rest} aria-label={named ? rest['aria-label'] : strings.loading} isIndeterminate ref={markerRef} className={cx('pklnx-spinner', `pklnx-spinner--${SPINNER_SIZES.includes(size) ? size : 'm'}`, className)}>
      <svg className="pklnx-spinner__svg" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <circle className="pklnx-spinner__track" cx="10" cy="10" r="8" fill="none" strokeWidth="2.5" />
        <circle className="pklnx-spinner__arc" cx="10" cy="10" r="8" fill="none" strokeWidth="2.5" strokeLinecap="round" pathLength="100" strokeDasharray="70 100" />
      </svg>
    </AriaProgressBar>
  );
});
