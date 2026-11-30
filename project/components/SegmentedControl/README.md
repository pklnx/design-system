# SegmentedControl

One choice out of two to five, always one selected (`@pklnx/design-system/ui`, #4), on React Aria `ToggleButtonGroup` with single selection. A radio group for assistive technology.

- `items`: `{ id, label }`, or `{ id, icon, 'aria-label' }` for an icon alone; `isDisabled` per item. `value` and `onChange` (controlled) or `defaultValue` (else the first item). `onChange` gets the new `id`, only when it changes.
- The group needs a name: `aria-label` („Ansicht“), or `aria-labelledby` with the id of a visible label.
- Keyboard: Tab to the control, arrow keys move between the segments, Space or Enter selects.
- Look (plan of pklnx/design-system-legacy#92, Q-P4): the `fill` track, the selected segment as the raised white pill (`fill-raised`) with weight 600 and `shadow-control`, so the selection does not rest on colour alone. An unselected segment hovers on `fill-hover`. Labels in `pklnx-text`, 13px (`pklnx-footnote`). The track has 3px padding, and the segments sit 4px apart: the reach of the 2px focus ring at its 2px offset, so the ring lies on the track and never on a neighbouring segment.
- `size="m"` (36px, default) or `size="l"` (44px); on a touch screen 44px.
- For views and filters of the same content. Not for navigation between pages (Tabs, #4 part 5) and not for settings that apply at once and need a confirmation.
