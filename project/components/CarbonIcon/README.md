# CarbonIcon

Carbon Icons (`@carbon/icons-react`) under short pklnx names. The star is no icon: it is only the dot of the wordmark (pklnx/design-system-legacy#91).

> Transitional: renamed from `Icon` on window.Pklnx by #4 (part 2); the library's `Icon` draws Lucide icons (see `Icon`). It goes with #5.

- Sizes 16, 20, 24 or 32px. Next to text and in buttons 16px (`icon-size-01`), on their own and in the header 20px (`icon-size-02`).
- Color through `currentColor`, default `icon-primary`. An icon without text needs a `label`.
- Names: `terminal`, `server`, `mail`, `cloud`, `shield`, `key`, `lock`, `database`, `globe`, `arrow-right`, `external`, `check`, `close`, `copy`.
- If an icon is missing, take the matching one from the Carbon library (carbondesignsystem.com/elements/icons/library) and add it to `ICONS`. No other icon sets, no emoji. New work uses `Icon` (Lucide).
