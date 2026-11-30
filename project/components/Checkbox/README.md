# Checkbox

The library's checkbox (`@pklnx/design-system/ui`, #4 part 4) on React Aria `CheckboxField` and `CheckboxButton`: a box and its label.

- The label is the children; without one, `aria-label`. `isSelected` and `onChange` or `defaultSelected`; `isIndeterminate` for „some of them“ (a select-all box over a list): a dash instead of the check mark, read as „mixed“.
- `isIndeterminate` is controlled (React Aria): a press calls `onChange(true)` and checks the input, but the box stays mixed with the dash for as long as `isIndeterminate` is `true`. Clear it in `onChange` (set it to `false`, usually together with the selection of the items below); then the box shows the check mark.
- `description` below the label; `error` (in `danger`) marks it invalid; both are linked to the checkbox. `name` and `value` for forms.
- Keyboard: Space toggles it; a press on the box or the label too.
- Look (Q-P4): a 20px box, `field` with the 1.5px `control-border` boundary (3:1); checked or indeterminate filled with the `accent` and the mark in `on-accent`. Invalid: the boundary in `danger`, a checked box filled with `danger`. The 2px `focus` ring lies outside the box. Disabled at 40 %. 44px rows on a touch screen.
- For settings that are saved with a form, and for choosing several items. A setting that applies at once is a Switch.
- The ref reaches the root element.
