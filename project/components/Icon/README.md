# Icon

Lucide icons (`lucide-react`, ISC; the Feather-derived ones MIT) as part of the library (`@pklnx/design-system/ui`, #4). The build draws them from `src/ui/icons.list.json` into `ui/icons.js` as data; the package needs no icon dependency at run time.

- 61 names, the list in the preview: navigation (`inbox`, `folder`, `archive`, `send`, …), actions (`plus`, `trash-2`, `download`, `refresh-cw`, `copy`, …), chevrons, status (`info`, `circle-check`, `circle-alert`, `circle-x`, `triangle-alert`), appearance (`sun`, `moon`, `monitor`) and more. A new icon is a minor release: add the Lucide name to `src/ui/icons.list.json`.
- Drawn on Lucide's 24px grid with 2px strokes in `currentColor`; `size` sets the width and height (default 20px, `pklnx-size-icon`; 16px is `pklnx-size-icon-s`).
- An icon next to text or inside a labelled control has no `label` and is hidden from screen readers. An icon that carries meaning on its own gets `label` and becomes an image with that name.
- On claude.ai: `h(P.Icon, { name: 'search' })`. In an app import the named component, `<Name>Icon` in PascalCase (`SearchIcon`, `Trash2Icon` for `trash-2`): each one tree-shakes, while `Icon` by name pulls in all 61 (about 24 kB of markup).
- The star is no icon: it is only the dot of the wordmark (pklnx/design-system-legacy#91).
- Replaces the Carbon icons, which are `CarbonIcon` until #5. Existing designs that used `Pklnx.Icon` get this component: the names are Lucide's. `mail`, `lock`, `database`, `check` and `copy` keep their names; `external` is now `external-link`, `close` is `x`; `terminal`, `server`, `cloud`, `shield`, `key`, `globe` and `arrow-right` are not in the list and draw nothing (use `CarbonIcon` for them). Sizes are free instead of 16, 20, 24 or 32.
