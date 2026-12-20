# LogoUsage

The usage rules of the pklnx logos and the product logos (dokumentum, archivum): variants on both grounds, clear space, minimum sizes, flat versus app icon, single-color use and the don'ts ([pklnx/design-system-legacy#91](https://github.com/pklnx/design-system-legacy/issues/91)). The preview draws every rule; the clear-space zones are computed from the logo's rendered height.

## Variants and grounds

- Wordmark (`pklnx✦space`, the star is the dot), mark (three plates) and lockup (plates in front of the wordmark), as the `Logo` component for the web and as SVG files (Logos group) for email, print and social.
- G100: wordmark text in `text-primary`, the dot and the plates in `star` (periwinkle). White: text in `text-primary`, dot and plates in `star` (indigo). The values are `logo` in `theme/brand.json`.
- Single color only when the print allows no second color: then the dot and the plates take the text color too (`-black` and `-white` files, `mono` in the component).

## Clear space

Keep this area free of other elements, text and the edge of the page, all around the logo:

- **Wordmark and lockup**: the height of the wordmark's dot, 42 of the wordmark's 94 units (0.42 em). That is 0.45 × the wordmark's height and 0.31 × the lockup's height.
- **Mark**: a quarter of its painted width, measured from the painted shapes, not from the SVG box. For the pklnx mark the box already holds part of it (4.8 units at the sides, 6.8 above and below, of 64). The product marks follow the same rule.

## Minimum sizes

| Logo | Minimum height |
| --- | --- |
| Wordmark | 16 px |
| Lockup | 24 px |
| Mark | 16 px painted (a 64-unit box of at least about 20.3 px) |

- **Mark: painted height.** The 16 px is the height of the painted plates, not of the 64-unit box. The plates paint 50.4 of the box's 64 units vertically (from y 6.8 to 57.2), so the box is 16 × 64 / 50.4 ≈ 20.3 px high at the minimum; as the `height` of the `Logo` component, use 20.32.
- **Wordmark and lockup: box height.** Their viewBox equals their painted extent, so the box height is the painted height: 16 px and 24 px.

- The flat product marks (dokumentum, archivum) are used from 48 px; below that use the small variant (`-mark-small-light.svg`, `-mark-small-dark.svg`), down to 16 px. The small variant is used at a box of 16 px or more, its pixel grid (32 units drawn for whole pixels at 16 px). As favicon use the flat tile (`-favicon.svg`, `-favicon-32.png`).
- The pklnx mark has no small variant; at its minimum it is the same three plates. As favicon use `pklnx-favicon.svg`.
- Below the minimum use the mark or a favicon instead of the wordmark or lockup.

## Flat or app icon

- The logo is the **flat** file, everywhere: in the page, in lockups, favicons and print. One color per file, no gradient, no shadow.
- The **app-icon look** (gradient tile, frosted back layer, soft shadow, thin rim) belongs to the app icons, the touch icons and the PWA icons only. Never use an app icon as a logo in a header, a document or a social image, and never draw the app-icon look around a flat mark.

## Products (dokumentum, archivum)

The products have their own flat marks (dokumentum: two sheets with text lines and a bookmark; archivum: an open tray with two letters filed in it). The preview shows dokumentum as the example. Details and files in `assets/Logos/products/README.md`.

- The `-light` files on White, the `-dark` files on G100: the mark in `logo.marks` of `theme/brand.json` (on light indigo for dokumentum and orchid for archivum, on dark the tile's top shade), the lockup's name in `logo.light.ink` or `logo.dark.ink`. Black and white single-color files exist as for pklnx.
- The names in the lockups are lowercase ("dokumentum", "archivum"), IBM Plex Mono SemiBold as paths. A product lockup has no dot: its clear space is a quarter of its mark's painted width, all around; its minimum height is 24 px as for the pklnx lockup.

## Don'ts

- Never stretch, rotate, outline or add shadows or gradients to a logo; gradients and shadows belong to the app icons only.
- Never recolor (except single color), replace the dot, or use the star anywhere but as the wordmark's dot.
- Never set the names in another font or with a capital letter in a product lockup.
- Never place a logo on a busy photo or pattern. If needed, place it on a `background` area.
