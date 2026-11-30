# CarbonButton

Carbon Button with pklnx defaults: size `lg` (48px), icon to the right of the label.

> Transitional: renamed from `Button` on window.Pklnx by #92 (part 2), whose library took the name (see `Button`). It goes with #94.

- `kind="primary"` (area `button-primary`, indigo): at most once per view, for the action the view is about.
- `kind="secondary"`: the default for every other action.
- `kind="tertiary"`: outlined button for a second important action next to primary.
- `kind="ghost"`: minor actions in tiles, tables and headers.
- `kind="danger"`: destructive actions only, always with a confirmation.
- `icon` takes a name from `CarbonIcon` (`arrow-right`, `external`, `copy` …). With `href` a link is rendered.
- Label in German as a verb, short: „Anfrage senden“, „Code kopieren“. No „Klicken Sie hier“, no all caps.
- Avoid disabled buttons. Keep them enabled and say on click what is missing.
- The consumer provides `children` and `onClick` or `href`. Every other prop goes to Carbon `Button` (`size`, `type`, `iconDescription`).
