# Product logos

The marks, lockups and app icons of the pklnx products:

- **dokumentum** ([pklnx/design-system-legacy#91](https://github.com/pklnx/design-system-legacy/issues/91)): two sheets, the back one turned, text lines and a bookmark on the front one; indigo.
- **archivum** (#50): an open tray with two letters filed in it, the upper one with a flap; orchid.

Each symbol exists twice: **flat** (one colour, no gradient or shadow) for marks, lockups, favicons and print, and as an **app icon** after Apple's iOS icons (one hue per tile, a frosted back layer, a lit front layer, a soft shadow, a thin rim) for the app icons, touch and PWA icons only. Below 48 px the page uses the **small variant**, a simplified symbol on a 32-unit grid.

All files are generated, none is hand-made: the SVGs by `scripts/build_product_logos.py` (shapes and renderers in `scripts/logo_icons.py`), the PNGs by `scripts/render_pngs.mjs`. Do not edit them by hand. The colours come from `theme/brand.json`: `logo.marks` (the flat marks on light and dark grounds), `logo.tiles` (the app-icon tiles) and `logo.modes` (default, dark, tinted). The names in the lockups are IBM Plex Mono SemiBold, converted to paths, so the files need no fonts.

## Files

`P` is `dokumentum` or `archivum`.

| File | Content and use |
| --- | --- |
| `P-mark-light.svg`, `P-mark-dark.svg` | The flat mark, 100-unit grid, transparent: in `logo.marks.P.light` on light grounds (indigo for dokumentum, orchid for archivum), in `logo.marks.P.dark` on dark grounds (the tile's top shade). In the page from 48 px up. |
| `P-mark-black.svg`, `P-mark-white.svg` | The flat mark in one colour, black or white, where the medium allows only one. |
| `P-mark-small-light.svg`, `P-mark-small-dark.svg` | The small variant, 32-unit grid, in the same colours; most coordinates are whole pixels at 16 px. In the page below 48 px (app header, docs nav). |
| `P-lockup-light.svg`, `P-lockup-dark.svg` | The flat mark in front of the name ("dokumentum" or "archivum", always lowercase), the name in `logo.light.ink` or `logo.dark.ink`. README header (`<picture>` with both files), docs. |
| `P-lockup-black.svg`, `P-lockup-white.svg` | The lockup in one colour. |
| `P-favicon.svg` | The flat favicon: a 32 × 32 tile with corners of 7 in the tile's bottom colour (`logo.tiles.P.bottom`), the small variant in white. Reads on light and dark tab bars. |
| `P-favicon-32.png` | 32 px from `P-favicon.svg`: `<link rel="icon" type="image/png" sizes="32x32">`. |
| `P-app-icon-default.svg` | The app icon on its rounded tile with the rim. The source of the PWA icons. |
| `P-app-icon-dark.svg`, `P-app-icon-tinted.svg` | The dark and tinted app icons, as SVG only: a web manifest cannot switch them, so they have no PNGs. For the docs and as the reference of dokumentum's appearances (archivum, a web app, uses them in its docs only). |
| `P-icon-192.png`, `P-icon-512.png` | PWA icons from `P-app-icon-default.svg`, `purpose: "any"` in `manifest.webmanifest`. |
| `P-apple-touch-icon.svg`, `P-apple-touch-icon.png` | The default look on a full-bleed square without rim, the glyph at its tile position; iOS rounds the corners itself. The PNG (180 px) is `<link rel="apple-touch-icon">`. |
| `P-icon-maskable.svg`, `P-icon-maskable-512.png` | The default look on a full-bleed 512 canvas without rim, the glyph centred at 3.9 px per unit inside the safe circle (radius 0.4 × size, shadow included), so any mask shape keeps it whole. The scale is fixed for all products (#19): a new product whose glyph, shadow included, does not fit at 3.9 fails the build or the tests instead of changing the existing icons. PWA icon with `purpose: "maskable"`. |
| `dokumentum-icon-layer-back.svg`, `dokumentum-icon-layer-front.svg`, `dokumentum-icon-layer-fold.svg`, `dokumentum-icon-layer-lines.svg`, `dokumentum-icon-layer-bookmark.svg` | The Icon Composer layers of dokumentum's app icon, see below. archivum is a web app and has none. |
| `manifest.json` | Generated: every PNG with its size, source SVG, source sha256 and PNG sha256. The tests use it to catch a stale PNG. |
| `README.md` | This file. |

The social images (`project/assets/Social/P-social.svg` and `.png`, 1280 × 640) show the dark lockup; they are the repository's social preview and Open Graph image.

**In the package** (#50): twelve archivum files ship in `@pklnx/design-system` as `./brand/archivum/*` (the name without `archivum-`): the favicon (SVG and 32 px PNG), the touch icon PNG, the PWA icons (192, 512, maskable 512), the flat marks and small variants (light and dark) and the lockups (light and dark). They stay brand assets; their terms are in `BRAND-ASSETS.md`, which ships with them. The other files are not in the package.

## Icon Composer layers (pklnx/dokumentum#427)

For dokumentum only (a native app); archivum is a web app and has no layers. Five transparent 1024 × 1024 SVGs, copied byte-identical into dokumentum's `Dokumentum/AppIcon.icon/Assets/`. Each has a bare root (exactly `viewBox="0 0 1024 1024"`, `width="1024"` and `height="1024"`, no title), one group `<g transform="scale(10.24)">` that maps the 100-unit tile onto the canvas, so the glyph keeps its tile position, and one filled path. The fills carry no opacity: the opacities and the ground go into the app's `icon.json`, and Icon Composer renders the glass. The values are those of `logo.tiles.dokumentum` and `logo.modes` in `theme/brand.json`; indigo is the palette colour (`logo.tiles.dokumentum.bottom`).

| layer (bottom → top) | shape | fill in the SVG | opacity in icon.json | dark | tinted |
| --- | --- | --- | --- | --- | --- |
| `dokumentum-icon-layer-back.svg` | back sheet, turned by 9° | `#ffffff` | .55 | `#7d80dc` at .533 | `#ffffff` at .35 |
| `dokumentum-icon-layer-front.svg` | front sheet | `#ffffff` | 1 | `#7d80dc` → indigo | `#f2f2f7` → `#b9b9c2` |
| `dokumentum-icon-layer-fold.svg` | fold | indigo | .2 | `#ffffff` at .2 | `#1a1a1c` at .2 |
| `dokumentum-icon-layer-lines.svg` | four text lines | indigo | .32 | `#ffffff` at .32 | `#1a1a1c` at .32 |
| `dokumentum-icon-layer-bookmark.svg` | bookmark | indigo | 1 | `#ffffff` | `#1a1a1c` |

- **Ground** (the `fill` of `icon.json`): a linear gradient from top to bottom, `#7d80dc` → indigo; dark `#2a2a2e` → `#0f0f11`, tinted `#3a3a3e` → `#1a1a1c`.
- **Dark and tinted** are the appearance overrides of `P-app-icon-dark.svg` and `P-app-icon-tinted.svg`, for `icon.json`'s appearance-specific fills where dokumentum sets them; an arrow is a gradient from top to bottom.
- **Order**: the layers' paths, read from the bottom layer up, are the parts of the app glyph in its drawing order (`GLYPH_PARTS` in `scripts/logo_icons.py`). The app's display name stays "Dokumentum".

## Rules

The full usage rules are in the `LogoUsage` card (`project/components/LogoUsage/`); for the product logos:

- **Flat or app icon**: the app-icon look (gradient tile, frosted back layer, shadow, rim) only in the app icons, the touch and the PWA icons; everywhere else the flat files. Never use an app icon as a logo in a header, a document or a social image.
- **Light and dark**: the `-light` files on light grounds, the `-dark` files on dark grounds; single colour (`-black`, `-white`) only where one colour is all the medium allows.
- **Clear space**: around a mark a quarter of its painted width, measured from the painted shapes; around a lockup the same, measured from the mark's painted width.
- **Minimum sizes**: the small variant of the mark is used at a box of 16 px or more (16 px is its pixel grid), lockup 24 px high. The pklnx mark is different: its minimum is 16 px painted height, a box of about 20.3 px (`LogoUsage`, "Minimum sizes"). The flat mark from 48 px, the small variant below that; the favicon is always the flat tile.
- **Don'ts**: never stretch, rotate, recolour (except single colour), outline or shadow the flat marks, never set the names in another font or with a capital letter in the lockup, never place them on busy photos.

Brand assets, all rights reserved: see the repository's `BRAND-ASSETS.md`.
