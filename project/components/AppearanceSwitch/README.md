# AppearanceSwitch

The appearance choice of the library (`@pklnx/design-system/ui`, #92): a SegmentedControl with System, Hell and Dunkel (English: System, Light, Dark), with the monitor, sun and moon icons.

- By default it shows the document's scheme (`useColorScheme`) and applies a choice with `setColorScheme`: `data-theme="light"` or `"dark"` on `<html>`, or no attribute for System (then `theme/pklnx.css` follows `prefers-color-scheme`).
- `onChange` reports the choice. Remembering it is the app's job (for example in an "appearance" setting); on start the app calls `setColorScheme` with the stored value.
- `value` shows a given scheme; `applyToDocument={false}` leaves `<html>` alone (the previews here do that, because claude.ai and the site set the theme themselves).
- `iconOnly` shows the icons alone; the words become the segments' accessible names. `labels` overrides the words (`{ appearance, system, light, dark }`), `aria-label` the group's name (default „Darstellung“).
- The words follow React Aria's locale: German for every `de` locale, English otherwise. Wrap the app in `I18nProvider` with its locale (the previews use `de-DE`); without it the browser's language decides, never the page's `lang`.
