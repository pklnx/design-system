pklnx.space is Patrick Klein's one-person business for infrastructure and cloud engineering. This is its design system. It is IBM Carbon v11 with an indigo palette as the interactive color, two Carbon themes, IBM Plex and Carbon's icons; the wordmark pklnx✦space sets the brand.

## Principles

- **System**: IBM Carbon v11, unchanged except for the palette: the themes, the tokens, the components and their previews. `theme/pklnx-carbon.css` and `theme/_index.scss` are the Carbon themes.
- **Palette**: indigo, periwinkle, lavender, lilac and orchid in place of Carbon's Blue (section "Color").
- **Themes**: **G100 (dark)** is the default for web, social and screen. **White (paper)** is for print, invoices, letters and light pages. In code they are `cds--g100` and `cds--white`.
- **Type**: IBM Plex Sans with Carbon's productive type scale, IBM Plex Mono for the wordmark and code (section "Typography").
- **Icons**: Carbon icons (section "Iconography").
- **Logo**: the wordmark **pklnx✦space** in IBM Plex Mono, with the star only as its dot. The pklnx mark is three stacked plates, flat at 2:1. Details in "Brand".
- Customer-facing copy is German, documentation and code are English (section "Voice and tone").

## Brand

- The wordmark is **pklnx✦space**, set entirely in IBM Plex Mono SemiBold, with the star as the dot. Where no symbol fits, the wordmark stands alone.
- The star is **only the dot of the wordmark**, in the accent color of the palette. It is no symbol of its own: no star mark, no star icon, no star in patterns or product marks.
- The umbrella mark of pklnx is **three stacked plates**, flat proportion 2:1, indigo on light and periwinkle on dark. The lockup puts the plates in front of the wordmark. The owl is dropped.
- Products have their own marks (dokumentum: two sheets with a bookmark, indigo; pklnx: the plates, periwinkle). App icons follow Apple's iOS icons: one hue per tile, a large filled symbol, layered depth. Outside app icons the same symbols are flat and single-colored.
- The pklnx files in the **Logos** group (wordmark, mark, lockup, favicon, avatar, app icons) carry the stacked plates and the palette-colored dot. The files of the products dokumentum and archivum in `products/` carry each product's symbol: flat marks for light and dark grounds, a small variant below 48 px, lockups, a flat favicon tile, app icons (default, dark, tinted), and for dokumentum its Icon Composer layers (`products/README.md`).
- Always write the name in lowercase: `pklnx.space`, in running text also just `pklnx`. Never "PKLNX" or "Pklnx".
- The name is a coined brand. Personal names appear only in sender lines, signatures and on the business card, and are swapped there.
- On the web use the `Logo` component, for files the SVGs in the **Logos** group. Clear space, minimum sizes and don'ts: card `LogoUsage`.


## Color

- The palette lives in `theme/brand.json`; the hex values are in `tokens.json`.
  - **indigo**: primary on light: links, primary buttons, focus.
  - **periwinkle**: interactive color on dark: checkboxes, tabs, active borders.
  - **lavender**: light background tint.
  - **lilac**: selection and highlight on light.
  - **orchid**: second accent: visited links, tags. Not for text on dark.
- Status colors keep their usual meaning (green, yellow, red, blue), always with icon and word.

- Every color token is a Carbon token with Carbon's name and value. Only the tokens that carry Blue in Carbon, step for step with their hover and active steps, are changed to the same step of a scale derived from the palette: lavender is step 10, lilac 20, periwinkle 40, indigo 60, the steps between and below follow Carbon Blue's lightness. Buttons are indigo (step 60) in both themes, links and interactive elements indigo in light. In dark, links are the lighter step 30 (hover and `link-secondary` step 20) and interactive elements periwinkle (step 40), so they hold their contrast on every layer. The changed tokens are the `changed` set in `theme/tokens.json`; by name: `button-primary`, `button-tertiary`, `notification-action-tertiary-inverse` (G100: the action button in an inverse notification is a tertiary button, so it follows the buttons), `interactive`, `focus` (White) and `focus-inverse` (G100), `border-interactive`, `icon-interactive`, `link-primary`, `link-secondary`, `link-inverse`, `highlight`, `background-brand`, the chat tokens `chat-avatar-user` and `chat-button`, and the hover and active steps of these. Besides them, `changed` holds the visited-link tokens, which are orchid (next bullet), and `star` (below). `notification-background-info` is a status color and stays Blue.
- Visited links (`link-visited`, `link-inverse-visited`) are orchid, as Carbon's own visited color is a second hue next to the link color. In White, `link-visited` is orchid darkened to 4.5:1 on selected rows; on dark grounds it is orchid lifted to the lightness of step 30.
- **`button-primary` at most once per view.** Indigo is the color for actions and links, not for decoration. One large indigo area (`background-brand`) at most once per page.
- `star` is the dot of the wordmark, the flat pklnx mark and the `$` in the prompt: indigo in light, periwinkle in dark (`logo` in `theme/brand.json`). Never a control.
- Surfaces: `background` for the page, `layer-01` for tiles, `layer-02` for elements on them. Text `text-primary`, secondary text `text-secondary`, helper text `text-helper`.
- Status stays Carbon: `support-success` green, `support-warning` yellow, `support-error` red, `support-info` blue. Always with icon and word (component `StatusBadge`). `support-caution-undefined` is Purple in Carbon and too close to the brand's indigo and orchid: do not use it.
- Every text token holds 4.5:1 on its grounds in both themes, focus, borders and icons 3:1. The build checks every token the palette sets and fails below these ratios. The exceptions are Carbon's own: `text-disabled` on purpose, `text-placeholder` (a hint, never the label) below 4.5:1 on `field-01`, `support-warning` (yellow) on white only as an area or as an icon with a dark outline.


## Typography

- Type is **IBM Plex Sans** (`font-sans`) with Carbon's productive type scale: `heading-05` page titles, `heading-04` sections, `heading-03` tiles, `body-02` body copy, `body-compact-01` UI text, `label-01`, `helper-text-01`, `legal-01`, `code-01`, `code-02`. **IBM Plex Mono** for the wordmark, code, host names, commands and numbers in tables. The font files are in `fonts/`.
- The one style of our own: `prompt` (Plex Mono SemiBold 28px) for section headings as a shell prompt (`$ ls ./services`), used sparingly.
- German capitalization rules, otherwise sentence case. No all caps in labels, buttons or table headers.
- Body copy at most 68 characters wide, left aligned, never justified. Numbers in columns with `font-variant-numeric: tabular-nums`. In print body copy 10 pt, small print not below 7 pt.

## Shape and depth

- Shape is Carbon's: `radius-none` (square), `radius-icon` only for the favicon and app icon tile, `radius-full` only for the avatar and status dot.
- **No shadows**, except Carbon's own `shadow` for floating menus; depth from `layer` steps and 1px lines in `border-subtle`. Focus is a 2px `focus` inside.
- Spacing is Carbon's `spacing-01` (2px) to `spacing-13` (160px); grid: Carbon 2x Grid (16 columns from 1056px, 8 down to 640px, 4 below), page margin `spacing-05`. Control heights from `size-*`; on the web buttons and fields are `size-lg` (48px), which is also the minimum touch target.

## Voice and tone

- **Customer-facing copy is German**: website, letters, invoices, business card, email signature, and the text components show (status words, copy feedback, skip link). This documentation and everything on GitHub (code, docs, commits, PRs) is English.
- Direct, factual, short. First person on the website ("Ich betreibe …"), formal "Sie" towards clients.
- Buttons name the action as a verb: „Anfrage senden“, „Code kopieren“. Errors say what to do: „Bitte geben Sie die vollständige Adresse an, zum Beispiel info@firma.de.“
- The shell as a stylistic device, sparingly: section headings as a `Prompt` (`$ ls ./services`, `$ cat ./kontakt`), normal language everywhere else.
- Technical names exactly: host names, commands and paths in mono, spelled as they really are.
- No emoji, no exclamation marks, no marketing superlatives.


## Iconography

- **Carbon icons** (`@carbon/icons-react`) through `Icon`, 16px (`icon-size-01`) or 20px (`icon-size-02`), color `currentColor`. Do not add other sets.
- No emoji. No star as an icon.

## Components

- Components are Carbon components with pklnx defaults: `SiteHeader` (UI Shell Header), `Button`, `TextField` (Text Input, Text Area), `CodeBlock` (Code Snippet), `ServiceCard` (Tile), `StatusBadge` (Icon Indicator), `Icon` (Carbon Icons), plus the brand parts `Logo` and `Prompt`. React 18, global `window.Pklnx`, styles in `components/bundle.css`. Other Carbon components can be taken from `@carbon/react`; they pick up the theme.
- Stationery in the White theme: `Letterhead`, `Invoice`, `BusinessCard`, `EmailSignature`. Social: `SocialKit` with Open Graph image, avatar and banner. Placeholders are in square brackets.
- Tile pattern of stacked plates in the **Patterns** group, 96px tile, two plate marks in `border-subtle-00` and one small one in `star`; only behind little content (banners, business card front, empty states), never behind body copy.
- In code: source github.com/pklnx/design-system. Load `theme/pklnx-carbon.css` after Carbon's CSS and set `cds--g100` or `cds--white` on `<html>`. For Sass there is `theme/_index.scss` with `$g100`, `$white` and the override mixins. In components use tokens (`var(--cds-…)`), never hard-coded values. Documentation sites on VitePress import `theme/vitepress.css` after `vitepress/theme-without-fonts`.
- Where this page says nothing about a component, Carbon's documentation describes it: carbondesignsystem.com.

## Licenses

- Carbon code, styles and icons: Apache-2.0 (IBM), its dependencies MIT and Apache-2.0. IBM Plex: SIL Open Font License 1.1, license text in `fonts/OFL.txt`. Full texts in `THIRD_PARTY_NOTICES.txt`. These notes stay as long as Carbon and Plex ship.
- Never use the IBM logo, never name a pklnx product "Carbon …", and never suggest that IBM endorses pklnx.space. "Based on Carbon" is fine.
- The brand assets listed in `BRAND-ASSETS.md` in the repository are all rights reserved: the pklnx name, wordmark, mark, pattern and social images, dokumentum's marks, lockups, app icons, app icon layers and social image, and archivum's marks, lockups, app icons and social image. The rest of the repo is under the PolyForm Strict License 1.0.0 (`LICENSE`, `NOTICE`).
- The package `@pklnx/design-system` contains twelve archivum files (marks, lockups and app icons; `./brand/archivum/*`) and `BRAND-ASSETS.md`. Unchanged, they may be used as archivum's marks in its web interface, documentation and container image, as distributed by pklnx.space or built unchanged from archivum's published source; any other use, and any change, needs permission (`BRAND-ASSETS.md`, "In the package").
