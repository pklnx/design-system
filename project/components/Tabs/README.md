# Tabs

The library's tabs (`@pklnx/design-system/ui`, #4 part 5) on React Aria `Tabs`, `TabList`, `Tab` and `TabPanel`: views of the same thing, one at a time („Text“, „HTML“, „Quelle“).

- `Tabs` holds a `TabList` (needs `aria-label` or `aria-labelledby`) and one `TabPanel` per `Tab`, matched by `id`. `selectedKey` and `onSelectionChange`, or `defaultSelectedKey`; `disabledKeys` or `isDisabled` on a tab.
- `Tab`: a label with an optional `icon` before it.
- Look (plan A5): tabs 36px high, padding 0 12px, Inter 14px (`pklnx-control`), over a `separator` hairline. An unselected tab is `text-secondary` (`text` under the pointer); the selected one `text` at weight 600 with the 2px `accent` indicator under it. The 2px `focus` ring lies outside the tab; 4px between tabs keep it off the next one. Disabled at 40 %. 44px tabs on a touch screen.
- Keyboard (React Aria): Tab enters at the selected tab and moves on into its panel; ArrowLeft and ArrowRight move and select (`keyboardActivation="manual"`: they only move, Enter or Space selects), Home and End jump; a disabled tab is skipped.
- For switching views of one object. Switching between places of the app is the NavigationSidebar; a choice of a few options is a SegmentedControl.
- The ref of each part reaches its element.
