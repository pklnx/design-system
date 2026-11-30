# ProgressBar

The library's progress bar (`@pklnx/design-system/ui`, #4 part 6) on React Aria `ProgressBar`: how far an upload or a sync has got, or that it is running.

- Determinate: `value` between `minValue` and `maxValue` (default 0 to 100). Indeterminate: `isIndeterminate`. Needs `label`, `aria-label` or `aria-labelledby`.
- The value text is React Aria's, localized („40 %“); `formatOptions` changes the format, `valueLabel` replaces it („4,2 GB von 5 GB“). It is shown next to the label unless `showValueLabel={false}`; an indeterminate bar shows none.
- Accessibility (React Aria): the role `progressbar` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-valuetext`, named by the label; an indeterminate bar has no value.
- Look (plan A5): the label in `text` at weight 600, the value in `text-secondary` (12.5px, tabular figures), the track 6px high in `fill`, the bar in the `accent`, both round. The bar grows over 200ms. An indeterminate bar is 40 % of the track and slides across it; under reduced motion it stands still in the middle.
- For work with a known end, or a sync that runs. A short wait without a place for a bar is a Spinner.
- The ref reaches the progress bar element.
