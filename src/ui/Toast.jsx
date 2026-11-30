// ToastRegion and createToastQueue (plan, part 6): toasts on React Aria's UNSTABLE_ToastRegion,
// UNSTABLE_Toast, UNSTABLE_ToastContent and UNSTABLE_ToastQueue. React Aria marks its toast API unstable; it is
// used in this file only, so a change of that API stays here (the exact pin of react-aria-components holds
// it, and scripts/ui-feedback.test.mjs runs it).
// createToastQueue({ maxVisibleToasts }) makes a queue (default: 3 toasts at a time); `queue.add(toast,
// { timeout, onClose })` shows a toast and returns its key, `queue.close(key)` closes it. A toast is
// `{ status, title, description, statusLabel }`: `status` as in Notification (`info`, the default, `success`,
// `warning`, `danger`), drawn with its icon and word. With `timeout` (ms; React Aria recommends 5000 or more)
// the toast closes by itself; the timer pauses while the pointer is over the region or the focus is in it.
// ToastRegion draws the queue's toasts in a landmark region at the end of <body> (React Aria: named
// "{n} Benachrichtigung(en)" / "{n} notification(s)"; F6 moves the focus into it and back). Each toast is
// an `alertdialog` labelled by its title and described by its description, whose content is an `alert`, so
// a screen reader reads it when it appears; its close button is React Aria's ("Schließen" / "Close").
// Look: bottom right, 16px from the edges (below the compact breakpoint centred, the full width less 16px
// on each side); a toast is `surface-raised` with radius-xl and shadow-popover, padding 12px 14px, the
// status icon and word as in Notification, the description `text`; newest at the bottom. Keyboard focus on a
// toast draws the ring of rows, inset on its own `surface-raised` (what lies behind a toast is unknown);
// keyboard focus on the region itself (F6) draws that ring on every toast.
// Refs: forwardRef to the region element, which exists while a toast is shown (React 18.3 and 19).
import { forwardRef } from 'react';
import {
  Text, UNSTABLE_Toast as AriaToast, UNSTABLE_ToastContent as AriaToastContent, UNSTABLE_ToastQueue as AriaToastQueue,
  UNSTABLE_ToastRegion as AriaToastRegion,
} from 'react-aria-components';
import { Button } from './Button.js';
import { XIcon } from './icons.js';
import { cx } from './internal/cx.js';
import { hasContent } from './internal/Field.js';
import { StatusIcon, StatusWord, statusOf } from './internal/Status.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

// The React Aria queue behind each queue this module hands out.
const QUEUES = /* @__PURE__ */ new WeakMap();

export function createToastQueue({ maxVisibleToasts = 3 } = {}) {
  const aria = new AriaToastQueue({ maxVisibleToasts });
  const queue = {
    add: (toast, { timeout, onClose } = {}) => aria.add(toast ?? {}, { timeout, onClose }),
    close: (key) => aria.close(key),
  };
  QUEUES.set(queue, aria);
  return queue;
}

export const ToastRegion = /* @__PURE__ */ forwardRef(function ToastRegion({ queue, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const aria = QUEUES.get(queue);
  if (!aria) throw new Error('ToastRegion: `queue` is not a queue of createToastQueue()');
  return (
    <AriaToastRegion {...rest} queue={aria} ref={markerRef} className={cx('pklnx-toast-region', className)}>
      {({ toast }) => <ToastItem toast={toast} />}
    </AriaToastRegion>
  );
});

function ToastItem({ toast }) {
  const content = toast.content ?? {};
  const s = statusOf(content.status);
  return (
    <AriaToast toast={toast} className={cx('pklnx-toast', `pklnx-toast--${s}`)}>
      <AriaToastContent className="pklnx-toast__content">
        <StatusIcon status={s} base="pklnx-toast" />
        <span className="pklnx-toast__text">
          <Text slot="title" className="pklnx-toast__title">
            <StatusWord status={s} label={content.statusLabel} base="pklnx-toast" />
            {hasContent(content.title) ? <>{' '}<span className="pklnx-toast__heading">{content.title}</span></> : null}
          </Text>
          {hasContent(content.description) ? <Text slot="description" className="pklnx-toast__description">{content.description}</Text> : null}
        </span>
      </AriaToastContent>
      <Button slot="close" variant="plain" icon={<XIcon />} className="pklnx-toast__close" />
    </AriaToast>
  );
}
