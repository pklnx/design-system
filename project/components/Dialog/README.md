# Dialog

The library's modal dialog (`@pklnx/design-system/ui`, #92 part 3) on React Aria `ModalOverlay`, `Modal` and `Dialog`; as a bottom sheet on React Aria `SheetOverlay` (`position="bottom"`), `Sheet` and `SheetContent`. For a decision or a short form that blocks the view.

- `title` (required; the heading that names the dialog, `pklnx-headline`), the body as children, `actions` (buttons, right-aligned, 12px apart; the primary one last). Body and `actions` can be functions of `close`: `function (o) { return h(P.Button, { onPress: o.close }, 'Abbrechen'); }`.
- The close button (×, plain) is built in: „Schließen“ under a German locale, „Close“ otherwise; `closeLabel` overrides it, `hideCloseButton` removes it (then an action must close).
- `presentation`: `auto` (default) draws a centred dialog (520px, 110px from the top, radius-2xl, `shadow-dialog`) above 640px and a bottom sheet (full width, up to 46px below the top edge, radius 20px 20px 0 0, swipe down to close) below it; `dialog` and `sheet` force one. `auto` decides when the dialog opens, from the width at that moment, and keeps that presentation until the dialog closes, also when the window is resized or the phone is rotated (switching would rebuild the dialog and lose what was typed and the focus); the next opening decides again.
- Open it with `DialogTrigger` (its first child is the trigger `Button`), or control it with `isOpen`, `defaultOpen` and `onOpenChange` on the `Dialog`.
- Dismissing, by presentation (`auto` follows the one it draws):
  - Centred dialog: Escape closes it unless `isKeyboardDismissDisabled`. With `isDismissable` a press on the scrim closes it too, also when `isKeyboardDismissDisabled` is set.
  - Sheet: Escape closes it unless `isKeyboardDismissDisabled`. With `isDismissable` a press on the scrim closes it, but not when `isKeyboardDismissDisabled` is set: React Aria's sheet has one switch for both (`preventDismissal`). Swiping down closes it, also without `isDismissable`, unless `isKeyboardDismissDisabled`.
  - So a dialog that must stay open until an action closes it sets `isKeyboardDismissDisabled` and leaves `isDismissable` off; it then behaves the same in both presentations.
  - Only `Dialog` declares `isKeyboardDismissDisabled`: Escape always closes a `Popover` or a `Menu`, and so does a press outside (except on a `Popover` with `isNonModal`).
- `role="alertdialog"` for a destructive confirmation („Konto entfernen?“ with a danger action). Give its message an `id` and the `Dialog` `aria-describedby` with that id, so a screen reader reads the message with the title: `h(P.Dialog, { title: 'Konto entfernen?', role: 'alertdialog', 'aria-describedby': 'konto-text', … }, h('p', { id: 'konto-text' }, …))`.
- Behind it the scrim (`pklnx-scrim`). The body scrolls inside the dialog (`overscroll-behavior: contain`); an app sets the same rule on scroll areas of its own inside a dialog.
- Keyboard (React Aria): the focus moves into the dialog on open; Tab and Shift+Tab stay inside; Escape closes it and the focus returns to the trigger.
- The preview opens the rename dialog on load; „Als Sheet“ and „Konto entfernen“ open on a press.
