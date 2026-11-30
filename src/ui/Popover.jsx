// Popover (plan, part 3): a floating card next to its trigger, with content that is a dialog (React Aria
// `Popover` holding a React Aria `Dialog`), opened by a DialogTrigger. The card is `surface-raised` with
// radius-xl, shadow-popover and 6px padding; it scrolls inside itself when it is taller than the space
// React Aria gives it, with `overscroll-behavior: contain` (plan A8: React Aria's iOS scroll-lock style is
// blocked under `style-src 'self'`, so the library sets the rule on its own scroll containers).
// PopoverSurface is the same card without the dialog; Menu draws its list in it (later parts: Select,
// DatePicker). It is not exported from index.js.
// Refs: forwardRef, so a ref reaches the popover element on React 18.3 as on 19.
import { forwardRef } from 'react';
import { Dialog as AriaDialog, Popover as AriaPopover } from 'react-aria-components';
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const POPOVER_OFFSET = 6;

export const PopoverSurface = /* @__PURE__ */ forwardRef(function PopoverSurface({ className, placement = 'bottom start', offset = POPOVER_OFFSET, children, ...rest }, ref) {
  return (
    <AriaPopover {...rest} ref={ref} placement={placement} offset={offset} className={cx('pklnx-popover', className)}>
      {children}
    </AriaPopover>
  );
});

export const Popover = /* @__PURE__ */ forwardRef(function Popover({ children, placement, offset, className, id, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <PopoverSurface {...rest} ref={markerRef} placement={placement} offset={offset} className={cx('pklnx-popover--dialog', className)}>
      <AriaDialog id={id} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} className="pklnx-popover__dialog">
        {children}
      </AriaDialog>
    </PopoverSurface>
  );
});
