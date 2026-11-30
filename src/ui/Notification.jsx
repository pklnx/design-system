// Notification (plan, part 6): an inline message on its own `surface`, with a status icon and a status word
// (never colour alone), the message, an optional action and an optional close button. `status`: `info`
// (default; the accent), `success`, `warning` or `danger`. It is a live region: `role="status"` (polite) for
// info and success, `role="alert"` (assertive) for warning and danger (plan, part 6). Appearing is announced
// reliably only for `role="alert"` (warning, danger); many screen readers do not read a `status` region
// inserted together with its text, so for info and success render the notification where it stays and
// change its text (a change is read), or use a toast. `action` is drawn after the message (a Button);
// `onClose` adds the close button (a plain icon Button, "Schließen" / "Close", `closeLabel` overrides it),
// which calls it: removing the notification is the app's job. `statusLabel` overrides the status word.
// Look: `surface` with a 1px `separator` hairline, radius-l, padding 12px 14px, gap 10px; the icon and the
// word in the status colour (success, warning, danger, or accent for info: 3:1 and 4.5:1 on surface,
// FOUNDATION_PAIRS), the message `text`, all in `pklnx-control` type, the word at weight 600.
// Refs: forwardRef to the notification element (React 18.3 and 19).
import { forwardRef } from 'react';
import { Button } from './Button.js';
import { XIcon } from './icons.js';
import { useStrings } from './strings.js';
import { cx } from './internal/cx.js';
import { hasContent } from './internal/Field.js';
import { StatusIcon, StatusWord, statusOf } from './internal/Status.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

// The live-region role of each status: polite for info and success, assertive for warning and danger.
export const NOTIFICATION_ROLES = { info: 'status', success: 'status', warning: 'alert', danger: 'alert' };

export const Notification = /* @__PURE__ */ forwardRef(function Notification({ status = 'info', statusLabel, action, onClose, closeLabel, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const strings = useStrings();
  const s = statusOf(status);
  return (
    <div {...rest} ref={markerRef} role={NOTIFICATION_ROLES[s]} className={cx('pklnx-notification', `pklnx-notification--${s}`, className)}>
      <StatusIcon status={s} base="pklnx-notification" />
      <p className="pklnx-notification__text">
        <StatusWord status={s} label={statusLabel} base="pklnx-notification" />
        {' '}
        <span className="pklnx-notification__message">{children}</span>
      </p>
      {hasContent(action) ? <div className="pklnx-notification__action">{action}</div> : null}
      {onClose ? <Button variant="plain" icon={<XIcon />} aria-label={closeLabel || strings.close} onPress={onClose} className="pklnx-notification__close" /> : null}
    </div>
  );
});
