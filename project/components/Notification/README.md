# Notification

The library's inline notification (`@pklnx/design-system/ui`, #4 part 6): a message in the page with its status, an optional action and an optional close button.

- `status`: `info` (default), `success`, `warning` or `danger`. Each shows its icon and its word („Hinweis“, „Erfolg“, „Warnung“, „Fehler“ / „Info“, „Success“, „Warning“, „Error“), so the status never rests on colour alone; `statusLabel` overrides the word.
- A live region: `role="status"` (polite) for info and success, `role="alert"` (assertive) for warning and danger. Appearing is announced reliably for `role="alert"` (warning, danger); many screen readers do not read a `status` region that is inserted together with its text. For info and success, render the notification where it stays and change its text (a change is read), or use a toast (`ToastRegion`) for a passing message.
- `action`: a Button after the message („Aufräumen“). `onClose` adds a close button („Schließen“ / „Close“; `closeLabel` overrides it); removing the notification is the app's job.
- Look (plan A5): `surface` with a 1px `separator` hairline, radius 12px, padding 12px 14px, Inter 14px; the icon and the word (weight 600) in the status colour (`accent` for info, `success`, `warning`, `danger`), the message in `text`.
- Keyboard: Tab reaches the action and the close button; Enter or Space presses them.
- For a state of a page (a failed sync, a full mailbox). A confirmation after an action is a toast; a question that needs an answer is a Dialog.
- The ref reaches the notification element.
