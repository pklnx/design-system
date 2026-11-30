# SearchField

The library's search field (`@pklnx/design-system/ui`, #92 part 4) on React Aria `SearchField`: the search icon, the input and a clear button in one box.

- Name it with `aria-label` („Nachrichten durchsuchen“) or a visible `label`. `placeholder` „Suchen“.
- `value` and `onChange` or `defaultValue`; `onSubmit` on Enter, `onClear` when Escape or the clear button empties it.
- Keyboard (React Aria): Escape clears the field and the focus stays in it. The clear button shows only while there is text and is not in the Tab order; its label is React Aria's („Suche zurücksetzen“, „Clear search“, localized), `clearLabel` overrides it.
- Look (Q-P4: every field has the 3:1 boundary, the search field too): the `fill` ground with the 1px `control-border` boundary, radius 10px, 36px high (44px on a touch screen); the icon, the placeholder and the clear button in `text-secondary`. The 2px `focus` ring lies outside the box while the input has the focus.
- `description` and `error` as in TextField; an error turns the boundary `danger`.
- The ref reaches the root element; `inputRef` reaches the input.
