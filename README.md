# pklnx design system

The design system of [pklnx.space](https://pklnx.space): **IBM Carbon v11 with an indigo palette as the interactive color** and the wordmark pklnx★space set in IBM Plex Mono.

This repo is the source of truth for two things:

1. **The Carbon theme for code** (`theme/`), usable in any Carbon application, and **the foundation tokens and fonts** and **the component library** of the new direction ([#4](https://github.com/pklnx/design-system/issues/4); see [Foundation](#foundation) and [Component library](#component-library)).
2. **The design system on claude.ai** (`project/`), the browsable reference with tokens, component previews and assets.

## Colors

Carbon unchanged, with one brand decision: Carbon's interactive Blue is replaced by a scale derived from five colors (maintainer decision, [pklnx/design-system-legacy#90](https://github.com/pklnx/design-system-legacy/issues/90)), kept in `theme/brand.json` (`palette`):

| Color | Value | Role |
| --- | --- | --- |
| indigo | `#484aaa` | Primary on light: links, primary buttons, focus. Step 60 |
| periwinkle | `#9791f1` | Interactive color on dark: checkboxes, tabs, active borders. Step 40 |
| lavender | `#f7ebf9` | Light background tint. Step 10 |
| lilac | `#ddc2f2` | Selection and highlight on light. Step 20 |
| orchid | `#9847b4` | Second accent (visited links, tags); in this release only visited links. Not for text on dark |

- **Scale.** `scripts/build.mjs` replaces every Carbon color equal to `blueNN` or `blueNNHover` by step NN of the scale or its hover; status, syntax, AI, tag and data colors keep Carbon's values, and `notification-background-info` stays Blue. `deriveScale` in `scripts/palette.mjs` derives the scale in OKLCH: lavender, lilac, periwinkle and indigo are steps 10, 20, 40 and 60 unchanged; 30 and 50 take the lightness at the position Carbon Blue's step has between its neighbours, with chroma and hue halfway between the neighbouring anchors; 70 to 100 keep the hue of 60, with the lightness by Carbon Blue's ratio to step 60 and the chroma in proportion; a hover is its step with the lightness moved by the ratio of Carbon Blue's hover to its step (darker for 10 to 60, lighter for 70 to 100, as in Carbon). A value outside sRGB loses chroma until it fits. Result: 10 `#f7ebf9`, 20 `#ddc2f2`, 30 `#bfa9f3`, 40 `#9791f1`, 50 `#6e6dce`, 60 `#484aaa`, 70 `#353681`, 80 `#24265e`, 90 `#161740`, 100 `#0b0b27`.
- **Role overrides** (`roles`). Some tokens would land on a step too weak for their ground and take an explicit step: in G100 `link-primary` and `chat-button` step 30, `link-primary-hover` and `link-secondary` step 20 (periwinkle reaches only 4.20:1 on `layer-02`), `interactive`, `border-interactive` and `chat-avatar-user` periwinkle (step 50 is below 3:1 on `layer-02`); in White `link-inverse` step 30 and `link-inverse-hover` step 20 on `background-inverse`.
- **Visited links** are orchid. In White, `link-visited` is orchid darkened in OKLCH to the highest lightness (in steps of 0.001) that reaches 4.5:1 on selected and hovered rows (`#913fac`); on dark grounds (`link-visited` in G100, `link-inverse-visited` in White) it is orchid lifted to the lightness of step 30 (`#e292ff`); `link-inverse-visited` in G100 is orchid.
- **Contrast.** The build checks the pairs of `CONTRAST_PAIRS` (`scripts/palette.mjs`): every token the palette sets against the grounds it is drawn on, 4.5:1 for text and 3:1 for controls, in both themes, with rgba colors laid over their ground. The result is `theme/contrast-report.json`. A failing pair with a token the brand set fails the build; failing pairs of untouched Carbon values are reported and noted in `project/tokens.json`. There are four, all Carbon's: `support-warning` on `background` and `layer-01` in White, and `text-placeholder` on `field-01` in both themes.
- **Logo colours** (`logo` in `theme/brand.json`, pklnx/design-system-legacy#91). The star, the dot of the wordmark and the colour of the flat pklnx mark, is the palette's accent: indigo in White, periwinkle in G100 (the `star` token, `--pklnx-star`, `$star-white` and `$star-g100`). A palette colour is written there as its key, never as its hex; the flat product marks' colours (`marks`: orchid and indigo on light, the tile's top shade on dark), the app-icon tiles and modes (`tiles`, `modes`) and the cover's blocks (`cover`) hold the shades that are not palette colours, each written once. `scripts/logo_icons.py` (`colour()`) and `scripts/palette.mjs` (`logoColour()`) resolve them.
- **Accent role in the foundation** (#4). The foundation's accent (`pklnx-accent`, see [Foundation](#foundation)) is indigo on light. On dark it is not periwinkle itself but periwinkle fitted (lifted in OKLCH lightness, hue and chroma kept) until a label in it holds 4.5:1 on every ground it is drawn on, fills included: `#9e99f9` instead of `#9791f1` (maintainer decision on pklnx/design-system-legacy#92, 2026-11-24). The palette stays as it is: periwinkle is still step 40, the Carbon roles above and the logo star.
- **Not changed here.** The Carbon backgrounds stay White and G100; the tinted surfaces of the new direction are the foundation's (see [Foundation](#foundation)). In G100 the indigo primary button is quieter than Purple was (2.44:1 against `background`; the white label holds 7.41:1).

## Foundation

The tokens and fonts of the new direction ([#4](https://github.com/pklnx/design-system/issues/4), part 1): the iCloud look in light and dark, from one source, next to the palette. The components on React Aria use them (see [Component library](#component-library)). Carbon stays unchanged next to them until #5.

- **Source**: `theme/foundation.json`, edited by hand. It never holds a palette hex: palette colours are named by key (`lavender`), by scale step (`step:60`, `hover:40`) or as the logo star; greys, shadows, radii, spacing, sizes, type and motion are its own values. `scripts/foundation.mjs` resolves it (`resolveFoundation`); `scripts/build.mjs` writes `theme/pklnx.css`, `theme/pklnx-fonts.css`, `theme/pklnx-tokens.json` and the `pklnx-*` entries of `project/tokens.json` and `project/tokens.css` from it. The usage notes are in `scripts/token-notes.mjs`.
- **Names**: every token has the prefix `pklnx-` (`--pklnx-ground`, `--pklnx-accent`, `--pklnx-radius-xl`, `.pklnx-body`), so nothing collides with Carbon's names, in the package and on claude.ai.
- **Colours**: grounds (`ground`, `surface`, `surface-raised`, `fill`, `fill-hover`, `fill-raised`, `field`, `header`), text (`text`, `text-secondary`), the accent (`accent`, `accent-hover`, `accent-pressed`, `on-accent`, `accent-subtle`, `focus`), the selection (`selected`, `on-selected`), lines and states (`control-border`, `separator`, `highlight`, `scrim`), status (`danger`, `success`, `warning`), tags (`tag`, `tag-fill`) and the `star`. The light ground is lavender with white surfaces; the selection is lilac on light and indigo on dark (maintainer decisions on pklnx/design-system-legacy#92).
- **The fit rule**: a colour written `{"fit": …}` (`accent`, `text-secondary`, `control-border`, `danger`, `success`, `warning`) is moved away from its grounds in OKLCH lightness steps of 0.001, hue and chroma kept (darker on light, lighter on dark), until it reaches its ratio on every ground of its own row of `FOUNDATION_PAIRS`; a colour that already holds keeps its value. `fitLightness` in `scripts/palette.mjs` is the same loop that derives the visited links.
- **Contrast**: `FOUNDATION_PAIRS` (`scripts/foundation.mjs`) lists every pair the planned components draw: text 4.5:1; focus, boundaries, checked fills and indicators 3:1; translucent grounds (`highlight@surface`) laid over their ground. 150 checks in both themes; a failing pair fails the build, before anything is written. `separator` and `scrim` are exempt (decorative), as are shadows, disabled controls (`pklnx-opacity-disabled`) and hover fills (pointer feedback; their labels are checked).
- **Other tokens**: radii (`radius-s` to `radius-2xl`, `radius-full`), shadows per theme (`shadow-card`, `shadow-control`, `shadow-popover`, `shadow-dialog`), `blur-header`, spacing (`space-2` to `space-60`, the name is the px value), sizes (`size-control`, `size-control-l`, `size-icon`, `size-icon-s`, `size-avatar`, `size-header`, `size-sidebar`, `size-list`, `size-dialog`, `focus-width`, `focus-offset`), `opacity-disabled`, motion (`duration-fast`, `duration-base`, `duration-sheet`, `ease`; 0ms under `prefers-reduced-motion: reduce`) and two breakpoints (`compact` 640px, `medium` 1024px). `size-header` and some type sizes change in the compact layout (`(max-width: 640px)`), the row size on a coarse pointer.
- **Type**: Inter (variable, latin and latin-ext, weights 100 to 900, no italic) for text and UI, IBM Plex Mono for the wordmark and code; thirteen styles from `pklnx-large-title` to `pklnx-code`. Each style is a class and a set of custom properties (`--pklnx-body-font-size`, `--pklnx-body-line-height`, …, and variants such as `--pklnx-row-font-weight-selected`).
- **Light and dark** (`theme/pklnx.css`): the light values on `:root` and `[data-theme="light"]`, the dark values when the system asks for them (`prefers-color-scheme: dark`) and no `data-theme="light"` is set, and on `[data-theme="dark"]`. Without an attribute the system decides; `data-theme` on `<html>` forces a theme, on any other element it scopes one. The file declares no `@layer`, so a consumer can import it into one.
- **claude.ai**: `project/tokens.json` lists the foundation first in each family (colours, `shadow`, `blur`, `opacity`, spacing, size, radius, the type group `pklnx` and the families `pklnx-sans` and `pklnx-mono`); `bundle.css` adds what tokens.json has no family for (motion, the per-style type properties, `--pklnx-font-sans` and `--pklnx-font-mono`, the compact, coarse and reduced-motion values). The values are on the Colors, Typography and Spacing pages of the site.

## Component library

Our own React components on React Aria Components ([#4](https://github.com/pklnx/design-system/issues/4)), styled by the foundation tokens: `@pklnx/design-system/ui`. Part 2 delivers the base: `Button`, `Card`, `SegmentedControl`, `AppearanceSwitch` with `setColorScheme` and `useColorScheme`, the Lucide icons (`Icon` and the named `<Name>Icon` components) and React Aria's `I18nProvider`. Part 3 adds the overlays: `Popover` (opened by `DialogTrigger`), `Menu` with `MenuTrigger`, `MenuItem`, `MenuSection` and `MenuSeparator`, and `Dialog` with `DialogTrigger`, drawn as a centred dialog or as a bottom sheet. Part 4 adds the form controls: `TextField`, `SearchField`, `Select` with `SelectItem`, `Checkbox`, `RadioGroup` with `Radio`, and `Switch`. Part 5 adds the navigation: `List` with `ListSection` and `ListItem`, `Tabs` with `TabList`, `Tab` and `TabPanel`, `NavigationSidebar` with `NavigationSection` and `NavigationLink`, `AccountSwitcher`, `Avatar` and `AppHeader`. Part 6 adds the feedback: `TagGroup` with `Tag`, `Notification`, `ToastRegion` with `createToastQueue`, `ProgressBar`, `Spinner`, and `Skeleton` with `SkeletonShape`. Part 7 adds the data: `Table` with `TableHeader`, `TableColumn`, `TableBody`, `TableRow` and `TableCell`, `DatePicker`, and `Tree` with `TreeItem`.

- **Source and build**: `src/ui/` (one `<Component>.jsx` and `.css` each, `index.js`, the hand-written `index.d.ts`, `icons.list.json`, `strings.js`, `internal/`). `scripts/build.mjs` (with `scripts/ui-build.mjs`) writes `ui/`: one ES module per source file (JSX compiled for `react/jsx-runtime`, not bundled, not minified), `ui/icons.js` (each listed Lucide icon rendered from `lucide-react` and written as data, with Lucide's licence as a `/*!` comment), `ui/pklnx-ui.css` (the CSS files in a fixed order, without their comments; the sources keep them) and `ui/index.d.ts`. The only bare imports in `ui/` are `react`, `react/jsx-runtime`, `react-dom`, `react-aria-components` and `@internationalized/date` (the DatePicker's `parseDate`); the build fails on any other and on a file in `ui/` it did not write.
- **Use** (React 18.3 or 19): import the CSS in this order, then the components.

  ```js
  import '@pklnx/design-system/theme/pklnx-fonts.css';
  import '@pklnx/design-system/theme/pklnx.css';
  import '@pklnx/design-system/ui/pklnx-ui.css';
  import { Button, I18nProvider, PlusIcon } from '@pklnx/design-system/ui';
  ```

  The CSS declares no `@layer` of its own except React Aria's anonymous one (below), so an app can import it into a layer.
- **Overlays** (part 3): a trigger holds two children, the pressable (a `Button`) and the overlay; `defaultOpen`, `isOpen` and `onOpenChange` on the trigger control it.

  ```jsx
  <MenuTrigger>
    <Button icon={<EllipsisIcon />} aria-label="Mehr" />
    <Menu onAction={(key) => run(key)}>
      <MenuSection title="Nachricht">
        <MenuItem id="archive" icon={<ArchiveIcon />} shortcut="⌘E">Archivieren</MenuItem>
      </MenuSection>
      <MenuSeparator />
      <MenuItem id="delete" variant="danger" icon={<Trash2Icon />}>Löschen</MenuItem>
    </Menu>
  </MenuTrigger>
  <DialogTrigger>
    <Button>Umbenennen</Button>
    <Dialog title="Ordner umbenennen" actions={({ close }) => <Button variant="primary" onPress={close}>Sichern</Button>}>…</Dialog>
  </DialogTrigger>
  ```

  `Popover` (inside a `DialogTrigger`) is a floating card whose content is a dialog; it needs `aria-label`. `Menu` takes `selectionMode` (`single`, `multiple`) with `selectedKeys` and `onSelectionChange`; a selected item shows a check mark. `Dialog` has a `title`, a built-in close button (`closeLabel`, `hideCloseButton`), `actions`, and `presentation`: `auto` (a bottom sheet below 640px, else a centred dialog, decided with `matchMedia` when the dialog opens and kept until it closes), `dialog` or `sheet` (React Aria's `Sheet`, swipe down to close). Escape always closes a `Popover` or a `Menu`, and so does a press outside (except on a `Popover` with `isNonModal`). A `Dialog` (the only overlay that declares `isKeyboardDismissDisabled`) closes on Escape unless `isKeyboardDismissDisabled`; with `isDismissable` a press on the scrim closes it too, but on a sheet `isKeyboardDismissDisabled` blocks that press as well (React Aria's sheet has one switch for both), and it also stops the swipe down that otherwise closes a sheet. A dialog that must stay open until an action closes it sets `isKeyboardDismissDisabled` without `isDismissable`, the same in both presentations. Tab does not leave an open menu; Escape closes it. A `role="alertdialog"` names its message with `aria-describedby`. Keyboard and focus are React Aria's: the focus moves into an overlay when it opens, stays inside a dialog, popover or sheet, and returns to the trigger when it closes; menus have arrow keys, Home, End and typeahead. A ref on `Popover`, `Menu`, `MenuItem`, `MenuSection`, `MenuSeparator` or `Dialog` reaches its element on React 18.3 and 19 (`forwardRef`); a `Button` used as a trigger gets React Aria's trigger ref through its context. The part 2 components (`Button`, `Card`, `SegmentedControl`) pass a `ref` on React 19 only.
- **Form controls** (part 4): a field takes a `label` (or `aria-label`), a `description` and an `error`; React Aria links both to the field (`aria-describedby`), and a given `error` makes the field invalid. `isInvalid` marks it invalid without a text (`false` keeps it valid); with `isRequired` React Aria's native form validation shows the browser's message in the same place after a submit.

  ```jsx
  <TextField label="E-Mail" type="email" value={mail} onChange={setMail} error={valid ? undefined : 'Bitte die vollständige Adresse angeben.'} />
  <SearchField aria-label="Nachrichten durchsuchen" placeholder="Suchen" onSubmit={search} />
  <Select label="Verschieben nach" value={folder} onChange={setFolder}>
    <SelectItem id="inbox">Posteingang</SelectItem>
    <SelectItem id="archive">Archiv</SelectItem>
  </Select>
  <Checkbox isIndeterminate={some} isSelected={all} onChange={selectAll}>Alle Ordner</Checkbox>
  <RadioGroup label="Ansicht" value={view} onChange={setView}>
    <Radio value="list">Liste</Radio>
    <Radio value="grid">Raster</Radio>
  </RadioGroup>
  <Switch isSelected={preview} onChange={setPreview}>Vorschau</Switch>
  ```

  Look (Q-P4, plan A5): every field and every checkbox, radio and switch has a 3:1 boundary in `control-border`, invalid in `danger`; the text field and the select are `field`, the search field `fill`; checked boxes, the chosen radio and the on track are filled with the `accent` and carry `on-accent` marks (the switch thumb is `on-accent` on both tracks); error texts are `danger`. The focus ring lies outside each control; a text field shows it whenever it has the focus. Keyboard (React Aria): Escape clears a `SearchField`; a `Select` opens with Enter, Space or the arrow keys, has typeahead (also on the closed field, which then chooses) and returns the focus to the field; Space toggles a `Checkbox` and a `Switch`; the arrow keys move and choose in a `RadioGroup`. The `Select`'s list lies in the popover card (a modal overlay, below); its chosen option carries a check mark. A ref reaches each control's root element, `inputRef` the input of a `TextField` or `SearchField`, on React 18.3 and 19. The clear label of the search field and the select's placeholder are React Aria's, localized (`clearLabel` and `placeholder` override them).
- **Navigation** (part 5): the app's frame and its lists.

  ```jsx
  <AppHeader brand="pklnx.space" search={<SearchField aria-label="Suchen" />} actions={<Avatar name="Robert Pöhler" aria-label="Konto" />} />
  <NavigationSidebar aria-label="Postfächer">
    <AccountSwitcher accounts={accounts} value={account} onChange={setAccount} onAddAccount={addAccount} />
    <NavigationSection title="Mail">
      <NavigationLink href="/inbox" icon={<InboxIcon />} count={12} isCurrent>Posteingang</NavigationLink>
    </NavigationSection>
  </NavigationSidebar>
  <List aria-label="Nachrichten" variant="message" selectionMode="single" selectionBehavior="replace" selectedKeys={[open]} onSelectionChange={pick}>
    <ListItem id="m1" description="Ihre Rechnung liegt bei." count="09:41">Stadtwerke</ListItem>
  </List>
  <Tabs><TabList aria-label="Ansicht"><Tab id="text">Text</Tab><Tab id="html">HTML</Tab></TabList><TabPanel id="text">…</TabPanel><TabPanel id="html">…</TabPanel></Tabs>
  ```

  `List` (React Aria `GridList`) draws rows with an icon, a label, a second line (`description`), a count and a chevron, in `ListSection`s with a header; a selected row is the `selected` surface (lilac in light, indigo in dark) with everything in it `on-selected`, or, with `variant="message"`, `accent-subtle`; both at weight 600. `NavigationSidebar` is a `<nav>` landmark (it needs `aria-label`) with sections of links; `isCurrent` sets `aria-current="page"` and the `selected` surface; below 640px it is a drawer from the left (React Aria `Modal`, opened by its button, „Navigation öffnen“; `presentation`, `isDrawerOpen`, `hideDrawerButton`). `AccountSwitcher` is a card button with the chosen account that opens a `Menu`: „Alle Konten“ (`value` null), the accounts, „Konto hinzufügen“ (with `onAddAccount`); `onChange` reports a choice, and remembering it is the app's job. `Avatar` shows initials on the accent, hidden without `aria-label`. `AppHeader` is a translucent `<header>` with a blur and the slots `brand`, `search` and `actions`. Rows and links draw the focus ring inside, in `on-selected` on a selected row (plan A5); tabs and the switcher's card outside. Keyboard (React Aria): the arrow keys, Home, End and typeahead in a list, across its sections; Tab leaves it; the arrow keys select tabs (`keyboardActivation="manual"`: Enter or Space); Tab through the sidebar's links; Escape closes the drawer and the switcher's menu, and the focus returns to their button. A count joins the name of its row or link („Posteingang 12“). A ref reaches each component's element on React 18.3 and 19.
- **Feedback** (part 6): tags, messages and loading.

  ```jsx
  <TagGroup label="Etiketten" onRemove={(keys) => remove(keys)}><Tag id="invoice">Rechnung</Tag></TagGroup>
  <Notification status="warning" action={<Button variant="plain">Aufräumen</Button>} onClose={hide}>Der Speicher ist fast voll.</Notification>
  const toasts = createToastQueue();                 // once, outside the components
  <ToastRegion queue={toasts} />                     // once, near the root
  toasts.add({ status: 'success', title: 'Gesendet' }, { timeout: 5000 });
  <ProgressBar label="Hochladen" value={40} />
  <Spinner aria-label="Nachrichten werden geladen" />
  <Skeleton isLoading={loading} shapes={<SkeletonShape lines={3} />}>{content}</Skeleton>
  ```

  `TagGroup` (React Aria `TagGroup`) draws pills in `tag` on `tag-fill`; with `onRemove` each has an x and Delete or Backspace removes the focused tag; with `selectionMode` a selected tag is filled with the accent. `Notification` shows a status (`info`, `success`, `warning`, `danger`) by its icon and word („Hinweis“, „Erfolg“, „Warnung“, „Fehler“), never by colour alone, and is a live region: `role="status"` for info and success, `role="alert"` for warning and danger; `action` and `onClose` (a close button) are optional. Toasts run on React Aria's toast API, which React Aria calls unstable (`UNSTABLE_Toast*`): only `ui/Toast.js` uses it, so a change of that API stays in one file, and the exact version holds it. `createToastQueue()` makes the queue, `queue.add(toast, { timeout })` shows a toast (an `alertdialog` whose content is an `alert`, read when it appears) at the bottom right; F6 reaches the toasts, the timer pauses while the pointer or the focus is on them. `ProgressBar` (React Aria `ProgressBar`) is determinate or `isIndeterminate`, with the label and React Aria's localized value text („40 %“); `Spinner` is an indeterminate progress bar named „Wird geladen“. `Skeleton` is `aria-busy` while it shows its hidden `SkeletonShape`s and says „Wird geladen“ to assistive technology; then it draws its children. Under `prefers-reduced-motion: reduce` the spinner, the indeterminate bar and the skeleton stand still. A ref reaches each component's element on React 18.3 and 19.
- **Data** (part 7): tables, dates and the folder tree.

  ```jsx
  <Table aria-label="Anhänge" selectionMode="multiple" sortDescriptor={sort} onSortChange={setSort}>
    <TableHeader>
      <TableColumn id="name" isRowHeader allowsSorting>Name</TableColumn>
      <TableColumn id="size" align="end" allowsSorting>Größe</TableColumn>
    </TableHeader>
    <TableBody items={files}>{(f) => <TableRow id={f.id}><TableCell>{f.name}</TableCell><TableCell align="end">{f.size}</TableCell></TableRow>}</TableBody>
  </Table>
  <DatePicker label="Fällig am" value={due} onChange={setDue} minValue="2026-11-01" />   // due: '2026-11-24' or null
  <Tree aria-label="Ordner" selectionMode="single" defaultExpandedKeys={['inbox']}>
    <TreeItem id="inbox" label="Posteingang" icon={<InboxIcon />} count={12}><TreeItem id="receipts" label="Belege" /></TreeItem>
  </Tree>
  ```

  `Table` (React Aria `Table`) has column headers (one column `isRowHeader`, whose cell names the row), sortable columns with `aria-sort` and a chevron on the sorted one (sorting the rows is the app's job), and with `selectionMode` a checkbox per row (the library's `Checkbox`; „Alles auswählen“ in the header with `multiple`, a visually hidden „Auswahl“ with `single`); a selected row lies on `accent-subtle` at weight 600. `align="end"` right-aligns a column and its cells with tabular figures. Without rows `TableBody` shows „Keine Einträge“ (`emptyLabel`, `renderEmptyState`). The table draws no scroll container. `DatePicker` (React Aria `DatePicker` and `Calendar`) takes and returns ISO date strings (`'2026-11-24'`, `null` for none), so an app needs no date library; it converts them with `parseDate` of `@internationalized/date`, which throws on a string that is no ISO date. Its segments follow the locale; the focused segment is filled with the accent; the button „Kalender“ opens the calendar in the popover card (a modal overlay). `Tree` (React Aria `Tree`) draws rows as a `List` does, indented by level, with a chevron on a row that has children (React Aria's expand button, not a Tab stop); a selected row is the `selected` surface. Rows, cells and column headers draw the focus ring inside; the date field, its calendar's days and buttons, and a table row's checkbox outside. Keyboard (React Aria): a table and a tree are one Tab stop each, with the arrow keys, Home and End inside (ArrowRight and ArrowLeft expand and collapse a tree row, or move into a table's cells); Space selects; Enter on a sortable column header sorts; in a date picker Tab moves through the segments to the button, ArrowUp and ArrowDown change a segment, Alt+ArrowDown opens the calendar, Escape closes it and the focus returns to the field. A ref reaches each component's element on React 18.3 and 19.
- **Locale**: the components' own strings (Darstellung, Hell, Dunkel, Schließen, Navigation öffnen, Konten, Alle Konten, Konto hinzufügen, Wird geladen, Hinweis, Erfolg, Warnung, Fehler, Keine Einträge, Auswahl; Appearance, Light, Dark, Close, Open navigation, Accounts, All accounts, Add account, Loading, Info, Success, Warning, Error, No entries, Selection) are German for every `de` locale and English for every other, after React Aria's `useLocale()`: the nearest `I18nProvider`, else `navigator.language`, never the page's `lang`. An app wraps its root in `<I18nProvider locale="en-US">` (or `de-DE`), or a German browser gets German strings in an English UI. Every string can be overridden by a prop.
- **Light and dark**: `setColorScheme('system' | 'light' | 'dark')` sets or removes `data-theme` on `<html>`; `useColorScheme()` returns `{ scheme, resolved }` and follows the attribute and the system setting; `AppearanceSwitch` shows and sets it. Remembering the choice is the app's job.
- **CSP** (a strict `style-src 'self'`, without hashes): React Aria inserts a `<style id="react-aria-pressable-style">` with a `touch-action` rule when a pressable mounts, unless the document already holds an element with that id. Every library component puts `<meta name="pklnx-ui" id="react-aria-pressable-style">` into the head of its own element's document (an iframe or a popup window gets its own) in a layout effect, before React Aria checks, and `ui/pklnx-ui.css` ships the rule in an anonymous `@layer`, as React Aria writes it. A consumer needs nothing in its HTML or CSP. An app that renders React Aria pressables of its own before any library component mounts puts the same `<meta>` into its `index.html`. The marker depends on React Aria's internal id: the exact version of `react-aria-components` holds it, and `scripts/ui-csp.test.mjs` reads the id and the rule from React Aria's source.
- **CSP on iPhone and iPad**: while a modal overlay is open (`Dialog`, the sheet, `Menu`, `Popover`, the list of a `Select`, the sidebar's drawer, the menu of an `AccountSwitcher`, the calendar of a `DatePicker`), React Aria's scroll lock inserts `<style>@layer { * { overscroll-behavior: contain; } }</style>` on iOS and iPadOS WebKit; it has no id to suppress it, so `style-src 'self'` refuses it and the browser logs one CSP violation per opening (maintainer decision on pklnx/design-system-legacy#92: no hash in a consumer's CSP). The page still does not scroll behind the overlay (React Aria sets `overflow: hidden` through CSSOM and handles `touchmove`). `ui/pklnx-ui.css` sets `overscroll-behavior: contain` on every scroll container the overlays draw (the popover card, which also holds the list of a `Select`, the menu of an `AccountSwitcher` and the calendar of a `DatePicker`, the dialog and sheet body, the sidebar, also in its drawer; and the text area of a `TextField`), so their scrolling does not chain to the page; an app sets the same rule on scroll areas of its own inside a dialog. `scripts/ui-csp-ios.test.mjs` (an iPhone in jsdom, its own process) checks the inserted text against React Aria's source and the rules in the CSS.
- **Icons**: import the named icons (`SearchIcon`, `Trash2Icon`), which tree-shake; `Icon` by name pulls in all 61 (about 14 kB minified).
- **Cost**: each export bundled alone, minified, React external, all of React Aria's locales: `Button` 41 kB, `SegmentedControl` 48 kB, `AppearanceSwitch` 54 kB, a named icon 5 kB, `Popover` 71 kB, `Dialog` 101 kB (dialog and sheet), `DialogTrigger` 17 kB, `Menu` 123 kB, `MenuItem` 61 kB, `MenuTrigger` 49 kB, `TextField` 35 kB, `SearchField` 62 kB, `Select` 180 kB (React Aria's select, list box and popover), `Checkbox` 52 kB, `RadioGroup` 32 kB, `Switch` 45 kB, `List` 124 kB (React Aria's grid list), `ListItem` 95 kB, `Tabs` 47 kB, `Tab` 49 kB, `NavigationSidebar` 87 kB (with its drawer), `NavigationLink` 35 kB, `AccountSwitcher` 169 kB (with the menu), `Avatar` and `AppHeader` 1 kB each, `TagGroup` 116 kB (React Aria's tag group), `Tag` 86 kB, `Notification` 49 kB, `ToastRegion` 72 kB, `ProgressBar` 14 kB, `Spinner` 13 kB, `Skeleton` 4 kB, `Table` 168 kB (React Aria's table), `TableRow` 136 kB (with the checkbox), `DatePicker` 260 kB (React Aria's date field, calendar and popover, and `@internationalized/date`), `Tree` 153 kB, `TreeItem` 106 kB, the whole library 610 kB; `ui/pklnx-ui.css` 58 kB minified (66 kB as shipped, 6 kB gzip), budget measured + 10 %, cap 80 kB. Every component made with `forwardRef` or `memo` is marked `/* @__PURE__ */`, so a bundler drops the components of a module that an app does not import (the build fails on a call without the mark). `scripts/ui-size.test.mjs` holds the budgets (measured + 10 %), checks that each export bundled alone keeps no other export it does not draw, and that importing `ui/index.js` has no side effects (`sideEffects` in `package.json` promises it).
- **Tests**: `scripts/ui-*.test.mjs` run the built `ui/` in jsdom (`scripts/ui-dom.mjs`, no browser, no network) with `@testing-library/react` and `user-event`: keyboard use, accessible names (overlays open and closed), fields linked to their description and error, the contrast of every state against `FOUNDATION_PAIRS` (a focus ring on every ground it reaches; the boundaries, checked fills and the switch at 3:1), sizes and tree-shaking, the CSP marker of each component and React Aria's iOS style, refs on React 18.3, and the declarations with TypeScript. They never set `NODE_ENV=test`, under which React Aria skips the `<style>` the CSP test watches.
- **claude.ai**: `components/bundle.js` puts the components on `window.Pklnx` under their plain names; the three Carbon components whose names they took are `CarbonButton`, `CarbonTextField` and `CarbonIcon` there until #5. Since part 4 `Pklnx.TextField` is the library's text field again (`label`, `description`, `error`); a design that still uses the Carbon one switches to `CarbonTextField`. Every preview wraps its root in `I18nProvider locale="de-DE"`.

## Package

The theme is released as an npm-format tarball attached to a [GitHub release](https://github.com/pklnx/design-system/releases) of this repository. The same tarball, byte for byte, is published as `@pklnx/design-system` to GitHub Packages (`https://npm.pkg.github.com`), so the integrity in a consumer's lockfile is the same for both sources (see [Releasing](#releasing)). The release asset downloads without a token. Installing from GitHub Packages needs a token even for a public package, because GitHub's npm registry requires authentication for every install; a consumer repository that has read access to the package (below) installs it in GitHub Actions with its `GITHUB_TOKEN`. It is not on the npm registry.

The releases v0.1.0 to v0.3.0, with their tags, assets and attestations, were made in pklnx/design-system-legacy (private) and stay there. Their tarballs are at `https://github.com/pklnx/design-system-legacy/releases/download/vX.Y.Z/pklnx-design-system-X.Y.Z.tgz`, and the same path under `pklnx/design-system` no longer resolves. The commands under [Verify a release](#verify-a-release) apply to releases from this repository; a tarball from before the move verifies with `--repo pklnx/design-system-legacy` in their place (access to that repository needed). Check their commits in a clone of that repository.

### Install

```sh
pnpm add https://github.com/pklnx/design-system/releases/download/vX.Y.Z/pklnx-design-system-X.Y.Z.tgz
```

pnpm records the URL and the tarball's sha512 integrity in `pnpm-lock.yaml`; a changed asset fails `pnpm install --frozen-lockfile`.

**Never run `pnpm add @pklnx/design-system` (or `npm install @pklnx/design-system`) without the URL.** The bare name asks the npm registry, where the name is not ours.

### Use

CSS: load it after Carbon's CSS and set the theme on `<html>`:

```html
<html class="cds--g100">  <!-- or cds--white -->
```

```js
import '@carbon/styles/css/styles.css';
import '@pklnx/design-system/theme/pklnx-carbon.css';
```

Sass (secondary; no product uses it today). The module is reached through the `sass` export condition, which Sass tooling (Vite, sass-loader, Dart Sass's `pkg:` importer) sets; a plain JS `import` of `@pklnx/design-system/theme` is not supported and fails with a resolution error:

```scss
@use '@pklnx/design-system/theme' as pklnx;
@use '@carbon/styles/scss/theme' with ($theme: pklnx.$g100);

.cds--g100 { @include pklnx.overrides-dark; }   // component tokens (button) too
.cds--white { @include pklnx.overrides-light; }
```

The logo star (the wordmark's dot) is available as `--pklnx-star`.

The foundation (see [Foundation](#foundation)) needs no Carbon. Import the fonts, then the tokens:

```js
import '@pklnx/design-system/theme/pklnx-fonts.css';
import '@pklnx/design-system/theme/pklnx.css';
```

The fonts' URLs are relative to the CSS file (`../project/fonts/…`); bundlers emit them as assets. A site that ships the fonts also ships their licences, `@pklnx/design-system/fonts/Inter-OFL.txt` and `OFL.txt`.

The component library (see [Component library](#component-library)) needs React 18.3 or 19 and brings React Aria Components and `@internationalized/date` as its dependencies:

```js
import '@pklnx/design-system/ui/pklnx-ui.css';
import { Button } from '@pklnx/design-system/ui';
```

| Export | File |
| --- | --- |
| `@pklnx/design-system/theme/pklnx-carbon.css` | The theme: the tokens that differ from Carbon in either theme, set for `.cds--white` and `.cds--g100` alike, each with its theme's value |
| `@pklnx/design-system/theme` | The Sass module (`theme/_index.scss`), only under the `sass` condition |
| `@pklnx/design-system/theme/tokens.json` | Every Carbon color token for White and G100 after the customization, plus the `changed` set |
| `@pklnx/design-system/theme/pklnx.css` | The foundation: every token as a `--pklnx-*` custom property, light, dark and system; the compact, coarse and reduced-motion values; the type classes `.pklnx-<style>` |
| `@pklnx/design-system/theme/pklnx-fonts.css` | `@font-face` for Inter (variable, latin and latin-ext with their `unicode-range`) and IBM Plex Mono 400 and 600 |
| `@pklnx/design-system/theme/pklnx-tokens.json` | The foundation's resolved tokens as data: `light`, `dark`, `shared`, `compact`, `coarse`, `reducedMotion`, `type`, `breakpoints` |
| `@pklnx/design-system/ui` | The component library: `ui/index.js`, with its types `ui/index.d.ts` (conditions `types`, then `default`) |
| `@pklnx/design-system/ui/pklnx-ui.css` | The styles of every component of the library, one file |
| `@pklnx/design-system/fonts/*` | The IBM Plex and Inter woff2 files (`project/fonts/`), `OFL.txt` (IBM Plex) and `Inter-OFL.txt` |
| `@pklnx/design-system/package.json` | The manifest |

- **Dependencies**: exactly `react-aria-components` (`1.22.1`), which the component library is built on, and `@internationalized/date` (`3.12.4`, the version React Aria resolves; the `DatePicker` converts ISO strings with it), each at an exact version; consumers install them with the package. `scripts/check-pack.test.mjs` checks that `package-lock.json` holds one copy of `@internationalized/date`, at that version, so the `DatePicker` and React Aria share it. `scripts/check-pack.mjs` (`checkDependencies`) fails on any other dependency, on a range, tag or URL, and on optional or bundled dependencies; it does not pin the number, so a Dependabot bump (its own group, `npm-runtime`) passes it and `scripts/ui-csp.test.mjs` decides whether React Aria's internals still fit. No install scripts.
- **Peer dependencies**, all optional (`peerDependenciesMeta`): `@carbon/styles` `^1.118.0`, needed for `pklnx-carbon.css` and the Sass module, so a site that only uses the foundation or `ui/` does not install Carbon; `react` and `react-dom` `^18.3.0 || ^19.0.0` for the component library. They are optional for this package, but React Aria Components, its dependency, declares them as required peers, so npm 7 and later installs React and React DOM for every consumer, a site that only uses the CSS included: with React Aria's own packages, `react`, `react-dom` and `scheduler` land in `node_modules`. That costs disk space only; a bundler takes nothing into the build that the site does not import.
- **Fonts**: the package ships the woff2 files. `pklnx-carbon.css` has no `@font-face` rules; a consumer writes its own, for example `src: url("@pklnx/design-system/fonts/IBMPlexSans-Regular.woff2") format("woff2")`. `pklnx-fonts.css` brings its own `@font-face` rules.
- **Contents**: exactly the files above (with every module of `ui/`) plus `LICENSE`, `NOTICE`, `README.md` and `THIRD_PARTY_NOTICES.md`. No brand assets; `scripts/check-pack.mjs` enforces the list in CI and in the release.
- **License**: `SEE LICENSE IN LICENSE`: the PolyForm Strict License 1.0.0 (`LICENSE`, `NOTICE`; see [License](#license)). The third-party parts keep their licences: the token values are computed from Carbon (Apache-2.0, notices in `THIRD_PARTY_NOTICES.md`), the fonts are IBM Plex and Inter (SIL Open Font License 1.1, `OFL.txt` and `Inter-OFL.txt`), the icon data in `ui/icons.js` is Lucide's (ISC, the Feather-derived icons MIT; the licence is the comment at the top of the file and in `THIRD_PARTY_NOTICES.md`). React Aria Components and `@internationalized/date` (Apache-2.0) are dependencies, not part of the tarball.

### Verify a release

```sh
gh release download vX.Y.Z --repo pklnx/design-system
sha256sum -c SHA256SUMS            # or on macOS: shasum -a 256 -c SHA256SUMS
gh attestation verify pklnx-design-system-X.Y.Z.tgz --repo pklnx/design-system
```

Stricter, pinned to the release workflow run on `main`:

```sh
gh attestation verify pklnx-design-system-X.Y.Z.tgz --repo pklnx/design-system \
  --signer-workflow pklnx/design-system/.github/workflows/release.yml \
  --source-ref refs/heads/main
```

The integrity in the consumer's `pnpm-lock.yaml` must equal:

```sh
echo "sha512-$(openssl dgst -sha512 -binary pklnx-design-system-X.Y.Z.tgz | openssl base64 -A)"
```

The release notes print the install command and this integrity, too.

The release workflow runs only on `main` and creates the tag itself, on the commit it built. The attestation records the ref the workflow ran on, so `--source-ref refs/heads/main` fails for a tarball built from any other ref. When you update a consumer, also check that the release's commit is on `main`, for example `git merge-base --is-ancestor vX.Y.Z origin/main` in a clone of this repository.

### Version policy

[Semantic versioning](https://semver.org/):

- **Major**: a new Carbon major, a removed or renamed token, a removed export.
- **Minor**: new tokens or exports, changed token values.
- **Patch**: anything else.

While the version is 0.x, a breaking change bumps the minor version.

A bump of a runtime dependency (`react-aria-components`, `@internationalized/date`) changes what consumers install: a release that carries one is at least a patch for a patch of it and a minor for a minor. `@internationalized/date` moves with React Aria: it stays at the version React Aria resolves (one copy in the lockfile). A new icon in `src/ui/icons.list.json` is a new export, so a minor.

Removing an export condition counts as removing an export. In 0.3.0 `exports["./theme"]` lost its `default` condition, which pointed at the Sass file, so a plain JS `import` of `@pklnx/design-system/theme` resolved to Sass instead of failing. Only the `sass` condition remains: Sass tooling is unaffected, and a consumer that imported the module from JS (none of ours does) gets a resolution error.

In 0.4.0 the export `./theme/vitepress.css` was removed (pklnx/design-system-legacy#134): no consumer imports it.

### Updating a consumer

Dependabot does not update URL dependencies. Each release gets a small pull request in each consumer:

1. `pnpm add https://github.com/pklnx/design-system/releases/download/vX.Y.Z/pklnx-design-system-X.Y.Z.tgz`
2. Verify the release as above, including that its commit is on `main`.
3. The review checks that the integrity in `pnpm-lock.yaml` equals the integrity of the verified tarball.

No release-age delay (`minimumReleaseAge`) applies: it only covers registry packages.

### Releasing

1. Every issue of the release's milestone is closed and CI on `main` is green ([Milestones](#milestones)).
2. Bump `version` in `package.json` to the milestone title in a pull request and merge it.
3. Actions → Release → Run workflow, on `main`. Tick "dry run" first if you want to see the tarball and the notes without releasing anything.

Nobody pushes a tag: `.github/workflows/release.yml` creates the tag `vX.Y.Z` together with the release, on the `main` commit it built. It checks that it runs on `main`, that the `package.json` version is `X.Y.Z` and that neither the tag nor a release `vX.Y.Z` exists yet, then builds with `--ignore-scripts`, runs the tests and the package check, packs the tarball and writes `SHA256SUMS` and the notes (shown in the run's summary). Unless it is a dry run, it then attests the tarball, creates the tag through the API (which fails if the tag exists, so a tag pushed in the meantime is never reused), creates the release on it and publishes the tarball to GitHub Packages ([below](#github-packages)). If only the publish fails, the release stays; run Publish package by hand for the tag. A failed check stops the workflow before anything is attested or published; a run started from any other ref than `main` fails in its first step. If creating the release fails or the job is cancelled, the workflow removes the tag it created (and a draft release gh left behind), so the next run starts over; should a tag remain without a release anyway, delete it (`git push origin :refs/tags/vX.Y.Z`) before the next run; a published release and its tag are never removed. A release that exists is never replaced: running the workflow again for the same version fails, so the next release needs a version bump. The diffs in the notes, of the `exports` of `package.json` per subpath and condition ("Exports"), of `theme/tokens.json` per theme ("Tokens") and of `theme/pklnx-tokens.json` per group and value ("Foundation tokens"), compare against the newest `v*` tag on `main` before the released commit; while this repository has no such tag, they compare against v0.3.0 of pklnx/design-system-legacy, whose files are committed in `scripts/release-baseline/` and checked against their pinned blob SHAs on every run. `theme/pklnx-tokens.json` did not exist at v0.3.0, so while the previous release does not have it, its section is one line with the number of values per group. Above them, "Breaking changes" lists every removed export, export condition and token ([Version policy](#version-policy)), or says that none was found; it does not detect other breaking changes. The notes fail unless the released version is newer than that previous release. If the build fails with `No tags can describe …`, a `v*` tag exists that is not on `main`: delete that stray tag (`git push origin :refs/tags/vX.Y.Z`) and run the workflow again. If it fails with `the previous release tag '…' is not vX.Y.Z`, a `v*` tag of another form (for example `v1.0.0-rc.1`) is on `main`: delete that tag the same way and run the workflow again.

What protects a release is the `main`-only check plus the permission to run the workflow: only people with write access to this repository can start it. Anyone with write access can also push to `main` or start the workflow from a branch with a changed `release.yml`; the second case shows up in the attestation, which then does not name `refs/heads/main`.

#### GitHub Packages

The last job of the release workflow, `publish`, calls `.github/workflows/publish-package.yml` with the new tag (not on a dry run). That workflow runs no repository or dependency code and checks out nothing. With `contents: read`, `attestations: read` and `packages: write` it:

1. checks that the tag matches `vX.Y.Z`;
2. downloads `pklnx-design-system-X.Y.Z.tgz` and `SHA256SUMS` from the release `vX.Y.Z` (`gh release download`) and checks the checksum;
3. verifies the attestation (`gh attestation verify … --repo pklnx/design-system --signer-workflow pklnx/design-system/.github/workflows/release.yml --source-ref refs/heads/main`);
4. checks that the tarball's `package.json` names `@pklnx/design-system` at version `X.Y.Z`;
5. publishes the tarball unchanged to `https://npm.pkg.github.com` with the job's `GITHUB_TOKEN`, then downloads it from the registry and compares it with the release asset byte for byte.

The tarball's `package.json` has `"private": true` (so nobody publishes it to the npm registry by mistake), and `npm publish` refuses every private package, with no flag to override it. Repacking the tarball would change its integrity, so the step sends the request `npm publish` sends (`PUT` of the package document with the version's manifest, its `sha512` integrity and the tarball as base64 attachment) with `curl`; the registry's copy of the manifest leaves out `private`, the tarball keeps it. A version that is already in the registry with the same integrity is a success with a notice, so the workflow can be run again; with another integrity it fails. A version older than the registry's `latest` gets the dist-tag `backfill` instead of `latest`.

To publish an older release by hand: Actions → Publish package → Run workflow (any branch; the workflow only reads the release), tag `vX.Y.Z`. Tick "dry run" to download and check everything without publishing. Publishing needs the maintainer's OK, like a release.

One-time step for the maintainer, after the first publish: the package's settings (Packages → `design-system` → Package settings) → Manage Actions access → Add repository, choose the consumer repository (for example `pklnx/dokumentum`) with the role Read. Its workflows can then install the package with their own `GITHUB_TOKEN` (`permissions: packages: read`).

### Milestones

Releases are planned with GitHub milestones: one milestone per planned release, titled `X.Y.Z` (no `v`), with a one-sentence goal as description.

- The coordinator proposes the scope and order of a milestone; the maintainer confirms. Adding or removing an issue after that needs the maintainer's OK, except for bugs in the milestone's own work. A pull request gets the milestone of its issue.
- The title follows the [version policy](#version-policy) for the milestone's issues. If the scope changes the bump (for example a removed export slips in), the coordinator renames the milestone and tells the maintainer.
- A bug goes into the next patch milestone. Releases come from `main` without release branches, so once the first pull request of the next minor milestone is merged, open bug fixes move into that milestone.
- After the release the coordinator closes the milestone. An issue closed as not planned is removed from its milestone.

## Layout

| Path | Contents |
| --- | --- |
| `theme/brand.json` | The brand decisions: the palette (five colors with their roles), which palette color is which step of the scale, the role overrides, and the logo colors with the app-icon tiles and modes (see Colors). **Change things here.** The one source of these colors: the scripts read it, the asset READMEs name the keys instead of the values, and `scripts/brand-single-source.test.mjs` fails on a copy in a script, a source or a hand-written file under `project/` |
| `theme/foundation.json` | The foundation tokens of #4, edited by hand: colours (palette by reference only), shadows, radii, spacing, sizes, opacity, motion, breakpoints, type and fonts (see Foundation). **Change things here.** Scanned by `scripts/brand-single-source.test.mjs` for palette values |
| `theme/pklnx.css`, `theme/pklnx-fonts.css`, `theme/pklnx-tokens.json` | Generated from `theme/foundation.json`: the foundation as custom properties (light, dark, system) with the type classes, the `@font-face` rules for Inter and IBM Plex Mono, and the resolved tokens as data (see Package) |
| `theme/pklnx-carbon.css`, `theme/_index.scss` | Generated: the tokens that differ from Carbon in either theme, the same set for both themes |
| `theme/tokens.json` | Generated: every Carbon color token for White and G100 after the customization |
| `theme/contrast-report.json` | Generated: contrast check of the key pairs |
| `theme/logo-geometry.json` | Generated by `scripts/build_logo.py`: the pklnx geometry, `word` (the text, the star as its dot, viewBox), `mark` (the three plates as plain paths, viewBox) and `lockup` (the plates' transform, viewBox). The one source of the geometry: the component bundle, the site, the asset scripts and the tests read it, none keeps its own copy (`scripts/brand-single-source.test.mjs`) |
| `project/assets/Logos/products/` | Generated, none hand-made: flat marks and their small variants, lockups, favicons and app icons (SVG and PNG) of dokumentum, and the Icon Composer layers of Dokumentum's app icon, with `manifest.json` and a README (the file table and the layer table for Dokumentum's `icon.json`). Uploaded to claude.ai and indexed in group `Logos` as `products/<file>` (see Publishing to claude.ai) |
| `.node-version` | The Node major for development and CI (workflows, `devEngines`, tests); see Building |
| `.github/workflows/`, `.github/actions/setup/` | `ci.yml` (checks on every push and pull request; on `main` it also builds and deploys the documentation site once the checks pass), `release.yml` and `publish-package.yml` (publishes a release's tarball to GitHub Packages; called by `release.yml`, or by hand); the composite action `setup` holds the Node and `npm ci` steps they share and the only pin of `actions/setup-node` |
| `.github/dependabot.yml` | Weekly version updates with a 14-day cooldown for npm, GitHub Actions (workflows and the composite action) and pip (`scripts/requirements-logo.txt`); minor and patch npm updates arrive grouped, the runtime dependency (`npm-runtime`, React Aria) apart from the devDependencies (`npm-dependencies`); `react` and `react-dom` majors are ignored (see Building) |
| `scripts/build_all.mjs` | `npm run build:all`: the one entry point that runs all generation steps below, in their dependency order (see Building) |
| `scripts/build_logo.py`, `scripts/build_product_logos.py`, `scripts/build_assets.py` | The pklnx logos (wordmark, mark, lockup, favicon, avatar, app icons); the product marks, lockups and icon SVGs; pattern and social images (pklnx and products) |
| `scripts/logo_icons.py` | The module the logo scripts import (standard library only): `colour()` for the logo colours of `theme/brand.json`, the plate outlines of the pklnx mark, the shapes of the product glyphs (`GLYPH_PARTS`), the flat product marks and small variants (`FLAT`, `SMALL`, `flat_mark()`), `app_icon_svg()`, the app-icon renderer (tile, highlight, shadow, rim; touch and maskable icons), and `icon_layers()`, the parts of Dokumentum's glyph as Icon Composer layers |
| `scripts/render_pngs.mjs` | Renders the product PNGs with `@resvg/resvg-js` (pinned) and writes `products/manifest.json`; tested by `scripts/product-logos.test.mjs` |
| `project/design-system.json` | The asset index of the claude.ai design system, edited by hand (no script writes it): per group in `project/assets/` every file with its `blob` id (from the claude.ai upload), byte `size` and `type`. The Pages "Assets" page lists it. `scripts/design-system-index.test.mjs` walks each group directory recursively and checks, with no exemptions, that every SVG and PNG at any depth is indexed under its path below the group (`products/<file>` in `Logos`), that the only other files are text files (`README.md` at any level and `Logos/products/manifest.json`), that each `size` equals the file's size, and that each `blob` has its pin in `scripts/fixtures/claude-uploads.json` |
| `scripts/requirements-logo.txt` | The Python packages of the logo scripts, exact versions with hashes |
| `src/` | Sources: Carbon component selection (`carbon.scss`), own styles (`pklnx.css`), the claude.ai bundle entry (`components.jsx`: the library from `ui/`, the brand parts and the Carbon components on `window.Pklnx`) |
| `src/ui/` | The component library of #4, edited by hand (see Component library): one `<Component>.jsx` and `.css` each, `index.js`, `index.d.ts` (the part before the "package only" marker is also the generated block of `project/components/index.d.ts`), `icons.list.json` (the Lucide names), `strings.js` (German and English), `colorScheme.js`, `internal/` (the CSP marker `useAriaStyleMarker.js`, `SvgIcon.jsx`, `cx.js`, the field parts `Field.jsx`, `useMediaQuery.js`). **Change things here.** Never touches `window` |
| `ui/` | Generated by `scripts/build.mjs` from `src/ui/` and `lucide-react`, shipped: the ES modules, `icons.js`, `pklnx-ui.css`, `index.d.ts` |
| `scripts/` | Build scripts; `check-pack.mjs` (package contents) and `release-notes.mjs` with their tests (`npm test`); `workflows.test.mjs`, the rules every workflow follows; `brand-single-source.test.mjs`, which checks that every built asset and the component bundle carry the values of `theme/brand.json` and `theme/logo-geometry.json`, that the hand-written inline copies equal their sources and that no script or source keeps its own copy; `logo-usage.test.mjs`, the `LogoUsage` preview's clear-space zones against the geometry (the dot's height, a quarter of the mark's painted width) and the minimum sizes in the previews and READMEs; `logo-pklnx.test.mjs`, the pklnx geometry, the plates against the approved mask construction, the wordmark's pens, the lockup, the app icons and the flat-file rules against the reference values of the plan on pklnx/design-system-legacy#91 |
| `project/components/index.d.ts` | The TypeScript declarations of `window.Pklnx`: the Carbon part is edited by hand, the library's part is the block `scripts/build.mjs` writes between its markers from `src/ui/index.d.ts` and `src/ui/icons.list.json`. `scripts/components-types.test.mjs` fails when a name on `window.Pklnx` in `src/components.jsx` has no `export declare function` here or the other way round, on a type name declared twice, on a stale block, and for the `CarbonIconName` and `Status` unions against `ICONS` and `STATUS` |
| `docs/development/process.md` | The development process: roles, what no session does, tiers and risk levels, reviews and merges, cost, the agent rules, closing an issue, session start and end. Not shipped (outside `files`). `CLAUDE.md` holds the ticket flow and the code rules |
| `scripts/build-output.test.mjs` | Tests what the build scripts write: `build_site.mjs` and `build_icons.mjs` run into a temp directory (pages, previews, assets page, links, icon list), the previews against boilerplate that creeps back (style, prelude and logo script live in `preview-*` only) with the two shared scripts run against a stand-in page, the `cover` flag (the site finds the banner by its flag, never by its name; the committed flag sits on `components/Cover/preview.html`, and that folder holds the preview only, as claude.ai requires), the React of the site and the previews (one React per page: `lib/react.js` only, once per preview and before `bundle.js`, no preview loading its own, no script reading the `umd/` builds; the bundle run in `vm` with `bundle.js`, its licence headers, the single-copy check and that `react-bundle.mjs` writes nothing), `token-notes.mjs`, and the committed pklnx wordmark and pattern SVGs against `theme/logo-geometry.json`, `theme/brand.json` and `theme/tokens.json`. `build_icons.mjs [dir]` also takes an output directory |
| `scripts/palette.mjs` | The palette maths of the build (see Colors): sRGB and OKLCH, `deriveScale` (the ten steps and hovers), `visited`, the fit rule `fitLightness` (visited links and the foundation), and the contrast check (`CONTRAST_PAIRS`, `contrastReport`). Not shipped. Tested by `palette.test.mjs`, which pins the derived values and runs the build's exit code in a temporary copy |
| `scripts/foundation.mjs` | The foundation of #4 (see Foundation): `resolveFoundation` (references, the fit rule, alpha and composited colours, type, fonts), `FOUNDATION_PAIRS` and `foundationReport`, and the writers of `theme/pklnx.css`, `theme/pklnx-fonts.css`, `theme/pklnx-tokens.json` and the `bundle.css` bridge. Not shipped. Tested by `foundation.test.mjs`, which pins every resolved value of the plan, checks every pair, the fits one step back, the generated files against the claude.ai type's token grammar, the Inter files and licence, and runs the build's exit code in a temporary copy |
| `scripts/css-selectors.mjs` | The CSS parser, specificity and selector matching the CSS tests use |
| `scripts/build.mjs` | `npm run build`, the third step of `build:all`: tokens, the Carbon theme, the foundation files (`theme/pklnx*.css`, `theme/pklnx-tokens.json`), the component library `ui/` from `src/ui/` (with `scripts/ui-build.mjs`) and the generated block of `project/components/index.d.ts`, `project/components/bundle.css` and `bundle.js` from `src/` and `ui/` (React Aria bundled, React kept out), `project/tokens.json` and `tokens.css`, the third-party notices, `project/fonts/OFL.txt` and the Inter files (`project/fonts/Inter-*.woff2`, `Inter-OFL.txt`, copied from `@fontsource-variable/inter`); reads `theme/brand.json`, `theme/foundation.json` and `theme/logo-geometry.json` |
| `scripts/ui-build.mjs` | The build of `ui/` as pure functions (see Component library): `UI_CSS_ORDER`, `UI_CSS_HEADER`, `stripCssComments` (with `cssComments`; `stripCssFile` names the file in its errors) and `resolveCustomMedia` for `ui/pklnx-ui.css`, `importProblems` (the imports a `ui/` module may have), `iconNodes` and `iconsModule` for `ui/icons.js`, `uiDts` and `dtsBlock` for the two declaration files. Read by `build.mjs` and the tests |
| `scripts/ui-dom.mjs` | The jsdom window the `ui-*` tests run in (globals, a `matchMedia` stub they switch, `Element.scrollTo`, an `IntersectionObserver` that never reports, cleanup after each test); never sets `NODE_ENV` |
| `scripts/ui-fixtures.mjs` | Fixture props for every component of the library, shared by `ui-a11y.test.mjs` and `ui-csp.test.mjs` |
| `scripts/build_site.mjs` | `npm run site`: the documentation site into `site/` (see Documentation site) |
| `scripts/react-bundle.mjs` | Bundles `react` and `react-dom` from `node_modules` with esbuild into the one classic script that `build_site.mjs` writes to `lib/react.js` of the site and `render-previews.mjs` to `.render/lib/react.js` (build output, never committed; see Building). It returns the bundle and writes nothing itself, and fails on a second copy of React |
| `scripts/build_icons.mjs` | Writes the Carbon icons the system uses as SVG into `project/assets/Icons/` (14 icons; the star is no icon since pklnx/design-system-legacy#91) |
| `scripts/render-previews.mjs` | Run by hand, not in CI: screenshots every component preview in both themes with headless Chromium (`CHROME`, see Requirements) into `.render/`, with the `/_blob/<blob>` links of a preview pointed at the indexed files under `project/assets/` (as `build_site.mjs` does). It renders every preview, prints each failure as `fail <Name> <theme>: ...` and then exits non-zero when any render failed: Chromium fails or writes no screenshot, or the page has an uncaught error or an unhandled rejection, calls `console.error`, or fails to load a script, stylesheet or image. Console warnings do not fail a render. The page reports these itself, through console lines that Chromium writes to stderr (`--enable-logging=stderr`), so a render whose page reports nothing fails as well |
| `scripts/token-notes.mjs` | The usage note of each token for the design system page (the foundation's by full name, then Carbon's), and the sample text of the foundation's type styles, read by `build.mjs` and the tests |
| `scripts/png.mjs` | PNG helpers (chunks, text chunks, decoding RGBA) for `render_pngs.mjs` and the tests |
| `scripts/release-baseline/` | The previous release for the release notes while this repository has no `v*` tag: `tokens-v0.3.0.json` and `package-v0.3.0.json`, byte copies of `theme/tokens.json` and `package.json` at v0.3.0 of pklnx/design-system-legacy (commit `be097d0`), pinned to their git blob SHAs in `BASELINE` of `scripts/release-notes.mjs` and checked on every run (see Releasing). `package-v0.3.0.json` is not named `package.json`, so no tool takes it for a manifest. Not shipped |
| `scripts/fixtures/` | Captured data and inputs the tests read: `ui-types/` (the consumer that `ui-types.test.mjs` type-checks), `npm pack` samples, token and `package-*.json` files for the release notes, and `claude-uploads.json`, the upload pins: per claude.ai `blob` of the index the asset's `<Group>/<name>` and the sha256 of the repository file uploaded under it (see Publishing to claude.ai) |
| `scripts/*.test.mjs` | The tests, run by `npm test` (no network, no browser). Besides the ones named above: `ui-base.test.mjs` (the components of #4 part 2: keyboard, the theme switch, the locale, the icons against `lucide-react`, the build of `ui/`, the licences), `ui-a11y.test.mjs` (accessible names, no React Aria warnings, one fixture per component), `ui-states.test.mjs` (the contrast of every state from `ui/pklnx-ui.css` against `FOUNDATION_PAIRS`), `ui-size.test.mjs` (bundle budgets, each export bundled alone keeps no other export it does not draw, no side effects on import), `ui-overlays.test.mjs` (the overlays of #4 part 3: keyboard, focus, selection, dismissing, `presentation`, refs on React 18.3), `ui-forms.test.mjs` (the form controls of #4 part 4: keyboard, names, description and error, invalid, refs on React 18.3), `ui-navigation.test.mjs` (the navigation of #4 part 5: keyboard, landmarks and names, selection and `onChange`, the drawer, the built-in strings, refs on React 18.3), `ui-feedback.test.mjs` (the feedback of #4 part 6: keyboard, roles and names, the live regions, the toast queue and its timeout, the progress value, `aria-busy`, the built-in strings, refs on React 18.3, the animations under reduced motion), `ui-data.test.mjs` (the data of #4 part 7: the Tab order, keyboard, names and roles, `aria-sort`, the selection, the empty state, ISO dates in and out, the calendar, expanding a tree, refs on React 18.3), `ui-csp.test.mjs` (no `<style>`, `<link>` or `style` attribute, the marker, also each exported component's own marker call, with every marker call it did not make itself neutralized (each call attributed to the component that made it, with or without an element), React Aria's id and rule; its own process), `ui-csp-ios.test.mjs` (React Aria's iOS scroll-lock `<style>` on each modal overlay and the `overscroll-behavior` rules; an iPhone, its own process), `ui-types.test.mjs` (TypeScript on `scripts/fixtures/ui-types/`), `build_all.test.mjs` (the order and exit codes of `build:all`, README and CI against it), `check-pack.test.mjs` (the package contents and `exports`), `license.test.mjs` (`LICENSE` byte for byte, `NOTICE`, the files of `BRAND-ASSETS.md` and no tracked file naming the removed product of pklnx/design-system-legacy#137), `foundation.test.mjs` (see `scripts/foundation.mjs`), `issue-refs.test.mjs` (every tracked file cites this repository's issues only by the numbers in its `CITED`, older ones as `pklnx/design-system-legacy#N`), `release-notes.test.mjs`, `publish-package.test.mjs` (the shell steps of `publish-package.yml` against a stand-in registry on 127.0.0.1), `css-selectors.test.mjs`, `theme.test.mjs` (the generated Carbon theme against `theme/tokens.json`), `script-robustness.test.mjs` (a path with a space, a failed render, a page error or console error in a render, with a stand-in Chromium that runs the page's scripts in `vm`, the `/_blob/` links of a render, the one React a render loads, the Python script rules) and `readme.test.mjs` (this table and the list of changed tokens) |
| `project/components/` | One directory per component with `README.md` (guidelines) and `preview.html` (the live preview of the site and the design system page); `bundle.css` and `bundle.js` are generated by `scripts/build.mjs` from `src/` and `ui/`; `index.d.ts` is described above. The previews of the library (part 2: `Button`, `Card`, `SegmentedControl`, `AppearanceSwitch`, `Icon`; part 3: `Popover`, `Menu`, `Dialog`; part 4: `TextField`, `SearchField`, `Select`, `Checkbox`, `RadioGroup`, `Switch`; part 5: `List`, `Tabs`, `NavigationSidebar`, `AccountSwitcher`, `Avatar`, `AppHeader`; part 6: `TagGroup`, `Notification`, `ToastRegion`, `ProgressBar`, `Spinner`, `Skeleton`; part 7: `Table`, `DatePicker`, `Tree`) use `<body class="pklnx">` (the foundation ground, `preview-shared.css`) and wrap their root in `I18nProvider locale="de-DE"`; `CarbonButton`, `CarbonTextField` and `CarbonIcon` are the Carbon components until #5 |
| `project/` | Content of the claude.ai design system (README, tokens, components, previews, assets, fonts) |
| `project/components/<Name>/preview.html` | One preview per component, a complete HTML page that claude.ai serves as it is. The first line is the `@dsCard` comment (`group="..."`, `subtitle="..."`, `height=N`, `width=N`, the flag `page`, and the flag `cover` on exactly one preview, the overview's banner (`cover` is this repository's own flag: the `@dsCard` grammar of the claude.ai artifact type, in its `artifact-type/reference/format.md`, has no such attribute and lists `group`, `height`, `width`, `subtitle`, `page` and `floor`; claude.ai finds the cover by its path and shows it with the flag present, checked on pklnx/design-system-legacy#51): `build_site.mjs` gives it no page of its own and no sidebar entry, and fails unless exactly one preview has it). claude.ai finds the cover by the path `components/Cover/`, so the flag stays on `components/Cover/preview.html` and that folder stays bare: no README, no `.d.ts`, and `Cover` not in the header of `bundle.js` (otherwise claude.ai treats it as an ordinary component and the system has no cover; a test checks all of it). Every other component has a README. What the previews share is not repeated in them: `project/components/preview-shared.css` (the body style) is linked in the `<head>` as `../preview-shared.css`, `preview-shared.js` (`var P = window.Pklnx, h = React.createElement;` and the mounting of every `data-logo` element) is loaded at the end of the `<body>` as `../preview-shared.js`, and Invoice and Letterhead add `preview-din5008.css` and `preview-din5008.js` (the DIN 5008 page: marks, logo, sender, address window and footer, put into the element with `data-din5008`). The site build copies these four files to the site root, where `../` from `preview/<Name>.html` leads; `scripts/render-previews.mjs` resolves them next to the component directories. They are uploaded to claude.ai with the other files under `project/` (see "Publishing to claude.ai") |

## Requirements

- **Node**: the major in `.node-version` (26), for every npm script and the tests; see Building.
- **Python 3.13**, as in CI, with the hashed packages of `scripts/requirements-logo.txt` (fontTools, brotli), for the three logo scripts only (`build_logo.py`, `build_product_logos.py`, `build_assets.py`; the module they share, `logo_icons.py`, needs the standard library only). `npm test` also runs a lint of those scripts with any `python3` (standard library only).
- **Chromium or Chrome**, only for `scripts/render-previews.mjs`, which takes its path from the `CHROME` environment variable. Nothing else, and not CI, needs a browser.
- Consumers of the package need none of this: the tarball has no install scripts, and its dependencies are `react-aria-components` and `@internationalized/date` (see Package).

## Building

Node 26, as declared in `.node-version`: the one place for the version. The workflows read it through the local action `.github/actions/setup` (`actions/setup-node` with `node-version-file`, then `npm ci --ignore-scripts`), `scripts/workflows.test.mjs` checks that nothing else names a Node version, and `devEngines` in `package.json` makes npm warn on an older Node when you work in this repository. `devEngines` (unlike `engines`) is ignored when the package is installed as a dependency, so the tarball puts no requirement on consumers ([npm docs, `devEngines`](https://docs.npmjs.com/cli/configuring-npm/package-json#devengines)).

`react` and `react-dom` stay on 18.x in `package.json` (JSON has no comments, so the reason is here): the previews on claude.ai load React 18 (`libraries` in `project/design-system.json`, from jsDelivr), and the site and `scripts/render-previews.mjs` run the same React. They do not read `node_modules/react*/umd/` (React 19 dropped it): `scripts/react-bundle.mjs` bundles `react` and `react-dom` from `node_modules` with esbuild into one classic script that sets `window.React` and `window.ReactDOM`, written on every run to `lib/react.js` of the site and to `.render/lib/react.js`, never committed; `bundle.js` reads those globals and bundles no React. Moving to 19 is a separate decision that changes `package.json` and `libraries` together (React 19 on claude.ai means carrying both files in `components/lib/`); until then `.github/dependabot.yml` ignores the React majors. `npm outdated` still lists 19 under "Latest"; "Wanted" stays 18.

`@fontsource-variable/inter` (`5.3.0`) is an exact pin, because `scripts/build.mjs` copies its two woff2 files and its licence byte for byte into the package (`project/fonts/Inter-Latin.woff2`, `Inter-LatinExt.woff2`, `Inter-OFL.txt`) and takes the `unicode-range` values from its `unicode.json`: a new version changes shipped files, so it never moves inside a caret range, and a pull request that bumps it (Dependabot's grouped npm update included) is `risk: critical` (`docs/development/process.md`, "Risk levels"). `scripts/foundation.test.mjs` checks the pin, the bytes and the ranges, and `npm run build:all` shows a changed font as a changed tree.

The packages of the component library's build and tests (#4) are exact pins too: `lucide-react` (`1.70.0`), because `scripts/build.mjs` writes its icon shapes into the shipped `ui/icons.js` (a bump changes a shipped file and is `risk: critical`); `jsdom` (`30.1.3`), `@testing-library/react` (`16.3.3`), `@testing-library/dom` (`10.4.2`), `typescript` (`7.0.2`), `@types/react` (`19.3.0`) and `@testing-library/user-event` (`14.6.8`), so the tests and the type check run against fixed versions and a bump arrives as its own pull request. `react-aria-components` (`1.22.1`) is a dependency, not a devDependency, and exact for the reason in Package; `npm ci` installs it for the build and the tests too.

`@resvg/resvg-js` (`2.6.2`, see `render_pngs.mjs` in Layout) is another exact pin among the caret ranges: it renders the committed product PNGs, `products/manifest.json` names it as the renderer, and `scripts/product-logos.test.mjs` checks that name.

```sh
npm ci --ignore-scripts                 # no install scripts (IBM's telemetry), as in CI; before pip: the logo scripts read the fonts from node_modules
pip install --require-hashes --only-binary :all: -r scripts/requirements-logo.txt
npm run build:all                       # every generated file, in the order below (PYTHON=/path/to/python3 selects the interpreter, default python3)
CHROME=/path/to/chromium node scripts/render-previews.mjs  # every preview in both themes into .render/ (needs a Chromium; CHROME is required, not run in CI)
npm run site                            # documentation site into site/ (node scripts/build_site.mjs <dir> builds into another directory; it empties a previous site build there first, and refuses a non-empty directory without index.html and .nojekyll, the checkout, any directory above or inside it other than site/, and a symbolic link to one of them)
```

`npm run build:all` (`scripts/build_all.mjs`) is the one place that defines the order of the generation steps. It runs these commands, in this order, and stops at the first one that fails:

```sh
python3 scripts/build_logo.py           # logos from IBM Plex Mono; writes theme/logo-geometry.json
python3 scripts/build_product_logos.py  # product marks, lockups, icon SVGs and the Dokumentum icon layers
node scripts/build.mjs                  # = npm run build: tokens, the Carbon theme, ui/, bundle.css, bundle.js; reads theme/logo-geometry.json, writes theme/tokens.json
python3 scripts/build_assets.py         # pattern, social images; reads theme/tokens.json and theme/logo-geometry.json
node scripts/render_pngs.mjs            # product icon and social PNGs, products/manifest.json; needs the social SVGs
node scripts/build_icons.mjs            # Carbon icons as SVG; reads theme/brand.json
```

Each step reads files that an earlier step wrote. The order only works because the intermediate files (`theme/logo-geometry.json`, `theme/tokens.json`, the SVGs) are committed: a step run on its own, or out of order, still finds its inputs and silently uses the committed, possibly stale, version. Running `npm run build:all` is what makes them consistent. The single steps can be run by hand in this order, for example `npm run build` after changing `theme/brand.json`, but then the later steps are not refreshed.

`requirements-logo.txt` pins fontTools and brotli with the hashes of their wheels. CI (step "Generated files are committed", Python 3.13) runs `npm run build:all` after the two install lines and fails when it changes the tree; `npm test` also fails on a PNG that was not rendered again after its SVG changed, and on a README or CI that names the steps differently from `scripts/build_all.mjs`.

## Documentation site

The same content as on claude.ai, as a static site on GitHub Pages: **https://pklnx.github.io/design-system/**

- `.github/workflows/ci.yml` builds and deploys it, only on `main` (a push, or the workflow started by hand there) and only after the `check` job of the same run is green: the `pages-build` job (`npm run build`, `npm run site`) needs `check`, and the `pages-deploy` job needs `pages-build`, so a red CI run on `main` deploys nothing. Pull requests and other branches only run the checks. The deploy job runs no repository code (GitHub Pages deployment of the uploaded artifact, the only job with `pages: write` and `id-token: write`); a newer push to `main` cancels a deploy that is still running. The Node and npm steps come from `.github/actions/setup`, and every action is pinned by SHA with its version in a comment, to the same SHA wherever it is used (`actions/checkout` has to be in every job, and `actions/download-artifact` in the two release jobs that run no repository code). Only the Node prelude exists once, in the composite action. `scripts/workflows.test.mjs` checks these rules for every workflow and fails as soon as two occurrences of an action differ.
- Overview (brand book), colors, typography, spacing and size, assets, and one page per component with its live preview and guidelines. Theme switch between G100 and White.
- Repo and site are public.


## Publishing to claude.ai

The design system lives on claude.ai as the artifact ["pklnx design system"](https://claude.ai/artifact/1nh6P45ENo8t4FD2u6FwZt), an Artifact of type "Design System" in Claude. The standalone Claude Design site (claude.ai/design) holds no copy of it ([pklnx/design-system-legacy#59](https://github.com/pklnx/design-system-legacy/issues/59)). Claude publishes it from this repo:

- Files under `project/` are uploaded as files; SVGs and PNGs at any depth under `project/assets/<Group>/` as asset uploads, named by their path below the group folder (`products/dokumentum-mark-light.svg` in `Logos`). Their IDs are in `project/design-system.json` (`assetGroups`). Text files under `project/assets/` (the READMEs, `Logos/products/manifest.json`) are published as files.
- Each upload is pinned in `scripts/fixtures/claude-uploads.json`: `{"<blob>": {"path": "<Group>/<name>", "sha256": "…"}}`. The pin hashes the file in this repo as it was uploaded, never the copy claude.ai stores or the `sha256` of its asset listing (SVGs are stored re-serialized). The pins of the 29 assets indexed before pklnx/design-system-legacy#64 rest on the content equality shown in pklnx/design-system-legacy#51 and pklnx/design-system-legacy#59 (same rendering), not on byte equality.
- When an asset changes, `npm test` fails on its `size`, its pin or both, also when `npm run build:all` regenerates it (CI's "Generated files are committed" check stays green then). The fix goes into the same PR: upload the changed file from the PR branch; put the new `blob` and `size` into the index; replace its pin (the new blob as key, the old entry removed); and run `grep -rn <old id> project/`. Only a new blob key can carry a new hash, but the test cannot tell whether a changed hash came with a real upload, so the review checks it: every changed pin has a new blob in the index and its upload ID in the PR body. After the merge, the index and any changed text files are published. A new SVG or PNG under `project/assets/<Group>/` needs an upload, its upload ID in `order` and `files` of the index and a pin; never a made-up ID. A preview that shows the asset hard-codes its blob ID as `/_blob/<id>` (for example `project/components/SocialKit/preview.html`): replace the ID there, too, wherever it appears (`grep -rn <old id> project/`). There are no exceptions besides the text files (`scripts/design-system-index.test.mjs`).
- The previews link `../preview-shared.css`, `../preview-shared.js`, `../preview-din5008.css` and `../preview-din5008.js` (`project/components/`, see "Layout"): upload these four files with the previews, next to `bundle.js` and `bundle.css`, or the previews lose their body style, `P`/`h` and logos.
- The artifact stores uploaded SVGs re-serialized (explicit closing tags, no final newline), so its byte sizes differ from the `size` values in the index, which are the sizes of the files in this repo. A different size alone does not mean an asset is stale; compare the content (after XML canonicalization, or rendered with `@resvg/resvg-js`: equal rendering, not equal bytes). PNGs are stored byte for byte: read back by ID, they equal the repo file (checked for the 12 product PNGs on pklnx/design-system-legacy#64).
- Edits made directly in the claude.ai editor do not land here automatically. Pull them back and commit them before the next build.

## License

The [PolyForm Strict License 1.0.0](LICENSE); see [NOTICE](NOTICE). In short (`LICENSE` is the binding text):

- Use for noncommercial purposes only.
- No changes to the software and no new works based on it.
- No redistribution of the software.

For other uses, [open an issue](https://github.com/pklnx/design-system/issues).

Two parts are not under that licence:

- Brand assets (the name, wordmark, mark, pattern and social images, and dokumentum's marks, lockups, app icons, app icon layers and social image): all rights reserved, see [BRAND-ASSETS.md](BRAND-ASSETS.md). They are not in the package.
- Third parties: Carbon (IBM, Apache-2.0), its dependencies (MIT, Apache-2.0), React Aria Components and its packages (Adobe, Apache-2.0), the Lucide icons (ISC; the Feather-derived ones MIT), IBM Plex and Inter (SIL Open Font License 1.1): see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), generated by `npm run build`. Carbon and IBM are trademarks of IBM; this project is not affiliated with or endorsed by IBM.

Versions up to and including 0.3.0 were released under the MIT License, and whoever received them under it keeps those rights. Versions after 0.3.0 are licensed under the PolyForm Strict License 1.0.0.
