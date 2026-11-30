# CarbonTextField

Carbon Text Input (or Text Area with `multiline`) with the label above the field, helper text and error message.

> Transitional: renamed from `TextField` on window.Pklnx by #92 (part 2); since part 4 (#108) `Pklnx.TextField` is the library's text field, with other props (`label`, `description`, `error`; `TextField` README). It goes with #94.

- Field height `size-lg` (48px), 14px type inside. Area `field-01` on `background`, `field-02` on `layer-01`.
- Label in `label-01`, sentence case. Placeholder only as an example, never instead of the label.
- Error messages in `text-error`, German, say what to do: „Bitte geben Sie die vollständige Adresse an, zum Beispiel info@firma.de.“
- The consumer provides a unique `id` and `label`; `hint`, `error`, `placeholder`, `value`/`onChange` and other props go to Carbon.
