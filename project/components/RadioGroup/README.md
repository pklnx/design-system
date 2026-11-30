# RadioGroup

The library's radio group (`@pklnx/design-system/ui`, #92 part 4) on React Aria `RadioGroup`, with `Radio` (React Aria `RadioField` and `RadioButton`) per option: one choice out of a few, all visible.

- `label` names the group (else `aria-label`); `description` and `error` as in TextField, linked to the group. `value` and `onChange` (the radio's `value`) or `defaultValue`; `orientation` `vertical` (default) or `horizontal`; `isDisabled` on the group or on one `Radio`.
- `Radio`: a `value`, its label as children, an optional `description` under it.
- Keyboard (React Aria): Tab enters the group at the chosen option (else the first), the arrow keys move and choose, Space chooses the focused option; Tab leaves the group.
- Look (Q-P4): 20px circles, `field` with the 1.5px `control-border` boundary (3:1); the chosen one filled with the `accent` and an 8px dot in `on-accent`. Invalid: the boundaries in `danger`. The 2px `focus` ring lies outside the circle; the options stand 10px apart, so the ring never reaches the next circle. 44px rows on a touch screen.
- For two to five choices that should stay visible. Many choices: Select. Views of the same content: SegmentedControl.
- The ref reaches the root element (on `Radio` too).
