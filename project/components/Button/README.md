# Button

The library's button (`@pklnx/design-system/ui`, #92) on React Aria `Button`; with `href` a link on React Aria `Link`. Pill shape, Inter 14px, label weight 600.

- `variant="primary"` (accent fill, `on-accent` label): at most once per view, for the action the view is about.
- `variant="secondary"` (default; `fill` with an accent label): every other action.
- `variant="plain"` (no fill, accent label, `highlight` on hover): minor actions in toolbars, rows, cards and headers.
- `variant="danger"` (danger fill, `on-accent` label): destructive actions only, always with a confirmation.
- `size="m"` 36px (default) or `size="l"` 44px; on a touch screen every button is 44px high.
- `icon` takes an icon element (`h(P.Icon, { name: 'plus' })`, in an app `<PlusIcon />`), drawn before the label. An icon without a label needs `aria-label` („Schließen“, „Mehr“).
- Disabled (`isDisabled`) shows at 40 % opacity. Avoid it: keep the button enabled and say on press what is missing.
- `onPress` instead of `onClick`: React Aria handles mouse, touch, keyboard (Enter, Space) and screen readers alike. Other props: `type`, `form`, `autoFocus`, `aria-*`, `href`, `target`, `rel`.
- Label in German as a verb, short: „Speichern“, „Neuer Ordner“. No „Klicken Sie hier“, no all caps.
- States: hover and pressed change the fill (accent-hover and accent-pressed for primary, fill-hover for secondary, highlight for plain and danger); the keyboard focus ring is 2px `focus` outside the button. Every label holds 4.5:1 in every state (`scripts/ui-states.test.mjs`).
- Replaces the Carbon button, which is `CarbonButton` until #94. Existing designs that used `Pklnx.Button` get this component: `kind` becomes `variant` (`tertiary` and `ghost` become `plain`), `icon` takes an element instead of a name, `onClick` becomes `onPress`.
