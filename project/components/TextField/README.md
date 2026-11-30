# TextField

The library's text field (`@pklnx/design-system/ui`, #92 part 4) on React Aria `TextField` with `Input`, or with `TextArea` for `multiline`: a label, the field, a description and an error.

> On claude.ai, `Pklnx.TextField` is this component since part 4. Designs made before part 2 that used the Carbon text field use `Pklnx.CarbonTextField` (other props: `id`, `label`, `hint`, `error`); it goes with #94.

- `label` above the field (Inter 14px, weight 600). Without a visible label: `aria-label` or `aria-labelledby`. The placeholder is an example, never the label.
- `description`: help below the field in `text-secondary`; `error`: the error text in `danger`. Both are linked to the field (`aria-describedby`). A given `error` makes the field invalid: the boundary turns `danger`. `isInvalid` marks it invalid without a text, `isInvalid={false}` keeps it valid. With `isRequired` React Aria's form validation shows the browser's message in the same place after a submit.
- `value` and `onChange` (the text) or `defaultValue`; `type` (`text`, `email`, `password`, `tel`, `url`), `name`, `autoComplete`, `inputMode`, `minLength`, `maxLength`, `isDisabled`, `isReadOnly`.
- `multiline` draws a text area (`rows`, default 4) that the user can make taller.
- Look (Q-P4): `field` with the 1px `control-border` boundary (3:1 on the field and on the ground around it), radius 12px, 44px high, padding 12px 14px. The 2px `focus` ring lies outside the field while it has the focus. Disabled at 40 %. On a touch screen the text is 16px, so iOS does not zoom in.
- Error texts in German say what to do: „Bitte die vollständige Adresse angeben, zum Beispiel robert@pklnx.space.“
- The ref reaches the root element; `inputRef` reaches the input or the text area (to move the focus there).
