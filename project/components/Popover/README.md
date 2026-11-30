# Popover

The library's popover (`@pklnx/design-system/ui`, #92 part 3) on React Aria `Popover` with a React Aria `Dialog` inside: a floating card next to its trigger for a short explanation, a detail or a few actions.

- Open it with `DialogTrigger`: its first child is the trigger (a `Button`), its second the `Popover`. `defaultOpen`, `isOpen` and `onOpenChange` on the trigger control it.
- `aria-label` (or `aria-labelledby`) is required: the content is a dialog and needs a name.
- `placement` (`bottom start` by default; `bottom`, `top end`, `end`, …) and `offset` (6px). React Aria flips it when there is no room.
- The content can be a function of `close`: `({ close }) => h(P.Button, { onPress: close }, 'OK')`.
- Look: `surface-raised` with radius-xl, `shadow-popover` and 6px padding; text `pklnx-text`. Taller content scrolls inside the card (`overscroll-behavior: contain`).
- Keyboard (React Aria): Enter or Space on the trigger opens it and moves the focus into it; Tab and Shift+Tab stay inside; Escape or a press outside closes it and the focus returns to the trigger.
- Not for a list of actions (that is `Menu`) or for a decision that blocks the view (that is `Dialog`).
- The preview opens the storage popover on load; the info button opens the second one.
