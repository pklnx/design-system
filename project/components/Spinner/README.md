# Spinner

The library's spinner (`@pklnx/design-system/ui`, #4 part 6) on React Aria `ProgressBar` with `isIndeterminate`: a short wait of unknown length.

- Named „Wird geladen“ / „Loading“; `aria-label` or `aria-labelledby` name it after what loads („Nachrichten werden geladen“).
- `size`: `s` 16px, `m` 20px (default, the icon size), `l` 32px.
- Accessibility (React Aria): the role `progressbar` without a value. The drawing is hidden.
- Look (plan A5): a 2.5px ring in `fill` with an arc in the `accent` that turns once in 0.96s; under reduced motion it stands still.
- Next to a label („Nachrichten werden geladen …“) or in place of content that is coming. Progress that can be measured is a ProgressBar; a list or a card that loads is a Skeleton.
- The ref reaches the progress bar element.
