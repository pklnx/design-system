# Card

A surface of the library (`@pklnx/design-system/ui`, #92): `pklnx-surface` on the `pklnx-ground`, radius `pklnx-radius-xl` (16px), `pklnx-shadow-card` (a soft shadow on light, none on dark), padding 16px.

- For groups of settings, account and storage panels, the parts of a page. Not for lists of rows (the List of #92 part 5 brings its own rows).
- `as` is `div` (default), `section`, `article` or `aside`. A `section` with `aria-label` or `aria-labelledby` becomes a landmark region: give it the visible title's id.
- Text on a card is `pklnx-text`, secondary text `pklnx-text-secondary`; both hold 4.5:1 on the surface. Buttons on a card keep their variants.
- No card inside a card. No border: the shadow and the ground set it apart.
