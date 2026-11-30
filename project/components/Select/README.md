# Select

The library's select (`@pklnx/design-system/ui`, #4 part 4) on React Aria `Select`: a field that opens a list of options in the popover card of part 3.

- `SelectItem` per option, with an `id` and its label; a label that is not plain text needs `textValue` (the field shows it, typeahead reads it). `isDisabled` per option, or `disabledKeys` on the Select.
- `value` and `onChange` (the option's `id`, or `null`) or `defaultValue`; `placeholder` while nothing is chosen (default React Aria's „Element wählen“). `label` above the field, else `aria-label`; `description` and `error` as in TextField.
- Keyboard (React Aria): Enter, Space, ArrowDown or ArrowUp on the field open the list; typing letters on the closed field chooses the next option that starts with them, in the open list it moves there; the arrow keys move, Home and End jump, Enter or Space chooses and closes, Escape closes; the focus returns to the field. Tab and Shift+Tab do not leave the open list: the focus stays on the option and the list stays open (React Aria's modal popover, as in Menu), so Escape, a choice or a press outside closes it.
- Invalid (`error`, or `isInvalid`): React Aria puts no `aria-invalid` on the trigger button (nor anywhere else in the select). The error text is announced through the trigger's `aria-describedby`, after the description; the field's boundary turns `danger`, and the error text below it is `danger` too.
- Look: the field as TextField (`field`, the 1px `control-border` boundary, radius 12px, 44px), the chosen text in `text`, the placeholder and the chevron in `text-secondary`. The list lies in the popover card (`surface-raised`, radius 16px, shadow-popover), at least as wide as the field; options as menu items (9px 10px, radius 10px). The chosen option carries a check mark (`accent`) in front, its cue besides the colour. The option under the pointer or the keyboard lies on `highlight`; keyboard focus adds the 2px ring inside the option.
- The open list is a modal overlay: on iPhone and iPad React Aria's scroll-lock style is blocked under `style-src 'self'` (plan A8, Q-P7); the card keeps its own scroll from reaching the page.
- For one choice out of many (folders, accounts). For two to five choices that should stay visible: RadioGroup or SegmentedControl.
- The ref reaches the root element; a ref on `SelectItem` reaches the option.
