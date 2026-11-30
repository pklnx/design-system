pklnx.space is Patrick Klein's one-person business for infrastructure and cloud engineering. This is its design system. New work follows the **direction** below. The code, tokens and components that exist today are still built on IBM Carbon; that is the transitional base, described in "Carbon today (transitional)" further down.

## Direction

- **Look** (as on iCloud.com): calm surfaces instead of lines, large radii, soft shadows, large titles, one accent color for everything that can be tapped. Lists with icon, label and chevron; menus as floating cards; dialogs on desktop, sheets from the bottom on mobile.
- **Palette**: indigo, periwinkle, lavender, lilac and orchid (section "Color").
- **Foundation tokens**: every color, surface, radius, shadow, spacing, size and type style of the direction is a `pklnx-*` token (sections "Color", "Typography", "Shape and depth"); the Colors, Typography and Spacing pages list them first, with their values in both themes.
- **Type**: Inter for text and UI. IBM Plex Mono for the wordmark and for code.
- **Icons**: Lucide.
- **Light and dark** follow the system setting, with a switch.
- **Components**: our own React components on React Aria Components (behaviour and accessibility), styled by our own tokens. These exist (#4, parts 2 to 7): `Button`, `Card`, `SegmentedControl`, `AppearanceSwitch`, `Icon`, the overlays `Popover`, `Menu` (with `MenuTrigger`, `MenuItem`, `MenuSection`, `MenuSeparator`) and `Dialog` (with `DialogTrigger`; a bottom sheet on narrow screens), and the form controls `TextField` (also multiline), `SearchField`, `Select` (with `SelectItem`), `Checkbox`, `RadioGroup` (with `Radio`) and `Switch`, each field with a label, a description and an error, and a 3:1 boundary on every field and control; and the navigation `List` (with `ListSection`, `ListItem`; a message list with `variant="message"`), `Tabs` (with `TabList`, `Tab`, `TabPanel`), `NavigationSidebar` (with `NavigationSection`, `NavigationLink`; a drawer on narrow screens), `AccountSwitcher`, `Avatar` and `AppHeader`; and the feedback `TagGroup` (with `Tag`; removable or selectable), `Notification` (status by icon and word), `ToastRegion` (toasts from a queue of `createToastQueue`), `ProgressBar`, `Spinner` and `Skeleton` (with `SkeletonShape`); and the data `Table` (with `TableHeader`, `TableColumn`, `TableBody`, `TableRow`, `TableCell`; sortable, selectable), `DatePicker` (ISO date strings in and out, a calendar in the popover card) and `Tree` (with `TreeItem`; the folder tree); every preview of them is German (`I18nProvider` with `de-DE`).
- **Logo**: the wordmark **pklnx✦space** in IBM Plex Mono, with the star only as its dot. The pklnx mark is three stacked plates, flat at 2:1. Details in "Brand".
- Customer-facing copy is German, documentation and code are English (section "Voice and tone").

What is decided but not built yet says "planned" with its issue number. Until then, build with what exists (section "Carbon today") and follow the direction wherever you design something new.

## Brand

- The wordmark is **pklnx✦space**, set entirely in IBM Plex Mono SemiBold, with the star as the dot. Where no symbol fits, the wordmark stands alone.
- The star is **only the dot of the wordmark**, in the accent color of the palette. It is no symbol of its own: no star mark, no star icon, no star in patterns or product marks.
- The umbrella mark of pklnx is **three stacked plates**, flat proportion 2:1, indigo on light and periwinkle on dark. The lockup puts the plates in front of the wordmark. The owl is dropped.
- Products have their own marks (dokumentum: two sheets with a bookmark, indigo; pklnx: the plates, periwinkle). App icons follow Apple's iOS icons: one hue per tile, a large filled symbol, layered depth. Outside app icons the same symbols are flat and single-colored.
- The pklnx files in the **Logos** group (wordmark, mark, lockup, favicon, avatar, app icons) carry the stacked plates and the palette-colored dot. The files of dokumentum in `products/` carry its symbol: flat marks for light and dark grounds, a small variant below 48 px, lockups, a flat favicon tile, app icons (default, dark, tinted) and dokumentum's Icon Composer layers (`products/README.md`).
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
- One accent color for everything that can be tapped, `pklnx-accent`: indigo on light. On dark the accent role is periwinkle lifted just enough that a label in it holds 4.5:1 on every fill (maintainer decision on pklnx/design-system-legacy#92); periwinkle itself stays the palette color. In the Carbon tokens below, links on dark use a lighter step so they hold their contrast on every layer.
- Indigo is the color for actions and links, not for decoration. One primary button per view; one large indigo area at most once per page.
- Every text color holds 4.5:1 on its ground in both themes, focus, borders and icons 3:1. The build checks every token the palette sets and fails below these ratios.
- Status colors keep their usual meaning (green, yellow, red, blue), always with icon and word.
- The foundation (#4) names every color by its role, light and dark, with the prefix `pklnx-`:
  - Grounds: `pklnx-ground` (the page: lavender on light), `pklnx-surface` (cards, sidebar groups, the list column, dialogs, sheets), `pklnx-surface-raised` (menus, popovers, toasts, with `pklnx-shadow-popover`), `pklnx-fill` (search field, segmented track, secondary button), `pklnx-fill-hover`, `pklnx-fill-raised` (the selected segment), `pklnx-field` (text fields), `pklnx-header` (the translucent top bar, with `pklnx-blur-header`).
  - Text: `pklnx-text`, and `pklnx-text-secondary` for helper text, counts, dates, section headers and placeholders.
  - Accent: `pklnx-accent` for everything tappable, `pklnx-accent-hover` and `pklnx-accent-pressed`, `pklnx-on-accent` for labels on accent and danger fills, `pklnx-accent-subtle` for the selected message and table row, `pklnx-focus` for the focus ring.
  - Selection: `pklnx-selected` (lilac on light, indigo on dark) with `pklnx-on-selected` for everything in the row, the focus ring included.
  - Lines and states: `pklnx-control-border` (fields, checkboxes, radio buttons, the switch's off track; 3:1), `pklnx-separator` (decorative hairlines), `pklnx-highlight` (hover of rows and menu items), `pklnx-scrim` (behind dialogs).
  - Status: `pklnx-danger`, `pklnx-success`, `pklnx-warning`, always with icon and word; info uses the accent. Tags: `pklnx-tag` on `pklnx-tag-fill`.
  - `pklnx-star`: the wordmark's dot, as `star` below.
- The build checks every pair the components draw, in both themes (`FOUNDATION_PAIRS`): text 4.5:1; focus, boundaries, checked fills and indicators 3:1. Hover fills are pointer feedback and need no 3:1 of their own; their labels do. Disabled controls use `pklnx-opacity-disabled` and are exempt.
- New work uses the `pklnx-*` tokens. The Carbon tokens below stay for the Carbon components until #5.

Token facts today (Carbon tokens, transitional, see "Carbon today"):

- Every color token is a Carbon token with Carbon's name and value. Only the tokens that carry Blue in Carbon, step for step with their hover and active steps, are changed to the same step of a scale derived from the palette: lavender is step 10, lilac 20, periwinkle 40, indigo 60, the steps between and below follow Carbon Blue's lightness. Buttons are indigo (step 60) in both themes, links and interactive elements indigo in light. In dark, links are the lighter step 30 (hover and `link-secondary` step 20) and interactive elements periwinkle (step 40), so they hold their contrast on every layer. The changed tokens are the `changed` set in `theme/tokens.json`; by name: `button-primary`, `button-tertiary`, `notification-action-tertiary-inverse` (G100: the action button in an inverse notification is a tertiary button, so it follows the buttons), `interactive`, `focus` (White) and `focus-inverse` (G100), `border-interactive`, `icon-interactive`, `link-primary`, `link-secondary`, `link-inverse`, `highlight`, `background-brand`, the chat tokens `chat-avatar-user` and `chat-button`, and the hover and active steps of these. Besides them, `changed` holds the visited-link tokens, which are orchid (next bullet), and `star` (below). `notification-background-info` is a status color and stays Blue.
- Visited links (`link-visited`, `link-inverse-visited`) are orchid, as Carbon's own visited color is a second hue next to the link color. In White, `link-visited` is orchid darkened to 4.5:1 on selected rows; on dark grounds it is orchid lifted to the lightness of step 30.
- **`button-primary` at most once per view.** Indigo is the color for actions and links, not for decoration. One large indigo area (`background-brand`) at most once per page.
- `star` is the dot of the wordmark, the flat pklnx mark and the `$` in the prompt: indigo in light, periwinkle in dark (`logo` in `theme/brand.json`). Never a control.
- Surfaces: `background` for the page, `layer-01` for tiles, `layer-02` for elements on them. Text `text-primary`, secondary text `text-secondary`, helper text `text-helper`.
- Status stays Carbon: `support-success` green, `support-warning` yellow, `support-error` red, `support-info` blue. Always with icon and word (component `StatusBadge`). `support-caution-undefined` is Purple in Carbon and too close to the brand's indigo and orchid: do not use it.
- Every text token holds 4.5:1 on its grounds in both themes, focus, borders and icons 3:1. The build checks every token the palette sets and fails below these ratios. The exceptions are Carbon's own: `text-disabled` on purpose, `text-placeholder` (a hint, never the label) below 4.5:1 on `field-01`, `support-warning` (yellow) on white only as an area or as an icon with a dark outline.

## Typography

- **Inter** for text and UI, **IBM Plex Mono** for the wordmark, code, host names, commands and numbers in tables. Inter ships in the package and here (`fonts/Inter-Latin.woff2`, `fonts/Inter-LatinExt.woff2`, variable weight 100 to 900, no italic; licence `fonts/Inter-OFL.txt`). Families: `pklnx-sans` (Inter) and `pklnx-mono` (IBM Plex Mono). The Carbon components still use IBM Plex Sans (see "Carbon today").
- Large titles, calm hierarchy. The type scale is the group `pklnx` (each style is a class of the same name): `pklnx-large-title` (page title), `pklnx-title-1` (large title on mobile), `pklnx-title-2` (message subject), `pklnx-title-3` (column title), `pklnx-headline` (dialog and sheet title), `pklnx-body-large` (lead text), `pklnx-body` (text), `pklnx-row` (sidebar and list rows; selected in weight 600), `pklnx-control` (fields, buttons, menu items; labels in 600), `pklnx-footnote` (helper text, message preview; section headers in 700), `pklnx-caption` (counts and dates, tabular figures), `pklnx-wordmark` and `pklnx-code` (IBM Plex Mono). Sizes, line heights and tracking are on the Typography page.
- The one style of our own: `prompt` (Plex Mono SemiBold 28px) for section headings as a shell prompt (`$ ls ./services`), used sparingly.
- German capitalization rules, otherwise sentence case. No all caps in labels, buttons or table headers.
- Body copy at most 68 characters wide, left aligned, never justified. Numbers in columns with `font-variant-numeric: tabular-nums`. In print body copy 10 pt, small print not below 7 pt.

## Shape and depth

- Large radii (cards about 16 to 20 px), soft shadows, a translucent header with blur, the selection as a rounded, lighter surface. Depth comes from surfaces, not from lines.
- Radii: `pklnx-radius-s` (segments, small controls), `pklnx-radius-m` (rows, search field), `pklnx-radius-l` (fields, message rows), `pklnx-radius-xl` (cards, menus, popovers), `pklnx-radius-2xl` (dialogs, the top of sheets), `pklnx-radius-full` (buttons, tags, avatars, the switch).
- Shadows: `pklnx-shadow-card` (none on dark), `pklnx-shadow-control` (the selected segment, the switch thumb), `pklnx-shadow-popover`, `pklnx-shadow-dialog`. The header's blur is `pklnx-blur-header`.
- Spacing `pklnx-space-2` to `pklnx-space-60` (the name is the px value); sizes `pklnx-size-control` (rows, buttons), `pklnx-size-control-l` (fields; every control on touch), `pklnx-size-icon`, `pklnx-size-icon-s`, `pklnx-size-avatar`, `pklnx-size-header`, `pklnx-size-sidebar`, `pklnx-size-list`, `pklnx-size-dialog`; the focus ring `pklnx-focus-width` with `pklnx-focus-offset`.
- Motion: short and calm (`--pklnx-duration-fast`, `--pklnx-duration-base`, `--pklnx-duration-sheet` with `--pklnx-ease`), off when the system asks for reduced motion.
- Today's Carbon components are square and flat, see "Carbon today".

## Voice and tone

- **Customer-facing copy is German**: website, letters, invoices, business card, email signature, and the text components show (status words, copy feedback, skip link). This documentation and everything on GitHub (code, docs, commits, PRs) is English.
- Direct, factual, short. First person on the website ("Ich betreibe …"), formal "Sie" towards clients.
- Buttons name the action as a verb: „Anfrage senden“, „Code kopieren“. Errors say what to do: „Bitte geben Sie die vollständige Adresse an, zum Beispiel info@firma.de.“
- The shell as a stylistic device, sparingly: section headings as a `Prompt` (`$ ls ./services`, `$ cat ./kontakt`), normal language everywhere else.
- Technical names exactly: host names, commands and paths in mono, spelled as they really are.
- No emoji, no exclamation marks, no marketing superlatives.

## Iconography

- **Lucide** is the icon set of the direction. Color `currentColor`, 16px next to text, 20px on their own. It ships with the library of #4: `Icon` draws one of its names (the list is in the `Icon` preview), apps import the named components (`SearchIcon`).
- The Carbon icons stay as `CarbonIcon` (see "Carbon today") until #5. Do not mix the two sets in one view.
- No emoji. No star as an icon.

## Carbon today (transitional)

**This section describes what is still Carbon. It is being replaced: the component library and tokens of #4 become the foundation, and #5 removes the Carbon themes. New work follows the direction above, not Carbon.** Carbon stays until #5 removes it.

- Everything that ships today is IBM Carbon v11 with the palette above in place of Blue as the interactive color: the themes, the tokens, the components and their previews. `theme/pklnx-carbon.css` and `theme/_index.scss` are the Carbon themes.
- Two Carbon themes: **G100 (dark)** is the default for web, social and screen. **White (paper)** is for print, invoices, letters and light pages. In code they are `cds--g100` and `cds--white`. The new direction follows the system setting instead.
- Components are Carbon components with pklnx defaults: `SiteHeader` (UI Shell Header), `CarbonButton`, `CarbonTextField` (Text Input, Text Area), `CodeBlock` (Code Snippet), `ServiceCard` (Tile), `StatusBadge` (Icon Indicator), `CarbonIcon` (Carbon Icons), plus the brand parts `Logo` and `Prompt`. `CarbonButton`, `CarbonTextField` and `CarbonIcon` were `Button`, `TextField` and `Icon` until #4 part 2 gave those names to the library (`TextField` is the library's text field since part 4). React 18, global `window.Pklnx`, styles in `components/bundle.css`. Other Carbon components can be taken from `@carbon/react`; they pick up the theme. #4 replaces these components.
- Stationery in the White theme: `Letterhead`, `Invoice`, `BusinessCard`, `EmailSignature`. Social: `SocialKit` with Open Graph image, avatar and banner. Placeholders are in square brackets.
- Type in the components is **IBM Plex Sans** (`font-sans`) with Carbon's productive type scale: `heading-05` page titles, `heading-04` sections, `heading-03` tiles, `body-02` body copy, `body-compact-01` UI text, `label-01`, `helper-text-01`, `legal-01`, `code-01`, `code-02`. The font files are in `fonts/`.
- Shape in the components is Carbon's: `radius-none` (square), `radius-icon` only for the favicon and app icon tile, `radius-full` only for the avatar and status dot. **No shadows**, except Carbon's own `shadow` for floating menus; depth from `layer` steps and 1px lines in `border-subtle`. Focus is a 2px `focus` inside. These are rules of the old look, valid for the current components only.
- Spacing is Carbon's `spacing-01` (2px) to `spacing-13` (160px); grid: Carbon 2x Grid (16 columns from 1056px, 8 down to 640px, 4 below), page margin `spacing-05`. Control heights from `size-*`; on the web buttons and fields are `size-lg` (48px), which is also the minimum touch target.
- Icons in the Carbon components are Carbon Icons (`@carbon/icons-react`) through `CarbonIcon`, 16px (`icon-size-01`) or 20px (`icon-size-02`). Do not add other sets to a component that uses `CarbonIcon`.
- Tile pattern of stacked plates in the **Patterns** group, 96px tile, two plate marks in `border-subtle-00` and one small one in `star`; only behind little content (banners, business card front, empty states), never behind body copy.
- In code: source github.com/pklnx/design-system. Load `theme/pklnx-carbon.css` after Carbon's CSS and set `cds--g100` or `cds--white` on `<html>`. For Sass there is `theme/_index.scss` with `$g100`, `$white` and the override mixins. In components use tokens (`var(--cds-…)`), never hard-coded values.
- Where this page and the sections above say nothing about a current component, Carbon's documentation describes it: carbondesignsystem.com.

## Licenses

- Carbon code, styles and icons: Apache-2.0 (IBM), its dependencies MIT and Apache-2.0. IBM Plex: SIL Open Font License 1.1, license text in `fonts/OFL.txt`. Full texts in `THIRD_PARTY_NOTICES.txt`. These notes stay as long as Carbon and Plex ship.
- The library of #4: React Aria Components (Adobe, Apache-2.0) and the Lucide icons (ISC; the icons derived from Feather MIT), both in `components/bundle.js`; Inter: SIL Open Font License 1.1, `fonts/Inter-OFL.txt`. Full texts in `THIRD_PARTY_NOTICES.txt`.
- Never use the IBM logo, never name a pklnx product "Carbon …", and never suggest that IBM endorses pklnx.space. "Based on Carbon" is fine.
- The brand assets listed in `BRAND-ASSETS.md` in the repository are all rights reserved: the pklnx name, wordmark, mark, pattern and social images, and dokumentum's marks, lockups, app icons, app icon layers and social image. The rest of the repo is under the PolyForm Strict License 1.0.0 (`LICENSE`, `NOTICE`).
