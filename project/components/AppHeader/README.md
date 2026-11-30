# AppHeader

The library's top bar (`@pklnx/design-system/ui`, #4 part 5): a `<header>` landmark with three slots.

- `brand` (the wordmark, at the start), `search` (a `SearchField`, in the middle, at most 380px wide) and `actions` (plain icon buttons with `aria-label`, an `Avatar`, at the end); `children` go between search and actions. Empty slots draw nothing.
- Look (plan A5): translucent (`header`, white or graphite at 80 %) with a 20px blur (`blur-header`), `surface` where the browser cannot blur; 56px high (54px below 640px), padding 0 18px (0 16px compact), a `separator` hairline below. It sticks to the top of its scroll container. Text on it is `text`, header actions `accent`; a search field in it keeps its 3:1 boundary (`control-border` on the header over the ground, light 3.38, dark 3.88).
- The brand slot sets the wordmark type (IBM Plex Mono 17px, 16px compact) for text in it; `Logo` draws the wordmark itself.
- Below 640px the sidebar's drawer button can sit in the header: `NavigationSidebar` with `hideDrawerButton` and `isDrawerOpen`, opened by a `Button` in `brand` or `actions`.
- The ref reaches the `<header>`.
