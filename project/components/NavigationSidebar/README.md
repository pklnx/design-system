# NavigationSidebar

The library's sidebar (`@pklnx/design-system/ui`, #4 part 5): the app's navigation, a `<nav>` landmark with sections of links on React Aria `Link`.

- `NavigationSidebar` needs `aria-label` („Postfächer“). `NavigationSection` with `title` (a header in `text-secondary`, footnote weight 700; it names the section's list), or `aria-label` when it shows none.
- `NavigationLink`: `href`, the label, an optional `icon` (`accent`) and an optional `count` (caption, tabular figures; part of the link's name, „Posteingang 12“). `isCurrent` marks the current page: `aria-current="page"` and the `selected` surface with everything in it `on-selected`, weight 600. `onPress` for a client-side router.
- Look (plan A5): `surface`, 260px wide, padding 8px 10px; links 8px 10px (11px 10px compact), gap 12px, radius-m, Inter 14.5px (`pklnx-row`); section headers 16px 10px 6px. The link under the pointer lies on `highlight`; keyboard focus draws the 2px ring inside the link (`on-selected` on the current one). It scrolls inside itself. 44px links on a touch screen.
- Below 640px (`presentation="auto"`, the default) it is a drawer from the left on React Aria `Modal`: a plain icon button (the panel icon, „Navigation öffnen“) opens it over the scrim; the focus moves in and stays inside; Escape, a press on the scrim, the close button („Schließen“) or a press on a link closes it, and the focus returns to the button. `presentation="sidebar"` or `"drawer"` forces one. `isDrawerOpen`, `defaultDrawerOpen` and `onDrawerOpenChange` control the drawer; with `hideDrawerButton` the app opens it from a button of its own (in the AppHeader). `openLabel` and `closeLabel` override the labels.
- Keyboard: Tab and Shift+Tab move through the links, Enter follows one (native links).
- On iPhone and iPad the drawer is a modal overlay: React Aria's scroll-lock `<style>` is blocked under a strict CSP (README, „CSP on iPhone and iPad“); the sidebar sets `overscroll-behavior: contain` itself.
- The ref reaches the `<nav>`.
