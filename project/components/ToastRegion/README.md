# ToastRegion

The library's toasts (`@pklnx/design-system/ui`, #4 part 6) on React Aria's toast API (`UNSTABLE_ToastRegion`, `UNSTABLE_Toast`, `UNSTABLE_ToastQueue`; React Aria calls it unstable, so the library wraps it in one file and the exact version holds it): short messages after an action, at the bottom right of the page.

- `createToastQueue({ maxVisibleToasts })` makes a queue (default 3 toasts at a time; the rest wait). `queue.add({ status, title, description, statusLabel }, { timeout, onClose })` shows a toast and returns its key; `queue.close(key)` closes it. Mount one `<ToastRegion queue={queue} />` near the root of the app.
- `status` as in Notification (`info`, `success`, `warning`, `danger`), drawn with its icon and word. With `timeout` (ms, 5000 or more) the toast closes by itself; the timer pauses while the pointer is over the toasts or the focus is in them. Without it the toast stays until it is closed.
- Accessibility (React Aria): the region is a landmark named „1 Benachrichtigung.“ / „1 notification.“; each toast is an `alertdialog` named by its status word and title and described by its description, and its content is an `alert`, so a screen reader reads it when it appears. Its close button is „Schließen“ / „Close“.
- Look (plan A5): bottom right, 16px from the edges, at most 380px wide (below 640px the full width less 16px on each side); the newest toast is the lowest. A toast is `surface-raised` with radius 16px and the popover shadow, padding 12px 14px; the icon and the word in the status colour, the title at weight 600, the description in `text`. It fades and rises in (200ms; none under reduced motion). The keyboard ring lies inside the toast.
- Keyboard (React Aria): F6 moves the focus to the toast region and back; while the region has the focus, every toast shows the keyboard ring inside it; Tab moves to a toast and its close button; Enter closes; the focus returns to where it was when the last toast closes.
- For confirmations and passing errors („Gesendet“, „Nicht gesendet“). A state that stays is a Notification.
- The ref reaches the region element while a toast is shown.
